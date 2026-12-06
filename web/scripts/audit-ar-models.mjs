import { readFile } from 'node:fs/promises';
import { Box3, Matrix4, Quaternion, Vector3 } from 'three';
import { demoProducts } from '../../server/prisma/product-detail-demo-catalog.ts';

let failures = 0;
for (const product of demoProducts) {
  const file = new URL(`../public/assets/demo-catalog/${product.slug}/standard.glb`, import.meta.url);
  const data = await readFile(file);
  if (data.toString('ascii', 0, 4) !== 'glTF' || data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) throw new Error(`Invalid GLB: ${product.slug}`);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
  const bounds = new Box3();
  function visit(index, parent) {
    const node = gltf.nodes[index];
    const local = node.matrix ? new Matrix4().fromArray(node.matrix) : new Matrix4().compose(
      new Vector3().fromArray(node.translation ?? [0, 0, 0]),
      new Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]),
      new Vector3().fromArray(node.scale ?? [1, 1, 1]));
    const world = parent.clone().multiply(local);
    for (const primitive of gltf.meshes?.[node.mesh]?.primitives ?? []) {
      const accessor = gltf.accessors[primitive.attributes.POSITION];
      if (!accessor?.min || !accessor?.max) throw new Error(`Missing position bounds: ${product.slug}`);
      bounds.union(new Box3(new Vector3().fromArray(accessor.min), new Vector3().fromArray(accessor.max)).applyMatrix4(world));
    }
    for (const child of node.children ?? []) visit(child, world);
  }
  for (const node of gltf.scenes[gltf.scene ?? 0].nodes ?? []) visit(node, new Matrix4());
  if (bounds.isEmpty()) throw new Error(`No geometry: ${product.slug}`);
  const size = bounds.getSize(new Vector3()).multiplyScalar(1000);
  const actual = [size.x, size.z, size.y];
  const ok = actual.every((n, i) => Math.abs(n - product.dimensions[i]) <= Math.max(5, product.dimensions[i] * 0.02));
  console.log(`${ok ? 'PASS' : 'FAIL'} ${product.slug}: model ${actual.map(Math.round).join(' × ')} mm; catalog ${product.dimensions.join(' × ')} mm`);
  if (!ok) failures++;
}
if (failures) process.exitCode = 1;
