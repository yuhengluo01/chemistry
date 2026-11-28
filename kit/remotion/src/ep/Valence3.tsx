import React, { useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LATIN, P, SANS, eo, eo5, eio, back, kf, kfv, lerp, useT, win, shake, flashAmt } from "../lib";

export const VAL3_DUR = 173.0;
const TT = VAL3_DUR;

// ---------------------------------------------------------------- palette
const EL: Record<string, { c: string; h: string; r: number }> = {
  H: { c: "#eaf8ff", h: "#7fe9ff", r: 0.42 },
  O: { c: "#ff3355", h: "#ff3355", r: 0.62 },
  N: { c: "#3d7bff", h: "#4d8cff", r: 0.6 },
  C: { c: "#454b5c", h: "#c9a7ff", r: 0.62 },
  Cl: { c: "#33ff88", h: "#33ff88", r: 0.7 },
  Na: { c: "#b46bff", h: "#b46bff", r: 0.7 },
  Mg: { c: "#c8ff4d", h: "#c8ff4d", r: 0.68 },
  Al: { c: "#8fd3ff", h: "#8fd3ff", r: 0.68 },
  Ca: { c: "#ffd23d", h: "#ffd23d", r: 0.72 },
  Fe: { c: "#ff8a3d", h: "#ff8a3d", r: 0.68 },
};
const GOLD = "#ffd84d";
const PINK = "#ff4fd8";
const CYAN = "#3df5ff";
const BEAT = 0.53159;
const bt = (n: number) => n * BEAT;
// ligand landing times (on beats)
const ARR = {
  H2O: [bt(48), bt(49)], NH3: [bt(60), bt(61), bt(62)], CH4: [bt(71), bt(72), bt(73), bt(74)], HCl: [bt(80)],
};
const ENDMOL = Array.from({ length: 8 }, (_, k) => bt(283 + k));
const energy = (t: number) => (t >= 17 && t < 46.8 ? 1 : t >= 46.8 && t < 76.5 ? 0.5 : t >= 93.5 && t < 157 ? 0.6 : 0);
const kick = (t: number) => { return 0 * t; const e = energy(t); if (!e) return 0; const ph = ((t + 0.0134) % BEAT + BEAT) % BEAT; return e * Math.exp(-ph * 9); };
const WHIPS: number[] = [];
const whipF = (t: number) => { for (const w of WHIPS) { if (t >= w && t < w + 0.45) return 1 - eo5((t - w) / 0.45); } return 0; };
const whipDir = (t: number) => { let k = 0; for (const w of WHIPS) { if (t >= w) k++; } return k % 2 ? 1 : -1; };
const spr = (t: number, t0: number, f = 14, d = 6) => (t < t0 ? 0 : Math.exp(-d * (t - t0)) * Math.cos(f * (t - t0)));
const sprS = (t: number, t0: number, f = 14, d = 6) => (t < t0 ? 0 : Math.exp(-d * (t - t0)) * Math.sin(f * (t - t0)));
const elastic = (t: number, t0: number, f = 12, d = 5) => (t < t0 ? 0 : 1 - Math.exp(-d * (t - t0)) * Math.cos(f * (t - t0)));
const BOND_HITS: [number, number][] = [...ARR.H2O, ...ARR.NH3, ...ARR.CH4, ...ARR.HCl, ...ENDMOL].map((x) => [x, 0.22] as [number, number]);
const HIT: [number, number][] = [[13.7, 0.45], [17.0, 1.6], [19.13, 0.45], [22.5, 0.35], [29.6, 0.35], [36.14, 0.55], [44.64, 0.45], [54.1, 0.6], [62.0 + 0.45, 0.4], [62.5 + 0.45, 0.4],
  [76.8, 0.4], [93.5, 0.8], [97.7, 0.3], [107.1, 0.3], [114.1, 0.3], [117.1, 0.3], [122.6, 0.3], [145.5, 0.5], [149.6, 0.6], ...BOND_HITS];
// radial star travel: implosion before 17, explosion at 17, smaller at 93.5 / 149.6
const travel = (t: number) => 0.6 * t - 9 * eio(P(t, 16.0, 1.0)) * (t < 17 ? 1 : 0) + 70 * eo5(P(t, 17.0, 1.6)) + 30 * eo5(P(t, 93.5, 1.4)) + 30 * eo5(P(t, 149.6, 1.4)) + 14 * WHIPS.reduce((a, w) => a + eo5(P(t, w, 0.45)), 0);

// ---------------------------------------------------------------- textures
let HALO: THREE.Texture | null = null;
function halo() {
  if (HALO) return HALO;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.75)");
  gr.addColorStop(0.45, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  HALO = new THREE.CanvasTexture(cv);
  return HALO;
}

const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const add = (a: number[], b: number[], k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a: number[], b: number[], f: number) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

function rnd(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// ---------------------------------------------------------------- primitives
const Halo: React.FC<{ pos: number[]; color: string; size: number; op?: number }> = ({ pos, color, size, op = 1 }) =>
  op <= 0.001 || size <= 0 ? null : (
    <sprite position={pos as [number, number, number]} scale={[size, size, 1]}>
      <spriteMaterial map={halo()} color={color} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </sprite>
  );

const Ball: React.FC<{ pos: number[]; el: string; s?: number; op?: number; glow?: number }> = ({ pos, el, s = 1, op = 1, glow = 1 }) => {
  const e = EL[el];
  if (s <= 0.001) return null;
  return (
    <group position={pos as [number, number, number]}>
      <mesh scale={s}>
        <sphereGeometry args={[e.r, 40, 40]} />
        <meshStandardMaterial color={e.c} emissive={e.h} emissiveIntensity={0.35} roughness={0.25} metalness={0.15} transparent={op < 1} opacity={op} />
      </mesh>
      <Halo pos={[0, 0, 0]} color={e.h} size={e.r * 5.2 * s} op={0.55 * glow * op} />
    </group>
  );
};

// ball that squashes/stretches along dir (a>0 squash, a<0 stretch), volume-preserving
const SBall: React.FC<{ pos: number[]; el: string; s?: number; op?: number; glow?: number; dir?: number[]; a?: number }> = ({ pos, el, s = 1, op = 1, glow = 1, dir = [0, 1, 0], a = 0 }) => {
  if (s <= 0.001) return null;
  const aa = Math.max(-0.55, Math.min(0.6, a));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(norm(dir)));
  const sy = 1 - aa, sx = 1 / Math.sqrt(Math.max(0.2, sy));
  const e = EL[el];
  return (
    <group position={pos as [number, number, number]}>
      <group quaternion={q} scale={[sx * s, sy * s, sx * s]}>
        <mesh>
          <sphereGeometry args={[e.r, 40, 40]} />
          <meshStandardMaterial color={e.c} emissive={e.h} emissiveIntensity={0.35} roughness={0.25} metalness={0.15} transparent={op < 1} opacity={op} />
        </mesh>
      </group>
      <Halo pos={[0, 0, 0]} color={e.h} size={e.r * 5.2 * s} op={0.55 * glow * op} />
    </group>
  );
};

// glowing rod from a to b (fraction p), with travelling energy pulses
const Rod: React.FC<{ a: number[]; b: number[]; p?: number; color: string; r?: number; t: number; pulses?: boolean; op?: number; both?: boolean }> = ({ a, b, p = 1, color, r = 0.07, t, pulses = true, op = 1, both = false }) => {
  if (p <= 0 || op <= 0) return null;
  const A = V(a), B = V(b);
  const d = B.clone().sub(A); const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = A.clone().add(d.clone().multiplyScalar(p / 2));
  const pul = [];
  if (pulses && p >= 1) {
    for (let k = 0; k < 3; k++) {
      const f = (t * 0.9 + k / 3) % 1;
      pul.push(<Halo key={k} pos={add(a, [d.x, d.y, d.z], f)} color={color} size={0.55} op={0.9 * op * Math.sin(f * Math.PI)} />);
      if (both) pul.push(<Halo key={"b" + k} pos={add(a, [d.x, d.y, d.z], 1 - f)} color={color} size={0.55} op={0.9 * op * Math.sin(f * Math.PI)} />);
    }
  }
  return (
    <group>
      <mesh position={mid} quaternion={q}>
        <cylinderGeometry args={[r, r, L * p, 14]} />
        <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} />
      </mesh>
      <mesh position={mid} quaternion={q}>
        <cylinderGeometry args={[r * 3, r * 3, L * p, 14]} />
        <meshBasicMaterial color={color} transparent opacity={0.16 * op} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {pul}
    </group>
  );
};

// an atom with N "hands": glowing arms with a bright tip
const Hands: React.FC<{ c: number[]; dirs: number[][]; p: number; color: string; len?: number; t: number; r0?: number; hide?: boolean[]; op?: number; wiggle?: number }> = ({ c, dirs, p, color, len = 1.25, t, r0 = 0.6, hide = [], op = 1, wiggle = 1 }) => {
  if (p <= 0) return null;
  return (
    <group>
      {dirs.map((d0, i) => {
        if (hide[i]) return null;
        const w = 0.08 * wiggle * Math.sin(t * 5 + i * 2);
        const d = norm([d0[0] + w, d0[1] - w, d0[2]]);
        const a = add(c, d, r0 * 0.8), b = add(c, d, r0 + len * eo(p));
        return (
          <group key={i}>
            <Rod a={a} b={b} color={color} r={0.06} t={t} pulses={false} op={op} />
            <Halo pos={b} color={color} size={0.9 * eo(p)} op={op} />
            <Halo pos={b} color="#ffffff" size={0.32 * eo(p)} op={op} />
          </group>
        );
      })}
    </group>
  );
};

const Ring: React.FC<{ t: number; t0: number; color: string; pos?: number[]; max?: number; dur?: number; tilt?: number }> = ({ t, t0, color, pos = [0, 0, 0], max = 12, dur = 1.2, tilt = 0 }) => {
  const f = P(t, t0, dur);
  if (f <= 0 || f >= 1) return null;
  const s = 0.2 + max * eo(f);
  return (
    <mesh position={pos as [number, number, number]} scale={[s, s, s]} rotation={[tilt, 0, 0]}>
      <torusGeometry args={[1, 0.035, 8, 96]} />
      <meshBasicMaterial color={color} transparent opacity={(1 - f) * 0.9} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  );
};

