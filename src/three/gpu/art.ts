// Simplified maker emblems, drawn around 0,0 in a square of about 2 x 2.
type Ctx = CanvasRenderingContext2D;
export type Art = (g: Ctx, color: string) => void;

/** Draws an emblem at a point with a given half-height. */
export function stamp(g: Ctx, art: Art, x: number, y: number, size: number, color: string, turn = 0): void {
  g.save(); g.translate(x, y); g.rotate((turn * Math.PI) / 180); g.scale(size, size); art(g, color); g.restore();
}

/** A coiled dragon with a raised head. */
export const dragon: Art = (g, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0.62, -0.55); g.lineTo(0.38, -0.78); g.lineTo(0.2, -0.72); g.lineTo(0.28, -0.95); g.lineTo(0.02, -0.72);
  g.bezierCurveTo(-0.4, -0.72, -0.72, -0.35, -0.6, 0.02); g.bezierCurveTo(-0.5, 0.3, -0.05, 0.26, 0.05, 0.42); g.bezierCurveTo(0.1, 0.6, -0.25, 0.66, -0.45, 0.42);
  g.lineTo(-0.72, 0.3); g.bezierCurveTo(-0.62, 0.8, -0.1, 0.98, 0.22, 0.78); g.bezierCurveTo(0.55, 0.52, 0.3, 0.12, -0.05, 0.02); g.bezierCurveTo(-0.35, -0.08, -0.3, -0.38, 0.02, -0.42);
  g.lineTo(0.3, -0.4); g.lineTo(0.42, -0.26); g.lineTo(0.56, -0.38);
  g.moveTo(-0.62, -0.42); g.lineTo(-0.98, -0.5); g.lineTo(-0.72, -0.12); g.lineTo(-0.95, 0.02); g.lineTo(-0.62, 0.12);
  g.moveTo(0.4, 0.75); g.bezierCurveTo(0.7, 0.62, 0.85, 0.3, 0.62, 0.12); g.lineTo(0.95, 0.2); g.bezierCurveTo(0.98, 0.6, 0.72, 0.85, 0.4, 0.75);
  g.fill();
};
export const shield = (inner: Art): Art => (g, color) => {
  g.strokeStyle = color; g.lineWidth = 0.09; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -1); g.lineTo(0.82, -0.72); g.bezierCurveTo(0.85, 0.2, 0.5, 0.75, 0, 1); g.bezierCurveTo(-0.5, 0.75, -0.85, 0.2, -0.82, -0.72); g.closePath(); g.stroke();
  g.save(); g.scale(0.62, 0.62); inner(g, color); g.restore();
};
export const dragonShield = shield(dragon);
/** Faceted gem split in panes. */
export const gem: Art = (g, color) => {
  g.fillStyle = color;
  for (const s of [[[-0.05, -1], [-0.05, -0.1], [-0.7, -0.1], [-0.7, -0.72]], [[0.05, -1], [0.7, -0.72], [0.7, -0.1], [0.05, -0.1]], [[-0.7, 0.02], [-0.05, 0.02], [-0.05, 1], [-0.7, 0.5]], [[0.05, 0.02], [0.7, 0.02], [0.7, 0.5], [0.05, 1]]]) {
    g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!))); g.fill();
  }
};
/** Falcon head. */
export const falcon: Art = (g, color) => {
  g.fillStyle = color; g.beginPath();
  g.moveTo(-0.95, -0.35); g.bezierCurveTo(-0.3, -0.85, 0.5, -0.8, 0.95, -0.1); g.lineTo(0.55, 0.05); g.lineTo(0.62, 0.42); g.bezierCurveTo(0.3, 0.12, -0.05, 0.1, -0.3, 0.3); g.lineTo(-0.12, 0.75); g.bezierCurveTo(-0.6, 0.5, -0.75, 0.1, -0.55, -0.15); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0.1, -0.35); g.lineTo(0.6, -0.22); g.lineTo(0.2, -0.1); g.fill(); g.globalCompositeOperation = 'source-over';
};
export const devil: Art = (g, color) => {
  g.fillStyle = color; g.beginPath();
  g.moveTo(-0.7, -0.95); g.bezierCurveTo(-0.65, -0.55, -0.45, -0.42, -0.2, -0.42); g.lineTo(0, -0.25); g.lineTo(0.2, -0.42); g.bezierCurveTo(0.45, -0.42, 0.65, -0.55, 0.7, -0.95); g.bezierCurveTo(1, -0.4, 0.8, 0, 0.62, 0.12); g.lineTo(0.35, 0.6); g.lineTo(0, 0.98); g.lineTo(-0.35, 0.6); g.lineTo(-0.62, 0.12); g.bezierCurveTo(-0.8, 0, -1, -0.4, -0.7, -0.95); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-0.5, -0.12); g.lineTo(-0.12, 0.12); g.lineTo(-0.42, 0.14); g.moveTo(0.5, -0.12); g.lineTo(0.12, 0.12); g.lineTo(0.42, 0.14); g.fill(); g.globalCompositeOperation = 'source-over';
};
/** Pointed wings used as an iGame-style mark. */
export const blades: Art = (g, color) => {
  g.fillStyle = color;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.08, 0.9); g.lineTo(s * 0.95, -0.7); g.lineTo(s * 0.55, -0.62); g.lineTo(s * 0.08, 0.25); g.moveTo(s * 0.08, 0.05); g.lineTo(s * 0.42, -0.6); g.lineTo(s * 0.08, -0.85); g.fill(); }
};
/** Mountain eagle head used by the Gigabyte Eagle line is close to the falcon, so it shares it. */
export const crown: Art = (g, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(-0.9, 0.6); g.lineTo(-0.95, -0.4); g.lineTo(-0.45, 0.1); g.lineTo(0, -0.8); g.lineTo(0.45, 0.1); g.lineTo(0.95, -0.4); g.lineTo(0.9, 0.6); g.fill(); };
/** A toothed gear with a hollow middle. */
export const cog: Art = (g, color) => {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = i % 4 < 2 ? 1 : 0.8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.moveTo(0.55, 0); g.arc(0, 0, 0.55, 0, Math.PI * 2, true); g.fill();
};
export const flame: Art = (g, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-0.9, 0.7, -0.8, 0, -0.35, -0.35); g.bezierCurveTo(-0.3, 0, -0.15, 0.05, -0.05, -0.05); g.bezierCurveTo(0.1, -0.35, -0.1, -0.7, 0.05, -1); g.bezierCurveTo(0.75, -0.5, 1, 0.6, 0, 1); g.fill(); };
