import {
  AmbientLight, BoxGeometry, Color, DirectionalLight, DoubleSide, Group,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
  type Material,
} from "three";
import { sampleMetroJourney } from "./metro-journey";

type BoardProjection = { x: number; y: number; width: number; height: number; visible: boolean };

export type MetroScene = {
  render: (progress: number, width: number, height: number) => { board: BoardProjection };
  dispose: () => void;
};

export async function createMetroScene(canvas: HTMLCanvasElement, mapImage: string): Promise<MetroScene> {
  const texture = await new TextureLoader().loadAsync(mapImage);
  texture.colorSpace = SRGBColorSpace;
  const geometries = new Set<BoxGeometry | PlaneGeometry>();
  const materials = new Set<Material>();
  let renderer: WebGLRenderer | undefined;
  let disposed = false;
  const scene = new Scene();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    texture.dispose();
    scene.clear();
    renderer?.dispose();
  };

  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
    const surface = renderer;
    surface.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scene.background = new Color(0x060906);
    const camera = new PerspectiveCamera(48, 1, 0.1, 180);
    scene.add(new AmbientLight(0xc7efbf, 1.8));
    const light = new DirectionalLight(0xf3f1df, 3);
    light.position.set(8, 20, 12);
    scene.add(light);

    const boxGeometry = new BoxGeometry(1, 1, 1);
    geometries.add(boxGeometry);
    const material = (color: number) => {
      const result = new MeshStandardMaterial({ color, roughness: 0.8 });
      materials.add(result);
      return result;
    };
    const concrete = material(0x28332a);
    const metal = material(0x788774);
    const dark = material(0x101910);
    const signal = material(0xc7efbf);
    const box = (parent: Group | Scene, size: [number, number, number], position: [number, number, number], finish: Material) => {
      const mesh = new Mesh(boxGeometry, finish);
      mesh.scale.set(...size);
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    };

    const city = new Group();
    scene.add(city);
    const mapGeometry = new PlaneGeometry(54, 36);
    geometries.add(mapGeometry);
    const mapMaterial = new MeshBasicMaterial({ map: texture, transparent: true, side: DoubleSide });
    materials.add(mapMaterial);
    const map = new Mesh(mapGeometry, mapMaterial);
    map.rotation.x = -Math.PI / 2;
    city.add(map);
    // Leave the centre clear so the camera can pass through the entrance.
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 7; column++) {
        const x = (column - 3) * 6;
        const z = (row - 2) * 6;
        if (Math.abs(x) < 7 && Math.abs(z) < 7) continue;
        const height = 0.7 + ((row * 7 + column * 3) % 5) * 0.45;
        box(city, [2.4, height, 2], [x, height / 2, z], concrete);
      }
    }
    const entrance = new Group();
    city.add(entrance);
    box(entrance, [5, 0.3, 4], [0, 0.2, 0], metal);
    box(entrance, [0.2, 3, 0.2], [-2.3, 1.6, -1.8], signal);
    box(entrance, [0.2, 3, 0.2], [2.3, 1.6, -1.8], signal);
    box(entrance, [5, 0.5, 0.3], [0, 3, -1.8], signal);
    const entranceLeft = box(entrance, [2.4, 0.15, 3.8], [-1.2, 0.4, 0], dark);
    const entranceRight = box(entrance, [2.4, 0.15, 3.8], [1.2, 0.4, 0], dark);

    const station = new Group();
    scene.add(station);
    box(station, [60, 0.4, 8], [0, -8, 5], concrete);
    box(station, [60, 0.1, 0.15], [0, -7.75, 1.7], signal);
    box(station, [60, 7, 0.5], [0, -4.5, -3.5], concrete);
    for (const x of [-24, -16, -8, 8, 16, 24]) {
      box(station, [0.4, 7, 0.4], [x, -4.5, 7.8], metal);
      box(station, [3, 0.08, 0.3], [x, -1.3, 3], signal);
    }
    for (const z of [-0.8, 0.8]) box(station, [100, 0.1, 0.1], [0, -8, z], metal);

    const train = new Group();
    scene.add(train);
    box(train, [12, 0.3, 2.8], [0, -7.6, 0], metal);
    box(train, [12, 0.3, 2.8], [0, -4.2, 0], metal);
    box(train, [12, 3.4, 0.15], [0, -5.9, -1.35], dark);
    for (const x of [-4.1, 4.1]) {
      box(train, [3.6, 3.4, 0.15], [x, -5.9, 1.35], metal);
      box(train, [2.8, 1.1, 0.18], [x, -5.35, 1.45], dark);
      box(train, [3.6, 0.12, 0.18], [x, -6.5, 1.45], signal);
    }
    const leftDoor = box(train, [1.1, 3.1, 0.18], [-0.55, -5.9, 1.4], metal);
    const rightDoor = box(train, [1.1, 3.1, 0.18], [0.55, -5.9, 1.4], metal);

    const board = box(station, [7, 3.5, 0.15], [0, -4.8, 5], dark);
    box(station, [7.2, 0.06, 0.2], [0, -3.02, 5], signal);
    box(station, [0.15, 1.4, 0.15], [-2.8, -7.15, 5], metal);
    box(station, [0.15, 1.4, 0.15], [2.8, -7.15, 5], metal);

    const corner = new Vector3();
    const centre = new Vector3();
    let lastWidth = 0;
    let lastHeight = 0;

    return {
      render(progress, width, height) {
        const hidden: BoardProjection = { x: 0, y: 0, width: 0, height: 0, visible: false };
        if (disposed || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return { board: hidden };
        if (width !== lastWidth || height !== lastHeight) {
          surface.setSize(width, height, false);
          camera.aspect = width / height;
          // Keep the final announcement in frame on narrow screens.
          camera.fov = 2 * Math.atan(Math.tan(24 * Math.PI / 180) / Math.min(1, camera.aspect * 0.8)) * 180 / Math.PI;
          camera.updateProjectionMatrix();
          lastWidth = width;
          lastHeight = height;
        }
        const sample = sampleMetroJourney(progress);
        camera.position.set(...sample.camera);
        camera.lookAt(...sample.target);
        city.visible = sample.cityOpacity > 0;
        mapMaterial.opacity = sample.cityOpacity;
        entranceLeft.position.x = -1.2 - sample.entranceOpen * 2.5;
        entranceRight.position.x = 1.2 + sample.entranceOpen * 2.5;
        train.position.x = -32 * (1 - sample.trainProgress);
        leftDoor.position.x = -0.55 - sample.doorsOpen * 1.1;
        rightDoor.position.x = 0.55 + sample.doorsOpen * 1.1;
        surface.render(scene, camera);

        board.getWorldPosition(centre);
        centre.project(camera);
        const points = [[-0.5, -0.5], [-0.5, 0.5], [0.5, -0.5], [0.5, 0.5]].map(([x, y]) => {
          corner.set(x, y, 0.51).applyMatrix4(board.matrixWorld).project(camera);
          return { x: (corner.x + 1) * width / 2, y: (1 - corner.y) * height / 2 };
        });
        const left = Math.min(...points.map(point => point.x));
        const right = Math.max(...points.map(point => point.x));
        const top = Math.min(...points.map(point => point.y));
        const bottom = Math.max(...points.map(point => point.y));
        return { board: {
          x: (left + right) / 2, y: (top + bottom) / 2,
          width: right - left, height: bottom - top,
          visible: sample.boardOpacity > 0 && centre.z >= -1 && centre.z <= 1 && points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)),
        } };
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
