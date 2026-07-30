import * as THREE from 'three';
import { createBurnSimulation } from './burnPhysics';

export function runBurnWebGL({
  canvas,
  ghost,
  flight,
  onComplete,
  onFailure,
}) {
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

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(viewportWidth, viewportHeight, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(
    -viewportWidth / 2,
    viewportWidth / 2,
    viewportHeight / 2,
    -viewportHeight / 2,
    1,
    1000,
  );
  camera.position.z = 100;

  const simulation = createBurnSimulation({
    width: flight.width,
    height: flight.height,
    seed: flight.seed,
    emberCount: flight.treatment.emberCount,
    burnSteps: flight.treatment.burnSteps,
  });
  const emberPositions = new Float32Array(simulation.state.embers.length * 3);
  const emberGeometry = new THREE.BufferGeometry();
  emberGeometry.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberMaterial = new THREE.PointsMaterial({
    color: 0xff6a17,
    size: 4,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emberPoints = new THREE.Points(emberGeometry, emberMaterial);
  emberPoints.position.set(
    flight.sourceX - viewportWidth / 2,
    viewportHeight / 2 - flight.sourceY,
    0,
  );
  scene.add(emberPoints);

  const flameCount = 76;
  const flamePositions = new Float32Array(flameCount * 3);
  const flameSizes = new Float32Array(flameCount);
  const flameGeometry = new THREE.BufferGeometry();
  flameGeometry.setAttribute('position', new THREE.BufferAttribute(flamePositions, 3));
  flameGeometry.setAttribute('size', new THREE.BufferAttribute(flameSizes, 1));
  const flameMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float size;
      void main() {
        gl_PointSize = size;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      void main() {
        float vertical = 1.0 - gl_PointCoord.y;
        float taper = mix(0.08, 0.48, vertical);
        float horizontal = abs(gl_PointCoord.x - 0.5);
        if (horizontal > taper) discard;
        float edge = 1.0 - smoothstep(taper * 0.48, taper, horizontal);
        float fade = smoothstep(0.0, 0.14, vertical) * (1.0 - smoothstep(0.9, 1.0, vertical));
        float core = 1.0 - smoothstep(0.0, taper * 0.42, horizontal);
        vec3 color = mix(vec3(1.0, 0.07, 0.0), vec3(1.0, 0.94, 0.28), core);
        gl_FragColor = vec4(color, edge * fade * 0.96);
      }
    `,
  });
  const flames = new THREE.Points(flameGeometry, flameMaterial);
  flames.position.set(
    flight.sourceX - viewportWidth / 2,
    viewportHeight / 2 - flight.sourceY,
    6,
  );
  scene.add(flames);

  let cancelled = false;
  let frameId = 0;
  let accumulator = 0;
  let previousTime = performance.now();
  const dispose = () => {
    scene.remove(emberPoints, flames);
    emberGeometry.dispose();
    emberMaterial.dispose();
    flameGeometry.dispose();
    flameMaterial.dispose();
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
    ghost?.style.setProperty('--burn-progress', simulation.state.progress.toFixed(3));
    simulation.state.embers.forEach((ember, index) => {
      const offset = index * 3;
      const visible = ember.active && ember.age < ember.life;
      emberPositions[offset] = visible ? ember.x : 10000;
      emberPositions[offset + 1] = visible
        ? -flight.height / 2 + simulation.state.progress * flight.height + (ember.y + flight.height / 2) * 0.34
        : 10000;
      emberPositions[offset + 2] = visible ? 4 : 0;
    });
    emberGeometry.attributes.position.needsUpdate = true;
    emberMaterial.opacity = Math.max(0, 1 - simulation.state.progress * 0.72);
    const burnY = -flight.height / 2 + simulation.state.progress * flight.height;
    for (let index = 0; index < flameCount; index += 1) {
      const offset = index * 3;
      const lane = index / (flameCount - 1);
      const flicker = Math.sin(simulation.state.step * 0.31 + index * 2.17);
      const secondaryFlicker = Math.sin(simulation.state.step * 0.19 + index * 0.83);
      flamePositions[offset] = (lane - 0.5) * flight.width + flicker * 5;
      flamePositions[offset + 1] = burnY + 5 + Math.abs(flicker) * 11 + secondaryFlicker * 5;
      flamePositions[offset + 2] = 6 + (index % 3);
      flameSizes[index] = 24 + Math.abs(secondaryFlicker) * 30;
    }
    flameGeometry.attributes.position.needsUpdate = true;
    flameGeometry.attributes.size.needsUpdate = true;
    flameMaterial.opacity = Math.min(1, simulation.state.progress * 12)
      * Math.min(1, (1 - simulation.state.progress) * 18);
    canvas.dataset.burnProgress = simulation.state.progress.toFixed(2);
    canvas.dataset.flameCount = String(flameCount);
    canvas.dataset.animationTreatment = flight.treatment.id;
    canvas.dataset.animationFamily = flight.treatment.family;
    renderer.render(scene, camera);
    if (simulation.state.complete) finish();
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
