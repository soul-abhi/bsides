"use client";

/* eslint-disable react-hooks/immutability -- Three.js objects are mutable GPU
   resources; uniforms and attributes must be updated outside React's render. */

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { asciiVert } from "@/shaders/ascii.vert";
import { asciiFrag } from "@/shaders/ascii.frag";
import { decodePack, LAYERS, META } from "@/utils/asciiData";
import { createGlyphAtlas } from "@/utils/glyphAtlas";
import { HERO_CONFIG } from "@/config/hero.config";
import { useReducedMotion } from "@/hooks/useReducedMotion";

gsap.registerPlugin(ScrollTrigger);

const HALF_W = (META.columns * META.cellWidth) / 2;
const HALF_H = (META.rows * META.cellHeight) / 2;

// The source colors are sRGB; the shader output is converted back to sRGB by
// the colorspace chunk, so upload linear values for an exact colour match.
function srgbToLinear(c: number) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function buildGeometry(data: ReturnType<typeof decodePack>) {
  const geometry = new THREE.PlaneGeometry(1, 1);

  const aPos = new Float32Array(data.count * 3);
  const aColor = new Float32Array(data.count * 3);

  for (let i = 0; i < data.count; i++) {
    aPos[i * 3] = data.positions[i * 2];
    aPos[i * 3 + 1] = data.positions[i * 2 + 1];
    aPos[i * 3 + 2] = 0;

    aColor[i * 3] = srgbToLinear(data.colors[i * 3]);
    aColor[i * 3 + 1] = srgbToLinear(data.colors[i * 3 + 1]);
    aColor[i * 3 + 2] = srgbToLinear(data.colors[i * 3 + 2]);
  }

  geometry.setAttribute("aPos", new THREE.InstancedBufferAttribute(aPos, 3));
  geometry.setAttribute("aColor", new THREE.InstancedBufferAttribute(aColor, 3));
  geometry.setAttribute("aChar", new THREE.InstancedBufferAttribute(new Float32Array(data.chars), 1));
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(data.seeds, 1));
  geometry.setAttribute("aLayer", new THREE.InstancedBufferAttribute(new Float32Array(data.layers), 1));
  geometry.setAttribute("aStart", new THREE.InstancedBufferAttribute(data.starts, 1));

  return geometry;
}

function buildMaterial() {
  const fallback = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  fallback.needsUpdate = true;

  return new THREE.ShaderMaterial({
    vertexShader: asciiVert,
    fragmentShader: asciiFrag,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    uniforms: {
      uAtlas: { value: fallback as THREE.Texture },
      uCols: { value: 16 },
      uRows: { value: 6 },
      uProgress: { value: 0 },
      uScroll: { value: 0 },
      uHiddenLayer: { value: LAYERS.indexOf("terminal_labels") },
      uMouse: { value: new THREE.Vector2(9999, 9999) },
      uMouseStrength: { value: 0 },
      uMouseRadius: { value: HERO_CONFIG.mouseRadius },
      uMousePush: { value: HERO_CONFIG.mousePush },
      uRadarAngle: { value: 0 },
      uRadarWidth: { value: HERO_CONFIG.radarWidth },
      uGlitch: { value: 0 },
      uGlitchAmount: { value: HERO_CONFIG.glitchAmount },
      uCellW: { value: HERO_CONFIG.cellWidth },
      uCellH: { value: HERO_CONFIG.cellHeight },
      uTime: { value: 0 },
    },
  });
}

interface SceneProps {
  onReady: () => void;
}

