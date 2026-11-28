import React from "react";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

export const BAR = 2.1258;
export const BOOM = 17.0;
export const PEAKS = [19.13, 36.14, 44.64];
export const TOTAL = 49.0;

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const P = (t: number, t0: number, d: number) => (d > 0 ? clamp((t - t0) / d) : t >= t0 ? 1 : 0);
export const eo = (x: number) => 1 - Math.pow(1 - x, 3);
export const eo5 = (x: number) => 1 - Math.pow(1 - x, 5);
export const eio = (x: number) => x * x * (3 - 2 * x);
export const back = (x: number, c = 1.7) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
export const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
export const win = (t: number, a: number, b: number, fi = 0.3, fo = 0.3) => Math.min(P(t, a, fi), 1 - P(t, b - fo, fo));

export const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};

// keyframes: [[t, value], ...] with easing between
export function kf(t: number, keys: [number, number][], ease = eio): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t <= t1) return lerp(v0, v1, ease(clamp((t - t0) / (t1 - t0))));
  }
  return keys[keys.length - 1][1];
}
export function kfv(t: number, keys: [number, number[]][], ease = eio): number[] {
  const n = keys[0][1].length;
  return Array.from({ length: n }, (_, i) => kf(t, keys.map(([k, v]) => [k, v[i]] as [number, number]), ease));
}

export const shake = (t: number, hits: [number, number][], amp = 22, decay = 8) => {
  let dx = 0, dy = 0;
  for (const [h, a] of hits) {
    if (t >= h) {
      const e = Math.exp(-(t - h) * decay) * amp * a;
      dx += e * Math.sin((t - h) * 83);
      dy += e * Math.cos((t - h) * 71);
    }
  }
  return [dx, dy];
};
export const flashAmt = (t: number, hits: [number, number][], decay = 6) =>
  Math.max(0, ...hits.map(([h, a]) => (t >= h ? Math.exp(-(t - h) * decay) * a : 0)));

export const SANS = "'Noto Sans CJK SC', sans-serif";
export const KAI = "'LXGW WenKai', serif";
export const LATIN = "'Poppins', 'Noto Sans CJK SC', sans-serif";

