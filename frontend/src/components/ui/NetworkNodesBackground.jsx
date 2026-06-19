import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const NetworkNodesBackground = ({ count = 80 }) => {
  const pointsRef = useRef();
  const linesRef = useRef();

  // Generate random positions for nodes
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20; // x
      pos[i * 3 + 1] = (Math.random() - 0.5) * 20; // y
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 5; // z
    }
    return pos;
  }, [count]);

  const initialPositions = useMemo(() => new Float32Array(positions), [positions]);

  // Compute connections (lines) between close nodes
  const { linePositions, lineOpacities } = useMemo(() => {
    const maxConnectionDistance = 3.5;
    const lps = [];
    const ops = [];
    
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < maxConnectionDistance * maxConnectionDistance) {
          lps.push(
            positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
            positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]
          );
          ops.push(1 - Math.sqrt(distSq) / maxConnectionDistance);
          ops.push(1 - Math.sqrt(distSq) / maxConnectionDistance);
        }
      }
    }
    return {
      linePositions: new Float32Array(lps),
      lineOpacities: new Float32Array(ops)
    };
  }, [positions, count]);

  // Animation loop
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const positionsAttr = pointsRef.current.geometry.attributes.position;
    
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      // Gentle floating animation based on initial positions
      positionsAttr.array[ix] = initialPositions[ix] + Math.sin(time * 0.5 + i) * 0.5;
      positionsAttr.array[ix + 1] = initialPositions[ix + 1] + Math.cos(time * 0.4 + i) * 0.5;
      // positionsAttr.array[ix + 2] = initialPositions[ix + 2] + Math.sin(time * 0.3 + i) * 0.5;
    }
    positionsAttr.needsUpdate = true;

    // We can also rotate the whole system slightly
    pointsRef.current.rotation.y = time * 0.05;
    pointsRef.current.rotation.x = time * 0.02;

    if (linesRef.current) {
        // Recompute line positions based on new point positions for dynamic connections
        // For performance, we'll just rotate the line system to match the points
        linesRef.current.rotation.y = time * 0.05;
        linesRef.current.rotation.x = time * 0.02;
    }
  });

  return (
    <group>
      {/* Nodes */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.08}
          color="#34d399" // emerald-400
          transparent
          opacity={0.5}
          sizeAttenuation
          blending={THREE.NormalBlending}
        />
      </points>

      {/* Connections */}
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={linePositions.length / 3}
            array={linePositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-opacity"
            count={lineOpacities.length}
            array={lineOpacities}
            itemSize={1}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color="#6ee7b7" // emerald-300
          transparent
          opacity={0.06}
          blending={THREE.NormalBlending}
          depthWrite={false}
          vertexColors={false}
        />
      </lineSegments>
    </group>
  );
};

export default NetworkNodesBackground;
