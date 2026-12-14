import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Atom,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  GitBranch,
  Info,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  MessageSquare,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Ruler,
  Save,
  Send,
  SlidersHorizontal,
  Sparkles,
  TableProperties,
  Trash2,
  Undo2,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BondStereo,
  BuilderPiece,
  Molecule3D,
  StereoAnalysisResult,
  ViewPlanePreset,
} from '../types/chemistry';
import {
  analyzeLocalStereochemistry,
  attachBuilderPiece,
  BUILDER_PIECES,
  cycleBondOrderInMolecule,
  deleteAtomFromMolecule,
  flipAlkeneCisTrans,
  invertChiralityAtAtom,
  measureAngle,
  measureDistance,
} from '../chemistry/engine';
import {
  CIS_2_BUTENE,
  DIMETHYLALLENE,
  ETHYNE,
  ISOMER_FAMILIES,
  LACTIC_ACID_R,
  METHANE_CORE,
  STABLE_STRUCTURE_CATALOG,
  STARTER_PRESETS,
  TRANS_2_BUTENE,
} from '../chemistry/presets';
import { analyzeCondensedFormula } from '../chemistry/condensedFormula';
import { analyzeMolecularEffects3D } from '../chemistry/molecularEffects3D';
import { analyzeMoleculeVsepr3D } from '../chemistry/vsepr3D';
import {
  computeMostStableStructure,
  type MostStableResult,
} from '../chemistry/stabilityOptimizer';
import {
  bondLengthConstraintId,
  listMoleculeAngleCandidates,
  removeGeometryConstraint,
  toggleGeometryConstraintLock,
  upsertBondAngleConstraint,
  upsertBondLengthConstraint,
} from '../chemistry/geometryConstraints';
import type { ArOrbitalMode } from '../chemistry/arProjection';
import {
  isByokRequiredError,
  isStaticOrUnconfiguredBackendError,
  runAiChemistryTutor,
  runAiGenerateIsomers,
  runAiStereoAnalysis,
  type HydratedGeneratedIsomer,
} from '../services/geminiClient';
import { generateLocalIsomersForMolecule } from '../chemistry/localIsomerGenerator';
import {
  MolecularViewport3D,
  type MolecularRenderStyle,
  type SelectedBondInfo,
} from './MolecularViewport3D';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';
import { CondensedFormulaChartModal } from './CondensedFormulaChartModal';
import { ArDeskOverlay } from './ArDeskOverlay';

interface LabWorkspaceProps {
  molecule: Molecule3D;
  onChangeMolecule: (next: Molecule3D, pushHistory?: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSaveMolecule: (mol: Molecule3D) => Promise<void>;
  onOpenSettings?: () => void;
  initialArOpen?: boolean;
  onConsumeInitialAr?: () => void;
}

type DockTab = 'studio' | 'builder' | 'condensed';

const isVseprFocusedMolecule = (mol: Molecule3D): boolean => {
  if (mol.id.includes('vsepr')) return true;
  const hasCarbon = mol.atoms.some((a) => a.element === 'C');
  return !hasCarbon && mol.atoms.length <= 8;
};

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({
  molecule,
  onChangeMolecule,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSaveMolecule,
  onOpenSettings,
  initialArOpen = false,
  onConsumeInitialAr,
}) => {
  // 3D Render Style & Visual Layers
  const [renderStyle, setRenderStyle] = useState<MolecularRenderStyle>('ball-and-stick');
  const [arOpen, setArOpen] = useState(initialArOpen);
  const [selectedAtomId, setSelectedAtomId] = useState<number | null>(null);
  const [selectedBond, setSelectedBond] = useState<SelectedBondInfo | null>(null);
  const [viewPlane, setViewPlane] = useState<ViewPlanePreset>('FREE');
  const [resetTrigger, setResetTrigger] = useState(0);
  const [orbitalMode, setOrbitalMode] = useState<ArOrbitalMode>('pi');
  const [showHybridPlanes, setShowHybridPlanes] = useState(false);
  const [showChiral, setShowChiral] = useState(true);
  const [showSymmetry, setShowSymmetry] = useState(
    Boolean(molecule.symmetryPlanes && molecule.symmetryPlanes.length > 0),
  );
  const [showHydrogens, setShowHydrogens] = useState(true);
  const [showEffects, setShowEffects] = useState(true);
  const [showVsepr, setShowVsepr] = useState(() => isVseprFocusedMolecule(molecule));
  const [stabilityBanner, setStabilityBanner] = useState<MostStableResult | null>(null);
  const skipBannerClearRef = useRef(false);

  // Viewport Breathing Room & Focus Modes
  const [hudVisible, setHudVisible] = useState(true);
  const [hudDetailsOpen, setHudDetailsOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);

  // Sleek Dock & Drawer States (starts collapsed on phones so 3D stage fills the screen!)
  const [dockTab, setDockTab] = useState<DockTab>('studio');
  const [dockExpanded, setDockExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [chartOpen, setChartOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : false,
  );
  const [inspectorTab, setInspectorTab] = useState<'stereo' | 'isomers'>('stereo');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1280px)');
    const handleViewportChange = (e: MediaQueryListEvent) => {
      setInspectorOpen(e.matches);
    };
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  useEffect(() => {
    if (!zenMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZenMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zenMode]);

  useEffect(() => {
    if (initialArOpen) {
      setArOpen(true);
      onConsumeInitialAr?.();
    }
  }, [initialArOpen, onConsumeInitialAr]);

  // Builder state
  const [pieceCategory, setPieceCategory] = useState<BuilderPiece['category']>('functional');
  const [builderShowLocks, setBuilderShowLocks] = useState(false);
  const [attachOrder, setAttachOrder] = useState<1 | 2 | 3>(1);
  const [attachStereo, setAttachStereo] = useState<BondStereo>('NONE');

  // Bond length & angle constraint editor state
  const [selectedBondKeyForLock, setSelectedBondKeyForLock] = useState<string>('');
  const [targetLengthInput, setTargetLengthInput] = useState<string>('1.540');
  const [selectedAngleIdForLock, setSelectedAngleIdForLock] = useState<string>('');
  const [targetAngleInput, setTargetAngleInput] = useState<string>('109.5');

  // Ruler & Mirror states
  const [rulerMode, setRulerMode] = useState(false);
  const [rulerAtomIds, setRulerAtomIds] = useState<number[]>([]);
  const [mirrorEnabled, setMirrorEnabled] = useState(false);
  const [superimposeFactor, setSuperimposeFactor] = useState(0);

  // Save & Copy feedback
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [copiedFormula, setCopiedFormula] = useState(false);

  // AI Deep Stereo Analysis
  const [aiAnalysis, setAiAnalysis] = useState<StereoAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNeedsKey, setAiNeedsKey] = useState(false);

  // AI All-Isomers
  const [labIsomers, setLabIsomers] = useState<HydratedGeneratedIsomer[]>([]);
  const [labIsomersLoading, setLabIsomersLoading] = useState(false);
  const [labIsomersError, setLabIsomersError] = useState<string | null>(null);
  const [labIsomersNeedsKey, setLabIsomersNeedsKey] = useState(false);

  // Quick JEE Tutor Q&A
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorNeedsKey, setTutorNeedsKey] = useState(false);

  // Local stereochemistry + condensed formula analysis
  const { annotatedAtoms, summary: localStereo } = useMemo(
    () => analyzeLocalStereochemistry(molecule.atoms, molecule.bonds),
    [molecule.atoms, molecule.bonds],
  );

  const condensedReport = useMemo(
    () => analyzeCondensedFormula(annotatedAtoms, molecule.bonds),
    [annotatedAtoms, molecule.bonds],
  );

  const displayMolecule = useMemo<Molecule3D>(
    () => ({
      ...molecule,
      atoms: annotatedAtoms,
      formula: localStereo.formula,
      molecularWeight: localStereo.molecularWeight,
    }),
    [molecule, annotatedAtoms, localStereo],
  );

  const effectsReport = useMemo(
    () => analyzeMolecularEffects3D(displayMolecule),
    [displayMolecule],
  );

