import { describe, expect, it } from 'vitest';
import { PARTS } from '../src/data.ts';
import { boardLook } from '../src/three/boards.ts';
import { caseLook } from '../src/three/cases.ts';
import { coolerLook } from '../src/three/cooling.ts';
import { driveLook } from '../src/three/drives.ts';
import { fanLook } from '../src/three/fans.ts';
import { designOf } from '../src/three/gpu/index.ts';
import { ramLook } from '../src/three/memory.ts';
import { psuLook } from '../src/three/power.ts';

/** Names of the parts that would only get the plain stand-in model. */
const without = <T extends { name: string }>(list: readonly T[], has: (p: T) => unknown): string[] => list.filter((p) => !has(p)).map((p) => p.name);

// Skipped on GitHub: a new part without a design gets a plain model and must not stop the site from updating.
describe.skipIf(process.env.CI)('every part in the lists has a design of its product line', () => {
  it('graphics cards', () => expect(without(PARTS.gpu, designOf)).toEqual([]));
  it('cases', () => expect(without(PARTS.case, (p) => caseLook(p.name))).toEqual([]));
  it('motherboards', () => expect(without(PARTS.motherboard, boardLook)).toEqual([]));
  it('coolers', () => expect(without(PARTS.cooler, coolerLook)).toEqual([]));
  it('fans', () => expect(without(PARTS.fan, (p) => fanLook(p.name))).toEqual([]));
  it('memory', () => expect(without(PARTS.ram, ramLook)).toEqual([]));
  it('drives', () => expect(without(PARTS.storage, driveLook)).toEqual([]));
  it('power supplies', () => expect(without(PARTS.psu, psuLook)).toEqual([]));
});
