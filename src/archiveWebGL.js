import * as THREE from 'three';
import { createPaperSimulation } from './archivePhysics';

const PAPER_COLORS = {
  sun: '#ffec99',
  blush: '#ffc6c0',
  sky: '#bce5fa',
  mint: '#c8ebcd',
  lilac: '#dbcafa',
};

function createPaperTexture(flight) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.max(512, Math.round(768 * flight.height / flight.width));
  const context = canvas.getContext('2d');
  context.fillStyle = PAPER_COLORS[flight.color] ?? PAPER_COLORS.sun;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const wash = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  wash.addColorStop(0, '#ffffff42');
  wash.addColorStop(0.48, '#ffffff00');
  wash.addColorStop(1, '#00000016');
  context.fillStyle = wash;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#24221d';
  context.font = '700 46px system-ui, sans-serif';
  context.fillText(flight.title.slice(0, 24), 48, 82, canvas.width - 96);
  context.globalAlpha = 0.72;
  context.font = '30px system-ui, sans-serif';
  const words = flight.excerpt.split(/\s+/);
  let line = '';
  let y = 142;
  for (const word of words) {
    const candidate = `${line}${word} `;
    if (context.measureText(candidate).width > canvas.width - 96) {
      context.fillText(line, 48, y);
      line = `${word} `;
      y += 46;
    } else {
      line = candidate;
    }
  }
  if (line) context.fillText(line, 48, y);
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function runArchiveWebGL({ canvas, flight, onPhase, onComplete, onFailure }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    onFailure(error);
    return () => {};
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 4000);
  const cameraDistance = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.position.set(0, 0, cameraDistance);

  const destination = {
    x: flight.binX - flight.sourceX,
    y: flight.sourceY - flight.binY,
  };
  const simulation = createPaperSimulation({
    width: flight.width,
    height: flight.height,
    seed: flight.seed,
    destination,
  });
  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(simulation.state.positions, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('uv', new THREE.BufferAttribute(simulation.state.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(simulation.state.indices, 1));
  geometry.computeVertexNormals();

  const texture = createPaperTexture(flight);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0,
    flatShading: true,
  });
  const paper = new THREE.Mesh(geometry, material);
  paper.position.set(
    flight.sourceX - width / 2,
    height / 2 - flight.sourceY,
    0,
  );
  scene.add(paper);

  const ambient = new THREE.HemisphereLight(0xffffff, 0x544b38, 2.05);
  const key = new THREE.DirectionalLight(0xffffff, 3.4);
  key.position.set(-350, 480, 650);
  const rim = new THREE.DirectionalLight(0x9bbcff, 1.2);
  rim.position.set(500, -300, 260);
  scene.add(ambient, key, rim);

  let cancelled = false;
  let frameId = 0;
  let accumulator = 0;
  let previousTime = performance.now();
  let phase = simulation.state.phase;

  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    window.cancelAnimationFrame(frameId);
    scene.remove(paper);
    geometry.dispose();
    material.dispose();
    texture.dispose();
    renderer.dispose();
    onComplete();
  };

  const render = (time) => {
    if (cancelled) return;
    if (document.hidden) {
      finish();
      return;
    }
    accumulator += Math.min(0.05, (time - previousTime) / 1000) * flight.speed;
    previousTime = time;
    let substeps = 0;
    while (accumulator >= simulation.fixedDt && substeps < 4) {
      simulation.step();
      accumulator -= simulation.fixedDt;
      substeps += 1;
    }
    if (simulation.state.phase !== phase) {
      phase = simulation.state.phase;
      onPhase(phase);
    }
    positionAttribute.needsUpdate = true;
    geometry.computeVertexNormals();
    paper.position.set(
      flight.sourceX - width / 2 + simulation.state.center.x,
      height / 2 - flight.sourceY + simulation.state.center.y,
      simulation.state.center.z,
    );
    paper.rotation.set(
      simulation.state.rotation.x,
      simulation.state.rotation.y,
      simulation.state.rotation.z,
    );
    if (simulation.state.phase === 'flight') {
      const progress = Math.min(1, simulation.state.step / 58);
      const arrivalScale = progress > 0.82 ? 1 - ((progress - 0.82) / 0.18) * 0.92 : 1;
      paper.scale.setScalar(Math.max(0.08, arrivalScale));
    }
    renderer.render(scene, camera);
    canvas.dataset.archivePhase = phase;
    canvas.dataset.archiveX = String(Math.round(paper.position.x + width / 2));
    canvas.dataset.archiveY = String(Math.round(height / 2 - paper.position.y));
    if (simulation.state.arrived) {
      finish();
      return;
    }
    frameId = window.requestAnimationFrame(render);
  };

  frameId = window.requestAnimationFrame(render);
  return () => {
    if (cancelled) return;
    cancelled = true;
    window.cancelAnimationFrame(frameId);
    scene.remove(paper);
    geometry.dispose();
    material.dispose();
    texture.dispose();
    renderer.dispose();
  };
}
