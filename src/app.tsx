import { useState, type ChangeEvent } from 'react';
import type { Point3D } from './type';
import { downloadJson, fileToObjectURL } from './util';
import { Canvas } from '@react-three/fiber';
import { Lights } from './components/lights';
import {
  GizmoHelper,
  GizmoViewport,
  Html,
  OrbitControls,
} from '@react-three/drei';
import { ModelWithPoints } from './components/model-with-points';
import { Footer } from './components/footer';

export function App() {
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [points, setPoints] = useState<Array<Point3D>>([]);
  const [showHelpers, setShowHelpers] = useState(true);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = fileToObjectURL(file);
    setModelUrl(url);
    setPoints([]); // limpa pontos ao trocar de modelo
  }

  function addPoint(p: Point3D) {
    setPoints((prev) => [...prev, p]);
  }

  function removePoint(id: string) {
    setPoints((prev) => prev.filter((x) => x.id !== id));
  }

  function exportPoints() {
    downloadJson('points.json', { points });
  }

  function importPoints(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (Array.isArray(data.points)) {
          // Validação simples
          const parsed: Array<Point3D> = data.points
            .filter(
              (p: any) => Array.isArray(p.position) && p.position.length === 3
            )
            .map((p: any) => ({
              id: p.id ?? crypto.randomUUID(),
              label: p.label ?? 'Ponto',
              position: p.position as [number, number, number],
            }));
          setPoints(parsed);
        } else {
          alert("JSON inválido: faltou o array 'points'.");
        }
      } catch (err) {
        alert('Falha ao ler JSON de pontos.');
      }
    };
    reader.readAsText(file);
  }
  return (
    <div className="app-container">
      <header className="header">
        <div className="header-title">3D Marker • React + R3F</div>
        <label className="file-label">
          <span>Carregar modelo (.glb/.gltf):</span>
          <input
            type="file"
            accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
            onChange={handleFileChange}
          />
        </label>
        <div className="controls">
          <button
            className="button-primary"
            onClick={exportPoints}
            disabled={!points.length}
          >
            Exportar pontos
          </button>
          <label className="button-secondary">
            Importar pontos
            <input
              type="file"
              accept="application/json"
              onChange={importPoints}
            />
          </label>

          <label>
            <input
              type="checkbox"
              checked={showHelpers}
              onChange={(e) => setShowHelpers(e.target.checked)}
            />
            Mostrar eixos/grid
          </label>
        </div>
      </header>
      <main className="main-layout">
        <div className="canvas-wrapper">
          <Canvas
            camera={{ fov: 45, near: 0.01, far: 1000 }}
            dpr={[1, 2]}
            style={{ width: '500px', height: '500px' }}
          >
            <Lights />
            <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
            {showHelpers && (
              <>
                <gridHelper args={[10, 10]} />
                <axesHelper args={[1]} />
                <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
                  <GizmoViewport />
                </GizmoHelper>
              </>
            )}
            {modelUrl ? (
              <ModelWithPoints
                url={modelUrl}
                points={points}
                onAddPoint={addPoint}
                onRemovePoint={removePoint}
                setPoints={setPoints}
              />
            ) : (
              <Html center>
                <div className="placeholder">
                  <div className="placeholder-title">
                    Carregue um arquivo .glb/.gltf
                  </div>
                  <div>
                    Clique no modelo para marcar pontos. Dê <b>duplo clique</b>{' '}
                    no marcador para remover.
                  </div>
                </div>
              </Html>
            )}
          </Canvas>
        </div>
        <aside className="sidebar">
          <h2 className="sidebar-title">Pontos ({points.length})</h2>
          {points.length === 0 ? (
            <div className="sidebar-empty">Nenhum ponto marcado ainda.</div>
          ) : (
            <ul className="points-list">
              {points.map((p, idx) => (
                <li key={p.id} className="point-item">
                  <div className="point-header">
                    <span className="point-index">#{idx + 1}</span>
                    <input
                      className="point-input"
                      value={p.label}
                      onChange={(e) =>
                        setPoints((prev) =>
                          prev.map((x) =>
                            x.id === p.id ? { ...x, label: e.target.value } : x
                          )
                        )
                      }
                    />
                    <button
                      className="button-danger"
                      onClick={() => removePoint(p.id)}
                    >
                      Remover
                    </button>
                  </div>
                  <div className="point-coords">
                    x: {p.position[0].toFixed(4)} | y:{' '}
                    {p.position[1].toFixed(4)} | z: {p.position[2].toFixed(4)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      <Footer />
    </div>
  );
}
