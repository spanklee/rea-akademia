"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Color, InstancedMesh, Object3D, PCFShadowMap, type Group, type Mesh, type WebGLRenderer } from "three";
import type { SceneMode } from "./sceneModes";

// Интерактивна 3D сцена с три режима: геометрия, вълна и симетрия.
// Осветление: мек key light със сенки, rim light отзад, hemisphere fill и contact shadow под обектите.
// Материали: матов/сатенен PBR (висока грапавост, без метал, лек sheen) — без „пластмасов“ блясък.
// Зарежда се само на десктоп без prefers-reduced-motion; при грешка/слаб хардуер Hero показва SVG композиция.

const C = {
  violet: "#5354a3",
  lavender: "#c3bff2",
  lime: "#b9d660",
  mint: "#cbefd3",
  paper: "#f4f3fb",
};

/** Общ сатенен материал — висока грапавост, без метал, лек sheen по ръбовете. */
function Satin({ color, sheen = 0.35 }: { color: string; sheen?: number }) {
  return <meshPhysicalMaterial color={color} roughness={0.62} metalness={0} sheen={sheen} sheenRoughness={0.8} sheenColor="#ffffff" />;
}

/** Плавно „изплуване“ при смяна на режима. */
function useEnter(ref: RefObject<Group | null>) {
  useLayoutEffect(() => {
    ref.current?.scale.setScalar(0.6);
  }, [ref]);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g || g.scale.x > 0.999) return;
    g.scale.setScalar(g.scale.x + (1 - g.scale.x) * Math.min(1, dt * 6));
  });
}

function Geometry() {
  const g = useRef<Group>(null);
  const inner = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  useEnter(g);
  useFrame((_, dt) => {
    if (inner.current) inner.current.rotation.y -= dt * 0.45;
    if (ring.current) ring.current.rotation.x += dt * 0.3;
  });
  return (
    <group ref={g}>
      <mesh>
        <icosahedronGeometry args={[1.55, 0]} />
        <meshBasicMaterial color={C.violet} wireframe transparent opacity={0.8} />
      </mesh>
      <mesh ref={inner} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.95, 0]} />
        <Satin color={C.lavender} />
      </mesh>
      <mesh ref={ring} rotation={[Math.PI / 2.4, 0, 0]} castShadow>
        <torusGeometry args={[2.05, 0.045, 16, 160]} />
        <Satin color={C.lime} sheen={0.2} />
      </mesh>
      <mesh position={[1.7, 1.05, 0.4]} castShadow>
        <sphereGeometry args={[0.2, 48, 48]} />
        <Satin color={C.mint} />
      </mesh>
    </group>
  );
}

const WAVE_N = 15;
function Wave() {
  const g = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useEnter(g);

  // Цветове по разстояние от центъра: лавандула → лайм.
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const a = new Color(C.lavender);
    const b = new Color(C.lime);
    const tmp = new Color();
    let i = 0;
    for (let x = 0; x < WAVE_N; x++)
      for (let z = 0; z < WAVE_N; z++) {
        const d = Math.hypot(x - (WAVE_N - 1) / 2, z - (WAVE_N - 1) / 2) / ((WAVE_N - 1) * 0.72);
        m.setColorAt(i++, tmp.copy(a).lerp(b, Math.min(1, d)));
      }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    let i = 0;
    for (let x = 0; x < WAVE_N; x++)
      for (let z = 0; z < WAVE_N; z++) {
        const px = (x - (WAVE_N - 1) / 2) * 0.23;
        const pz = (z - (WAVE_N - 1) / 2) * 0.23;
        const d = Math.hypot(px, pz);
        const y = Math.sin(d * 2.6 - t * 1.6) * 0.32 * Math.exp(-d * 0.25);
        dummy.position.set(px, y, pz);
        dummy.scale.setScalar(0.85 + (y + 0.32) * 0.35);
        dummy.updateMatrix();
        m.setMatrixAt(i++, dummy.matrix);
      }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={g} rotation={[0.42, 0.6, 0]} position={[0, 0.15, 0]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, WAVE_N * WAVE_N]} castShadow receiveShadow>
        <sphereGeometry args={[0.095, 20, 20]} />
        <meshPhysicalMaterial roughness={0.58} metalness={0} sheen={0.3} sheenRoughness={0.8} sheenColor="#ffffff" />
      </instancedMesh>
    </group>
  );
}

