import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Hand,
  Orbit,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CHAIR_CAMERA_PRESETS,
  CHAIR_ZOOM_MAX,
  CHAIR_ZOOM_MIN,
  buildSubstituent3DAtoms,
  clampChairZoomDistance,
  computeChairZoomPercent,
  getChairCameraPreset,
  sampleChair3DFrame,
  type ChairCameraPresetId,
  type SubAtom3D,
  type Vec3,
} from '../chemistry/chair3DKinematics';
import {
  CHAIR_GROUP_LIBRARY,
  type ChairEquilibriumResult,
  type ChairRingConfig,
} from '../chemistry/conformerEngine';
import {
  MOLECULAR_LOD_SPECS,
  selectMolecularLodTier,
  type MolecularLodTier,
} from '../chemistry/renderPipeline3D';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

export interface CyclohexaneChair3DViewportProps {
  ring: ChairRingConfig;
  progress: number;
  selectedCarbonIdx: number;
  onSelectCarbon: (idx: number) => void;
  showAxial: boolean;
  showEquatorial: boolean;
  showDiaxialGuides: boolean;
  showCarbonNumbers: boolean;
  equilibrium: ChairEquilibriumResult;
  conformerName: string;
}

type HandMode = 'orbit' | 'pan';
type ChairRenderStyle = 'bond-line' | 'ball-and-stick' | 'space-filling';

interface ProjectedLabelSpec {
  id: string;
  text: string;
  world: Vec3;
  kind: 'carbon' | 'sub-axial' | 'sub-eq' | 'h-axial' | 'h-eq' | 'callout-hbond' | 'callout-clash' | 'callout-flagpole';
  selected?: boolean;
}

const ELEMENT_VISUALS: Record<
  SubAtom3D['element'],
  { color: number; ballRadius: number; vdwRadius: number; roughness: number; metalness: number }
> = {
  C: { color: 0x475569, ballRadius: 0.30, vdwRadius: 0.78, roughness: 0.32, metalness: 0.14 },
  H: { color: 0xf1f5f9, ballRadius: 0.20, vdwRadius: 0.56, roughness: 0.24, metalness: 0.04 },
  O: { color: 0xef4444, ballRadius: 0.28, vdwRadius: 0.72, roughness: 0.26, metalness: 0.08 },
  F: { color: 0x4ade80, ballRadius: 0.26, vdwRadius: 0.66, roughness: 0.28, metalness: 0.08 },
  Cl: { color: 0x22c55e, ballRadius: 0.34, vdwRadius: 0.84, roughness: 0.26, metalness: 0.10 },
  Br: { color: 0xb45309, ballRadius: 0.38, vdwRadius: 0.90, roughness: 0.26, metalness: 0.14 },
};

const _vUp = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _quatIdentity = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3();
const _colorScratch = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(3, 6, 18, 0.72)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface InstancedSphereSpec {
  pos: Vec3;
  radius: number;
  colorHex: number;
}

interface InstancedCylinderSpec {
  start: Vec3;
  end: Vec3;
  radius: number;
  colorHex: number;
}

function pushDashedGuideSpecs(
  list: InstancedCylinderSpec[],
  start: Vec3,
  end: Vec3,
  colorHex: number,
  segments = 7,
  radius = 0.036,
  arcLift = 0,
): void {
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments + 0.025;
    const t1 = (i + 0.58) / segments;
    const sample = (t: number): Vec3 => ({
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t + Math.sin(Math.PI * t) * arcLift,
      z: start.z + (end.z - start.z) * t,
    });
    list.push({ start: sample(t0), end: sample(t1), radius, colorHex });
  }
}

function buildInstancedCylinders(
  specs: InstancedCylinderSpec[],
  geo: THREE.CylinderGeometry,
  mat: THREE.Material,
): THREE.InstancedMesh {
  const inst = new THREE.InstancedMesh(geo, mat, specs.length);
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    _vA.set(s.start.x, s.start.y, s.start.z);
    _vB.set(s.end.x, s.end.y, s.end.z);
    _vDir.subVectors(_vB, _vA);
    const len = _vDir.length();
    if (len > 1e-5) {
      _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
      _vDir.divideScalar(len);
      _quat.setFromUnitVectors(_vUp, _vDir);
      _scaleVec.set(s.radius, len, s.radius);
      _mat4.compose(_vMid, _quat, _scaleVec);
      inst.setMatrixAt(i, _mat4);
    }
    inst.setColorAt(i, _colorScratch.setHex(s.colorHex));
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  inst.frustumCulled = false;
  inst.userData.disposeMat = true;
  return inst;
}

