import { useMemo, useState } from 'react';
import {
  Atom,
  Check,
  Cpu,
  Download,
  Microscope,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { saveLabWorkspace } from '../../services/elijahData';
import type { UserProfile } from '../../types';

interface ChemistryTechLabServiceProps {
  profile: UserProfile;
}

type AtomElement = 'C' | 'N' | 'O' | 'S';

interface MolAtom {
  id: string;
  el: AtomElement;
  x: number;
  y: number;
  labelSuffix?: string;
}

interface MolBond {
  from: string;
  to: string;
  order: 1 | 2;
}

interface ScaffoldPreset {
  id: 'caffeine' | 'aspirin' | 'benzene' | 'ethanol';
  name: string;
  iupac: string;
  atoms: MolAtom[];
  bonds: MolBond[];
}

const SCAFFOLDS: ScaffoldPreset[] = [
  {
    id: 'caffeine',
    name: 'Caffeine',
    iupac: '1,3,7-Trimethylpurine-2,6-dione',
    atoms: [
      { id: 'o6', el: 'O', x: 155, y: 38 },
      { id: 'c6', el: 'C', x: 155, y: 84 },
      { id: 'n1', el: 'N', x: 110, y: 112 },
      { id: 'c1m', el: 'C', x: 64, y: 90, labelSuffix: 'H3' },
      { id: 'c2', el: 'C', x: 110, y: 164 },
      { id: 'o2', el: 'O', x: 66, y: 192 },
      { id: 'n3', el: 'N', x: 155, y: 192 },
      { id: 'c3m', el: 'C', x: 155, y: 242, labelSuffix: 'H3' },
      { id: 'c4', el: 'C', x: 202, y: 164 },
      { id: 'c5', el: 'C', x: 202, y: 112 },
      { id: 'n7', el: 'N', x: 252, y: 96 },
      { id: 'c7m', el: 'C', x: 270, y: 48, labelSuffix: 'H3' },
      { id: 'c8', el: 'C', x: 282, y: 138, labelSuffix: 'H' },
      { id: 'n9', el: 'N', x: 252, y: 180 },
    ],
    bonds: [
      { from: 'c6', to: 'o6', order: 2 },
      { from: 'c6', to: 'n1', order: 1 },
      { from: 'n1', to: 'c1m', order: 1 },
      { from: 'n1', to: 'c2', order: 1 },
      { from: 'c2', to: 'o2', order: 2 },
      { from: 'c2', to: 'n3', order: 1 },
      { from: 'n3', to: 'c3m', order: 1 },
      { from: 'n3', to: 'c4', order: 1 },
      { from: 'c4', to: 'c5', order: 2 },
      { from: 'c5', to: 'c6', order: 1 },
      { from: 'c5', to: 'n7', order: 1 },
      { from: 'n7', to: 'c7m', order: 1 },
      { from: 'n7', to: 'c8', order: 1 },
      { from: 'c8', to: 'n9', order: 2 },
      { from: 'n9', to: 'c4', order: 1 },
    ],
  },
  {
    id: 'aspirin',
    name: 'Aspirin',
    iupac: '2-Acetoxybenzoic acid',
    atoms: [
      { id: 'a1', el: 'C', x: 130, y: 96 },
      { id: 'a2', el: 'C', x: 180, y: 96 },
      { id: 'a3', el: 'C', x: 205, y: 140 },
      { id: 'a4', el: 'C', x: 180, y: 184 },
      { id: 'a5', el: 'C', x: 130, y: 184 },
      { id: 'a6', el: 'C', x: 105, y: 140 },
      { id: 'c7', el: 'C', x: 210, y: 52 },
      { id: 'o8', el: 'O', x: 182, y: 20 },
      { id: 'o9', el: 'O', x: 262, y: 56, labelSuffix: 'H' },
      { id: 'o10', el: 'O', x: 256, y: 140 },
      { id: 'c11', el: 'C', x: 286, y: 184 },
      { id: 'o12', el: 'O', x: 326, y: 164 },
      { id: 'c13', el: 'C', x: 280, y: 236, labelSuffix: 'H3' },
    ],
    bonds: [
      { from: 'a1', to: 'a2', order: 2 },
      { from: 'a2', to: 'a3', order: 1 },
      { from: 'a3', to: 'a4', order: 2 },
      { from: 'a4', to: 'a5', order: 1 },
      { from: 'a5', to: 'a6', order: 2 },
      { from: 'a6', to: 'a1', order: 1 },
      { from: 'a2', to: 'c7', order: 1 },
      { from: 'c7', to: 'o8', order: 2 },
      { from: 'c7', to: 'o9', order: 1 },
      { from: 'a3', to: 'o10', order: 1 },
      { from: 'o10', to: 'c11', order: 1 },
      { from: 'c11', to: 'o12', order: 2 },
      { from: 'c11', to: 'c13', order: 1 },
    ],
  },
  {
    id: 'benzene',
    name: 'Benzene',
    iupac: 'Cyclohexa-1,3,5-triene',
    atoms: [
      { id: 'b1', el: 'C', x: 180, y: 66 },
      { id: 'b2', el: 'C', x: 244, y: 103 },
      { id: 'b3', el: 'C', x: 244, y: 177 },
      { id: 'b4', el: 'C', x: 180, y: 214 },
      { id: 'b5', el: 'C', x: 116, y: 177 },
      { id: 'b6', el: 'C', x: 116, y: 103 },
    ],
    bonds: [
      { from: 'b1', to: 'b2', order: 2 },
      { from: 'b2', to: 'b3', order: 1 },
      { from: 'b3', to: 'b4', order: 2 },
      { from: 'b4', to: 'b5', order: 1 },
      { from: 'b5', to: 'b6', order: 2 },
      { from: 'b6', to: 'b1', order: 1 },
    ],
  },
  {
    id: 'ethanol',
    name: 'Ethanol',
    iupac: 'Ethyl alcohol (C2H5OH)',
    atoms: [
      { id: 'e1', el: 'C', x: 105, y: 150, labelSuffix: 'H3' },
      { id: 'e2', el: 'C', x: 180, y: 116, labelSuffix: 'H2' },
      { id: 'e3', el: 'O', x: 255, y: 150, labelSuffix: 'H' },
    ],
    bonds: [
      { from: 'e1', to: 'e2', order: 1 },
      { from: 'e2', to: 'e3', order: 1 },
    ],
  },
];

const ATOM_COLORS: Record<AtomElement, { fill: string; name: string; atomicNumber: number; mass: number }> = {
  C: { fill: '#64748B', name: 'Carbon', atomicNumber: 6, mass: 12.011 },
  N: { fill: '#38BDF8', name: 'Nitrogen', atomicNumber: 7, mass: 14.007 },
  O: { fill: '#F43F5E', name: 'Oxygen', atomicNumber: 8, mass: 15.999 },
  S: { fill: '#FBBF24', name: 'Sulfur', atomicNumber: 16, mass: 32.06 },
};

type GateType = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR';

function evalGate(gate: GateType, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'XOR':
      return a !== b;
    case 'NAND':
      return !(a && b);
    case 'NOR':
      return !(a || b);
  }
}

