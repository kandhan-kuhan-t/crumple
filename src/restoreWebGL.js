import * as THREE from 'three';
import { createRestoreSimulation } from './restorePhysics';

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
  context.strokeStyle = '#6b625032';
  context.lineWidth = 3;
  context.setLineDash([12, 10]);
  context.beginPath();
  context.moveTo(canvas.width / 2, 0);
  context.lineTo(canvas.width / 2, canvas.height);
  context.moveTo(0, 0);
  context.lineTo(canvas.width / 2, canvas.height * 0.5);
  context.lineTo(canvas.width, 0);
  context.moveTo(0, 0);
  context.lineTo(canvas.width / 2, canvas.height * 0.72);
  context.lineTo(canvas.width, 0);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = '#24221d';
  context.font = '700 46px system-ui, sans-serif';
  context.fillText(flight.title.slice(0, 24), 48, 82, canvas.width - 96);
  context.globalAlpha = 0.72;
  context.font = '30px system-ui, sans-serif';
  context.fillText(flight.excerpt.slice(0, 80), 48, 142, canvas.width - 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createDartObject(width, height, material) {
  const positions = [];
  const uvs = [];
  const triangle = (a, b, c, uvA, uvB, uvC) => {
    positions.push(...a, ...b, ...c);
    uvs.push(...uvA, ...uvB, ...uvC);
  };
  const nose = [0, height * 0.49, width * 0.06];
  const leftTip = [-width * 0.37, -height * 0.22, -width * 0.014];
  const rightTip = [width * 0.37, -height * 0.22, -width * 0.014];
  const leftTail = [-width * 0.045, -height * 0.48, width * 0.044];
  const rightTail = [width * 0.045, -height * 0.48, width * 0.044];
  const leftShoulder = [-width * 0.06, height * 0.16, width * 0.062];
  const rightShoulder = [width * 0.06, height * 0.16, width * 0.062];
  const raisedCenter = [0, -height * 0.12, width * 0.07];

  triangle(nose, leftTip, leftShoulder, [0.5, 1], [0, 0.16], [0.43, 0.62]);
  triangle(leftShoulder, leftTip, leftTail, [0.43, 0.62], [0, 0.16], [0.45, 0]);
  triangle(nose, rightShoulder, rightTip, [0.5, 1], [0.57, 0.62], [1, 0.16]);
  triangle(rightShoulder, rightTail, rightTip, [0.57, 0.62], [0.55, 0], [1, 0.16]);
  triangle(nose, leftShoulder, rightShoulder, [0.5, 1], [0.43, 0.62], [0.57, 0.62]);
  triangle(leftShoulder, leftTail, rightTail, [0.43, 0.62], [0.45, 0], [0.55, 0]);
  triangle(leftShoulder, rightTail, rightShoulder, [0.43, 0.62], [0.55, 0], [0.57, 0.62]);
  triangle(nose, leftShoulder, raisedCenter, [0.5, 1], [0.43, 0.62], [0.5, 0.34]);
  triangle(nose, raisedCenter, rightShoulder, [0.5, 1], [0.5, 0.34], [0.57, 0.62]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 2;
  const creaseGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...nose),
    new THREE.Vector3(0, -height * 0.48, width * 0.052),
    new THREE.Vector3(...leftShoulder),
    new THREE.Vector3(...leftTail),
    new THREE.Vector3(...rightShoulder),
    new THREE.Vector3(...rightTail),
    new THREE.Vector3(...nose),
    new THREE.Vector3(...raisedCenter),
  ]);
  const creaseMaterial = new THREE.LineBasicMaterial({
    color: 0x655e50,
    transparent: true,
    opacity: 0,
  });
  const group = new THREE.Group();
  group.add(mesh, new THREE.LineSegments(creaseGeometry, creaseMaterial));
  group.visible = false;
  return {
    group,
    setHandoff(progress) {
      material.opacity = progress;
      creaseMaterial.opacity = progress * 0.42;
    },
    dispose() {
      geometry.dispose();
      creaseGeometry.dispose();
      creaseMaterial.dispose();
      material.dispose();
    },
  };
}

export function runRestoreWebGL({ canvas, flight, onPhase, onComplete, onFailure }) {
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
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 4000);
  camera.position.z = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const simulation = createRestoreSimulation({
    width: flight.width,
    height: flight.height,
    seed: flight.seed,
    destination: {
      x: flight.targetX - flight.sourceX,
      y: flight.sourceY - flight.targetY,
    },
  });
  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(simulation.state.positions, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('uv', new THREE.BufferAttribute(simulation.state.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(simulation.state.indices, 1));
  geometry.computeVertexNormals();
  const texture = createPaperTexture(flight);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
    transparent: true,
    toneMapped: false,
  });
  const paper = new THREE.Mesh(geometry, material);
  paper.position.set(flight.sourceX - width / 2, height / 2 - flight.sourceY, 0);
  scene.add(paper);
  const dartMaterial = material.clone();
  dartMaterial.opacity = 0;
  const dart = createDartObject(flight.width, flight.height, dartMaterial);
  dart.group.position.copy(paper.position);
  scene.add(dart.group);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x544b38, 2.1));
  const key = new THREE.DirectionalLight(0xffffff, 3.6);
  key.position.set(-300, 500, 650);
  scene.add(key);

  let cancelled = false;
  let frameId = 0;
  let accumulator = 0;
  let previousTime = performance.now();
  let phase = simulation.state.phase;

  const dispose = () => {
    scene.remove(paper);
    scene.remove(dart.group);
    dart.dispose();
    geometry.dispose();
    material.dispose();
    texture.dispose();
    renderer.dispose();
  };
  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    window.cancelAnimationFrame(frameId);
    dispose();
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
      if (phase === 'flight') {
        dart.group.visible = true;
      }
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
    dart.group.position.copy(paper.position);
    dart.group.rotation.copy(paper.rotation);
    if (phase === 'flight') {
      const progress = Math.min(1, simulation.state.step / 64);
      const handoff = Math.min(1, simulation.state.step / 9);
      material.opacity = 1 - handoff;
      dart.setHandoff(handoff);
      paper.visible = handoff < 1;
      paper.scale.setScalar(1 - handoff * 0.18);
      dart.group.scale.setScalar(Math.max(0.08, 0.82 - progress * 0.74));
    }
    renderer.render(scene, camera);
    canvas.dataset.restorePhase = phase;
    canvas.dataset.restoreX = String(Math.round(dart.group.position.x + width / 2));
    canvas.dataset.restoreY = String(Math.round(height / 2 - dart.group.position.y));
    if (simulation.state.arrived) finish();
    else frameId = window.requestAnimationFrame(render);
  };

  frameId = window.requestAnimationFrame(render);
  return () => {
    if (cancelled) return;
    cancelled = true;
    window.cancelAnimationFrame(frameId);
    dispose();
  };
}
