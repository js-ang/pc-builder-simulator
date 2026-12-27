// The showroom: camera, lights, rotation, picking and drawing.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Category } from '../types.ts';
import { setRgbTime, sweep } from './kit.ts';

export interface Hit { category: Category; partId: string | null }
/** Looks like the page's background once the picture is developed. */
const NIGHT = 0x202a35;
/** Every model is scaled to this radius, so a processor fills the view as well as a full PC. */
const RADIUS = 2.4;

export class Stage {
  onPick: (hit: Hit) => void = () => {};
  onHover: (hit: Hit | null, x: number, y: number) => void = () => {};

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.05, 80);
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly inside = new THREE.PointLight(0xdfeaff, 0, 7, 1.6);
  private content: THREE.Object3D | null = null;
  private spinning: THREE.Object3D[] = [];
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private dirty = true;
  private move: { from: THREE.Vector3; to: THREE.Vector3; targetFrom: THREE.Vector3; targetTo: THREE.Vector3; start: number } | null = null;
  /** What the camera was last fitted to. Cleared once the user turns or zooms. */
  private framed: { size: THREE.Vector3; view: 'pc' | 'part' } | null = null;
  private pointer: { x: number; y: number } | null = null;
  private readonly host: HTMLElement;

  constructor(host: HTMLElement) {
    this.host = host;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true;
    host.append(r.domElement);

    this.scene.background = new THREE.Color(NIGHT);
    this.scene.fog = new THREE.Fog(NIGHT, 12, 24);
    const pmrem = new THREE.PMREMGenerator(r);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    room.dispose();
    pmrem.dispose();
    this.lights();

    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 18;
    this.controls.addEventListener('change', () => (this.dirty = true));
    this.controls.addEventListener('start', () => { this.move = null; this.framed = null; });

    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.5, 1));
    this.composer.addPass(new OutputPass());

    this.picking(r.domElement);
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    r.setAnimationLoop((t) => this.frame(t));
  }

  /** Shows a model. Set keepView when only the parts changed, so the camera stays where the user left it. */
  show(model: THREE.Object3D, view: 'pc' | 'part', keepView = false): void {
    if (this.content) {
      this.scene.remove(this.content);
      this.content.traverse((o) => { if (o instanceof THREE.Mesh && (o.userData.own || o.geometry instanceof THREE.TubeGeometry)) o.geometry.dispose(); });
    }
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const centre = bounds.getCenter(new THREE.Vector3());
    const scale = (RADIUS * 2) / size.length();
    const holder = new THREE.Group();
    model.position.set(-centre.x, -bounds.min.y, -centre.z);
    holder.add(model);
    holder.scale.setScalar(scale);
    this.scene.add(holder);
    this.content = holder;
    sweep();
    this.spinning = [];
    model.traverse((o) => { if (o.userData.spin) this.spinning.push(o); });
    const height = size.y * scale;
    this.inside.intensity = view !== 'pc' ? 0 : model.userData.white ? 0.12 : 2.2;
    this.inside.position.set(size.x * scale * 0.24, height * 0.8, size.z * scale * 0.3);
    if (!keepView) this.fly(size.multiplyScalar(scale), view);
    this.dirty = true;
  }

  /** Moves the camera to where a model of this size just fills the view. */
  private fly(size: THREE.Vector3, view: 'pc' | 'part', jump = false): void {
    this.framed = { size, view };
    const target = new THREE.Vector3(0, size.y / 2, 0);
    const direction = (view === 'pc' ? new THREE.Vector3(0.5, 0.24, 1) : new THREE.Vector3(0.42, 0.34, 1)).normalize();
    const tanY = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 0.84;
    const tanX = tanY * this.camera.aspect;
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
    const up = direction.clone().cross(right);
    let distance = 0;
    for (let i = 0; i < 8; i++) {
      const corner = new THREE.Vector3(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5).multiply(size);
      distance = Math.max(distance, corner.dot(direction) + Math.max(Math.abs(corner.dot(right)) / tanX, Math.abs(corner.dot(up)) / tanY));
    }
    const to = target.clone().add(direction.multiplyScalar(distance));
    if (jump || this.calm.matches || !this.camera.position.lengthSq()) {
      this.camera.position.copy(to);
      this.controls.target.copy(target);
      this.move = null;
    } else {
      this.move = { from: this.camera.position.clone(), to, targetFrom: this.controls.target.clone(), targetTo: target, start: performance.now() };
    }
  }

  private lights(): void {
    // A warm lamp from the front, a cool one behind to draw the edges.
    const key = new THREE.SpotLight(0xffe2b8, 125, 30, 0.42, 0.7, 1.9);
    key.position.set(4.2, 8.5, 6.2);
    key.target.position.set(0, 1.2, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 3;
    key.shadow.camera.far = 20;
    key.shadow.normalBias = 0.02;
    key.shadow.bias = -0.0004;
    const rim = new THREE.DirectionalLight(0x8fb7ff, 2.2);
    rim.position.set(-6, 1.6, -6);
    const fill = new THREE.DirectionalLight(0xbfd2e6, 0.6);
    fill.position.set(-5, 2, 7);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 96), new THREE.MeshStandardMaterial({ color: 0x171d25, roughness: 0.7, metalness: 0, envMapIntensity: 0.2 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.012;
    floor.receiveShadow = true;
    // A soft light that travels with the viewer, so the back is never black.
    const viewer = new THREE.DirectionalLight(0xe6eef6, 1.5);
    viewer.position.set(0, 0.6, 1);
    this.camera.add(viewer, viewer.target);
    viewer.target.position.set(0, 0, -5);
    this.scene.add(this.camera, key, key.target, rim, fill, floor, this.inside);
  }

  private picking(el: HTMLElement): void {
    const ray = new THREE.Raycaster();
    const hitAt = (x: number, y: number): Hit | null => {
      if (!this.content) return null;
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
      let behindGlass: Hit | null = null;
      for (const h of ray.intersectObject(this.content, true)) {
        if (!(h.object instanceof THREE.Mesh)) continue;
        let o: THREE.Object3D | null = h.object;
        while (o && !o.userData.category) o = o.parent;
        if (!o) continue;
        const hit: Hit = { category: o.userData.category, partId: o.userData.partId };
        // Look through glass, mesh and the outline of a missing case to the parts inside.
        if (h.object.userData.passThrough || (hit.category === 'case' && hit.partId === null)) { behindGlass ??= hit; continue; }
        return hit;
      }
      return behindGlass;
    };
    let down: { x: number; y: number } | null = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; this.onHover(null, 0, 0); });
    el.addEventListener('pointerup', (e) => {
      const still = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5;
      down = null;
      if (!still || e.button !== 0) return;
      const hit = hitAt(e.clientX, e.clientY);
      if (hit) this.onPick(hit);
    });
    el.addEventListener('pointermove', (e) => { this.pointer = down || e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerleave', () => { this.pointer = null; this.onHover(null, 0, 0); });
    this.hoverCheck = () => {
      if (!this.pointer) return;
      const { x, y } = this.pointer;
      this.pointer = null;
      const hit = hitAt(x, y);
      el.style.cursor = hit ? 'pointer' : 'grab';
      const r = el.getBoundingClientRect();
      this.onHover(hit, x - r.left, y - r.top);
    };
  }
  private hoverCheck: () => void = () => {};

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    if (this.framed) this.fly(this.framed.size, this.framed.view, true);
    this.dirty = true;
  }

  private last = 0;
  private frame(t: number): void {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    if (this.move) {
      const k = Math.min(1, (performance.now() - this.move.start) / 650);
      const e = 1 - Math.pow(1 - k, 3);
      this.camera.position.lerpVectors(this.move.from, this.move.to, e);
      this.controls.target.lerpVectors(this.move.targetFrom, this.move.targetTo, e);
      if (k === 1) this.move = null;
      this.dirty = true;
    }
    this.controls.update();
    this.hoverCheck();
    if (!this.calm.matches && this.spinning.length) {
      for (const o of this.spinning) o.rotation.z -= dt * 5;
      setRgbTime(t / 1000);
      this.dirty = true;
    }
    if (this.dirty) { this.dirty = false; this.composer.render(dt); }
  }

  /** Numbers used while testing. */
  stats() { return { ...this.renderer.info.render, ...this.renderer.info.memory }; }
}
