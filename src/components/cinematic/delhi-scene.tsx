"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { Fog, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, DoubleSide } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { sampleMetroCinematic } from "@/lib/metro-cinematic";
import { createMetroTrain, type MetroTrain } from "@/lib/metro-assets/train";
import { createMetroStation } from "@/lib/metro-assets/station";
import { createElevatedRailway } from "@/lib/metro-assets/railway";
import { createCorridorGeography, createYamuna, type CorridorData } from "@/lib/metro-assets/geography";
import { disposeBlueprint } from "@/lib/metro-assets/blueprint";
import { metroWebGLOptions } from "@/lib/metro-webgl";
import manifest from "../../../public/media/delhi/manifest.json";

export type DelhiProgress = { current: number; invalidate: (() => void) | null };

type SceneProps = {
  progress: RefObject<DelhiProgress>;
  onReady: (invalidate: () => void) => void;
  onFailure: () => void;
  onFrame?: (frame: ReturnType<typeof sampleMetroCinematic>) => void;
  maxDpr?: number;
};

function BlueprintAsset({ url, kind, center }: { url: string; kind: "overview" | "tile" | "roads"; center?: number[] }) {
  const gltf = useLoader(GLTFLoader, url);
  const root = useRef<Group>(null);
  const prepared = useMemo(() => {
    const scene = gltf.scene.clone(true);
    const materials: (MeshBasicMaterial | LineBasicMaterial)[] = [];
    scene.traverse(object => {
      if (object instanceof Mesh) {
        const material = new MeshBasicMaterial({ color: "#050505", side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
        object.material = material;
        materials.push(material);
      } else if (object instanceof LineSegments) {
        const isRoad = object.name === "roads";
        const isBoundary = object.name === "boundary";
        const material = new LineBasicMaterial({ color: isRoad ? "#808080" : isBoundary ? "#ffffff" : kind === "overview" ? "#d1d1d1" : "#e5e5e5", transparent: true, opacity: isRoad ? 0.42 : isBoundary ? 0.9 : 0.8, depthWrite: false });
        object.material = material;
        materials.push(material);
      }
    });
    return { scene, materials };
  }, [gltf, kind]);
  useEffect(() => () => prepared.materials.forEach(material => material.dispose()), [prepared]);
  useFrame(({ camera }) => {
    if (root.current && kind === "roads") root.current.visible = camera.position.y < 18000 && camera.position.y > 200;
    if (root.current && kind === "overview") root.current.visible = camera.position.y > 180;
    if (root.current && kind === "tile" && center) {
      const distance = Math.hypot(camera.position.x - center[0], camera.position.z - center[2]);
      root.current.visible = camera.position.y < 15000 && distance < Math.max(1600, camera.position.y * 2.8);
    }
  });
  return <group ref={root}><primitive object={prepared.scene} dispose={null} /></group>;
}

function MetroWorld({ progress, onReady, onFailure, onFrame, data, diagnostics, clearance }: SceneProps & {
  data: CorridorData;
  diagnostics: boolean;
  clearance: boolean;
}) {
  const { invalidate, gl, scene } = useThree();
  const world = useRef<{ root: Group; train: MetroTrain; stations: ReturnType<typeof createMetroStation>[]; railway: Group; geography: Group } | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const root = new Group(); root.name = "Delhi-Metro-cinematic:editable-procedural-assets";
    scene.add(root);
    const load = async () => {
      try {
        const noticeBoardLogo = new Image();
        noticeBoardLogo.src = "/brand/bsides-delhi-2027.svg";
        // Decode before painting the canvas texture; retain readable signage if it fails.
        const logo = await noticeBoardLogo.decode().then(() => noticeBoardLogo, () => undefined);
        if (abort.signal.aborted) return;
        const train = createMetroTrain(); root.add(train.root);
        const stations = [createMetroStation(0, logo), createMetroStation(1, logo)]; stations.forEach(station => root.add(station.root));
        const railway = createElevatedRailway(); root.add(railway);
        const geography = createCorridorGeography(data); root.add(geography);
        root.add(createYamuna(data));
        if (clearance) {
          const { inspectCameraClearance } = await import("@/lib/metro-assets/clearance");
          if (abort.signal.aborted) return;
          gl.domElement.setAttribute("data-clearance", JSON.stringify(inspectCameraClearance(train, stations.map(station => station.root), geography)));
        }
        world.current = { root, train, stations, railway, geography };
        onReady(invalidate); invalidate();
      } catch (error) { if (!abort.signal.aborted) { console.error("Metro scene preparation failed", error); onFailure(); } }
    };
    void load();
    return () => {
      abort.abort(); world.current = null; scene.remove(root); disposeBlueprint(root);
    };
  }, [clearance, data, gl, invalidate, onFailure, onReady, scene]);
  useFrame(({ camera, size, scene }) => {
    const frame = sampleMetroCinematic(progress.current.current, size.width / size.height);
    camera.position.set(...frame.eye);
    camera.quaternion.set(...frame.quaternion);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = frame.fov;
      camera.near = frame.progress < 0.22 ? Math.max(0.08, frame.eye[1] / 5000) : 0.065;
      camera.far = frame.progress < 0.22 ? Math.max(6000, frame.eye[1] * 5) : 4500;
      camera.updateProjectionMatrix();
    }
    if (scene.fog instanceof Fog) {
      scene.fog.near = frame.progress < 0.22 ? frame.eye[1] * 1.5 : frame.interior ? 30 : 350;
      scene.fog.far = frame.progress < 0.22 ? Math.max(7000, frame.eye[1] * 5) : frame.interior ? 140 : 1800;
    }
    const assets = world.current;
    if (assets) {
      assets.railway.visible = frame.eye[1] < 6000;
      assets.train.root.visible = frame.eye[1] < 3500;
      if (assets.train.root.visible) {
        assets.train.update(frame.trainDistance, frame.door, frame.wheelAngle);
        assets.train.updateDetail(frame.eye);
      }
      assets.geography.visible = !frame.interior && frame.eye[1] < 8500;
      const stationsVisible = frame.eye[1] < 5000;
      assets.stations.forEach(station => {
        station.root.visible = stationsVisible;
        if (stationsVisible) station.updateDetail(frame.eye);
      });
      if (stationsVisible) assets.stations[1].update(frame.boardActivation);
    }
    onFrame?.(frame);
    if (diagnostics) {
      gl.domElement.setAttribute("data-progress", frame.progress.toFixed(5));
      gl.domElement.setAttribute("data-altitude", frame.eye[1].toFixed(1));
      gl.domElement.setAttribute("data-door", frame.door.toFixed(4));
      gl.domElement.setAttribute("data-train-distance", frame.trainDistance.toFixed(3));
    }
  }, -1);
  return null;
}