  const vseprReport = useMemo(
    () => analyzeMoleculeVsepr3D(displayMolecule, selectedAtomId),
    [displayMolecule, selectedAtomId],
  );

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
    setAiNeedsKey(false);
    setLabIsomers([]);
    setLabIsomersError(null);
    setLabIsomersNeedsKey(false);
    setTutorAnswer(null);
    setTutorNeedsKey(false);
    setSelectedAtomId(null);
    setSelectedBond(null);
    setSelectedBondKeyForLock('');
    setSelectedAngleIdForLock('');
    setRulerAtomIds([]);
    setShowSymmetry(Boolean(molecule.symmetryPlanes && molecule.symmetryPlanes.length > 0));
    setShowVsepr(isVseprFocusedMolecule(molecule));
    setHudDetailsOpen(false);
    if (skipBannerClearRef.current) {
      skipBannerClearRef.current = false;
    } else {
      setStabilityBanner(null);
    }
  }, [molecule.id]);

  const selectedAtom = useMemo(
    () => displayMolecule.atoms.find((a) => a.id === selectedAtomId) ?? null,
    [displayMolecule.atoms, selectedAtomId],
  );

  const hasCarbonDoubleBond = useMemo(() => {
    const atomMap = new Map(displayMolecule.atoms.map((a) => [a.id, a]));
    return displayMolecule.bonds.some((b) => {
      if (b.order !== 2) return false;
      const a = atomMap.get(b.fromId);
      const c = atomMap.get(b.toId);
      return a?.element === 'C' && c?.element === 'C';
    });
  }, [displayMolecule]);

  const matchingFamily = useMemo(
    () =>
      ISOMER_FAMILIES.find(
        (fam) =>
          fam.formula.replace(/\s+/g, '') === localStereo.formula.replace(/\s+/g, '') ||
          fam.isomers.some((iso) => iso.molecule.id === displayMolecule.id),
      ) ?? null,
    [localStereo.formula, displayMolecule.id],
  );

  const rulerMeasurement = useMemo(() => {
    if (rulerAtomIds.length < 2) return null;
    const atomMap = new Map(displayMolecule.atoms.map((a) => [a.id, a]));
    const a1 = atomMap.get(rulerAtomIds[0]);
    const a2 = atomMap.get(rulerAtomIds[1]);
    if (!a1 || !a2) return null;
    const d12 = measureDistance(a1, a2);
    if (rulerAtomIds.length === 3) {
      const a3 = atomMap.get(rulerAtomIds[2]);
      if (a3) {
        const ang = measureAngle(a1, a2, a3);
        return `${a1.element}${a1.id}–${a2.element}${a2.id}–${a3.element}${a3.id}: ${ang}°`;
      }
    }
    return `${a1.element}${a1.id}–${a2.element}${a2.id}: ${d12} Å`;
  }, [rulerAtomIds, displayMolecule.atoms]);

  const bondCandidates = useMemo(() => {
    const atomMap = new Map(displayMolecule.atoms.map((a) => [a.id, a]));
    return displayMolecule.bonds
      .map((b) => {
        const a1 = atomMap.get(b.fromId);
        const a2 = atomMap.get(b.toId);
        if (!a1 || !a2) return null;
        const sym = b.order === 3 ? '≡' : b.order === 2 ? '=' : '–';
        const dist = measureDistance(a1, a2);
        const isHeavy = a1.element !== 'H' && a2.element !== 'H';
        return {
          id: bondLengthConstraintId(b.fromId, b.toId),
          fromId: b.fromId,
          toId: b.toId,
          label: `${a1.element}#${a1.id}${sym}${a2.element}#${a2.id}`,
          currentDist: dist,
          isHeavy,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => Number(b.isHeavy) - Number(a.isHeavy));
  }, [displayMolecule.atoms, displayMolecule.bonds]);

  const angleCandidates = useMemo(
    () => listMoleculeAngleCandidates(displayMolecule.atoms, displayMolecule.bonds, selectedAtomId),
    [displayMolecule.atoms, displayMolecule.bonds, selectedAtomId],
  );

  const activeLengthConstraints = displayMolecule.constraints?.bondLengths ?? [];
  const activeAngleConstraints = displayMolecule.constraints?.bondAngles ?? [];
  const activeLockedCount =
    activeLengthConstraints.filter((c) => c.locked).length +
    activeAngleConstraints.filter((c) => c.locked).length;
  const totalConstraintsCount =
    activeLengthConstraints.length + activeAngleConstraints.length;

  // Sync bond selection & default targets when bonds/angles/ruler change
  useEffect(() => {
    if (selectedBond) {
      const key = bondLengthConstraintId(selectedBond.fromId, selectedBond.toId);
      const match = bondCandidates.find((c) => c.id === key);
      if (match) {
        setSelectedBondKeyForLock(match.id);
        const existing = activeLengthConstraints.find((c) => c.id === match.id);
        setTargetLengthInput((existing?.targetAngstrom ?? match.currentDist).toFixed(3));
        return;
      }
    }
    const currentValid = bondCandidates.find((c) => c.id === selectedBondKeyForLock);
    if (!currentValid && bondCandidates.length > 0) {
      const first = bondCandidates[0];
      setSelectedBondKeyForLock(first.id);
      const existing = activeLengthConstraints.find((c) => c.id === first.id);
      setTargetLengthInput((existing?.targetAngstrom ?? first.currentDist).toFixed(3));
    }
  }, [selectedBond, bondCandidates, selectedBondKeyForLock, activeLengthConstraints]);

  useEffect(() => {
    if (rulerAtomIds.length === 3) {
      const [aId, vId, cId] = rulerAtomIds;
      const match = angleCandidates.find(
        (cand) =>
          cand.vertexId === vId &&
          ((cand.atomAId === aId && cand.atomCId === cId) ||
            (cand.atomAId === cId && cand.atomCId === aId)),
      );
      if (match) {
        setSelectedAngleIdForLock(match.id);
        const existing = activeAngleConstraints.find((c) => c.id === match.id);
        setTargetAngleInput((existing?.targetDeg ?? match.currentDeg).toFixed(1));
        return;
      }
    }
    const currentValid = angleCandidates.find((c) => c.id === selectedAngleIdForLock);
    if (!currentValid && angleCandidates.length > 0) {
      const first = angleCandidates[0];
      setSelectedAngleIdForLock(first.id);
      const existing = activeAngleConstraints.find((c) => c.id === first.id);
      setTargetAngleInput((existing?.targetDeg ?? first.currentDeg).toFixed(1));
    }
  }, [rulerAtomIds, angleCandidates, selectedAngleIdForLock, activeAngleConstraints]);

  const handleSelectAtom = (atomId: number | null) => {
    setSelectedBond(null);
    if (rulerMode) {
      if (atomId === null) return;
      setRulerAtomIds((prev) => {
        if (prev.includes(atomId)) return prev.filter((x) => x !== atomId);
        const next = [...prev, atomId].slice(-3);
        if (next.length >= 2) {
          triggerSensoryFeedback('rulerMeasure');
        }
        return next;
      });
      return;
    }
    setSelectedAtomId(atomId);
  };

  const handleAttachPiece = (pieceId: string, explicitTargetId?: number | null) => {
    const targetId =
      explicitTargetId !== undefined ? explicitTargetId : selectedAtomId;
    const updated = attachBuilderPiece(
      displayMolecule,
      targetId,
      pieceId,
      attachOrder,
      attachStereo,
    );
    triggerSensoryFeedback('bondCreate', {
      bondOrder: attachOrder,
      bondStereo: attachStereo,
    });
    onChangeMolecule(updated, true);
  };

  const handleDeleteSelected = () => {
    if (selectedAtomId === null) return;
    const updated = deleteAtomFromMolecule(displayMolecule, selectedAtomId);
    triggerSensoryFeedback('atomDelete');
    setSelectedAtomId(null);
    onChangeMolecule(updated, true);
  };

  const handleCycleBond = () => {
    if (selectedAtomId === null) return;
    const updated = cycleBondOrderInMolecule(displayMolecule, selectedAtomId);
    const touchedBond = updated.bonds.find(
      (b) => b.fromId === selectedAtomId || b.toId === selectedAtomId,
    );
    triggerSensoryFeedback('bondCycle', {
      bondOrder: touchedBond?.order ?? 1,
    });
    onChangeMolecule(updated, true);
  };

  const handleInvertStereo = () => {
    const targetId = selectedAtomId ?? localStereo.chiralCenters[0]?.atomId ?? null;
    if (targetId === null) return;
    const updated = invertChiralityAtAtom(displayMolecule, targetId);
    triggerSensoryFeedback('stereoFlip');
    onChangeMolecule(updated, true);
  };

  const handleFlipCisTrans = () => {
    const updated = flipAlkeneCisTrans(displayMolecule);
    triggerSensoryFeedback('stereoFlip');
    setShowHybridPlanes(true);
    onChangeMolecule(updated, true);
  };

  const handleMostStableStructure = () => {
    const result = computeMostStableStructure(displayMolecule, STABLE_STRUCTURE_CATALOG);
    setStabilityBanner(result);
    setShowEffects(true);
    triggerSensoryFeedback('stereoFlip');
    if (result.changed) {
      skipBannerClearRef.current = true;
      onChangeMolecule(result.optimizedMolecule, true);
    }
  };

  const handleLockBondLength = (
    explicitFromId?: number,
    explicitToId?: number,
    explicitTarget?: number,
  ) => {
    const cand =
      explicitFromId !== undefined && explicitToId !== undefined
        ? bondCandidates.find(
            (c) =>
              (c.fromId === explicitFromId && c.toId === explicitToId) ||
              (c.fromId === explicitToId && c.toId === explicitFromId),
          ) ?? {
            fromId: explicitFromId,
            toId: explicitToId,
            currentDist: Number(targetLengthInput) || 1.54,
          }
        : bondCandidates.find((c) => c.id === selectedBondKeyForLock) ?? bondCandidates[0];
    if (!cand) return;

    const parsed =
      explicitTarget !== undefined
        ? explicitTarget
        : Number.parseFloat(targetLengthInput);
    const targetVal = Number.isFinite(parsed) ? parsed : cand.currentDist;
    const updated = upsertBondLengthConstraint(
      displayMolecule,
      cand.fromId,
      cand.toId,
      targetVal,
      true,
    );
    const updatedConstraint = updated.constraints?.bondLengths.find(
      (c) => c.id === bondLengthConstraintId(cand.fromId, cand.toId),
    );
    if (updatedConstraint) {
      setTargetLengthInput(updatedConstraint.targetAngstrom.toFixed(3));
    }
    triggerSensoryFeedback('rulerMeasure');
    onChangeMolecule(updated, true);
  };

  const handleLockBondAngle = (explicitDeg?: number) => {
    const cand =
      angleCandidates.find((c) => c.id === selectedAngleIdForLock) ?? angleCandidates[0];
    if (!cand) return;

    const parsed =
      explicitDeg !== undefined ? explicitDeg : Number.parseFloat(targetAngleInput);
    const targetDeg = Number.isFinite(parsed) ? parsed : cand.currentDeg;
    const updated = upsertBondAngleConstraint(
      displayMolecule,
      cand.atomAId,
      cand.vertexId,
      cand.atomCId,
      targetDeg,
      true,
    );
    const updatedConstraint = updated.constraints?.bondAngles.find((c) => c.id === cand.id);
    if (updatedConstraint) {
      setTargetAngleInput(updatedConstraint.targetDeg.toFixed(1));
    }
    triggerSensoryFeedback('rulerMeasure');
    onChangeMolecule(updated, true);
  };

  const handleToggleConstraintLock = (kind: 'length' | 'angle', id: string) => {
    const updated = toggleGeometryConstraintLock(displayMolecule, kind, id);
    triggerSensoryFeedback('atomSelect');
    onChangeMolecule(updated, true);
  };

  const handleRemoveConstraint = (kind: 'length' | 'angle', id: string) => {
    const updated = removeGeometryConstraint(displayMolecule, kind, id);
    triggerSensoryFeedback('atomDelete');
    onChangeMolecule(updated, true);
  };

  const handleClearCore = () => {
    onChangeMolecule(
      { ...METHANE_CORE, id: `custom-${Date.now()}` },
      true,
    );
    setSelectedAtomId(0);
    setMirrorEnabled(false);
    setRulerAtomIds([]);
  };

  const handleLoadHybridDemo = (kind: 'sp3' | 'sp2-cis' | 'sp2-trans' | 'sp' | 'allene') => {
    setShowHybridPlanes(true);
    setOrbitalMode(kind === 'sp3' ? 'hybrid' : 'pi');
    if (kind === 'sp3') onChangeMolecule({ ...LACTIC_ACID_R }, true);
    if (kind === 'sp2-cis') onChangeMolecule({ ...CIS_2_BUTENE }, true);
    if (kind === 'sp2-trans') onChangeMolecule({ ...TRANS_2_BUTENE }, true);
    if (kind === 'sp') onChangeMolecule({ ...ETHYNE }, true);
    if (kind === 'allene') onChangeMolecule({ ...DIMETHYLALLENE }, true);
  };

  const handleSave = async () => {
    await onSaveMolecule({
      ...displayMolecule,
      id:
        displayMolecule.source === 'PRESET'
          ? `${displayMolecule.id}-saved-${Date.now()}`
          : displayMolecule.id,
      updatedAt: new Date().toISOString(),
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleCopyCondensed = async () => {
    try {
      await navigator.clipboard.writeText(condensedReport.condensedFormula);
      setCopiedFormula(true);
      window.setTimeout(() => setCopiedFormula(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleExportStudyNotes = () => {
    const md = [
      `# ${displayMolecule.iupacName} (${displayMolecule.commonName})`,
      `- **Molecular Formula:** ${localStereo.formula} (${localStereo.molecularWeight} g/mol)`,
      `- **Condensed Formula:** ${condensedReport.condensedFormula}`,
      `- **Bonds:** ${condensedReport.sigmaBonds} σ, ${condensedReport.piBonds} π${localStereo.dbe >= 0 ? ` · **DBE:** ${localStereo.dbe}` : ''}`,
      `- **Optical Activity:** ${aiAnalysis?.opticalActivity || localStereo.opticalActivity}`,
      `- **Geometric (E/Z):** ${aiAnalysis?.geometricInfo?.configuration || localStereo.geometricConfig}`,
      `- **Hybridization:** sp³(${localStereo.hybridizationCounts.SP3}) · sp²(${localStereo.hybridizationCounts.SP2}) · sp(${localStereo.hybridizationCounts.SP})`,
      '',
      aiAnalysis ? `## JEE Insight\n${aiAnalysis.jeeInsight}` : displayMolecule.description || '',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${displayMolecule.commonName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-notes.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeepAiAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiNeedsKey(false);
    try {
      const data = await runAiStereoAnalysis({
        atoms: displayMolecule.atoms,
        bonds: displayMolecule.bonds,
        formula: localStereo.formula,
        currentName: displayMolecule.commonName || displayMolecule.iupacName,
      });
      setAiAnalysis(data);
    } catch (err) {
      setAiNeedsKey(isByokRequiredError(err));
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI stereochemistry engine.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateLabIsomers = async () => {
    setLabIsomersLoading(true);
    setLabIsomersError(null);
    setLabIsomersNeedsKey(false);
    try {
      const hydrated = await runAiGenerateIsomers({
        formula: localStereo.formula,
        iupacName: displayMolecule.iupacName,
        commonName: displayMolecule.commonName,
      });
      setLabIsomers(hydrated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate 3D isomers right now.';
      const needsKey = isByokRequiredError(err) || isStaticOrUnconfiguredBackendError(msg);
      const localFallback = generateLocalIsomersForMolecule(displayMolecule, localStereo.formula);
      if (localFallback.length > 0) {
        setLabIsomers(localFallback);
        setLabIsomersNeedsKey(needsKey);
        setLabIsomersError(
          needsKey
            ? `Showing ${localFallback.length} instant offline 3D isomers for ${localStereo.formula}. Add a free Gemini API key in Settings for AI-expanded isomer discovery.`
            : null,
        );
      } else {
        setLabIsomersNeedsKey(needsKey);
        setLabIsomersError(msg);
      }
    } finally {
      setLabIsomersLoading(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorQuestion.trim()) return;
    setTutorLoading(true);
    setTutorNeedsKey(false);
    try {
      const answer = await runAiChemistryTutor({
        question: tutorQuestion.trim(),
        moleculeContext: {
          iupacName: displayMolecule.iupacName,
          commonName: displayMolecule.commonName,
          formula: localStereo.formula,
          condensedFormula: condensedReport.condensedFormula,
          opticalActivity: localStereo.opticalActivity,
          geometricConfig: localStereo.geometricConfig,
        },
        actionLabel: 'JEE Chemistry Tutor',
      });
      setTutorAnswer(answer);
      setTutorQuestion('');
    } catch (err) {
      setTutorNeedsKey(isByokRequiredError(err));
      setTutorAnswer(err instanceof Error ? err.message : 'Unable to reach JEE Tutor right now.');
    } finally {
      setTutorLoading(false);
    }
  };

  const filteredPieces = useMemo(
    () => BUILDER_PIECES.filter((p) => p.category === pieceCategory),
    [pieceCategory],
  );

  const opticalColorClass =
    localStereo.opticalActivity === 'Optically Active'
      ? 'text-emerald-500 dark:text-[#34D399]'
      : localStereo.opticalActivity === 'Optically Inactive (Meso)'
        ? 'text-teal-500 dark:text-[#2DD4BF]'
        : 'text-[var(--text-secondary)]';

  const handleDockTabClick = (tab: DockTab) => {
    if (dockTab === tab && dockExpanded) {
      setDockExpanded(false);
    } else {
      setDockTab(tab);
      setDockExpanded(true);
    }
  };

  const activeEffectsCount =
    effectsReport.hydrogenBonds.length +
    effectsReport.coordinateBonds.length +
    effectsReport.bananaBonds.length +
    effectsReport.stericClashes.length;

  const hasVseprSummary =
    showVsepr &&
    renderStyle !== 'space-filling' &&
    Boolean(vseprReport.focalSummary) &&
    vseprReport.lonePairs.length > 0;

  const hasExpandableInsights =
    (showEffects && activeEffectsCount > 0) || hasVseprSummary;

  return (
    <div
      className={
        zenMode
          ? 'fixed inset-0 z-[70] flex flex-col w-full h-full bg-[#050814] text-[#F1F5F9] overflow-hidden'
          : 'flex flex-col h-full w-full max-w-full min-w-0 min-h-0 bg-[#050814] text-[#F1F5F9] overflow-hidden'
      }
    >
      {/* Sleek Single-Row Lab Command Header (hidden in Fullscreen Focus mode for pure 3D canvas) */}
      {!zenMode && (
      <div className="shrink-0 w-full max-w-full px-2 sm:px-4 py-1.5 sm:py-2 bg-[var(--bg-surface)] text-[var(--text-primary)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-1.5 sm:gap-2.5 z-20 min-w-0">
        {/* Left: Preset Switcher + Clean Unboxed Identity */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Load preset 3D molecule"
            value={
              STARTER_PRESETS.some((p) => p.id === displayMolecule.id)
                ? displayMolecule.id
                : 'custom'
            }
            onChange={(e) => {
              const found = STARTER_PRESETS.find((p) => p.id === e.target.value);
              if (found) onChangeMolecule({ ...found }, true);
            }}
            className="h-8 px-2 sm:px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] min-w-0 flex-1 sm:flex-none max-w-[180px] sm:max-w-[205px] truncate cursor-pointer"
          >
            {!STARTER_PRESETS.some((p) => p.id === displayMolecule.id) && (
              <option value="custom">Custom Structure</option>
            )}
            {STARTER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.commonName}
              </option>
            ))}
          </select>

          <div className="min-w-0 hidden sm:block">
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                {aiAnalysis?.iupacName || displayMolecule.iupacName}
              </h1>
              <span
                className="font-mono-tabular text-xs font-bold whitespace-nowrap shrink-0"
                style={{ color: 'var(--accent-secondary)' }}
              >
                {localStereo.formula}
              </span>
              <span className="hidden xl:inline font-mono-tabular text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
                {localStereo.dbe >= 0 ? `· DBE ${localStereo.dbe} ` : ''}· {localStereo.molecularWeight} g/mol
              </span>
            </div>
          </div>
        </div>

        {/* Right: Essential Compact Lab Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleMostStableStructure}
            data-testid="most-stable-structure-btn"
            aria-label="Find and load most stable structure"
            className="h-8 px-2 sm:px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 text-xs font-semibold text-emerald-700 dark:text-[#34D399] flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Most Stable</span>
            <span className="sm:hidden">Stable</span>
          </button>

          <button
            type="button"
            onClick={() => setArOpen(true)}
            data-testid="open-ar-desk-btn"
            aria-label="Launch Augmented Reality Desk Overlay"
            className="h-8 px-2 sm:px-3 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 border border-sky-500/40 text-xs font-semibold text-sky-700 dark:text-[#38BDF8] flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">AR Desk</span>
            <span className="sm:hidden">AR</span>
          </button>

          <button
            type="button"
            onClick={() => setChartOpen(true)}
            data-testid="open-condensed-chart-btn"
            aria-label="Open condensed formula chart"
            className="hidden sm:flex h-8 px-2 sm:px-3 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <TableProperties
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--accent-primary)' }}
            />
            <span className="hidden md:inline">Condensed Chart</span>
            <span className="hidden sm:inline md:hidden">Chart</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            aria-label="Save molecule"
            className="studio-btn-primary h-8 px-2 sm:px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{savedFeedback ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            aria-label={inspectorOpen ? 'Hide Inspector' : 'Open Inspector'}
            style={
              inspectorOpen
                ? {
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary)',
                  }
                : undefined
            }
            className={`h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              inspectorOpen
                ? ''
                : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {inspectorOpen ? (
              <PanelRightClose className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden lg:inline">Inspector</span>
          </button>
        </div>
      </div>
      )}

      {/* Main Workspace: Full-Bleed High-Tech 3D Stage + Optional Slide-Over Inspector */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Full-Bleed 3D Molecular Stage */}
        <div className="flex-1 min-w-0 min-h-0 relative flex flex-col">
          {/* WebGL Canvas (yields WebGL context cleanly while full-screen AR Desk Overlay is open) */}
          <div className="flex-1 min-h-0 relative">
            {!arOpen ? (
              <MolecularViewport3D
                molecule={displayMolecule}
                renderStyle={renderStyle}
                selectedAtomId={selectedAtomId}
                onSelectAtom={handleSelectAtom}
                onSelectBond={setSelectedBond}
                onDropBuilderPiece={(pieceId, targetId) => handleAttachPiece(pieceId, targetId)}
                viewPlane={viewPlane}
                resetTrigger={resetTrigger}
                showOrbitals={orbitalMode !== 'off'}
                orbitalMode={orbitalMode}
                showHybridPlanes={showHybridPlanes}
                showChiral={showChiral}
                showSymmetry={showSymmetry}
                showHydrogens={showHydrogens}
                showEffects={showEffects}
                showVsepr={showVsepr}
                rulerAtomIds={rulerAtomIds}
                mirrorOverlay={{
                  enabled: mirrorEnabled,
                  superimposeFactor,
                }}
              />
            ) : (
              <div className="w-full h-full bg-[#050814]" />
            )}

            {/* Unified Non-Overlapping Top Viewport Bar (Left minimal chip + Right Clean/Fullscreen controls) */}
            <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-start justify-between gap-2 pointer-events-none">
              {/* Left: Single-Line Compact HUD Strip & Optional Popover */}
              <div className="min-w-0 flex-1 flex flex-col items-start gap-1.5 pointer-events-none">
                {hudVisible && (
                  <>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0B1022]/88 border border-white/10 shadow-md pointer-events-auto max-w-full">
                      {zenMode && (
                        <select
                          aria-label="Switch preset molecule in focus mode"
                          value={
                            STARTER_PRESETS.some((p) => p.id === displayMolecule.id)
                              ? displayMolecule.id
                              : 'custom'
                          }
                          onChange={(e) => {
                            const found = STARTER_PRESETS.find((p) => p.id === e.target.value);
                            if (found) onChangeMolecule({ ...found }, true);
                          }}
                          className="h-6 px-1.5 rounded-md bg-white/8 border border-white/12 text-[11px] font-semibold text-white min-w-0 max-w-[155px] sm:max-w-[190px] truncate cursor-pointer"
                        >
                          {!STARTER_PRESETS.some((p) => p.id === displayMolecule.id) && (
                            <option value="custom" className="bg-[#0B1022]">Custom</option>
                          )}
                          {STARTER_PRESETS.map((p) => (
                            <option key={p.id} value={p.id} className="bg-[#0B1022]">
                              {p.commonName}
                            </option>
                          ))}
                        </select>
                      )}

                      <span
                        data-testid="live-condensed-formula"
                        className={`${zenMode ? 'hidden sm:inline' : 'inline'} font-mono-tabular text-[11px] sm:text-xs font-bold text-[#38BDF8] truncate`}
                      >
                        {condensedReport.condensedFormula}
                      </span>

                      <span className="hidden md:inline font-mono-tabular text-[10px] text-[#94A3B8] whitespace-nowrap shrink-0">
                        · {condensedReport.sigmaBonds}σ {condensedReport.piBonds}π
                      </span>

                      <button
                        type="button"
                        onClick={() => void handleCopyCondensed()}
                        title="Copy condensed formula"
                        aria-label="Copy condensed formula"
                        className={`${zenMode ? 'hidden sm:inline-flex' : 'inline-flex'} text-[#94A3B8] hover:text-white transition-colors shrink-0 cursor-pointer`}
                      >
                        {copiedFormula ? (
                          <Check className="w-3 h-3 text-[#34D399]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>

                      {selectedBond && (() => {
                        const a1 = displayMolecule.atoms.find((a) => a.id === selectedBond.fromId);
                        const a2 = displayMolecule.atoms.find((a) => a.id === selectedBond.toId);
                        const sym = selectedBond.order === 3 ? '≡' : selectedBond.order === 2 ? '=' : '–';
                        const distNum = a1 && a2 ? measureDistance(a1, a2) : null;
                        const dist = distNum !== null ? `${distNum} Å` : '';
                        const lockId = bondLengthConstraintId(selectedBond.fromId, selectedBond.toId);
                        const existingLock = activeLengthConstraints.find((c) => c.id === lockId);
                        const isLocked = Boolean(existingLock?.locked);
                        return (
                          <span className="inline-flex items-center gap-1.5 border-l border-white/15 pl-1.5 whitespace-nowrap shrink-0">
                            <span
                              data-testid="selected-bond-readout"
                              className="font-mono-tabular text-[11px] font-semibold text-emerald-300"
                            >
                              {selectedBond.fromElement}{sym}{selectedBond.toElement}{dist ? ` ${dist}` : ''}
                            </span>
                            <button
                              type="button"
                              data-testid="hud-lock-selected-bond-btn"
                              onClick={() => {
                                if (existingLock) {
                                  handleToggleConstraintLock('length', lockId);
                                } else if (distNum !== null) {
                                  handleLockBondLength(selectedBond.fromId, selectedBond.toId, distNum);
                                }
                                setZenMode(false);
                                setDockTab('builder');
                                setDockExpanded(true);
                                setBuilderShowLocks(true);
                              }}
                              aria-label={isLocked ? 'Unlock selected bond length' : 'Lock selected bond length'}
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                                isLocked
                                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                                  : 'bg-white/8 border-white/15 text-[#CBD5E1] hover:text-white'
                              }`}
                            >
                              {isLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                              <span>{isLocked ? 'Locked' : 'Lock'}</span>
                            </button>
                          </span>
                        );
                      })()}

                      {activeLockedCount > 0 && (
                        <button
                          type="button"
                          data-testid="hud-active-locks-btn"
                          onClick={() => {
                            setZenMode(false);
                            setDockTab('builder');
                            setDockExpanded(true);
                            setBuilderShowLocks(true);
                          }}
                          className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 hover:bg-amber-500/30 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Lock className="w-2.5 h-2.5" />
                          <span>{activeLockedCount}</span>
                        </button>
                      )}

                      {hasExpandableInsights && (
                        <button
                          type="button"
                          data-testid="toggle-hud-insights-btn"
                          onClick={() => setHudDetailsOpen((v) => !v)}
                          aria-expanded={hudDetailsOpen}
                          aria-label={hudDetailsOpen ? 'Hide molecular effects and VSEPR details' : 'Show molecular effects and VSEPR details'}
                          className={`ml-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            hudDetailsOpen
                              ? 'bg-amber-500/25 border-amber-400/60 text-[#FDE68A]'
                              : 'bg-white/6 border-white/12 text-[#CBD5E1] hover:text-white'
                          }`}
                        >
                          <Info className="w-3 h-3 shrink-0" />
                          <span>
                            {hasVseprSummary
                              ? vseprReport.focalSummary!.molecularShape.split(' ')[0]
                              : `${activeEffectsCount}× FX`}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Expandable On-Demand Insights Popover (only opens when user taps Info chip!) */}
                    {hudDetailsOpen && !stabilityBanner && hasExpandableInsights && (
                      <div
                        data-testid="hud-insights-popover"
                        className="pointer-events-auto max-w-[320px] sm:max-w-[440px] p-2.5 rounded-xl bg-[#0B1022]/96 border border-white/14 shadow-xl space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#E2E8F0]">
                            3D Electronic &amp; Steric Readout
                          </span>
                          <button
                            type="button"
                            onClick={() => setHudDetailsOpen(false)}
                            aria-label="Close readout details"
                            className="text-[#94A3B8] hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {hasVseprSummary && vseprReport.focalSummary && (
                          <div
                            data-testid="vsepr-hud-strip"
                            className="p-2 rounded-lg bg-amber-500/10 border border-amber-400/25 space-y-0.5"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono-tabular text-[10px] font-bold text-[#FDE68A]">
                                {vseprReport.focalSummary.element} · {vseprReport.focalSummary.hybridizationLabel}
                              </span>
                              <span className="font-mono-tabular text-[11px] font-bold text-white">
                                {vseprReport.focalSummary.molecularShape}
                              </span>
                            </div>
                            <p className="font-mono-tabular text-[10px] text-[#CBD5E1]">
                              {vseprReport.focalSummary.bondPairs} BP + {vseprReport.focalSummary.lonePairs} LP ·{' '}
                              {vseprReport.focalSummary.idealVsActualAngle} · {vseprReport.focalSummary.repulsionHierarchy}
                            </p>
                          </div>
                        )}

                        {showEffects && activeEffectsCount > 0 && (
                          <div data-testid="lab-effects-strip" className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {effectsReport.hydrogenBonds.length > 0 && (
                                <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#34D399]/18 text-[#6EE7B7]">
                                  {effectsReport.hydrogenBonds.length}× H-Bond
                                </span>
                              )}
                              {effectsReport.coordinateBonds.length > 0 && (
                                <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FBBF24]/18 text-[#FDE68A]">
                                  {effectsReport.coordinateBonds.length}× Coord →
                                </span>
                              )}
                              {effectsReport.bananaBonds.length > 0 && (
                                <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#C084FC]/20 text-[#E9D5FF]">
                                  {effectsReport.bananaBonds.length}× 3c–2e Banana
                                </span>
                              )}
                              {effectsReport.stericClashes.length > 0 && (
                                <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FB7185]/20 text-[#FECDD3]">
                                  {effectsReport.stericClashes.length}× Steric Clash
                                </span>
                              )}
                            </div>
                            {effectsReport.exceptions[0] && (
                              <p className="text-[11px] text-[#CBD5E1] leading-snug">
                                {effectsReport.exceptions[0].title}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Most Stable Structure Feedback Banner (shown only after tapping Most Stable) */}
                    {stabilityBanner && (
                      <div
                        data-testid="most-stable-banner"
                        className="pointer-events-auto max-w-[320px] sm:max-w-[440px] px-3 py-2 rounded-xl bg-[#07231B]/95 border border-[#34D399]/60 shadow-lg flex items-start gap-2.5"
                      >
                        <Sparkles className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-[#ECFDF5]">
                              {stabilityBanner.targetLabel}
                            </span>
                            {stabilityBanner.energyGainKjMol < 0 && (
                              <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#34D399]/20 text-[#6EE7B7]">
                                ΔE {stabilityBanner.energyGainKjMol.toFixed(1)} kJ/mol
                              </span>
                            )}
                            {stabilityBanner.isJeeException && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-[#FCD34D]">
                                JEE Exception
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] leading-snug text-[#D1FAE5]">
                            {stabilityBanner.reason}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStabilityBanner(null)}
                          aria-label="Dismiss stability banner"
                          className="text-[#6EE7B7] hover:text-white shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Right: Compact Viewport Controls (Clean View + Fullscreen Focus) & Active Selection Telemetry */}
              <div className="shrink-0 flex flex-col items-end gap-1.5 pointer-events-auto">
                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#0B1022]/88 border border-white/12 shadow-md">
                  {zenMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setViewPlane('FREE');
                        setResetTrigger((n) => n + 1);
                      }}
                      title="Reset 3D camera"
                      aria-label="Reset 3D camera"
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="toggle-3d-hud-btn"
                    onClick={() => {
                      setHudVisible((v) => !v);
                      setHudDetailsOpen(false);
                    }}
                    title={hudVisible ? 'Hide 3D overlays (Clean view)' : 'Show 3D overlays'}
                    aria-label={hudVisible ? 'Hide 3D overlays' : 'Show 3D overlays'}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      !hudVisible
                        ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                        : 'text-[#CBD5E1] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {hudVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    data-testid="toggle-3d-focus-btn"
                    onClick={() => setZenMode((v) => !v)}
                    title={zenMode ? 'Exit fullscreen 3D view' : 'Expand fullscreen 3D view'}
                    aria-label={zenMode ? 'Exit fullscreen 3D view' : 'Expand fullscreen 3D view'}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      zenMode
                        ? 'bg-[#7C5CFF] text-white'
                        : 'text-[#CBD5E1] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {zenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {hudVisible && selectedAtom && (
                  <div className="px-2.5 py-1 rounded-lg bg-[#0B1022]/92 border border-[#38BDF8]/40 text-[11px] font-mono-tabular text-[#E2E8F0] flex items-center gap-1.5 shadow-md">
                    <span className="font-bold text-[#38BDF8]">
                      {selectedAtom.element}#{selectedAtom.id}
                    </span>
                    <span className="text-[#94A3B8]">
                      {selectedAtom.hybridization !== 'NONE'
                        ? selectedAtom.hybridization.replace('SP', 'sp')
                        : '1s'}
                    </span>
                    {selectedAtom.chiralLabel && (
                      <span className="font-bold text-[#34D399]">
                        ({selectedAtom.chiralLabel})
                      </span>
                    )}
                  </div>
                )}

                {rulerMode && (
                  <div className="px-2.5 py-1 rounded-lg bg-[#0B1022]/92 border border-[#2DD4BF]/50 text-[11px] font-mono-tabular text-[#2DD4BF] shadow-md">
                    {rulerMeasurement || 'Tap 2 atoms (Å) or 3 atoms (°)'}
                  </div>
                )}

                {mirrorEnabled && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#0B1022]/92 border border-[#2DD4BF]/50 flex items-center gap-2 shadow-md">
                    <span className="text-[10px] font-semibold text-[#2DD4BF] whitespace-nowrap">
                      Superimpose
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(superimposeFactor * 100)}
                      onChange={(e) => setSuperimposeFactor(Number(e.target.value) / 100)}
                      className="w-20 accent-[#2DD4BF]"
                    />
                    <span className="font-mono-tabular text-[10px] font-bold text-white w-7 text-right">
                      {Math.round(superimposeFactor * 100)}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Bottom-Left Subtle 1-Line VSEPR Caption (never obstructs mobile or top of molecule) */}
            {hudVisible && !hudDetailsOpen && !stabilityBanner && hasVseprSummary && vseprReport.focalSummary && (
              <div
                data-testid="vsepr-hud-strip"
                className="hidden lg:inline-flex absolute bottom-2.5 left-3 z-20 items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0B1022]/85 border border-amber-400/25 pointer-events-none"
              >
                <span className="font-mono-tabular text-[10px] font-bold text-[#FDE68A]">
                  {vseprReport.focalSummary.element} · {vseprReport.focalSummary.hybridizationLabel}
                </span>
                <span className="font-mono-tabular text-[11px] font-semibold text-white">
                  {vseprReport.focalSummary.molecularShape}
                </span>
                <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
                  {vseprReport.focalSummary.bondPairs} BP + {vseprReport.focalSummary.lonePairs} LP · {vseprReport.focalSummary.idealVsActualAngle}
                </span>
              </div>
            )}
          </div>

          {/* Sleek Collapsible Bottom Command Dock (Hidden in Fullscreen Focus mode for maximum 3D space) */}
          {!zenMode && (
          <div className="shrink-0 bg-[#0A0F1E] border-t border-white/10 z-20">
            {/* Compact Tab Strip */}
            <div className="px-2.5 sm:px-4 h-9 sm:h-10 flex items-center justify-between gap-2 border-b border-white/8">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    ['studio', 'Studio', 'Studio & Layers', SlidersHorizontal],
                    ['builder', 'Builder', '3D Builder (33)', Wrench],
                    ['condensed', 'Formula', 'Condensed & Formula', TableProperties],
                  ] as const
                ).map(([tabId, shortLabel, fullLabel, Icon]) => {
                  const active = dockTab === tabId && dockExpanded;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      data-testid={`dock-tab-${tabId}`}
                      onClick={() => handleDockTabClick(tabId)}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : undefined
                      }
                      className={`h-7 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? ''
                          : 'text-[#94A3B8] hover:text-white hover:bg-white/6'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="sm:hidden">{shortLabel}</span>
                      <span className="hidden sm:inline">{fullLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setViewPlane('FREE');
                    setResetTrigger((n) => n + 1);
                  }}
                  title="Reset 3D camera"
                  aria-label="Reset 3D camera"
                  className="h-7 px-2 rounded-lg text-[11px] font-semibold text-[#94A3B8] hover:text-white hover:bg-white/6 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockExpanded((e) => !e)}
                  aria-label={dockExpanded ? 'Collapse lab dock' : 'Expand lab dock'}
                  className="h-7 px-2 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  {dockExpanded ? (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Hide</span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Controls</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Compact Dock Body */}
            {dockExpanded && (
              <div className="px-2.5 sm:px-4 py-2 sm:py-2.5 bg-[#080C19]">
                {dockTab === 'studio' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Render Style + Modular Orbital Mode + Stereo Layers */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5 sm:pb-0 sm:flex-wrap">
                      <div className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 p-0.5 shrink-0">
                        {(
                          [
                            ['ball-and-stick', 'Ball & Stick'],
                            ['bond-line', 'Bond-Line'],
                            ['space-filling', 'Space-Fill'],
                          ] as const
                        ).map(([styleId, label]) => {
                          const active = renderStyle === styleId;
                          return (
                            <button
                              key={styleId}
                              type="button"
                              data-testid={`render-style-${styleId}`}
                              onClick={() => setRenderStyle(styleId)}
                              style={
                                active
                                  ? {
                                      backgroundColor: 'var(--accent-primary)',
                                      color: 'var(--accent-contrast)',
                                    }
                                  : undefined
                              }
                              className={`h-6 px-2 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                                active
                                  ? 'shadow-xs'
                                  : 'text-[#94A3B8] hover:text-white'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <span className="h-4 w-px bg-white/10 mx-0.5 shrink-0" />

                      <span className="text-[10px] font-semibold text-[#64748B] mr-0.5 whitespace-nowrap shrink-0">
                        Orbitals
                      </span>
                      <div className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 p-0.5 shrink-0">
                        {(
                          [
                            ['pi', 'π'],
                            ['hybrid', 'Hybrid'],
                            ['all', 'All'],
                            ['off', 'Off'],
                          ] as [ArOrbitalMode, string][]
                        ).map(([mode, lbl]) => (
                          <button
                            key={mode}
                            type="button"
                            data-testid={`lab-orbital-${mode}`}
                            onClick={() => setOrbitalMode(mode)}
                            className={`h-6 px-2 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                              orbitalMode === mode
                                ? 'bg-[#38BDF8] text-[#050814]'
                                : 'text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <span className="h-4 w-px bg-white/10 mx-0.5 shrink-0" />

                      {(
                        [
                          ['VSEPR', showVsepr, () => setShowVsepr((v) => !v), 'toggle-3d-vsepr'],
                          ['Effects', showEffects, () => setShowEffects((v) => !v), 'toggle-3d-effects'],
                          ['Planes', showHybridPlanes, () => setShowHybridPlanes((v) => !v), 'toggle-3d-planes'],
                          ['Chiral & CIP', showChiral, () => setShowChiral((v) => !v), 'toggle-3d-chiral'],
                          ['Symmetry σ', showSymmetry, () => setShowSymmetry((v) => !v), 'toggle-3d-symmetry'],
                        ] as const
                      ).map(([label, active, toggle, testId]) => (
                        <button
                          key={label}
                          type="button"
                          data-testid={testId}
                          aria-pressed={active}
                          onClick={toggle}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-white'
                              : 'bg-white/4 border-white/10 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}

                      {renderStyle !== 'bond-line' && (
                        <button
                          type="button"
                          onClick={() => setShowHydrogens((v) => !v)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border flex items-center gap-1 transition-colors cursor-pointer ${
                            showHydrogens
                              ? 'bg-white/10 border-white/20 text-white'
                              : 'bg-white/4 border-white/10 text-[#94A3B8]'
                          }`}
                        >
                          {showHydrogens ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>H</span>
                        </button>
                      )}
                    </div>

                    {/* Camera Planes & Precision Tools */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
                      <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/10">
                        {(['FREE', 'XY', 'XZ', 'YZ'] as ViewPlanePreset[]).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setViewPlane(p)}
                            className={`px-2 py-1 rounded-md font-mono-tabular text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                              viewPlane === p
                                ? 'bg-[#38BDF8] text-[#050814]'
                                : 'text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {p === 'FREE' ? '3D' : p}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setRulerMode((v) => !v);
                          setRulerAtomIds([]);
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          rulerMode
                            ? 'bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]'
                            : 'bg-white/4 border-white/10 text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <Ruler className="w-3 h-3" />
                        <span>Ruler</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMirrorEnabled((v) => !v);
                          setSuperimposeFactor(0);
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          mirrorEnabled
                            ? 'bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]'
                            : 'bg-white/4 border-white/10 text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3 h-3" />
                        <span>Mirror</span>
                      </button>

                      {hasCarbonDoubleBond && (
                        <button
                          type="button"
                          onClick={handleFlipCisTrans}
                          className="h-7 px-2.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/45 text-[11px] font-semibold text-[#38BDF8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3" />
                          <span>Flip E/Z</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {dockTab === 'builder' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Piece Categories + Geometry Locks Mode */}
                      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                        {(
                          [
                            ['functional', 'Functional (10)'],
                            ['chain', 'Chains (7)'],
                            ['ring', 'Rings (6)'],
                            ['atom', 'Atoms (10)'],
                          ] as const
                        ).map(([cat, label]) => {
                          const active = !builderShowLocks && pieceCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setBuilderShowLocks(false);
                                setPieceCategory(cat);
                              }}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#7C5CFF] text-white'
                                  : 'bg-white/5 text-[#94A3B8] hover:text-white'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          data-testid="builder-locks-toggle-btn"
                          onClick={() => setBuilderShowLocks((v) => !v)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 border transition-colors cursor-pointer ${
                            builderShowLocks
                              ? 'bg-amber-500 text-[#050814] border-amber-400'
                              : activeLockedCount > 0
                                ? 'bg-amber-500/18 border-amber-400/50 text-amber-300 hover:bg-amber-500/28'
                                : 'bg-white/5 border-white/10 text-[#CBD5E1] hover:text-white'
                          }`}
                        >
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>
                            Locks{totalConstraintsCount > 0 ? ` (${activeLockedCount}/${totalConstraintsCount})` : ''}
                          </span>
                        </button>
                      </div>

                      {/* Bond Order, Stereo & Structural Edit Actions */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/10">
                          {([1, 2, 3] as const).map((ord) => (
                            <button
                              key={ord}
                              type="button"
                              onClick={() => setAttachOrder(ord)}
                              className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] font-bold cursor-pointer ${
                                attachOrder === ord
                                  ? 'bg-[#38BDF8] text-[#050814]'
                                  : 'text-[#94A3B8] hover:text-white'
                              }`}
                            >
                              {ord === 1 ? '–' : ord === 2 ? '=' : '≡'}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/10">
                          {(
                            [
                              ['NONE', 'Plain'],
                              ['WEDGE', '▲'],
                              ['DASH', '┆'],
                            ] as const
                          ).map(([st, lbl]) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setAttachStereo(st)}
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                                attachStereo === st
                                  ? 'bg-[#7C5CFF] text-white'
                                  : 'text-[#94A3B8] hover:text-white'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={handleInvertStereo}
                          disabled={selectedAtomId === null && localStereo.chiralCenters.length === 0}
                          className="h-7 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] disabled:opacity-35 whitespace-nowrap cursor-pointer"
                        >
                          Invert R/S
                        </button>
                        <button
                          type="button"
                          onClick={handleCycleBond}
                          disabled={selectedAtomId === null}
                          className="h-7 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] disabled:opacity-35 whitespace-nowrap cursor-pointer"
                        >
                          Cycle Bond
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteSelected}
                          disabled={selectedAtomId === null}
                          aria-label="Delete selected atom"
                          className="h-7 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleClearCore}
                          className="h-7 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New Core</span>
                        </button>
                      </div>
                    </div>

                    {!builderShowLocks ? (
                      /* Horizontal Scrollable 33-Piece Tray (Click to Snap or Drag to 3D Atom) */
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {filteredPieces.map((piece) => (
                          <button
                            key={piece.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/stereolab-piece', piece.id);
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => handleAttachPiece(piece.id)}
                            title={`Click or drag ${piece.name} (${piece.label}) onto an atom`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#11182E] hover:bg-[#192344] border border-white/10 hover:border-[#38BDF8] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-grab active:cursor-grabbing"
                          >
                            <span className="font-mono-tabular text-xs font-bold text-[#38BDF8]">
                              {piece.label}
                            </span>
                            <span className="text-[11px] text-[#94A3B8]">{piece.name}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      /* Bond Length & Bond Angle Constraints Control Panel */
                      <div
                        data-testid="builder-constraints-panel"
                        className="space-y-2 max-h-[168px] overflow-y-auto pr-0.5"
                      >
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                          {/* Bond Length Constraint Form */}
                          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-[#11182E] border border-white/10">
                            <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wide shrink-0">
                              Bond Å
                            </span>
                            <select
                              aria-label="Select bond to constrain"
                              data-testid="constraint-bond-select"
                              value={selectedBondKeyForLock}
                              onChange={(e) => {
                                const nextId = e.target.value;
                                setSelectedBondKeyForLock(nextId);
                                const found = bondCandidates.find((c) => c.id === nextId);
                                if (found) {
                                  const existing = activeLengthConstraints.find((c) => c.id === nextId);
                                  setTargetLengthInput(
                                    (existing?.targetAngstrom ?? found.currentDist).toFixed(3),
                                  );
                                }
                              }}
                              disabled={bondCandidates.length === 0}
                              className="h-7 px-2 rounded-md bg-[#080C19] border border-white/12 text-[11px] font-mono-tabular text-[#E2E8F0] min-w-0 flex-1 max-w-[165px]"
                            >
                              {bondCandidates.length === 0 ? (
                                <option value="">No bonds</option>
                              ) : (
                                bondCandidates.map((b) => (
                                  <option key={b.id} value={b.id}>
                                    {b.label} ({b.currentDist.toFixed(2)} Å)
                                  </option>
                                ))
                              )}
                            </select>
                            <input
                              type="number"
                              step="0.05"
                              min="0.65"
                              max="3.50"
                              aria-label="Target bond length in Angstroms"
                              data-testid="constraint-length-input"
                              value={targetLengthInput}
                              onChange={(e) => setTargetLengthInput(e.target.value)}
                              className="h-7 w-20 px-2 rounded-md bg-[#080C19] border border-white/12 font-mono-tabular text-[11px] text-white focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="button"
                              data-testid="lock-bond-length-btn"
                              disabled={bondCandidates.length === 0}
                              onClick={() => handleLockBondLength()}
                              className="h-7 px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#050814] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Lock Å</span>
                            </button>
                          </div>

                          {/* Bond Angle Constraint Form */}
                          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-[#11182E] border border-white/10">
                            <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wide shrink-0">
                              Angle °
                            </span>
                            <select
                              aria-label="Select bond angle to constrain"
                              data-testid="constraint-angle-select"
                              value={selectedAngleIdForLock}
                              onChange={(e) => {
                                const nextId = e.target.value;
                                setSelectedAngleIdForLock(nextId);
                                const found = angleCandidates.find((c) => c.id === nextId);
                                if (found) {
                                  const existing = activeAngleConstraints.find((c) => c.id === nextId);
                                  setTargetAngleInput(
                                    (existing?.targetDeg ?? found.currentDeg).toFixed(1),
                                  );
                                }
                              }}
                              disabled={angleCandidates.length === 0}
                              className="h-7 px-2 rounded-md bg-[#080C19] border border-white/12 text-[11px] font-mono-tabular text-[#E2E8F0] min-w-0 flex-1 max-w-[175px]"
                            >
                              {angleCandidates.length === 0 ? (
                                <option value="">Need ≥2 bonds on atom</option>
                              ) : (
                                angleCandidates.map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.label} ({a.currentDeg.toFixed(1)}°)
                                  </option>
                                ))
                              )}
                            </select>
                            <input
                              type="number"
                              step="0.5"
                              min="30"
                              max="180"
                              aria-label="Target bond angle in degrees"
                              data-testid="constraint-angle-input"
                              value={targetAngleInput}
                              onChange={(e) => setTargetAngleInput(e.target.value)}
                              className="h-7 w-20 px-2 rounded-md bg-[#080C19] border border-white/12 font-mono-tabular text-[11px] text-white focus:outline-none focus:border-amber-400"
                            />
                            <div className="hidden sm:flex items-center gap-0.5">
                              {[109.5, 120, 180].map((deg) => (
                                <button
                                  key={deg}
                                  type="button"
                                  disabled={angleCandidates.length === 0}
                                  onClick={() => {
                                    setTargetAngleInput(String(deg));
                                    handleLockBondAngle(deg);
                                  }}
                                  className="h-7 px-1.5 rounded bg-white/6 hover:bg-white/14 font-mono-tabular text-[10px] text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
                                >
                                  {deg}°
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              data-testid="lock-bond-angle-btn"
                              disabled={angleCandidates.length === 0}
                              onClick={() => handleLockBondAngle()}
                              className="h-7 px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#050814] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Lock °</span>
                            </button>
                          </div>
                        </div>

                        {/* Active Constraints List */}
                        {totalConstraintsCount > 0 ? (
                          <div
                            data-testid="geometry-constraints-list"
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            {activeLengthConstraints.map((lc) => {
                              const a1 = displayMolecule.atoms.find((a) => a.id === lc.fromId);
                              const a2 = displayMolecule.atoms.find((a) => a.id === lc.toId);
                              const liveDist = a1 && a2 ? measureDistance(a1, a2) : lc.targetAngstrom;
                              const label =
                                a1 && a2
                                  ? `${a1.element}#${a1.id}–${a2.element}#${a2.id}`
                                  : `Bond ${lc.fromId}–${lc.toId}`;
                              return (
                                <div
                                  key={lc.id}
                                  data-testid={`constraint-item-${lc.id}`}
                                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-mono-tabular ${
                                    lc.locked
                                      ? 'bg-amber-500/14 border-amber-400/50 text-amber-200'
                                      : 'bg-white/5 border-white/10 text-[#94A3B8]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleToggleConstraintLock('length', lc.id)}
                                    aria-label={`${lc.locked ? 'Unlock' : 'Lock'} bond ${label}`}
                                    className="flex items-center gap-1 hover:text-white cursor-pointer"
                                  >
                                    {lc.locked ? (
                                      <Lock className="w-3 h-3 text-amber-400" />
                                    ) : (
                                      <Unlock className="w-3 h-3" />
                                    )}
                                    <span>
                                      {label} · {liveDist.toFixed(3)} Å
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveConstraint('length', lc.id)}
                                    aria-label={`Remove constraint ${label}`}
                                    className="text-rose-400 hover:text-rose-300 ml-0.5 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}

                            {activeAngleConstraints.map((ac) => {
                              const aA = displayMolecule.atoms.find((a) => a.id === ac.atomAId);
                              const aV = displayMolecule.atoms.find((a) => a.id === ac.vertexId);
                              const aC = displayMolecule.atoms.find((a) => a.id === ac.atomCId);
                              const liveDeg =
                                aA && aV && aC ? measureAngle(aA, aV, aC) : ac.targetDeg;
                              const label =
                                aA && aV && aC
                                  ? `${aA.element}#${aA.id}–${aV.element}#${aV.id}–${aC.element}#${aC.id}`
                                  : `Angle ${ac.atomAId}-${ac.vertexId}-${ac.atomCId}`;
                              return (
                                <div
                                  key={ac.id}
                                  data-testid={`constraint-item-${ac.id}`}
                                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-mono-tabular ${
                                    ac.locked
                                      ? 'bg-sky-500/14 border-sky-400/50 text-sky-200'
                                      : 'bg-white/5 border-white/10 text-[#94A3B8]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleToggleConstraintLock('angle', ac.id)}
                                    aria-label={`${ac.locked ? 'Unlock' : 'Lock'} angle ${label}`}
                                    className="flex items-center gap-1 hover:text-white cursor-pointer"
                                  >
                                    {ac.locked ? (
                                      <Lock className="w-3 h-3 text-sky-400" />
                                    ) : (
                                      <Unlock className="w-3 h-3" />
                                    )}
                                    <span>
                                      ∠ {label} · {liveDeg.toFixed(1)}°
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveConstraint('angle', ac.id)}
                                    aria-label={`Remove angle constraint ${label}`}
                                    className="text-rose-400 hover:text-rose-300 ml-0.5 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#94A3B8]">
                            Pick any bond or vertex angle above (or tap a bond in 3D / measure 3 atoms with Ruler) and lock its target Å or °. Locked values move coordinates immediately and stay rigid during Most Stable minimization.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {dockTab === 'condensed' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-mono-tabular text-sm font-bold text-[#38BDF8]">
                          {condensedReport.condensedFormula}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#94A3B8] whitespace-nowrap">
                          {localStereo.formula} · {condensedReport.sigmaBonds} σ · {condensedReport.piBonds} π{localStereo.dbe >= 0 ? ` · DBE ${localStereo.dbe}` : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {condensedReport.groupBreakdown.slice(0, 6).map((g) => (
                          <span
                            key={`${g.unit}-${g.hybridization}`}
                            className="px-2 py-0.5 rounded-md bg-white/6 border border-white/10 font-mono-tabular text-[11px] text-[#E2E8F0] whitespace-nowrap"
                          >
                            {g.count}× {g.unit}{' '}
                            <span className="text-[#94A3B8]">({g.hybridization})</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRenderStyle('bond-line')}
                        className="h-8 px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#E2E8F0] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <GitBranch className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>Bond-Line 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartOpen(true)}
                        className="h-8 px-3.5 rounded-lg bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <TableProperties className="w-3.5 h-3.5" />
                        <span>Open JEE Formula Chart</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          )}
        </div>

        {/* Sleek Slide-Over Right Inspector Drawer (Docked on xl+, clean slide-over on tablet/mobile; hidden in Zen mode) */}
        {inspectorOpen && !zenMode && (
          <aside className="absolute inset-y-0 right-0 z-30 w-full max-w-[360px] xl:static xl:w-[360px] shrink-0 bg-[var(--bg-surface)] text-[var(--text-primary)] border-l border-[var(--border-hairline)] flex flex-col overflow-hidden shadow-2xl xl:shadow-none">
            {/* Inspector Header */}
            <div className="shrink-0 px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex-1">
                <button
                  type="button"
                  onClick={() => setInspectorTab('stereo')}
                  style={
                    inspectorTab === 'stereo'
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    inspectorTab === 'stereo'
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Stereo & CIP
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('isomers')}
                  style={
                    inspectorTab === 'isomers'
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    inspectorTab === 'isomers'
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Isomers & AI
                </button>
              </div>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                aria-label="Close inspector"
                className="w-8 h-8 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] xl:hidden shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Inspector Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {inspectorTab === 'stereo' ? (
                <>
                  {/* Deep AI Trigger + Export */}
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Atom className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                      <span>Stereo Analyzer</span>
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleExportStudyNotes}
                        title="Export Markdown study notes"
                        className="h-8 w-8 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDeepAiAnalysis}
                        disabled={aiLoading}
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary)',
                        }}
                        className="h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        {aiLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{aiLoading ? 'Analyzing...' : 'Deep AI'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quantitative Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Optical Activity</p>
                      <p className={`text-xs font-bold mt-0.5 ${opticalColorClass}`}>
                        {aiAnalysis?.opticalActivity || localStereo.opticalActivity}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Stereoisomers</p>
                      <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {aiAnalysis?.totalStereoisomers ?? localStereo.totalStereoisomersEstimate}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Geometric (E/Z)</p>
                      <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                        {aiAnalysis?.geometricInfo?.hasGeometricIsomerism
                          ? aiAnalysis.geometricInfo.configuration
                          : localStereo.geometricConfig !== 'None'
                            ? `(${localStereo.geometricConfig}) ${localStereo.geometricConfig === 'Z' ? 'Cis' : 'Trans'}`
                            : 'None'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Chiral Centers</p>
                      <p className="font-mono-tabular text-sm font-bold text-amber-600 dark:text-[#FBBF24] mt-0.5">
                        {aiAnalysis
                          ? aiAnalysis.chiralCenters.length
                          : localStereo.chiralCenters.length}
                      </p>
                    </div>
                  </div>

                  {/* 3D Bonding Effects & JEE Exceptions Card */}
                  {effectsReport.exceptions.length > 0 && (
                    <div
                      data-testid="inspector-effects-card"
                      className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-500 dark:text-[#34D399]" />
                          <span>3D Effects &amp; JEE Exceptions</span>
                        </h3>
                        <button
                          type="button"
                          onClick={handleMostStableStructure}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-[#34D399] hover:bg-emerald-500/25 cursor-pointer"
                        >
                          Most Stable
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {effectsReport.exceptions.map((ex) => (
                          <div
                            key={ex.id}
                            className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[var(--text-primary)]">
                                {ex.title}
                              </span>
                              <span className="font-mono-tabular text-[10px] font-semibold text-emerald-600 dark:text-[#34D399] shrink-0">
                                {ex.category}
                              </span>
                            </div>
                            <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                              {ex.summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Hybridization & Planes 1-Tap Demos */}
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                        <span>Hybridization Planes Demo</span>
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['sp3', 'sp³ Tetra'],
                          ['sp2-cis', 'sp² Cis'],
                          ['sp2-trans', 'sp² Trans'],
                          ['sp', 'sp Linear'],
                          ['allene', 'Allene 90°'],
                        ] as const
                      ).map(([kind, label]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => handleLoadHybridDemo(kind)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] hover:bg-[#7C5CFF] hover:text-white border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {localStereo.valenceWarnings.length > 0 && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185] space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Valence Check</span>
                      </div>
                      {localStereo.valenceWarnings.map((w, i) => (
                        <p key={i} className="font-mono-tabular text-[11px]">
                          {w}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* CIP Priority Assignments */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[var(--text-secondary)]">
                      CIP Priority Assignments
                    </h3>
                    {aiAnalysis && aiAnalysis.chiralCenters.length > 0 ? (
                      <div className="space-y-2">
                        {aiAnalysis.chiralCenters.map((cc, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                                Atom C#{cc.atomIndex}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  cc.configuration === 'R'
                                    ? 'text-emerald-600 dark:text-[#34D399]'
                                    : 'text-amber-600 dark:text-[#FBBF24]'
                                }`}
                              >
                                ({cc.configuration})
                              </span>
                            </div>
                            <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                              {cc.priorities.map((p, i) => `${i + 1}: ${p}`).join(' › ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : localStereo.chiralCenters.length > 0 ? (
                      <div className="space-y-2">
                        {localStereo.chiralCenters.map((cc) => (
                          <button
                            key={cc.atomId}
                            type="button"
                            onClick={() => setSelectedAtomId(cc.atomId)}
                            className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF]/60 border border-[var(--border-hairline)] space-y-1 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                                Stereocenter C#{cc.atomId}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  cc.configuration === 'R'
                                    ? 'text-emerald-600 dark:text-[#34D399]'
                                    : 'text-amber-600 dark:text-[#FBBF24]'
                                }`}
                              >
                                ({cc.configuration})
                              </span>
                            </div>
                            <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                              {cc.priorities.map((p) => `${p.rank}: ${p.label}`).join(' › ')}
                            </p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">
                        No sp³ tetrahedral chiral centers detected in the current structure.
                      </p>
                    )}
                  </div>

                  {aiError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185] space-y-2"
                    >
                      <p className="leading-relaxed">{aiError}</p>
                      {aiNeedsKey && onOpenSettings && (
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          className="studio-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Open Settings & Add Gemini Key
                        </button>
                      )}
                    </div>
                  )}

                  {aiAnalysis && (
                    <div className="space-y-2.5 pt-2.5 border-t border-[var(--border-hairline)]">
                      <div>
                        <h3 className="text-xs font-bold text-teal-600 dark:text-[#2DD4BF]">
                          Symmetry Elements
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {aiAnalysis.symmetryElements.join(' · ')}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/35">
                        <h3 className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                          JEE Advanced Insight
                        </h3>
                        <p className="text-xs text-[var(--text-primary)] mt-1 leading-relaxed">
                          {aiAnalysis.jeeInsight}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeMolecule(
                            {
                              ...displayMolecule,
                              iupacName: aiAnalysis.iupacName,
                              commonName: aiAnalysis.commonName,
                              opticalActivityHint: aiAnalysis.opticalActivity,
                              description: aiAnalysis.jeeInsight,
                            },
                            false,
                          )
                        }
                        className="w-full py-2 rounded-xl bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Apply AI IUPAC Name</span>
                      </button>
                    </div>
                  )}

                  {!aiAnalysis && displayMolecule.description && (
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {displayMolecule.description}
                      </p>
                    </div>
                  )}

                  {/* Quick JEE Tutor Q&A */}
                  <section className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                    <h3 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                      <span>Ask JEE Chemistry Tutor</span>
                    </h3>
                    <form onSubmit={handleAskTutor} className="flex gap-1.5">
                      <input
                        type="text"
                        value={tutorQuestion}
                        onChange={(e) => setTutorQuestion(e.target.value)}
                        placeholder="Ask about planes, CIP, or isomerism..."
                        className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                      <button
                        type="submit"
                        disabled={tutorLoading || !tutorQuestion.trim()}
                        aria-label="Send question"
                        className="studio-btn-primary h-9 w-9 shrink-0 rounded-xl flex items-center justify-center disabled:opacity-45 cursor-pointer"
                      >
                        {tutorLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </form>
                    {tutorAnswer && (
                      <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap space-y-2">
                        <p>{tutorAnswer}</p>
                        {tutorNeedsKey && onOpenSettings && (
                          <button
                            type="button"
                            onClick={onOpenSettings}
                            className="studio-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                          >
                            Open Settings & Add Gemini Key
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <section className="space-y-3.5">
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2.5">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        All Isomers &amp; Stereoisomers
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        Generate enantiomers, diastereomers, E/Z &amp; structural isomers for{' '}
                        <span
                          className="font-mono-tabular font-semibold"
                          style={{ color: 'var(--accent-secondary)' }}
                        >
                          {localStereo.formula}
                        </span>
                        .
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="lab-generate-isomers-btn"
                      disabled={labIsomersLoading}
                      onClick={() => void handleGenerateLabIsomers()}
                      className="studio-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {labIsomersLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {labIsomersLoading ? 'Computing 3D Isomers...' : 'Generate 3D Isomers'}
                      </span>
                    </button>
                  </div>

                  {labIsomersError && (
                    <div
                      role={labIsomers.length > 0 ? 'status' : 'alert'}
                      className={`p-3 rounded-xl border text-xs space-y-2 ${
                        labIsomers.length > 0
                          ? 'bg-sky-500/10 border-sky-500/35 text-sky-700 dark:text-[#7DD3FC]'
                          : 'bg-rose-500/10 border-rose-500/40 text-rose-500 dark:text-[#FB7185]'
                      }`}
                    >
                      <p className="leading-relaxed">{labIsomersError}</p>
                      {labIsomersNeedsKey && onOpenSettings && (
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          className="studio-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Open Settings &amp; Add Gemini Key
                        </button>
                      )}
                    </div>
                  )}

                  {matchingFamily && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[var(--text-secondary)]">
                        Curated JEE Family · {matchingFamily.title}
                      </p>
                      {matchingFamily.isomers.map((iso) => {
                        const isCurrent = iso.molecule.id === displayMolecule.id;
                        return (
                          <div
                            key={iso.id}
                            className={`p-3 rounded-xl border space-y-1.5 ${
                              isCurrent
                                ? 'bg-[#7C5CFF]/12 border-[#7C5CFF]'
                                : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                                  {iso.molecule.iupacName}
                                </p>
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  {iso.molecule.commonName} ·{' '}
                                  <span className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">
                                    {iso.category}
                                  </span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowHybridPlanes(true);
                                  onChangeMolecule({ ...iso.molecule }, true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#7C5CFF] text-white text-[11px] font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
                              >
                                <span>Load</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                              {iso.keyDifference}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {labIsomers.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                        Generated 3D Isomers ({labIsomers.length})
                      </p>
                      {labIsomers.map((iso, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                                {iso.iupacName}
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                {iso.commonName} ·{' '}
                                <span className="text-sky-600 dark:text-[#38BDF8] font-semibold">
                                  {iso.category}
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setShowHybridPlanes(true);
                                onChangeMolecule(iso.molecule, true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#7C5CFF] text-white text-[11px] font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
                            >
                              <span>3D</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                            {iso.keyDifference}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* JEE Condensed Formula & 3D Bond-Line Reference Chart Modal */}
      <CondensedFormulaChartModal
        open={chartOpen}
        onClose={() => setChartOpen(false)}
        activeMolecule={displayMolecule}
        activeFormula={localStereo.formula}
        activeReport={condensedReport}
        onLoadMolecule={(mol, style) => {
          onChangeMolecule(mol, true);
          if (style) setRenderStyle(style);
        }}
      />

      {/* Full-Screen Augmented Reality Desk Projection Overlay */}
      {arOpen && (
        <ArDeskOverlay
          molecule={displayMolecule}
          renderStyle={renderStyle}
          onChangeRenderStyle={setRenderStyle}
          onChangeMolecule={(next) => onChangeMolecule(next, true)}
          onClose={() => setArOpen(false)}
        />
      )}
    </div>
  );
};
