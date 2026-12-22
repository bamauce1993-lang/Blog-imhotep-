import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface BaobabSeedSceneProps {
  paused: boolean;
  replayNonce: number;
  active: boolean;
  onWebGLUnavailable: () => void;
  onFirstFrame?: () => void;
}

// Pre-allocated math helpers outside the render loop (zero GC pressure)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Generates a subtle fibrous bark CanvasTexture matching the palette (#6B4A33 / #4F3524).
 */
function createBarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5C4332';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = (i * 37) % 256;
    const y = (i * 91) % 256;
    const h = 18 + (i % 54);
    const w = 1 + (i % 3);
    const shade = i % 3 === 0 ? 'rgba(42, 29, 20, 0.28)' : 'rgba(138, 108, 82, 0.2)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

/**
 * Generates a soft radial contact shadow CanvasTexture grounded beneath the tree mound.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(12, 24, 16, 0.65)');
  grad.addColorStop(0.45, 'rgba(15, 29, 20, 0.34)');
  grad.addColorStop(1, 'rgba(15, 29, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds an organic contoured leaf BufferGeometry for floating leaves & accents.
 */
function createLeafGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.14);
  shape.bezierCurveTo(0.09, -0.05, 0.08, 0.08, 0, 0.16);
  shape.bezierCurveTo(-0.08, 0.08, -0.09, -0.05, 0, -0.14);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geom.center();
  return geom;
}

const GERMINATION_DURATION = 8.0; // seconds

