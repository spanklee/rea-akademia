"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Mesh } from "three";

// Лек интерактивен 3D обект: вписани многостени в цветовете на „Рея“.
// Зарежда се само на десктоп, без prefers-reduced-motion (виж Hero.tsx).

function Solids() {
  const group = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const inner = useRef<Mesh>(null);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const { x, y } = state.pointer;
    g.rotation.y += dt * 0.18;
    g.rotation.x += (y * 0.35 - g.rotation.x) * 0.05;
    g.rotation.z += (-x * 0.25 - g.rotation.z) * 0.05;
    if (ring.current) ring.current.rotation.x += dt * 0.35;
    if (inner.current) inner.current.rotation.y -= dt * 0.5;
  });

  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.55, 0]} />
        <meshBasicMaterial color="#5354a3" wireframe transparent opacity={0.85} />
      </mesh>
      <mesh ref={inner}>
        <dodecahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial color="#c3bff2" emissive="#8f8ae0" emissiveIntensity={0.35} roughness={0.45} metalness={0} flatShading />
      </mesh>
      <mesh ref={ring} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[2.05, 0.035, 12, 120]} />
        <meshStandardMaterial color="#b9d660" roughness={0.4} />
      </mesh>
      <mesh position={[1.7, 1.05, 0.4]}>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial color="#cbefd3" roughness={0.3} />
      </mesh>
    </group>
  );
}

export default function HeroScene({ onContextLost }: { onContextLost?: () => void }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5.4], fov: 45 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden
      onCreated={({ gl }) => {
        // Загубен WebGL контекст (напр. изчерпана видеопамет) → връщаме статичната илюстрация.
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost?.();
        });
      }}
    >
      <ambientLight intensity={1.3} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <directionalLight position={[-4, -2, -3]} intensity={0.5} color="#cbefd3" />
      <Solids />
    </Canvas>
  );
}
