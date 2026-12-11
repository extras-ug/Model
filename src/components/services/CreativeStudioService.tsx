import { useEffect, useRef, useState } from 'react';
import { Check, Download, Eraser, Save, Sparkles, Upload } from 'lucide-react';
import { saveLabWorkspace } from '../../services/elijahData';
import type { AccentPalette, UserProfile } from '../../types';

interface CreativeStudioServiceProps {
  profile: UserProfile;
  onSendToUpload: (preset: {
    title: string;
    caption: string;
    category: 'Creative';
    accentPalette: AccentPalette;
  }) => void;
}

const BRUSH_COLORS = ['#FFFFFF', '#3BB3C3', '#EA284C', '#F59E0B', '#34D399', '#818CF8'];
const BG_THEMES: Array<{ id: AccentPalette; label: string; start: string; end: string }> = [
  { id: 'cyan-rose', label: 'Elijah Dawn', start: '#13323C', end: '#4A1223' },
  { id: 'indigo-sky', label: 'Midnight Grid', start: '#0B1120', end: '#1E1B4B' },
  { id: 'emerald-teal', label: 'Deep Emerald', start: '#062620', end: '#0D2433' },
  { id: 'amber-violet', label: 'Solar Dusk', start: '#3B1A08', end: '#2B0D3B' },
];

export function CreativeStudioService({
  profile,
  onSendToUpload,
}: CreativeStudioServiceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [title, setTitle] = useState('Elijah Studio Study 01');
  const [brushColor, setBrushColor] = useState('#FFFFFF');
  const [brushSize, setBrushSize] = useState(5);
  const [bgTheme, setBgTheme] = useState<AccentPalette>('cyan-rose');
  const [strokeCount, setStrokeCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const paintBackground = (themeId: AccentPalette) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = BG_THEMES.find((t) => t.id === themeId) || BG_THEMES[0];
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, theme.start);
    grad.addColorStop(1, theme.end);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle geometric guide lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 40; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 40; y < canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    paintBackground(bgTheme);
    setStrokeCount(0);
  }, [bgTheme]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setStrokeCount((c) => c + 1);
  };

  const handleStampEmblem = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const grad = ctx.createLinearGradient(cx - 50, cy - 50, cx + 50, cy + 50);
    grad.addColorStop(0, '#3BB3C3');
    grad.addColorStop(0.5, '#A93C73');
    grad.addColorStop(1, '#EA284C');

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 18);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx - 12, cy + 18);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.restore();
    setStrokeCount((c) => c + 1);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${title.trim().replace(/\s+/g, '-').toLowerCase() || 'elijah-studio'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleSaveWorkspace = async () => {
    if (saving || !title.trim()) return;
    setSaving(true);
    try {
      await saveLabWorkspace(profile.uid, {
        type: 'creative-studio',
        title,
        summary: `Canvas study (${bgTheme}) with ${strokeCount} stroke layers.`,
        details: {
          theme: bgTheme,
          brushColor,
          brushSize,
          strokeCount,
        },
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Canvas Board */}
      <div className="lg:col-span-8 rounded-2xl bg-[#101420] border border-white/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            aria-label="Studio workspace title"
            className="min-h-[40px] px-3 rounded-xl bg-[#080A11] border border-white/10 text-sm font-semibold text-white focus:outline-none focus:border-white/30 flex-1 min-w-[200px]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStampEmblem}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stamp Logo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                paintBackground(bgTheme);
                setStrokeCount(0);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={800}
          height={460}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full aspect-[800/460] rounded-xl border border-white/10 touch-none cursor-crosshair bg-[#080A11]"
        />
      </div>

      {/* Controls & Save */}
      <div className="lg:col-span-4 rounded-2xl bg-[#101420] border border-white/10 p-5 space-y-6">
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-slate-300">Background Palette</p>
          <div className="grid grid-cols-2 gap-2">
            {BG_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBgTheme(t.id)}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                  bgTheme === t.id
                    ? 'border-white bg-white/10 text-white'
                    : 'border-white/10 bg-[#080A11] text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium text-slate-300">Brush Color</p>
          <div className="flex flex-wrap gap-2">
            {BRUSH_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Select brush color ${color}`}
                onClick={() => setBrushColor(color)}
                className={`h-10 w-10 rounded-full border-2 transition-transform cursor-pointer ${
                  brushColor === color ? 'border-white scale-110' : 'border-white/20'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="brush-size" className="font-medium text-slate-300">
              Brush Size
            </label>
            <span className="text-slate-400 tabular-nums">{brushSize}px</span>
          </div>
          <input
            id="brush-size"
            type="range"
            min={2}
            max={24}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full accent-white cursor-pointer"
          />
        </div>

        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveWorkspace()}
            className="w-full min-h-[46px] px-4 rounded-xl bg-white text-[#080A11] hover:bg-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Saved to Profile</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Studio Workspace'}</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export PNG</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onSendToUpload({
                  title,
                  caption: `Created in Elijah Creative Studio (${strokeCount} layers).`,
                  category: 'Creative',
                  accentPalette: bgTheme,
                })
              }
              className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Post Reel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
