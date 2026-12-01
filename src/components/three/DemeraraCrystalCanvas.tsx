"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  ACESFilmicToneMapping,
  Color,
  DodecahedronGeometry,
  type InstancedMesh,
  MeshPhysicalMaterial,
  Object3D,
} from "three";

interface CrystalSeed {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  driftSpeed: number;
  rotSpeed: [number, number, number];
  phase: number;
  colorHex: string;
}

const CRYSTAL_COUNT = 26;

function createDeterministicSeeds(): CrystalSeed[] {
  const palette = ["#9A521E", "#B56A2B", "#D89555", "#6E3512", "#C48141"];
  const seeds: CrystalSeed[] = [];

  for (let i = 0; i < CRYSTAL_COUNT; i++) {
    const t = i / CRYSTAL_COUNT;
    const angle = i * 2.39996; // Golden angle spread for balanced organic distribution
    const radius = 0.7 + Math.sqrt(t) * 2.4;

    const x = Math.cos(angle) * radius * 0.92;
    const y = (t - 0.5) * 4.2 + Math.sin(i * 1.7) * 0.35;
    const z = -1.6 + Math.sin(angle * 1.3) * 1.25;

    const baseScale = 0.16 + ((i * 7) % 11) * 0.032;
    seeds.push({
      position: [x, y, z],
      rotation: [(i * 0.43) % Math.PI, (i * 0.71) % Math.PI, (i * 0.29) % Math.PI],
      scale: [baseScale * 1.15, baseScale * 0.88, baseScale * 1.04],
      driftSpeed: 0.08 + (i % 5) * 0.015,
      rotSpeed: [0.035 + (i % 3) * 0.01, 0.05 + (i % 4) * 0.008, 0.025],
      phase: i * 0.65,
      colorHex: palette[i % palette.length] ?? "#9A521E",
    });
  }

  return seeds;
}

function DemeraraCrystals() {
  const meshRef = useRef<InstancedMesh>(null);
  const seeds = useMemo(() => createDeterministicSeeds(), []);
  const dummy = useMemo(() => new Object3D(), []);

  // Faceted raw cane crystal geometry (non-uniform beveled octahedron feel, very low poly)
  const geometry = useMemo(() => {
    const geo = new DodecahedronGeometry(1, 0);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const material = useMemo(() => {
    return new MeshPhysicalMaterial({
      color: "#c27834",
      roughness: 0.24,
      metalness: 0.06,
      transmission: 0.32,
      thickness: 1.1,
      ior: 1.54, // Refractive index of sucrose crystal (~1.54)
      reflectivity: 0.65,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
      flatShading: true,
    });
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const color = new Color();
    seeds.forEach((seed, index) => {
      color.set(seed.colorHex);
      mesh.setColorAt(index, color);
    });
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }

    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material, seeds]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const elapsed = state.clock.getElapsedTime();

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      if (!seed) continue;

      const yDrift = Math.sin(elapsed * seed.driftSpeed + seed.phase) * 0.14;
      const xDrift = Math.cos(elapsed * seed.driftSpeed * 0.7 + seed.phase) * 0.06;

      dummy.position.set(seed.position[0] + xDrift, seed.position[1] + yDrift, seed.position[2]);
      dummy.rotation.set(
        seed.rotation[0] + elapsed * seed.rotSpeed[0],
        seed.rotation[1] + elapsed * seed.rotSpeed[1],
        seed.rotation[2] + elapsed * seed.rotSpeed[2],
      );
      dummy.scale.set(seed.scale[0], seed.scale[1], seed.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geometry, material, CRYSTAL_COUNT]} frustumCulled={false} />
  );
}

export interface DemeraraCrystalCanvasProps {
  isInView: boolean;
}

export default function DemeraraCrystalCanvas({ isInView }: DemeraraCrystalCanvasProps) {
  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 1.5]}
      frameloop={isInView ? "always" : "never"}
      camera={{ position: [0, 0, 5.2], fov: 36, near: 0.1, far: 30 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      aria-hidden="true"
    >
      {/* Warm morning sunlight & molasses shadow fill */}
      <ambientLight intensity={0.42} color="#f5e3cc" />
      <directionalLight position={[4.5, 5.5, 4.0]} intensity={2.2} color="#ffe0b5" />
      <directionalLight position={[-4.0, -2.5, 2.0]} intensity={0.85} color="#9a521e" />
      <pointLight position={[0.5, 1.5, 2.5]} intensity={1.1} distance={10} color="#d89555" />
      <DemeraraCrystals />
    </Canvas>
  );
}
