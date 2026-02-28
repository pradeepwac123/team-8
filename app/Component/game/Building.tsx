"use client"
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Image } from '@react-three/drei';
import * as THREE from 'three';

export const Buildings = ({ speed = 0.8 }: { speed?: number }) => {
  const groupRef = useRef<THREE.Group>(null);
  const time = useRef(0);

  // 1. Define your list of images here
  const imageGallery = [
    "/glb/image1.jpeg",
    "/glb/image2.jpeg", // Add your other images to the public/glb folder
    "/glb/image3.jpeg",
    "/glb/image4.jpeg"
  ];

  const buildingData = useMemo(() => {
    const data = [];
    for (let i = 0; i < 40; i++) {
      const side = Math.random() > 0.5 ? -1 : 1;
      const x = side * (30 + Math.random() * 50); 
      const z = Math.random() * 450 - 100;
      
      const h = 15 + Math.random() * 60;
      const w = 6 + Math.random() * 10;
      const d = 6 + Math.random() * 10;
      
      // 2. Pick a random image from the gallery for this specific building
      const randomImage = imageGallery[Math.floor(Math.random() * imageGallery.length)];

      data.push({
        id: i,
        pos: new THREE.Vector3(x, h / 2, z),
        scale: [w, h, d] as [number, number, number],
        hasImage: h > 20 && Math.random() > 0.4,
        imageUrl: randomImage // Store the specific image URL
      });
    }
    return data;
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    time.current += delta;
    groupRef.current.children.forEach((child) => {
      child.position.z -= speed * 60 * delta;
      if (child.position.z < -100) child.position.z += 450;
    });
  });

  return (
    <group ref={groupRef}>
      {buildingData.map((b) => (
        <group key={b.id} position={b.pos}>
          {/* Main Building Structure */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.scale} />
            <meshStandardMaterial color="#000000" roughness={1} />
          </mesh>

          {/* DYNAMIC BUILDING IMAGE */}
          {b.hasImage && (
            <group 
              position={[
                b.pos.x > 0 ? -b.scale[0] / 2 - 0.05 : b.scale[0] / 2 + 0.05, 
                0, 
                0
              ]}
              rotation={[0, b.pos.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
            >
              <Image 
                url={b.imageUrl} // Use the unique image assigned to this building
                transparent 
                scale={[b.scale[2], b.scale[1]]} 
              />
            </group>
          )}

          {/* WAC Sign */}
          <group position={[0, b.scale[1] / 2 + 4, 0]}>
            <Text
              fontSize={4}
              color="white"
              rotation={[0, b.pos.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
            >
              WAC
              <meshBasicMaterial color="white" />
            </Text>
          </group>
        </group>
      ))}
    </group>
  );
};