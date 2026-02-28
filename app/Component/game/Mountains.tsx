"use client"
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface MountainProps {
  speed?: number;
}

export const Mountains = ({ speed = 0.8 }: MountainProps) => {
  const groupRef = useRef<THREE.Group>(null);

  // Initial generation of mountain data
  const mountainData = useMemo(() => {
    const data = [];
    for (let i = 0; i < 30; i++) { // Increased count for better horizon
      const side = Math.random() > 0.5 ? -1 : 1;
      const x = side * (40 + Math.random() * 60);
      const z = Math.random() * 400 - 100; // Spread them out further
      const h = 15 + Math.random() * 35;
      const w = 15 + Math.random() * 25;
      const shade = 20 + Math.random() * 20;
      
      data.push({
        id: i,
        pos: new THREE.Vector3(x, h / 2 - 2, z),
        scale: new THREE.Vector3(w, h, w),
        color: `hsl(210, 20%, ${shade}%)`,
        hasSnow: i % 3 === 0
      });
    }
    return data;
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Movement logic: Move each mountain backward
    groupRef.current.children.forEach((child, index) => {
      // We use delta to keep movement smooth regardless of frame rate
      // Multiplying speed by 60 to match your DRIVE_SPEED logic
      child.position.z -= speed * 60 * delta;

      // "Infinite Loop" logic: 
      // If a mountain goes too far behind the camera (-50), 
      // teleport it far ahead (350) to appear as a "new" mountain.
      if (child.position.z < -100) {
        child.position.z += 450;
        // Optional: Randomize X slightly when it resets so it looks like a different mountain
        child.position.x = (Math.random() > 0.5 ? -1 : 1) * (40 + Math.random() * 60);
      }
    });
  });

  return (
    <group ref={groupRef}>
      {mountainData.map((m) => (
        <group key={m.id} position={m.pos}>
          {/* Main Mountain Body */}
          <mesh castShadow receiveShadow scale={m.scale}>
            <coneGeometry args={[1, 1, 4]} />
            <meshStandardMaterial color={m.color} roughness={0.9} />
          </mesh>

          {/* Snow Cap */}
          {m.hasSnow && (
            <mesh 
              position={[0, m.scale.y * 0.35, 0]} 
              scale={[m.scale.x * 0.4, m.scale.y * 0.3, m.scale.z * 0.4]}
            >
              <coneGeometry args={[1, 1, 4]} />
              <meshStandardMaterial color="#ffffff" roughness={0.5} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};