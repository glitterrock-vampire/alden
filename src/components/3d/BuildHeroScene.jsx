import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

function Crane() {
  const reduceMotion = useReducedMotion();
  const armRef = useRef();
  const hookRef = useRef();
  const blockRef = useRef();
  const hookLen = useRef(1.2);
  const hookDir = useRef(1);

  useFrame((state) => {
    if (reduceMotion) return;
    const t = state.clock.elapsedTime;
    if (armRef.current) {
      armRef.current.rotation.y = Math.sin(t * 0.4) * 0.35;
    }
    // Hook oscillates up/down
    hookLen.current += hookDir.current * 0.008;
    if (hookLen.current > 2.0) hookDir.current = -1;
    if (hookLen.current < 0.6) hookDir.current = 1;
    if (hookRef.current) {
      hookRef.current.position.y = -hookLen.current;
    }
    if (blockRef.current) {
      blockRef.current.position.y = -hookLen.current - 0.18;
    }
  });

  return (
    <group position={[0.8, 0, 0.3]}>
      {/* Mast */}
      <mesh castShadow position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 3.2, 6]} />
        <meshStandardMaterial color="#ccbb87" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Rotating arm */}
      <group ref={armRef} position={[0, 3.1, 0]}>
        {/* Main arm */}
        <mesh castShadow position={[0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 1.6, 6]} />
          <meshStandardMaterial color="#ccbb87" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Counter arm */}
        <mesh castShadow position={[-0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.8, 6]} />
          <meshStandardMaterial color="#9a8a67" roughness={0.5} metalness={0.5} />
        </mesh>
        {/* Counter weight */}
        <mesh castShadow position={[-0.72, -0.1, 0]}>
          <boxGeometry args={[0.22, 0.16, 0.16]} />
          <meshStandardMaterial color="#555" roughness={0.7} metalness={0.3} />
        </mesh>

        {/* Hook cable */}
        <group position={[1.1, 0, 0]}>
          <mesh ref={hookRef} position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 1.2, 4]} />
            <meshStandardMaterial color="#888" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Hook tip */}
          <mesh ref={blockRef} position={[0, -1.2, 0]}>
            <boxGeometry args={[0.22, 0.18, 0.18]} />
            <meshStandardMaterial color="#ccbb87" roughness={0.5} metalness={0.3} emissive="#ccbb87" emissiveIntensity={0.15} />
          </mesh>
        </group>

        {/* Accent light on arm tip */}
        <pointLight position={[1.2, 0, 0]} intensity={0.6} color="#f7d986" distance={3} />
      </group>
    </group>
  );
}

function BuildingWIP() {
  const reduceMotion = useReducedMotion();
  const buildingRef = useRef();

  useFrame((state) => {
    if (reduceMotion) return;
    if (buildingRef.current) {
      buildingRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.02;
    }
  });

  return (
    <group ref={buildingRef} position={[-0.6, 0, -0.2]}>
      {/* Foundation slab */}
      <mesh receiveShadow position={[0, 0.04, 0]}>
        <boxGeometry args={[2.1, 0.08, 1.4]} />
        <meshStandardMaterial color="#555" roughness={0.9} />
      </mesh>

      {/* Floor 1 walls */}
      <mesh castShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[1.9, 0.9, 1.2]} />
        <meshStandardMaterial color="#a8a49e" roughness={0.9} />
      </mesh>
      {/* Floor 1 windows */}
      {[-0.55, 0.55].map((x, i) => (
        <mesh key={i} castShadow position={[x, 0.6, 0.61]}>
          <boxGeometry args={[0.28, 0.32, 0.04]} />
          <meshStandardMaterial color="#a8d8ea" roughness={0.1} metalness={0.3} transparent opacity={0.7} emissive="#6aadcc" emissiveIntensity={0.4} />
        </mesh>
      ))}

      {/* Floor 2 — partial, under construction */}
      <mesh castShadow position={[0, 1.25, 0]}>
        <boxGeometry args={[1.9, 0.6, 1.2]} />
        <meshStandardMaterial color="#9a9690" roughness={0.9} />
      </mesh>

      {/* Scaffolding poles */}
      {[[-0.9, 0], [0.9, 0], [-0.9, -0.5], [0.9, -0.5]].map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.9, z]}>
          <cylinderGeometry args={[0.025, 0.025, 1.8, 4]} />
          <meshStandardMaterial color="#ccbb87" roughness={0.5} metalness={0.6} />
        </mesh>
      ))}

      {/* Scaffolding planks */}
      {[0.8, 1.4].map((y, i) => (
        <mesh key={i} castShadow position={[0, y, -0.25]}>
          <boxGeometry args={[2.0, 0.04, 0.16]} />
          <meshStandardMaterial color="#c9a96e" roughness={0.85} />
        </mesh>
      ))}

      {/* Scaffold accent lights */}
      <pointLight position={[0, 1.5, 0.5]} intensity={0.5} color="#f7d986" distance={2.5} />
    </group>
  );
}

// ─── Ground grid ─────────────────────────────────────────────────────────────

function ConstructionGround() {
  return (
    <>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[12, 8]} />
        <meshStandardMaterial color="#100d09" roughness={0.95} />
      </mesh>
      {/* Grid lines */}
      <gridHelper args={[12, 20, '#4a3a27', '#2a1e12']} position={[0, 0.002, 0]} />
    </>
  );
}

// ─── Floating material blocks ─────────────────────────────────────────────────

function FloatingMaterials() {
  const reduceMotion = useReducedMotion();
  const mats = [
    { pos: [-2.8, 0.5, 0.5], color: '#c9a96e', label: 'WOOD' },
    { pos: [-2.8, 0.5, -0.5], color: '#a8a49e', label: 'CONCRETE' },
    { pos: [2.6, 0.5, 0.4],  color: '#c1440e', label: 'BRICK' },
  ];
  return (
    <>
      {mats.map((m, i) => (
        <Float
          key={i}
          speed={reduceMotion ? 0 : 1.5 + i * 0.3}
          rotationIntensity={reduceMotion ? 0 : 0.4}
          floatIntensity={reduceMotion ? 0 : 0.5}
        >
          <mesh castShadow position={m.pos}>
            <boxGeometry args={[0.28, 0.28, 0.28]} />
            <meshStandardMaterial color={m.color} roughness={0.8} />
          </mesh>
        </Float>
      ))}
    </>
  );
}

// ─── Inner scene ─────────────────────────────────────────────────────────────

function HeroScene() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 10, 20]} />

      <ambientLight intensity={1.2} color="#fff4df" />
      <directionalLight position={[4, 8, 3]} intensity={2.0} color="#ffe2a8" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-3, 4, -1]} intensity={0.8} color="#ccbb87" />

      <Stars radius={16} depth={8} count={600} factor={2} fade />

      <ConstructionGround />

      <BuildingWIP />
      <Crane />

      <FloatingMaterials />

      <CameraRig reduceMotion={reduceMotion} />
    </>
  );
}

function CameraRig({ reduceMotion }) {
  useFrame((state) => {
    if (reduceMotion) return;
    const targetX = state.pointer.x * 0.35;
    const targetY = 4 + state.pointer.y * 0.16;
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      5 + targetX,
      0.035
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      targetY,
      0.035
    );
    state.camera.lookAt(0, 1.1, 0);
  });

  return null;
}

// ─── Export ───────────────────────────────────────────────────────────────────

export default function BuildHeroScene() {
  return (
    <div className="build-hero-3d-shell">
      <Canvas
        shadows
        camera={{ position: [5, 4, 6], fov: 52 }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <HeroScene />
      </Canvas>
    </div>
  );
}