export const CyclohexaneChair3DViewport: React.FC<CyclohexaneChair3DViewportProps> = ({
  ring,
  progress,
  selectedCarbonIdx,
  onSelectCarbon,
  showAxial,
  showEquatorial,
  showDiaxialGuides,
  showCarbonNumbers,
  equilibrium,
  conformerName,
}) => {
  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsLayerRef = useRef<HTMLDivElement | null>(null);

  const [handMode, setHandMode] = useState<HandMode>('orbit');
  const [renderStyle, setRenderStyle] = useState<ChairRenderStyle>('bond-line');
  const [activeAngle, setActiveAngle] = useState<ChairCameraPresetId>('chair');
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [webglLost, setWebglLost] = useState<boolean>(false);
  const [cameraReadout, setCameraReadout] = useState<string>('chair:100%');

  // Mutable refs so scene rebuilds never tear down the WebGLRenderer
  const onSelectCarbonRef = useRef(onSelectCarbon);
  onSelectCarbonRef.current = onSelectCarbon;
  const handModeRef = useRef<HandMode>(handMode);
  handModeRef.current = handMode;
  const autoSpinRef = useRef<boolean>(autoSpin);
  autoSpinRef.current = autoSpin;
  const labelsSpecRef = useRef<ProjectedLabelSpec[]>([]);

  const sceneApiRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    moleculeGroup: THREE.Group;
    clickTargets: THREE.Object3D[];
    lodSphereGeos: Record<MolecularLodTier, THREE.SphereGeometry>;
    lodCylGeos: Record<MolecularLodTier, THREE.CylinderGeometry>;
    lodTrackedSpheres: THREE.Mesh[];
    lodTrackedCyls: THREE.Mesh[];
    getCurrentLodTier: () => MolecularLodTier;
    torusGeo: THREE.TorusGeometry;
    isSoftwareGl: boolean;
    transitionGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
    requestRender: () => void;
    updateProjectedLabels: () => void;
    applyHandMode: (mode: HandMode) => void;
    setCameraGoal: (pos: Vec3, target: Vec3) => void;
    nudgeZoom: (factor: number) => void;
  } | null>(null);

  // Sample 3D frame synchronously from pure kinematics engine
  const frame3D = useMemo(() => sampleChair3DFrame(progress, ring), [progress, ring]);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(mount.clientWidth, 300);
    const height = Math.max(mount.clientHeight, 280);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b16);
    scene.fog = new THREE.FogExp2(0x090b16, 0.022);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const initialPreset = getChairCameraPreset('chair');
    camera.position.set(
      initialPreset.position.x,
      initialPreset.position.y,
      initialPreset.position.z,
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglLost(true);
      return;
    }

    const isTouchDevice =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.5 : 2),
    );
    renderer.setSize(width, height);
    // Keep shadowMap off for locked 60fps mobile rotation; studio contact shadow disc grounds the ring cleanly
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('data-testid', 'chair-3d-canvas');

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // Procedural Studio Environment Map (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(5.5, 8.5, 6.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.78);
    rimLight.position.set(-6.0, 3.2, -5.8);
    scene.add(rimLight);

    // Contact shadow grounding plane below ring
    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.CircleGeometry(3.4, 48);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -2.35;
    shadowDisc.renderOrder = 1;
    scene.add(shadowDisc);

    // Subtle equatorial reference ring at y = 0 so axial vs equatorial tilts read instantly
    const eqRingGeo = new THREE.RingGeometry(1.88, 1.94, 64);
    const eqRingMat = new THREE.MeshBasicMaterial({
      color: 0x7c5cff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const eqRingMesh = new THREE.Mesh(eqRingGeo, eqRingMat);
    eqRingMesh.rotation.x = -Math.PI / 2;
    eqRingMesh.position.y = 0;
    eqRingMesh.renderOrder = 2;
    scene.add(eqRingMesh);

    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);

    // 3-Tier Dynamic LOD shared reusable geometries
    const lodSphereGeos: Record<MolecularLodTier, THREE.SphereGeometry> = {
      high: new THREE.SphereGeometry(
        1,
        MOLECULAR_LOD_SPECS.high.sphereWidthSegments,
        MOLECULAR_LOD_SPECS.high.sphereHeightSegments,
      ),
      medium: new THREE.SphereGeometry(
        1,
        MOLECULAR_LOD_SPECS.medium.sphereWidthSegments,
        MOLECULAR_LOD_SPECS.medium.sphereHeightSegments,
      ),
      low: new THREE.SphereGeometry(
        1,
        MOLECULAR_LOD_SPECS.low.sphereWidthSegments,
        MOLECULAR_LOD_SPECS.low.sphereHeightSegments,
      ),
    };
    const lodCylGeos: Record<MolecularLodTier, THREE.CylinderGeometry> = {
      high: new THREE.CylinderGeometry(1, 1, 1, MOLECULAR_LOD_SPECS.high.cylinderRadialSegments),
      medium: new THREE.CylinderGeometry(1, 1, 1, MOLECULAR_LOD_SPECS.medium.cylinderRadialSegments),
      low: new THREE.CylinderGeometry(1, 1, 1, MOLECULAR_LOD_SPECS.low.cylinderRadialSegments),
    };
    const torusGeo = new THREE.TorusGeometry(0.46, 0.042, 10, 28);
    let currentLodTier: MolecularLodTier = isSoftwareGl ? 'medium' : 'high';
    const lodTrackedSpheres: THREE.Mesh[] = [];
    const lodTrackedCyls: THREE.Mesh[] = [];
    let isPointerDragging = false;

    // Full Orbit + Pan + Pinch-Zoom Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(
      initialPreset.target.x,
      initialPreset.target.y,
      initialPreset.target.z,
    );
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.zoomToCursor = false;
    controls.minDistance = CHAIR_ZOOM_MIN;
    controls.maxDistance = CHAIR_ZOOM_MAX;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI - 0.04;
    controls.rotateSpeed = 1.0;
    controls.zoomSpeed = 1.15;
    controls.panSpeed = 1.05;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.18;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.8;

    const applyHandMode = (mode: HandMode) => {
      if (mode === 'pan') {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        };
        controls.touches = {
          ONE: THREE.TOUCH.PAN,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        };
      } else {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
      }
    };
    applyHandMode(handModeRef.current);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastClockMs = performance.now();
    let lastHudSyncMs = 0;

    const updateProjectedLabels = () => {
      const layer = labelsLayerRef.current;
      if (!layer) return;
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      if (w <= 0 || h <= 0) return;

      const specs = labelsSpecRef.current;
      // Reuse or sync DOM label children directly (no React setState in render loop)
      while (layer.children.length > specs.length) {
        layer.removeChild(layer.lastElementChild!);
      }
      while (layer.children.length < specs.length) {
        const el = document.createElement('div');
        el.style.position = 'absolute';
        el.style.left = '0';
        el.style.top = '0';
        el.style.pointerEvents = 'none';
        el.style.willChange = 'transform';
        layer.appendChild(el);
      }

      for (let i = 0; i < specs.length; i++) {
        const spec = specs[i];
        const el = layer.children[i] as HTMLDivElement;
        _vProj.set(spec.world.x, spec.world.y, spec.world.z).project(camera);
        const visible = _vProj.z >= -1 && _vProj.z <= 1;
        if (!visible) {
          if (el.style.display !== 'none') el.style.display = 'none';
          continue;
        }
        const sx = (_vProj.x * 0.5 + 0.5) * w;
        const sy = (-_vProj.y * 0.5 + 0.5) * h;

        if (el.style.display !== 'block') el.style.display = 'block';
        if (el.dataset.text !== spec.text) {
          el.dataset.text = spec.text;
          el.textContent = spec.text;
        }
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;

        const styleKey = `${spec.kind}:${spec.selected ? '1' : '0'}`;
        if (el.dataset.styleKey !== styleKey) {
          el.dataset.styleKey = styleKey;
          if (spec.kind === 'carbon') {
            el.className = spec.selected
              ? 'px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold bg-[#7C5CFF] text-white border border-white/80 shadow-xs'
              : 'px-1 py-0.5 rounded text-[9.5px] font-mono-tabular font-bold bg-[#0F172A]/90 text-slate-200 border border-white/25';
          } else if (spec.kind === 'sub-axial') {
            el.className =
              'px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-extrabold bg-[#FB7185] text-[#090B16] border border-white/80 shadow-xs';
          } else if (spec.kind === 'sub-eq') {
            el.className =
              'px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-extrabold bg-[#34D399] text-[#090B16] border border-white/80 shadow-xs';
          } else if (spec.kind === 'h-axial') {
            el.className =
              'text-[10.5px] font-mono-tabular font-bold text-[#FDA4AF] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]';
          } else if (spec.kind === 'h-eq') {
            el.className =
              'text-[10.5px] font-mono-tabular font-bold text-[#6EE7B7] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]';
          } else if (spec.kind === 'callout-hbond') {
            el.className =
              'px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold bg-[#064E3B]/95 text-[#6EE7B7] border border-[#34D399]/60 whitespace-nowrap';
          } else if (spec.kind === 'callout-clash') {
            el.className =
              'px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold bg-[#451A03]/95 text-[#FCD34D] border border-[#FBBF24]/60 whitespace-nowrap';
          } else {
            el.className =
              'px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold bg-[#4C0519]/95 text-[#FDA4AF] border border-[#FB7185]/60 whitespace-nowrap';
          }
        }
      }
    };

    const syncHudCameraMetrics = (force = false) => {
      const now = performance.now();
      if (!force && now - lastHudSyncMs < 110) return;
      lastHudSyncMs = now;
      const dist = camera.position.distanceTo(controls.target);
      const pct = computeChairZoomPercent(dist);
      setZoomPct((prev) => (prev === pct ? prev : pct));
      const az = Math.round(
        (Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z) *
          180) /
          Math.PI,
      );
      const el = Math.round(
        (Math.asin(
          THREE.MathUtils.clamp((camera.position.y - controls.target.y) / Math.max(dist, 0.01), -1, 1),
        ) *
          180) /
          Math.PI,
      );
      const nextReadout = `az:${az},el:${el},zoom:${pct}%,pan:${controls.target.x.toFixed(1)},${controls.target.y.toFixed(1)}`;
      setCameraReadout((prev) => (prev === nextReadout ? prev : nextReadout));
    };

    const afterDraw = (cb: () => void) => {
      try {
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
              frameId = window.setTimeout(cb, 75);
            }
          };
          frameId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // Fallback timeout if WebGL2 sync unsupported
      }
      frameId = window.setTimeout(cb, 80);
    };

    const api = {
      scene,
      camera,
      renderer,
      controls,
      moleculeGroup,
      clickTargets: [] as THREE.Object3D[],
      lodSphereGeos,
      lodCylGeos,
      lodTrackedSpheres,
      lodTrackedCyls,
      getCurrentLodTier: () => currentLodTier,
      torusGeo,
      isSoftwareGl,
      transitionGoal: null as { pos: THREE.Vector3; target: THREE.Vector3 } | null,
      requestRender: () => {},
      updateProjectedLabels,
      applyHandMode,
      setCameraGoal: (pos: Vec3, target: Vec3) => {
        if (isSoftwareGl) {
          camera.position.set(pos.x, pos.y, pos.z);
          controls.target.set(target.x, target.y, target.z);
          controls.update();
          api.transitionGoal = null;
          syncHudCameraMetrics(true);
          api.requestRender();
        } else {
          api.transitionGoal = {
            pos: new THREE.Vector3(pos.x, pos.y, pos.z),
            target: new THREE.Vector3(target.x, target.y, target.z),
          };
          api.requestRender();
        }
      },
      nudgeZoom: (factor: number) => {
        const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
        const curDist = offset.length();
        const nextDist = clampChairZoomDistance(curDist * factor);
        offset.normalize().multiplyScalar(nextDist);
        const dest = new THREE.Vector3().addVectors(controls.target, offset);
        api.setCameraGoal({ x: dest.x, y: dest.y, z: dest.z }, {
          x: controls.target.x,
          y: controls.target.y,
          z: controls.target.z,
        });
      },
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastClockMs) / 1000, 0.05);
        lastClockMs = now;

        let needsMoreFrames = false;

        // Smooth exponential damping for scripted camera preset / zoom transitions
        if (api.transitionGoal) {
          const lambda = 9.5;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            api.transitionGoal.pos.x,
            lambda,
            dt,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            api.transitionGoal.pos.y,
            lambda,
            dt,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            api.transitionGoal.pos.z,
            lambda,
            dt,
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            api.transitionGoal.target.x,
            lambda,
            dt,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            api.transitionGoal.target.y,
            lambda,
            dt,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            api.transitionGoal.target.z,
            lambda,
            dt,
          );

          const posErr = camera.position.distanceTo(api.transitionGoal.pos);
          const tgtErr = controls.target.distanceTo(api.transitionGoal.target);
          if (posErr < 0.015 && tgtErr < 0.015) {
            camera.position.copy(api.transitionGoal.pos);
            controls.target.copy(api.transitionGoal.target);
            api.transitionGoal = null;
          } else {
            needsMoreFrames = true;
          }
        }

        controls.autoRotate = !isSoftwareGl && autoSpinRef.current;
        if (controls.autoRotate) {
          needsMoreFrames = true;
        }

        const dampingChanged = controls.update();
        if (dampingChanged && controls.enableDamping) {
          needsMoreFrames = true;
        }

        // O(1) Dynamic LOD tier switch on zoom / active drag
        const camDist = camera.position.distanceTo(controls.target);
        const nextLod = selectMolecularLodTier({
          cameraDistance: camDist,
          atomCount: 24,
          isInteracting: isPointerDragging || dampingChanged,
          isSoftwareGl,
        });
        if (nextLod !== currentLodTier) {
          currentLodTier = nextLod;
          const sGeo = lodSphereGeos[nextLod];
          const cGeo = lodCylGeos[nextLod];
          for (const m of lodTrackedSpheres) m.geometry = sGeo;
          for (const m of lodTrackedCyls) m.geometry = cGeo;
          viewportContainerRef.current?.setAttribute('data-lod-tier', nextLod);
        }

        renderer.render(scene, camera);
        updateProjectedLabels();
        syncHudCameraMetrics();

        const done = () => {
          if (disposed) return;
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    api.requestRender = requestRender;
    sceneApiRef.current = api;

    // Cancel any scripted camera transition immediately when the user grabs the model
    const onControlsStart = () => {
      isPointerDragging = true;
      api.transitionGoal = null;
      if (autoSpinRef.current) {
        setAutoSpin(false);
      }
    };
    const onControlsEnd = () => {
      isPointerDragging = false;
      requestRender();
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);
    controls.addEventListener('change', onControlsChange);

    // Click/tap raycasting to select ring carbon C1–C6 without interfering with drag-orbit
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let pointerDownActive = false;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownActive = true;
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownActive) return;
      pointerDownActive = false;
      const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moveDist > 6) return; // User orbited or panned

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(api.clickTargets, false);
      if (hits.length > 0) {
        const hit = hits[0];
        let carbonIdx: number | undefined;
        if (
          typeof hit.instanceId === 'number' &&
          Array.isArray(hit.object.userData?.instanceCarbonIdx)
        ) {
          carbonIdx = hit.object.userData.instanceCarbonIdx[hit.instanceId];
        } else {
          carbonIdx = hit.object.userData.carbonIdx;
        }
        if (typeof carbonIdx === 'number') {
          onSelectCarbonRef.current(carbonIdx);
          triggerSensoryFeedback('atomSelect', { element: 'C' });
        }
      }
    };

    const onDoubleClick = () => {
      const preset = getChairCameraPreset('chair');
      setActiveAngle('chair');
      api.setCameraGoal(preset.position, preset.target);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !canvasMountRef.current) return;
      const w = Math.max(canvasMountRef.current.clientWidth, 240);
      const h = Math.max(canvasMountRef.current.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(mount);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      // Dispose dynamic molecule children
      moleculeGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.userData.disposeMat) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
        if (obj instanceof THREE.InstancedMesh) {
          obj.dispose();
        }
      });

      Object.values(lodSphereGeos).forEach((g) => g.dispose());
      Object.values(lodCylGeos).forEach((g) => g.dispose());
      torusGeo.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      eqRingGeo.dispose();
      eqRingMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, []);

  // Sync Hand Mode (Orbit vs Move/Pan)
  useEffect(() => {
    sceneApiRef.current?.applyHandMode(handMode);
  }, [handMode]);

  // Trigger render when auto-spin changes
  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [autoSpin]);

  // Rebuild 3D cyclohexane geometry using InstancedMesh batching (3-4 draw calls total!)
  useEffect(() => {
    const api = sceneApiRef.current;
    if (!api) return;

    const {
      moleculeGroup,
      lodSphereGeos,
      lodCylGeos,
      lodTrackedSpheres,
      lodTrackedCyls,
      torusGeo,
    } = api;
    const tier = api.getCurrentLodTier();
    const activeSphereGeo = lodSphereGeos[tier];
    const activeCylGeo = lodCylGeos[tier];

    while (moleculeGroup.children.length > 0) {
      const child = moleculeGroup.children[0];
      moleculeGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.userData.disposeMat) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
        if (obj instanceof THREE.InstancedMesh) {
          obj.dispose();
        }
      });
    }
    api.clickTargets = [];
    lodTrackedSpheres.length = 0;
    lodTrackedCyls.length = 0;

    const isBondLine = renderStyle === 'bond-line';
    const isSpaceFill = renderStyle === 'space-filling';
    const nextLabels: ProjectedLabelSpec[] = [];

    const sphereSpecs: InstancedSphereSpec[] = [];
    const bondSpecs: InstancedCylinderSpec[] = [];
    const guideSpecs: InstancedCylinderSpec[] = [];

    const carbons = frame3D.carbons;

    // 1. Ring C-C bonds (6 crisp skeletal segments)
    const ringBondRadius = isSpaceFill ? 0.14 : isBondLine ? 0.086 : 0.105;
    const ringBondColor = isBondLine ? 0xe2e8f0 : 0xcbd5e1;
    for (let i = 0; i < 6; i++) {
      bondSpecs.push({
        start: carbons[i].position,
        end: carbons[(i + 1) % 6].position,
        radius: ringBondRadius,
        colorHex: ringBondColor,
      });
    }

    // 2. Ring Carbon Vertices + Selected Halo + Axial/Equatorial H & Extra Substituents
    for (const c of carbons) {
      const isSelected = c.index === selectedCarbonIdx;
      const cRad = isSpaceFill
        ? 0.72
        : isBondLine
          ? isSelected
            ? 0.22
            : 0.155
          : isSelected
            ? 0.34
            : 0.29;
      sphereSpecs.push({
        pos: c.position,
        radius: cRad,
        colorHex: isSelected ? 0x7c5cff : isBondLine ? 0x334155 : 0x475569,
      });

      if (isSelected) {
        const haloMat = new THREE.MeshStandardMaterial({
          color: 0xa78bfa,
          emissive: 0x7c5cff,
          emissiveIntensity: 0.58,
          roughness: 0.2,
          metalness: 0.1,
        });
        const halo = new THREE.Mesh(torusGeo, haloMat);
        halo.position.set(c.position.x, c.position.y, c.position.z);
        halo.rotation.x = Math.PI / 2;
        halo.scale.setScalar(isSpaceFill ? 1.8 : isBondLine ? 0.76 : 1.0);
        halo.userData.disposeMat = true;
        moleculeGroup.add(halo);
      }

      if (showCarbonNumbers) {
        nextLabels.push({
          id: `c-${c.index}`,
          text: isBondLine ? `${c.index + 1}` : `C${c.index + 1}`,
          world: {
            x: c.position.x,
            y: c.position.y + (isSpaceFill ? 0.84 : isBondLine ? 0.31 : 0.44),
            z: c.position.z,
          },
          kind: 'carbon',
          selected: isSelected,
        });
      }

      const renderBranch = (
        groupId: typeof c.upGroup,
        dir: Vec3,
        endPos: Vec3,
        role: 'axial' | 'equatorial',
        face: 'up' | 'down',
      ) => {
        const isSub = groupId !== 'H';
        const visible = isSub || (role === 'axial' ? showAxial : showEquatorial);
        if (!visible) return;

        const roleColor = role === 'axial' ? 0xfb7185 : 0x34d399;

        if (isBondLine) {
          if (!isSub) {
            bondSpecs.push({
              start: c.position,
              end: endPos,
              radius: 0.044,
              colorHex: roleColor,
            });
            sphereSpecs.push({
              pos: endPos,
              radius: 0.068,
              colorHex: roleColor,
            });
            nextLabels.push({
              id: `h-${c.index}-${role}`,
              text: role === 'axial' ? 'a' : 'e',
              world: {
                x: endPos.x + dir.x * 0.25,
                y: endPos.y + dir.y * 0.25,
                z: endPos.z + dir.z * 0.25,
              },
              kind: role === 'axial' ? 'h-axial' : 'h-eq',
            });
          } else {
            const subTip: Vec3 = {
              x: c.position.x + dir.x * 1.48,
              y: c.position.y + dir.y * 1.48,
              z: c.position.z + dir.z * 1.48,
            };
            bondSpecs.push({
              start: c.position,
              end: subTip,
              radius: 0.068,
              colorHex: face === 'up' ? 0xa78bfa : 0x38bdf8,
            });
            const groupMeta = CHAIR_GROUP_LIBRARY[groupId];
            const beadRad =
              groupId === 'tBu' ? 0.27 : groupId === 'Ph' || groupId === 'COOH' ? 0.23 : 0.19;
            sphereSpecs.push({
              pos: subTip,
              radius: beadRad,
              colorHex: roleColor,
            });
            nextLabels.push({
              id: `sub-${c.index}-${role}`,
              text: `${groupMeta.formula} (${role === 'axial' ? 'a' : 'e'})`,
              world: {
                x: subTip.x + dir.x * 0.42,
                y: subTip.y + dir.y * 0.42,
                z: subTip.z + dir.z * 0.42,
              },
              kind: role === 'axial' ? 'sub-axial' : 'sub-eq',
            });
          }
          return;
        }

        const subAtoms = buildSubstituent3DAtoms(groupId, c.position, dir);
        bondSpecs.push({
          start: c.position,
          end: subAtoms[0].position,
          radius: isSub ? 0.088 : 0.064,
          colorHex: roleColor,
        });

        for (let sIdx = 1; sIdx < subAtoms.length; sIdx++) {
          const sa = subAtoms[sIdx];
          if (sa.parentIndex >= 0 && sa.parentIndex < subAtoms.length) {
            bondSpecs.push({
              start: subAtoms[sa.parentIndex].position,
              end: sa.position,
              radius: 0.056,
              colorHex: 0x94a3b8,
            });
          }
        }
        if (groupId === 'Ph' && subAtoms.length >= 6) {
          bondSpecs.push({
            start: subAtoms[5].position,
            end: subAtoms[0].position,
            radius: 0.056,
            colorHex: 0x94a3b8,
          });
        }

        for (let sIdx = 0; sIdx < subAtoms.length; sIdx++) {
          const sa = subAtoms[sIdx];
          const vis = ELEMENT_VISUALS[sa.element];
          sphereSpecs.push({
            pos: sa.position,
            radius: isSpaceFill ? vis.vdwRadius : vis.ballRadius,
            colorHex: vis.color,
          });
        }

        const tip = subAtoms[0].position;
        if (isSub) {
          nextLabels.push({
            id: `sub-${c.index}-${role}`,
            text: `${CHAIR_GROUP_LIBRARY[groupId].formula} (${role === 'axial' ? 'a' : 'e'})`,
            world: {
              x: tip.x + dir.x * 0.44,
              y: tip.y + dir.y * 0.44,
              z: tip.z + dir.z * 0.44,
            },
            kind: role === 'axial' ? 'sub-axial' : 'sub-eq',
          });
        } else {
          nextLabels.push({
            id: `h-${c.index}-${role}`,
            text: role === 'axial' ? 'a' : 'e',
            world: {
              x: tip.x + dir.x * 0.34,
              y: tip.y + dir.y * 0.34,
              z: tip.z + dir.z * 0.34,
            },
            kind: role === 'axial' ? 'h-axial' : 'h-eq',
          });
        }
      };

      renderBranch(c.upGroup, c.upDir, c.upEnd, c.upRole, 'up');
      renderBranch(c.downGroup, c.downDir, c.downEnd, c.downRole, 'down');
    }

    // 3. 3D Stereochemical Interaction Guides (H-Bond, 1,3-Diaxial Clashes, Boat Flagpole)
    if (showDiaxialGuides) {
      const isNearChair1 = progress <= 22;
      const isNearChair2 = progress >= 78;
      const isNearBoat = progress >= 40 && progress <= 60;

      let renderedHBond = false;

      if (isNearChair1 && equilibrium.hasDiaxialHBondChair1) {
        const upDonors = [0, 2, 4].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].up].hBondDonor);
        const dnDonors = [1, 3, 5].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].down].hBondDonor);
        const pair =
          upDonors.length >= 2
            ? [carbons[upDonors[0]].upEnd, carbons[upDonors[1]].upEnd]
            : dnDonors.length >= 2
              ? [carbons[dnDonors[0]].downEnd, carbons[dnDonors[1]].downEnd]
              : null;
        if (pair) {
          pushDashedGuideSpecs(guideSpecs, pair[0], pair[1], 0x34d399, 7, 0.044, 0.22);
          nextLabels.push({
            id: 'hbond-callout',
            text: '1,3-Diaxial H-Bond (−13.0 kJ/mol)',
            world: {
              x: (pair[0].x + pair[1].x) / 2,
              y: (pair[0].y + pair[1].y) / 2 + 0.78,
              z: (pair[0].z + pair[1].z) / 2,
            },
            kind: 'callout-hbond',
          });
          renderedHBond = true;
        }
      } else if (isNearChair2 && equilibrium.hasDiaxialHBondChair2) {
        const upDonors = [1, 3, 5].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].up].hBondDonor);
        const dnDonors = [0, 2, 4].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].down].hBondDonor);
        const pair =
          upDonors.length >= 2
            ? [carbons[upDonors[0]].upEnd, carbons[upDonors[1]].upEnd]
            : dnDonors.length >= 2
              ? [carbons[dnDonors[0]].downEnd, carbons[dnDonors[1]].downEnd]
              : null;
        if (pair) {
          pushDashedGuideSpecs(guideSpecs, pair[0], pair[1], 0x34d399, 7, 0.044, 0.22);
          nextLabels.push({
            id: 'hbond-callout',
            text: '1,3-Diaxial H-Bond (−13.0 kJ/mol)',
            world: {
              x: (pair[0].x + pair[1].x) / 2,
              y: (pair[0].y + pair[1].y) / 2 + 0.78,
              z: (pair[0].z + pair[1].z) / 2,
            },
            kind: 'callout-hbond',
          });
          renderedHBond = true;
        }
      }

      if (!renderedHBond && showAxial && (isNearChair1 || isNearChair2)) {
        const upperAxialIndices = isNearChair1 ? [0, 2, 4] : [1, 3, 5];
        const lowerAxialIndices = isNearChair1 ? [1, 3, 5] : [0, 2, 4];

        const upperSubstituted = upperAxialIndices.find((i) => ring[i].up !== 'H');
        const lowerSubstituted = lowerAxialIndices.find((i) => ring[i].down !== 'H');

        if (upperSubstituted !== undefined) {
          const originEnd = carbons[upperSubstituted].upEnd;
          const peers = upperAxialIndices.filter((i) => i !== upperSubstituted);
          for (const peerIdx of peers) {
            pushDashedGuideSpecs(guideSpecs, originEnd, carbons[peerIdx].upEnd, 0xfbbf24, 6, 0.034, 0.18);
          }
          nextLabels.push({
            id: 'clash-upper',
            text: '1,3-Diaxial Clash',
            world: { x: -originEnd.x * 0.14, y: originEnd.y + 0.96, z: -originEnd.z * 0.14 },
            kind: 'callout-clash',
          });
        } else if (lowerSubstituted !== undefined) {
          const originEnd = carbons[lowerSubstituted].downEnd;
          const peers = lowerAxialIndices.filter((i) => i !== lowerSubstituted);
          for (const peerIdx of peers) {
            pushDashedGuideSpecs(guideSpecs, originEnd, carbons[peerIdx].downEnd, 0xfbbf24, 6, 0.034, -0.18);
          }
          nextLabels.push({
            id: 'clash-lower',
            text: '1,3-Diaxial Clash',
            world: { x: -originEnd.x * 0.14, y: originEnd.y - 0.96, z: -originEnd.z * 0.14 },
            kind: 'callout-clash',
          });
        }
      }

      if (isNearBoat) {
        const c1Tip = carbons[0].upEnd;
        const c4Tip = carbons[3].upEnd;
        pushDashedGuideSpecs(guideSpecs, c1Tip, c4Tip, 0xfb7185, 6, 0.044, 0.34);
        nextLabels.push({
          id: 'flagpole-callout',
          text: 'Flagpole H···H Repulsion',
          world: {
            x: (c1Tip.x + c4Tip.x) / 2,
            y: Math.max(c1Tip.y, c4Tip.y) + 0.62,
            z: (c1Tip.z + c4Tip.z) / 2,
          },
          kind: 'callout-flagpole',
        });
      }
    }

    // Emit 3 batched InstancedMeshes (Spheres + Bonds + Guides) + 1 invisible Hit InstancedMesh for C1-C6
    if (sphereSpecs.length > 0) {
      const sphereInstMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.28,
        metalness: 0.14,
      });
      const sphereInst = new THREE.InstancedMesh(activeSphereGeo, sphereInstMat, sphereSpecs.length);
      for (let i = 0; i < sphereSpecs.length; i++) {
        const s = sphereSpecs[i];
        _vA.set(s.pos.x, s.pos.y, s.pos.z);
        _scaleVec.setScalar(s.radius);
        _mat4.compose(_vA, _quatIdentity, _scaleVec);
        sphereInst.setMatrixAt(i, _mat4);
        sphereInst.setColorAt(i, _colorScratch.setHex(s.colorHex));
      }
      sphereInst.instanceMatrix.needsUpdate = true;
      if (sphereInst.instanceColor) sphereInst.instanceColor.needsUpdate = true;
      sphereInst.computeBoundingSphere();
      sphereInst.frustumCulled = false;
      sphereInst.userData.disposeMat = true;
      lodTrackedSpheres.push(sphereInst);
      moleculeGroup.add(sphereInst);
    }

    if (bondSpecs.length > 0) {
      const bondInstMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.26,
        metalness: 0.22,
      });
      const bondInst = buildInstancedCylinders(bondSpecs, activeCylGeo, bondInstMat);
      lodTrackedCyls.push(bondInst);
      moleculeGroup.add(bondInst);
    }

    if (guideSpecs.length > 0) {
      const guideInstMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x334155,
        emissiveIntensity: 0.45,
        roughness: 0.28,
        metalness: 0.1,
      });
      const guideInst = buildInstancedCylinders(guideSpecs, activeCylGeo, guideInstMat);
      lodTrackedCyls.push(guideInst);
      moleculeGroup.add(guideInst);
    }

    // 1 InstancedMesh for all 6 ring carbon tap targets
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const hitInst = new THREE.InstancedMesh(lodSphereGeos.low, hitMat, carbons.length);
    const carbonIndices: number[] = [];
    for (let i = 0; i < carbons.length; i++) {
      const c = carbons[i];
      _vA.set(c.position.x, c.position.y, c.position.z);
      _scaleVec.setScalar(isSpaceFill ? 0.72 : 0.44);
      _mat4.compose(_vA, _quatIdentity, _scaleVec);
      hitInst.setMatrixAt(i, _mat4);
      carbonIndices.push(c.index);
    }
    hitInst.instanceMatrix.needsUpdate = true;
    hitInst.computeBoundingSphere();
    hitInst.frustumCulled = false;
    hitInst.userData = { disposeMat: true, instanceCarbonIdx: carbonIndices };
    moleculeGroup.add(hitInst);
    api.clickTargets.push(hitInst);

    viewportContainerRef.current?.setAttribute('data-lod-tier', tier);
    labelsSpecRef.current = nextLabels;
    api.requestRender();
  }, [
    frame3D,
    ring,
    progress,
    selectedCarbonIdx,
    showAxial,
    showEquatorial,
    showDiaxialGuides,
    showCarbonNumbers,
    equilibrium,
    renderStyle,
  ]);

  const handleSelectCameraPreset = useCallback((id: ChairCameraPresetId) => {
    const preset = getChairCameraPreset(id);
    setActiveAngle(id);
    setAutoSpin(false);
    sceneApiRef.current?.setCameraGoal(preset.position, preset.target);
    triggerSensoryFeedback('atomSelect', { element: 'C' });
  }, []);

  const handleZoomIn = useCallback(() => {
    sceneApiRef.current?.nudgeZoom(0.8);
  }, []);

  const handleZoomOut = useCallback(() => {
    sceneApiRef.current?.nudgeZoom(1.25);
  }, []);

  const handleResetView = useCallback(() => {
    const preset = getChairCameraPreset('chair');
    setActiveAngle('chair');
    setHandMode('orbit');
    setAutoSpin(false);
    sceneApiRef.current?.setCameraGoal(preset.position, preset.target);
    triggerSensoryFeedback('stereoFlip');
  }, []);

  return (
    <div
      ref={viewportContainerRef}
      data-testid="chair-3d-viewport"
      data-camera-pose={cameraReadout}
      data-hand-mode={handMode}
      data-render-style={renderStyle}
      data-instanced="true"
      data-lod-tier="high"
      className="rounded-xl bg-[#090B16] border border-white/10 overflow-hidden flex flex-col"
    >
      {/* Top 3D Manipulation Bar: Hand Mode (Orbit / Move), Zoom Controls & Style */}
      <div className="px-3 py-2 border-b border-white/10 bg-[#0D1020] flex flex-wrap items-center justify-between gap-2">
        {/* Hand Interaction Mode (Orbit vs Move/Pan) */}
        <div
          role="group"
          aria-label="3D hand interaction mode"
          className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10"
        >
          <button
            type="button"
            data-testid="chair-hand-orbit"
            aria-pressed={handMode === 'orbit'}
            aria-label="Orbit mode: drag to rotate 3D chair"
            onClick={() => setHandMode('orbit')}
            style={
              handMode === 'orbit'
                ? {
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }
                : undefined
            }
            className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              handMode === 'orbit' ? '' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Orbit className="w-3.5 h-3.5 shrink-0" />
            <span>Orbit</span>
          </button>
          <button
            type="button"
            data-testid="chair-hand-pan"
            aria-pressed={handMode === 'pan'}
            aria-label="Move mode: drag with hand to pan 3D chair"
            onClick={() => setHandMode('pan')}
            style={
              handMode === 'pan'
                ? {
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }
                : undefined
            }
            className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              handMode === 'pan' ? '' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Hand className="w-3.5 h-3.5 shrink-0" />
            <span>Move</span>
          </button>
        </div>

        {/* Zoom Out / Readout / Zoom In / Spin / Style / Reset */}
        <div className="flex flex-wrap items-center gap-1">
          <div
            role="group"
            aria-label="3D zoom controls"
            className="flex items-center rounded-lg bg-white/5 border border-white/10 p-0.5"
          >
            <button
              type="button"
              data-testid="chair-zoom-out"
              aria-label="Zoom out 3D cyclohexane model"
              onClick={handleZoomOut}
              className="w-7 h-7 rounded-md text-slate-200 hover:bg-white/10 inline-flex items-center justify-center cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span
              data-testid="chair-zoom-readout"
              className="px-1.5 text-[11px] font-mono-tabular font-semibold text-slate-200 min-w-[3.2rem] text-center"
            >
              {zoomPct}%
            </span>
            <button
              type="button"
              data-testid="chair-zoom-in"
              aria-label="Zoom in 3D cyclohexane model"
              onClick={handleZoomIn}
              className="w-7 h-7 rounded-md text-slate-200 hover:bg-white/10 inline-flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            role="group"
            data-testid="chair-style-toggle"
            aria-label="3D chair representation style"
            className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10"
          >
            {(
              [
                { id: 'bond-line', label: 'Bond-Line' },
                { id: 'ball-and-stick', label: 'Ball & Stick' },
                { id: 'space-filling', label: 'Space-Fill' },
              ] as const
            ).map((opt) => {
              const active = renderStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`chair-style-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => setRenderStyle(opt.id)}
                  className={`h-7 px-2 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                      : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="chair-autospin-toggle"
            aria-pressed={autoSpin}
            aria-label={autoSpin ? 'Stop 3D auto-rotation' : 'Auto-rotate 3D chair'}
            onClick={() => setAutoSpin((v) => !v)}
            className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
              autoSpin
                ? 'bg-violet-500/25 border-violet-400/60 text-violet-200'
                : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
            }`}
            title={autoSpin ? 'Stop turntable spin' : 'Turntable spin'}
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-testid="chair-reset-view"
            aria-label="Reset 3D camera angle, zoom, and position"
            onClick={handleResetView}
            className="h-8 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            title="Reset 3D view (or double-click canvas)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D WebGL Stage (100% Unobstructed Center) */}
      <div
        className={`relative w-full h-[310px] sm:h-[360px] select-none touch-none overflow-hidden ${
          handMode === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-move'
        }`}
        aria-label={`Interactive 3D cyclohexane model in ${conformerName} conformation. Drag to ${
          handMode === 'pan' ? 'move' : 'rotate'
        }, pinch or scroll to zoom, tap any carbon C1 through C6 to edit.`}
      >
        {/* Dedicated empty WebGL canvas mount */}
        <div ref={canvasMountRef} className="w-full h-full touch-none" />

        {/* Projected 3D Labels Overlay (zero pointer interception) */}
        <div
          ref={labelsLayerRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
        />

        {/* WebGL Fallback if context lost */}
        {webglLost && (
          <div className="absolute inset-0 bg-[#090B16]/95 flex flex-col items-center justify-center p-4 text-center gap-2">
            <p className="text-sm font-semibold text-white">3D WebGL view paused</p>
            <p className="text-xs text-slate-400 max-w-xs">
              Click Reset View or reload to restore interactive 3D rendering.
            </p>
            <button
              type="button"
              onClick={handleResetView}
              className="h-8 px-3 rounded-lg bg-[#7C5CFF] text-white text-xs font-semibold cursor-pointer"
            >
              Restore 3D View
            </button>
          </div>
        )}
      </div>

      {/* Bottom Camera Angle Bar + Legend + Gesture Hint */}
      <div className="px-3 py-2 border-t border-white/10 bg-[#0D1020] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="3D viewing angle presets"
            className="flex flex-wrap items-center gap-1"
          >
            <span className="text-[11px] font-medium text-slate-400 mr-1">Angle:</span>
            {CHAIR_CAMERA_PRESETS.map((preset) => {
              const isCurrent = activeAngle === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`chair-angle-${preset.id}`}
                  aria-pressed={isCurrent}
                  title={preset.description}
                  onClick={() => handleSelectCameraPreset(preset.id)}
                  style={
                    isCurrent
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                          borderColor: 'var(--accent-primary)',
                        }
                      : undefined
                  }
                  className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                    isCurrent
                      ? ''
                      : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-tabular text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FB7185] inline-block" />
              Axial (a)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] inline-block" />
              Equatorial (e)
            </span>
            <span className="text-[#C4B5FD]">UP stays UP on flip</span>
          </div>
        </div>
        <p className="text-[10.5px] text-slate-400 leading-snug">
          {handMode === 'pan'
            ? 'Move mode active: drag with one hand to reposition · pinch or scroll to zoom · right-drag to rotate.'
            : 'Orbit mode active: drag 360° to rotate · pinch or scroll to zoom · switch to Move (or 2-finger/right-drag) to pan.'}
        </p>
      </div>
    </div>
  );
};
