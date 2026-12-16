import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Atom3D, Molecule3D, ViewPlanePreset } from '../types/chemistry';
import { getAtomRadius, getCpkColor } from '../chemistry/elements';
import { bondKey, computeBondLineMetadata } from '../chemistry/condensedFormula';
import {
  computeArCameraRig,
  projectScreenTapToDeskPlane,
  type ArOrbitalMode,
} from '../chemistry/arProjection';
import { sampleBalloonOrbitalProfile } from '../chemistry/orbitalProfile';
import type { CameraSyncPose, StereoCameraSyncBus } from '../chemistry/cameraSyncBus';
import {
  MOLECULAR_LOD_SPECS,
  selectMolecularLodTier,
  type MolecularLodTier,
} from '../chemistry/renderPipeline3D';
import { analyzeMolecularEffects3D } from '../chemistry/molecularEffects3D';
import { analyzeMoleculeVsepr3D } from '../chemistry/vsepr3D';
import { analyzeMoleculeSymmetry3D } from '../chemistry/symmetry3D';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

export interface SelectedBondInfo {
  fromId: number;
  toId: number;
  order: 1 | 2 | 3;
  stereo?: 'NONE' | 'WEDGE' | 'DASH';
  fromElement: string;
  toElement: string;
}

export type MolecularRenderStyle = 'ball-and-stick' | 'bond-line' | 'space-filling';

export interface ArViewportConfig {
  enabled: boolean;
  placed: boolean;
  offsetX: number;
  offsetZ: number;
  scale: number;
  elevation: number;
  deskTiltDeg: number;
  rotationYDeg: number;
  orbitalMode: ArOrbitalMode;
  repositionMode?: boolean;
  onTapDesk?: (offsetX: number, offsetZ: number) => void;
}

export type SyncedCameraPose = CameraSyncPose;

export interface GhostOverlayConfig {
  molecule: Molecule3D;
  /** 0 = fully superimposed at origin, 1 = separated side-by-side */
  separationFactor: number;
  showMirrorPlane?: boolean;
}

