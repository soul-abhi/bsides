import { BoxGeometry, Group, InstancedMesh, MeshBasicMaterial, Object3D } from "three";
import { BlueprintBuilder } from "./blueprint";
import { railLocal, railPose, TRACK_LENGTH } from "../metro-cinematic";

export function createElevatedRailway() {
  const root = new Group(); root.name = "Blue-Line:OSM-43766190";
  // Small spatial batches permit frustum culling along the actual curved corridor.
  for (let start = 0; start < TRACK_LENGTH; start += 160) {
    const b = new BlueprintBuilder(`viaduct:${start}`, "#858585");
    const end = Math.min(start + 160, TRACK_LENGTH);
    for (let d = start; d < end; d += 8) {
      const length = Math.min(8, end - d), pose = railPose(d + length / 2);
      b.box([4.6, 0.8, length + 0.025], [pose.position.x, 12.9, pose.position.z], [0, pose.yaw, 0]);
      b.box([2.7, 1.1, length + 0.025], [pose.position.x, 11.95, pose.position.z], [0, pose.yaw, 0]);
      for (const x of [-2.18, 2.18]) {
        b.box([0.17, 0.7, length], railLocal(d + length / 2, [x, -0.25, 0]), [0, pose.yaw, 0]);
      }
      for (const x of [-0.8375, 0.8375]) {
        b.box([0.07, 0.14, length + 0.03], railLocal(d + length / 2, [x, -0.07, 0]), [0, pose.yaw, 0]);
      }
    }
    for (let d = start + 12; d < end; d += 28) {
      const pose = railPose(d);
      b.cylinder(0.72, 11, [pose.position.x, 5.5, pose.position.z], [0, 0, 0], 12);
      b.box([4.3, 0.7, 1.2], [pose.position.x, 11, pose.position.z], [0, pose.yaw, 0]);
      b.box([2.5, 0.45, 2.5], [pose.position.x, 0.2, pose.position.z], [0, pose.yaw, 0]);
      // Blue Line uses overhead catenary, not a third rail.
      b.beam(railLocal(d, [-2.4, -0.5, 0]), railLocal(d, [-2.4, 5.5, 0]), 0.055);
      b.beam(railLocal(d, [-2.4, 5.5, 0]), railLocal(d, [0.4, 5.5, 0]), 0.04);
      b.beam(railLocal(d, [-2.4, 4.1, 0]), railLocal(d, [-0.25, 5.5, 0]), 0.03);
      b.cylinder(0.09, 0.35, railLocal(d, [0, 5.15, 0]), [0, 0, 0], 7);
    }
    for (let d = start; d < end; d += 4) {
      b.line(railLocal(d, [0, 4.9, 0]), railLocal(Math.min(d + 4, TRACK_LENGTH), [0, 4.9, 0]));
      b.line(railLocal(d, [0, 6, 0]), railLocal(Math.min(d + 4, TRACK_LENGTH), [0, 6, 0]));
    }
    root.add(b.finish());
  }
  const count = Math.floor(TRACK_LENGTH / 0.66);
  const sleepers = new InstancedMesh(new BoxGeometry(2.5, 0.14, 0.22), new MeshBasicMaterial({ color: "#272727" }), count);
  sleepers.name = "instanced-prestressed-sleepers";
  const dummy = new Object3D();
  for (let i = 0; i < count; i++) {
    const pose = railPose(i * 0.66); dummy.position.copy(pose.position); dummy.position.y -= 0.22;
    dummy.rotation.y = pose.yaw; dummy.updateMatrix(); sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true; sleepers.computeBoundingSphere(); root.add(sleepers);
  return root;
}