function Symmetry() {
  const g = useRef<Group>(null);
  const petals = useRef<Group>(null);
  useEnter(g);
  useFrame((_, dt) => {
    if (petals.current) petals.current.rotation.z += dt * 0.25;
  });
  const n = 6;
  return (
    <group ref={g} rotation={[-0.35, 0, 0]}>
      <group ref={petals}>
        {Array.from({ length: n }, (_, i) => (
          <group key={i} rotation={[0, 0, (i / n) * Math.PI * 2]}>
            <mesh position={[1.15, 0, 0]} rotation={[0, 0, Math.PI / 4]} castShadow receiveShadow>
              <octahedronGeometry args={[0.42, 0]} />
              <Satin color={i % 2 ? C.lavender : C.mint} />
            </mesh>
            <mesh position={[1.95, 0, 0]} castShadow>
              <sphereGeometry args={[0.12, 32, 32]} />
              <Satin color={C.lime} sheen={0.2} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.18, 6]} />
        <Satin color={C.violet} sheen={0.15} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.6, 0.012, 8, 120]} />
        <meshBasicMaterial color={C.violet} transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

/** Бавно въртене + плъзгане + лек паралакс от курсора; следи и производителността. */
function Rig({ mode, drag, onLowPerf }: { mode: SceneMode; drag: RefObject<{ x: number; y: number }>; onLowPerf?: () => void }) {
  const g = useRef<Group>(null);
  const auto = useRef(0);
  const perf = useRef({ t: 0, frames: 0, sum: 0, reported: false });

  useFrame((state, dt) => {
    const grp = g.current;
    if (!grp) return;
    auto.current += dt * 0.15;
    const d = drag.current;
    const targetY = auto.current + d.x + state.pointer.x * 0.2;
    const targetX = d.y + state.pointer.y * 0.2;
    grp.rotation.y += (targetY - grp.rotation.y) * Math.min(1, dt * 5);
    grp.rotation.x += (targetX - grp.rotation.x) * Math.min(1, dt * 5);

    // Ако ~90 кадъра след загряване са средно над 45 ms → слаб хардуер → статична композиция.
    const p = perf.current;
    p.t += dt;
    if (!p.reported && p.t > 1.2) {
      p.frames++;
      p.sum += dt;
      if (p.frames >= 90) {
        p.reported = true;
        if (p.sum / p.frames > 0.045) onLowPerf?.();
      }
    }
  });

  return (
    <group ref={g}>
      {mode === "geometry" && <Geometry />}
      {mode === "wave" && <Wave />}
      {mode === "symmetry" && <Symmetry />}
    </group>
  );
}

/** Предава рендерера навън, за да бъде освободен при демонтиране. */
function RendererRef({ target }: { target: RefObject<WebGLRenderer | null> }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    target.current = gl;
  }, [gl, target]);
  return null;
}

export default function HeroScene({
  mode,
  onCycle,
  onContextLost,
  onLowPerf,
}: {
  mode: SceneMode;
  onCycle: () => void;
  onContextLost?: () => void;
  onLowPerf?: () => void;
}) {
  const drag = useRef({ x: 0, y: 0 });
  const pointer = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null);
  const renderer = useRef<WebGLRenderer | null>(null);
  const disposed = useRef(false);

  // dispose при unmount: освобождава буфери, текстури и WebGL контекста.
  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      const gl = renderer.current;
      if (gl) {
        gl.renderLists.dispose();
        gl.dispose();
        gl.forceContextLoss();
      }
    };
  }, []);

  return (
    <div
      className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={(e) => {
        pointer.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const p = pointer.current;
        if (!p) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (!p.moved && Math.hypot(dx, dy) > 6) p.moved = true;
        if (p.moved) {
          drag.current = { x: drag.current.x + dx * 0.008, y: Math.max(-0.7, Math.min(0.7, drag.current.y + dy * 0.005)) };
          p.x = e.clientX;
          p.y = e.clientY;
        }
      }}
      onPointerUp={() => {
        const p = pointer.current;
        pointer.current = null;
        // Кратък клик без плъзгане → следващ режим.
        if (p && !p.moved && performance.now() - p.t < 400) onCycle();
      }}
      onPointerCancel={() => {
        pointer.current = null;
      }}
    >
      <Canvas
        // three ≥ 0.18x премахна PCFSoftShadowMap; PCFShadowMap + shadow-radius дава мек ръб.
        shadows={{ type: PCFShadowMap }}
        camera={{ position: [0, 0.4, 5.6], fov: 45 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        aria-hidden
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            if (!disposed.current) onContextLost?.();
          });
        }}
      >
        <RendererRef target={renderer} />
        {/* Fill: мек небесен/земен ambient */}
        <hemisphereLight args={[C.paper, C.mint, 0.75]} />
        {/* Key: топъл, мек, хвърля сенки */}
        <directionalLight
          position={[3.2, 5, 4]}
          intensity={2.1}
          color="#fff8ee"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={5}
          shadow-blurSamples={12}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-camera-near={0.5}
          shadow-camera-far={16}
        />
        {/* Rim: студена контурна светлина отзад */}
        <directionalLight position={[-3.5, 2.5, -4.5]} intensity={1.4} color={C.lavender} />
        <directionalLight position={[0, -3, 2]} intensity={0.25} color={C.mint} />

        <Rig mode={mode} drag={drag} onLowPerf={onLowPerf} />

        {/* Contact shadow: невидим под, който приема само сянката */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.05, 0]} receiveShadow>
          <planeGeometry args={[14, 14]} />
          <shadowMaterial transparent opacity={0.16} />
        </mesh>
      </Canvas>
    </div>
  );
}
