import { Group, Matrix4, Mesh, Raycaster, Vector3 } from "three";
import { BOARD_COACH, sampleMetroCinematic } from "../metro-cinematic";
import type { MetroTrain } from "./train";

/** QA-only swept eye-path test against actual triangles, not placeholder bounds. */
export function inspectCameraClearance(train: MetroTrain, stations: Group[], geography: Group) {
  const hits: { progress: number; asset: string; distance: number }[] = [];
  const ray = new Raycaster();
  const meshes = (groups: Group[]) => {
    const result: Mesh[] = [];
    groups.forEach(group => group.traverse(object => { if (object instanceof Mesh && !object.userData.lodProxy) result.push(object); }));
    return result;
  };
  const fixed = meshes([...stations, geography]);
  stations.forEach(group => group.updateMatrixWorld(true)); geography.updateMatrixWorld(true);
  const coach = train.coaches[BOARD_COACH].group;
  const moving = meshes([coach]);
  const test = (from: Vector3, to: Vector3, assets: Mesh[], p: number) => {
    const direction = to.clone().sub(from), length = direction.length();
    if (length < 1e-7) return;
    ray.set(from, direction.normalize()); ray.near = 0.001; ray.far = length;
    const first = ray.intersectObjects(assets, false)[0];
    if (first && hits.length < 40) hits.push({ progress: p, asset: first.object.name, distance: first.distance });
  };
  for (const [start, end] of [[.27, .55], [.55, .79], [.79, 1]]) {
    let previous = sampleMetroCinematic(start);
    train.update(previous.trainDistance, previous.door, previous.wheelAngle); train.root.updateMatrixWorld(true);
    let previousLocal = new Vector3(...previous.eye).applyMatrix4(new Matrix4().copy(coach.matrixWorld).invert());
    for (let p = start + .0005; p <= end; p += .0005) {
      const current = sampleMetroCinematic(p);
      test(new Vector3(...previous.eye), new Vector3(...current.eye), fixed, p);
      train.update(current.trainDistance, current.door, current.wheelAngle); train.root.updateMatrixWorld(true);
      const local = new Vector3(...current.eye).applyMatrix4(new Matrix4().copy(coach.matrixWorld).invert());
      test(previousLocal.clone().applyMatrix4(coach.matrixWorld), local.clone().applyMatrix4(coach.matrixWorld), moving, p);
      previous = current; previousLocal = local;
    }
  }
  return { sampledSegments: 1460, intersections: hits };
}
