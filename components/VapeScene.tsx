"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";

// 🎨 Colores del vaper
const BODY_TOP = "#2b1a55";
const BODY_BOTTOM = "#0d0a1f";
// Los acentos cambian suavemente de A (arriba de la página) a B (abajo)
const ACCENT_1_A = "#d946ef";
const ACCENT_1_B = "#8b5cf6";
const ACCENT_2_A = "#a78bfa";
const ACCENT_2_B = "#22d3ee";

// Modo liviano en celulares
const LITE = typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;
const PUFFS = LITE ? 30 : 80;

type Progress = { current: number };
type Pointer = { current: { x: number; y: number } };

const burstAt = (t: number) => 0.5 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 0.9)), 2);

function tint(m: THREE.MeshStandardMaterial | null | undefined, c: THREE.Color) {
  if (!m) return;
  m.color.copy(c);
  m.emissive.copy(c);
}

function useAccentColors() {
  return useMemo(
    () => ({
      a1: new THREE.Color(ACCENT_1_A),
      b1: new THREE.Color(ACCENT_1_B),
      a2: new THREE.Color(ACCENT_2_A),
      b2: new THREE.Color(ACCENT_2_B),
      t1: new THREE.Color(),
      t2: new THREE.Color(),
    }),
    []
  );
}

