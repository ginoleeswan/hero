// The daily packet as one three.js scene: a foil packet with five vinyl stickers
// on it. Stickers peel by hand, fly to their place on the page and stay there;
// each one leaves a rip in the foil; at the end the packet bursts and the hero
// comes out as a sticker of their own.
//
// Plain TypeScript with no React in it. PacketScene.dom.tsx owns one of these
// and tells it what to show. Everything on screen is measured in pixels by the
// layout (lib/game/packetLayout) and converted here, so the page and the scene
// cannot disagree about where something is.
import * as THREE from 'three';
import { STICKER_SIZE, STICKER_SPOTS, type Box } from '../../../lib/game/packetLayout';
import type { ClueKind } from '../../../lib/game/packets';
import type { Finish } from '../../../lib/game/packetRules';
import {
  FOIL_FRAG,
  FOIL_VERT,
  HOLES,
  PACKET_H,
  PACKET_W,
  SHADOW_FRAG,
  SHADOW_VERT,
  VINYL_FRAG,
  VINYL_VERT,
} from './shaders';

type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const easeOut: Ease = (t) => 1 - Math.pow(1 - t, 4);
const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeBack: Ease = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

/** How far a sticker lies curled when nobody is touching it. */
const REST = 0.06;
const FIELD_OF_VIEW = 26;

interface Vinyl {
  id: ClueKind | 'prize';
  index: number;
  group: THREE.Group;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  w: number;
  h: number;
  dir: THREE.Vector2;
  /** Half its length along the peel. */
  reach: number;
  rest: number;
  /** Off the packet: flying, or landed in its slot. */
  gone: boolean;
  pixels: ImageData;
}

export interface PacketOptions {
  canvas: HTMLCanvasElement;
  painting: HTMLCanvasElement;
  print: HTMLCanvasElement;
  backing: HTMLCanvasElement;
  /** The face, in scene units from the middle of the packet. */
  face: { x: number; y: number };
  stickers: { id: ClueKind; art: HTMLCanvasElement }[];
  reduced: boolean;
  sound: (kind: 'peel' | 'slap', volume?: number) => void;
  /** The player took a sticker off by hand. */
  onPeel: (id: ClueKind) => void;
}

export type PacketEngine = ReturnType<typeof createPacket>;

