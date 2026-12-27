// Picks the design that matches a card's product line and generation.
import type * as THREE from 'three';
import type { Gpu } from '../../types.ts';
import { bake } from '../shapes.ts';
import { strix30, strix40, tuf40 } from './asus.ts';
import { founders50 } from './founders.ts';
import type { Card } from './frame.ts';
import { ASUS } from './asusLooks.ts';
import { AMD_BRANDS } from './amdBrands.ts';
import { NVIDIA_BRANDS } from './nvidiaBrands.ts';
import { MSI } from './msi.ts';
import { type Design, styled } from './styled.ts';

/** Designs with a builder of their own. */
const OWN: [name: RegExp, chip: RegExp, design: (p: Gpu) => Card][] = [
  [/Founders Edition/, /RTX 50/, founders50],
  [/^ASUS ROG Strix/, /RTX 40/, strix40],
  [/^ASUS ROG Strix/, /RTX 30/, strix30],
  [/^ASUS TUF/, /RTX 40/, tuf40],
];
/** Designs described in the brand files. The first match wins. */
const LOOKS: Record<string, Design[]> = { ASUS, MSI, ...NVIDIA_BRANDS, ...AMD_BRANDS };

/** Name of the design a card uses, or null when it has none yet. */
export function designOf(p: Gpu): string | null {
  const own = OWN.find(([name, chip]) => name.test(p.name) && chip.test(p.chip));
  return own ? own[2].name : findLook(p)?.key ?? null;
}
const findLook = (p: Gpu): Design | undefined => LOOKS[p.brand]?.find((d) => d.name.test(p.name) && (d.chip?.test(p.chip) ?? true) && (d.fits?.(p) ?? true));

/** The card as it sits in a case: length along +x, fans facing down. Null when it has no own design yet. */
export function realCard(p: Gpu): THREE.Group | null {
  const own = OWN.find(([name, chip]) => name.test(p.name) && chip.test(p.chip)), look = own ? undefined : findLook(p);
  if (!own && !look) return null;
  const g = bake((own ? own[2](p) : styled(p, look!.key, look!.look)).g);
  g.rotation.x = Math.PI / 2;
  g.position.z = 4;
  return g;
}