/* ---------- HUMO ---------- */
function Smoke({ progress }: { progress: Progress }) {
  const group = useRef<THREE.Group>(null);

  const texture = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.4, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }, []);

  const puffs = useMemo(
    () =>
      Array.from({ length: PUFFS }, (_, i) => ({
        offset: i / PUFFS,
        dx: (Math.random() - 0.5) * 2,
        dz: (Math.random() - 0.5) * 1,
        size: 0.7 + Math.random() * 0.8,
        speed: 0.14 + Math.random() * 0.08,
        tint: Math.random() > 0.5 ? "#f5d0fe" : "#ddd6fe",
      })),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const intensity = 0.5 + progress.current * 1.5;
    const burst = burstAt(t);
    group.current?.children.forEach((child, i) => {
      const p = puffs[i];
      const life = (t * p.speed + p.offset) % 1;
      child.position.set(
        p.dx * life * (1 + intensity) + Math.sin(t * 0.8 + i) * 0.25 * life,
        life * (2.8 + intensity * 1.8),
        p.dz * life
      );
      const s = p.size * (0.5 + life * 2.2) * (0.7 + intensity * 0.6) * (0.85 + burst * 0.3);
      child.scale.set(s, s, 1);
      ((child as THREE.Sprite).material as THREE.SpriteMaterial).opacity =
        Math.sin(life * Math.PI) * 0.3 * Math.min(intensity, 1.4) * (0.55 + burst * 0.7);
    });
  });

  return (
    <group ref={group} position={[0, 2.3, 0]}>
      {puffs.map((p, i) => (
        <sprite key={i}>
          <spriteMaterial
            map={texture}
            color={p.tint}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

/* ---------- TEXTURA DEL CUERPO ---------- */
function useBodyTexture() {
  return useMemo(() => {
    const w = 256;
    const h = 512;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, BODY_TOP);
    g.addColorStop(1, BODY_BOTTOM);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 7; i++) {
      ctx.save();
      ctx.translate(Math.random() * w, Math.random() * h);
      ctx.rotate(-0.6);
      ctx.fillRect(-120, -6, 240, 6 + Math.random() * 18);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/* ---------- TU LOGO SOBRE EL VAPER ---------- */
function LogoPlane({ url }: { url: string | null }) {
  const [state, setState] = useState<{ tex: THREE.Texture; w: number; h: number } | null>(null);

  useEffect(() => {
    if (!url) return;
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      url,
      (tex) => {
        if (!alive) return;
        tex.colorSpace = THREE.SRGBColorSpace;
        const img = tex.image as { width: number; height: number };
        const ar = img.width / img.height;
        const max = 0.55;
        setState({ tex, w: ar >= 1 ? max : max * ar, h: ar >= 1 ? max / ar : max });
      },
      undefined,
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [url]);

  if (!state) return null;
  return (
    <mesh position={[0, 1.02, 0.352]}>
      <planeGeometry args={[state.w, state.h]} />
      <meshBasicMaterial
        map={state.tex}
        transparent
        toneMapped={false}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );
}

/* ---------- VAPER ---------- */
function Vape({ progress, logoUrl }: { progress: Progress; logoUrl: string | null }) {
  const body = useRef<THREE.Group>(null);
  const bars = useRef<THREE.Mesh[]>([]);
  const barMats = useRef<THREE.MeshStandardMaterial[]>([]);
  const edgeMats = useRef<THREE.MeshStandardMaterial[]>([]);
  const ring = useRef<THREE.MeshStandardMaterial>(null);
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  const bodyTex = useBodyTexture();
  const col = useAccentColors();

  const mouthpiece = useMemo(
    () => [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.34, 0),
      new THREE.Vector2(0.36, 0.06),
      new THREE.Vector2(0.3, 0.3),
      new THREE.Vector2(0.22, 0.5),
      new THREE.Vector2(0.2, 0.56),
      new THREE.Vector2(0, 0.56),
    ],
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const p = progress.current;
    const b = burstAt(t);

    col.t1.copy(col.a1).lerp(col.b1, p);
    col.t2.copy(col.a2).lerp(col.b2, p);

    if (body.current) {
      body.current.rotation.y = Math.sin(t * 0.6) * 0.5 + p * Math.PI * 4;
    }

    bars.current.forEach((m, i) => {
      if (!m) return;
      const h = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2 + i * 0.9));
      const height = h * 0.9;
      m.scale.y = height;
      m.position.y = -0.62 + height / 2;
    });

    tint(ring.current, col.t1);
    tint(screen.current, col.t1);
    barMats.current.forEach((m) => tint(m, col.t2));
    edgeMats.current.forEach((m) => {
      tint(m, col.t2);
      if (m) m.emissiveIntensity = 1.2 + Math.sin(t * 3) * 0.6;
    });

    if (ring.current) ring.current.emissiveIntensity = 1.2 + b * 2.4;
    if (screen.current) screen.current.emissiveIntensity = 0.6 + b * 0.8;
  });

  return (
    <group ref={body}>
      {/* cuerpo */}
      <RoundedBox args={[1.25, 3.1, 0.7]} radius={0.3} smoothness={LITE ? 4 : 8}>
        <meshPhysicalMaterial
          map={bodyTex}
          roughness={0.25}
          metalness={0.35}
          clearcoat={1}
          clearcoatRoughness={0.15}
        />
      </RoundedBox>

      {/* tu logo */}
      <LogoPlane url={logoUrl} />

      {/* vidrio frontal */}
      <RoundedBox args={[0.95, 1.5, 0.05]} radius={0.1} smoothness={LITE ? 3 : 6} position={[0, -0.2, 0.36]}>
        <meshPhysicalMaterial color="#05060d" roughness={0.08} metalness={0.9} clearcoat={1} />
      </RoundedBox>

      {/* pantalla */}
      <group position={[0, -0.2, 0.4]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.6, 0.03, 0.02]} />
          <meshStandardMaterial ref={screen} color={ACCENT_1_A} emissive={ACCENT_1_A} emissiveIntensity={1} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            ref={(m) => {
              if (m) bars.current[i] = m;
            }}
            position={[-0.28 + i * 0.14, -0.3, 0]}
          >
            <boxGeometry args={[0.08, 1, 0.02]} />
            <meshStandardMaterial
              ref={(m: THREE.MeshStandardMaterial | null) => {
                if (m) barMats.current[i] = m;
              }}
              color={ACCENT_2_A}
              emissive={ACCENT_2_A}
              emissiveIntensity={1.8}
            />
          </mesh>
        ))}
      </group>

      {/* tiras luminosas laterales */}
      {[-0.56, 0.56].map((x, k) => (
        <mesh key={x} position={[x, -0.1, 0.35]}>
          <boxGeometry args={[0.03, 2.5, 0.03]} />
          <meshStandardMaterial
            ref={(m: THREE.MeshStandardMaterial | null) => {
              if (m) edgeMats.current[k] = m;
            }}
            color={ACCENT_2_A}
            emissive={ACCENT_2_A}
            emissiveIntensity={1.5}
          />
        </mesh>
      ))}

      {/* base */}
      <RoundedBox args={[1.12, 0.18, 0.6]} radius={0.08} smoothness={4} position={[0, -1.6, 0]}>
        <meshStandardMaterial color="#0a0a12" metalness={0.8} roughness={0.3} />
      </RoundedBox>

      {/* cuello + boquilla + aro luminoso */}
      <group position={[0, 1.55, 0]} scale={[1, 1, 0.75]}>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.42, 0.46, 0.16, LITE ? 24 : 48]} />
          <meshStandardMaterial color="#c9ccd6" metalness={1} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.4, 0.025, 12, LITE ? 24 : 48]} />
          <meshStandardMaterial ref={ring} color={ACCENT_1_A} emissive={ACCENT_1_A} emissiveIntensity={2} />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <latheGeometry args={[mouthpiece, LITE ? 24 : 48]} />
          <meshPhysicalMaterial color="#e9e5f5" roughness={0.3} metalness={0.2} clearcoat={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- POSICIÓN SEGÚN SCROLL Y MOUSE ---------- */
function Rig({
  progress,
  pointer,
  logoUrl,
}: {
  progress: Progress;
  pointer: Pointer;
  logoUrl: string | null;
}) {
  const group = useRef<THREE.Group>(null);
  const mobile = useThree((s) => s.size.width) < 768;

  const glow = useMemo(() => {
    const size = 256;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.5, "rgba(255,255,255,0.25)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const p = progress.current;
    const t = state.clock.elapsedTime;

    const targetX = mobile ? 0 : 2.4 * Math.cos(p * Math.PI * 3);
    const targetY = (mobile ? 0.2 : -1.2) - p * 0.8 + Math.sin(t) * 0.12;
    const targetS = (mobile ? 0.6 : 0.9) * (1 - Math.min(p * 1.2, 0.45));
    const targetZ = -p * 3;

    g.position.x += (targetX - g.position.x) * 0.06;
    g.position.y += (targetY - g.position.y) * 0.06;
    g.position.z += (targetZ - g.position.z) * 0.06;
    const s = g.scale.x + (targetS - g.scale.x) * 0.06;
    g.scale.set(s, s, s);

    // sigue suavemente el mouse / el dedo
    g.rotation.y += (pointer.current.x * 0.25 - g.rotation.y) * 0.05;
    g.rotation.x += (-pointer.current.y * 0.15 - g.rotation.x) * 0.05;
  });

  return (
    <group ref={group} scale={0.9}>
      <Vape progress={progress} logoUrl={logoUrl} />
      <Smoke progress={progress} />
      {/* halo de luz en el piso */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, 0]}>
        <circleGeometry args={[1.7, LITE ? 24 : 48]} />
        <meshBasicMaterial
          map={glow}
          color={ACCENT_1_A}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/* ---------- LUCES (cambian de color con el scroll) ---------- */
function Lights({ progress }: { progress: Progress }) {
  const l1 = useRef<THREE.PointLight>(null);
  const l2 = useRef<THREE.PointLight>(null);
  const col = useAccentColors();

  useFrame(() => {
    const p = progress.current;
    l1.current?.color.copy(col.t1.copy(col.a1).lerp(col.b1, p));
    l2.current?.color.copy(col.t2.copy(col.a2).lerp(col.b2, p));
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[0, 5, 5]} intensity={1.4} />
      <pointLight ref={l1} position={[4, 4, 5]} intensity={90} color={ACCENT_1_A} />
      <pointLight ref={l2} position={[-4, -2, 5]} intensity={90} color={ACCENT_2_A} />
      <pointLight position={[0, 3, -4]} intensity={60} color="#a78bfa" />
    </>
  );
}

export default function VapeScene({
  progress,
  pointer,
  logoUrl,
}: {
  progress: Progress;
  pointer: Pointer;
  logoUrl: string | null;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 9], fov: 45 }}
      dpr={LITE ? 1 : [1, 1.5]}
      gl={{ alpha: true, antialias: !LITE }}
    >
      <Lights progress={progress} />
      {!LITE && (
        <Sparkles count={45} scale={[12, 9, 6]} size={3} speed={0.4} opacity={0.7} color="#e9d5ff" />
      )}
      <Rig progress={progress} pointer={pointer} logoUrl={logoUrl} />
    </Canvas>
  );
}