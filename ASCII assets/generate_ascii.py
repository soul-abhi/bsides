#!/usr/bin/env python3
"""Reconstruct a raster image as colored, printable ASCII. Requires Pillow and NumPy."""
import argparse, html, json, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

CHARS = r'.,:;!|/\-_=+*#%@&$0123456789()[]{}<>^~AXxy' 

def smooth(x):
    p=np.pad(x,((0,0),(1,1),(1,1)),mode='constant')
    return (4*p[:,1:-1,1:-1]+2*(p[:,:-2,1:-1]+p[:,2:,1:-1]+p[:,1:-1,:-2]+p[:,1:-1,2:])+(p[:,:-2,:-2]+p[:,:-2,2:]+p[:,2:,:-2]+p[:,2:,2:]))/16

def generate(source,out,cols=209, fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'):
    out=Path(out); out.mkdir(parents=True,exist_ok=True)
    im=Image.open(source).convert('RGB'); cw,ch=6,10
    rows=round(im.height/im.width*cols*cw/ch)
    im=im.resize((cols*cw,rows*ch),Image.Resampling.LANCZOS)
    a=np.array(im,dtype=np.float32)/255
    cells=a.reshape(rows,ch,cols,cw,3).transpose(0,2,1,3,4).reshape(-1,ch,cw,3)
    font=ImageFont.truetype(fontpath,40)
    masks=[]
    for c in CHARS:
        g=Image.new('L',(cw*4,ch*4)); d=ImageDraw.Draw(g)
        d.text((0,8*4),c,font=font,fill=255,anchor='ls')
        masks.append(np.asarray(g.resize((cw,ch),Image.Resampling.LANCZOS),dtype=np.float32)/255)
    masks=np.array(masks)
    # Use the brightest channel so red strokes retain their visual detail.
    target=cells.max(axis=3)
    t=np.concatenate([target.reshape(len(cells),-1)*.75,smooth(target).reshape(len(cells),-1)*.9],axis=1)
    m=np.concatenate([masks.reshape(len(masks),-1)*.75,smooth(masks).reshape(len(masks),-1)*.9],axis=1)
    norm=(m*m).sum(1)
    dots=t@m.T
    amplitudes=np.clip(dots/norm,0,1)
    gains=2*dots*amplitudes-norm*amplitudes**2
    # Avoid accidental dense glyphs at near-black compression artifacts.
    best=np.argmax(gains,axis=1)
    mask=masks[best]; sm=smooth(mask)
    # Solve independent RGB channel intensities for each selected glyph.
    den=(.75**2*(mask*mask).sum((1,2))+.9**2*(sm*sm).sum((1,2)))
    rgb=np.stack([(.75**2*(cells[:,:,:,k]*mask).sum((1,2))+.9**2*(smooth(cells[:,:,:,k])*sm).sum((1,2)))/den for k in range(3)],axis=1)
    rgb=np.clip(rgb,0,1)
    # Quantize the extracted RGB values to reduce source size while retaining shades.
    rgb=np.clip(np.round(rgb*255/8)*8,0,255).astype(np.uint8)
    active=(rgb.max(1)>=16)&(target.max((1,2))>=.055)&(gains[np.arange(len(best)),best]>.0015)
    chars=np.array(list(CHARS))[best]; chars[~active]=' '; rgb[~active]=0
    chars=chars.reshape(rows,cols); rgb=rgb.reshape(rows,cols,3)
    plain=[]; ansi=[]; data=[]; markup=[]
    for line,colors in zip(chars,rgb):
        plain.append(''.join(line))
        runs=[]; start=0
        for i in range(1,cols+1):
            if i==cols or not np.array_equal(colors[i],colors[start]):
                s=''.join(line[start:i]); color='#%02x%02x%02x'%tuple(colors[start]); runs.append([color,s]); start=i
        data.append(runs)
        markup.append(''.join(html.escape(s) if not s.strip() else f'<span style="color:{color}">{html.escape(s)}</span>' for color,s in runs))
        ansi.append(''.join(s if not s.strip() else '\x1b[38;2;{};{};{}m{}'.format(*bytes.fromhex(color[1:]),s) for color,s in runs)+'\x1b[0m')
    (out/'bsides-delhi-ascii.txt').write_text('\n'.join(plain)+'\n',encoding='ascii')
    (out/'bsides-delhi-ansi.txt').write_text('\x1b[48;2;0;0;0m'+'\n\x1b[48;2;0;0;0m'.join(ansi)+'\n',encoding='ascii')
    (out/'bsides-delhi-ascii.json').write_text(json.dumps({'columns':cols,'rows':rows,'cellWidth':cw,'cellHeight':ch,'background':'#000000','lines':data},separators=(',',':')),encoding='utf-8')
    doc='''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BSides Delhi 2027 — ASCII</title>
<style>html,body{margin:0;background:#000;color:#fff} .ascii-wrap{width:100%;max-width:1254px;margin:auto;container-type:inline-size} .ascii{--cell:calc(100cqw / COLS);font-family:"DejaVu Sans Mono",monospace;font-size:calc(var(--cell) * 1.6666667);line-height:calc(var(--cell) * 1.6666667);letter-spacing:calc(var(--cell) * -0.00345);font-weight:400;white-space:pre;font-variant-ligatures:none;font-kerning:none;margin:0;overflow:hidden;display:block;color:#000} @supports not (font-size: 1cqw){.ascii{--cell:calc(100vw / COLS)}}</style></head>
<body><main class="ascii-wrap"><pre class="ascii" role="img" aria-label="BSides Delhi 2027: red Delhi outline, monuments and skull rendered in colored ASCII">'''.replace('COLS',str(cols))+'\n'.join(markup)+'''</pre></main></body></html>'''
    (out/'bsides-delhi-ascii.html').write_text(doc,encoding='utf-8')
    # Preview generated only from the resulting characters, not the original pixels.
    preview=(masks[best][:,:,:,None]*rgb.reshape(-1,1,1,3)).reshape(rows,cols,ch,cw,3).transpose(0,2,1,3,4).reshape(rows*ch,cols*cw,3)
    Image.fromarray(np.clip(preview,0,255).astype(np.uint8)).save(out/'bsides-delhi-preview.png')
    print(f'{cols} x {rows}: {active.sum()} visible characters')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('image');p.add_argument('--out',default='ascii-output');p.add_argument('--columns',type=int,default=209);p.add_argument('--font',default='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf');args=p.parse_args();generate(args.image,args.out,args.columns,args.font)