type TxtProps = {
  t0: number;
  t1?: number;
  mode?: "slam" | "fade" | "type" | "pop" | "up";
  dur?: number;
  style?: React.CSSProperties;
  children: string;
  x?: number;
  y?: number;
  align?: "left" | "center" | "right";
  out?: number;
};
// absolutely positioned text with entry animation; (x,y) = anchor at top
export const Txt: React.FC<TxtProps> = ({ t0, t1, mode = "fade", dur, style, children, x = 960, y = 500, align = "center", out = 0.3 }) => {
  const t = useT();
  const d = dur ?? (mode === "type" ? Math.max(0.25, children.length * 0.06) : mode === "slam" ? 0.22 : 0.4);
  const p = P(t, t0, d);
  const vis = t1 !== undefined ? 1 - P(t, t1 - out, out) : 1;
  if (p <= 0 || vis <= 0) return null;
  let transform = "";
  let opacity = vis;
  let content: string = children;
  if (mode === "slam") {
    const s = 1 + 1.1 * (1 - eo5(p));
    transform = `scale(${s})`;
    opacity *= clamp(p * 2.5);
  } else if (mode === "pop") {
    transform = `scale(${back(p)})`;
    opacity *= clamp(p * 3);
  } else if (mode === "up") {
    transform = `translateY(${(1 - eo(p)) * 60}px)`;
    opacity *= eo(p);
  } else if (mode === "type") {
    const n = Math.ceil(p * children.length);
    content = children.slice(0, n);
  } else {
    transform = `translateY(${(1 - eo(p)) * 24}px)`;
    opacity *= eo(p);
  }
  const tx = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translateX(${tx}) ${transform}`,
        transformOrigin: align === "center" ? "50% 50%" : align === "left" ? "0% 50%" : "100% 50%",
        whiteSpace: "pre",
        opacity,
        textAlign: align,
        ...style,
      }}
    >
      {mode === "type" ? (
        <>
          {content}
          <span style={{ opacity: 0 }}>{children.slice(content.length)}</span>
        </>
      ) : (
        content
      )}
    </div>
  );
};

export const CamRig: React.FC<{ pos: number[]; look: number[]; fov?: number }> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  if (fov && (camera as THREE.PerspectiveCamera).fov !== fov) {
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

// glowing beam from a to b, drawn to fraction p
export const Beam: React.FC<{ a: number[]; b: number[]; p: number; color: string; r?: number; dashed?: boolean; opacity?: number }> = ({ a, b, p, color, r = 0.03, dashed, opacity = 1 }) => {
  if (p <= 0) return null;
  const A = new THREE.Vector3(...(a as [number, number, number]));
  const B = new THREE.Vector3(...(b as [number, number, number]));
  const dir = B.clone().sub(A);
  const L = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  if (dashed) {
    const n = Math.max(2, Math.floor(L / 0.18));
    const segs = [];
    for (let i = 0; i < n; i++) {
      const f0 = i / n, f1 = (i + 0.55) / n;
      if (f0 > p) break;
      const ff1 = Math.min(f1, p);
      const mid = A.clone().add(dir.clone().multiplyScalar((f0 + ff1) / 2));
      segs.push(
        <mesh key={i} position={mid} quaternion={q}>
          <cylinderGeometry args={[r, r, L * (ff1 - f0), 8]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
        </mesh>
      );
    }
    return <group>{segs}</group>;
  }
  const mid = A.clone().add(dir.clone().multiplyScalar(p / 2));
  return (
    <group>
      <mesh position={mid} quaternion={q}>
        <cylinderGeometry args={[r, r, L * p, 10]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
      </mesh>
      <mesh position={mid} quaternion={q}>
        <cylinderGeometry args={[r * 3.2, r * 3.2, L * p, 10]} />
        <meshBasicMaterial color={color} transparent opacity={0.18 * opacity} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const Glow: React.FC<{ pos: number[]; color: string; size: number; opacity?: number }> = ({ pos, color, size, opacity = 1 }) => (
  <group position={pos as [number, number, number]}>
    {[1, 1.8, 3].map((k, i) => (
      <mesh key={i}>
        <sphereGeometry args={[size * k, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * [1, 0.25, 0.08][i]} toneMapped={false} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

export const ShakeFlash: React.FC<{ hits: [number, number][]; children: React.ReactNode; flashColor?: string; amp?: number }> = ({ hits, children, flashColor = "white", amp = 22 }) => {
  const t = useT();
  const [dx, dy] = shake(t, hits, amp);
  const fl = flashAmt(t, hits);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${1 + 0.02 * fl})` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: flashColor, opacity: fl * 0.75, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

// series bug top-left
export const Bug: React.FC<{ subject: string; color: string; grade: string; dark?: boolean }> = ({ subject, color, grade, dark = true }) => {
  const t = useT();
  const o = P(t, 0.2, 0.5) * (1 - P(t, 47.2, 0.6));
  return (
    <div style={{ position: "absolute", left: 70, top: 52, display: "flex", alignItems: "center", gap: 18, opacity: o, fontFamily: SANS }}>
      <div style={{ background: color, color: "white", fontWeight: 900, fontSize: 30, padding: "6px 16px", borderRadius: 8 }}>{subject}</div>
      <div style={{ color: dark ? "rgba(255,255,255,0.85)" : "rgba(20,20,20,0.85)", fontSize: 28, fontWeight: 700, letterSpacing: 2 }}>知识探索者</div>
      <div style={{ color: dark ? "rgba(255,255,255,0.5)" : "rgba(20,20,20,0.5)", fontSize: 24 }}>{grade}</div>
    </div>
  );
};

// final fade to black over last 1.8s
export const EndFade: React.FC<{ color?: string }> = ({ color = "black" }) => {
  const t = useT();
  return <AbsoluteFill style={{ background: color, opacity: P(t, TOTAL - 1.5, 1.4), pointerEvents: "none" }} />;
};