export function ChemistryTechLabService({ profile }: ChemistryTechLabServiceProps) {
  const [labMode, setLabMode] = useState<'chemistry' | 'tech'>('chemistry');

  // Molecular scaffold state
  const [activeScaffoldId, setActiveScaffoldId] = useState<ScaffoldPreset['id']>('caffeine');
  const [atoms, setAtoms] = useState<MolAtom[]>(SCAFFOLDS[0].atoms);
  const [bonds, setBonds] = useState<MolBond[]>(SCAFFOLDS[0].bonds);
  const [selectedAtomId, setSelectedAtomId] = useState<string>(SCAFFOLDS[0].atoms[0].id);
  const [placementElement, setPlacementElement] = useState<AtomElement>('C');
  const [historyStack, setHistoryStack] = useState<Array<{ atoms: MolAtom[]; bonds: MolBond[] }>>([]);

  // Tech Dev Lab state
  const [gateType, setGateType] = useState<GateType>('XOR');
  const [inputA, setInputA] = useState(true);
  const [inputB, setInputB] = useState(false);
  const [clockMHz, setClockMHz] = useState(240);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeScaffold = useMemo(
    () => SCAFFOLDS.find((s) => s.id === activeScaffoldId) || SCAFFOLDS[0],
    [activeScaffoldId],
  );

  const selectedAtom = useMemo(
    () => atoms.find((a) => a.id === selectedAtomId) || atoms[0],
    [atoms, selectedAtomId],
  );

  const formulaSummary = useMemo(() => {
    const counts: Record<AtomElement, number> = { C: 0, N: 0, O: 0, S: 0 };
    let molarMass = 0;
    for (const a of atoms) {
      counts[a.el] += 1;
      molarMass += ATOM_COLORS[a.el].mass;
    }
    const parts = (['C', 'N', 'O', 'S'] as AtomElement[])
      .filter((el) => counts[el] > 0)
      .map((el) => `${el}${counts[el] > 1 ? counts[el] : ''}`);
    return {
      formula: parts.join(' ') || 'Empty',
      mass: molarMass.toFixed(2),
    };
  }, [atoms]);

  const handleSelectScaffold = (preset: ScaffoldPreset) => {
    setActiveScaffoldId(preset.id);
    setAtoms(preset.atoms);
    setBonds(preset.bonds);
    setSelectedAtomId(preset.atoms[0]?.id || '');
    setHistoryStack([]);
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 360);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 280);

    // Check if user tapped an existing atom
    const hit = atoms.find((a) => Math.hypot(a.x - x, a.y - y) < 18);
    if (hit) {
      setSelectedAtomId(hit.id);
      return;
    }

    // Add a new atom bonded to the selected atom
    const newId = `atom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const newAtom: MolAtom = {
      id: newId,
      el: placementElement,
      x: Math.max(22, Math.min(338, x)),
      y: Math.max(22, Math.min(258, y)),
    };

    setHistoryStack((prev) => [...prev.slice(-15), { atoms, bonds }]);
    setAtoms((prev) => [...prev, newAtom]);
    if (selectedAtom) {
      setBonds((prev) => [...prev, { from: selectedAtom.id, to: newId, order: 1 }]);
    }
    setSelectedAtomId(newId);
  };

  const handleUndo = () => {
    const last = historyStack[historyStack.length - 1];
    if (!last) return;
    setAtoms(last.atoms);
    setBonds(last.bonds);
    setHistoryStack((prev) => prev.slice(0, -1));
    if (last.atoms.length > 0) {
      setSelectedAtomId(last.atoms[last.atoms.length - 1].id);
    }
  };

  const handleResetScaffold = () => {
    setHistoryStack((prev) => [...prev.slice(-15), { atoms, bonds }]);
    setAtoms(activeScaffold.atoms);
    setBonds(activeScaffold.bonds);
    setSelectedAtomId(activeScaffold.atoms[0]?.id || '');
  };

  const handleExportMol = async () => {
    const header = `${activeScaffold.name}\n  ElijahLab2D\n\n`;
    const countsLine = `${String(atoms.length).padStart(3, ' ')}${String(bonds.length).padStart(3, ' ')}  0  0  0  0  0  0  0  0999 V2000\n`;
    const atomLines = atoms
      .map((a) => {
        const xStr = (a.x / 20).toFixed(4).padStart(10, ' ');
        const yStr = (-a.y / 20).toFixed(4).padStart(10, ' ');
        const zStr = '0.0000'.padStart(10, ' ');
        return `${xStr}${yStr}${zStr} ${a.el.padEnd(3, ' ')} 0  0  0  0  0  0\n`;
      })
      .join('');
    const indexMap = new Map(atoms.map((a, idx) => [a.id, idx + 1]));
    const bondLines = bonds
      .map((b) => {
        const i1 = String(indexMap.get(b.from) || 1).padStart(3, ' ');
        const i2 = String(indexMap.get(b.to) || 1).padStart(3, ' ');
        const ord = String(b.order).padStart(3, ' ');
        return `${i1}${i2}${ord}  0  0  0  0\n`;
      })
      .join('');
    const molContent = `${header}${countsLine}${atomLines}${bondLines}M  END\n`;

    const blob = new Blob([molContent], { type: 'chemical/x-mdl-molfile' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeScaffold.id}.mol`;
    a.click();
    URL.revokeObjectURL(url);

    await handleSaveLab();
  };

  const gateOutput = evalGate(gateType, inputA, inputB);
  const cycleNs = (1000 / clockMHz).toFixed(2);

  const handleSaveLab = async () => {
    if (saving) return;
    setSaving(true);
    try {
      if (labMode === 'chemistry') {
        await saveLabWorkspace(profile.uid, {
          type: 'chemistry-lab',
          title: `${activeScaffold.name} (${formulaSummary.formula})`,
          summary: `${activeScaffold.iupac} · ${atoms.length} atoms, ${bonds.length} bonds`,
          details: {
            scaffold: activeScaffold.id,
            formula: formulaSummary.formula,
            atomCount: atoms.length,
            bondCount: bonds.length,
          },
        });
      } else {
        await saveLabWorkspace(profile.uid, {
          type: 'tech-lab',
          title: `${gateType} Logic Circuit @ ${clockMHz} MHz`,
          summary: `Inputs A=${inputA ? 1 : 0}, B=${inputB ? 1 : 0} -> Output Q=${gateOutput ? 1 : 0}`,
          details: {
            gate: gateType,
            inputA,
            inputB,
            output: gateOutput,
            clockMHz,
          },
        });
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Lab mode"
          className="flex items-center gap-2 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={labMode === 'chemistry'}
            onClick={() => setLabMode('chemistry')}
            className={`min-h-[44px] px-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
              labMode === 'chemistry'
                ? 'border-cyan-400 bg-cyan-500/10 text-white'
                : 'border-white/10 bg-[#101420] text-slate-400 hover:text-white'
            }`}
          >
            <Microscope className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Chemistry Lab</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={labMode === 'tech'}
            onClick={() => setLabMode('tech')}
            className={`min-h-[44px] px-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
              labMode === 'tech'
                ? 'border-cyan-400 bg-cyan-500/10 text-white'
                : 'border-white/10 bg-[#101420] text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            <span>Tech Dev Lab</span>
          </button>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveLab()}
          className="min-h-[44px] px-4 rounded-xl bg-white text-[#080A11] hover:bg-slate-200 text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          {savedNotice ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Workspace'}</span>
            </>
          )}
        </button>
      </div>

      {labMode === 'chemistry' ? (
        <div className="space-y-5">
          {/* Interactive Molecular Scaffolds Selector */}
          <div className="space-y-2.5">
            <p className="text-sm font-medium text-slate-300">Interactive Molecular Scaffolds</p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {SCAFFOLDS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectScaffold(preset)}
                  className={`min-h-[40px] px-4 rounded-2xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeScaffoldId === preset.id
                      ? 'bg-indigo-500/25 border-indigo-400/60 text-white'
                      : 'bg-[#101420] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Molecular Canvas Card */}
            <div className="lg:col-span-7 rounded-2xl bg-[#101420] border border-white/10 p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-white">{activeScaffold.name}</h2>
                  <p className="text-xs text-sky-400 truncate">{activeScaffold.iupac}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={historyStack.length === 0}
                    aria-label="Undo last atom"
                    className="min-h-[38px] min-w-[38px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <Undo2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetScaffold}
                    aria-label="Reset scaffold"
                    className="min-h-[38px] min-w-[38px] rounded-xl text-rose-400 hover:bg-rose-500/15 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportMol()}
                    aria-label="Download MOL file"
                    className="min-h-[38px] min-w-[38px] rounded-xl text-emerald-400 hover:bg-emerald-500/15 flex items-center justify-center cursor-pointer"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Blueprint Grid SVG Canvas */}
              <div className="rounded-2xl bg-[#070B14] border border-white/10 overflow-hidden">
                <svg
                  viewBox="0 0 360 280"
                  onClick={handleCanvasClick}
                  className="w-full h-auto cursor-crosshair select-none"
                  role="img"
                  aria-label={`${activeScaffold.name} interactive molecular canvas`}
                >
                  <defs>
                    <pattern id="chemGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path
                        d="M 20 0 L 0 0 0 20"
                        fill="none"
                        stroke="rgba(148,163,184,0.08)"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width="360" height="280" fill="url(#chemGrid)" />

                  {/* Covalent Bonds */}
                  {bonds.map((bond, i) => {
                    const a1 = atoms.find((a) => a.id === bond.from);
                    const a2 = atoms.find((a) => a.id === bond.to);
                    if (!a1 || !a2) return null;

                    if (bond.order === 2) {
                      const dx = a2.x - a1.x;
                      const dy = a2.y - a1.y;
                      const len = Math.hypot(dx, dy) || 1;
                      const nx = (-dy / len) * 3.2;
                      const ny = (dx / len) * 3.2;
                      return (
                        <g key={`${bond.from}-${bond.to}-${i}`}>
                          <line
                            x1={a1.x + nx}
                            y1={a1.y + ny}
                            x2={a2.x + nx}
                            y2={a2.y + ny}
                            stroke="#38BDF8"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                          <line
                            x1={a1.x - nx}
                            y1={a1.y - ny}
                            x2={a2.x - nx}
                            y2={a2.y - ny}
                            stroke="#38BDF8"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    }

                    return (
                      <line
                        key={`${bond.from}-${bond.to}-${i}`}
                        x1={a1.x}
                        y1={a1.y}
                        x2={a2.x}
                        y2={a2.y}
                        stroke="#CBD5E1"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {/* Atom Nodes */}
                  {atoms.map((atom) => {
                    const info = ATOM_COLORS[atom.el];
                    const isSelected = atom.id === selectedAtomId;
                    return (
                      <g key={atom.id} className="cursor-pointer">
                        {isSelected && (
                          <circle
                            cx={atom.x}
                            cy={atom.y}
                            r="18"
                            fill="none"
                            stroke="#38BDF8"
                            strokeWidth="2"
                            strokeOpacity="0.8"
                          />
                        )}
                        <circle
                          cx={atom.x}
                          cy={atom.y}
                          r="13"
                          fill={info.fill}
                          stroke="#070B14"
                          strokeWidth="2"
                        />
                        <text
                          x={atom.x}
                          y={atom.y + 4.5}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="12"
                          fontWeight="700"
                        >
                          {atom.el}
                        </text>
                        {atom.labelSuffix && (
                          <text
                            x={atom.x + 17}
                            y={atom.y + 4}
                            fill="#94A3B8"
                            fontSize="10"
                            fontWeight="600"
                          >
                            {atom.labelSuffix}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Bottom Helper & Save .MOL */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">
                    Tap canvas to add {placementElement} (bonds to selected)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#080A11] border border-white/10">
                    {(['C', 'N', 'O', 'S'] as AtomElement[]).map((el) => (
                      <button
                        key={el}
                        type="button"
                        onClick={() => setPlacementElement(el)}
                        className={`h-8 w-8 rounded-lg text-xs font-bold cursor-pointer ${
                          placementElement === el
                            ? 'bg-white text-[#080A11]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {el}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleExportMol()}
                    className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10 cursor-pointer whitespace-nowrap"
                  >
                    Save .MOL
                  </button>
                </div>
              </div>
            </div>

            {/* Hand Atom Inspector */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-[#101420] border border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Atom className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <h3 className="text-base font-semibold text-white">Hand Atom Inspector</h3>
                  </div>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {atoms.length} atoms
                  </span>
                </div>

                {selectedAtom && (
                  <div className="rounded-xl bg-[#080A11] border border-white/10 p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-11 w-11 rounded-full flex items-center justify-center text-base font-bold text-white shrink-0"
                        style={{ backgroundColor: ATOM_COLORS[selectedAtom.el].fill }}
                      >
                        {selectedAtom.el}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {ATOM_COLORS[selectedAtom.el].name} ({selectedAtom.el}
                          {selectedAtom.labelSuffix || ''})
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          Atomic #{ATOM_COLORS[selectedAtom.el].atomicNumber} ·{' '}
                          {ATOM_COLORS[selectedAtom.el].mass} u
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs">
                      <div className="p-2.5 rounded-lg bg-[#101420]">
                        <p className="text-slate-400">Formula</p>
                        <p className="font-mono font-semibold text-white mt-0.5">
                          {formulaSummary.formula}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#101420]">
                        <p className="text-slate-400">Est. Mass</p>
                        <p className="font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                          {formulaSummary.mass} g/mol
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Logic Gate Simulator */}
          <div className="lg:col-span-7 rounded-2xl bg-[#101420] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">Digital Logic Gate Bench</h3>
                <p className="text-xs text-slate-400">Toggle inputs and evaluate live gate output</p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#080A11] border border-white/10">
                {(['AND', 'OR', 'XOR', 'NAND', 'NOR'] as GateType[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGateType(g)}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                      gateType === g
                        ? 'bg-white text-[#080A11]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#080A11] border border-white/10 p-5 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex sm:flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setInputA((v) => !v)}
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                    inputA
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/15 bg-[#101420] text-slate-400'
                  }`}
                >
                  IN A: {inputA ? 'HIGH (1)' : 'LOW (0)'}
                </button>
                <button
                  type="button"
                  onClick={() => setInputB((v) => !v)}
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-mono font-semibold cursor-pointer transition-colors ${
                    inputB
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/15 bg-[#101420] text-slate-400'
                  }`}
                >
                  IN B: {inputB ? 'HIGH (1)' : 'LOW (0)'}
                </button>
              </div>

              <div className="px-6 py-4 rounded-xl border border-white/15 bg-[#101420] text-center">
                <p className="text-xs text-slate-400">Active Gate</p>
                <p className="text-xl font-mono font-bold text-white">{gateType}</p>
              </div>

              <div
                className={`px-5 py-4 rounded-xl border text-center min-w-[130px] ${
                  gateOutput
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/15 bg-[#101420] text-slate-400'
                }`}
              >
                <p className="text-xs opacity-80">Output Q</p>
                <p className="text-xl font-mono font-bold tabular-nums">
                  {gateOutput ? '1 (HIGH)' : '0 (LOW)'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="clock-mhz" className="font-medium text-slate-300">
                  Clock Frequency
                </label>
                <span className="text-slate-300 font-mono tabular-nums">
                  {clockMHz} MHz · {cycleNs} ns/cycle
                </span>
              </div>
              <input
                id="clock-mhz"
                type="range"
                min={50}
                max={1000}
                step={10}
                value={clockMHz}
                onChange={(e) => setClockMHz(Number(e.target.value))}
                className="w-full accent-white cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#101420] border border-white/10 p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">{gateType} Truth Table</h3>
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5">A</th>
                  <th className="py-2.5">B</th>
                  <th className="py-2.5 text-right">Output Q</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 tabular-nums">
                {[
                  [false, false],
                  [false, true],
                  [true, false],
                  [true, true],
                ].map(([a, b], i) => {
                  const out = evalGate(gateType, a, b);
                  const activeRow = a === inputA && b === inputB;
                  return (
                    <tr
                      key={i}
                      className={activeRow ? 'bg-white/10 text-white font-semibold' : 'text-slate-400'}
                    >
                      <td className="py-3">{a ? 1 : 0}</td>
                      <td className="py-3">{b ? 1 : 0}</td>
                      <td className="py-3 text-right">{out ? 1 : 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