export function createPacket(options: PacketOptions) {
  const { canvas, face, reduced, sound } = options;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40);
  const light = new THREE.Vector3(-0.5, 1.1, 1.9);
  const aim = light.clone();
  // `packet` leans toward the pointer. Stickers that have come off live on
  // `scene` instead, so the page does not appear to tilt with it.
  const home = new THREE.Group();
  const packet = new THREE.Group();
  home.add(packet);
  scene.add(home);

  const textures: THREE.Texture[] = [];
  const texture = (source: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(source);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    textures.push(t);
    return t;
  };

  // ── time ──────────────────────────────────────────────────────────────────
  interface Tween {
    start: number;
    ms: number;
    step: (k: number) => void;
    ease: Ease;
    done: () => void;
  }
  const tweens = new Set<Tween>();
  let dirty = true;
  const tween = (ms: number, step: (k: number) => void, ease: Ease = easeOut, wait = 0) =>
    new Promise<void>((done) => {
      if (reduced) {
        step(1);
        dirty = true;
        done();
        return;
      }
      tweens.add({ start: performance.now() + wait, ms, step, ease, done });
    });
  const pause = (ms: number) => tween(ms, () => {}, linear);

  // ── the packet ────────────────────────────────────────────────────────────
  const plane = (w: number, h: number, z: number, order: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.z = z;
    mesh.renderOrder = order;
    packet.add(mesh);
    return mesh;
  };
  const shade = { uA: { value: 1 } };
  plane(
    1.7,
    2.2,
    -0.05,
    0.1,
    new THREE.ShaderMaterial({
      vertexShader: SHADOW_VERT,
      fragmentShader: SHADOW_FRAG,
      uniforms: shade,
      transparent: true,
      depthWrite: false,
    }),
  );
  const paint = new THREE.MeshBasicMaterial({ map: texture(options.painting), transparent: true });
  const PAINTING_H = 1.32;
  const painting = plane(1, PAINTING_H, 0, 0.2, paint);
  const print = texture(options.print);
  print.premultiplyAlpha = true;
  const FACE_GUARD = 0.28;
  const foil = {
    uPat: { value: print },
    uH: { value: Array.from({ length: HOLES }, () => new THREE.Vector3()) },
    uFace: { value: new THREE.Vector3(face.x, face.y, FACE_GUARD) },
    uLight: { value: light },
    uEdge: { value: 0 },
    uGlint: { value: -3 },
  };
  const wrapper = plane(
    PACKET_W,
    PACKET_H,
    0.002,
    0.5,
    new THREE.ShaderMaterial({
      vertexShader: FOIL_VERT,
      fragmentShader: FOIL_FRAG,
      uniforms: foil,
      transparent: true,
      depthWrite: false,
    }),
  );

  const RIP = 0.15;
  let ripped = 0;
  const grow = (hole: THREE.Vector3, to: number, ms: number, wait: number) => {
    const from = hole.z;
    return tween(ms, (k) => (hole.z = from + (to - from) * k), easeBack, wait);
  };
  /** Tear a hole. Every earlier one runs a little further, the way torn foil does. */
  function rip(x: number, y: number, wait: number) {
    const holes = foil.uH.value;
    for (let i = 0; i < ripped; i++) void grow(holes[i], holes[i].z + 0.022, 900, wait);
    const hole = holes[Math.min(ripped, HOLES - 2)];
    ripped += 1;
    hole.set(x, y, 0);
    void grow(hole, RIP, 820, wait);
  }

  // Scraps for the moment it bursts.
  const SCRAPS = 64;
  const scrap = new THREE.BufferGeometry();
  scrap.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([-0.5, -0.4, 0, 0.5, -0.3, 0, 0.1, 0.5, 0]), 3),
  );
  const scrapPaint = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true });
  const scraps = new THREE.InstancedMesh(scrap, scrapPaint, SCRAPS);
  const foilColours = ['#E77333', '#ffb27a', '#a83f16', '#fff0de', '#CE9B33', '#d9dde0'];
  for (let i = 0; i < SCRAPS; i++) {
    scraps.setColorAt(i, new THREE.Color(foilColours[i % foilColours.length]));
  }
  scraps.visible = false;
  scraps.renderOrder = 90;
  scraps.frustumCulled = false;
  packet.add(scraps);

  function scatter() {
    if (reduced) return;
    const at = new THREE.Object3D();
    const flights = Array.from({ length: SCRAPS }, (_, i) => {
      const angle = i * 2.39996;
      const far = 0.12 + 0.62 * Math.sqrt(i / SCRAPS);
      return {
        x: face.x + Math.cos(angle) * far * 0.8,
        y: face.y + Math.sin(angle) * far,
        vx: Math.cos(angle) * (0.5 + (i % 7) * 0.13),
        vy: Math.sin(angle) * (0.5 + (i % 5) * 0.16) + 0.75,
        vz: 0.5 + (i % 6) * 0.16,
        turn: (i % 9) * 0.7,
        spin: 4 + (i % 8) * 1.7,
        size: 0.028 + (i % 5) * 0.013,
        wait: far * 0.42,
      };
    });
    scraps.visible = true;
    void tween(
      1900,
      (k) => {
        flights.forEach((f, i) => {
          const t = Math.max(0, k * 1.9 - f.wait);
          at.position.set(
            f.x + f.vx * t * (1 - t * 0.18),
            f.y + f.vy * t - 1.45 * t * t,
            0.05 + f.vz * t * 0.55,
          );
          at.rotation.set(f.turn + f.spin * t, f.turn * 2 + f.spin * 0.8 * t, f.turn);
          at.scale.setScalar(t > 0 ? f.size : 0);
          at.updateMatrix();
          scraps.setMatrixAt(i, at.matrix);
        });
        scraps.instanceMatrix.needsUpdate = true;
        scrapPaint.opacity = Math.min(1, (1 - k) * 4);
      },
      linear,
    ).then(() => (scraps.visible = false));
  }

  // ── stickers ──────────────────────────────────────────────────────────────
  const backing = texture(options.backing);
  backing.wrapS = backing.wrapT = THREE.RepeatWrapping;

  function vinyl(
    id: Vinyl['id'],
    art: HTMLCanvasElement,
    index: number,
    size: number,
    dir: [number, number],
    look: { radius: number; segments: number; finish?: Finish },
  ): Vinyl {
    const k = size / Math.max(art.width, art.height);
    const w = art.width * k;
    const h = art.height * k;
    const toward = new THREE.Vector2(...dir).normalize();
    const reach = (Math.abs(toward.x) * w + Math.abs(toward.y) * h) / 2;
    const uniforms: Vinyl['uniforms'] = {
      uT: { value: texture(art) },
      uB: { value: backing },
      uP: { value: REST },
      uR: { value: look.radius },
      uDir: { value: toward },
      uExt: { value: new THREE.Vector2(-reach, reach) },
      uFoil: { value: look.finish && look.finish !== 'plain' ? 1 : 0 },
      uGold: { value: look.finish === 'gold' ? 1 : 0 },
      uPx: { value: 1.25 / Math.max(art.width, art.height) },
      uAlpha: { value: 1 },
      uShadow: { value: 0 },
      uLight: { value: light },
    };
    const material = (extra: Record<string, THREE.IUniform>, depthWrite: boolean) =>
      new THREE.ShaderMaterial({
        vertexShader: VINYL_VERT,
        fragmentShader: VINYL_FRAG,
        uniforms: { ...uniforms, ...extra },
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite,
      });
    const sheet = new THREE.PlaneGeometry(w, h, look.segments, look.segments);
    const mesh = new THREE.Mesh(sheet, material({}, true));
    const shadow = new THREE.Mesh(
      sheet,
      material({ uShadow: { value: 1 }, uAlpha: { value: 1 } }, false),
    );
    const group = new THREE.Group();
    mesh.frustumCulled = shadow.frustumCulled = false;
    group.add(shadow, mesh);
    const g = art.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('no 2d canvas');
    const piece: Vinyl = {
      id,
      index,
      group,
      mesh,
      shadow,
      uniforms,
      w,
      h,
      dir: toward,
      reach,
      rest: REST,
      gone: false,
      pixels: g.getImageData(0, 0, art.width, art.height),
    };
    stack(piece, index);
    return piece;
  }
  /** Set the side a sticker lifts from: (x, y) points from its middle to that side. */
  function aimPeel(piece: Vinyl, x: number, y: number) {
    piece.dir.set(x, y).normalize();
    piece.reach = (Math.abs(piece.dir.x) * piece.w + Math.abs(piece.dir.y) * piece.h) / 2;
    (piece.uniforms.uExt.value as THREE.Vector2).set(-piece.reach, piece.reach);
  }
  /** Draw order. Everything is transparent, so it is ours to keep. */
  function stack(piece: Vinyl, level: number) {
    piece.shadow.renderOrder = level * 2 + 1;
    piece.mesh.renderOrder = level * 2 + 2;
  }
  const curl = (piece: Vinyl, value: number) => {
    piece.uniforms.uP.value = value;
    dirty = true;
  };
  const curlTo = (piece: Vinyl, to: number, ms: number, ease: Ease = easeBack) => {
    const from = piece.uniforms.uP.value as number;
    return tween(ms, (k) => curl(piece, from + (to - from) * k), ease);
  };
  const shadowOf = (piece: Vinyl) => (piece.shadow.material as THREE.ShaderMaterial).uniforms;

  const stickers = options.stickers.map(({ id, art }, i) => {
    const spot = STICKER_SPOTS[id];
    const piece = vinyl(id, art, i, STICKER_SIZE, spot.dir, { radius: 0.05, segments: 48 });
    piece.group.position.set(spot.x, spot.y, 0.004 + i * 0.0011);
    piece.group.rotation.z = spot.rot;
    packet.add(piece.group);
    return piece;
  });
  const byId = (id: ClueKind) => stickers.find((s) => s.id === id);

  // ── pixels to scene units ─────────────────────────────────────────────────
  let view = { w: 1, h: 1, px: 1 };
  let slots: Box[] = [];
  const landed: Vinyl[] = [];
  let prize: { piece: Vinyl; settled: boolean } | null = null;
  // Where the prize goes, as of now. The last guess is made with the keyboard up,
  // and the page grows again while the packet is still bursting.
  let prizeAt: Box = { x: 0, y: 0, w: 1, h: 1 };
  const prizeSpot = ({ w, h }: Vinyl) => ({
    position: toScene(prizeAt.x + prizeAt.w / 2, prizeAt.y + prizeAt.h / 2),
    scale: Math.max(0, Math.min(prizeAt.w / w, prizeAt.h / h) / view.px),
  });
  const toScene = (x: number, y: number) =>
    new THREE.Vector3((x - view.w / 2) / view.px, (view.h / 2 - y) / view.px, 0);
  const slotAt = (piece: Vinyl, slot: Box) => ({
    position: toScene(slot.x + slot.w / 2, slot.y + slot.h / 2),
    scale: slot.w / view.px / Math.max(piece.w, piece.h),
  });

  /** A sticker presses down: a quick squash, a settling curl, a tap. */
  async function press(piece: Vinyl, scale: () => number, volume: number) {
    sound('slap', volume);
    await tween(
      420,
      (k) =>
        piece.group.scale.setScalar(scale() * (1 - 0.09 * Math.sin(k * Math.PI * 2) * (1 - k))),
      linear,
    );
    piece.group.scale.setScalar(scale());
  }

  /** Off the packet, over once in the air, and down onto its slot. */
  async function fly(piece: Vinyl) {
    const slot = slots[landed.length] ?? slots[slots.length - 1];
    landed.push(piece);
    stack(piece, 60 + landed.length);
    const ends = shadowOf(piece);
    const start = piece.uniforms.uP.value as number;
    const z0 = piece.group.position.z;
    await tween(
      360,
      (k) => {
        curl(piece, start + (0.6 - start) * k);
        piece.group.position.z = z0 + k * 0.1;
        ends.uAlpha.value = 1 - k * 0.55;
      },
      easeInOut,
    );
    scene.attach(piece.group);
    if (!slot) {
      piece.group.visible = false;
      return;
    }
    const from = piece.group.position.clone();
    const turn = piece.group.rotation.z;
    const size = piece.group.scale.x;
    const side = Math.sign(slot.x + slot.w / 2 - view.w / 2) || 1;
    const tilt = (landed.length % 2 ? -1 : 1) * 0.06;
    await tween(
      720,
      (k) => {
        const to = slotAt(piece, slots[landed.indexOf(piece)] ?? slot);
        const arc = Math.sin(k * Math.PI);
        piece.group.position.lerpVectors(from, to.position, k);
        piece.group.position.y += arc * 0.1;
        piece.group.position.z += arc * 0.7;
        piece.group.rotation.set(0, side * k * Math.PI * 2, turn + (tilt - turn) * k);
        piece.group.scale.setScalar(size + (to.scale - size) * k);
        curl(piece, 0.6 + (piece.rest - 0.6) * Math.pow(k, 3));
        ends.uAlpha.value = 0.45 * Math.pow(k, 6) + 0.45 * Math.pow(1 - k, 6);
      },
      easeInOut,
    );
    piece.group.rotation.set(0, 0, tilt);
    void tween(300, (k) => (ends.uAlpha.value = 0.45 + 0.55 * k));
    await press(piece, () => slotAt(piece, slots[landed.indexOf(piece)] ?? slot).scale, 0.7);
  }

  function place(animate: boolean) {
    landed.forEach((piece, i) => {
      const slot = slots[i];
      if (!slot || piece.group.parent !== scene) return;
      const to = slotAt(piece, slot);
      const from = piece.group.position.clone();
      const size = piece.group.scale.x;
      const move = (k: number) => {
        piece.group.position.lerpVectors(from, to.position, k);
        piece.group.scale.setScalar(size + (to.scale - size) * k);
      };
      if (animate && from.distanceTo(to.position) > 0.001) void tween(520, move);
      else move(1);
    });
    if (prize) {
      const { position, scale } = prizeSpot(prize.piece);
      prize.piece.group.position.copy(position);
      prize.piece.group.scale.setScalar(scale);
    }
    dirty = true;
  }

  // ── hands on the vinyl ────────────────────────────────────────────────────
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let drag: {
    piece: Vinyl;
    x: number;
    y: number;
    from: number;
    moved: number;
    heard: boolean;
    aimed: boolean;
  } | null = null;
  let hover: Vinyl | null = null;
  let live = false;

  /** Where the pointer meets the surface `group` lies on. */
  function onPlane(e: PointerEvent, group: THREE.Object3D) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    group.updateWorldMatrix(true, false);
    const facing = new THREE.Vector3(0, 0, 1).transformDirection(group.matrixWorld);
    const surface = new THREE.Plane().setFromNormalAndCoplanarPoint(
      facing,
      group.getWorldPosition(new THREE.Vector3()),
    );
    return ray.ray.intersectPlane(surface, new THREE.Vector3());
  }
  function covers(piece: Vinyl, hit: THREE.Vector3) {
    const at = piece.group.worldToLocal(hit.clone());
    const u = at.x / piece.w + 0.5;
    const v = 0.5 - at.y / piece.h;
    if (u < 0 || v < 0 || u > 1 || v > 1) return false;
    const { width, height, data } = piece.pixels;
    const i = Math.floor(v * (height - 1)) * width + Math.floor(u * (width - 1));
    return data[i * 4 + 3] > 120;
  }
  function pick(e: PointerEvent) {
    const top = prize ? prize.piece : null;
    if (top) {
      const hit = onPlane(e, scene);
      return { hit, piece: hit && covers(top, hit) ? top : null, onPacket: false };
    }
    const hit = onPlane(e, packet);
    if (!hit) return { hit, piece: null, onPacket: false };
    const piece = [...stickers].reverse().find((s) => !s.gone && covers(s, hit)) ?? null;
    const at = packet.worldToLocal(hit.clone());
    return {
      hit,
      piece,
      onPacket: Math.abs(at.x) < PACKET_W / 2 && Math.abs(at.y) < PACKET_H / 2,
    };
  }

  const canTouch = (piece: Vinyl | null) => piece !== null && (live || piece.id === 'prize');
  function lift(piece: Vinyl | null) {
    if (piece === hover) return;
    if (hover && !hover.gone) void curlTo(hover, hover.rest, 260, easeOut);
    hover = piece;
    canvas.style.cursor = piece ? 'grab' : '';
    if (piece) void curlTo(piece, piece.rest + 0.08, 320);
  }
  function down(e: PointerEvent) {
    const { hit, piece, onPacket } = pick(e);
    if (hit && piece && canTouch(piece)) {
      const from = piece.uniforms.uP.value as number;
      drag = { piece, x: hit.x, y: hit.y, from, moved: 0, heard: false, aimed: false };
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    } else if (onPacket && live) {
      nudge();
      glint();
    }
  }
  function move(e: PointerEvent) {
    if (drag) {
      const { piece } = drag;
      const hit = onPlane(e, piece.id === 'prize' ? scene : packet);
      if (!hit) return;
      const dx = hit.x - drag.x;
      const dy = hit.y - drag.y;
      // It peels the way it is pulled, whichever way that is: the side behind
      // the pull lifts and folds over.
      if (!drag.aimed) {
        if (Math.hypot(dx, dy) < 0.02) return;
        const back = new THREE.Vector2(-dx, -dy);
        back.rotateAround(new THREE.Vector2(), -piece.group.rotation.z);
        aimPeel(piece, back.x, back.y);
        drag.aimed = true;
      }
      const dir = piece.dir.clone().rotateAround(new THREE.Vector2(), piece.group.rotation.z);
      const pull = -(dx * dir.x + dy * dir.y) / piece.group.scale.x;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      const most = piece.id === 'prize' ? 0.7 : 1;
      curl(piece, Math.min(most, Math.max(0, drag.from + (pull / (piece.reach * 4)) * 1.45)));
      if (Math.abs(pull) > 0.02 && !drag.heard) {
        drag.heard = true;
        sound('peel');
      }
      return;
    }
    const { hit, piece } = pick(e);
    if (hit) aim.set((hit.x - home.position.x) * 1.5 - 0.3, hit.y - home.position.y + 0.7, 1.9);
    if (e.pointerType === 'mouse') lift(canTouch(piece) ? piece : null);
    dirty = true;
  }
  function up() {
    if (!drag) return;
    const { piece, moved, heard } = drag;
    drag = null;
    canvas.style.cursor = '';
    const off =
      piece.id !== 'prize' && (moved < 0.02 || (piece.uniforms.uP.value as number) > 0.34);
    if (off && live) {
      if (!heard) sound('peel');
      options.onPeel(piece.id as ClueKind);
    } else void curlTo(piece, piece.rest, 500);
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  // ── what the page can ask for ─────────────────────────────────────────────
  function glint() {
    if (!wrapper.visible || reduced) return;
    void tween(1500, (k) => (foil.uGlint.value = -1.1 + 2.4 * k), easeInOut);
  }
  /** Curl each sticker in turn, to say that they come off. */
  function nudge() {
    stickers
      .filter((s) => !s.gone)
      .forEach((s, i) => {
        void tween(
          900,
          (k) => !s.gone && curl(s, s.rest + Math.sin(k * Math.PI) * 0.16),
          linear,
          i * 90,
        );
      });
  }

  async function slap(piece: Vinyl, wait: number) {
    const { group } = piece;
    const { z } = group.position;
    const spin = (piece.index % 2 ? -1 : 1) * 0.32;
    const rot = group.rotation.z;
    group.visible = false;
    await pause(wait);
    if (piece.gone) return;
    group.visible = true;
    await tween(
      230,
      (k) => {
        group.position.z = z + (1 - k) * 0.75;
        group.rotation.z = rot + spin * (1 - k);
        piece.uniforms.uAlpha.value = Math.min(1, k * 2.2);
        curl(piece, 0.34);
      },
      (t) => t * t * t,
    );
    sound('slap', 0.9);
    // the packet jumps a hair under each one
    void tween(
      150,
      (k) =>
        packet.position.set(
          Math.sin(k * 26) * (1 - k) * 0.005,
          Math.cos(k * 31) * (1 - k) * 0.005,
          0,
        ),
      linear,
    ).then(() => packet.position.set(0, 0, 0));
    await tween(620, (k) => !piece.gone && curl(piece, 0.34 + (piece.rest - 0.34) * k), easeBack);
  }

  /**
   * The stickers go on, one at a time. The packet itself is already in place:
   * a still of it holds the spot while this loads.
   */
  async function intro() {
    const waiting = stickers.filter((s) => !s.gone);
    waiting.forEach((s) => (s.group.visible = false));
    await Promise.all(waiting.map((s, i) => slap(s, 160 + i * 130)));
    glint();
  }

  /** Tear it open from the face outward. The painting is left standing. */
  async function burst() {
    live = false;
    lift(null);
    const holes = foil.uH.value;
    const wide = holes[HOLES - 1];
    wide.set(face.x, face.y, 0);
    sound('peel', 1.8);
    scatter();
    stickers
      .filter((s) => !s.gone)
      .forEach((s, i) => {
        s.gone = true;
        const { x, y } = s.group.position;
        void tween(
          560,
          (k) => {
            curl(s, REST + (1 - REST) * k);
            s.group.position.set(x * (1 + k * 1.1), y * (1 + k * 0.7) + k * 0.2, 0.02 + k * 0.6);
            s.uniforms.uAlpha.value = 1 - Math.max(0, (k - 0.55) / 0.45);
          },
          easeInOut,
          120 + i * 60,
        ).then(() => (s.group.visible = false));
      });
    const guard = foil.uFace.value;
    await Promise.all([
      tween(
        1100,
        (k) => {
          foil.uEdge.value = 0.5 * k;
          shade.uA.value = 1 - k * 0.35;
        },
        easeInOut,
      ),
      tween(420, (k) => (guard.z = FACE_GUARD * (1 - k) - 0.3 * k)),
      tween(1250, (k) => (wide.z = 2.1 * k), easeInOut),
    ]);
    wrapper.visible = false;
    dirty = true;
    void tween(700, (k) => packet.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.045));
  }

  /**
   * The painting turns over and comes back round as the sticker, on its way to
   * the prize box. The peeled clues clear the stage for it.
   */
  async function award(art: HTMLCanvasElement, finish: Finish, quick: boolean) {
    live = false;
    const piece = vinyl('prize', art, 80, 1.2, [1, -1], { radius: 0.07, segments: 72, finish });
    piece.rest = 0.05;
    piece.group.visible = false;
    scene.add(piece.group);
    prize = { piece, settled: false };
    place(false);
    const from = painting.getWorldPosition(new THREE.Vector3());
    const small = (PAINTING_H * 0.92) / piece.h;
    void tween(quick ? 1 : 300, (k) => {
      shade.uA.value = 0.65 * (1 - k);
      landed.forEach((s) => {
        s.uniforms.uAlpha.value = 1 - k;
        shadowOf(s).uAlpha.value = 1 - k;
      });
    }).then(() => landed.forEach((s) => (s.group.visible = false)));
    if (quick || reduced) {
      home.visible = false;
      piece.group.visible = true;
      await tween(320, (k) => {
        piece.uniforms.uAlpha.value = k;
        curl(piece, piece.rest);
      });
      prize.settled = true;
      return;
    }
    await tween(
      260,
      (k) => (painting.rotation.y = (k * Math.PI) / 2),
      (t) => t * t,
    );
    home.visible = false;
    piece.group.visible = true;
    sound('peel', 1.2);
    await tween(
      760,
      (k) => {
        // Read each frame: the window may be resized on the way.
        const { position: to, scale: full } = prizeSpot(piece);
        piece.group.position.lerpVectors(from, to, k);
        piece.group.position.z = Math.sin(Math.min(1, k) * Math.PI) * 0.3;
        piece.group.rotation.set(0, ((k - 1) * Math.PI) / 2, (1 - k) * -0.16);
        piece.group.scale.setScalar(small + (full - small) * k);
        curl(piece, Math.max(0, piece.rest + 0.22 * (1 - k)));
      },
      easeBack,
    );
    prize.settled = true;
    void press(piece, () => prizeSpot(piece).scale, 1.5);
  }

  function peel(id: ClueKind) {
    const piece = byId(id);
    if (!piece || piece.gone) return Promise.resolve();
    piece.gone = true;
    if (hover === piece) hover = null;
    rip(piece.group.position.x, piece.group.position.y, 200);
    return fly(piece);
  }

  /** Put stickers where a game in progress left them, without the show. */
  function restore(gone: ClueKind[]) {
    for (const id of gone) {
      const piece = byId(id);
      if (!piece || piece.gone) continue;
      piece.gone = true;
      const { x, y } = piece.group.position;
      for (let i = 0; i < ripped; i++) foil.uH.value[i].z += 0.022;
      foil.uH.value[Math.min(ripped++, HOLES - 2)].set(x, y, RIP);
      landed.push(piece);
      scene.attach(piece.group);
      piece.group.rotation.set(0, 0, (landed.length % 2 ? -1 : 1) * 0.06);
    }
    place(false);
  }

  function resize(w: number, h: number, box: Box, nextSlots: Box[], prizeBox: Box) {
    const px = box.h / PACKET_H;
    const moved = view.w === w && view.h === h;
    view = { w, h, px };
    slots = nextSlots;
    // All three pixels of a phone's, or the stickers are softer than the words beside
    // them. It is still half of what a laptop has to draw.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 600 ? 3 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = h / px / 2 / Math.tan(((FIELD_OF_VIEW / 2) * Math.PI) / 180);
    camera.updateProjectionMatrix();
    home.position.copy(toScene(box.x + box.w / 2, box.y + box.h / 2));
    prizeAt = prizeBox;
    place(moved);
  }

  // ── the loop: draws only when something has changed ───────────────────────
  let frame = 0;
  function loop() {
    frame = requestAnimationFrame(loop);
    const now = performance.now();
    for (const t of tweens) {
      const k = Math.min(1, (now - t.start) / t.ms);
      if (k < 0) continue;
      t.step(t.ease(k));
      dirty = true;
      if (k >= 1) {
        tweens.delete(t);
        t.done();
      }
    }
    if (!reduced) {
      const leaning = prize?.settled ? prize.piece.group : packet;
      const lean = prize ? 0.42 : 0.24;
      const rx = (0.7 - aim.y) * lean * 0.5;
      const ry = aim.x * lean * 0.62;
      const { rotation } = leaning;
      if (Math.abs(rotation.x - rx) + Math.abs(rotation.y - ry) > 0.0004) {
        rotation.x += (rx - rotation.x) * 0.08;
        rotation.y += (ry - rotation.y) * 0.08;
        dirty = true;
      }
    }
    if (light.distanceTo(aim) > 0.002) {
      light.lerp(aim, reduced ? 1 : 0.09);
      dirty = true;
    }
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
  }
  loop();

  return {
    intro,
    peel,
    burst,
    award,
    restore,
    resize,
    nudge,
    glint,
    /** Whether the stickers can be touched. */
    setLive: (value: boolean) => {
      live = value;
      if (!value) lift(null);
    },
    /** Keyboard focus lifts a sticker the way the mouse does. */
    lift: (id: ClueKind | null) => lift(id ? (byId(id) ?? null) : null),
    /** For the painting's place once the foil is gone. */
    painting,
    dispose: () => {
      cancelAnimationFrame(frame);
      tweens.clear();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      textures.forEach((t) => t.dispose());
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      renderer.dispose();
    },
  };
}
