

"use client"
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Clone, Text, Billboard, Image } from '@react-three/drei';

interface BikeProps {
  position: [number, number, number];
  color?: string;
  isPlayer?: boolean;
  tilt?: number;
}

export const Bike = ({ position, isPlayer = false, tilt = 0 }: BikeProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const iconRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/glb/bike.glb');

  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const name = mesh.name.toLowerCase();

        if (name.includes('body') || name.includes('paint') || name.includes('fairing')) {
          mat.color.set("#ffffff");
          mat.roughness = 0.1;
          mat.metalness = 0.5;
        }

        if (name.includes('trim') || name.includes('stripe') || name.includes('seat') || name.includes('accent')) {
          mat.color.set("#ff0000");
        }

        if (name.includes('light') || name.includes('lens')) {
          mat.emissive = new THREE.Color("#ffffcc");
          mat.emissiveIntensity = isPlayer ? 2 : 0.5;
        }

        if (name.includes('engine') || name.includes('metal')) {
          mat.color.set("#444444");
          mat.metalness = 1;
        }
      }
    });
    return clone;
  }, [scene, isPlayer]);

  useFrame((state) => {
    if (groupRef.current) {
      const targetRotation = isPlayer ? tilt : 0;
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRotation, 0.1);

      if (isPlayer) {
        groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 25) * 0.004;
      }
    }

    // Make the floating icon bob up and down
    if (iconRef.current) {
      iconRef.current.position.y = 2.5 + Math.sin(state.clock.elapsedTime * 3) * 0.2;
    }
  });

  return (
    <group position={position}>
      <group ref={groupRef}>
        <Clone object={clonedScene} scale={0.1} rotation={[0, Math.PI, 0]} castShadow />
        <pointLight position={[0, 0.85, 0.4]} intensity={isPlayer ? 0.8 : 0.2} distance={1} color="#ffffcc" />
      </group>

      {/* --- FLOATING EMOJI OR IMAGE --- */}
      <Billboard ref={iconRef} position={[0, 2.5, 0]}>
        {/* OPTION A: EMOJI (Using Text component) */}
        {isPlayer ? (
          // Custom Player Image (e.g., a glowing arrow or user avatar)
          <Image
            url="/glb/player1.png"
            transparent
            scale={[1.2, 1.2]}
          />
        ) : (
          // Custom Opponent Image (e.g., an alien skull or warning sign)
          <Image
            url="/glb/player2.jpg"
            transparent
            scale={[0.8, 0.8]}
          />
        )}

      </Billboard>

      {/* Ground Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[0.5, 1.2]} />
        <meshBasicMaterial color="black" transparent opacity={0.4} />
      </mesh>
    </group>
  );
};

useGLTF.preload('/glb/bike.glb');