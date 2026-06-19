import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Stars } from '@react-three/drei';
import * as THREE from 'three';

export default function HeroGlobe() {
  const sphereRef = useRef();

  useFrame(({ clock, pointer }) => {
    if (sphereRef.current) {
      sphereRef.current.rotation.y = clock.getElapsedTime() * 0.15;
      sphereRef.current.rotation.x = clock.getElapsedTime() * 0.1;
      
      // Gentle cursor interaction
      const targetX = pointer.x * 0.2;
      const targetY = pointer.y * 0.2;
      sphereRef.current.rotation.y += (targetX - sphereRef.current.rotation.y) * 0.05;
      sphereRef.current.rotation.x += (-targetY - sphereRef.current.rotation.x) * 0.05;
    }
  });

  return (
    <group>
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 3, 5]} intensity={1.5} color="#10b981" />
      <directionalLight position={[-5, -3, -5]} intensity={0.5} color="#0f766e" />
      
      {/* Background Stars */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      {/* Main distorted glowing sphere */}
      <Sphere ref={sphereRef} args={[1.5, 64, 64]} scale={1.2}>
        <MeshDistortMaterial
          color="#064e3b" /* Dark emerald */
          emissive="#047857"
          emissiveIntensity={0.6}
          roughness={0.2}
          metalness={0.8}
          distort={0.4}
          speed={2}
          wireframe={true}
        />
      </Sphere>

      {/* Inner solid sphere for core */}
      <Sphere args={[1.4, 32, 32]} scale={1.2}>
        <meshStandardMaterial
          color="#022c22"
          emissive="#065f46"
          emissiveIntensity={0.2}
          roughness={0.8}
        />
      </Sphere>
      
      {/* Glow effect layer */}
      <Sphere args={[1.8, 32, 32]} scale={1.2}>
        <meshBasicMaterial
          color="#10b981"
          transparent={true}
          opacity={0.05}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </Sphere>
    </group>
  );
}
