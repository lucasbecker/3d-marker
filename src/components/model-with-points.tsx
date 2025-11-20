import {
  useEffect,
  useMemo,
  useRef,
  type Dispatch,
  type SetStateAction,
} from 'react';

import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useLoader, useThree } from '@react-three/fiber';

import type { Point3D } from '../type';

type ModelWithPointsProps = {
  url: string;
  points: Array<Point3D>;
  onAddPoint: (p: Point3D) => void;
  onRemovePoint: (id: string) => void;
  setPoints: Dispatch<SetStateAction<Array<Point3D>>>;
};

export function ModelWithPoints({
  url,
  points,
  onAddPoint,
  onRemovePoint,
}: ModelWithPointsProps) {
  const { camera } = useThree();
  const gltf = useLoader(GLTFLoader, url);
  const groupRef = useRef<THREE.Group>(null!);

  // Compute bounds to frame the model nicely
  useEffect(() => {
    if (!groupRef.current) return;
    // Encaixa o gltf.scene dentro do group para poder converter coords world<->local
    groupRef.current.clear();
    const root = gltf.scene.clone(true);
    groupRef.current.add(root);

    // Centraliza e ajusta a câmera
    const box = new THREE.Box3().setFromObject(groupRef.current);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    if (!sphere.center || !isFinite(sphere.radius)) return;

    // Posiciona a câmera de forma a ver o modelo inteiro
    const r = sphere.radius;
    const fov = (camera as THREE.PerspectiveCamera).fov * (Math.PI / 180);
    const dist = r / Math.sin(fov / 2);
    const dir = new THREE.Vector3(1, 1, 1).normalize();
    camera.position.copy(
      sphere.center.clone().add(dir.multiplyScalar(dist * 1.2))
    );
    camera.near = Math.max(0.01, dist / 100);
    camera.far = dist * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(sphere.center);
  }, [gltf, camera]);

  // Raycast manual no clique para capturar o ponto em cima do modelo
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointerNdc = useMemo(() => new THREE.Vector2(), []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    console.log(e);
    // console.log('groupRef pass');
    if (!groupRef.current) return;

    // const rect = (e.target as HTMLElement)
    //   .closest('canvas')
    //   ?.getBoundingClientRect();

    // if (!rect) return;

    // const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    // const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // pointerNdc.set(x, y);
    raycaster.setFromCamera(pointerNdc, camera);

    const intersects = raycaster.intersectObject(groupRef.current, true);
    if (intersects.length > 0) {
      const hit = intersects[0];

      // Converte o ponto de interseção para o espaço LOCAL do groupRef (modelo)
      const localPoint = hit.point.clone();
      groupRef.current.worldToLocal(localPoint);

      const newPoint: Point3D = {
        id: crypto.randomUUID(),
        label: `Ponto ${points.length + 1}`,
        position: [localPoint.x, localPoint.y, localPoint.z],
      };
      // console.log({ newPoint });
      onAddPoint(newPoint);
    }
  };

  // Garante que os marcadores estejam como filhos do modelo (coordenadas locais)
  return (
    <group ref={groupRef} onClick={handleCanvasClick}>
      {/* Wrapper invisível para capturar clique no canvas (via Html overlay) */}

      {/* Nós do GLTF */}
      <primitive object={gltf.scene} />

      {/* Marcadores */}
      {points.map((p) => (
        <mesh
          key={p.id}
          position={p.position}
          onDoubleClick={() => onRemovePoint(p.id)}
        >
          <sphereGeometry args={[0.01, 16, 16]} />
          <meshStandardMaterial emissive={new THREE.Color('#ff006a')} />
          <Html center style={{}}>
            <div className="text-xs px-1 py-0.5 rounded bg-white/80 shadow">
              {p.label}
            </div>
          </Html>
        </mesh>
      ))}
    </group>
  );
}

// export function ModelWithPoints({
//   url,
//   points,
//   setPoints,
// }: ModelWithPointsProps) {
//   const gltf = useLoader(GLTFLoader, url);
//   const groupRef = useRef<THREE.Group>(null);

//   useEffect(() => {
//     gltf.scene.traverse((child) => {
//       if (child instanceof THREE.Mesh) {
//         child.userData.clickable = true;
//         child.onClick = (e) => {
//           e.stopPropagation();
//           const localPos = child.worldToLocal(e.point.clone());
//           setPoints((prev) => [
//             ...prev,
//             {
//               id: Date.now(),
//               label: `Ponto ${prev.length + 1}`,
//               position: localPos.toArray() as [number, number, number],
//             } as unknown as Point3D,
//           ]);
//         };
//       }
//     });
//   }, [gltf, setPoints]);

//   return <primitive object={gltf.scene} ref={groupRef} />;
// }