function SceneRenderer({ onFailure, diagnostics }: { onFailure: () => void; diagnostics: boolean }) {
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, onFailure]);

  const slow = useRef(0);
  const rendered = useRef(0);
  useFrame(({ gl, scene, camera, setDpr, viewport, size }) => {
    const start = performance.now();
    gl.render(scene, camera);
    const elapsed = performance.now() - start;
    slow.current = elapsed > 25 ? slow.current + 1 : 0;
    if (slow.current >= 9 && viewport.dpr > 0.8) {
      slow.current = 0;
      setDpr(Math.max(0.8, viewport.dpr - 0.2));
    }
    if (diagnostics) {
      canvas.setAttribute("data-draw-calls", String(gl.info.render.calls));
      canvas.setAttribute("data-triangles", String(gl.info.render.triangles));
      canvas.setAttribute("data-render-ms", elapsed.toFixed(2));
      canvas.setAttribute("data-viewport", `${size.width}×${size.height}`);
      canvas.setAttribute("data-dpr", viewport.dpr.toFixed(2));
      canvas.setAttribute("data-rendered-frames", String(++rendered.current));
    }
  }, 1);
  return null;
}

export default function DelhiScene({ maxDpr = 1.25, ...props }: SceneProps) {
  const [corridor, setCorridor] = useState<CorridorData | null>(null);
  const [debug] = useState(() => new URLSearchParams(window.location.search));
  const clearance = debug.has("qa");
  const diagnostics = clearance || debug.has("profile");
  const { onFailure } = props;

  useEffect(() => {
    // Start the corridor request without waiting for the suspended overview GLB.
    const abort = new AbortController();
    const load = async () => {
      try {
        const response = await fetch("/media/delhi/corridor.json", { signal: abort.signal });
        if (!response.ok) throw new Error(`Corridor asset returned HTTP ${response.status}`);
        const data = await response.json() as CorridorData;
        if (!abort.signal.aborted) setCorridor(data);
      } catch (error) {
        if (abort.signal.aborted) return;
        console.error("Metro corridor loading failed", error);
        onFailure();
      }
    };
    void load();
    return () => abort.abort();
  }, [onFailure]);

  return (
    <Canvas frameloop="demand" dpr={[1, maxDpr]} flat camera={{ position: [-8500, 70000, 14000], near: 1, far: 400000, fov: 47 }}
      gl={metroWebGLOptions} aria-label="Delhi Metro architectural cinematic" fallback={null}>
      <color attach="background" args={["#000000"]} />
      <fog attach="fog" args={["#000000", 60000, 300000]} />
      <Suspense fallback={null}>
        <BlueprintAsset url={manifest.overview.url} kind="overview" />
        {corridor && <MetroWorld {...props} data={corridor} diagnostics={diagnostics} clearance={clearance} />}
      </Suspense>
      <SceneRenderer onFailure={onFailure} diagnostics={diagnostics} />
    </Canvas>
  );
}
