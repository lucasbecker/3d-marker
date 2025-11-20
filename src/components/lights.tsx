import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

import * as THREE from 'three';

export function Lights() {
  const dir = useRef<THREE.DirectionalLight>(null);

  useFrame(({ camera }) => {
    if (dir.current)
      dir.current.position.copy(
        camera.position.clone().add(new THREE.Vector3(2, 2, 2))
      );
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight ref={dir} intensity={0.6} />
    </>
  );
}