export const BaobabSeedScene: React.FC<BaobabSeedSceneProps> = ({
  paused,
  replayNonce,
  active,
  onWebGLUnavailable,
  onFirstFrame,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  const activeRef = useRef(active);
  const elapsedRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const callbacksRef = useRef({ onWebGLUnavailable, onFirstFrame });

  pausedRef.current = paused;
  activeRef.current = active;
  callbacksRef.current = { onWebGLUnavailable, onFirstFrame };

  useEffect(() => {
    elapsedRef.current = 0;
  }, [replayNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost tuning (same scene content)
    const testCanvas = document.createElement('canvas');
    const glProbe = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!glProbe) {
      callbacksRef.current.onWebGLUnavailable();
      return;
    }
    const ext = glProbe.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = String(
      glProbe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : glProbe.RENDERER) || ''
    );
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuStr);
    glProbe.getExtension('WEBGL_lose_context')?.loseContext();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacksRef.current.onWebGLUnavailable();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural studio environment so the golden seed reflects soft warm light
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0.15, 2.25, 7.6);
    camera.lookAt(0, 1.55, 0);

    // Balanced warm/cool dawn lighting rig
    const hemiLight = new THREE.HemisphereLight(0xfaf7f0, 0x2f3b2f, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf6dfb0, 2.2);
    keyLight.position.set(4.5, 6.2, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9cb89f, 1.0);
    rimLight.position.set(-4.2, 3.2, -3.5);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const registerMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const barkTex = createBarkTexture();
    barkTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    disposables.push(barkTex);

    const shadowTex = createContactShadowTexture();
    disposables.push(shadowTex);

    // Root master group pivoted at ground center
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. Subtle earthen mound + contact shadow
    const moundGeo = registerGeo(new THREE.SphereGeometry(1.72, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42));
    moundGeo.scale(1.25, 0.24, 1.05);
    const moundMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x4f3524,
        roughness: 0.96,
        metalness: 0.0,
      })
    );
    const moundMesh = new THREE.Mesh(moundGeo, moundMat);
    moundMesh.position.y = -0.17;
    moundMesh.receiveShadow = true;
    worldGroup.add(moundMesh);

    const shadowPlaneGeo = registerGeo(new THREE.PlaneGeometry(5.6, 4.6));
    const shadowPlaneMat = registerMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;
    worldGroup.add(shadowPlane);

    // Subtle brass horizon ring on earth base evoking botanical plate elegance
    const ringGeo = registerGeo(new THREE.RingGeometry(1.88, 1.92, 64));
    const ringMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xb8963e,
        roughness: 0.45,
        metalness: 0.75,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.03;
    worldGroup.add(ringMesh);

    // 2. Golden seed (Lathe teardrop composite with delicate ridge seam)
    const seedPoints = [
      new THREE.Vector2(0.0, -0.22),
      new THREE.Vector2(0.11, -0.18),
      new THREE.Vector2(0.19, -0.06),
      new THREE.Vector2(0.17, 0.08),
      new THREE.Vector2(0.09, 0.2),
      new THREE.Vector2(0.0, 0.28),
    ];
    const seedGeo = registerGeo(new THREE.LatheGeometry(seedPoints, 28));
    const goldMat = registerMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd6b866,
        metalness: 0.88,
        roughness: 0.24,
        emissive: 0x4d3a10,
        emissiveIntensity: 0.4,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28,
      })
    );
    const seedGroup = new THREE.Group();
    const seedMesh = new THREE.Mesh(seedGeo, goldMat);
    seedMesh.castShadow = true;
    seedGroup.add(seedMesh);

    // Delicate meridian seam belt wrapping the seed
    const seamGeo = registerGeo(new THREE.TorusGeometry(0.175, 0.011, 10, 32));
    seamGeo.scale(1, 1.38, 0.82);
    const seamMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xb8963e,
        metalness: 0.92,
        roughness: 0.32,
      })
    );
    const seamMesh = new THREE.Mesh(seamGeo, seamMat);
    seamMesh.rotation.y = Math.PI * 0.25;
    seedGroup.add(seamMesh);

    seedGroup.position.y = 0.34;
    worldGroup.add(seedGroup);

    // 3. Spreading root network (6 sculpted TubeGeometry roots)
    const rootMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c3e2a,
        map: barkTex,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    const rootMeshes: THREE.Mesh[] = [];
    const rootCount = 6;
    for (let i = 0; i < rootCount; i++) {
      const angle = (i / rootCount) * Math.PI * 2 + (i % 2 === 0 ? 0.14 : -0.18);
      const len = 1.15 + (i % 3) * 0.22;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * 0.22, 0.28, Math.sin(angle) * 0.22),
        new THREE.Vector3(Math.cos(angle + 0.08) * (len * 0.48), 0.08, Math.sin(angle + 0.08) * (len * 0.48)),
        new THREE.Vector3(Math.cos(angle - 0.06) * (len * 0.85), 0.01, Math.sin(angle - 0.06) * (len * 0.85)),
        new THREE.Vector3(Math.cos(angle) * len, -0.08, Math.sin(angle) * len),
      ]);
      const rGeo = registerGeo(new THREE.TubeGeometry(curve, 18, 0.055 - (i % 2) * 0.012, 8, false));
      const rMesh = new THREE.Mesh(rGeo, rootMat);
      rMesh.castShadow = true;
      rMesh.receiveShadow = true;
      worldGroup.add(rMesh);
      rootMeshes.push(rMesh);
    }

    // 4. Stylized bulbous African baobab trunk (LatheGeometry)
    const trunkProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.49, 0.24),
      new THREE.Vector2(0.46, 0.65),
      new THREE.Vector2(0.48, 1.12),
      new THREE.Vector2(0.42, 1.56),
      new THREE.Vector2(0.32, 1.98),
      new THREE.Vector2(0.24, 2.28),
      new THREE.Vector2(0.16, 2.48),
      new THREE.Vector2(0.0, 2.5),
    ];
    const trunkGeo = registerGeo(new THREE.LatheGeometry(trunkProfile, 28));
    const trunkMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c5a40,
        map: barkTex,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    const trunkGroup = new THREE.Group();
    const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    trunkGroup.add(trunkMesh);

    // Subtle golden collar seam celebrating the seed origin inside the trunk base
    const originRingGeo = registerGeo(new THREE.TorusGeometry(0.465, 0.012, 8, 36));
    const originRing = new THREE.Mesh(originRingGeo, seamMat);
    originRing.rotation.x = Math.PI / 2;
    originRing.position.y = 0.22;
    trunkGroup.add(originRing);

    // 5. Primary spreading baobab branches (7 sculpted TubeGeometry limbs)
    const branchTips: THREE.Vector3[] = [];
    const branchMeshes: THREE.Mesh[] = [];
    const branchSpecs = [
      { ang: 0.2, reach: 1.55, height: 2.95, r: 0.085 },
      { ang: 1.12, reach: 1.38, height: 3.12, r: 0.075 },
      { ang: 2.05, reach: 1.62, height: 2.88, r: 0.082 },
      { ang: 2.98, reach: 1.48, height: 3.06, r: 0.078 },
      { ang: 3.92, reach: 1.56, height: 2.94, r: 0.08 },
      { ang: 4.86, reach: 1.35, height: 3.16, r: 0.072 },
      { ang: 5.65, reach: 1.12, height: 3.38, r: 0.068 },
    ];

    for (const spec of branchSpecs) {
      const start = new THREE.Vector3(Math.cos(spec.ang) * 0.14, 2.15, Math.sin(spec.ang) * 0.14);
      const mid = new THREE.Vector3(
        Math.cos(spec.ang + 0.06) * (spec.reach * 0.56),
        2.56 + (spec.height - 2.9) * 0.5,
        Math.sin(spec.ang + 0.06) * (spec.reach * 0.56)
      );
      const tip = new THREE.Vector3(
        Math.cos(spec.ang) * spec.reach,
        spec.height,
        Math.sin(spec.ang) * spec.reach
      );
      branchTips.push(tip);

      const bCurve = new THREE.CatmullRomCurve3([start, mid, tip]);
      const bGeo = registerGeo(new THREE.TubeGeometry(bCurve, 16, spec.r, 8, false));
      const bMesh = new THREE.Mesh(bGeo, trunkMat);
      bMesh.castShadow = true;
      trunkGroup.add(bMesh);
      branchMeshes.push(bMesh);
    }

    worldGroup.add(trunkGroup);

    // 6. Canopy foliage clusters (InstancedMesh matte forest green tones)
    const canopyGeo = registerGeo(new THREE.IcosahedronGeometry(0.42, 1));
    canopyGeo.scale(1.38, 0.58, 1.24);
    const canopyMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.0,
      })
    );
    const clusterPerBranch = 5;
    const canopyCount = branchTips.length * clusterPerBranch;
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, canopyCount);
    canopyMesh.castShadow = true;
    canopyMesh.receiveShadow = true;
    canopyMesh.frustumCulled = false;

    const canopySeeds: Array<{
      basePos: THREE.Vector3;
      scale: THREE.Vector3;
      rotY: number;
      phase: number;
    }> = [];
    const foliagePalette = [0x1f3d2b, 0x2a4f38, 0x355e44, 0x42684b];

    let cIdx = 0;
    branchTips.forEach((tip, bIndex) => {
      for (let j = 0; j < clusterPerBranch; j++) {
        const subAng = (j / clusterPerBranch) * Math.PI * 2 + bIndex * 0.7;
        const spread = j === 0 ? 0.05 : 0.34 + (j % 2) * 0.14;
        const pos = new THREE.Vector3(
          tip.x + Math.cos(subAng) * spread,
          tip.y + 0.16 + (j === 0 ? 0.18 : (j % 3) * 0.06),
          tip.z + Math.sin(subAng) * spread
        );
        const sBase = j === 0 ? 1.15 : 0.74 + ((bIndex + j) % 3) * 0.14;
        canopySeeds.push({
          basePos: pos,
          scale: new THREE.Vector3(sBase * 1.05, sBase * 0.88, sBase * 1.02),
          rotY: subAng,
          phase: bIndex * 1.1 + j * 0.8,
        });
        _color.setHex(foliagePalette[(bIndex + j) % foliagePalette.length]);
        canopyMesh.setColorAt(cIdx, _color);
        cIdx++;
      }
    });
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    trunkGroup.add(canopyMesh);

    // 7. Slowly floating botanical leaves around the baobab (InstancedMesh)
    const leafGeo = registerGeo(createLeafGeometry());
    const leafMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.65,
        metalness: 0.15,
        side: THREE.DoubleSide,
      })
    );
    const floatingCount = 18;
    const floatingLeaves = new THREE.InstancedMesh(leafGeo, leafMat, floatingCount);
    floatingLeaves.frustumCulled = false;

    const leafPalette = [0x3b6347, 0xd6b866, 0xe8dcc4, 0x2f523d];
    const leafMeta = Array.from({ length: floatingCount }, (_, i) => {
      _color.setHex(leafPalette[i % leafPalette.length]);
      floatingLeaves.setColorAt(i, _color);
      return {
        radius: 1.45 + (i % 5) * 0.42,
        speed: 0.14 + (i % 4) * 0.045,
        yBase: 0.75 + (i % 6) * 0.48,
        yAmp: 0.28 + (i % 3) * 0.12,
        phase: (i / floatingCount) * Math.PI * 2,
        scale: 0.68 + (i % 3) * 0.24,
      };
    });
    if (floatingLeaves.instanceColor) floatingLeaves.instanceColor.needsUpdate = true;
    worldGroup.add(floatingLeaves);

    // Subtle pointer parallax on non-touch desktop devices only
    const supportsFinePointer = window.matchMedia('(pointer: fine)').matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!supportsFinePointer) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerTargetRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTargetRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    if (supportsFinePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Apply animation state for a given elapsed time (seconds)
    const updateSceneState = (t: number, dt: number) => {
      const p = Math.min(1, t / GERMINATION_DURATION);

      // Seed: serene glow, rises slightly and fades gracefully into the rising trunk base
      const seedAppear = smoothstep(0.0, 0.12, p);
      const seedDissolve = 1 - smoothstep(0.32, 0.56, p);
      const seedScale = seedAppear * (0.88 + 0.18 * smoothstep(0.08, 0.26, p)) * Math.max(0.001, seedDissolve);
      seedGroup.visible = seedDissolve > 0.01;
      seedGroup.scale.setScalar(seedScale);
      seedGroup.position.y = 0.26 + Math.sin(t * 1.1) * 0.03 + smoothstep(0.06, 0.35, p) * 0.22;
      seedGroup.rotation.y = t * 0.28;
      goldMat.emissiveIntensity = 0.35 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.8));

      // Roots: spread radially outward from 12% to 48%
      const rootGrow = easeOutCubic(smoothstep(0.12, 0.48, p));
      rootMeshes.forEach((mesh, i) => {
        const stagger = easeOutCubic(smoothstep(0.1 + i * 0.02, 0.44 + i * 0.02, p));
        mesh.visible = stagger > 0.005;
        mesh.scale.set(Math.max(0.001, stagger), Math.max(0.001, rootGrow), Math.max(0.001, stagger));
      });

      // Trunk: rises from 24% to 74%
      const trunkGrow = easeOutCubic(smoothstep(0.24, 0.74, p));
      trunkGroup.visible = trunkGrow > 0.005;
      trunkGroup.scale.set(
        Math.max(0.001, 0.35 + 0.65 * trunkGrow),
        Math.max(0.001, trunkGrow),
        Math.max(0.001, 0.35 + 0.65 * trunkGrow)
      );

      // Gentle contemplative sway once grown
      const swayStrength = smoothstep(0.55, 1.0, p);
      trunkGroup.rotation.z = Math.sin(t * 0.45) * 0.018 * swayStrength;
      trunkGroup.rotation.x = Math.cos(t * 0.32) * 0.01 * swayStrength;

      // Branches extend from 54% to 88%
      branchMeshes.forEach((bMesh, i) => {
        const bGrow = easeOutCubic(smoothstep(0.5 + i * 0.025, 0.8 + i * 0.025, p));
        bMesh.visible = bGrow > 0.005;
        bMesh.scale.setScalar(Math.max(0.001, bGrow));
      });

      // Canopy blooms smoothly from 68% to 100%
      const canopyReady = smoothstep(0.66, 0.98, p);
      canopyMesh.visible = canopyReady > 0.005;
      for (let i = 0; i < canopyCount; i++) {
        const cs = canopySeeds[i];
        const localGrow = easeOutCubic(
          smoothstep(0.64 + (i % 5) * 0.03, 0.94 + (i % 5) * 0.015, p)
        );
        const breathe = 1 + Math.sin(t * 0.65 + cs.phase) * 0.025 * canopyReady;
        _dummy.position.copy(cs.basePos);
        _dummy.position.y += Math.sin(t * 0.55 + cs.phase) * 0.015 * canopyReady;
        _dummy.rotation.set(0, cs.rotY + Math.sin(t * 0.25 + cs.phase) * 0.05, 0);
        _dummy.scale.set(
          Math.max(0.001, cs.scale.x * localGrow * breathe),
          Math.max(0.001, cs.scale.y * localGrow * breathe),
          Math.max(0.001, cs.scale.z * localGrow * breathe)
        );
        _dummy.updateMatrix();
        canopyMesh.setMatrixAt(i, _dummy.matrix);
      }
      canopyMesh.instanceMatrix.needsUpdate = true;

      // Floating leaves drift softly throughout the life of the scene
      const leafPresence = smoothstep(0.18, 0.72, p);
      floatingLeaves.visible = leafPresence > 0.01;
      for (let i = 0; i < floatingCount; i++) {
        const m = leafMeta[i];
        const ang = m.phase + t * m.speed;
        const y = m.yBase + Math.sin(t * 0.42 + m.phase * 1.3) * m.yAmp;
        _dummy.position.set(
          Math.cos(ang) * m.radius,
          y,
          Math.sin(ang) * m.radius * 0.85
        );
        _dummy.rotation.set(
          Math.sin(t * 0.7 + m.phase) * 0.45,
          -ang + Math.PI * 0.5,
          Math.cos(t * 0.55 + m.phase) * 0.35
        );
        _dummy.scale.setScalar(Math.max(0.001, m.scale * leafPresence));
        _dummy.updateMatrix();
        floatingLeaves.setMatrixAt(i, _dummy.matrix);
      }
      floatingLeaves.instanceMatrix.needsUpdate = true;

      // Subtle camera / tree parallax rotation (smooth exponential damping)
      const targetRotY = supportsFinePointer ? pointerTargetRef.current.x * 0.16 : 0;
      const targetRotX = supportsFinePointer ? pointerTargetRef.current.y * 0.04 : 0;
      worldGroup.rotation.y = THREE.MathUtils.damp(
        worldGroup.rotation.y,
        targetRotY + Math.sin(t * 0.12) * 0.06,
        3.2,
        dt
      );
      worldGroup.rotation.x = THREE.MathUtils.damp(worldGroup.rotation.x, targetRotX, 3.2, dt);
    };

    let frameId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let reportedFirstFrame = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 100);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!pausedRef.current && activeRef.current) {
        elapsedRef.current += dt;
      }

      updateSceneState(elapsedRef.current, dt);

      if (activeRef.current) {
        renderer.render(scene, camera);
        if (!reportedFirstFrame) {
          reportedFirstFrame = true;
          callbacksRef.current.onFirstFrame?.();
        }
      }

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Initial render
    updateSceneState(elapsedRef.current, 0.016);
    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      if (supportsFinePointer) {
        window.removeEventListener('pointermove', onPointerMove);
      }
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full pointer-events-none" aria-hidden="true" />;
};

export default BaobabSeedScene;
