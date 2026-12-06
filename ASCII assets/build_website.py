#!/usr/bin/env python3
"""Add faithful readable text overlays to the pure ASCII artwork."""
from pathlib import Path
from html import escape
p=Path(__file__).resolve().parent
s=(p/'bsides-delhi-ascii.html').read_text()
# Pixel coordinates from the 1254 x 1254 source; converted to percentages.
labels=[
 (45,53,225,91,20,31,'#9e9e9e',0,'&gt; bsides_delhi()<br>&gt; year = 2027<br>&gt; status = <span style="color:#d00000">active</span>'),
 (1044,75,150,61,20,32,'#bdbdbd',1,'28.6139&deg; N<br>77.2090&deg; E'),
 (45,633,155,144,20,38,'#969696',0,'[ recon ]<br>[ exploit ]<br>[ research ]<br>[ community ]'),
 (1122,560,65,35,25,34,'#b50000',3,'&gt;&gt;&gt;'),
 (455,1021,338,53,49,53,'#e4e4e4',27,'DELHI'),
 (527,1080,198,43,39,43,'#d00000',11,'2027'),
]
css='''<style>.ascii-wrap{position:relative;aspect-ratio:1254/1250}.label{position:absolute;box-sizing:border-box;white-space:nowrap;overflow:visible;background:#000;font-family:"DejaVu Sans Mono",monospace;font-weight:400;font-variant-ligatures:none}.label.center{text-align:center}</style>'''
parts=[]
for x,y,w,h,fs,lh,color,ls,content in labels:
    style=f'left:{x/1254*100:.5f}%;top:{y/1250*100:.5f}%;width:{w/1254*100:.5f}%;height:{h/1250*100:.5f}%;font-size:{fs/1254*100:.5f}cqw;line-height:{lh/1254*100:.5f}cqw;letter-spacing:{ls/1254*100:.5f}cqw;color:{color}'
    parts.append(f'<div class="label{" center" if y>1000 else ""}" style="{style}">{content}</div>')
s=s.replace('</head>',css+'</head>').replace('</pre></main>','</pre>'+''.join(parts)+'</main>')
(p/'bsides-delhi-website.html').write_text(s)
