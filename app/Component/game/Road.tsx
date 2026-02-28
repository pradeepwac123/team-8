import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const ROAD_WIDTH = 12;
const ROAD_LENGTH = 400;

export const Road = ({ speed }: { speed: number }) => {
  const linesRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!linesRef.current) return;
    linesRef.current.children.forEach((line) => {
      line.position.z -= speed;
      if (line.position.z < -20) line.position.z += ROAD_LENGTH / 2;
    });
  });

  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 100]} receiveShadow>
        <planeGeometry args={[200, ROAD_LENGTH]} />
        <meshStandardMaterial color="#2a4a2a" roughness={0.9} />
      </mesh>
      {/* Road surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 100]} receiveShadow>
        <planeGeometry args={[ROAD_WIDTH, ROAD_LENGTH]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Road edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-ROAD_WIDTH / 2, 0.01, 100]}>
        <planeGeometry args={[0.2, ROAD_LENGTH]} />
        <meshStandardMaterial color="#dddd44" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_WIDTH / 2, 0.01, 100]}>
        <planeGeometry args={[0.2, ROAD_LENGTH]} />
        <meshStandardMaterial color="#dddd44" />
      </mesh>
      {/* Lane lines */}
      <group ref={linesRef}>
        {Array.from({ length: 50 }).map((_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, i * 8]}>
            <planeGeometry args={[0.2, 3]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export { ROAD_WIDTH };
