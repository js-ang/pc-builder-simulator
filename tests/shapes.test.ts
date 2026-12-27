import { expect, test } from 'vitest';
import { circle, cut, extrude, rect } from '../src/three/shapes.ts';

/** Area of the triangles lying in the plane z. */
function face(g: ReturnType<typeof extrude>, z: number): number {
  const p = g.attributes.position!;
  let a = 0;
  for (let i = 0; i < p.count; i += 3) {
    if ([0, 1, 2].some((k) => Math.abs(p.getZ(i + k) - z) > 1e-3)) continue;
    a += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getY(i + 2) - p.getY(i)) - (p.getX(i + 2) - p.getX(i)) * (p.getY(i + 1) - p.getY(i))) / 2;
  }
  return a;
}

test('a fan opening stays open when the wall beside it is thinner than the bevel', () => {
  for (const wall of [0.2, 0.6, 1.1, 3]) {
    const g = extrude(cut(rect(0, 0, 100, 100), circle(40 + wall, 50, 40, 96)), 0, 5, 0.7);
    expect(face(g, 5)).toBeLessThan(100 * 100 - Math.PI * 40 * 40 + 30);
    expect(face(g, 5)).toBeGreaterThan(3500);
  }
});

test('cutting everything away gives an empty panel instead of an error', () => {
  expect(cut(rect(0, 0, 10, 10), rect(-1, -1, 11, 11))).toEqual([]);
  expect(extrude([], 0, 1).attributes.position).toBeUndefined();
});