function SceneContent({ onReady }: SceneProps) {
  const reduced = useReducedMotion();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const gl = useThree((state) => state.gl);

  const data = useMemo(() => decodePack(), []);
  const geometry = useMemo(() => buildGeometry(data), [data]);
  const material = useMemo(() => buildMaterial(), []);

  const anim = useRef({
    progress: 0,
    scroll: 0,
    mouseStrength: 0,
    targetX: 9999,
    targetY: 9999,
    currentX: 9999,
    currentY: 9999,
    glitchUntil: 0,
    nextGlitch: 0,
    radar: 0,
    visible: true,
    time: 0,
    startedAt: 0,
  });

  // Build the glyph atlas from the actually loaded site font.
  useEffect(() => {
    let cancelled = false;
    createGlyphAtlas()
      .then((atlas) => {
        if (cancelled) return;
        const uniforms = material.uniforms;
        uniforms.uAtlas.value = atlas.texture;
        uniforms.uCols.value = atlas.cols;
        uniforms.uRows.value = atlas.rows;
        material.needsUpdate = true;
        anim.current.startedAt = performance.now();
        onReady();
      })
      .catch((error) => {
        console.error("ASCII glyph atlas failed:", error);
      });
    return () => {
      cancelled = true;
      material.dispose();
    };
  }, [material, onReady]);

  // Entrance choreography is time-driven so it always resolves in ~3.6s even
  // on devices where GSAP's lag smoothing would otherwise stretch the tween.
  useEffect(() => {
    if (reduced) anim.current.progress = 1;
  }, [reduced]);

  // Scrub the scroll value while the hero leaves the viewport.
  // Delay creation until after entrance animation completes to avoid interference.
  useEffect(() => {
    const hero = gl.domElement.closest(".signal-hero");
    if (!hero) return;

    // Wait for entrance to complete before enabling scroll scrub
    const checkEntrance = () => {
      if (anim.current.progress >= 1) {
        const trigger = ScrollTrigger.create({
          trigger: hero as Element,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            anim.current.scroll = self.progress;
          },
        });
        return () => trigger.kill();
      }
      requestAnimationFrame(checkEntrance);
    };
    requestAnimationFrame(checkEntrance);
  }, [gl]);

  // Pointer interaction mapped into artwork space.
  useEffect(() => {
    const el = gl.domElement;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      anim.current.targetX = ((event.clientX - rect.left) / rect.width) * HALF_W * 2 - HALF_W;
      anim.current.targetY = HALF_H - ((event.clientY - rect.top) / rect.height) * HALF_H * 2;
      anim.current.mouseStrength = HERO_CONFIG.mouseStrength;
    };
    const leave = () => {
      anim.current.targetX = 9999;
      anim.current.targetY = 9999;
      anim.current.mouseStrength = 0;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [gl]);

  // Freeze the loop while the hero is off-screen.
  useEffect(() => {
    const hero = gl.domElement.closest(".signal-hero");
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        anim.current.visible = entry.isIntersecting;
      },
      { threshold: 0 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [gl]);

  useEffect(() => {
    anim.current.nextGlitch = performance.now() + 3500;
  }, []);

  useFrame((_, delta) => {
    const state = anim.current;
    if (!state.visible) return;

    state.time += delta;

    // Resolve the whole poster on a fixed wall-clock schedule. Using elapsed
    // time rather than accumulated frame deltas keeps the 3.6s entrance exact
    // even when a software GPU or a busy main thread lowers the frame rate.
    if (!reduced && state.startedAt > 0 && state.progress < 1) {
      state.progress = Math.min(1, (performance.now() - state.startedAt) / 1000 / HERO_CONFIG.entranceDuration);
    }
    const eased = 1 - Math.pow(1 - state.progress, 2);

    // Smooth pointer follow.
    const ease = Math.min(1, delta * 12);
    if (Number.isFinite(state.targetX)) {
      state.currentX += (state.targetX - state.currentX) * ease;
      state.currentY += (state.targetY - state.currentY) * ease;
    }

    if (!reduced) {
      state.radar += delta * HERO_CONFIG.radarSpeed;

      // Occasional, brief and localized glitch.
      const now = performance.now();
      if (now > state.nextGlitch) {
        state.glitchUntil = now + HERO_CONFIG.glitchDuration;
        state.nextGlitch =
          now + HERO_CONFIG.glitchIntervalMin + Math.random() * (HERO_CONFIG.glitchIntervalMax - HERO_CONFIG.glitchIntervalMin);
      }
    }

    const u = material.uniforms;
    u.uProgress.value = eased;
    u.uScroll.value = state.scroll;
    u.uMouse.value.set(state.currentX, state.currentY);
    u.uMouseStrength.value = reduced ? 0 : state.mouseStrength;
    u.uRadarAngle.value = state.radar;
    u.uGlitch.value = performance.now() < state.glitchUntil ? 1 : 0;
    u.uTime.value = state.time;

    if (groupRef.current) {
      const s = 1 - state.scroll * 0.06;
      groupRef.current.scale.setScalar(s);
      groupRef.current.position.y = state.scroll * 40;
    }
  });

  return (
    <group ref={groupRef}>
      <instancedMesh ref={meshRef} args={[geometry, material, data.count]} frustumCulled={false} />
    </group>
  );
}

export default function AsciiScene({ onReady }: SceneProps) {
  return (
    <Canvas
      className="signal-hero__canvas"
      orthographic
      camera={{ position: [0, 0, 10], left: -HALF_W, right: HALF_W, top: HALF_H, bottom: -HALF_H, near: 0.1, far: 100 }}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      dpr={[1, HERO_CONFIG.maxDpr]}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 1);
      }}
    >
      <SceneContent onReady={onReady} />
    </Canvas>
  );
}