// points cloud (stars or burst)
const Cloud: React.FC<{ n: number; seed: number; fn: (i: number, r: () => number) => { p: number[]; c: string; s: number } | null; size?: number; tkey: number }> = ({ n, seed, fn, size = 0.25, tkey }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const r = rnd(seed);
  const pa = geo.attributes.position as THREE.BufferAttribute, ca = geo.attributes.color as THREE.BufferAttribute;
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const o = fn(i, r);
    if (!o) { pa.setXYZ(i, 0, -999, 0); continue; }
    pa.setXYZ(i, o.p[0], o.p[1], o.p[2]);
    col.set(o.c).multiplyScalar(o.s);
    ca.setXYZ(i, col.r, col.g, col.b);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  void tkey;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={halo()} size={size} vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation toneMapped={false} />
    </points>
  );
};

const RAINBOW = ["#ff3355", "#ffd84d", "#33ff88", "#3df5ff", "#4d8cff", "#b46bff", "#ff4fd8"];

const WarpStars: React.FC<{ t: number }> = ({ t }) => {
  const n = 1500;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3));
    return g;
  }, []);
  const base = useMemo(() => { const r = rnd(42); return Array.from({ length: n }, (_, i) => { const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1); return { d: [Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.7, Math.sin(ph) * Math.sin(th)], r0: r() * 44, c: new THREE.Color(RAINBOW[i % 7]), tw: r() * 6 }; }); }, []);
  const pa = geo.attributes.position as THREE.BufferAttribute, ca = geo.attributes.color as THREE.BufferAttribute;
  const tr = travel(t), tr0 = travel(t - 0.07);
  const speed = Math.abs(tr - tr0) / 0.07;
  const k = kick(t);
  for (let i = 0; i < n; i++) {
    const b = base[i];
    const wrap = (x: number) => 5 + (((b.r0 + x - 5) % 44) + 44) % 44;
    const r1 = wrap(tr), r2 = wrap(tr - Math.min(9, 0.6 + speed * 0.06));
    const ok = r1 > r2;
    const rr2 = ok ? r2 : r1 - 0.15;
    pa.setXYZ(i * 2, b.d[0] * r1, b.d[1] * r1, b.d[2] * r1);
    pa.setXYZ(i * 2 + 1, b.d[0] * rr2, b.d[1] * rr2, b.d[2] * rr2);
    const br = (0.45 + 0.35 * Math.abs(Math.sin(t * 0.3 + b.tw))) * 0.6 * Math.min(1, (r1 - 5) / 4);
    ca.setXYZ(i * 2, b.c.r * br, b.c.g * br, b.c.b * br);
    ca.setXYZ(i * 2 + 1, 0, 0, 0);
  }
  pa.needsUpdate = true; ca.needsUpdate = true;
  return (
    <lineSegments geometry={geo} frustumCulled={false}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  );
};

const Nebula: React.FC<{ t: number }> = ({ t }) => {
  const k = kick(t);
  const spots: [number[], string, number][] = [[[-16, 7, -26], "#7a2cff", 46], [[17, -5, -28], "#00c8ff", 44], [[2, 12, -32], "#ff2fa8", 50], [[-9, -10, -24], "#00ffa0", 36], [[13, 10, -27], "#ffb300", 34]];
  return (
    <group rotation={[0, t * 0.01, 0]}>
      {spots.map(([p, c, sz], i) => (
        <Halo key={i} pos={[p[0] + 2 * Math.sin(t * 0.13 + i), p[1] + 1.5 * Math.cos(t * 0.11 + i), p[2]]} color={c} size={sz} op={0.1} />
      ))}
    </group>
  );
};

