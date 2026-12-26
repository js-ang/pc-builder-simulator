import { PARTS } from '../src/data.ts';
import type { Build, Category, PartMap } from '../src/types.ts';

export function part<C extends Category>(c: C, name: string): PartMap[C] {
  const p = PARTS[c].find((x) => x.name === name) ?? PARTS[c].find((x) => x.name.includes(name));
  if (!p) throw new Error(`No ${c} called ${name}`);
  return p;
}
/** A complete AM5 build with no problems. */
export function goodBuild(change: Partial<Build> = {}): Build {
  return {
    cpu: part('cpu', '9800X3D'), motherboard: part('motherboard', 'ASUS TUF Gaming B850-Plus WiFi'),
    ram: { part: part('ram', 'Corsair Vengeance 32GB'), qty: 1 }, gpu: part('gpu', 'RTX 5070 Ti'),
    storage: [{ part: part('storage', 'Samsung 990 PRO 2TB'), qty: 1 }], cooler: part('cooler', 'Dark Rock Pro 5'),
    psu: part('psu', 'RM1000e'), case: part('case', 'Fractal Design North XL'), fan: [], ...change,
  };
}
