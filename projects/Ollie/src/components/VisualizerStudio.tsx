import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  ChevronLeft,
  ChevronRight,
  Download,
  Orbit,
  RefreshCw,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import {
  AssetGrade,
  FOIL_PRESETS,
  FoilParams,
  FoilPresetId,
  GRADE_META,
  LEGACY_ASSETS,
  LegacyAsset,
  SoundProfileId,
  formatSerial,
} from '../data/assets';
import { FoilCard3D, FoilCard3DHandle } from './FoilCard3D';
import { SOUND_PROFILES, soundEngine } from '../utils/soundEngine';

interface VisualizerStudioProps {
  selectedAsset: LegacyAsset;
  selectedSerial: number;
  soundProfile: SoundProfileId;
  onChangeSoundProfile: (profile: SoundProfileId) => void;
  onSelectAsset: (asset: LegacyAsset, serial?: number) => void;
}

const GRADES: AssetGrade[] = ['silver', 'gold', 'neon', 'members'];

export const VisualizerStudio: React.FC<VisualizerStudioProps> = ({
  selectedAsset,
  selectedSerial,
  soundProfile,
  onChangeSoundProfile,
  onSelectAsset,
}) => {
  const [foil, setFoil] = useState<FoilParams>(selectedAsset.defaultFoil);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [audioPulse, setAudioPulse] = useState(soundEngine.isPulseActive());
  const [audioEnergy, setAudioEnergy] = useState(0);

  const cardHandleRef = useRef<FoilCard3DHandle | null>(null);
  const auraCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setFoil(selectedAsset.defaultFoil);
    setFlipped(false);
  }, [selectedAsset]);

  useEffect(() => {
    return () => {
      soundEngine.stopAudioPulse();
    };
  }, []);

  const activeGradeMeta = GRADE_META[foil.grade];

  // Real-time grade-tinted radial audio harmonic equalizer behind the 3D Foil Card
  useEffect(() => {
    const canvas = auraCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const drawVisualizer = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const t = (now - start) * 0.001;
      const { energy, bars } = soundEngine.getSpectrum();

      setAudioEnergy((prev) => prev * 0.72 + energy * 0.28);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseRadius = Math.min(w, h) * 0.34;
      const accent = GRADE_META[foil.grade].accentHex;
      const glow = GRADE_META[foil.grade].glowRgba;

      // Ambient radial spotlight matching active foil grade
      const glowRadius = baseRadius * (1.5 + energy * 0.36);
      const radGrad = ctx.createRadialGradient(cx, cy, baseRadius * 0.1, cx, cy, glowRadius);
      radGrad.addColorStop(0, glow);
      radGrad.addColorStop(0.55, 'rgba(148, 163, 184, 0.04)');
      radGrad.addColorStop(1, 'rgba(6, 6, 8, 0)');
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = 0.22 + energy * 0.3;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * (1.03 + energy * 0.06), 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.1 + energy * 0.18;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * (1.22 + energy * 0.1), 0, Math.PI * 2);
      ctx.stroke();

      const tickCount = 64;
      for (let i = 0; i < tickCount; i++) {
        const angle = (i / tickCount) * Math.PI * 2 + t * 0.08;
        const bin = bars[i % bars.length] ?? 0;
        const ambientWave = (Math.sin(i * 0.45 + t * 1.9) * 0.5 + 0.5) * 0.12;
        const amp = audioPulse ? Math.max(ambientWave, bin) : ambientWave;

        const rInner = baseRadius * 1.07;
        const rOuter = rInner + 6 + amp * 38;

        ctx.globalAlpha = 0.16 + amp * 0.72;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
        ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
        ctx.stroke();
      }
      ctx.restore();

      rafId = requestAnimationFrame(drawVisualizer);
    };

    rafId = requestAnimationFrame(drawVisualizer);
    return () => cancelAnimationFrame(rafId);
  }, [audioPulse, foil.grade]);

  const applyGradeOverride = (grade: AssetGrade) => {
    soundEngine.playTick();
    const defaultPreset: Record<AssetGrade, FoilPresetId> = {
      silver: 'liquid-chrome',
      gold: 'bullion-gold',
      neon: 'kinetic-neon',
      members: 'members-prism',
    };
    const presetSpec = FOIL_PRESETS.find((p) => p.id === defaultPreset[grade])!;
    setFoil((f) => ({
      ...f,
      grade,
      preset: presetSpec.id,
      ...presetSpec.recommended,
    }));
  };

  const applyPreset = (presetId: FoilPresetId) => {
    const spec = FOIL_PRESETS.find((p) => p.id === presetId);
    if (!spec) return;
    soundEngine.playTick();
    setFoil((f) => ({
      ...f,
      preset: presetId,
      ...spec.recommended,
    }));
  };

  const handleTogglePulse = () => {
    const active = soundEngine.toggleAudioPulse();
    setAudioPulse(active);
  };

  const handleStepAsset = (delta: number) => {
    soundEngine.playTick();
    const currentIdx = LEGACY_ASSETS.findIndex((a) => a.id === selectedAsset.id);
    const nextIdx = (currentIdx + delta + LEGACY_ASSETS.length) % LEGACY_ASSETS.length;
    onSelectAsset(LEGACY_ASSETS[nextIdx]);
  };

  const handleRandomAsset = () => {
    soundEngine.playTick();
    const random = LEGACY_ASSETS[Math.floor(Math.random() * LEGACY_ASSETS.length)];
    onSelectAsset(random);
  };

  // Curated quick-jump showcase strip (2 Silver, 1 Gold, 1 Neon, 2 Members)
  const featuredIndices = [0, 12, 41, 72, 91, 99];

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14 space-y-10">
      {/* Section Header + 100-Asset Fast Stepper */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <span>WebGL Foil Studio</span>
            <span aria-hidden="true">·</span>
            <span>{selectedAsset.code}</span>
            <span aria-hidden="true">·</span>
            <span style={{ color: activeGradeMeta.accentHex }}>{activeGradeMeta.name}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {formatSerial(selectedSerial, selectedAsset.editionSize)}
            </span>
          </div>
          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-100">
            {selectedAsset.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleStepAsset(-1)}
            aria-label="Previous edition"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/12 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 text-xs font-mono tabular-nums text-zinc-400">
            {String(selectedAsset.index).padStart(3, '0')} / 100
          </span>
          <button
            type="button"
            onClick={() => handleStepAsset(1)}
            aria-label="Next edition"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/12 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRandomAsset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 bg-white/[0.03] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Random</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Visualizer Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Dominant Focal Stage */}
        <div className="lg:col-span-7 flex flex-col items-center space-y-5">
          <div className="relative w-full min-h-[560px] sm:min-h-[620px] rounded-2xl border border-white/[0.08] bg-[#090A0D] flex flex-col items-center justify-center p-6 sm:p-10 overflow-hidden">
            <canvas
              ref={auraCanvasRef}
              className="pointer-events-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-[350px] sm:max-w-[375px]">
              <FoilCard3D
                ref={cardHandleRef}
                asset={selectedAsset}
                serial={selectedSerial}
                foil={foil}
                renderMode="webgl"
                autoOrbit={autoOrbit}
                flipped={flipped}
                audioEnergy={audioEnergy}
              />
            </div>

            {/* Interactive Visualizer Controls Bar */}
            <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  setFlipped((f) => !f);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  flipped
                    ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                    : 'bg-white/[0.04] text-zinc-200 border-white/10 hover:bg-white/[0.09]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{flipped ? 'View Artwork' : 'Flip Certificate'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  setAutoOrbit((o) => !o);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  autoOrbit
                    ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                    : 'bg-white/[0.04] text-zinc-200 border-white/10 hover:bg-white/[0.09]'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>Auto-Orbit</span>
              </button>

              <button
                type="button"
                onClick={handleTogglePulse}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  audioPulse
                    ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                    : 'bg-white/[0.04] text-zinc-200 border-white/10 hover:bg-white/[0.09]'
                }`}
              >
                <AudioWaveform className="w-3.5 h-3.5" />
                <span>{audioPulse ? 'Stop Pulse' : 'Audio Pulse'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  cardHandleRef.current?.exportCardPng();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
            </div>
          </div>

          {/* Dynamic Sound Profile Selector Strip */}
          <div className="w-full rounded-2xl border border-white/[0.08] bg-[#0D0E12] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-200">Dynamic Studio Sound Profile</h3>
              <span className="text-[11px] font-mono text-zinc-500">
                {SOUND_PROFILES.find((p) => p.id === soundProfile)?.bpm} BPM · Live Web Audio FFT
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SOUND_PROFILES.map((prof) => {
                const active = soundProfile === prof.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => onChangeSoundProfile(prof.id)}
                    className={`px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                        : 'bg-white/[0.03] text-zinc-300 border-white/[0.08] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{prof.name}</p>
                    <p
                      className={`mt-0.5 text-[10px] font-mono tabular-nums ${
                        active ? 'text-zinc-700' : 'text-zinc-500'
                      }`}
                    >
                      {prof.bpm} BPM
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-zinc-400">
              {SOUND_PROFILES.find((p) => p.id === soundProfile)?.tagline}
            </p>
          </div>
        </div>

        {/* Right Calibration & Grade Inspector Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0D0E12] p-6 sm:p-7 space-y-6">
          {/* Live Foil Grade Selector */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-zinc-100">Foil Alloy Grade</h3>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  setFoil(selectedAsset.defaultFoil);
                }}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {GRADES.map((g) => {
                const meta = GRADE_META[g];
                const active = foil.grade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => applyGradeOverride(g)}
                    className={`px-3.5 py-2.5 rounded-lg text-left text-xs font-semibold transition-all cursor-pointer border ${
                      active
                        ? 'bg-white/[0.11] text-white border-white/40'
                        : 'bg-white/[0.025] text-zinc-400 border-white/[0.08] hover:border-white/20 hover:text-zinc-200'
                    }`}
                  >
                    <span style={{ color: active ? meta.accentHex : undefined }}>{meta.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optical Surface Finish Presets */}
          <div className="border-t border-white/[0.08] pt-5">
            <h3 className="text-sm font-semibold text-zinc-100 mb-3">Optical Foil Shader</h3>
            <div className="flex flex-wrap gap-1.5">
              {FOIL_PRESETS.map((preset) => {
                const active = foil.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                        : 'bg-white/[0.03] text-zinc-300 border-white/[0.08] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
              {FOIL_PRESETS.find((p) => p.id === foil.preset)?.summary}
            </p>
          </div>

          {/* Precision Shader Sliders */}
          <div className="space-y-4 border-t border-white/[0.08] pt-5">
            <h3 className="text-sm font-semibold text-zinc-100">Shader Parameters</h3>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="foil-intensity" className="text-zinc-300">
                  Specular Intensity
                </label>
                <span className="font-mono tabular-nums text-zinc-400">
                  {Math.round(foil.intensity * 100)}%
                </span>
              </div>
              <input
                id="foil-intensity"
                type="range"
                min={0.2}
                max={1.5}
                step={0.02}
                value={foil.intensity}
                onChange={(e) => setFoil((f) => ({ ...f, intensity: parseFloat(e.target.value) }))}
                className="silver-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="glimmer-density" className="text-zinc-300">
                  Micro-Flake Glimmer
                </label>
                <span className="font-mono tabular-nums text-zinc-400">
                  {Math.round(foil.glimmerDensity * 100)}%
                </span>
              </div>
              <input
                id="glimmer-density"
                type="range"
                min={0}
                max={1.5}
                step={0.02}
                value={foil.glimmerDensity}
                onChange={(e) =>
                  setFoil((f) => ({ ...f, glimmerDensity: parseFloat(e.target.value) }))
                }
                className="silver-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="brushed-grain" className="text-zinc-300">
                  Brushed Metal Grain
                </label>
                <span className="font-mono tabular-nums text-zinc-400">
                  {Math.round(foil.brushedGrain * 100)}%
                </span>
              </div>
              <input
                id="brushed-grain"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={foil.brushedGrain}
                onChange={(e) =>
                  setFoil((f) => ({ ...f, brushedGrain: parseFloat(e.target.value) }))
                }
                className="silver-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="tilt-depth" className="text-zinc-300">
                  3D Tilt Perspective
                </label>
                <span className="font-mono tabular-nums text-zinc-400">{foil.tiltDepth}°</span>
              </div>
              <input
                id="tilt-depth"
                type="range"
                min={4}
                max={24}
                step={1}
                value={foil.tiltDepth}
                onChange={(e) => setFoil((f) => ({ ...f, tiltDepth: parseInt(e.target.value, 10) }))}
                className="silver-slider"
              />
            </div>
          </div>

          {/* Asset Provenance & Utility */}
          <div className="space-y-2.5 border-t border-white/[0.08] pt-5">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="font-medium" style={{ color: GRADE_META[selectedAsset.grade].accentHex }}>
                {selectedAsset.gradeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Edition of {selectedAsset.editionSize}</span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-300">{selectedAsset.description}</p>
            <div className="pt-1">
              <p className="text-xs font-medium text-zinc-500">Creator Agency Utility</p>
              <p className="mt-0.5 text-sm text-zinc-200">{selectedAsset.agencyUtility}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Curated Showcase Strip across All 4 Grades */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-zinc-300">Featured Editions Across All 4 Grades</h3>
          <span className="text-xs font-mono text-zinc-500">100 Total Collectibles in Vault</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {featuredIndices.map((idx) => {
            const asset = LEGACY_ASSETS[idx];
            const isSelected = asset.id === selectedAsset.id;
            const gMeta = GRADE_META[asset.grade];
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  onSelectAsset(asset);
                }}
                className={`group rounded-xl border p-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-zinc-200 bg-white/[0.07]'
                    : 'border-white/[0.08] bg-[#0B0C0F] hover:border-white/25'
                }`}
              >
                <div className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-zinc-950 mb-2">
                  <img
                    src={asset.imageUrl}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    style={{
                      filter:
                        asset.grade === 'gold'
                          ? 'sepia(0.8) saturate(1.9) hue-rotate(-8deg)'
                          : asset.grade === 'neon'
                          ? 'saturate(1.5) hue-rotate(175deg) contrast(1.15)'
                          : asset.grade === 'members'
                          ? 'sepia(0.24) saturate(1.35) hue-rotate(290deg)'
                          : undefined,
                    }}
                  />
                </div>
                <p className="font-[family-name:var(--font-display)] text-base font-semibold text-zinc-100 truncate leading-tight">
                  {asset.title}
                </p>
                <p className="mt-0.5 text-[11px] font-mono truncate" style={{ color: gMeta.accentHex }}>
                  {asset.code} · {gMeta.shortName}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