const Rays: React.FC<{ t: number; c?: number[]; op: number }> = ({ t, c = [0, 0, -5], op }) => {
  if (op <= 0) return null;
  const k = kick(t);
  return (
    <group position={c as [number, number, number]} rotation={[0, 0, t * 0.15]}>
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh key={i} rotation={[0, 0, a]} position={[Math.cos(a + Math.PI / 2) * 0, 0, 0]}>
            <planeGeometry args={[0.12 + 0.12 * (i % 3), 60]} />
            <meshBasicMaterial color={RAINBOW[i % 7]} transparent opacity={op * (0.06 + 0.16 * k)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

const Sparks: React.FC<{ t: number; t0: number; pos: number[]; color?: string }> = ({ t, t0, pos }) => <Burst t={t} t0={t0} n={140} speed={6} pos={pos} seed={Math.floor(t0 * 100)} dur={0.7} size={0.28} />;

// jagged lightning bolt
const Bolt: React.FC<{ t: number; t0: number; dur: number; a: number[]; b: number[] }> = ({ t, t0, dur, a, b }) => {
  const f = P(t, t0, dur);
  if (f <= 0 || t > t0 + dur + 0.25) return null;
  const fade = 1 - P(t, t0 + dur, 0.25);
  const r = rnd(1 + Math.floor(t * 30));
  const n = 16;
  const pts: number[][] = [];
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  for (let i = 0; i <= n; i++) {
    const g = i / n;
    if (g > eo(f) + 1e-6) break;
    const amp = 0.55 * Math.sin(g * Math.PI);
    pts.push([a[0] + d[0] * g + (r() - 0.5) * amp, a[1] + d[1] * g + (r() - 0.5) * amp * 2 + Math.sin(g * Math.PI) * 1.2, a[2] + d[2] * g + (r() - 0.5) * amp + Math.sin(g * Math.PI) * 1.5]);
  }
  return (
    <group>
      {pts.slice(1).map((p, i) => <Rod key={i} a={pts[i]} b={p} color="#fff6c0" r={0.035} t={t} pulses={false} op={fade} />)}
      {pts.map((p, i) => <Halo key={"h" + i} pos={p} color={GOLD} size={0.7} op={0.5 * fade} />)}
      {pts.length > 0 && <Halo pos={pts[pts.length - 1]} color="#ffffff" size={1.6} op={fade} />}
    </group>
  );
};

const Burst: React.FC<{ t: number; t0: number; n?: number; speed?: number; pos?: number[]; seed?: number; dur?: number; size?: number }> = ({ t, t0, n = 900, speed = 14, pos = [0, 0, 0], seed = 9, dur = 2.6, size = 0.5 }) => {
  const f = (t - t0) / dur;
  if (f < 0 || f > 1) return null;
  return (
    <Cloud n={n} seed={seed} tkey={t} size={size} fn={(i, r) => {
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), v = speed * (0.3 + r() * 0.7);
      const d = (1 - Math.exp(-(t - t0) * 2.2)) / 2.2 * v;
      return { p: [pos[0] + d * Math.sin(ph) * Math.cos(th), pos[1] + d * Math.cos(ph), pos[2] + d * Math.sin(ph) * Math.sin(th)], c: RAINBOW[i % 7], s: (1 - f) * (0.6 + r() * 0.6) };
    }} />
  );
};

// ---------------------------------------------------------------- molecule builder
type Mol = { center: string; lig: string; dirs: number[][]; bond?: number };
const TET = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(norm);
const W_ANG = (104.5 / 2) * Math.PI / 180;
const MOLS: Record<string, Mol> = {
  H2O: { center: "O", lig: "H", dirs: [[-Math.sin(W_ANG), -Math.cos(W_ANG), 0], [Math.sin(W_ANG), -Math.cos(W_ANG), 0]] },
  NH3: { center: "N", lig: "H", dirs: [0, 1, 2].map((k) => norm([Math.cos(k * 2.094 + 0.5) * 0.94, -0.36, Math.sin(k * 2.094 + 0.5) * 0.94])) },
  CH4: { center: "C", lig: "H", dirs: TET },
  HCl: { center: "Cl", lig: "H", dirs: [[-1, 0, 0]] },
};

// forms molecule: hands reach out, ligand winds up, shoots in (accelerating), lands at arr[i] with squash; centre recoils
const Former: React.FC<{ t: number; m: Mol; c: number[]; th: number; arr: number[]; s?: number; rot?: number[]; bondLen?: number; op?: number; handCol?: string; fly?: number; land?: number }> = ({ t, m, c, th, arr, s = 1, rot = [0, 0, 0], bondLen = 1.75, op = 1, handCol, fly = 0.2, land = -1 }) => {
  const lig = EL[m.lig];
  // centre: pops in with elastic scale, recoils away from each impact
  let rec = [0, 0, 0];
  let cSq = 0, cDir = [0, 1, 0];
  m.dirs.forEach((d, i) => { const k = sprS(t, arr[i], 15, 5) * 0.45; rec = add(rec, d, -k); const q = spr(t, arr[i], 18, 7) * 0.3; if (Math.abs(q) > Math.abs(cSq)) { cSq = q; cDir = d; } });
  const landSq = land > 0 ? spr(t, land, 16, 6) * 0.4 : 0;
  const cScale = elastic(t, th - 0.3, 13, 5.5);
  return (
    <group position={c as [number, number, number]} rotation={rot as [number, number, number]} scale={s}>
      <group position={rec as [number, number, number]}>
        <SBall pos={[0, 0, 0]} el={m.center} s={cScale} op={op} dir={landSq ? [0, 1, 0] : cDir} a={landSq || cSq} glow={1 + 2 * Math.max(0, cSq)} />
        {m.dirs.map((d, i) => {
          if (t >= arr[i]) return null;
          const reach = eo5(P(t, arr[i] - 0.55, 0.3));
          const grow = eo5(P(t, th, 0.3));
          const len = 1.0 * grow + 0.75 * reach;
          return <Hands key={"h" + i} c={[0, 0, 0]} dirs={[d]} p={1} len={len} color={handCol ?? EL[m.center].h} t={t} r0={EL[m.center].r} op={op * Math.min(1, grow * 2)} wiggle={2.5 * (1 - reach)} />;
        })}
      </group>
      {m.dirs.map((d, i) => {
        const tA = arr[i] - 0.75;
        if (t < tA) return null;
        const end = add([0, 0, 0], d, bondLen);
        const off = [0, 2.2 * (i % 2 ? 1 : -1), 3];
        const far0 = add(add([0, 0, 0], d, 7), off), far1 = add(add([0, 0, 0], d, 8.2), off);
        let pp: number[], a = 0, dirv = d;
        if (t < arr[i] - fly) { pp = lerp3(far0, far1, eo(P(t, tA, 0.75 - fly))); a = 0.18 * P(t, arr[i] - fly - 0.25, 0.25); }
        else if (t < arr[i]) { const f = Math.pow(P(t, arr[i] - fly, fly), 2.4); pp = lerp3(far1, end, f); a = -0.5; dirv = [far1[0] - end[0], far1[1] - end[1], far1[2] - end[2]]; }
        else { pp = add(end, d, 0.25 * sprS(t, arr[i], 18, 7)); a = 0.45 * spr(t, arr[i], 20, 7); }
        const landed = t >= arr[i];
        const hit = landed ? Math.exp(-(t - arr[i]) * 9) : 0;
        return (
          <group key={i}>
            <SBall pos={pp} el={m.lig} op={op} dir={dirv} a={a} glow={1 + 2.5 * hit} />
            {landed && <Rod a={rec} b={pp} color={GOLD} t={t} op={op} r={0.08 + 0.06 * hit} />}
            {landed && <Ring t={t} t0={arr[i]} color={GOLD} pos={end} max={2.2} dur={0.45} />}
            {landed && <Sparks t={t} t0={arr[i]} pos={end} />}
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- Bohr atom
const Bohr: React.FC<{ t: number; c: number[]; el: string; shells: number[]; op?: number; outerFade?: number; spin?: number; hideOuter?: number[]; tilt?: number; ns?: number; ro?: number; sq?: number }> = ({ t, c, el, shells, op = 1, outerFade = 1, spin = 1, hideOuter = [], tilt = 0.35, ns = 1, ro = 1, sq = 0 }) => {
  const e = EL[el];
  const radii = [1.05, 1.75, 2.45];
  return (
    <group position={c as [number, number, number]} rotation={[tilt, 0, 0]}>
      <SBall pos={[0, 0, 0]} el={el} s={0.75 * ns} op={op} dir={[1, 0, 0]} a={sq} />
      {ro > 0.01 && shells.map((n, si) => {
        const R = radii[si];
        const so = (si === shells.length - 1 ? outerFade : 1) * ro;
        if (so <= 0.01) return null;
        return (
          <group key={si}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[R, 0.012, 6, 120]} />
              <meshBasicMaterial color={e.h} transparent opacity={0.55 * op * so} toneMapped={false} />
            </mesh>
            {Array.from({ length: n }).map((_, k) => {
              if (si === shells.length - 1 && hideOuter.includes(k)) return null;
              const a = (k / n) * Math.PI * 2 + t * spin * (1.4 - si * 0.35);
              return <group key={k}><Halo pos={[Math.cos(a) * R, 0, Math.sin(a) * R]} color={GOLD} size={0.55} op={op * so} /><Halo pos={[Math.cos(a) * R, 0, Math.sin(a) * R]} color="#ffffff" size={0.18} op={op * so} /></group>;
            })}
          </group>
        );
      })}
    </group>
  );
};
const bohrPos = (c: number[], R: number, a: number, tilt = 0.35) => [c[0] + Math.cos(a) * R, c[1] - Math.sin(tilt) * Math.sin(a) * R, c[2] + Math.cos(tilt) * Math.sin(a) * R];

// flying electron with trail
const Flyer: React.FC<{ t: number; t0: number; dur: number; a: number[]; b: number[]; lift?: number }> = ({ t, t0, dur, a, b, lift = 2 }) => {
  const f = P(t, t0, dur);
  if (f <= 0 || f >= 1) return null;
  const pos = (g: number) => { const q = lerp3(a, b, eio(g)); return [q[0], q[1] + Math.sin(g * Math.PI) * lift * 0.6, q[2] + Math.sin(g * Math.PI) * lift]; };
  return (
    <group>
      {Array.from({ length: 10 }).map((_, k) => {
        const g = Math.max(0, f - k * 0.025);
        return <Halo key={k} pos={pos(g)} color={k === 0 ? "#ffffff" : GOLD} size={(k === 0 ? 0.5 : 0.9) * (1 - k / 11)} op={1 - k / 11} />;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- balance scale
const Scale: React.FC<{ t: number; ang: number; c: number[]; op: number; plus: number; minus: number }> = ({ t, ang, c, op, plus, minus }) => {
  if (op <= 0) return null;
  const L = 3.2;
  const pl = [Math.cos(ang) * -L, Math.sin(ang) * -L, 0], pr = [Math.cos(ang) * L, Math.sin(ang) * L, 0];
  const pan = (p: number[], n: number, col: string, key: string) => (
    <group key={key} position={[p[0], p[1] - 1.1, p[2]]}>
      <mesh><cylinderGeometry args={[1.0, 0.8, 0.12, 40]} /><meshStandardMaterial color="#d8e2ff" metalness={0.8} roughness={0.25} transparent opacity={op} /></mesh>
      <Rod a={[0, 0.06, 0]} b={[0, 1.1, 0]} color="#9fb2ff" r={0.02} t={t} pulses={false} op={op * 0.8} />
      {Array.from({ length: n }).map((_, k) => {
        const x = ((k % 3) - 1) * 0.5, y = 0.3 + Math.floor(k / 3) * 0.42;
        return <group key={k}><Halo pos={[x, y, 0]} color={col} size={0.9} op={op} /><Halo pos={[x, y, 0]} color="#fff" size={0.25} op={op} /></group>;
      })}
    </group>
  );
  return (
    <group position={c as [number, number, number]}>
      <mesh position={[0, -1.6, 0]}><cylinderGeometry args={[0.1, 0.25, 3.2, 20]} /><meshStandardMaterial color="#c9d4ff" metalness={0.8} roughness={0.2} transparent opacity={op} /></mesh>
      <mesh position={[0, -3.25, 0]}><cylinderGeometry args={[1.1, 1.3, 0.2, 40]} /><meshStandardMaterial color="#c9d4ff" metalness={0.8} roughness={0.2} transparent opacity={op} /></mesh>
      <group rotation={[0, 0, ang]}>
        <mesh><boxGeometry args={[L * 2 + 0.3, 0.14, 0.14]} /><meshStandardMaterial color="#e6ecff" metalness={0.8} roughness={0.2} emissive="#4050a0" emissiveIntensity={0.4} transparent opacity={op} /></mesh>
      </group>
      <Halo pos={[0, 0, 0]} color={CYAN} size={1.2} op={op} />
      {pan(pl, plus, "#ff9a3d", "l")}
      {pan(pr, minus, "#3d9aff", "r")}
    </group>
  );
};

// ---------------------------------------------------------------- camera
type Cam = { pos: number[]; look: number[]; fov: number; roll?: number };
function camAt(t: number): Cam {
  const orbit = (a: number, r: number, h: number, look: number[] = [0, 0, 0]) => ({ pos: [look[0] + Math.sin(a) * r, look[1] + h, look[2] + Math.cos(a) * r], look, fov: 40 });
  if (t < 10.6) return orbit(kf(t, [[0, -0.8], [10.6, 0.5]], (x) => x), kf(t, [[0, 11], [3, 8.5], [10.6, 7.5]]), kf(t, [[0, 2.5], [10.6, 1.2]]));
  if (t < 17.0) return orbit(kf(t, [[10.6, 0.5], [17, 0.75]], (x) => x), kf(t, [[10.6, 7.5], [16.9, 5.6]]), kf(t, [[10.6, 1.2], [17, 0.6]]));
  if (t < 19.13) return orbit(kf(t, [[17, 0.75], [19.13, 1.6]], eo), kf(t, [[17, 5.6], [17.6, 11], [19.13, 12]]), 1.2);
  if (t < 46.8) {
    const r = kf(t, [[19.13, 9], [28.5, 9], [29.5, 9.5], [41.5, 9.5], [44.64, 15]]);
    const lk = kfv(t, [[19.13, [0, 0.5, 0]], [41.5, [0, 0.4, 0]], [44.64, [0, -1.6, 0]]]);
    return orbit(kf(t, [[19.13, -0.35], [46.8, 0.35]], (x) => x) + 0.08 * Math.sin(t * 0.7), r, kf(t, [[19.13, 1.5], [44.64, 2.2]]), lk);
  }
  if (t < 76.5) {
    if (t < 60.5) return orbit(kf(t, [[46.8, -0.25], [60.5, 0.15]], (x) => x), kf(t, [[46.8, 13], [49, 11], [57.9, 11], [58.85, 5.2], [60.5, 4.6]]), kf(t, [[57.9, 3.0], [58.85, 1.4]]), [0, 0, 0]);
    if (t < 68.0) return orbit(kf(t, [[60.5, 0.2], [68, -0.15]], (x) => x), 11, 3.0, [0, 0, 0]);
    return orbit(kf(t, [[68, -0.2], [76.5, 0.25]], (x) => x), kf(t, [[68, 11], [76.5, 9.5]]), 2.4, [0, 0, 0]);
  }
  if (t < 93.5) return orbit(kf(t, [[76.5, -0.3], [87, 0.1], [93.5, 0.15]]), kf(t, [[76.5, 13], [86, 12], [93.4, 8.2]]), kf(t, [[76.5, 2.5], [93.5, 1.4]]), [0, 0.2, 0]);
  if (t < 104) return orbit(kf(t, [[93.5, 0.15], [104, 0.5]], eo), kf(t, [[93.5, 8.2], [94.2, 13], [104, 12]]), 2.0, [0, 0.4, 0]);
  if (t < 118) return orbit(-0.25 + (t - 104) * 0.04, 10, 1.5, [-3.6, 0, 0]);
  if (t < 126) return orbit(kf(t, [[118, -0.5], [126, 0.5]], (x) => x), 7.5, 1.0, [0, 0, 0]);
  if (t < 157) return orbit(t * 0.05, kf(t, [[149.55, 16], [149.6, 8], [151.4, 15]]), 2.0, [0, 0, 0]);
  return orbit(t * 0.05, kf(t, [[157, 16], [173, 22]]), 3, [0, 0, 0]);
}
function camAt2(t: number): Cam {
  const c = camAt(t);
  const w = whipF(t), dir = whipDir(t);
  const ang = 1.4 * w * dir;
  const dx = c.pos[0] - c.look[0], dz = c.pos[2] - c.look[2];
  const pos = [c.look[0] + dx * Math.cos(ang) - dz * Math.sin(ang), c.pos[1] + 1.5 * w, c.look[2] + dx * Math.sin(ang) + dz * Math.cos(ang)];
  let fov = 40;
  fov += 24 * eio(P(t, 15.8, 1.2)) * (t < 17 ? 1 : 0);
  if (t >= 17) fov = lerp(26, 40, eo(P(t, 17.0, 1.4)));
  if (t >= 93.5 && t < 95) fov = lerp(32, 40, eo(P(t, 93.5, 1.2)));
  if (t >= 149.6 && t < 151) fov = lerp(32, 40, eo(P(t, 149.6, 1.2)));
  fov += 0 * w;
  let roll = 0 * dir;

  return { pos, look: c.look, fov, roll };
}
const RollRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  const r = cam.roll ?? 0;
  camera.up.set(Math.sin(r), Math.cos(r), 0);
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
  const pc = camera as THREE.PerspectiveCamera;
  if (pc.fov !== cam.fov) { pc.fov = cam.fov; pc.updateProjectionMatrix(); }
  return null;
};
const projCam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
function proj(p: number[], cam: Cam): [number, number] {
  const rl = cam.roll ?? 0; projCam.up.set(Math.sin(rl), Math.cos(rl), 0);
  projCam.fov = cam.fov; projCam.position.set(cam.pos[0], cam.pos[1], cam.pos[2]); projCam.lookAt(cam.look[0], cam.look[1], cam.look[2]);
  projCam.updateMatrixWorld(); projCam.updateProjectionMatrix();
  const v = V(p).project(projCam);
  return [(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080];
}

// ---------------------------------------------------------------- 3D scene by time
const NA_C = [-3.6, 0, 0], CL_C = [3.6, 0, 0];
const ION_HIT = 58.3 + 0.55;
const naPos = (t: number) => { const f = Math.pow(P(t, 58.3, 0.55), 2.5); return [lerp(NA_C[0], -0.45, f) - 0.35 * sprS(t, ION_HIT, 15, 5), 0, 0]; };
const clPos = (t: number) => { const f = Math.pow(P(t, 58.3, 0.55), 2.5); return [lerp(CL_C[0], 0.62, f) + 0.35 * sprS(t, ION_HIT, 15, 5), 0, 0]; };
function Scene({ t }: { t: number }) {
  const cam = camAt2(t);
  const lit = 1 - 0.6 * win(t, 15.3, 17.0, 0.5, 0.02) - 0.55 * win(t, 86.8, 93.5, 0.6, 0.02);
  const items: React.ReactNode[] = [];
  // S1-S2: water hook + rejected third H + climax
  if (t < 19.13) {
    const m = MOLS.H2O;
    const tau = t - 17;
    // O drops in and lands with squash
    const oy = t < 0.53 ? lerp(7, 0, Math.pow(P(t, 0.12, 0.41), 2.4)) : 0.3 * sprS(t, 0.53, 14, 6);
    const oSq = t < 0.53 ? -0.4 * P(t, 0.12, 0.41) : 0.5 * spr(t, 0.53, 18, 6);
    // rejection recoil (third H comes from upper right)
    const hitDir = norm([0, 1, 0.4]);
    const rec = add([0, 0, 0], hitDir, -0.7 * sprS(t, 13.7, 13, 4));
    // implosion then explosion
    let gs = 1;
    if (t >= 15.9 && t < 17) gs = lerp(1, 0.45, Math.pow(P(t, 15.9, 1.1), 2)) * (1 + 0.03 * Math.sin(t * 70) * P(t, 16.2, 0.8));
    if (t >= 17) gs = 1 + 0.9 * Math.exp(-3 * tau) * Math.cos(9 * tau);
    const hMul = t >= 17 ? 1 + 1.9 * Math.exp(-2.6 * tau) * Math.max(Math.cos(6 * tau), -0.35) : 1;
    const spinBoost = t >= 17 ? 6 * (1 - Math.exp(-1.6 * tau)) : 0;
    const harr = [1.06, 1.59];
    const items1: React.ReactNode[] = [];
    items1.push(<SBall key="o" pos={add([0, oy, 0], rec)} el="O" dir={[0, 1, 0]} a={oSq + (t >= 17 ? 0.4 * spr(t, 17, 10, 4) : 0) + (t >= 13.7 ? 0.3 * spr(t, 13.7, 16, 6) : 0)} glow={1 + (t >= 17 ? 3 * Math.exp(-2 * tau) : 0)} />);
    m.dirs.forEach((d, i) => {
      const ti = harr[i];
      if (t < ti - 0.3) return;
      const end = add(add([0, oy, 0], rec), d, 1.75 * hMul);
      const far = add(add([0, 0, 0], d, 8), [0, 1, 3]);
      let pp: number[], a = 0, dir = d;
      if (t < ti) { pp = lerp3(far, end, Math.pow(P(t, ti - 0.3, 0.3), 2.4)); a = -0.5; }
      else { pp = add(end, d, 0.25 * sprS(t, ti, 18, 7)); a = 0.45 * spr(t, ti, 20, 7) + (t >= 17 ? -0.35 * Math.exp(-3 * tau) : 0); }
      items1.push(<SBall key={"h" + i} pos={pp} el="H" dir={dir} a={a} />);
      if (t >= ti) items1.push(<Rod key={"b" + i} a={add([0, oy, 0], rec)} b={pp} color={GOLD} t={t} r={0.08 + (t >= 17 ? 0.08 * Math.exp(-2 * tau) : 0)} />, <Sparks key={"s" + i} t={t} t0={ti} pos={end} />);
    });
    items.push(
      <group key="w" rotation={[0, 0.6 * Math.sin(t * 0.45) + spinBoost, 0]} position={[0, 0.3, 0]} scale={gs}>{items1}</group>
    );
    // ghost wrong molecules slide in hard, then crumble
    const gin = Math.pow(P(t, 5.25, 0.35), 2.2), gout = P(t, 9.9, 0.5);
    if (t > 5.25 && t < 10.4) {
      const sq = 0.4 * spr(t, 5.6, 16, 6);
      const ho = [lerp(-14, -4.8, gin), 0.3, -1], h3 = [lerp(14, 4.8, gin), 0.3, -1];
      const fall = (k: number) => [0, -6 * gout * gout * (0.6 + 0.2 * k), 2 * gout * (k - 1)];
      items.push(<group key="ho" position={ho as [number, number, number]}><SBall pos={fall(0)} el="O" op={0.55} glow={0.5} dir={[1, 0, 0]} a={sq} /><SBall pos={add([1.6, -0.6, 0], fall(1))} el="H" op={0.55} glow={0.5} /></group>);
      items.push(<group key="h3o" position={h3 as [number, number, number]}><SBall pos={fall(0)} el="O" op={0.55} glow={0.5} dir={[1, 0, 0]} a={sq} />{[0, 1, 2].map((k) => <SBall key={k} pos={add([Math.cos(k * 2.09 + 1.57) * 1.6, Math.sin(k * 2.09 + 1.57) * 1.6, 0], fall(k + 1))} el="H" op={0.55} glow={0.5} />)}</group>);
    }
    // third H: drifts in, gets smacked away spinning
    if (t > 10.8 && t < 16.5) {
      const base = [0, 2.9, 1.2];
      let p: number[];
      if (t < 13.7) p = lerp3([3.5, 5, 3], base, eo(P(t, 11.0, 2.0)) * 0.85 + 0.15 * Math.pow(P(t, 13.2, 0.5), 3));
      else { const u = t - 13.7; p = add(base, norm([0.5, 1, 0.5]), 16 * (1 - Math.exp(-2.2 * u))); }
      items.push(<SBall key="h3" pos={p} el="H" op={1 - P(t, 15.4, 0.5)} dir={[0.5, 1, 0.5]} a={t >= 13.7 ? 0.55 * spr(t, 13.7, 22, 5) : 0} />);
      items.push(<Sparks key="rjs" t={t} t0={13.7} pos={[0, 2.4, 1]} />, <Ring key="rj" t={t} t0={13.7} color="#ff3355" pos={[0, 2.2, 0.9]} max={2.4} dur={0.5} />);
    }
    // climax debris
    items.push(<Ring key="r1" t={t} t0={17.0} color={GOLD} max={16} dur={1.6} tilt={1.3} />, <Ring key="r3" t={t} t0={17.1} color={CYAN} max={24} dur={2.0} tilt={0.2} />);
    items.push(<Burst key="b1" t={t} t0={17.0} n={2200} speed={30} size={0.6} />, <Burst key="b2" t={t} t0={17.0} n={700} speed={9} seed={77} size={0.8} dur={1.6} />);
  }
  // S3: hands lineup 19.13–46.8
  if (t >= 19.13 && t < 46.8) {
    const stage = [0, 0.5, 0];
    const shelf = (k: number) => [-6 + k * 4, -2.9, 0];
    const mv = (t0: number, k: number) => { const f = eio(P(t, t0, 0.7)); const c = lerp3(stage, shelf(k), f); c[1] += 3 * Math.sin(Math.PI * f); return { c, s: lerp(1, 0.62, f), land: t0 + 0.7 }; };
    // H alone 19.13–25 (then becomes part of water)
    if (t < 25.0) {
      const hp = [-2.6, 0.5, 0];
      items.push(<SBall key="h1" pos={[hp[0], hp[1] + (t < 19.4 ? lerp(6, 0, Math.pow(P(t, 19.13, 0.27), 2.4)) : 0.3 * sprS(t, 19.4, 14, 6)), hp[2]]} el="H" dir={[0, 1, 0]} a={t < 19.4 ? -0.45 : 0.55 * spr(t, 19.4, 18, 6)} />);
      items.push(<Hands key="h1h" c={hp} dirs={[[1, 0.2, 0]]} p={P(t, 19.4, 0.4)} color={EL.H.h} t={t} r0={EL.H.r} />);
      items.push(<Ring key="h1r" t={t} t0={19.13} color={CYAN} pos={hp} max={4} dur={0.8} />);
    }
    // water
    if (t >= 22.3) {
      const k = mv(28.6, 0);
      items.push(<Former key="w2" t={t} m={MOLS.H2O} c={t < 22.3 + 0.01 ? stage : k.c} s={k.s} th={22.6} arr={ARR.H2O} rot={[0, 0.5 * Math.sin(t * 0.6), 0]}  land={k.land} />);
      items.push(<Ring key="wr" t={t} t0={22.5} color={EL.O.h} pos={stage} max={5} dur={0.9} />);
    }
    if (t >= 29.3) { const k = mv(35.2, 1); items.push(<Former key="nh3" t={t} m={MOLS.NH3} c={k.c} s={k.s} th={29.6} arr={ARR.NH3} rot={[0.3, t * 0.4, 0]}  land={k.land} />); items.push(<Ring key="nr" t={t} t0={29.6} color={EL.N.h} pos={stage} max={5} dur={0.9} />); }
    if (t >= 35.9) { const k = mv(41.0, 2); items.push(<Former key="ch4" t={t} m={MOLS.CH4} c={k.c} s={k.s} th={36.2} arr={ARR.CH4} rot={[0.4, t * 0.5, 0.2]} handCol={PINK}  land={k.land} />); items.push(<Ring key="cr" t={t} t0={36.14} color={PINK} pos={stage} max={9} dur={1.1} />, <Burst key="cb" t={t} t0={36.14} n={500} speed={9} seed={4} dur={1.8} size={0.35} />); }
    if (t >= 41.6) { const k = mv(43.9, 3); items.push(<Former key="hcl" t={t} m={MOLS.HCl} c={k.c} s={k.s} th={41.7} arr={ARR.HCl} rot={[0, 0.4 * Math.sin(t * 0.6), 0]}  land={k.land} />); }
    if (t >= 44.64) items.push(<Ring key="sr" t={t} t0={44.64} color={GOLD} pos={[0, -2.9, 0]} max={14} dur={1.3} tilt={1.5} />);
  }

  // S4: electrons 46.8–76.5
  if (t >= 46.8 && t < 60.5) {
    const tr = 53.6, td = 0.5;
    const done = t >= tr + td;
    const na = naPos(t), cl = clPos(t);
    const ion = t >= tr + td;
    const naS = ion ? 1 - 0.28 * elastic(t, tr + td, 12, 5) : 1, clS = ion ? 1 + 0.25 * elastic(t, tr + td, 12, 5) : 1;
    const ro = 1 - P(t, 57.9, 0.4);
    const csq = 0.5 * spr(t, ION_HIT, 18, 6);
    const naOuterA = 1 * Math.PI * 2 * 0 + t * 1 * (1.4 - 2 * 0.35);
    items.push(<Bohr key="na" t={t} c={na} el="Na" shells={[2, 8, 1]} outerFade={1 - P(t, tr + 0.2, 0.5)} hideOuter={t >= tr ? [0] : []} op={P(t, 47.2, 0.6)} ns={naS} ro={ro} sq={csq} />);
    items.push(<Bohr key="cl" t={t} c={cl} el="Cl" shells={[2, 8, done ? 8 : 7]} op={P(t, 47.6, 0.6)} ns={clS} ro={ro} sq={csq} />);
    if (t >= 51.8 && t < tr) items.push(<Halo key="hl" pos={bohrPos(na, 2.45, naOuterA)} color="#ffffff" size={1.6 + 0.4 * Math.sin(t * 12)} op={0.9} />);
    items.push(<Bolt key="bo" t={t} t0={tr} dur={td} a={bohrPos(NA_C, 2.45, naOuterA)} b={bohrPos(CL_C, 2.45, Math.PI)} />);
    items.push(<Halo key="bof" pos={CL_C} color="#ffffff" size={9 * Math.max(0, 1 - (t - tr - td) * 2.5) * (t >= tr + td ? 1 : 0)} op={1} />, <Sparks key="bos" t={t} t0={tr + td} pos={CL_C} />);
    items.push(<Ring key="rr" t={t} t0={tr + td} color={EL.Cl.h} pos={CL_C} max={5} dur={0.8} />, <Ring key="rr2" t={t} t0={tr + 0.1} color={EL.Na.h} pos={NA_C} max={5} dur={0.8} />);
    items.push(<Sparks key="ionS" t={t} t0={ION_HIT} pos={[0.1, 0, 0]} />, <Ring key="ionR" t={t} t0={ION_HIT} color={GOLD} pos={[0.1, 0, 0]} max={4} dur={0.6} />);
  }
  if (t >= 60.5 && t < 68.0) {
    const tr = 62.0;
    const mg = [-3.6, 0, 0], o = [3.6, 0, 0];
    const a0 = t * (1.4 - 0.7);
    items.push(<Bohr key="mg" t={t} c={mg} el="Mg" shells={[2, 8, 2]} outerFade={1 - P(t, tr + 0.9, 0.4)} hideOuter={[t >= tr ? 0 : -1, t >= tr + 0.5 ? 1 : -1]} op={P(t, 60.6, 0.5)} ns={1 - 0.35 * elastic(t, tr + 0.95, 12, 5)} sq={0.4 * spr(t, tr + 0.45, 18, 6)} />);
    items.push(<Bohr key="o" t={t} c={o} el="O" shells={[2, t >= tr + 0.95 ? 8 : t >= tr + 0.45 ? 7 : 6]} op={P(t, 60.8, 0.5)} ns={1 + 0.18 * elastic(t, tr + 0.45, 12, 5) + 0.18 * elastic(t, tr + 0.95, 12, 5)} sq={0.45 * (spr(t, tr + 0.45, 18, 6) + spr(t, tr + 0.95, 18, 6))} />);
    items.push(<Bolt key="f1" t={t} t0={tr} dur={0.45} a={bohrPos(mg, 2.45, a0)} b={bohrPos(o, 1.75, Math.PI)} />);
    items.push(<Bolt key="f2" t={t} t0={tr + 0.5} dur={0.45} a={bohrPos(mg, 2.45, a0 + Math.PI)} b={bohrPos(o, 1.75, Math.PI + 0.5)} />);
    [tr + 0.45, tr + 0.95].forEach((h, i) => items.push(<Halo key={"mf" + i} pos={o} color="#ffffff" size={8 * Math.max(0, 1 - (t - h) * 2.5) * (t >= h ? 1 : 0)} op={1} />, <Sparks key={"ms" + i} t={t} t0={h} pos={o} />));
    items.push(<Ring key="m1" t={t} t0={tr + 1.8} color={EL.O.h} pos={o} max={5} dur={0.8} />);
  }
  if (t >= 68.0 && t < 76.5) {
    const op = P(t, 68.1, 0.5) * (1 - P(t, 76.1, 0.4));
    const hL = [-2.3, -1.2, 0], hR = [2.3, -1.2, 0];
    items.push(<Bohr key="oc" t={t} c={[0, 0.6, 0]} el="O" shells={[2, 4]} op={op} tilt={0.2} />);
    [hL, hR].forEach((h0, i) => {
      const ta = 69.0 + i * 0.53;
      const far = [h0[0] * 4, h0[1] - 3, 3];
      const h = t < ta ? lerp3(far, h0, Math.pow(P(t, ta - 0.3, 0.3), 2.4)) : add(h0, norm([h0[0], h0[1] - 0.6, 0]), 0.3 * sprS(t, ta, 16, 6));
      if (t < ta - 0.3) return;
      items.push(<SBall key={"hb" + i} pos={h} el="H" op={op} dir={[h0[0], h0[1] - 0.6, 0]} a={t < ta ? -0.5 : 0.5 * spr(t, ta, 18, 6)} />, <Sparks key={"hs" + i} t={t} t0={ta} pos={h0} />);
      items.push(<Rod key={"hr" + i} a={[0, 0.6, 0]} b={h} color={i ? CYAN : PINK} t={t} op={op * 0.5 * eo(P(t, 70.2 + i * 0.4, 0.8))} r={0.05} pulses={false} />);
      const mid = lerp3([0, 0.6, 0], h, 0.55);
      const pair = eo(P(t, 70.2 + i * 0.4, 0.8));
      const dir = norm([h[0], h[1] - 0.6, 0]);
      const perp = [-dir[1], dir[0], 0];
      for (const sg of [-1, 1]) {
        const w = Math.sin(t * 3 + sg) * 0.5;
        const p = add(add(mid, dir, w), perp, sg * 0.28 * pair);
        items.push(<Halo key={`e${i}${sg}`} pos={p} color={GOLD} size={0.8 * pair + 0.01} op={op} />, <Halo key={`e2${i}${sg}`} pos={p} color="#fff" size={0.25 * pair + 0.01} op={op} />);
      }
      items.push(<Halo key={"ov" + i} pos={mid} color={i ? CYAN : PINK} size={3.2 * pair} op={0.35 * op} />);
    });
  }
  // S5: breakdown 76.5–93.5 + re-entry 93.5–104
  if (t >= 76.5 && t < 104) {
    const sOp = P(t, 81.5, 0.8) * (1 - P(t, 103.5, 0.5));
    let ang = 0, plus = 3, minus = 2;
    if (t < 93.5) {
      ang = 0.22 * (1 - spr(t, 81.6, 8, 2.2)) * (t >= 81.6 ? 1 : 0);
      if (t >= 85) { plus = 3; minus = 4; ang = -0.22 + 0.44 * spr(t, 85, 8, 2.2); }
    } else {
      ang = -0.22 * spr(t, 93.5, 9, 2.4);
      plus = 6; minus = 6;
    }
    items.push(<Scale key="sc" t={t} ang={ang} c={[0, -1.2, -1.5]} op={sOp} plus={plus} minus={minus} />);
    // Al + O trials
    if (t < 93.5) {
      const aop = P(t, 77.8, 0.6) * (1 - P(t, 92.6, 0.6) * 0.7);
      const lunge = (t0: number) => (t < t0 ? 0 : t < t0 + 0.22 ? Math.pow((t - t0) / 0.22, 2.4) * 1.5 : 1.5 - 1.5 * elastic(t, t0 + 0.22, 11, 3.5) - 0.6 * sprS(t, t0 + 0.22, 11, 3.5));
      const L = lunge(81.0) + lunge(83.6);
      const al = [-2.4 + L, 1.9, 0], ox = [2.4 - L, 1.9, 0];
      [81.22, 83.82].forEach((h, k) => items.push(<Sparks key={"ls" + k} t={t} t0={h} pos={[0, 1.9, 0]} />, <Ring key={"lr" + k} t={t} t0={h} color="#ff3355" pos={[0, 1.9, 0]} max={3} dur={0.5} />));
      items.push(<SBall key="al" pos={al} el="Al" op={aop} dir={[1, 0, 0]} a={0.5 * (spr(t, 81.22, 18, 6) + spr(t, 83.82, 18, 6))} />, <Hands key="alh" c={al} dirs={[[1, 0.3, 0], [1, -0.4, 0.3], [0.2, 1, 0]]} p={P(t, 78.2, 0.5)} color={EL.Al.h} t={t} r0={EL.Al.r} op={aop} />);
      items.push(<SBall key="ox" pos={ox} el="O" op={aop} dir={[1, 0, 0]} a={0.5 * (spr(t, 81.22, 18, 6) + spr(t, 83.82, 18, 6))} />, <Hands key="oxh" c={ox} dirs={[[-1, 0.2, 0], [-0.4, -1, 0]]} p={P(t, 78.6, 0.5)} color={EL.O.h} t={t} r0={EL.O.r} op={aop} />);
      if (t > 80.5 && t < 92) items.push(<Halo key="bad" pos={[al[0] + 0.5, al[1] + 1.7, 0]} color="#ff2244" size={1.4 + 0.5 * Math.sin(t * 9)} op={aop} />);
    } else {
      // Al2O3 snaps together
      const fs = [0, 1, 2, 3, 4].map((k) => eo5(P(t, 93.5 + k * 0.133 - 0.2, 0.2)));
      const f = Math.min(...fs);
      const atoms: [string, number[]][] = [["Al", [-1.5, 0.5, 0]], ["Al", [1.5, 0.5, 0]], ["O", [0, 1.5, 0.6]], ["O", [-2.7, 2.2, -0.3]], ["O", [2.7, 2.2, -0.3]]];
      const bonds = [[0, 2], [1, 2], [0, 3], [1, 4], [0, 4], [1, 3]];
      const rr = rnd(5);
      const pos = atoms.map(([, p], k) => lerp3([p[0] * 4 + (rr() - 0.5) * 6, p[1] + (rr() - 0.5) * 8, 6], p, fs[k]));
      [0, 1, 2, 3, 4].forEach((k) => items.push(<Sparks key={"xs" + k} t={t} t0={93.5 + k * 0.133} pos={atoms[k][1]} />));
      const jig = 1 + 0.18 * spr(t, 94.0, 12, 4);
      atoms.forEach(([el], i) => items.push(<SBall key={"x" + i} pos={[pos[i][0] * jig, 0.5 + (pos[i][1] - 0.5) * jig, pos[i][2]]} el={el} dir={[0, 1, 0]} a={fs[i] < 1 ? -0.45 : 0.5 * spr(t, 93.5 + i * 0.133, 18, 6)} />));
      if (f > 0.98) bonds.forEach(([a, b], i) => items.push(<Rod key={"xb" + i} a={pos[a]} b={pos[b]} color={GOLD} t={t} r={0.07} />));
      items.push(<Ring key="re1" t={t} t0={93.5} color={GOLD} pos={[0, 2.4, 0]} max={10} dur={1.2} tilt={1.4} />, <Ring key="re2" t={t} t0={93.6} color={CYAN} pos={[0, 2.4, 0]} max={14} dur={1.5} />);
      items.push(<Burst key="rb" t={t} t0={93.5} n={1200} speed={16} pos={[0, 2.4, 0]} seed={21} dur={2.0} size={0.4} />);
    }
  }
  // S6: application molecules 104–118 (right side models)
  if (t >= 104 && t < 118) {
    const which = t < 112 ? 0 : t < 115 ? 1 : 2;
    const c = [0, 0, 0];
    const s0 = which === 0 ? 104 : which === 1 ? 112 : 115;
    const f = Math.max(0.001, elastic(t, s0, 12, 5));
    const rot = t * 0.6 + 7 * (1 - Math.exp(-3 * (t - s0)));
    const geo: [string, number[]][] = which === 1
      ? [["Ca", [0, 0, 0]], ["Cl", [-2, 0, 0]], ["Cl", [2, 0, 0]]]
      : [[which === 0 ? "Al" : "Fe", [-1.3, -0.5, 0]], [which === 0 ? "Al" : "Fe", [1.3, -0.5, 0]], ["O", [0, 0.5, 0.8]], ["O", [-2.3, 1.0, -0.4]], ["O", [2.3, 1.0, -0.4]]];
    const bonds = which === 1 ? [[0, 1], [0, 2]] : [[0, 2], [1, 2], [0, 3], [1, 4], [0, 4], [1, 3]];
    items.push(
      <group key={"ap" + which} position={c as [number, number, number]} rotation={[0.25, rot, 0]} scale={0.8 * f}>
        {geo.map(([el, p], i) => <Ball key={i} pos={p} el={el} />)}
        {bonds.map(([a, b], i) => <Rod key={"b" + i} a={geo[a][1]} b={geo[b][1]} color={GOLD} t={t} r={0.07} />)}
      </group>
    );
    items.push(<Ring key="apr" t={t} t0={s0} color={GOLD} max={7} dur={0.9} />);
  }
  // S7: O2 单质 118–126
  if (t >= 118 && t < 126) {
    const op = P(t, 118.1, 0.5) * (1 - P(t, 125.6, 0.4));
    const pull = 0.35 * Math.max(0, Math.sin((t - 118.5) * 4.2)) * P(t, 119, 0.5);
    const a = [-1.25 - pull, 0, 0], b = [1.25 + pull, 0, 0];
    items.push(<Ball key="o2a" pos={a} el="O" op={op} />, <Ball key="o2b" pos={b} el="O" op={op} />);
    items.push(<Rod key="o2r1" a={[a[0], 0.22, 0]} b={[b[0], 0.22, 0]} color={GOLD} t={t} op={op} both />, <Rod key="o2r2" a={[a[0], -0.22, 0]} b={[b[0], -0.22, 0]} color={GOLD} t={t + 0.5} op={op} both />);
  }
  // S8: floating atom cloud for mnemonic/quiz/outro 126–173
  if (t >= 126) {
    const els = ["H", "O", "N", "C", "Cl", "Na", "Mg", "Al", "Ca", "Fe"];
    const r = rnd(77);
    const op = P(t, 126, 1.0);
    for (let i = 0; i < 34; i++) {
      const p = [r() * 26 - 13, r() * 14 - 7, r() * 10 - 17];
      const ph = r() * 6;
      const sc = eo5(P(t, 149.6, 0.6));
      if (sc >= 1) continue;
      items.push(<Ball key={"fa" + i} pos={[p[0] * (1 + 2 * sc), (p[1] + 0.5 * Math.sin(t * 0.6 + ph)) * (1 + 2 * sc), p[2] - 10 * sc]} el={els[i % els.length]} op={op * (1 - sc)} s={0.9} />);
    }
    if (t >= 149.4) {
      const kinds = ["H2O", "CH4", "NH3", "HCl", "CH4", "H2O", "NH3", "CH4"];
      ENDMOL.forEach((t0, k) => {
        const a = (k / 8) * Math.PI * 2 + (t - 150) * 0.12;
        const R0 = 5.4;
        const c = [Math.cos(a) * R0, (k % 2 ? 1.6 : -1.6), Math.sin(a) * R0];
        const m = MOLS[kinds[k]];
        const arr = m.dirs.map((_, i) => t0 + i * 0.066);
        items.push(<Former key={"em" + k} t={t} m={m} c={c} th={t0 - 0.25} arr={arr} rot={[0.3, t * 0.5 + k, 0]} s={0.85} fly={0.2} />);
        items.push(<Ring key={"emr" + k} t={t} t0={t0} color={RAINBOW[k % 7]} pos={c} max={4} dur={0.6} />);
      });
      items.push(<Burst key="eb" t={t} t0={149.6} n={1600} speed={22} seed={55} dur={2.2} size={0.55} />, <Ring key="er" t={t} t0={149.6} color="#ffffff" max={18} dur={1.3} tilt={1.4} />);
    }
    items.push(<Ring key="qr" t={t} t0={145.5} color={GOLD} max={14} dur={1.2} tilt={1.4} />, <Burst key="qb" t={t} t0={145.5} n={500} speed={10} seed={33} dur={1.8} size={0.4} />);
  }
  return (
    <>
      <RollRig cam={cam} />
      <color attach="background" args={["#05030f"]} />
      <fog attach="fog" args={["#05030f", 14, 48]} />
      <ambientLight intensity={0.35 * lit} />
      <directionalLight position={[4, 6, 6]} intensity={1.8 * lit} color="#ffffff" />
      <pointLight position={[-6, 2, 4]} intensity={60 * lit} distance={22} color={PINK} />
      <pointLight position={[6, -2, 3]} intensity={60 * lit} distance={22} color={CYAN} />
      <Nebula t={t} />
      <WarpStars t={t} />
      {items}
    </>
  );
}

// ---------------------------------------------------------------- overlay helpers
const glow = (size: number, color = "#ffffff", g = color): React.CSSProperties => ({
  fontFamily: SANS, fontWeight: 900, fontSize: size, color, letterSpacing: 2,
  textShadow: `0 0 14px ${g}, 0 0 46px ${g}99, 0 4px 24px rgba(0,0,0,0.8)`,
});
const plain = (size: number, color = "white"): React.CSSProperties => ({ fontFamily: SANS, fontWeight: 900, fontSize: size, color, letterSpacing: 2, textShadow: "0 4px 26px rgba(0,0,0,0.85)" });

type TP = { t0: number; t1: number; x?: number; y: number; mode?: "slam" | "up" | "type" | "fade"; align?: "left" | "center" | "right"; style: React.CSSProperties; children: React.ReactNode; dur?: number };
const T: React.FC<TP & { t: number }> = ({ t, t0, t1, x = 960, y, mode = "up", align = "center", style, children, dur }) => {
  const d = dur ?? (mode === "slam" ? 0.22 : 0.4);
  const p = P(t, t0, d);
  const vis = 1 - P(t, t1 - 0.3, 0.3);
  if (p <= 0 || vis <= 0) return null;
  let tr = "", op = vis;
  if (mode === "slam") { tr = `scale(${1 + 1.1 * (1 - eo5(p))})`; op *= Math.min(1, p * 2.5); }
  else if (mode === "up") { tr = `translateY(${(1 - eo(p)) * 50}px)`; op *= eo(p); }
  else if (mode === "fade") { op *= eo(p); }
  let content = children;
  if (mode === "type" && typeof children === "string") {
    const n = Math.ceil(P(t, t0, dur ?? children.length * 0.07) * children.length);
    content = <>{children.slice(0, n)}<span style={{ opacity: 0 }}>{children.slice(n)}</span></>;
  }
  const tx = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  const g = 0 * (mode === "slam" ? 1 : 0);
  const jit = mode === "slam" && g > 0.05 ? (rnd(1 + Math.floor(t * 30))() - 0.5) * 30 * g : 0;
  const base: React.CSSProperties = { position: "absolute", left: x, top: y, transform: `translateX(${tx}) translateX(${jit}px) ${tr}`, transformOrigin: "50% 50%", whiteSpace: "pre", opacity: op, ...style };
  if (g <= 0.02) return <div style={base}>{content}</div>;
  return (
    <>
      <div style={{ ...base, color: "#ff1744", textShadow: "none", opacity: op * g * 0.9, transform: `translateX(${tx}) translateX(${jit - 26 * g}px) ${tr}`, mixBlendMode: "screen", WebkitTextFillColor: "#ff1744" }}>{content}</div>
      <div style={{ ...base, color: "#00e5ff", textShadow: "none", opacity: op * g * 0.9, transform: `translateX(${tx}) translateX(${jit + 26 * g}px) ${tr}`, mixBlendMode: "screen", WebkitTextFillColor: "#00e5ff" }}>{content}</div>
      <div style={base}>{content}</div>
    </>
  );
};

const Badge: React.FC<{ t: number; t0: number; t1: number; at: number[]; cam: Cam; text: string; color: string; dy?: number; size?: number }> = ({ t, t0, t1, at, cam, text, color, dy = -90, size = 46 }) => {
  const o = P(t, t0, 0.3) * (1 - P(t, t1 - 0.3, 0.3));
  if (o <= 0) return null;
  const [x, y] = proj(at, cam);
  return (
    <div style={{ position: "absolute", left: x, top: y + dy, transform: `translate(-50%,-50%) scale(${back(P(t, t0, 0.35))})`, opacity: o,
      padding: "6px 20px", borderRadius: 999, background: `${color}28`, border: `3px solid ${color}`, boxShadow: `0 0 26px ${color}88`,
      ...glow(size, "#ffffff", color), whiteSpace: "pre" }}>{text}</div>
  );
};

const Sub: React.FC<{ children: React.ReactNode }> = ({ children }) => <sub style={{ fontSize: "0.58em", verticalAlign: "-0.25em" }}>{children}</sub>;
const Sup: React.FC<{ children: React.ReactNode }> = ({ children }) => <sup style={{ fontSize: "0.5em", verticalAlign: "0.9em" }}>{children}</sup>;

// cross method animation
const Cross: React.FC<{ t: number; t0: number; t1: number; A: string; B: string; va: string; vb: string; na: string; nb: string; y: number; big?: boolean; result: React.ReactNode }> = ({ t, t0, t1, A, B, va, vb, na, nb, y, big = true, result }) => {
  const o = P(t, t0, 0.3) * (1 - P(t, t1 - 0.3, 0.3));
  if (o <= 0) return null;
  const fs = big ? 170 : 110;
  const x0 = 150;
  const gap = big ? 340 : 230;
  const f = eio(P(t, t0 + 1.0, 1.0));
  const res = P(t, t0 + 2.1, 0.3);
  const col = (s: string) => (s.startsWith("+") ? "#ffb15c" : "#5cc8ff");
  const n = (txt: string, from: number[], to: number[], c: string) => (
    <div style={{ position: "absolute", left: lerp(from[0], to[0], f), top: lerp(from[1], to[1], f) - Math.sin(f * Math.PI) * 60, ...glow(fs * 0.42, c, c), fontFamily: LATIN }}>{txt}</div>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1100, height: fs * 2, opacity: o }}>
      <div style={{ position: "absolute", left: x0, top: fs * 0.45, ...glow(fs, "#fff", "#9fb2ff"), fontFamily: LATIN, opacity: 1 - res }}>{A}</div>
      <div style={{ position: "absolute", left: x0 + gap, top: fs * 0.45, ...glow(fs, "#fff", "#9fb2ff"), fontFamily: LATIN, opacity: 1 - res }}>{B}</div>
      <div style={{ position: "absolute", left: x0 + 10, top: 0, ...glow(fs * 0.36, col(va), col(va)), fontFamily: LATIN, opacity: 1 - res }}>{va}</div>
      <div style={{ position: "absolute", left: x0 + gap + 10, top: 0, ...glow(fs * 0.36, col(vb), col(vb)), fontFamily: LATIN, opacity: 1 - res }}>{vb}</div>
      {res < 1 && f > 0 && n(na, [x0 + 30, 0], [x0 + gap + fs * 0.9, fs * 1.1], col(va))}
      {res < 1 && f > 0 && n(nb, [x0 + gap + 30, 0], [x0 + fs * (A.length > 1 ? 1.3 : 0.8), fs * 1.1], col(vb))}
      {res > 0 && <div style={{ position: "absolute", left: x0, top: fs * 0.45, ...glow(fs, GOLD, GOLD), fontFamily: LATIN, transform: `scale(${1 + 0.6 * (1 - eo5(res))})`, transformOrigin: "0 50%", opacity: res }}>{result}</div>}
    </div>
  );
};

// ---------------------------------------------------------------- main
export const Valence3: React.FC = () => {
  const t = useT();
  const { width, height } = useVideoConfig();
  const cam = camAt2(t);
  const [dx, dy] = [0 * shake(t, HIT, 0)[0], 0];
  const fl = 0.55 * flashAmt(t, [[17.0, 1], [93.5, 0.35], [149.6, 0.3]], 9);
  const dim = win(t, 15.4, 17.0, 0.6, 0.02) * 0.45 + win(t, 87.0, 93.5, 0.8, 0.02) * 0.5 + win(t, 126.5, 149.5, 0.6, 0.1) * 0.3;
  const sweep = (t * 160) % 1600;
  const titleP = P(t, 17.0, 0.25), titleO = titleP * (1 - P(t, 18.8, 0.35));
  const n123 = t >= 142.5 && t < 145.5 ? String(3 - Math.floor(t - 142.5)) : "";
  const chip = (el: string, i: number, t0: number, val: string) => {
    const p = P(t, t0 + i * 0.12, 0.35);
    const e = EL[el] ?? { h: "#ffffff" };
    return (
      <div key={el + i} style={{ width: 128, height: 128, borderRadius: 22, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        background: `${e.h}26`, border: `3px solid ${e.h}`, boxShadow: `0 0 30px ${e.h}88`, transform: `scale(${back(p)}) translateY(${(1 - eo(p)) * 80}px)`, opacity: Math.min(1, p * 3) }}>
        <div style={{ ...glow(56, "#fff", e.h), fontFamily: LATIN, lineHeight: 1 }}>{el}</div>
        <div style={{ ...glow(26, e.h, e.h), fontFamily: LATIN, marginTop: 6 }}>{val}</div>
      </div>
    );
  };
  const row = (label: string, items: [string, string][], t0: number, y: number) => {
    const o = P(t, t0, 0.3) * (1 - P(t, 138.6, 0.4));
    if (o <= 0) return null;
    return (
      <div style={{ position: "absolute", left: 140, top: y, display: "flex", alignItems: "center", gap: 26, opacity: o }}>
        <div style={{ ...glow(64, "#fff", PINK), width: 520 }}>{label}</div>
        {items.map(([el, v], i) => chip(el, i, t0 + 0.3, v))}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ background: "#05030f" }}>
      <AbsoluteFill style={{ transform: `translate(${dx}px,${dy}px)` }}>
        <ThreeCanvas width={width} height={height} gl={{ antialias: true }}>
          <Scene t={t} />
        </ThreeCanvas>
        <AbsoluteFill style={{ background: "black", opacity: dim }} />
        <AbsoluteFill style={{ boxShadow: "inset 0 0 300px rgba(0,0,0,0.85)" }} />
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 52%, rgba(255,40,80,0.35), transparent 30%)", opacity: win(t, 87.2, 93.45, 0.8, 0.05) * (0.35 + 0.15 * Math.sin(t * 3)) }} />

        {/* ---------- S1 hook */}
        <T t={t} t0={0.3} t1={5.0} y={90} mode="slam" style={glow(120, "#fff", CYAN)}>水，为什么是 H<Sub>2</Sub>O？</T>
        <T t={t} t0={2.4} t1={10.4} y={880} style={plain(56)}>一个氧，偏偏拉着两个氢</T>
        <T t={t} t0={5.2} t1={10.4} y={90} mode="slam" style={glow(96, "#fff", "#ff3355")}>为什么不是 HO？也不是 H<Sub>3</Sub>O？</T>
        <Badge t={t} t0={5.6} t1={10.3} at={[-4.8, 0.3, -1]} cam={cam} text="HO ×" color="#ff3355" dy={-130} />
        <Badge t={t} t0={5.9} t1={10.3} at={[4.8, 0.3, -1]} cam={cam} text={"H₃O ×"} color="#ff3355" dy={-150} />
        {/* ---------- S2 tension */}
        <T t={t} t0={10.9} t1={15.3} y={90} mode="type" style={plain(76)}>{"第三个氢想挤进来——"}</T>
        <T t={t} t0={13.7} t1={15.3} y={200} mode="slam" style={glow(90, "#ff6b85", "#ff3355")}>被弹开了！</T>
        <T t={t} t0={15.6} t1={17.0} y={880} mode="fade" dur={0.8} style={plain(60, "rgba(255,255,255,0.85)")}>氧原子好像……只有两只“手”</T>
        {/* ---------- CLIMAX title */}
        {titleO > 0 && (
          <div style={{ position: "absolute", width: "100%", top: 250, textAlign: "center", opacity: titleO, transform: `scale(${1 + 1.4 * (1 - eo5(titleP))})` }}>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 300, lineHeight: 1.1, letterSpacing: 20,
              background: `linear-gradient(100deg, #ff3355, #ffd84d, #33ff88, #3df5ff, #b46bff, #ff4fd8, #ff3355)`, backgroundSize: "1600px 100%", backgroundPosition: `${sweep}px 0`,
              WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: "drop-shadow(0 0 30px rgba(255,255,255,0.45))" }}>化合价</div>
            <div style={{ ...glow(84, "#fff", GOLD), marginTop: 10, opacity: P(t, 17.45, 0.3) }}>= 原子伸出的“手”</div>
          </div>
        )}
        {/* ---------- S3 hands */}
        <T t={t} t0={19.13} t1={22.3} y={90} mode="slam" style={glow(84, "#fff", CYAN)}>氢：1 只手</T>
        <Badge t={t} t0={19.4} t1={24.9} at={[-2.6, 0.5, 0]} cam={cam} text="H  1" color={EL.H.h} dy={-110} />
        <T t={t} t0={22.5} t1={25.0} y={90} mode="slam" style={glow(84, "#fff", EL.O.h)}>氧：2 只手</T>
        <T t={t} t0={25.0} t1={28.6} y={90} mode="up" style={glow(80, "#fff", GOLD)}>2 只手，正好拉住 2 个氢</T>
        <T t={t} t0={26.6} t1={28.6} y={860} mode="slam" style={glow(110, GOLD, GOLD)}>→ H<Sub>2</Sub>O</T>
        <T t={t} t0={29.6} t1={35.9} y={90} mode="slam" style={glow(84, "#fff", EL.N.h)}>氮：3 只手 → NH<Sub>3</Sub></T>
        <T t={t} t0={36.14} t1={41.4} y={90} mode="slam" style={glow(96, "#fff", PINK)}>碳：4 只手 → CH<Sub>4</Sub></T>
        <T t={t} t0={41.7} t1={44.5} y={90} mode="up" style={glow(80, "#fff", EL.Cl.h)}>氯：1 只手 → HCl</T>
        <T t={t} t0={44.64} t1={46.7} y={150} mode="slam" style={glow(92, GOLD, GOLD)}>“手”的数量 = 化合价的数值</T>
        {t >= 41.6 && t < 46.7 && ["H₂O", "NH₃", "CH₄", "HCl"].map((s, k) => (
          <Badge key={s} t={t} t0={41.8 + k * 0.15} t1={46.7} at={[-6 + k * 4, -2.9, 0]} cam={cam} text={s} color={[EL.O.h, EL.N.h, PINK, EL.Cl.h][k]} dy={150} size={40} />
        ))}
        {/* ---------- S4 electrons */}
        <T t={t} t0={46.9} t1={51.6} y={90} mode="slam" style={glow(88, "#fff", PINK)}>可原子，为什么会有“手”？</T>
        <T t={t} t0={48.6} t1={51.6} y={880} style={plain(56)}>秘密藏在 最外层的电子 里</T>
        <Badge t={t} t0={47.6} t1={53.5} at={NA_C} cam={cam} text="Na  钠" color={EL.Na.h} dy={-230} />
        <Badge t={t} t0={47.9} t1={53.5} at={CL_C} cam={cam} text="Cl  氯" color={EL.Cl.h} dy={-230} />
        <T t={t} t0={51.8} t1={55.4} y={90} mode="up" style={plain(68)}>钠的最外层，只有 1 个电子</T>
        <T t={t} t0={53.6} t1={55.4} y={880} mode="slam" style={glow(66, GOLD, GOLD)}>送出去！</T>
        <Badge t={t} t0={55.3} t1={58.4} at={naPos(t)} cam={cam} text="Na⁺  +1" color={EL.Na.h} dy={t > 58.2 ? -110 : -230} />
        <Badge t={t} t0={55.5} t1={58.4} at={clPos(t)} cam={cam} text="Cl⁻  −1" color={EL.Cl.h} dy={t > 58.2 ? -130 : -230} />
        <T t={t} t0={55.6} t1={60.4} y={90} mode="up" style={glow(70, "#fff", EL.Na.h)}>丢 1 个电子 → +1 价</T>
        <T t={t} t0={56.8} t1={60.4} y={190} mode="up" style={glow(70, "#fff", EL.Cl.h)}>抢 1 个电子 → −1 价</T>
        <T t={t} t0={58.6} t1={60.4} y={880} mode="slam" style={glow(70, GOLD, GOLD)}>正负一吸 → NaCl（食盐）</T>
        <Badge t={t} t0={60.7} t1={67.9} at={[-3.6, 0, 0]} cam={cam} text={t > 63.4 ? "Mg²⁺  +2" : "Mg  镁"} color={EL.Mg.h} dy={-230} />
        <Badge t={t} t0={60.9} t1={67.9} at={[3.6, 0, 0]} cam={cam} text={t > 63.8 ? "O²⁻  −2" : "O  氧"} color={EL.O.h} dy={-230} />
        <T t={t} t0={61.0} t1={64.9} y={90} mode="up" style={plain(68)}>镁有 2 个电子要送，氧正好缺 2 个</T>
        <T t={t} t0={65.0} t1={67.9} y={90} mode="slam" style={glow(74, GOLD, GOLD)}>丢几个，就正几价；抢几个，就负几价</T>
        <T t={t} t0={68.3} t1={70.2} y={90} mode="slam" style={glow(84, "#fff", CYAN)}>不丢也不抢呢？</T>
        <T t={t} t0={70.3} t1={76.3} y={90} mode="up" style={glow(76, "#fff", PINK)}>共用一对电子，也算一只“手”</T>
        <T t={t} t0={73.2} t1={76.3} y={880} mode="up" style={glow(64, GOLD, GOLD)}>在水里：H 是 +1，O 是 −2</T>
        {/* ---------- S5 breakdown */}
        <T t={t} t0={76.8} t1={80.2} y={850} mode="slam" style={glow(110, "#fff", "#ff3355")}>但是——</T>
        <Badge t={t} t0={78.0} t1={92.6} at={[-2.4, 1.9, 0]} cam={cam} text="Al  +3" color={EL.Al.h} dy={-110} />
        <Badge t={t} t0={78.4} t1={92.6} at={[2.4, 1.9, 0]} cam={cam} text="O  −2" color={EL.O.h} dy={-110} />
        <T t={t} t0={80.4} t1={86.8} y={90} mode="up" style={glow(76, "#fff", "#ff3355")}>铝 3 只手，氧 2 只手——怎么配？</T>
        <T t={t} t0={82.6} t1={86.8} y={880} mode="up" style={plain(54, "rgba(255,255,255,0.8)")}>一个配一个？剩一只手。 两个氧？又多了一只……</T>
        <T t={t} t0={87.3} t1={93.4} y={420} mode="type" dur={1.6} style={plain(78)}>{"化学家找到了一条铁律——"}</T>
        <T t={t} t0={90.4} t1={93.4} y={560} mode="fade" dur={1.0} style={plain(54, "rgba(255,255,255,0.7)")}>答案，只有一个数字</T>
        {/* ---------- S5b re-entry */}
        {t >= 93.5 && t < 97.6 && (
          <div style={{ position: "absolute", width: "100%", top: 200, textAlign: "center", opacity: 1 - P(t, 97.2, 0.4), transform: `scale(${1 + 1.6 * (1 - eo5(P(t, 93.5, 0.25)))})`, ...glow(330, GOLD, GOLD), fontFamily: LATIN }}>0</div>
        )}
        <T t={t} t0={94.1} t1={103.8} y={880} mode="up" style={glow(66, "#fff", GOLD)}>化合物里，正负化合价加起来 = 0</T>
        <T t={t} t0={97.7} t1={103.8} y={90} mode="slam" style={{ ...glow(100, "#fff", GOLD), fontFamily: LATIN }}>(+3)×2 + (−2)×3 = 0</T>
        <T t={t} t0={99.6} t1={103.8} x={1560} y={520} mode="up" style={glow(84, GOLD, GOLD)}>→ Al<Sub>2</Sub>O<Sub>3</Sub></T>
        {/* ---------- S6 cross method */}
        <T t={t} t0={104.2} t1={117.8} x={150} y={80} align="left" mode="slam" style={glow(84, "#fff", PINK)}>写化学式：交叉法</T>
        <Cross t={t} t0={105.0} t1={111.8} A="Al" B="O" va="+3" vb="−2" na="3" nb="2" y={300} result={<>Al<Sub>2</Sub>O<Sub>3</Sub></>} />
        <T t={t} t0={108.0} t1={111.8} x={150} y={800} align="left" mode="up" style={plain(52, "rgba(255,255,255,0.85)")}>价数交叉，变成对方的“个数”</T>
        <Cross t={t} t0={112.0} t1={114.9} A="Ca" B="Cl" va="+2" vb="−1" na="2" nb="" y={300} result={<>CaCl<Sub>2</Sub></>} />
        <Cross t={t} t0={115.0} t1={117.9} A="Fe" B="O" va="+3" vb="−2" na="3" nb="2" y={300} result={<>Fe<Sub>2</Sub>O<Sub>3</Sub></>} />
        <T t={t} t0={113.0} t1={117.8} x={150} y={800} align="left" mode="up" style={plain(48, "rgba(255,255,255,0.7)")}>（个数是 1 就不写）</T>
        {/* ---------- S7 elements */}
        <T t={t} t0={118.3} t1={125.8} y={90} mode="slam" style={glow(84, "#fff", CYAN)}>那 O<Sub>2</Sub> 这种“单质”呢？</T>
        <T t={t} t0={120.4} t1={125.8} y={800} mode="up" style={plain(58)}>两个一样的原子拔河，谁也不占便宜</T>
        <T t={t} t0={122.6} t1={125.8} y={890} mode="slam" style={glow(72, GOLD, GOLD)}>单质里，化合价 = 0</T>
        <Badge t={t} t0={122.8} t1={125.8} at={[-1.25, 0, 0]} cam={cam} text="0" color={GOLD} dy={-110} />
        <Badge t={t} t0={122.9} t1={125.8} at={[1.25, 0, 0]} cam={cam} text="0" color={GOLD} dy={-110} />
        {/* ---------- S8 mnemonic */}
        <T t={t} t0={126.2} t1={138.8} x={140} y={90} align="left" mode="slam" style={glow(76, "#fff", PINK)}>背下这三句，够用一整年</T>
        {row("一价钾钠氯氢银", [["K", "+1"], ["Na", "+1"], ["Cl", "−1"], ["H", "+1"], ["Ag", "+1"]], 127.5, 260)}
        {row("二价氧钙钡镁锌", [["O", "−2"], ["Ca", "+2"], ["Ba", "+2"], ["Mg", "+2"], ["Zn", "+2"]], 131.8, 470)}
        {row("三铝四硅五价磷", [["Al", "+3"], ["Si", "+4"], ["P", "+5"]], 136.0, 680)}
        {/* ---------- quiz */}
        <T t={t} t0={139.2} t1={149.4} y={120} mode="slam" style={glow(84, "#fff", CYAN)}>考考你：</T>
        <T t={t} t0={139.8} t1={149.4} y={260} mode="slam" style={{ ...glow(150, "#fff", CYAN) }}>P<Sub>2</Sub>O<Sub>5</Sub> 里，磷几价？</T>
        {n123 && <div style={{ position: "absolute", width: "100%", top: 520, textAlign: "center", ...glow(220, GOLD, GOLD), fontFamily: LATIN, transform: `scale(${1 + 0.5 * (1 - eo5((t - 142.5) % 1))})` }}>{n123}</div>}
        <T t={t} t0={145.5} t1={149.4} y={500} mode="slam" style={{ ...glow(240, GOLD, GOLD), fontFamily: LATIN }}>+5</T>
        <T t={t} t0={146.3} t1={149.4} y={820} mode="up" style={{ ...plain(64), fontFamily: LATIN }}>2x + (−2)×5 = 0 → x = +5</T>
        {/* ---------- comment bait */}
        <T t={t} t0={160.0} t1={TT} y={830} mode="up" style={glow(62, GOLD, GOLD)}>评论区：KMnO₄ 里，锰几价？</T>
        {/* series bug */}
        <div style={{ position: "absolute", left: 70, top: 52, display: "flex", alignItems: "center", gap: 18, opacity: P(t, 0.2, 0.5) * (1 - P(t, 170, 0.5)), fontFamily: SANS }}>
          <div style={{ background: "#ef6c00", color: "white", fontWeight: 900, fontSize: 30, padding: "6px 16px", borderRadius: 8 }}>化学</div>
          <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 28, fontWeight: 700, letterSpacing: 2 }}>知识探索者</div>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 24 }}>九年级上 · 化合价</div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff6e0", opacity: fl * 0.8, pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "black", opacity: P(t, TT - 2.2, 2.0), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