export interface PointerSelectModifiers {
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

export interface MolecularViewport3DProps {
  molecule: Molecule3D;
  renderStyle?: MolecularRenderStyle;
  selectedAtomId?: number | null;
  selectedAtomIds?: number[];
  onSelectAtom?: (atomId: number | null, modifiers?: PointerSelectModifiers) => void;
  onSelectBond?: (bond: SelectedBondInfo | null) => void;
  onDropBuilderPiece?: (pieceId: string, targetAtomId: number | null) => void;
  viewPlane?: ViewPlanePreset;
  resetTrigger?: number;
  showOrbitals?: boolean;
  orbitalMode?: ArOrbitalMode;
  showHybridPlanes?: boolean;
  showChiral?: boolean;
  showSymmetry?: boolean;
  showHydrogens?: boolean;
  showEffects?: boolean;
  showVsepr?: boolean;
  rulerAtomIds?: number[];
  mirrorOverlay?: {
    enabled: boolean;
    superimposeFactor: number; // 0 = side-by-side reflection, 1 = superimposed at origin
  };
  ghostOverlay?: GhostOverlayConfig | null;
  cameraSync?: SyncedCameraPose | null;
  cameraSyncBus?: StereoCameraSyncBus | null;
  cameraSyncId?: string;
  mirrorCameraX?: boolean;
  onCameraChange?: (pose: Omit<SyncedCameraPose, 'version'>) => void;
  arConfig?: ArViewportConfig;
  canvasExportRef?: React.MutableRefObject<(() => HTMLCanvasElement | null) | null>;
  compact?: boolean;
  testId?: string;
}

// Reusable module-scope scratch vectors to avoid GC inside render loop
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vOrtho1 = new THREE.Vector3();
const _vOrtho2 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _quatIdentity = new THREE.Quaternion();
const _proj = new THREE.Vector3();
const _originZero = new THREE.Vector3(0, 0, 0);
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3();
const _colorScratch = new THREE.Color();

// Refined high-tech CPK palette (rich graphite carbon + lustrous studio hues)
const STUDIO_CPK_OVERRIDES: Record<string, string> = {
  C: '#475569',
  H: '#F1F5F9',
  O: '#F43F5E',
  N: '#38BDF8',
  Cl: '#22C55E',
  Br: '#F59E0B',
  F: '#A3E635',
  I: '#C084FC',
  S: '#FACC15',
  P: '#FB923C',
  B: '#F472B6',
  Pt: '#E2E8F0',
};

function getStudioElementColor(element: string): string {
  return STUDIO_CPK_OVERRIDES[element] ?? getCpkColor(element);
}

function getBondLineBadgeTone(element: string): { text: string; border: string } {
  switch (element) {
    case 'O':
      return { text: '#FDA4AF', border: '#F43F5E' };
    case 'N':
      return { text: '#7DD3FC', border: '#38BDF8' };
    case 'Cl':
      return { text: '#86EFAC', border: '#22C55E' };
    case 'Br':
      return { text: '#FCD34D', border: '#F59E0B' };
    case 'F':
      return { text: '#D9F99D', border: '#84CC16' };
    case 'I':
      return { text: '#E9D5FF', border: '#C084FC' };
    case 'S':
      return { text: '#FEF08A', border: '#EAB308' };
    default:
      return { text: '#F8FAFC', border: '#94A3B8' };
  }
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Sculptural, minimal elongated-balloon LatheGeometry with a rounded hemispherical dome crown
 * and smooth tapered nucleus pinch — zero pointed flame-like tips.
 */
function createBalloonOrbitalGeometry(
  length: number,
  maxRadius: number,
  radialSegments = 32,
): THREE.LatheGeometry {
  const profile = sampleBalloonOrbitalProfile(length, maxRadius, 28);
  const points = profile.map((p) => new THREE.Vector2(p.radius, p.y));
  const geo = new THREE.LatheGeometry(points, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural soft radial contact-shadow texture for the optical spectroscopy stage floor.
 */
function createContactGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(0.45, 'rgba(124, 92, 255, 0.10)');
    grad.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft dark translucent contact shadow disc so AR-projected molecules feel physically grounded on a real desk.
 */
function createArContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
    grad.addColorStop(0.5, 'rgba(2, 6, 23, 0.28)');
    grad.addColorStop(0.8, 'rgba(56, 189, 248, 0.08)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeCameraPositionForPlane(
  plane: ViewPlanePreset,
  distance: number,
): { pos: THREE.Vector3; up: THREE.Vector3 } {
  switch (plane) {
    case 'XY':
      return {
        pos: new THREE.Vector3(0, 0, distance),
        up: new THREE.Vector3(0, 1, 0),
      };
    case 'XZ':
      return {
        pos: new THREE.Vector3(0, distance, 0.02),
        up: new THREE.Vector3(0, 0, -1),
      };
    case 'YZ':
      return {
        pos: new THREE.Vector3(distance, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
      };
    case 'FREE':
    default: {
      const rotX = 0.32;
      const rotY = 0.52;
      const y = distance * Math.sin(rotX);
      const horiz = distance * Math.cos(rotX);
      const x = horiz * Math.sin(rotY);
      const z = horiz * Math.cos(rotY);
      return {
        pos: new THREE.Vector3(x, y, z),
        up: new THREE.Vector3(0, 1, 0),
      };
    }
  }
}

interface ProjectedLabel {
  id: string;
  text: string;
  kind:
    | 'R'
    | 'S'
    | 'CIP'
    | 'HETERO'
    | 'HBOND'
    | 'COORD'
    | 'BANANA'
    | 'CLASH'
    | 'LOCK'
    | 'VSEPR_LP'
    | 'VSEPR_LPLP'
    | 'VSEPR_LPBP'
    | 'SYM_POS'
    | 'SYM_COS'
    | 'SYM_AOS';
  element?: string;
  x: number;
  y: number;
}

export const MolecularViewport3D: React.FC<MolecularViewport3DProps> = ({
  molecule,
  renderStyle = 'ball-and-stick',
  selectedAtomId = null,
  selectedAtomIds,
  onSelectAtom,
  onSelectBond,
  onDropBuilderPiece,
  viewPlane = 'FREE',
  resetTrigger = 0,
  showOrbitals = true,
  orbitalMode,
  showHybridPlanes = false,
  showChiral = true,
  showSymmetry = false,
  showHydrogens = true,
  showEffects = true,
  showVsepr = false,
  rulerAtomIds = [],
  mirrorOverlay,
  ghostOverlay = null,
  cameraSync = null,
  cameraSyncBus = null,
  cameraSyncId = 'viewport',
  mirrorCameraX = false,
  onCameraChange,
  arConfig,
  canvasExportRef,
  compact = false,
  testId = 'molecular-viewport-3d',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsContainerRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const vseprSummaryCounts = React.useMemo(() => {
    if (!showVsepr || mirrorOverlay?.enabled || ghostOverlay || renderStyle === 'space-filling') {
      return { active: false, lonePairCount: 0 };
    }
    const rep = analyzeMoleculeVsepr3D(molecule, selectedAtomId);
    return {
      active: rep.lonePairs.length > 0 || rep.bondClouds.length > 0,
      lonePairCount: rep.lonePairs.length,
    };
  }, [showVsepr, mirrorOverlay?.enabled, ghostOverlay, renderStyle, molecule, selectedAtomId]);

  const symmetrySummaryReport = React.useMemo(
    () => analyzeMoleculeSymmetry3D(molecule),
    [molecule],
  );

  const callbacksRef = useRef({
    onSelectAtom,
    onSelectBond,
    onDropBuilderPiece,
    onTapDesk: arConfig?.onTapDesk,
    onCameraChange,
  });
  callbacksRef.current = {
    onSelectAtom,
    onSelectBond,
    onDropBuilderPiece,
    onTapDesk: arConfig?.onTapDesk,
    onCameraChange,
  };

  const propsRef = useRef({
    molecule,
    renderStyle,
    selectedAtomId,
    selectedAtomIds,
    showOrbitals,
    orbitalMode,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    showEffects,
    showVsepr,
    rulerAtomIds,
    mirrorOverlay,
    ghostOverlay,
    cameraSyncBus,
    cameraSyncId,
    mirrorCameraX,
    arConfig,
    compact,
    symmetrySummaryReport,
  });
  propsRef.current = {
    molecule,
    renderStyle,
    selectedAtomId,
    selectedAtomIds,
    showOrbitals,
    orbitalMode,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    showEffects,
    showVsepr,
    rulerAtomIds,
    mirrorOverlay,
    ghostOverlay,
    cameraSyncBus,
    cameraSyncId,
    mirrorCameraX,
    arConfig,
    compact,
    symmetrySummaryReport,
  };

  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    moleculeGroup: THREE.Group;
    atomMeshes: THREE.Mesh[];
    requestRender: () => void;
    animateToPlane: (plane: ViewPlanePreset) => void;
    applyExternalCamera: (pose: SyncedCameraPose) => void;
    rebuildScene: () => void;
    isSoftwareGl: boolean;
  } | null>(null);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const initialAr = Boolean(propsRef.current.arConfig?.enabled);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
        preserveDrawingBuffer: initialAr,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const isTouchDevice =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    const dprCap = propsRef.current.compact || isTouchDevice ? 1.5 : 2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialAr ? 1.22 : 1.14;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap),
    );
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(initialAr ? 0x000000 : 0x050814, initialAr ? 0 : 1);

    const width = Math.max(mount.clientWidth, 300);
    const height = Math.max(mount.clientHeight, 240);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = initialAr ? null : new THREE.Color(0x050814);
    scene.fog = initialAr ? null : new THREE.FogExp2(0x050814, 0.018);

    // Studio IBL environment map for lustrous PBR surfaces
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // High-Tech 4-Light Laboratory Studio Rig (warm key + cool sky/obsidian fill + electric cyan rim + violet under-bounce)
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x0b1024, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.0);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-7, 4, -7);
    scene.add(rimLight);

    const underFill = new THREE.DirectionalLight(0x818cf8, 0.55);
    underFill.position.set(3, -6, -4);
    scene.add(underFill);

    // Precision High-Tech Optical Spectroscopy Stage Floor (disjoint Y offsets >= 0.02 to prevent Z-fighting)
    const stageGroup = new THREE.Group();
    stageGroup.position.y = -3.1;

    const glowTex = createContactGlowTexture();
    const glowDiscGeo = new THREE.CircleGeometry(4.4, 48);
    glowDiscGeo.rotateX(-Math.PI / 2);
    const glowDiscMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
    });
    const glowDisc = new THREE.Mesh(glowDiscGeo, glowDiscMat);
    glowDisc.position.y = 0.025;
    stageGroup.add(glowDisc);

    const outerRingGeo = new THREE.RingGeometry(4.1, 4.135, 72);
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    stageGroup.add(new THREE.Mesh(outerRingGeo, outerRingMat));

    const midRingGeo = new THREE.RingGeometry(2.55, 2.575, 64);
    midRingGeo.rotateX(-Math.PI / 2);
    const accentRingMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    stageGroup.add(new THREE.Mesh(midRingGeo, accentRingMat));

    const innerRingGeo = new THREE.RingGeometry(1.15, 1.175, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    stageGroup.add(new THREE.Mesh(innerRingGeo, accentRingMat));

    // Precision angular tick marks around the optical stage
    const tickPositions: number[] = [];
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const r0 = deg % 90 === 0 ? 3.85 : 3.98;
      const r1 = 4.24;
      tickPositions.push(
        Math.cos(rad) * r0,
        0.005,
        Math.sin(rad) * r0,
        Math.cos(rad) * r1,
        0.005,
        Math.sin(rad) * r1,
      );
    }
    const ticksGeo = new THREE.BufferGeometry();
    ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));
    const ticksMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    stageGroup.add(new THREE.LineSegments(ticksGeo, ticksMat));

    const axisLineMat = new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.36,
    });
    const xLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.1, 0, 0),
      new THREE.Vector3(4.1, 0, 0),
    ]);
    const zLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -4.1),
      new THREE.Vector3(0, 0, 4.1),
    ]);
    stageGroup.add(new THREE.Line(xLineGeo, axisLineMat));
    stageGroup.add(new THREE.Line(zLineGeo, axisLineMat));
    stageGroup.visible = !initialAr;
    scene.add(stageGroup);

    // Grounded AR Desk Surface Projection Anchor (y = 0 plane with contact shadow, surface lock rings & calibration brackets)
    const arDeskGroup = new THREE.Group();
    arDeskGroup.visible = initialAr;

    const arShadowTex = createArContactShadowTexture();
    const arShadowGeo = new THREE.CircleGeometry(2.65, 48);
    arShadowGeo.rotateX(-Math.PI / 2);
    const arShadowMat = new THREE.MeshBasicMaterial({
      map: arShadowTex,
      transparent: true,
      depthWrite: false,
    });
    const arShadowMesh = new THREE.Mesh(arShadowGeo, arShadowMat);
    arShadowMesh.position.y = 0.012;
    arDeskGroup.add(arShadowMesh);

    const arOuterRingGeo = new THREE.RingGeometry(2.22, 2.28, 72);
    arOuterRingGeo.rotateX(-Math.PI / 2);
    const arRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arOuterRing = new THREE.Mesh(arOuterRingGeo, arRingMat);
    arOuterRing.position.y = 0.028;
    arDeskGroup.add(arOuterRing);

    const arInnerRingGeo = new THREE.RingGeometry(1.18, 1.22, 56);
    arInnerRingGeo.rotateX(-Math.PI / 2);
    const arInnerRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arInnerRing = new THREE.Mesh(arInnerRingGeo, arInnerRingMat);
    arInnerRing.position.y = 0.026;
    arDeskGroup.add(arInnerRing);

    // Subtle AR surface perspective calibration grid + 4 precision corner brackets on y = 0.02
    const arGridPts: number[] = [];
    const gridExtent = 3.2;
    const gridStep = 0.8;
    for (let g = -gridExtent; g <= gridExtent + 0.001; g += gridStep) {
      arGridPts.push(g, 0.02, -gridExtent, g, 0.02, gridExtent);
      arGridPts.push(-gridExtent, 0.02, g, gridExtent, 0.02, g);
    }
    const arGridGeo = new THREE.BufferGeometry();
    arGridGeo.setAttribute('position', new THREE.Float32BufferAttribute(arGridPts, 3));
    const arGridMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    arDeskGroup.add(new THREE.LineSegments(arGridGeo, arGridMat));

    const bracketPts: number[] = [];
    const bR = 2.65;
    const bLen = 0.52;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        bracketPts.push(sx * bR, 0.032, sz * bR, sx * (bR - bLen), 0.032, sz * bR);
        bracketPts.push(sx * bR, 0.032, sz * bR, sx * bR, 0.032, sz * (bR - bLen));
      }
    }
    const arBracketGeo = new THREE.BufferGeometry();
    arBracketGeo.setAttribute('position', new THREE.Float32BufferAttribute(bracketPts, 3));
    const arBracketMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
    });
    arDeskGroup.add(new THREE.LineSegments(arBracketGeo, arBracketMat));

    // Subtle vertical depth tether from desk anchor up toward hovering molecule
    const arPlumbGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.03, 0),
      new THREE.Vector3(0, 1.0, 0),
    ]);
    const arPlumbMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
    });
    const arPlumbLine = new THREE.Line(arPlumbGeo, arPlumbMat);
    arDeskGroup.add(arPlumbLine);
    scene.add(arDeskGroup);

    const initialAspect = width / height;
    const computeResponsiveFov = (aspect: number) =>
      aspect < 1 ? Math.min(58, 40 / Math.max(aspect, 0.68)) : 40;
    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(initialAspect),
      initialAspect,
      0.1,
      150,
    );
    const initialCam = computeCameraPositionForPlane('FREE', 8.4);
    camera.position.copy(initialCam.pos);
    camera.up.copy(initialCam.up);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.18;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 2.4;
    controls.maxDistance = 28;
    controls.rotateSpeed = 1.0;
    controls.zoomSpeed = 1.15;
    controls.panSpeed = 1.0;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 0, 0);

    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);

    // 3-Tier Dynamic LOD shared geometry pools (swapped in O(1) on zoom / drag / atom count)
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
    const lodConeGeos: Record<MolecularLodTier, THREE.ConeGeometry> = {
      high: new THREE.ConeGeometry(1, 1, MOLECULAR_LOD_SPECS.high.coneRadialSegments),
      medium: new THREE.ConeGeometry(1, 1, MOLECULAR_LOD_SPECS.medium.coneRadialSegments),
      low: new THREE.ConeGeometry(1, 1, MOLECULAR_LOD_SPECS.low.coneRadialSegments),
    };
    const wedgeGeo = new THREE.CylinderGeometry(0.165, 0.048, 1, 12);
    const collarGeo = new THREE.TorusGeometry(0.095, 0.015, 7, 16);
    collarGeo.rotateX(Math.PI / 2);
    const pBalloonGeo = createBalloonOrbitalGeometry(1.36, 0.44, isSoftwareGl ? 22 : 32);
    const hybridBalloonGeo = createBalloonOrbitalGeometry(0.98, 0.27, isSoftwareGl ? 20 : 28);
    const lpBalloonGeo = createBalloonOrbitalGeometry(1.38, 0.54, isSoftwareGl ? 20 : 28);
    const bondCloudGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 12 : 18, isSoftwareGl ? 10 : 14);
    const haloRingGeo = new THREE.TorusGeometry(0.68, 0.042, 10, 30);
    const chiralRingGeo = new THREE.TorusGeometry(0.58, 0.032, 9, 28);

    const sharedGeos = new Set<THREE.BufferGeometry>([
      lodSphereGeos.high,
      lodSphereGeos.medium,
      lodSphereGeos.low,
      lodCylGeos.high,
      lodCylGeos.medium,
      lodCylGeos.low,
      lodConeGeos.high,
      lodConeGeos.medium,
      lodConeGeos.low,
      wedgeGeo,
      collarGeo,
      pBalloonGeo,
      hybridBalloonGeo,
      lpBalloonGeo,
      bondCloudGeo,
      haloRingGeo,
      chiralRingGeo,
    ]);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let currentLodTier: MolecularLodTier = isSoftwareGl ? 'medium' : 'high';
    const lodTrackedSpheres: THREE.Mesh[] = [];
    const lodTrackedCyls: THREE.Mesh[] = [];
    const lodTrackedCones: THREE.Mesh[] = [];

    interface LpAnimRecord {
      ox: number;
      oy: number;
      oz: number;
      dx: number;
      dy: number;
      dz: number;
      p1x: number;
      p1y: number;
      p1z: number;
      p2x: number;
      p2y: number;
      p2z: number;
      phase: number;
      widthScale: number;
      lengthScale: number;
    }

    interface BondCloudAnimRecord {
      mx: number;
      my: number;
      mz: number;
      dx: number;
      dy: number;
      dz: number;
      length: number;
      radius: number;
      phase: number;
    }

    interface RepArcAnimRecord {
      ox: number;
      oy: number;
      oz: number;
      mx: number;
      my: number;
      mz: number;
      tx: number;
      ty: number;
      tz: number;
      segLen: number;
      radius: number;
      arcRadius: number;
      phase: number;
      waveIdx: number;
    }

    interface RepVectorAnimRecord {
      ox: number;
      oy: number;
      oz: number;
      bx: number;
      by: number;
      bz: number;
      ux: number;
      uy: number;
      uz: number;
      scaleA: number;
      scaleB: number;
      phase: number;
    }

    const vseprAnim = {
      hasAnimatedItems: false,
      lpOuterInst: null as THREE.InstancedMesh | null,
      lpInnerInst: null as THREE.InstancedMesh | null,
      lpDotsInst: null as THREE.InstancedMesh | null,
      bondCloudInst: null as THREE.InstancedMesh | null,
      repArcInst: null as THREE.InstancedMesh | null,
      repShaftInst: null as THREE.InstancedMesh | null,
      repArrowInst: null as THREE.InstancedMesh | null,
      lpRecords: [] as LpAnimRecord[],
      bondCloudRecords: [] as BondCloudAnimRecord[],
      repArcRecords: [] as RepArcAnimRecord[],
      repShaftRecords: [] as RepVectorAnimRecord[],
      repArrowRecords: [] as RepVectorAnimRecord[],
    };

    const resetVseprAnim = () => {
      vseprAnim.hasAnimatedItems = false;
      vseprAnim.lpOuterInst = null;
      vseprAnim.lpInnerInst = null;
      vseprAnim.lpDotsInst = null;
      vseprAnim.bondCloudInst = null;
      vseprAnim.repArcInst = null;
      vseprAnim.repShaftInst = null;
      vseprAnim.repArrowInst = null;
      vseprAnim.lpRecords.length = 0;
      vseprAnim.bondCloudRecords.length = 0;
      vseprAnim.repArcRecords.length = 0;
      vseprAnim.repShaftRecords.length = 0;
      vseprAnim.repArrowRecords.length = 0;
    };

    const updateVseprAnimation = (tSec: number) => {
      if (!vseprAnim.hasAnimatedItems) return;

      if (vseprAnim.lpOuterInst && vseprAnim.lpInnerInst && vseprAnim.lpDotsInst) {
        const recs = vseprAnim.lpRecords;
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i];
          const s = Math.sin(tSec * 2.5 + r.phase);
          const sway = Math.sin(tSec * 1.65 + r.phase * 1.3) * 0.042;
          _vDir.set(r.dx + r.p1x * sway, r.dy + r.p1y * sway, r.dz + r.p1z * sway).normalize();
          _quat.setFromUnitVectors(_vUp, _vDir);
          _vA.set(r.ox + _vDir.x * 0.06, r.oy + _vDir.y * 0.06, r.oz + _vDir.z * 0.06);

          const wS = r.widthScale * (1 + 0.09 * s);
          const lS = r.lengthScale * (1 + 0.065 * s);
          _scaleVec.set(wS, lS, wS);
          _mat4.compose(_vA, _quat, _scaleVec);
          vseprAnim.lpOuterInst.setMatrixAt(i, _mat4);

          _scaleVec.set(wS * 0.56, lS * 0.58, wS * 0.56);
          _mat4.compose(_vA, _quat, _scaleVec);
          vseprAnim.lpInnerInst.setMatrixAt(i, _mat4);

          const orbAng = tSec * 2.2 + r.phase;
          const cA = Math.cos(orbAng);
          const sA = Math.sin(orbAng);
          const distAlong = 0.88 * lS;
          const sep = 0.145 * wS;
          _vOrtho1.set(
            r.p1x * cA + r.p2x * sA,
            r.p1y * cA + r.p2y * sA,
            r.p1z * cA + r.p2z * sA,
          );

          _scaleVec.setScalar(0.068 + 0.009 * s);
          _vB.set(
            r.ox + _vDir.x * distAlong + _vOrtho1.x * sep,
            r.oy + _vDir.y * distAlong + _vOrtho1.y * sep,
            r.oz + _vDir.z * distAlong + _vOrtho1.z * sep,
          );
          _mat4.compose(_vB, _quatIdentity, _scaleVec);
          vseprAnim.lpDotsInst.setMatrixAt(i * 2, _mat4);

          _vC.set(
            r.ox + _vDir.x * distAlong - _vOrtho1.x * sep,
            r.oy + _vDir.y * distAlong - _vOrtho1.y * sep,
            r.oz + _vDir.z * distAlong - _vOrtho1.z * sep,
          );
          _mat4.compose(_vC, _quatIdentity, _scaleVec);
          vseprAnim.lpDotsInst.setMatrixAt(i * 2 + 1, _mat4);
        }
        vseprAnim.lpOuterInst.instanceMatrix.needsUpdate = true;
        vseprAnim.lpInnerInst.instanceMatrix.needsUpdate = true;
        vseprAnim.lpDotsInst.instanceMatrix.needsUpdate = true;
      }

      if (vseprAnim.bondCloudInst) {
        const recs = vseprAnim.bondCloudRecords;
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i];
          const s = Math.sin(tSec * 2.5 + r.phase + Math.PI);
          _vA.set(r.mx, r.my, r.mz);
          _vDir.set(r.dx, r.dy, r.dz);
          _quat.setFromUnitVectors(_vUp, _vDir);
          _scaleVec.set(
            r.radius * (1 + 0.085 * s),
            r.length * 0.34 * (1 + 0.04 * s),
            r.radius * (1 + 0.085 * s),
          );
          _mat4.compose(_vA, _quat, _scaleVec);
          vseprAnim.bondCloudInst.setMatrixAt(i, _mat4);
        }
        vseprAnim.bondCloudInst.instanceMatrix.needsUpdate = true;
      }

      if (vseprAnim.repArcInst) {
        const recs = vseprAnim.repArcRecords;
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i];
          const wave = 0.5 + 0.5 * Math.sin(tSec * 4.4 + r.phase - r.waveIdx * 0.72);
          const radOffset = r.arcRadius + 0.055 * wave;
          _vA.set(r.ox + r.mx * radOffset, r.oy + r.my * radOffset, r.oz + r.mz * radOffset);
          _vDir.set(r.tx, r.ty, r.tz);
          _quat.setFromUnitVectors(_vUp, _vDir);
          const thk = r.radius * (0.9 + 0.36 * wave);
          _scaleVec.set(thk, r.segLen, thk);
          _mat4.compose(_vA, _quat, _scaleVec);
          vseprAnim.repArcInst.setMatrixAt(i, _mat4);
        }
        vseprAnim.repArcInst.instanceMatrix.needsUpdate = true;
      }

      if (vseprAnim.repShaftInst) {
        const recs = vseprAnim.repShaftRecords;
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i];
          const surge = 0.5 + 0.5 * Math.sin(tSec * 4.2 + r.phase);
          const slide = 0.045 * surge;
          _vA.set(
            r.ox + r.bx + r.ux * slide,
            r.oy + r.by + r.uy * slide,
            r.oz + r.bz + r.uz * slide,
          );
          _vDir.set(r.ux, r.uy, r.uz);
          _quat.setFromUnitVectors(_vUp, _vDir);
          _scaleVec.set(r.scaleA, r.scaleB * (0.92 + 0.18 * surge), r.scaleA);
          _mat4.compose(_vA, _quat, _scaleVec);
          vseprAnim.repShaftInst.setMatrixAt(i, _mat4);
        }
        vseprAnim.repShaftInst.instanceMatrix.needsUpdate = true;
      }

      if (vseprAnim.repArrowInst) {
        const recs = vseprAnim.repArrowRecords;
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i];
          const surge = 0.5 + 0.5 * Math.sin(tSec * 4.2 + r.phase);
          const slide = 0.08 * surge;
          _vA.set(
            r.ox + r.bx + r.ux * slide,
            r.oy + r.by + r.uy * slide,
            r.oz + r.bz + r.uz * slide,
          );
          _vDir.set(r.ux, r.uy, r.uz);
          _quat.setFromUnitVectors(_vUp, _vDir);
          const tip = r.scaleA * (0.94 + 0.16 * surge);
          _scaleVec.set(tip, r.scaleB * (0.94 + 0.16 * surge), tip);
          _mat4.compose(_vA, _quat, _scaleVec);
          vseprAnim.repArrowInst.setMatrixAt(i, _mat4);
        }
        vseprAnim.repArrowInst.instanceMatrix.needsUpdate = true;
      }
    };

    const syncDynamicLod = (isInteracting: boolean) => {
      const dist = camera.position.distanceTo(controls.target);
      const nextTier = selectMolecularLodTier({
        cameraDistance: dist,
        atomCount: propsRef.current.molecule.atoms.length,
        isInteracting,
        isSoftwareGl,
        compact: propsRef.current.compact,
      });
      if (nextTier !== currentLodTier) {
        currentLodTier = nextTier;
        const sGeo = lodSphereGeos[nextTier];
        const cGeo = lodCylGeos[nextTier];
        const kGeo = lodConeGeos[nextTier];
        for (const m of lodTrackedSpheres) m.geometry = sGeo;
        for (const m of lodTrackedCyls) m.geometry = cGeo;
        for (const m of lodTrackedCones) m.geometry = kGeo;
        containerRef.current?.setAttribute('data-lod-tier', nextTier);
      }
    };

    const atomMeshes: THREE.Mesh[] = [];
    const bondMeshes: THREE.Mesh[] = [];
    const bondPulseMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.3,
      clearcoat: 0.85,
    });
    let bondPulseTimerId = 0;

    let camAnimActive = false;
    const camTargetPos = new THREE.Vector3();
    const camTargetUp = new THREE.Vector3(0, 1, 0);
    const camLookTarget = new THREE.Vector3(0, 0, 0);
    let lastTime = performance.now();

    let frameId = 0;
    let syncTimerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isUpdatingControls = false;
    let disposed = false;

    const afterDraw = (cb: () => void, idlePauseMs = 32) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        syncTimerId = window.setTimeout(cb, Math.max(45, idlePauseMs));
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const startedAt = performance.now();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && performance.now() - startedAt < 150) {
          syncTimerId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          syncTimerId = window.setTimeout(cb, idlePauseMs);
        }
      };
      syncTimerId = window.setTimeout(poll, 8);
    };

    // Update projected 2D labels: (R)/(S), CIP 1–4, AND Bond-Line heteroatom chemical symbols (OH, NH₂, Cl, =O)
    const updateProjectedLabels = () => {
      const overlay = labelsContainerRef.current;
      if (!overlay) return;
      const {
        molecule: mol,
        renderStyle: style,
        showChiral: chiralOn,
        showHydrogens: showH,
        mirrorOverlay: mOv,
        ghostOverlay: gOv,
      } = propsRef.current;

      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      if (w <= 0 || h <= 0) return;

      const xShift = mOv?.enabled
        ? -(1 - mOv.superimposeFactor) * 2.4
        : gOv
          ? -gOv.separationFactor * 2.35
          : 0;
      const labels: ProjectedLabel[] = [];
      moleculeGroup.updateMatrixWorld(true);

      const projectAtomPos = (x: number, y: number, z: number) => {
        _proj.set(x + xShift, y, z).applyMatrix4(moleculeGroup.matrixWorld).project(camera);
      };

      // Bond-line heteroatom chemical symbols directly over heteroatom vertices
      if (style === 'bond-line') {
        const blMeta = computeBondLineMetadata(mol.atoms, mol.bonds);
        for (const atom of mol.atoms) {
          const text = blMeta.heteroatomLabels.get(atom.id);
          if (!text) continue;
          projectAtomPos(atom.x, atom.y, atom.z);
          if (_proj.z < 1) {
            labels.push({
              id: `hetero-${atom.id}`,
              text,
              kind: 'HETERO',
              element: atom.element,
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
      }

      if (chiralOn) {
        const blMeta = style === 'bond-line' ? computeBondLineMetadata(mol.atoms, mol.bonds) : null;
        for (const atom of mol.atoms) {
          if (style === 'bond-line' && blMeta?.hiddenHydrogenIds.has(atom.id)) continue;
          if (style !== 'bond-line' && !showH && atom.element === 'H') continue;

          if (atom.chiralLabel) {
            projectAtomPos(atom.x, atom.y, atom.z);
            if (_proj.z < 1) {
              labels.push({
                id: `chiral-${atom.id}`,
                text: `(${atom.chiralLabel})`,
                kind: atom.chiralLabel === 'R' ? 'R' : 'S',
                x: ((_proj.x + 1) / 2) * w,
                y: ((-_proj.y + 1) / 2) * h - (style === 'bond-line' ? 18 : 22),
              });
            }
          }
          if (atom.cipPriority && style !== 'space-filling') {
            projectAtomPos(atom.x, atom.y, atom.z);
            if (_proj.z < 1) {
              labels.push({
                id: `cip-${atom.id}`,
                text: `${atom.cipPriority}`,
                kind: 'CIP',
                x: ((_proj.x + 1) / 2) * w + (style === 'bond-line' ? 16 : 14),
                y: ((-_proj.y + 1) / 2) * h - (style === 'bond-line' ? 16 : 14),
              });
            }
          }
        }
      }

      // 3D Molecular Effects Projected Callouts (H-Bonds, Coordinate Arrows, Banana Bonds, Steric Clashes)
      if (propsRef.current.showEffects && !mOv?.enabled && !gOv) {
        const atomLookup = new Map<number, Atom3D>();
        for (const a of mol.atoms) atomLookup.set(a.id, a);
        const eff = analyzeMolecularEffects3D(mol);

        for (const hb of eff.hydrogenBonds.slice(0, 3)) {
          const hA = atomLookup.get(hb.hydrogenId);
          const acc = atomLookup.get(hb.acceptorId);
          if (!hA || !acc) continue;
          projectAtomPos((hA.x + acc.x) / 2, (hA.y + acc.y) / 2 + 0.34, (hA.z + acc.z) / 2);
          if (_proj.z < 1) {
            labels.push({
              id: hb.id,
              text: hb.label,
              kind: 'HBOND',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }

        for (const cb of eff.coordinateBonds.slice(0, 4)) {
          const dA = atomLookup.get(cb.donorId);
          const aA = atomLookup.get(cb.acceptorId);
          if (!dA || !aA) continue;
          projectAtomPos(
            dA.x + (aA.x - dA.x) * 0.56,
            dA.y + (aA.y - dA.y) * 0.56 + 0.3,
            dA.z + (aA.z - dA.z) * 0.56,
          );
          if (_proj.z < 1) {
            labels.push({
              id: cb.id,
              text: cb.label,
              kind: 'COORD',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }

        for (const bb of eff.bananaBonds.slice(0, 2)) {
          const br = atomLookup.get(bb.bridgeId);
          if (!br) continue;
          projectAtomPos(br.x, br.y + 0.25, br.z * 1.25);
          if (_proj.z < 1) {
            labels.push({
              id: bb.id,
              text: bb.label,
              kind: 'BANANA',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }

        for (const sc of eff.stericClashes.slice(0, 1)) {
          const a1 = atomLookup.get(sc.atomAId);
          const a2 = atomLookup.get(sc.atomBId);
          if (!a1 || !a2) continue;
          projectAtomPos((a1.x + a2.x) / 2, (a1.y + a2.y) / 2 + 0.42, (a1.z + a2.z) / 2);
          if (_proj.z < 1) {
            labels.push({
              id: sc.id,
              text: sc.label,
              kind: 'CLASH',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
      }

      // Locked Bond Length & Angle Projected Readouts
      if (!mOv?.enabled && !gOv && mol.constraints) {
        const atomLookup = new Map<number, Atom3D>();
        for (const a of mol.atoms) atomLookup.set(a.id, a);

        for (const lc of mol.constraints.bondLengths.filter((c) => c.locked).slice(0, 4)) {
          const a1 = atomLookup.get(lc.fromId);
          const a2 = atomLookup.get(lc.toId);
          if (!a1 || !a2) continue;
          projectAtomPos((a1.x + a2.x) / 2, (a1.y + a2.y) / 2 + 0.28, (a1.z + a2.z) / 2);
          if (_proj.z < 1) {
            labels.push({
              id: lc.id,
              text: `LOCK ${lc.targetAngstrom.toFixed(2)} Å`,
              kind: 'LOCK',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }

        for (const ac of mol.constraints.bondAngles.filter((c) => c.locked).slice(0, 4)) {
          const aA = atomLookup.get(ac.atomAId);
          const aV = atomLookup.get(ac.vertexId);
          const aC = atomLookup.get(ac.atomCId);
          if (!aA || !aV || !aC) continue;
          const u1 = new THREE.Vector3(aA.x - aV.x, aA.y - aV.y, aA.z - aV.z).normalize();
          const u2 = new THREE.Vector3(aC.x - aV.x, aC.y - aV.y, aC.z - aV.z).normalize();
          const bis = new THREE.Vector3().addVectors(u1, u2);
          if (bis.lengthSq() < 1e-4) {
            bis.set(-u1.y, u1.x, 0.25);
          }
          bis.normalize();
          projectAtomPos(aV.x + bis.x * 0.78, aV.y + bis.y * 0.78 + 0.14, aV.z + bis.z * 0.78);
          if (_proj.z < 1) {
            labels.push({
              id: ac.id,
              text: `LOCK ${ac.targetDeg.toFixed(1)}°`,
              kind: 'LOCK',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
      }

      // VSEPR Lone-Pair & Repulsion Vector Projected Badges (capped cleanly for legibility)
      if (
        propsRef.current.showVsepr &&
        style !== 'space-filling' &&
        !mOv?.enabled &&
        !gOv
      ) {
        const vseprRep = analyzeMoleculeVsepr3D(mol, propsRef.current.selectedAtomId);
        const focalId = vseprRep.focalSummary?.atomId ?? null;
        const focalLps = vseprRep.lonePairs
          .filter((lp) => focalId === null || lp.atomId === focalId)
          .slice(0, 2);
        for (const lp of focalLps) {
          projectAtomPos(
            lp.origin[0] + lp.direction[0] * 1.48,
            lp.origin[1] + lp.direction[1] * 1.48,
            lp.origin[2] + lp.direction[2] * 1.48,
          );
          if (_proj.z < 1) {
            labels.push({
              id: `vsepr-${lp.id}`,
              text: 'LP (2e⁻)',
              kind: 'VSEPR_LP',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }

        const firstLpLp = vseprRep.repulsionVectors.find(
          (rv) => rv.kind === 'LP-LP' && (focalId === null || rv.atomId === focalId),
        );
        if (firstLpLp) {
          projectAtomPos(
            firstLpLp.origin[0] + firstLpLp.arcMidDirection[0] * 1.18,
            firstLpLp.origin[1] + firstLpLp.arcMidDirection[1] * 1.18,
            firstLpLp.origin[2] + firstLpLp.arcMidDirection[2] * 1.18,
          );
          if (_proj.z < 1) {
            labels.push({
              id: `vsepr-${firstLpLp.id}`,
              text: 'LP–LP',
              kind: 'VSEPR_LPLP',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }

        const firstLpBp = vseprRep.repulsionVectors.find(
          (rv) => rv.kind === 'LP-BP' && (focalId === null || rv.atomId === focalId),
        );
        if (firstLpBp) {
          projectAtomPos(
            firstLpBp.origin[0] + firstLpBp.arcMidDirection[0] * 1.05,
            firstLpBp.origin[1] + firstLpBp.arcMidDirection[1] * 1.05,
            firstLpBp.origin[2] + firstLpBp.arcMidDirection[2] * 1.05,
          );
          if (_proj.z < 1) {
            labels.push({
              id: `vsepr-${firstLpBp.id}`,
              text: 'LP–BP',
              kind: 'VSEPR_LPBP',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
      }

      // 3D Symmetry Elements Projected Labels (POS σ, COS i, AOS S_n)
      if (propsRef.current.showSymmetry && !mOv?.enabled && !gOv) {
        const symRep = propsRef.current.symmetrySummaryReport;
        if (symRep.cosCenter) {
          projectAtomPos(
            symRep.cosCenter.center[0],
            symRep.cosCenter.center[1] + 0.34,
            symRep.cosCenter.center[2],
          );
          if (_proj.z < 1) {
            labels.push({
              id: 'sym-cos-i',
              text: 'COS (i)',
              kind: 'SYM_COS',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
        if (symRep.posPlanes.length > 0) {
          const sp = symRep.posPlanes[0];
          const nVec = new THREE.Vector3(sp.normal[0], sp.normal[1], sp.normal[2]).normalize();
          const upRef = Math.abs(nVec.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
          const inPlane = new THREE.Vector3().crossVectors(nVec, upRef).normalize();
          projectAtomPos(
            sp.center[0] + inPlane.x * 2.25,
            sp.center[1] + inPlane.y * 2.25 + 0.2,
            sp.center[2] + inPlane.z * 2.25,
          );
          if (_proj.z < 1) {
            labels.push({
              id: 'sym-pos-0',
              text: `POS (${sp.label.split(' ')[0]})`,
              kind: 'SYM_POS',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
        if (symRep.aosAxes.length > 0) {
          const ax = symRep.aosAxes[0];
          projectAtomPos(
            ax.origin[0] + ax.direction[0] * 2.35,
            ax.origin[1] + ax.direction[1] * 2.35,
            ax.origin[2] + ax.direction[2] * 2.35,
          );
          if (_proj.z < 1) {
            labels.push({
              id: 'sym-aos-0',
              text: `AOS (${ax.label.split(' ')[0]})`,
              kind: 'SYM_AOS',
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
      }

      // Pool and reuse DOM nodes with GPU-composited translate3d transforms (zero innerHTML churn / layout reflow)
      while (overlay.children.length > labels.length) {
        overlay.removeChild(overlay.lastElementChild!);
      }
      while (overlay.children.length < labels.length) {
        const el = document.createElement('div');
        el.style.position = 'absolute';
        el.style.left = '0';
        el.style.top = '0';
        el.style.pointerEvents = 'none';
        el.style.willChange = 'transform';
        overlay.appendChild(el);
      }

      for (let i = 0; i < labels.length; i++) {
        const lbl = labels[i];
        const el = overlay.children[i] as HTMLDivElement;
        el.style.transform = `translate3d(${lbl.x.toFixed(1)}px, ${lbl.y.toFixed(1)}px, 0) translate(-50%, -50%)`;

        if (el.dataset.text !== lbl.text) {
          el.dataset.text = lbl.text;
          el.textContent = lbl.text;
        }

        const styleKey = `${lbl.kind}:${lbl.element ?? ''}`;
        if (el.dataset.styleKey !== styleKey) {
          el.dataset.styleKey = styleKey;
          if (lbl.kind === 'HETERO') {
            const tone = getBondLineBadgeTone(lbl.element ?? 'C');
            el.className =
              'px-1.5 py-0.5 rounded-md font-mono text-[11px] font-extrabold tracking-tight leading-none shadow-sm';
            el.style.backgroundColor = 'rgba(5, 8, 20, 0.92)';
            el.style.color = tone.text;
            el.style.border = `1px solid ${tone.border}`;
          } else {
            el.style.backgroundColor = '';
            el.style.color = '';
            el.style.border = '';
            if (lbl.kind === 'R') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#050814]/92 border border-[#34D399] text-[#34D399] font-mono text-[10px] font-bold leading-none';
            } else if (lbl.kind === 'S') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#050814]/92 border border-[#FBBF24] text-[#FBBF24] font-mono text-[10px] font-bold leading-none';
            } else if (lbl.kind === 'HBOND') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#064E3B]/95 border border-[#34D399] text-[#6EE7B7] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'COORD') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#451A03]/95 border border-[#FBBF24] text-[#FDE68A] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'BANANA') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#3B0764]/95 border border-[#C084FC] text-[#E9D5FF] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'CLASH') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#4C0519]/95 border border-[#FB7185] text-[#FDA4AF] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'LOCK') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#1C1404]/95 border border-[#F59E0B] text-[#FDE68A] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'VSEPR_LP') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#3A2104]/94 border border-[#F59E0B] text-[#FDE68A] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'VSEPR_LPLP') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#4C0519]/94 border border-[#FB7185] text-[#FECDD3] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'VSEPR_LPBP') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#082F49]/94 border border-[#22D3EE] text-[#A5F3FC] font-mono text-[10px] font-bold leading-none whitespace-nowrap';
            } else if (lbl.kind === 'SYM_POS') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#042F2E]/94 border border-[#2DD4BF] text-[#99F6E4] font-mono text-[10px] font-bold leading-none whitespace-nowrap shadow-sm';
            } else if (lbl.kind === 'SYM_COS') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#451A03]/95 border border-[#FBBF24] text-[#FDE68A] font-mono text-[10px] font-bold leading-none whitespace-nowrap shadow-sm';
            } else if (lbl.kind === 'SYM_AOS') {
              el.className =
                'px-1.5 py-0.5 rounded-md bg-[#4A044E]/94 border border-[#E879F9] text-[#F5D0FE] font-mono text-[10px] font-bold leading-none whitespace-nowrap shadow-sm';
            } else {
              el.className =
                'w-4.5 h-4.5 rounded-full bg-[#0F172A]/95 border border-[#38BDF8] text-[#F8FAFC] font-mono text-[9.5px] font-bold flex items-center justify-center leading-none';
            }
          }
        }
      }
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
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        let needsMoreFrames = false;

        if (camAnimActive) {
          if (isSoftwareGl) {
            camera.position.copy(camTargetPos);
            camera.up.copy(camTargetUp);
            controls.target.copy(camLookTarget);
            camAnimActive = false;
          } else {
            const k = 1 - Math.exp(-8 * delta);
            camera.position.lerp(camTargetPos, k);
            camera.up.lerp(camTargetUp, k).normalize();
            controls.target.lerp(camLookTarget, k);
            if (
              camera.position.distanceTo(camTargetPos) < 0.03 &&
              controls.target.distanceTo(camLookTarget) < 0.03
            ) {
              camera.position.copy(camTargetPos);
              camera.up.copy(camTargetUp);
              controls.target.copy(camLookTarget);
              camAnimActive = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        isUpdatingControls = true;
        const controlsChanged = controls.update();
        isUpdatingControls = false;
        if (controlsChanged && !isSoftwareGl) {
          needsMoreFrames = true;
        }

        // Keep sibling viewport locked in 1:1 sync during both active drag and damping coast
        if (isActiveDriver && !isApplyingExternalCamera && !camAnimActive) {
          if (controlsChanged || userDragging) {
            emitCameraPose();
          } else {
            isActiveDriver = false;
          }
        }

        const vseprContinuous =
          Boolean(propsRef.current.showVsepr) &&
          vseprAnim.hasAnimatedItems &&
          !prefersReducedMotion &&
          !propsRef.current.mirrorOverlay?.enabled &&
          !propsRef.current.ghostOverlay;
        if (vseprContinuous) {
          updateVseprAnimation(now * 0.001);
          needsMoreFrames = true;
        }

        syncDynamicLod(userDragging || controlsChanged);
        renderer.render(scene, camera);
        updateProjectedLabels();

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done, vseprContinuous ? 85 : 32);
        } else {
          done();
        }
      });
    };

    const disposeGroupChildren = (group: THREE.Object3D) => {
      for (const child of [...group.children]) {
        if (child.children.length > 0) {
          disposeGroupChildren(child);
        }
        if (
          child instanceof THREE.Mesh ||
          child instanceof THREE.Line ||
          child instanceof THREE.LineSegments
        ) {
          if (!sharedGeos.has(child.geometry)) {
            child.geometry.dispose();
          }
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => {
              if (m !== bondPulseMat) m.dispose();
            });
          } else if (child.material !== bondPulseMat) {
            child.material.dispose();
          }
          if (child instanceof THREE.InstancedMesh) {
            child.dispose();
          }
        }
        group.remove(child);
      }
    };

    const buildMoleculeMeshes = (
      targetGroup: THREE.Group,
      mol: Molecule3D,
      opts: {
        renderStyle: MolecularRenderStyle;
        isMirrorClone?: boolean;
        xOffset?: number;
        selectedId?: number | null;
        selectedIds?: number[];
        showOrbitals: boolean;
        orbitalMode?: ArOrbitalMode;
        arBoostHybrid?: boolean;
        showHybridPlanes: boolean;
        showChiral: boolean;
        showSymmetry: boolean;
        showHydrogens: boolean;
        showEffects: boolean;
        showVsepr?: boolean;
        rulerIds: number[];
      },
    ) => {
      const subGroup = new THREE.Group();
      if (opts.xOffset) subGroup.position.x = opts.xOffset;
      targetGroup.add(subGroup);

      const isBondLine = opts.renderStyle === 'bond-line';
      const isSpaceFilling = opts.renderStyle === 'space-filling';
      const blMeta = isBondLine ? computeBondLineMetadata(mol.atoms, mol.bonds) : null;
      const effectsReport =
        opts.showEffects && !opts.isMirrorClone ? analyzeMolecularEffects3D(mol) : null;
      const coordBondKeySet = new Set<string>();
      if (effectsReport) {
        for (const cb of effectsReport.coordinateBonds) {
          coordBondKeySet.add(`${Math.min(cb.donorId, cb.acceptorId)}-${Math.max(cb.donorId, cb.acceptorId)}`);
        }
      }

      const atomById = new Map<number, Atom3D>();
      for (const a of mol.atoms) atomById.set(a.id, a);

      const visibleAtoms = mol.atoms.filter((a) => {
        if (isBondLine) {
          return !blMeta!.hiddenHydrogenIds.has(a.id);
        }
        return opts.showHydrogens || a.element !== 'H';
      });

      // 1. Instanced Atoms (1 draw call for ALL atom spheres + 1 invisible hit InstancedMesh in Bond-Line mode)
      if (visibleAtoms.length > 0) {
        const atomInstMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.2,
          metalness: 0.16,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.25,
          transparent: Boolean(opts.isMirrorClone),
          opacity: opts.isMirrorClone ? 0.68 : 1.0,
        });

        const atomInst = new THREE.InstancedMesh(
          lodSphereGeos[currentLodTier],
          atomInstMat,
          visibleAtoms.length,
        );
        const atomMetaList: Array<{ atomId: number; element: string }> = [];

        const hitInst =
          isBondLine && !opts.isMirrorClone
            ? new THREE.InstancedMesh(
                lodSphereGeos.low,
                new THREE.MeshBasicMaterial({
                  transparent: true,
                  opacity: 0,
                  depthWrite: false,
                }),
                visibleAtoms.length,
              )
            : null;

        for (let i = 0; i < visibleAtoms.length; i++) {
          const atom = visibleAtoms[i];
          const baseRadius = getAtomRadius(atom.element);
          const isImplicitCarbon = isBondLine && blMeta!.implicitCarbonIds.has(atom.id);
          const radius = isBondLine
            ? isImplicitCarbon
              ? 0.068
              : 0.115
            : isSpaceFilling
              ? Math.min(1.42, baseRadius * 2.55)
              : baseRadius * 0.96;

          _vA.set(atom.x, atom.y, atom.z);
          _scaleVec.setScalar(radius);
          _mat4.compose(_vA, _quatIdentity, _scaleVec);
          atomInst.setMatrixAt(i, _mat4);

          const colorHex = isImplicitCarbon ? '#DBEAFE' : getStudioElementColor(atom.element);
          atomInst.setColorAt(i, _colorScratch.set(colorHex));
          atomMetaList.push({ atomId: atom.id, element: atom.element });

          if (hitInst) {
            _scaleVec.setScalar(0.32);
            _mat4.compose(_vA, _quatIdentity, _scaleVec);
            hitInst.setMatrixAt(i, _mat4);
          }

          const haloScale = isBondLine
            ? 0.48
            : isSpaceFilling
              ? (baseRadius * 2.55) / 0.44
              : baseRadius / 0.44;

          const selectedSet = new Set<number>(
            opts.selectedIds && opts.selectedIds.length > 0
              ? opts.selectedIds
              : opts.selectedId !== null && opts.selectedId !== undefined
                ? [opts.selectedId]
                : [],
          );
          if (!opts.isMirrorClone && selectedSet.has(atom.id)) {
            const isPrimary = opts.selectedId === atom.id || selectedSet.size === 1;
            const haloMat = new THREE.MeshBasicMaterial({
              color: isPrimary ? 0x38bdf8 : 0xc084fc,
              transparent: true,
              opacity: 0.96,
            });
            const halo = new THREE.Mesh(haloRingGeo, haloMat);
            halo.position.set(atom.x, atom.y, atom.z);
            halo.scale.setScalar(haloScale);
            halo.lookAt(camera.position);
            subGroup.add(halo);

            // Second crisp tilted ring for multi-select visibility from any orbit angle
            if (selectedSet.size > 1) {
              const orbitRing = new THREE.Mesh(haloRingGeo, haloMat);
              orbitRing.position.set(atom.x, atom.y, atom.z);
              orbitRing.scale.setScalar(haloScale * 1.12);
              orbitRing.rotation.x = Math.PI / 2;
              subGroup.add(orbitRing);
            }
          }

          if (!opts.isMirrorClone && opts.rulerIds.includes(atom.id)) {
            const rMat = new THREE.MeshBasicMaterial({
              color: 0x2dd4bf,
              transparent: true,
              opacity: 0.92,
            });
            const ring = new THREE.Mesh(chiralRingGeo, rMat);
            ring.position.set(atom.x, atom.y, atom.z);
            ring.scale.setScalar(haloScale * 0.95);
            ring.rotation.x = Math.PI / 2;
            subGroup.add(ring);
          }

          if (!opts.isMirrorClone && opts.showChiral && atom.chiralLabel) {
            const color = atom.chiralLabel === 'R' ? 0x34d399 : 0xfbbf24;
            const cMat = new THREE.MeshBasicMaterial({
              color,
              transparent: true,
              opacity: 0.88,
            });
            const ring1 = new THREE.Mesh(chiralRingGeo, cMat);
            ring1.position.set(atom.x, atom.y, atom.z);
            ring1.scale.setScalar(haloScale * 0.9);
            const ring2 = new THREE.Mesh(chiralRingGeo, cMat);
            ring2.position.set(atom.x, atom.y, atom.z);
            ring2.scale.setScalar(haloScale * 0.9);
            ring2.rotation.x = Math.PI / 2;
            subGroup.add(ring1, ring2);
          }
        }

        atomInst.instanceMatrix.needsUpdate = true;
        if (atomInst.instanceColor) atomInst.instanceColor.needsUpdate = true;
        atomInst.computeBoundingSphere();
        atomInst.frustumCulled = false;
        lodTrackedSpheres.push(atomInst);
        subGroup.add(atomInst);

        if (hitInst) {
          hitInst.instanceMatrix.needsUpdate = true;
          hitInst.computeBoundingSphere();
          hitInst.frustumCulled = false;
          hitInst.userData = { instanceAtomMeta: atomMetaList };
          subGroup.add(hitInst);
          atomMeshes.push(hitInst);
        } else if (!opts.isMirrorClone) {
          atomInst.userData = { instanceAtomMeta: atomMetaList };
          atomMeshes.push(atomInst);
        }
      }

      // 2. Instanced Bonds (1 draw call for all cylinder bond halves & stereo dashes + 1 draw call for collars)
      if (!isSpaceFilling) {
        interface BondCylRecord {
          pos: THREE.Vector3;
          quat: THREE.Quaternion;
          scale: THREE.Vector3;
          colorHex: string;
          bondInfo: SelectedBondInfo | null;
        }
        interface CollarRecord {
          pos: THREE.Vector3;
          quat: THREE.Quaternion;
          scale: number;
        }

        const bondCylRecords: BondCylRecord[] = [];
        const collarRecords: CollarRecord[] = [];

        const computeSplitColorHex = (el: string, isPiRail: boolean, isCoordBond: boolean): string => {
          if (isCoordBond) return '#FBBF24';
          const base = _colorScratch.set(getStudioElementColor(el));
          const silver = new THREE.Color(isBondLine ? 0xe2e8f0 : 0xcbd5e1);
          if (isBondLine) {
            if (el === 'C') return isPiRail ? '#38BDF8' : '#DBEAFE';
            return `#${base.clone().lerp(silver, 0.2).getHexString()}`;
          }
          if (el === 'C') return `#${base.clone().lerp(silver, 0.45).getHexString()}`;
          return `#${base.clone().lerp(silver, 0.25).getHexString()}`;
        };

        const addSplitCylinder = (
          p1: THREE.Vector3,
          p2: THREE.Vector3,
          radius: number,
          elA: string,
          elB: string,
          isPiRail = false,
          withCollar = false,
          bondMeta?: SelectedBondInfo,
          isCoordBond = false,
        ) => {
          _vDir.subVectors(p2, p1);
          const len = _vDir.length();
          if (len < 0.01) return;
          const unitDir = _vDir.clone().normalize();
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
          const halfLen = len * 0.5;
          const q = new THREE.Quaternion().setFromUnitVectors(_vUp, unitDir);

          bondCylRecords.push({
            pos: new THREE.Vector3().addVectors(p1, mid).multiplyScalar(0.5),
            quat: q,
            scale: new THREE.Vector3(radius, halfLen, radius),
            colorHex: computeSplitColorHex(elA, isPiRail, isCoordBond),
            bondInfo: bondMeta ?? null,
          });

          bondCylRecords.push({
            pos: new THREE.Vector3().addVectors(mid, p2).multiplyScalar(0.5),
            quat: q,
            scale: new THREE.Vector3(radius, halfLen, radius),
            colorHex: computeSplitColorHex(elB, isPiRail, isCoordBond),
            bondInfo: bondMeta ?? null,
          });

          if (withCollar && !isBondLine && elA !== elB && !isCoordBond) {
            collarRecords.push({
              pos: mid,
              quat: q,
              scale: radius / 0.088,
            });
          }
        };

        for (const bond of mol.bonds) {
          const a = atomById.get(bond.fromId);
          const b = atomById.get(bond.toId);
          if (!a || !b) continue;
          if (isBondLine) {
            if (!blMeta!.visibleBondKeys.has(bondKey(a.id, b.id))) continue;
          } else if (!opts.showHydrogens && (a.element === 'H' || b.element === 'H')) {
            continue;
          }

          // For 3c-2e banana bonds when effects are visible, render subtle inner guide so the violet banana arc shines
          const isBananaBond = bond.kind === 'banana' && Boolean(effectsReport);
          const isCoordBond = coordBondKeySet.has(
            `${Math.min(bond.fromId, bond.toId)}-${Math.max(bond.fromId, bond.toId)}`,
          );

          _vA.set(a.x, a.y, a.z);
          _vB.set(b.x, b.y, b.z);
          _vDir.subVectors(_vB, _vA);
          const len = _vDir.length();
          if (len < 0.01) continue;
          _vDir.normalize();

          const refAxis = Math.abs(_vDir.y) < 0.85 ? _vUp : new THREE.Vector3(1, 0, 0);
          _vOrtho1.crossVectors(_vDir, refAxis).normalize();

          if (bond.order === 2) {
            const findInPlaneNeighbor = (pivot: Atom3D, excludeId: number) => {
              for (const nb of mol.bonds) {
                const otherId =
                  nb.fromId === pivot.id ? nb.toId : nb.toId === pivot.id ? nb.fromId : null;
                if (otherId !== null && otherId !== excludeId) {
                  const nAtom = atomById.get(otherId);
                  if (nAtom) return { pivot, nAtom };
                }
              }
              return null;
            };
            const planeRef =
              findInPlaneNeighbor(a, b.id) ?? findInPlaneNeighbor(b, a.id);
            if (planeRef) {
              const nv = new THREE.Vector3(
                planeRef.nAtom.x - planeRef.pivot.x,
                planeRef.nAtom.y - planeRef.pivot.y,
                planeRef.nAtom.z - planeRef.pivot.z,
              );
              nv.addScaledVector(_vDir, -nv.dot(_vDir));
              if (nv.lengthSq() > 1e-4) {
                _vOrtho1.copy(nv.normalize());
              }
            }
          }
          _vOrtho2.crossVectors(_vDir, _vOrtho1).normalize();

          const singleRadius = isBananaBond ? 0.045 : isBondLine ? 0.068 : isCoordBond ? 0.095 : 0.088;
          const doubleRadius = isBondLine ? 0.046 : 0.064;
          const doubleOffset = isBondLine ? 0.105 : 0.115;
          const bondInfo: SelectedBondInfo = {
            fromId: bond.fromId,
            toId: bond.toId,
            order: bond.order,
            stereo: bond.stereo ?? 'NONE',
            fromElement: a.element,
            toElement: b.element,
          };

          if (bond.order === 1 && bond.stereo === 'WEDGE' && !opts.isMirrorClone && !isBananaBond) {
            const wMesh = new THREE.Mesh(
              wedgeGeo,
              new THREE.MeshPhysicalMaterial({
                color: isBondLine ? 0xf8fafc : 0xe2e8f0,
                roughness: 0.2,
                metalness: 0.38,
                clearcoat: 0.75,
              }),
            );
            _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
            wMesh.position.copy(_vMid);
            wMesh.scale.set(isBondLine ? 0.92 : 1, len * 0.9, isBondLine ? 0.92 : 1);
            _quat.setFromUnitVectors(_vUp, _vDir);
            wMesh.quaternion.copy(_quat);
            wMesh.userData = { bondInfo };
            bondMeshes.push(wMesh);
            subGroup.add(wMesh);
          } else if (bond.order === 1 && bond.stereo === 'DASH' && !opts.isMirrorClone && !isBananaBond) {
            const dashCount = 6;
            const qDash = new THREE.Quaternion().setFromUnitVectors(_vUp, _vDir);
            for (let i = 1; i <= dashCount; i++) {
              const t = i / (dashCount + 1);
              const r = (isBondLine ? 0.055 : 0.068) + 0.085 * t;
              bondCylRecords.push({
                pos: new THREE.Vector3().lerpVectors(_vA, _vB, t),
                quat: qDash,
                scale: new THREE.Vector3(r, 0.048, r),
                colorHex: '#93C5FD',
                bondInfo,
              });
            }
          } else if (bond.order === 1) {
            addSplitCylinder(
              _vA,
              _vB,
              singleRadius,
              a.element,
              b.element,
              false,
              !isBananaBond,
              bondInfo,
              isCoordBond,
            );
          } else if (bond.order === 2) {
            const a1 = _vA.clone().addScaledVector(_vOrtho1, doubleOffset);
            const b1 = _vB.clone().addScaledVector(_vOrtho1, doubleOffset);
            const a2 = _vA.clone().addScaledVector(_vOrtho1, -doubleOffset);
            const b2 = _vB.clone().addScaledVector(_vOrtho1, -doubleOffset);
            addSplitCylinder(a1, b1, doubleRadius, a.element, b.element, false, false, bondInfo);
            addSplitCylinder(a2, b2, doubleRadius * (isBondLine ? 0.85 : 1), a.element, b.element, isBondLine, false, bondInfo);
          } else if (bond.order === 3) {
            const off = isBondLine ? 0.115 : 0.132;
            const rTri = isBondLine ? 0.044 : 0.054;
            addSplitCylinder(_vA, _vB, rTri, a.element, b.element, false, false, bondInfo);
            addSplitCylinder(
              _vA.clone().addScaledVector(_vOrtho1, off),
              _vB.clone().addScaledVector(_vOrtho1, off),
              rTri * 0.9,
              a.element,
              b.element,
              isBondLine,
              false,
              bondInfo,
            );
            addSplitCylinder(
              _vA.clone().addScaledVector(_vOrtho1, -off),
              _vB.clone().addScaledVector(_vOrtho1, -off),
              rTri * 0.9,
              a.element,
              b.element,
              isBondLine,
              false,
              bondInfo,
            );
          }
        }

        if (bondCylRecords.length > 0) {
          const bondInstMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: isBondLine ? 0.22 : 0.26,
            metalness: isBondLine ? 0.32 : 0.42,
            clearcoat: 0.65,
            clearcoatRoughness: 0.18,
            transparent: Boolean(opts.isMirrorClone),
            opacity: opts.isMirrorClone ? 0.62 : 1.0,
          });
          const bondInst = new THREE.InstancedMesh(
            lodCylGeos[currentLodTier],
            bondInstMat,
            bondCylRecords.length,
          );
          const bondMetaList: Array<SelectedBondInfo | null> = [];
          const originalColors: string[] = [];

          for (let i = 0; i < bondCylRecords.length; i++) {
            const rec = bondCylRecords[i];
            _mat4.compose(rec.pos, rec.quat, rec.scale);
            bondInst.setMatrixAt(i, _mat4);
            bondInst.setColorAt(i, _colorScratch.set(rec.colorHex));
            bondMetaList.push(rec.bondInfo);
            originalColors.push(rec.colorHex);
          }
          bondInst.instanceMatrix.needsUpdate = true;
          if (bondInst.instanceColor) bondInst.instanceColor.needsUpdate = true;
          bondInst.computeBoundingSphere();
          bondInst.frustumCulled = false;
          lodTrackedCyls.push(bondInst);
          subGroup.add(bondInst);

          if (!opts.isMirrorClone) {
            bondInst.userData = {
              instanceBondMeta: bondMetaList,
              instanceOriginalColors: originalColors,
            };
            bondMeshes.push(bondInst);
          }
        }

        if (collarRecords.length > 0) {
          const collarMat = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.35,
            metalness: 0.65,
            transparent: Boolean(opts.isMirrorClone),
            opacity: opts.isMirrorClone ? 0.5 : 1.0,
          });
          const collarInst = new THREE.InstancedMesh(collarGeo, collarMat, collarRecords.length);
          for (let i = 0; i < collarRecords.length; i++) {
            const cRec = collarRecords[i];
            _scaleVec.setScalar(cRec.scale);
            _mat4.compose(cRec.pos, cRec.quat, _scaleVec);
            collarInst.setMatrixAt(i, _mat4);
          }
          collarInst.instanceMatrix.needsUpdate = true;
          collarInst.computeBoundingSphere();
          collarInst.frustumCulled = false;
          subGroup.add(collarInst);
        }
      }

      // 2b. 3D Chemical Effects Layer: Intramolecular H-Bonds, Coordinate Bond Arrows (→), 3c–2e Banana Bonds & Steric Clashes
      if (effectsReport && !isSpaceFilling) {
        interface DashInstance {
          pos: THREE.Vector3;
          quat: THREE.Quaternion;
          scale: THREE.Vector3;
          colorHex: string;
        }
        const dashInstances: DashInstance[] = [];

        const pushDashedArc = (
          pStart: THREE.Vector3,
          pEnd: THREE.Vector3,
          colorHex: string,
          segments: number,
          radius: number,
          arcLift = 0.08,
        ) => {
          for (let s = 0; s < segments; s++) {
            const t0 = (s + 0.08) / segments;
            const t1 = (s + 0.62) / segments;
            const aPt = new THREE.Vector3().lerpVectors(pStart, pEnd, t0);
            const bPt = new THREE.Vector3().lerpVectors(pStart, pEnd, t1);
            aPt.y += Math.sin(Math.PI * t0) * arcLift;
            bPt.y += Math.sin(Math.PI * t1) * arcLift;
            const dir = new THREE.Vector3().subVectors(bPt, aPt);
            const segLen = dir.length();
            if (segLen < 0.01) continue;
            dir.divideScalar(segLen);
            dashInstances.push({
              pos: new THREE.Vector3().addVectors(aPt, bPt).multiplyScalar(0.5),
              quat: new THREE.Quaternion().setFromUnitVectors(_vUp, dir),
              scale: new THREE.Vector3(radius, segLen, radius),
              colorHex,
            });
          }
        };

        for (const hb of effectsReport.hydrogenBonds) {
          const hA = atomById.get(hb.hydrogenId);
          const acc = atomById.get(hb.acceptorId);
          if (!hA || !acc) continue;
          pushDashedArc(
            new THREE.Vector3(hA.x, hA.y, hA.z),
            new THREE.Vector3(acc.x, acc.y, acc.z),
            '#34D399',
            7,
            0.048,
            0.06,
          );
        }

        for (const sc of effectsReport.stericClashes) {
          const a1 = atomById.get(sc.atomAId);
          const a2 = atomById.get(sc.atomBId);
          if (!a1 || !a2) continue;
          pushDashedArc(
            new THREE.Vector3(a1.x, a1.y, a1.z),
            new THREE.Vector3(a2.x, a2.y, a2.z),
            '#FB7185',
            6,
            0.042,
            0.16,
          );
        }

        if (dashInstances.length > 0) {
          const dashInstMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0x334155,
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.1,
          });
          const dashInst = new THREE.InstancedMesh(
            lodCylGeos[currentLodTier],
            dashInstMat,
            dashInstances.length,
          );
          for (let i = 0; i < dashInstances.length; i++) {
            const d = dashInstances[i];
            _mat4.compose(d.pos, d.quat, d.scale);
            dashInst.setMatrixAt(i, _mat4);
            dashInst.setColorAt(i, _colorScratch.set(d.colorHex));
          }
          dashInst.instanceMatrix.needsUpdate = true;
          if (dashInst.instanceColor) dashInst.instanceColor.needsUpdate = true;
          dashInst.computeBoundingSphere();
          dashInst.frustumCulled = false;
          lodTrackedCyls.push(dashInst);
          subGroup.add(dashInst);
        }

        // Instanced Coordinate (Dative) Bond Directional Arrowhead Cones (Donor -> Acceptor)
        if (effectsReport.coordinateBonds.length > 0) {
          const arrowMat = new THREE.MeshPhysicalMaterial({
            color: 0xfbbf24,
            emissive: 0xd97706,
            emissiveIntensity: 0.55,
            roughness: 0.2,
            metalness: 0.25,
            clearcoat: 0.85,
          });
          const arrowInst = new THREE.InstancedMesh(
            lodConeGeos[currentLodTier],
            arrowMat,
            effectsReport.coordinateBonds.length,
          );
          for (let i = 0; i < effectsReport.coordinateBonds.length; i++) {
            const cb = effectsReport.coordinateBonds[i];
            const dA = atomById.get(cb.donorId);
            const aA = atomById.get(cb.acceptorId);
            if (!dA || !aA) continue;
            _vA.set(dA.x, dA.y, dA.z);
            _vB.set(aA.x, aA.y, aA.z);
            _vDir.subVectors(_vB, _vA);
            const dLen = _vDir.length();
            if (dLen < 0.05) continue;
            _vDir.divideScalar(dLen);
            _vMid.lerpVectors(_vA, _vB, 0.58);
            _quat.setFromUnitVectors(_vUp, _vDir);
            _scaleVec.set(0.2, 0.38, 0.2);
            _mat4.compose(_vMid, _quat, _scaleVec);
            arrowInst.setMatrixAt(i, _mat4);
          }
          arrowInst.instanceMatrix.needsUpdate = true;
          arrowInst.computeBoundingSphere();
          arrowInst.frustumCulled = false;
          lodTrackedCones.push(arrowInst);
          subGroup.add(arrowInst);
        }

        // Curved 3c-2e Banana Electron-Density Arcs (e.g. Diborane B-H-B)
        for (const bb of effectsReport.bananaBonds) {
          const cA = atomById.get(bb.centerAId);
          const br = atomById.get(bb.bridgeId);
          const cB = atomById.get(bb.centerBId);
          if (!cA || !br || !cB) continue;
          const pA = new THREE.Vector3(cA.x, cA.y, cA.z);
          const pB = new THREE.Vector3(cB.x, cB.y, cB.z);
          const midAB = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
          const pBridge = new THREE.Vector3(br.x, br.y, br.z);
          const ctrl = midAB.clone().addScaledVector(pBridge.clone().sub(midAB), 1.85);
          const curve = new THREE.QuadraticBezierCurve3(pA, ctrl, pB);
          const tubeGeo = new THREE.TubeGeometry(curve, isSoftwareGl ? 16 : 24, 0.145, 12, false);
          const tubeMat = new THREE.MeshPhysicalMaterial({
            color: 0xc084fc,
            emissive: 0x7e22ce,
            emissiveIntensity: 0.42,
            roughness: 0.18,
            metalness: 0.08,
            clearcoat: 0.9,
            transparent: true,
            opacity: 0.62,
            depthWrite: false,
          });
          const bananaMesh = new THREE.Mesh(tubeGeo, tubeMat);
          bananaMesh.renderOrder = 4;
          subGroup.add(bananaMesh);
        }
      }

      // 2c. Geometry Lock Indicators (Amber Clamp Rings on Locked Bonds + Angle Arcs)
      if (!opts.isMirrorClone && mol.constraints && !isSpaceFilling) {
        const activeLengths = mol.constraints.bondLengths.filter((c) => c.locked);
        if (activeLengths.length > 0) {
          const clampMat = new THREE.MeshPhysicalMaterial({
            color: 0xf59e0b,
            emissive: 0xb45309,
            emissiveIntensity: 0.65,
            roughness: 0.22,
            metalness: 0.45,
            clearcoat: 0.8,
          });
          const clampInst = new THREE.InstancedMesh(
            collarGeo,
            clampMat,
            activeLengths.length * 2,
          );
          let clampCount = 0;
          for (const lc of activeLengths) {
            const a1 = atomById.get(lc.fromId);
            const a2 = atomById.get(lc.toId);
            if (!a1 || !a2) continue;
            _vA.set(a1.x, a1.y, a1.z);
            _vB.set(a2.x, a2.y, a2.z);
            _vDir.subVectors(_vB, _vA);
            const len = _vDir.length();
            if (len < 0.05) continue;
            _vDir.divideScalar(len);
            _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
            _quat.setFromUnitVectors(_vUp, _vDir);
            const ringScale = isBondLine ? 1.25 : 1.55;
            _scaleVec.setScalar(ringScale);
            for (const sign of [-1, 1]) {
              const pos = _vMid.clone().addScaledVector(_vDir, sign * Math.min(0.14, len * 0.16));
              _mat4.compose(pos, _quat, _scaleVec);
              clampInst.setMatrixAt(clampCount++, _mat4);
            }
          }
          if (clampCount > 0) {
            clampInst.count = clampCount;
            clampInst.instanceMatrix.needsUpdate = true;
            clampInst.computeBoundingSphere();
            clampInst.frustumCulled = false;
            subGroup.add(clampInst);
          } else {
            clampMat.dispose();
            clampInst.dispose();
          }
        }

        const activeAngles = mol.constraints.bondAngles.filter((c) => c.locked);
        for (const ac of activeAngles) {
          const aA = atomById.get(ac.atomAId);
          const aV = atomById.get(ac.vertexId);
          const aC = atomById.get(ac.atomCId);
          if (!aA || !aV || !aC) continue;
          const vPos = new THREE.Vector3(aV.x, aV.y, aV.z);
          const u1 = new THREE.Vector3(aA.x - aV.x, aA.y - aV.y, aA.z - aV.z).normalize();
          const u2 = new THREE.Vector3(aC.x - aV.x, aC.y - aV.y, aC.z - aV.z).normalize();
          const arcPts: THREE.Vector3[] = [];
          const arcR = 0.64;
          for (let s = 0; s <= 12; s++) {
            const t = s / 12;
            const interp = new THREE.Vector3().lerpVectors(u1, u2, t);
            if (interp.lengthSq() < 1e-4) {
              interp.set(-u1.y, u1.x, 0.25);
            }
            interp.normalize().multiplyScalar(arcR).add(vPos);
            arcPts.push(interp);
          }
          const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
          const arcMat = new THREE.LineBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.92,
          });
          const arcLine = new THREE.Line(arcGeo, arcMat);
          arcLine.renderOrder = 10;
          subGroup.add(arcLine);
        }
      }

      // 3. Minimal Modular Blown-Glass Balloon Orbitals (clean single-shell satin-glass p/pi & sp3/sp2/sp lobes)
      const effectiveOrbitalMode: ArOrbitalMode =
        opts.orbitalMode ?? (opts.showOrbitals ? 'pi' : 'off');
      if (
        opts.showOrbitals &&
        effectiveOrbitalMode !== 'off' &&
        !opts.isMirrorClone &&
        !isSpaceFilling
      ) {
        const showPiLobes = effectiveOrbitalMode === 'all' || effectiveOrbitalMode === 'pi';
        const showHybridLobes =
          effectiveOrbitalMode === 'all' || effectiveOrbitalMode === 'hybrid';
        const hybridFocus = effectiveOrbitalMode === 'hybrid';

        const makeBalloonMaterial = (
          colorHex: number,
          emissiveHex: number,
          sheenHex: number,
          opacity: number,
        ) =>
          new THREE.MeshPhysicalMaterial({
            color: colorHex,
            emissive: emissiveHex,
            emissiveIntensity: 0.22,
            roughness: 0.16,
            metalness: 0.02,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            sheen: 0.95,
            sheenRoughness: 0.2,
            sheenColor: new THREE.Color(sheenHex),
            transparent: true,
            opacity,
            depthWrite: false,
            side: THREE.FrontSide,
          });

        const posBalloonMat = makeBalloonMaterial(0x38bdf8, 0x0284c7, 0xe0f2fe, 0.48);
        const negBalloonMat = makeBalloonMaterial(0x818cf8, 0x4f46e5, 0xede9fe, 0.48);
        const sp3BalloonMat = makeBalloonMaterial(
          0x38bdf8,
          0x0284c7,
          0xbae6fd,
          hybridFocus ? 0.42 : 0.3,
        );
        const sp2BalloonMat = makeBalloonMaterial(
          0x34d399,
          0x059669,
          0xd1fae5,
          hybridFocus ? 0.44 : 0.32,
        );
        const spBalloonMat = makeBalloonMaterial(
          0xfbbf24,
          0xd97706,
          0xfef3c7,
          hybridFocus ? 0.44 : 0.32,
        );

        const addHybridBalloons = (
          origin: THREE.Vector3,
          neighbors: Atom3D[],
          mat: THREE.Material,
          scaleFactor: number,
          withRearBulb: boolean,
        ) => {
          for (const nb of neighbors) {
            const dir = new THREE.Vector3(nb.x - origin.x, nb.y - origin.y, nb.z - origin.z);
            if (dir.lengthSq() < 1e-4) continue;
            dir.normalize();

            const major = new THREE.Mesh(hybridBalloonGeo, mat);
            major.position.copy(origin).addScaledVector(dir, 0.05);
            major.quaternion.setFromUnitVectors(_vUp, dir);
            major.scale.set(
              scaleFactor * (withRearBulb ? 1.18 : 1.0),
              scaleFactor * (withRearBulb ? 1.08 : 0.98),
              scaleFactor * (withRearBulb ? 1.18 : 1.0),
            );
            major.renderOrder = 5;
            subGroup.add(major);

            if (withRearBulb) {
              const minor = new THREE.Mesh(hybridBalloonGeo, mat);
              minor.position.copy(origin).addScaledVector(dir, -0.04);
              minor.quaternion.setFromUnitVectors(_vUp, dir.clone().negate());
              minor.scale.setScalar(scaleFactor * 0.38);
              minor.renderOrder = 4;
              subGroup.add(minor);
            }
          }
        };

        const addBalloonDumbbell = (origin: THREE.Vector3, axisDir: THREE.Vector3) => {
          const dir = axisDir.clone().normalize();
          const negDir = dir.clone().negate();

          // Twin opposing blown-glass balloons meeting cleanly at the nucleus nodal plane
          const posLobe = new THREE.Mesh(pBalloonGeo, posBalloonMat);
          posLobe.position.copy(origin).addScaledVector(dir, 0.06);
          posLobe.quaternion.setFromUnitVectors(_vUp, dir);
          posLobe.renderOrder = 6;

          const negLobe = new THREE.Mesh(pBalloonGeo, negBalloonMat);
          negLobe.position.copy(origin).addScaledVector(negDir, 0.06);
          negLobe.quaternion.setFromUnitVectors(_vUp, negDir);
          negLobe.renderOrder = 6;

          subGroup.add(posLobe, negLobe);
        };

        for (const atom of visibleAtoms) {
          if (atom.element === 'H') continue;
          const adjAtoms = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) => atomById.get(b.fromId === atom.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));

          const origin = new THREE.Vector3(atom.x, atom.y, atom.z);

          if (atom.hybridization === 'SP2' && adjAtoms.length >= 1) {
            if (showPiLobes) {
              let normal = new THREE.Vector3(0, 0, 1);
              if (adjAtoms.length >= 2) {
                const v1 = new THREE.Vector3(
                  adjAtoms[0].x - atom.x,
                  adjAtoms[0].y - atom.y,
                  adjAtoms[0].z - atom.z,
                );
                const v2 = new THREE.Vector3(
                  adjAtoms[1].x - atom.x,
                  adjAtoms[1].y - atom.y,
                  adjAtoms[1].z - atom.z,
                );
                const cross = new THREE.Vector3().crossVectors(v1, v2);
                if (cross.lengthSq() > 1e-4) normal = cross.normalize();
              } else {
                const v1 = new THREE.Vector3(
                  adjAtoms[0].x - atom.x,
                  adjAtoms[0].y - atom.y,
                  adjAtoms[0].z - atom.z,
                ).normalize();
                const ref =
                  Math.abs(v1.z) < 0.8 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
                normal = new THREE.Vector3().crossVectors(v1, ref).normalize();
              }
              addBalloonDumbbell(origin, normal);
            }
            if (showHybridLobes && !isBondLine) {
              addHybridBalloons(origin, adjAtoms, sp2BalloonMat, 1.04, hybridFocus);
            }
          } else if (atom.hybridization === 'SP' && adjAtoms.length >= 1) {
            if (showPiLobes) {
              const bondAxis = new THREE.Vector3(
                adjAtoms[0].x - atom.x,
                adjAtoms[0].y - atom.y,
                adjAtoms[0].z - atom.z,
              ).normalize();
              const ref = Math.abs(bondAxis.y) < 0.85 ? _vUp : new THREE.Vector3(1, 0, 0);
              const perp1 = new THREE.Vector3().crossVectors(bondAxis, ref).normalize();
              const perp2 = new THREE.Vector3().crossVectors(bondAxis, perp1).normalize();
              addBalloonDumbbell(origin, perp1);
              addBalloonDumbbell(origin, perp2);
            }
            if (showHybridLobes && !isBondLine) {
              addHybridBalloons(origin, adjAtoms, spBalloonMat, 1.08, hybridFocus);
            }
          } else if (
            showHybridLobes &&
            !isBondLine &&
            atom.hybridization === 'SP3' &&
            (atom.element === 'C' || hybridFocus || opts.arBoostHybrid) &&
            (atom.id === opts.selectedId ||
              atom.chiralLabel ||
              hybridFocus ||
              opts.arBoostHybrid ||
              mol.atoms.length <= 12)
          ) {
            addHybridBalloons(origin, adjAtoms, sp3BalloonMat, 1.02, hybridFocus);
          }
        }
      }

      // 3b. Animated VSEPR Electron-Density Lobes, Bonding Clouds & Lone-Pair Repulsion Vectors
      if (opts.showVsepr && !opts.isMirrorClone && !isSpaceFilling) {
        const vseprRep = analyzeMoleculeVsepr3D(mol, opts.selectedId);

        if (vseprRep.lonePairs.length > 0) {
          const lpOuterMat = new THREE.MeshPhysicalMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 0.34,
            roughness: 0.14,
            metalness: 0.04,
            clearcoat: 1.0,
            clearcoatRoughness: 0.06,
            sheen: 0.95,
            sheenRoughness: 0.2,
            sheenColor: new THREE.Color(0xfef3c7),
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
            side: THREE.FrontSide,
          });
          const lpInnerMat = new THREE.MeshPhysicalMaterial({
            color: 0xfde68a,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.55,
            roughness: 0.12,
            metalness: 0.02,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
            side: THREE.FrontSide,
          });
          const lpDotsMat = new THREE.MeshPhysicalMaterial({
            color: 0xfef08a,
            emissive: 0xfbbf24,
            emissiveIntensity: 0.92,
            roughness: 0.15,
            metalness: 0.1,
            clearcoat: 0.9,
          });

          const lpCount = vseprRep.lonePairs.length;
          const lpOuterInst = new THREE.InstancedMesh(lpBalloonGeo, lpOuterMat, lpCount);
          const lpInnerInst = new THREE.InstancedMesh(lpBalloonGeo, lpInnerMat, lpCount);
          const lpDotsInst = new THREE.InstancedMesh(
            lodSphereGeos[currentLodTier],
            lpDotsMat,
            lpCount * 2,
          );
          lpOuterInst.renderOrder = 6;
          lpInnerInst.renderOrder = 5;
          lpDotsInst.renderOrder = 7;
          lpOuterInst.frustumCulled = false;
          lpInnerInst.frustumCulled = false;
          lpDotsInst.frustumCulled = false;
          lodTrackedSpheres.push(lpDotsInst);

          for (let i = 0; i < lpCount; i++) {
            const lp = vseprRep.lonePairs[i];
            const dir = new THREE.Vector3(lp.direction[0], lp.direction[1], lp.direction[2]).normalize();
            const ref = Math.abs(dir.y) < 0.82 ? _vUp : new THREE.Vector3(1, 0, 0);
            const p1 = new THREE.Vector3().crossVectors(dir, ref).normalize();
            const p2 = new THREE.Vector3().crossVectors(dir, p1).normalize();
            const isTbp = lp.isEquatorialTbp;
            vseprAnim.lpRecords.push({
              ox: lp.origin[0],
              oy: lp.origin[1],
              oz: lp.origin[2],
              dx: dir.x,
              dy: dir.y,
              dz: dir.z,
              p1x: p1.x,
              p1y: p1.y,
              p1z: p1.z,
              p2x: p2.x,
              p2y: p2.y,
              p2z: p2.z,
              phase: lp.phaseOffset,
              widthScale: isTbp ? 1.14 : 1.0,
              lengthScale: isTbp ? 1.12 : 1.0,
            });
            lpOuterInst.setColorAt(
              i,
              _colorScratch.set(isTbp ? '#FB923C' : '#F59E0B'),
            );
          }
          if (lpOuterInst.instanceColor) lpOuterInst.instanceColor.needsUpdate = true;

          subGroup.add(lpInnerInst, lpOuterInst, lpDotsInst);
          vseprAnim.lpOuterInst = lpOuterInst;
          vseprAnim.lpInnerInst = lpInnerInst;
          vseprAnim.lpDotsInst = lpDotsInst;
          vseprAnim.hasAnimatedItems = true;
        }

        if (vseprRep.bondClouds.length > 0 && !isBondLine) {
          const bCloudMat = new THREE.MeshPhysicalMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.24,
            roughness: 0.16,
            metalness: 0.02,
            clearcoat: 0.85,
            transparent: true,
            opacity: 0.17,
            depthWrite: false,
            side: THREE.FrontSide,
          });
          const bCloudInst = new THREE.InstancedMesh(
            bondCloudGeo,
            bCloudMat,
            vseprRep.bondClouds.length,
          );
          bCloudInst.renderOrder = 3;
          bCloudInst.frustumCulled = false;

          for (const bc of vseprRep.bondClouds) {
            vseprAnim.bondCloudRecords.push({
              mx: bc.midpoint[0],
              my: bc.midpoint[1],
              mz: bc.midpoint[2],
              dx: bc.direction[0],
              dy: bc.direction[1],
              dz: bc.direction[2],
              length: bc.length,
              radius: bc.order >= 2 ? 0.34 : 0.28,
              phase: bc.phaseOffset,
            });
          }

          subGroup.add(bCloudInst);
          vseprAnim.bondCloudInst = bCloudInst;
          vseprAnim.hasAnimatedItems = true;
        }

        if (vseprRep.repulsionVectors.length > 0) {
          const arcColorEntries: string[] = [];
          const shaftColorEntries: string[] = [];
          const arrowColorEntries: string[] = [];

          for (const rv of vseprRep.repulsionVectors) {
            const arcSteps = 5;
            const arcRadius = rv.kind === 'LP-LP' ? 1.06 : 0.9;
            const uFrom = new THREE.Vector3(
              rv.fromDirection[0],
              rv.fromDirection[1],
              rv.fromDirection[2],
            ).normalize();
            const uTo = new THREE.Vector3(
              rv.toDirection[0],
              rv.toDirection[1],
              rv.toDirection[2],
            ).normalize();
            const colorHex = rv.kind === 'LP-LP' ? '#FB7185' : '#22D3EE';

            // Curved repulsion arc between LP-LP or LP-BP
            for (let s = 0; s < arcSteps; s++) {
              const t0 = 0.14 + (0.72 * s) / arcSteps;
              const t1 = 0.14 + (0.72 * (s + 0.66)) / arcSteps;
              const p0 = new THREE.Vector3().lerpVectors(uFrom, uTo, t0);
              const p1 = new THREE.Vector3().lerpVectors(uFrom, uTo, t1);
              if (p0.lengthSq() < 1e-4 || p1.lengthSq() < 1e-4) continue;
              p0.normalize();
              p1.normalize();
              const midUnit = new THREE.Vector3().addVectors(p0, p1).normalize();
              const tang = new THREE.Vector3().subVectors(p1, p0);
              const segLen = Math.max(0.05, tang.length() * arcRadius);
              tang.normalize();

              vseprAnim.repArcRecords.push({
                ox: rv.origin[0],
                oy: rv.origin[1],
                oz: rv.origin[2],
                mx: midUnit.x,
                my: midUnit.y,
                mz: midUnit.z,
                tx: tang.x,
                ty: tang.y,
                tz: tang.z,
                segLen,
                radius: rv.kind === 'LP-LP' ? 0.036 : 0.028,
                arcRadius,
                phase: rv.phaseOffset,
                waveIdx: s,
              });
              arcColorEntries.push(colorHex);
            }

            if (rv.kind === 'LP-LP') {
              // Dual outward repulsion arrowheads pushing LP1 and LP2 apart
              const pushA = new THREE.Vector3(
                rv.pushDirection[0],
                rv.pushDirection[1],
                rv.pushDirection[2],
              ).normalize();
              const pushB = pushA.clone().negate();

              const baseA = uFrom.clone().multiplyScalar(1.06);
              const baseB = uTo.clone().multiplyScalar(1.06);

              vseprAnim.repShaftRecords.push(
                {
                  ox: rv.origin[0],
                  oy: rv.origin[1],
                  oz: rv.origin[2],
                  bx: baseA.x + pushA.x * 0.14,
                  by: baseA.y + pushA.y * 0.14,
                  bz: baseA.z + pushA.z * 0.14,
                  ux: pushA.x,
                  uy: pushA.y,
                  uz: pushA.z,
                  scaleA: 0.034,
                  scaleB: 0.28,
                  phase: rv.phaseOffset,
                },
                {
                  ox: rv.origin[0],
                  oy: rv.origin[1],
                  oz: rv.origin[2],
                  bx: baseB.x + pushB.x * 0.14,
                  by: baseB.y + pushB.y * 0.14,
                  bz: baseB.z + pushB.z * 0.14,
                  ux: pushB.x,
                  uy: pushB.y,
                  uz: pushB.z,
                  scaleA: 0.034,
                  scaleB: 0.28,
                  phase: rv.phaseOffset,
                },
              );
              shaftColorEntries.push('#FB7185', '#FB7185');

              vseprAnim.repArrowRecords.push(
                {
                  ox: rv.origin[0],
                  oy: rv.origin[1],
                  oz: rv.origin[2],
                  bx: baseA.x + pushA.x * 0.34,
                  by: baseA.y + pushA.y * 0.34,
                  bz: baseA.z + pushA.z * 0.34,
                  ux: pushA.x,
                  uy: pushA.y,
                  uz: pushA.z,
                  scaleA: 0.092,
                  scaleB: 0.2,
                  phase: rv.phaseOffset,
                },
                {
                  ox: rv.origin[0],
                  oy: rv.origin[1],
                  oz: rv.origin[2],
                  bx: baseB.x + pushB.x * 0.34,
                  by: baseB.y + pushB.y * 0.34,
                  bz: baseB.z + pushB.z * 0.34,
                  ux: pushB.x,
                  uy: pushB.y,
                  uz: pushB.z,
                  scaleA: 0.092,
                  scaleB: 0.2,
                  phase: rv.phaseOffset,
                },
              );
              arrowColorEntries.push('#FB7185', '#FB7185');
            } else {
              // LP-BP directional push pushing bonding pair away from lone pair
              const push = new THREE.Vector3(
                rv.pushDirection[0],
                rv.pushDirection[1],
                rv.pushDirection[2],
              ).normalize();
              const baseAnchor = uTo.clone().multiplyScalar(0.68);

              vseprAnim.repShaftRecords.push({
                ox: rv.origin[0],
                oy: rv.origin[1],
                oz: rv.origin[2],
                bx: baseAnchor.x + push.x * 0.1,
                by: baseAnchor.y + push.y * 0.1,
                bz: baseAnchor.z + push.z * 0.1,
                ux: push.x,
                uy: push.y,
                uz: push.z,
                scaleA: 0.025,
                scaleB: 0.19,
                phase: rv.phaseOffset,
              });
              shaftColorEntries.push('#22D3EE');

              vseprAnim.repArrowRecords.push({
                ox: rv.origin[0],
                oy: rv.origin[1],
                oz: rv.origin[2],
                bx: baseAnchor.x + push.x * 0.24,
                by: baseAnchor.y + push.y * 0.24,
                bz: baseAnchor.z + push.z * 0.24,
                ux: push.x,
                uy: push.y,
                uz: push.z,
                scaleA: 0.072,
                scaleB: 0.15,
                phase: rv.phaseOffset,
              });
              arrowColorEntries.push('#22D3EE');
            }
          }

          if (vseprAnim.repArcRecords.length > 0) {
            const repArcMat = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: 0x1e293b,
              emissiveIntensity: 0.55,
              roughness: 0.22,
              metalness: 0.15,
              transparent: true,
              opacity: 0.88,
            });
            const repArcInst = new THREE.InstancedMesh(
              lodCylGeos[currentLodTier],
              repArcMat,
              vseprAnim.repArcRecords.length,
            );
            for (let i = 0; i < arcColorEntries.length; i++) {
              repArcInst.setColorAt(i, _colorScratch.set(arcColorEntries[i]));
            }
            if (repArcInst.instanceColor) repArcInst.instanceColor.needsUpdate = true;
            repArcInst.renderOrder = 8;
            repArcInst.frustumCulled = false;
            lodTrackedCyls.push(repArcInst);
            subGroup.add(repArcInst);
            vseprAnim.repArcInst = repArcInst;
          }

          if (vseprAnim.repShaftRecords.length > 0) {
            const repShaftMat = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: 0x0f172a,
              emissiveIntensity: 0.45,
              roughness: 0.22,
              metalness: 0.18,
            });
            const repShaftInst = new THREE.InstancedMesh(
              lodCylGeos[currentLodTier],
              repShaftMat,
              vseprAnim.repShaftRecords.length,
            );
            for (let i = 0; i < shaftColorEntries.length; i++) {
              repShaftInst.setColorAt(i, _colorScratch.set(shaftColorEntries[i]));
            }
            if (repShaftInst.instanceColor) repShaftInst.instanceColor.needsUpdate = true;
            repShaftInst.renderOrder = 8;
            repShaftInst.frustumCulled = false;
            lodTrackedCyls.push(repShaftInst);
            subGroup.add(repShaftInst);
            vseprAnim.repShaftInst = repShaftInst;
          }

          if (vseprAnim.repArrowRecords.length > 0) {
            const repArrowMat = new THREE.MeshPhysicalMaterial({
              color: 0xffffff,
              emissive: 0x0f172a,
              emissiveIntensity: 0.45,
              roughness: 0.2,
              metalness: 0.2,
              clearcoat: 0.85,
            });
            const repArrowInst = new THREE.InstancedMesh(
              lodConeGeos[currentLodTier],
              repArrowMat,
              vseprAnim.repArrowRecords.length,
            );
            for (let i = 0; i < arrowColorEntries.length; i++) {
              repArrowInst.setColorAt(i, _colorScratch.set(arrowColorEntries[i]));
            }
            if (repArrowInst.instanceColor) repArrowInst.instanceColor.needsUpdate = true;
            repArrowInst.renderOrder = 8;
            repArrowInst.frustumCulled = false;
            lodTrackedCones.push(repArrowInst);
            subGroup.add(repArrowInst);
            vseprAnim.repArrowInst = repArrowInst;
          }

          vseprAnim.hasAnimatedItems = true;
        }

        if (vseprAnim.hasAnimatedItems) {
          updateVseprAnimation(performance.now() * 0.001);
        }
      }

      // 4. Symmetry Layer: Auto-detected POS (σ planes), COS (i center), and AOS (S_n improper axes)
      if (opts.showSymmetry && !opts.isMirrorClone) {
        const symRep = propsRef.current.symmetrySummaryReport;

        // 4a. POS (Plane(s) of Symmetry σ — Teal translucent mirror planes, max 3 for clarity)
        const posPlanes = symRep.posPlanes.slice(0, 3);
        for (let pIdx = 0; pIdx < posPlanes.length; pIdx++) {
          const sp = posPlanes[pIdx];
          const planeGeo = new THREE.PlaneGeometry(5.6, 5.6);
          const planeMat = new THREE.MeshPhysicalMaterial({
            color: 0x2dd4bf,
            emissive: 0x14b8a6,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: pIdx === 0 ? 0.16 : 0.08,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const planeMesh = new THREE.Mesh(planeGeo, planeMat);
          planeMesh.position.set(sp.center[0], sp.center[1], sp.center[2]);
          const normal = new THREE.Vector3(sp.normal[0], sp.normal[1], sp.normal[2]).normalize();
          planeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
          planeMesh.renderOrder = 4;

          const edges = new THREE.EdgesGeometry(planeGeo);
          const edgeLine = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({
              color: 0x2dd4bf,
              transparent: true,
              opacity: pIdx === 0 ? 0.78 : 0.42,
            }),
          );
          planeMesh.add(edgeLine);
          subGroup.add(planeMesh);
        }

        // 4b. COS (Center of Symmetry / Inversion i — Glowing golden-amber core + antipodal inversion rays)
        if (symRep.cosCenter) {
          const [ix, iy, iz] = symRep.cosCenter.center;
          const cosGeo = new THREE.SphereGeometry(0.24, 24, 18);
          const cosMat = new THREE.MeshPhysicalMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.85,
            roughness: 0.15,
            metalness: 0.2,
            transparent: true,
            opacity: 0.92,
          });
          const cosSphere = new THREE.Mesh(cosGeo, cosMat);
          cosSphere.position.set(ix, iy, iz);
          cosSphere.renderOrder = 9;
          subGroup.add(cosSphere);

          const haloGeo = new THREE.TorusGeometry(0.42, 0.025, 12, 36);
          const haloMat = new THREE.MeshBasicMaterial({
            color: 0xfde68a,
            transparent: true,
            opacity: 0.78,
          });
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.position.set(ix, iy, iz);
          halo.renderOrder = 9;
          subGroup.add(halo);

          // Antipodal inversion vector line passing through i from farthest heavy atom a -> (2c - a)
          const heavyOuter = mol.atoms
            .filter((a) => a.element !== 'H')
            .sort(
              (a, b) =>
                Math.hypot(b.x - ix, b.y - iy, b.z - iz) -
                Math.hypot(a.x - ix, a.y - iy, a.z - iz),
            )[0];
          if (heavyOuter) {
            const pA = new THREE.Vector3(heavyOuter.x, heavyOuter.y, heavyOuter.z);
            const pOpp = new THREE.Vector3(2 * ix - heavyOuter.x, 2 * iy - heavyOuter.y, 2 * iz - heavyOuter.z);
            const invLineGeo = new THREE.BufferGeometry().setFromPoints([pA, pOpp]);
            const invLineMat = new THREE.LineDashedMaterial({
              color: 0xfbbf24,
              dashSize: 0.18,
              gapSize: 0.12,
              transparent: true,
              opacity: 0.82,
            });
            const invLine = new THREE.Line(invLineGeo, invLineMat);
            invLine.computeLineDistances();
            invLine.renderOrder = 8;
            subGroup.add(invLine);
          }
        }

        // 4c. AOS (Alternating / Improper Axis S_n — Magenta-violet rod + perpendicular reflection halo)
        for (const ax of symRep.aosAxes.slice(0, 2)) {
          const dir = new THREE.Vector3(ax.direction[0], ax.direction[1], ax.direction[2]).normalize();
          const axisLen = 4.6;
          const rodGeo = new THREE.CylinderGeometry(0.036, 0.036, axisLen, 14);
          const rodMat = new THREE.MeshPhysicalMaterial({
            color: 0xe879f9,
            emissive: 0xc026d3,
            emissiveIntensity: 0.65,
            roughness: 0.25,
            transparent: true,
            opacity: 0.9,
          });
          const rodMesh = new THREE.Mesh(rodGeo, rodMat);
          rodMesh.position.set(ax.origin[0], ax.origin[1], ax.origin[2]);
          rodMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          rodMesh.renderOrder = 8;
          subGroup.add(rodMesh);

          // End caps showing axis direction
          for (const sign of [1, -1] as const) {
            const capGeo = new THREE.ConeGeometry(0.11, 0.28, 16);
            const capMat = new THREE.MeshPhysicalMaterial({
              color: 0xf0abfc,
              emissive: 0xd946ef,
              emissiveIntensity: 0.7,
              roughness: 0.2,
            });
            const cap = new THREE.Mesh(capGeo, capMat);
            cap.position.set(
              ax.origin[0] + dir.x * (axisLen * 0.5) * sign,
              ax.origin[1] + dir.y * (axisLen * 0.5) * sign,
              ax.origin[2] + dir.z * (axisLen * 0.5) * sign,
            );
            cap.quaternion.setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              sign === 1 ? dir : dir.clone().negate(),
            );
            cap.renderOrder = 8;
            subGroup.add(cap);
          }

          // Perpendicular reflection disc halo indicating S_n = C_n followed by sigma_perp
          const ringGeo = new THREE.RingGeometry(1.78, 1.84, 48);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xe879f9,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const ringMesh = new THREE.Mesh(ringGeo, ringMat);
          ringMesh.position.set(ax.origin[0], ax.origin[1], ax.origin[2]);
          ringMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
          ringMesh.renderOrder = 5;
          subGroup.add(ringMesh);
        }
      }

      // 5. Measurement Ruler Line (2 or 3 selected ruler atoms)
      if (!opts.isMirrorClone && opts.rulerIds.length >= 2) {
        const pts: THREE.Vector3[] = [];
        for (const id of opts.rulerIds) {
          const a = atomById.get(id);
          if (a) pts.push(new THREE.Vector3(a.x, a.y, a.z));
        }
        if (pts.length >= 2) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const lineMat = new THREE.LineBasicMaterial({
            color: 0x2dd4bf,
            linewidth: 2,
          });
          const line = new THREE.Line(lineGeo, lineMat);
          line.renderOrder = 10;
          subGroup.add(line);
        }
      }

      // 6. Hybridization Molecular Planes & E/Z Divider Layer
      if (opts.showHybridPlanes && !opts.isMirrorClone) {
        const sp2Atoms = mol.atoms.filter((a) => a.element === 'C' && a.hybridization === 'SP2');
        const sp3Atoms = mol.atoms.filter((a) => a.element === 'C' && a.hybridization === 'SP3');
        const spAtoms = mol.atoms.filter((a) => a.element === 'C' && a.hybridization === 'SP');

        for (const atom of sp2Atoms.slice(0, 8)) {
          const adj = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) => atomById.get(b.fromId === atom.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));
          if (adj.length < 2) continue;

          const v1 = new THREE.Vector3(adj[0].x - atom.x, adj[0].y - atom.y, adj[0].z - atom.z);
          const v2 = new THREE.Vector3(adj[1].x - atom.x, adj[1].y - atom.y, adj[1].z - atom.z);
          const normal = new THREE.Vector3().crossVectors(v1, v2);
          if (normal.lengthSq() < 1e-4) continue;
          normal.normalize();

          const diskGeo = new THREE.CircleGeometry(1.52, 36);
          const diskMat = new THREE.MeshBasicMaterial({
            color: 0x8165ff,
            transparent: true,
            opacity: 0.14,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const disk = new THREE.Mesh(diskGeo, diskMat);
          disk.position.set(atom.x, atom.y, atom.z);
          disk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
          disk.renderOrder = 3;

          const borderGeo = new THREE.RingGeometry(1.49, 1.53, 40);
          const borderMat = new THREE.MeshBasicMaterial({
            color: 0xa78bfa,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          disk.add(new THREE.Mesh(borderGeo, borderMat));
          subGroup.add(disk);
        }

        for (const bond of mol.bonds) {
          if (bond.order !== 2) continue;
          const a = atomById.get(bond.fromId);
          const b = atomById.get(bond.toId);
          if (!a || !b || a.element !== 'C' || b.element !== 'C') continue;
          const axisDir = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
          const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
          const pStart = mid.clone().addScaledVector(axisDir, -2.5);
          const pEnd = mid.clone().addScaledVector(axisDir, 2.5);
          const ezLineGeo = new THREE.BufferGeometry().setFromPoints([pStart, pEnd]);
          const ezLineMat = new THREE.LineBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.85,
          });
          subGroup.add(new THREE.Line(ezLineGeo, ezLineMat));
        }

        const focalSp3 =
          sp3Atoms.find((a) => a.id === opts.selectedId) ||
          sp3Atoms.find((a) => Boolean(a.chiralLabel)) ||
          sp3Atoms[0];
        if (focalSp3) {
          const adj = mol.bonds
            .filter((b) => b.fromId === focalSp3.id || b.toId === focalSp3.id)
            .map((b) => atomById.get(b.fromId === focalSp3.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));
          if (adj.length >= 4) {
            const makeTetPlane = (n1: Atom3D, n2: Atom3D, hex: number) => {
              const v1 = new THREE.Vector3(n1.x - focalSp3.x, n1.y - focalSp3.y, n1.z - focalSp3.z);
              const v2 = new THREE.Vector3(n2.x - focalSp3.x, n2.y - focalSp3.y, n2.z - focalSp3.z);
              const norm = new THREE.Vector3().crossVectors(v1, v2);
              if (norm.lengthSq() < 1e-4) return;
              norm.normalize();
              const pGeo = new THREE.PlaneGeometry(2.5, 2.5);
              const pMat = new THREE.MeshBasicMaterial({
                color: hex,
                transparent: true,
                opacity: 0.12,
                side: THREE.DoubleSide,
                depthWrite: false,
              });
              const mesh = new THREE.Mesh(pGeo, pMat);
              mesh.position.set(focalSp3.x, focalSp3.y, focalSp3.z);
              mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), norm);
              mesh.add(
                new THREE.LineSegments(
                  new THREE.EdgesGeometry(pGeo),
                  new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.65 }),
                ),
              );
              mesh.renderOrder = 3;
              subGroup.add(mesh);
            };
            makeTetPlane(adj[0], adj[1], 0x38bdf8);
            makeTetPlane(adj[2], adj[3], 0xfbbf24);
          }
        }

        for (const atom of spAtoms.slice(0, 4)) {
          const adj = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) => atomById.get(b.fromId === atom.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));
          if (adj.length < 1) continue;
          const dir = new THREE.Vector3(adj[0].x - atom.x, adj[0].y - atom.y, adj[0].z - atom.z).normalize();
          const origin = new THREE.Vector3(atom.x, atom.y, atom.z);
          const axisGeo = new THREE.BufferGeometry().setFromPoints([
            origin.clone().addScaledVector(dir, -2.4),
            origin.clone().addScaledVector(dir, 2.4),
          ]);
          subGroup.add(
            new THREE.Line(
              axisGeo,
              new THREE.LineBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.85 }),
            ),
          );
        }
      }
    };

    const rebuildScene = () => {
      clearTimeout(bondPulseTimerId);
      resetVseprAnim();
      disposeGroupChildren(moleculeGroup);
      atomMeshes.length = 0;
      bondMeshes.length = 0;
      lodTrackedSpheres.length = 0;
      lodTrackedCyls.length = 0;
      lodTrackedCones.length = 0;

      const {
        molecule: mol,
        renderStyle: style,
        selectedAtomId: selId,
        selectedAtomIds: selIds,
        showOrbitals: orb,
        showHybridPlanes: hybPlanes,
        showChiral: chi,
        showSymmetry: sym,
        showHydrogens: hyd,
        showEffects: eff,
        showVsepr: vseprOn,
        rulerAtomIds: rIds,
        mirrorOverlay: mOv,
        ghostOverlay: gOv,
        arConfig: ar,
      } = propsRef.current;

      // Apply transparent AR Desk Projection transform & grounded anchor reticle
      if (ar?.enabled) {
        scene.background = null;
        scene.fog = null;
        renderer.setClearColor(0x000000, 0);
        stageGroup.visible = false;
        arDeskGroup.visible = true;
        arDeskGroup.position.set(ar.offsetX, 0, ar.offsetZ);
        arDeskGroup.scale.setScalar(Math.max(0.6, ar.scale * 0.95));

        const anchorColor = ar.placed && !ar.repositionMode ? 0x34d399 : 0x38bdf8;
        arRingMat.color.setHex(anchorColor);
        arInnerRingMat.color.setHex(anchorColor);
        arBracketMat.color.setHex(anchorColor);
        arPlumbLine.scale.y = Math.max(0.35, ar.elevation * 0.6);

        moleculeGroup.position.set(ar.offsetX, ar.elevation, ar.offsetZ);
        moleculeGroup.scale.setScalar(ar.scale);
        moleculeGroup.rotation.set(0, (ar.rotationYDeg * Math.PI) / 180, 0);
      } else {
        scene.background = new THREE.Color(0x050814);
        scene.fog = new THREE.FogExp2(0x050814, 0.018);
        renderer.setClearColor(0x050814, 1);
        stageGroup.visible = true;
        arDeskGroup.visible = false;
        moleculeGroup.position.set(0, 0, 0);
        moleculeGroup.scale.setScalar(1);
        moleculeGroup.rotation.set(0, 0, 0);
      }

      if (gOv && !ar?.enabled) {
        const sep = gOv.separationFactor * 2.35;
        buildMoleculeMeshes(moleculeGroup, mol, {
          renderStyle: style,
          xOffset: -sep,
          selectedId: selId,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: chi,
          showSymmetry: false,
          showHydrogens: hyd,
          showEffects: false,
          rulerIds: [],
        });
        buildMoleculeMeshes(moleculeGroup, gOv.molecule, {
          renderStyle: style,
          isMirrorClone: true,
          xOffset: sep,
          selectedId: null,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: false,
          showSymmetry: false,
          showHydrogens: hyd,
          showEffects: false,
          rulerIds: [],
        });
        if (gOv.showMirrorPlane) {
          const mGeo = new THREE.PlaneGeometry(5.8, 5.8);
          const mMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.12 * Math.max(0.25, gOv.separationFactor),
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const mirrorMesh = new THREE.Mesh(mGeo, mMat);
          mirrorMesh.rotation.y = Math.PI / 2;
          mirrorMesh.add(
            new THREE.LineSegments(
              new THREE.EdgesGeometry(mGeo),
              new THREE.LineBasicMaterial({ color: 0x38bdf8, opacity: 0.65, transparent: true }),
            ),
          );
          moleculeGroup.add(mirrorMesh);
        }
      } else if (mOv?.enabled && !ar?.enabled) {
        const sep = (1 - mOv.superimposeFactor) * 2.4;
        buildMoleculeMeshes(moleculeGroup, mol, {
          renderStyle: style,
          xOffset: -sep,
          selectedId: selId,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: chi,
          showSymmetry: false,
          showHydrogens: hyd,
          showEffects: false,
          rulerIds: [],
        });
        const mirroredMol: Molecule3D = {
          ...mol,
          atoms: mol.atoms.map((a) => ({ ...a, x: -a.x })),
        };
        buildMoleculeMeshes(moleculeGroup, mirroredMol, {
          renderStyle: style,
          isMirrorClone: true,
          xOffset: sep,
          selectedId: null,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: false,
          showSymmetry: false,
          showHydrogens: hyd,
          showEffects: false,
          rulerIds: [],
        });

        const mGeo = new THREE.PlaneGeometry(5.8, 5.8);
        const mMat = new THREE.MeshBasicMaterial({
          color: 0x2dd4bf,
          transparent: true,
          opacity: 0.14 * (1 - mOv.superimposeFactor * 0.7),
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mirrorMesh = new THREE.Mesh(mGeo, mMat);
        mirrorMesh.rotation.y = Math.PI / 2;
        mirrorMesh.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(mGeo),
            new THREE.LineBasicMaterial({ color: 0x2dd4bf, opacity: 0.7, transparent: true }),
          ),
        );
        moleculeGroup.add(mirrorMesh);
      } else {
        buildMoleculeMeshes(moleculeGroup, mol, {
          renderStyle: style,
          selectedId: selId,
          selectedIds: selIds,
          showOrbitals: orb,
          orbitalMode: ar?.enabled ? ar.orbitalMode : propsRef.current.orbitalMode,
          arBoostHybrid: Boolean(ar?.enabled),
          showHybridPlanes: hybPlanes,
          showChiral: chi,
          showSymmetry: sym,
          showHydrogens: hyd,
          showEffects: eff,
          showVsepr: vseprOn,
          rulerIds: rIds,
        });
      }

      containerRef.current?.setAttribute('data-lod-tier', currentLodTier);
      requestRender();
    };

    const animateToPlane = (plane: ViewPlanePreset) => {
      const { molecule: mol, arConfig: ar, ghostOverlay: gOv } = propsRef.current;
      let maxR = 2.1;
      for (const a of mol.atoms) {
        const r = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
        if (r > maxR) maxR = r;
      }
      if (gOv) {
        maxR = Math.max(maxR, 3.2);
      }
      const portraitScale = camera.aspect < 1 ? 1 / Math.max(0.68, camera.aspect) : 1;
      const dist = Math.min(24, Math.max(6.4, maxR * 2.95) * portraitScale);

      if (ar?.enabled) {
        const rig = computeArCameraRig(ar.deskTiltDeg, dist * 1.4, ar.elevation * 0.72);
        camTargetPos.set(rig.x, rig.y, rig.z);
        camTargetUp.set(0, 1, 0);
        camLookTarget.set(ar.offsetX * 0.25, rig.targetY, ar.offsetZ * 0.25);
        camAnimActive = true;
        requestRender();
        return;
      }

      const target = computeCameraPositionForPlane(plane, dist);
      camTargetPos.copy(target.pos);
      camTargetUp.copy(target.up);
      camLookTarget.copy(_originZero);
      camAnimActive = true;
      requestRender();
    };

    let isApplyingExternalCamera = false;
    let userDragging = false;
    let isActiveDriver = false;

    const emitCameraPose = () => {
      const bus = propsRef.current.cameraSyncBus;
      const cb = callbacksRef.current.onCameraChange;
      if (!bus && !cb) return;
      const signX = propsRef.current.mirrorCameraX ? -1 : 1;
      const pose = {
        position: [camera.position.x * signX, camera.position.y, camera.position.z] as [
          number,
          number,
          number,
        ],
        target: [controls.target.x * signX, controls.target.y, controls.target.z] as [
          number,
          number,
          number,
        ],
        up: [camera.up.x * signX, camera.up.y, camera.up.z] as [number, number, number],
        sourceId: propsRef.current.cameraSyncId,
      };
      if (bus) bus.emit(pose);
      if (cb) cb(pose);
    };

    const applyExternalCamera = (pose: SyncedCameraPose) => {
      if (pose.sourceId === propsRef.current.cameraSyncId) return;
      camAnimActive = false;
      isActiveDriver = false;
      isApplyingExternalCamera = true;
      const signX = propsRef.current.mirrorCameraX ? -1 : 1;
      camera.position.set(pose.position[0] * signX, pose.position[1], pose.position[2]);
      controls.target.set(pose.target[0] * signX, pose.target[1], pose.target[2]);
      camera.up.set(pose.up[0] * signX, pose.up[1], pose.up[2]).normalize();
      // Temporarily snap OrbitControls without damping fightback so sibling stays locked 1:1
      const prevDamp = controls.enableDamping;
      controls.enableDamping = false;
      isUpdatingControls = true;
      controls.update();
      isUpdatingControls = false;
      controls.enableDamping = prevDamp;
      isApplyingExternalCamera = false;
      requestRender();
    };

    controls.addEventListener('change', () => {
      if (!isUpdatingControls) {
        requestRender();
        if (
          !isApplyingExternalCamera &&
          !camAnimActive &&
          (userDragging || isActiveDriver) &&
          !controls.enableDamping
        ) {
          emitCameraPose();
        }
      }
    });
    controls.addEventListener('start', () => {
      camAnimActive = false;
      userDragging = true;
      isActiveDriver = true;
    });
    controls.addEventListener('end', () => {
      userDragging = false;
      if (!controls.enableDamping) {
        isActiveDriver = false;
      }
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const distSq = (e.clientX - downX) ** 2 + (e.clientY - downY) ** 2;
      if (distSq > 25) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const ar = propsRef.current.arConfig;
      if (ar?.enabled && (!ar.placed || ar.repositionMode)) {
        const mapped = projectScreenTapToDeskPlane(pointerNdc.x, pointerNdc.y, ar.deskTiltDeg);
        callbacksRef.current.onTapDesk?.(mapped.offsetX, mapped.offsetZ);
        return;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(atomMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        let hitId: number | undefined;
        let hitElement: string | undefined;
        if (
          typeof hit.instanceId === 'number' &&
          Array.isArray(hit.object.userData?.instanceAtomMeta)
        ) {
          const meta = hit.object.userData.instanceAtomMeta[hit.instanceId] as
            | { atomId: number; element: string }
            | undefined;
          hitId = meta?.atomId;
          hitElement = meta?.element;
        } else {
          hitId = hit.object.userData?.atomId;
          hitElement = hit.object.userData?.element as string | undefined;
        }
        if (typeof hitId === 'number') {
          triggerSensoryFeedback('atomSelect', { element: hitElement });
          callbacksRef.current.onSelectBond?.(null);
          callbacksRef.current.onSelectAtom?.(hitId, {
            shiftKey: e.shiftKey,
            ctrlKey: e.ctrlKey,
            metaKey: e.metaKey,
          });
        }
        return;
      }

      const bondHits = raycaster.intersectObjects(bondMeshes, false);
      if (bondHits.length > 0) {
        const bHit = bondHits[0];
        let info: SelectedBondInfo | undefined;
        if (
          typeof bHit.instanceId === 'number' &&
          Array.isArray(bHit.object.userData?.instanceBondMeta)
        ) {
          info = bHit.object.userData.instanceBondMeta[bHit.instanceId] ?? undefined;
        } else {
          info = bHit.object.userData?.bondInfo as SelectedBondInfo | undefined;
        }

        if (info) {
          triggerSensoryFeedback('bondInteract', {
            bondOrder: info.order,
            bondStereo: info.stereo,
          });
          // Subtle 240ms luminous cyan pulse on the tapped 3D bond (supports both InstancedMesh & Wedge Mesh)
          const instancedRestores: Array<{
            inst: THREE.InstancedMesh;
            indices: Array<{ idx: number; hex: string }>;
          }> = [];
          const meshRestores: Array<{ mesh: THREE.Mesh; mat: THREE.Material | THREE.Material[] }> = [];

          for (const m of bondMeshes) {
            if (m instanceof THREE.InstancedMesh && Array.isArray(m.userData?.instanceBondMeta)) {
              const metaArr = m.userData.instanceBondMeta as Array<SelectedBondInfo | null>;
              const origColors = m.userData.instanceOriginalColors as string[];
              const changed: Array<{ idx: number; hex: string }> = [];
              for (let idx = 0; idx < metaArr.length; idx++) {
                const bi = metaArr[idx];
                if (bi && bi.fromId === info.fromId && bi.toId === info.toId) {
                  m.setColorAt(idx, _colorScratch.set('#38BDF8'));
                  changed.push({ idx, hex: origColors[idx] ?? '#CBD5E1' });
                }
              }
              if (changed.length > 0 && m.instanceColor) {
                m.instanceColor.needsUpdate = true;
                instancedRestores.push({ inst: m, indices: changed });
              }
            } else {
              const bi = m.userData?.bondInfo as SelectedBondInfo | undefined;
              if (bi && bi.fromId === info.fromId && bi.toId === info.toId) {
                meshRestores.push({ mesh: m, mat: m.material });
                m.material = bondPulseMat;
              }
            }
          }

          requestRender();
          clearTimeout(bondPulseTimerId);
          bondPulseTimerId = window.setTimeout(() => {
            if (disposed) return;
            for (const { inst, indices } of instancedRestores) {
              for (const { idx, hex } of indices) {
                inst.setColorAt(idx, _colorScratch.set(hex));
              }
              if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
            }
            for (const { mesh, mat } of meshRestores) {
              if (mesh.material === bondPulseMat) {
                mesh.material = mat;
              }
            }
            requestRender();
          }, 240);
          callbacksRef.current.onSelectBond?.(info);
        }
        return;
      }

      callbacksRef.current.onSelectBond?.(null);
      callbacksRef.current.onSelectAtom?.(null, {
        shiftKey: e.shiftKey,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
      });
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
      rebuildScene();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nw = Math.max(Math.floor(entry.contentRect.width), 200);
      const nh = Math.max(Math.floor(entry.contentRect.height), 180);
      const nextAspect = nw / nh;
      camera.aspect = nextAspect;
      camera.fov = computeResponsiveFov(nextAspect);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    resizeObserver.observe(mount);

    engineRef.current = {
      scene,
      camera,
      renderer,
      controls,
      moleculeGroup,
      atomMeshes,
      requestRender,
      animateToPlane,
      applyExternalCamera,
      rebuildScene,
      isSoftwareGl,
    };

    if (canvasExportRef) {
      canvasExportRef.current = () => {
        renderer.render(scene, camera);
        return renderer.domElement;
      };
    }

    rebuildScene();
    animateToPlane(viewPlane);

    return () => {
      disposed = true;
      if (canvasExportRef) canvasExportRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(syncTimerId);
      clearTimeout(bondPulseTimerId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroupChildren(moleculeGroup);
      bondPulseMat.dispose();
      sharedGeos.forEach((g) => g.dispose());
      glowTex.dispose();
      glowDiscGeo.dispose();
      glowDiscMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      midRingGeo.dispose();
      innerRingGeo.dispose();
      accentRingMat.dispose();
      ticksGeo.dispose();
      ticksMat.dispose();
      xLineGeo.dispose();
      zLineGeo.dispose();
      axisLineMat.dispose();
      arShadowTex.dispose();
      arShadowGeo.dispose();
      arShadowMat.dispose();
      arOuterRingGeo.dispose();
      arRingMat.dispose();
      arInnerRingGeo.dispose();
      arInnerRingMat.dispose();
      arGridGeo.dispose();
      arGridMat.dispose();
      arBracketGeo.dispose();
      arBracketMat.dispose();
      arPlumbGeo.dispose();
      arPlumbMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.rebuildScene();
  }, [
    molecule,
    renderStyle,
    selectedAtomId,
    selectedAtomIds,
    showOrbitals,
    orbitalMode,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    showEffects,
    showVsepr,
    rulerAtomIds,
    mirrorOverlay?.enabled,
    mirrorOverlay?.superimposeFactor,
    ghostOverlay?.molecule,
    ghostOverlay?.separationFactor,
    ghostOverlay?.showMirrorPlane,
    arConfig?.enabled,
    arConfig?.placed,
    arConfig?.offsetX,
    arConfig?.offsetZ,
    arConfig?.scale,
    arConfig?.elevation,
    arConfig?.rotationYDeg,
    arConfig?.orbitalMode,
    arConfig?.repositionMode,
  ]);

  useEffect(() => {
    if (!cameraSync) return;
    engineRef.current?.applyExternalCamera(cameraSync);
  }, [cameraSync]);

  // Zero-re-render imperative camera sync subscription
  useEffect(() => {
    if (!cameraSyncBus) return;
    return cameraSyncBus.subscribe((pose) => {
      engineRef.current?.applyExternalCamera(pose);
    });
  }, [cameraSyncBus]);

  useEffect(() => {
    engineRef.current?.animateToPlane(viewPlane);
  }, [
    viewPlane,
    resetTrigger,
    molecule.id,
    arConfig?.enabled,
    arConfig?.deskTiltDeg,
    arConfig?.elevation,
    arConfig?.offsetX,
    arConfig?.offsetZ,
  ]);

  const handleDragOver = (e: React.DragEvent) => {
    if (!onDropBuilderPiece) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    if (isDragOver) setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    setIsDragOver(false);
    if (!onDropBuilderPiece) return;
    e.preventDefault();
    const pieceId = e.dataTransfer.getData('text/stereolab-piece');
    if (!pieceId) return;

    const eng = engineRef.current;
    let targetAtomId: number | null = selectedAtomId ?? null;

    if (eng) {
      const rect = eng.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, eng.camera);
      const hits = rc.intersectObjects(eng.atomMeshes, false);
      if (hits.length > 0) {
        const h0 = hits[0];
        if (
          typeof h0.instanceId === 'number' &&
          Array.isArray(h0.object.userData?.instanceAtomMeta)
        ) {
          const meta = h0.object.userData.instanceAtomMeta[h0.instanceId] as
            | { atomId: number }
            | undefined;
          if (typeof meta?.atomId === 'number') targetAtomId = meta.atomId;
        } else if (typeof h0.object.userData?.atomId === 'number') {
          targetAtomId = h0.object.userData.atomId;
        }
      }
    }
    onDropBuilderPiece(pieceId, targetAtomId);
  };

  const resolvedSelectedIds =
    selectedAtomIds && selectedAtomIds.length > 0
      ? selectedAtomIds
      : selectedAtomId !== null && selectedAtomId !== undefined
        ? [selectedAtomId]
        : [];

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      data-molecule-id={molecule.id}
      data-atom-count={molecule.atoms.length}
      data-selected-count={resolvedSelectedIds.length}
      data-selected-ids={resolvedSelectedIds.join(',')}
      data-view-plane={viewPlane}
      data-render-style={renderStyle}
      data-instanced="true"
      data-lod-tier="high"
      data-ar-mode={arConfig?.enabled ? 'true' : 'false'}
      data-vsepr-active={vseprSummaryCounts.active ? 'true' : 'false'}
      data-lone-pair-count={String(vseprSummaryCounts.lonePairCount)}
      data-symmetry-chiral={symmetrySummaryReport.isChiral ? 'true' : 'false'}
      data-symmetry-pos={symmetrySummaryReport.hasPos ? 'true' : 'false'}
      data-symmetry-cos={symmetrySummaryReport.hasCos ? 'true' : 'false'}
      data-symmetry-aos={symmetrySummaryReport.hasAos ? 'true' : 'false'}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full h-full overflow-hidden select-none touch-none ${
        arConfig?.enabled ? 'bg-transparent' : 'bg-[#050814]'
      } ${
        isDragOver ? 'ring-2 ring-inset ring-[#38BDF8]' : ''
      } ${compact ? 'min-h-[240px]' : 'min-h-[300px]'}`}
    >
      {/* Dedicated isolated WebGL mount node */}
      <div
        ref={canvasMountRef}
        className={`w-full h-full touch-none ${
          arConfig?.enabled && (!arConfig.placed || arConfig.repositionMode)
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Projected razor-sharp 2D (R)/(S), CIP 1–4, and Bond-Line heteroatom labels */}
      <div
        ref={labelsContainerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      />

      {/* Drop target indicator */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-dashed border-[#38BDF8]/80 bg-[#050814]/55 flex items-center justify-center z-20">
          <span className="px-3.5 py-1.5 rounded-lg bg-[#0D1322] border border-[#38BDF8] text-xs font-semibold text-[#38BDF8] whitespace-nowrap">
            Release to snap fragment onto atom
          </span>
        </div>
      )}

      {/* WebGL fallback notice */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050814] text-center p-6 z-20">
          <p className="font-display text-base font-semibold text-[#F1F5F9]">
            {molecule.iupacName}
          </p>
          <p className="font-mono-tabular text-xs text-[#94A3B8] mt-1">
            {molecule.formula} · {molecule.molecularWeight} g/mol
          </p>
          <p className="text-xs text-[#64748B] mt-3 max-w-xs">
            3D WebGL context is unavailable on this browser. Molecular stereochemistry calculations remain active.
          </p>
        </div>
      )}
    </div>
  );
};
