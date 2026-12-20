import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, Layers, RotateCcw, Sparkles } from 'lucide-react';
import {
  AssetGrade,
  GRADE_META,
  LEGACY_ASSETS,
  LegacyAsset,
  VaultedPull,
  formatSerial,
  rollPackAssets,
} from '../data/assets';
import { FoilCard3D } from './FoilCard3D';
import { LegacyMonogram } from './LegacyMonogram';
import { soundEngine } from '../utils/soundEngine';

interface PackRipStageProps {
  packCount: number;
  collectedCount: number;
  selectedPackGrade: AssetGrade;
  onSelectPackGrade: (grade: AssetGrade) => void;
  onPackUnpacked: (pulls: VaultedPull[]) => void;
  onInspectPull: (asset: LegacyAsset, serial: number) => void;
  onOpenVault: () => void;
}

type PackPhase = 'sealed' | 'ripping' | 'bursting' | 'revealed';

interface FoilParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  alpha: number;
  color: string;
  aspect: number;
}

const PACK_GRADES: AssetGrade[] = ['silver', 'gold', 'neon', 'members'];

const TEXT_CLASS_BY_GRADE: Record<AssetGrade, string> = {
  silver: 'silver-text',
  gold: 'gold-text',
  neon: 'neon-text',
  members: 'members-text',
};

const PACK_SURFACE_BY_GRADE: Record<AssetGrade, string> = {
  silver: 'foil-pack-silver',
  gold: 'foil-pack-gold',
  neon: 'foil-pack-neon',
  members: 'foil-pack-members',
};

export const PackRipStage: React.FC<PackRipStageProps> = ({
  packCount,
  collectedCount,
  selectedPackGrade,
  onSelectPackGrade,
  onPackUnpacked,
  onInspectPull,
  onOpenVault,
}) => {
  const [phase, setPhase] = useState<PackPhase>('sealed');
  const [tearProgress, setTearProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [packTilt, setPackTilt] = useState({ x: 0, y: 0 });
  const [currentPulls, setCurrentPulls] = useState<VaultedPull[]>([]);
  const [flippedSlots, setFlippedSlots] = useState<Record<number, boolean>>({});
  const [flashSlots, setFlashSlots] = useState<Record<number, number>>({});

  const packBoxRef = useRef<HTMLDivElement | null>(null);
  const tearStripRef = useRef<HTMLDivElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<FoilParticle[]>([]);
  const lastCrinkleProgressRef = useRef(0);

  const activeMeta = GRADE_META[selectedPackGrade];

  const spawnFoilParticles = useCallback(
    (originX: number, originY: number, count: number, grade: AssetGrade, burst = false) => {
      const palette = GRADE_META[grade].particleColors;
      const list = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const spread = burst ? Math.PI * 2 : Math.PI * 0.9;
        const baseAngle = burst
          ? Math.random() * spread
          : -Math.PI * 0.75 + (Math.random() - 0.5) * spread;
        const speed = burst ? 2.6 + Math.random() * 9.0 : 1.1 + Math.random() * 3.4;
        list.push({
          x: originX + (Math.random() - 0.5) * (burst ? 190 : 18),
          y: originY + (Math.random() - 0.5) * (burst ? 26 : 12),
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed - (burst ? 3.1 : 1.1),
          size: burst ? 3 + Math.random() * 6.5 : 2 + Math.random() * 3.5,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 0.26,
          alpha: 0.98,
          color: palette[Math.floor(Math.random() * palette.length)],
          aspect: 0.38 + Math.random() * 0.62,
        });
      }
    },
    []
  );

  // Continuous metallic shard & dust particle canvas
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.vx *= 0.985;
        p.angle += p.vAngle;
        p.alpha -= 0.0135;

        if (p.alpha <= 0) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * p.aspect * 0.5, p.size, p.size * p.aspect);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const finalizeRip = useCallback(() => {
    if (phase === 'bursting' || phase === 'revealed') return;
    setPhase('bursting');
    setTearProgress(1);
    setDragging(false);

    soundEngine.playPackRip(selectedPackGrade);

    const canvas = particleCanvasRef.current;
    if (canvas) {
      spawnFoilParticles(
        canvas.clientWidth * 0.5,
        canvas.clientHeight * 0.36,
        selectedPackGrade === 'members' ? 130 : 104,
        selectedPackGrade,
        true
      );
    }

    const pulls = rollPackAssets(packCount + 1, selectedPackGrade);
    setCurrentPulls(pulls);
    setFlippedSlots({});
    setFlashSlots({});
    onPackUnpacked(pulls);

    window.setTimeout(() => {
      setPhase('revealed');
    }, 820);
  }, [onPackUnpacked, packCount, phase, selectedPackGrade, spawnFoilParticles]);

  const triggerAutoRip = useCallback(() => {
    if (phase !== 'sealed') return;
    setPhase('ripping');
    const start = performance.now();
    const duration = 680;
    lastCrinkleProgressRef.current = 0;

    const animateRip = (now: number) => {
      const raw = Math.min(1, (now - start) / duration);
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      setTearProgress(eased);

      if (eased - lastCrinkleProgressRef.current > 0.13) {
        lastCrinkleProgressRef.current = eased;
        soundEngine.playFoilCrinkle(eased, selectedPackGrade);
        const canvas = particleCanvasRef.current;
        if (canvas) {
          const sx = canvas.clientWidth * (0.36 + eased * 0.28);
          const sy = canvas.clientHeight * 0.34;
          spawnFoilParticles(sx, sy, 9, selectedPackGrade, false);
        }
      }

      if (raw < 1) {
        requestAnimationFrame(animateRip);
      } else {
        finalizeRip();
      }
    };

    requestAnimationFrame(animateRip);
  }, [finalizeRip, phase, selectedPackGrade, spawnFoilParticles]);

  const handleTearPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'sealed') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateTearFromClientX(e.clientX);
  };

  const updateTearFromClientX = (clientX: number) => {
    if (!tearStripRef.current) return;
    const rect = tearStripRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setTearProgress(ratio);

    if (Math.abs(ratio - lastCrinkleProgressRef.current) > 0.08) {
      lastCrinkleProgressRef.current = ratio;
      soundEngine.playFoilCrinkle(ratio, selectedPackGrade);

      const canvas = particleCanvasRef.current;
      if (canvas) {
        const cRect = canvas.getBoundingClientRect();
        spawnFoilParticles(
          clientX - cRect.left,
          rect.top + rect.height * 0.5 - cRect.top,
          7,
          selectedPackGrade,
          false
        );
      }
    }

    if (ratio >= 0.86) {
      finalizeRip();
    }
  };

  const handleTearPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || phase !== 'sealed') return;
    updateTearFromClientX(e.clientX);
  };

  const handleTearPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (tearProgress < 0.86 && phase === 'sealed') {
      if (tearProgress > 0.62) {
        finalizeRip();
      } else {
        setTearProgress(0);
        lastCrinkleProgressRef.current = 0;
      }
    }
  };

  const revealSlot = useCallback(
    (idx: number, asset: LegacyAsset) => {
      if (flippedSlots[idx]) return;
      setFlippedSlots((prev) => ({ ...prev, [idx]: true }));
      soundEngine.playGradeReveal(asset.grade);

      // Extra celebration sparks for Gold, Neon, or Specialised Members reveals
      if (asset.grade !== 'silver' && particleCanvasRef.current) {
        const w = particleCanvasRef.current.clientWidth;
        const h = particleCanvasRef.current.clientHeight;
        const slotX = w * (0.2 + idx * 0.3);
        spawnFoilParticles(
          slotX,
          h * 0.45,
          asset.grade === 'members' ? 68 : 36,
          asset.grade,
          true
        );
      }

      const start = performance.now();
      const duration = 760;
      const animateFlash = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setFlashSlots((prev) => ({ ...prev, [idx]: 1 - t }));
        if (t < 1) {
          requestAnimationFrame(animateFlash);
        }
      };
      requestAnimationFrame(animateFlash);
    },
    [flippedSlots, spawnFoilParticles]
  );

  const revealAllSlots = () => {
    currentPulls.forEach((pull, idx) => {
      const asset = LEGACY_ASSETS.find((a) => a.id === pull.assetId);
      if (asset && !flippedSlots[idx]) {
        window.setTimeout(() => revealSlot(idx, asset), idx * 210);
      }
    });
  };

  const resetForNextPack = () => {
    soundEngine.playTick();
    setPhase('sealed');
    setTearProgress(0);
    setCurrentPulls([]);
    setFlippedSlots({});
    setFlashSlots({});
    lastCrinkleProgressRef.current = 0;
  };

  const handlePackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!packBoxRef.current) return;
    const rect = packBoxRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPackTilt({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  const allRevealed = currentPulls.length > 0 && currentPulls.every((_, idx) => flippedSlots[idx]);

  return (
    <section className="relative w-full min-h-[calc(100vh-80px)] flex flex-col justify-center overflow-hidden">
      {/* Subtle Dynamic Grade Atmosphere Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 72% 45%, ${activeMeta.glowRgba} 0%, transparent 52%)`,
          opacity: 0.45,
        }}
        aria-hidden="true"
      />

      {/* Full-bleed metallic foil shard particle burst canvas */}
      <canvas
        ref={particleCanvasRef}
        className="pointer-events-none absolute inset-0 z-30 w-full h-full"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-10 lg:py-14">
        {phase !== 'revealed' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Editorial Narrative & Pack Grade Switcher */}
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-2 text-xs font-mono tracking-wider text-zinc-400">
                <span>Legacy Limited</span>
                <span aria-hidden="true">·</span>
                <span>100 Editions</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: activeMeta.accentHex }}>{activeMeta.name}</span>
              </div>

              <h1 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl lg:text-[4.2rem] font-semibold tracking-tight leading-[1.02] text-zinc-100 [text-wrap:balance]">
                Unpack the foil. Command your{' '}
                <span className={`${TEXT_CLASS_BY_GRADE[selectedPackGrade]} italic font-medium`}>
                  creator legacy.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-zinc-400">
                100 original IP-free collectibles across Sterling Silver, 24K Bullion Gold,
                Kinetic Neon, and Specialised Members grades. Choose your pack tier, shear the
                sealed foil strip, and inspect every pull in real-time WebGL optics.
              </p>

              {/* Pack Tier Selector (Functional Segmented Buttons) */}
              <div className="space-y-2.5 pt-1">
                <p className="text-xs font-mono text-zinc-500">Select Sealed Pack Tier</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-xl">
                  {PACK_GRADES.map((grade) => {
                    const meta = GRADE_META[grade];
                    const active = selectedPackGrade === grade;
                    return (
                      <button
                        key={grade}
                        type="button"
                        disabled={phase !== 'sealed'}
                        onClick={() => {
                          soundEngine.playTick();
                          onSelectPackGrade(grade);
                        }}
                        className={`px-3 py-2.5 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-50 ${
                          active
                            ? 'bg-white/[0.09] border-white/40 text-zinc-100'
                            : 'bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="text-xs font-semibold whitespace-nowrap"
                            style={{ color: active ? meta.accentHex : undefined }}
                          >
                            {meta.shortName}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                            {meta.count}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-zinc-500 truncate">
                          {grade === 'members' ? 'VIP Reserve' : grade === 'neon' ? 'Electric Foil' : grade === 'gold' ? '24K Bullion' : 'Sterling'}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-zinc-400">{activeMeta.packTagline}</p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={triggerAutoRip}
                  disabled={phase !== 'sealed'}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-zinc-100 text-zinc-950 text-sm font-semibold hover:bg-white active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Rip {activeMeta.shortName} Pack</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTick();
                    onOpenVault();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/12 bg-white/[0.03] text-zinc-200 text-sm font-medium hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Layers className="w-4 h-4" />
                  <span>Browse 100 Vault</span>
                </button>
              </div>

              {/* Unboxed Collection Progress Metrics */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/[0.08] max-w-lg">
                <div>
                  <p className="font-mono text-xl font-medium tabular-nums text-zinc-100">
                    {collectedCount}/100
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">Vault discovered</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium tabular-nums text-zinc-100">4 Grades</p>
                  <p className="mt-1 text-xs text-zinc-500">Silver · Gold · Neon · VIP</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium tabular-nums text-zinc-100">
                    {String(packCount).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">Packs unpacked</p>
                </div>
              </div>
            </div>

            {/* Right Dominant Focal Anchor: Dynamic Grade-Matched Sealed Foil Pack */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center">
              <div
                ref={packBoxRef}
                onPointerMove={handlePackPointerMove}
                onPointerLeave={() => setPackTilt({ x: 0, y: 0 })}
                className="relative perspective-stage w-[310px] sm:w-[346px] select-none"
              >
                {/* Ambient grade-reactive spotlight halo */}
                <div
                  className="pointer-events-none absolute -inset-12 rounded-full blur-3xl transition-all duration-500"
                  style={{
                    opacity: phase === 'bursting' ? 0.98 : 0.34 + tearProgress * 0.45,
                    background: `radial-gradient(circle, ${activeMeta.glowRgba} 0%, transparent 70%)`,
                  }}
                />

                <div
                  className="relative w-full aspect-[5/7.4] transition-transform duration-200 ease-out will-change-transform"
                  style={{
                    transform:
                      phase === 'bursting'
                        ? 'scale(1.04) translateY(14px)'
                        : `rotateX(${(-packTilt.y * 10).toFixed(2)}deg) rotateY(${(
                            packTilt.x * 12
                          ).toFixed(2)}deg)`,
                  }}
                >
                  {/* Internal Radiant Light Seam Revealed During Tear */}
                  <div
                    className="pointer-events-none absolute left-3 right-3 top-[58px] h-6 rounded-full blur-md transition-opacity duration-150 z-10"
                    style={{
                      opacity: Math.min(1, tearProgress * 1.45),
                      background: `linear-gradient(90deg, #ffffff 0%, ${activeMeta.accentHex} 50%, #ffffff 100%)`,
                    }}
                  />

                  {/* TOP SHEARABLE FOIL CAP */}
                  <div
                    className="relative z-20 w-full h-[68px] overflow-hidden rounded-t-md shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all duration-500 ease-out will-change-transform"
                    style={{
                      transform:
                        phase === 'bursting'
                          ? 'translateY(-112px) translateX(50px) rotate(-14deg)'
                          : `translateY(${-tearProgress * 14}px) rotate(${-tearProgress * 5.5}deg)`,
                      opacity: phase === 'bursting' ? 0 : 1,
                      transformOrigin: 'left bottom',
                    }}
                  >
                    <div
                      className={`h-[22px] w-full ${PACK_SURFACE_BY_GRADE[selectedPackGrade]} foil-crimp-top border-b border-white/30`}
                    />

                    <div
                      className={`relative h-[46px] w-full ${PACK_SURFACE_BY_GRADE[selectedPackGrade]} flex items-center justify-between px-4 border-b border-dashed border-zinc-950/60`}
                    >
                      <span className="font-mono text-[10px] tracking-[0.22em] text-zinc-950/85 font-semibold">
                        TEAR SEAL
                      </span>
                      <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-950/80 font-medium">
                        {activeMeta.shortName.toUpperCase()} EDITION
                      </span>
                      <div
                        className="pointer-events-none absolute inset-0 foil-sheen-sweep mix-blend-overlay"
                        style={{
                          transform: `translateX(${(packTilt.x * 38).toFixed(1)}%)`,
                        }}
                      />
                    </div>
                  </div>

                  {/* INTERACTIVE PERFORATED TEAR STRIP */}
                  <div
                    ref={tearStripRef}
                    onPointerDown={handleTearPointerDown}
                    onPointerMove={handleTearPointerMove}
                    onPointerUp={handleTearPointerUp}
                    onPointerCancel={handleTearPointerUp}
                    role="slider"
                    aria-label={`Drag across ${activeMeta.name} foil tear strip to open pack`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(tearProgress * 100)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        triggerAutoRip();
                      }
                    }}
                    className={`relative z-30 -my-3 h-7 w-full flex items-center cursor-ew-resize touch-none transition-opacity duration-300 ${
                      phase === 'bursting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
                    }`}
                  >
                    <div className="w-full h-[3px] bg-zinc-950/90 relative overflow-hidden">
                      <div
                        className="h-full shadow-[0_0_12px_#ffffff]"
                        style={{
                          width: `${tearProgress * 100}%`,
                          background: `linear-gradient(90deg, #ffffff 0%, ${activeMeta.accentHex} 100%)`,
                        }}
                      />
                    </div>

                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center w-9 h-9 rounded-full text-zinc-950 shadow-[0_4px_18px_rgba(255,255,255,0.45)] border border-white transition-transform duration-100"
                      style={{
                        left: `${Math.max(4, Math.min(96, tearProgress * 100))}%`,
                        background: `linear-gradient(135deg, #ffffff 0%, ${activeMeta.accentHex} 100%)`,
                        transform: `translate(-50%, -50%) scale(${dragging ? 1.14 : 1})`,
                      }}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>

                  {/* MAIN SEALED FOIL PACK BODY */}
                  <div
                    className={`relative z-10 w-full h-[calc(100%-68px)] rounded-b-md overflow-hidden ${PACK_SURFACE_BY_GRADE[selectedPackGrade]} shadow-[0_32px_70px_-14px_rgba(0,0,0,0.92)] border-x border-white/25 transition-all duration-500`}
                    style={{
                      opacity: phase === 'bursting' ? 0.12 : 1,
                      transform: phase === 'bursting' ? 'translateY(34px) scale(0.96)' : 'none',
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -inset-8 foil-sheen-sweep mix-blend-screen opacity-75 transition-transform duration-150 ease-out"
                      style={{
                        transform: `translateX(${(packTilt.x * 46).toFixed(1)}%) translateY(${(
                          packTilt.y * 14
                        ).toFixed(1)}%)`,
                      }}
                    />

                    <div
                      className="pointer-events-none absolute inset-0 opacity-35"
                      style={{
                        background:
                          'linear-gradient(155deg, transparent 22%, rgba(255,255,255,0.22) 23%, transparent 25%, transparent 66%, rgba(0,0,0,0.35) 68%, transparent 72%)',
                      }}
                    />

                    <div className="relative z-10 flex flex-col justify-between h-[calc(100%-24px)] p-6">
                      <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.2em] text-zinc-950/85 font-semibold">
                        <span>SERIES 01 · 100 SET</span>
                        <span>{activeMeta.shortName.toUpperCase()} FOIL</span>
                      </div>

                      {/* Embossed Obsidian Center Medallion */}
                      <div className="mx-auto w-full rounded-xl bg-[#090A0D]/92 border border-white/20 p-6 text-center shadow-[0_18px_40px_rgba(0,0,0,0.68)] backdrop-blur-sm">
                        <div
                          className="mx-auto mb-4 flex items-center justify-center w-14 h-14 rounded-full border bg-gradient-to-b from-zinc-800/80 to-zinc-950"
                          style={{ borderColor: `${activeMeta.accentHex}66` }}
                        >
                          <LegacyMonogram className="w-8 h-8" />
                        </div>
                        <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-100 leading-none">
                          Legacy Limited
                        </p>
                        <p
                          className="mt-2 text-[11px] font-mono tracking-[0.18em]"
                          style={{ color: activeMeta.accentHex }}
                        >
                          {activeMeta.name.toUpperCase()}
                        </p>
                        <div className="my-4 h-px w-full bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          3 Numbered Collectibles
                          <br />
                          {selectedPackGrade === 'members'
                            ? 'High-Priority Founders Vault Slot'
                            : 'Guaranteed Elevated Grade Hit Slot'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.16em] text-zinc-950/85 font-semibold">
                        <span>PACK #{String(packCount + 1).padStart(3, '0')}</span>
                        <span>IP-FREE ORIGINAL</span>
                      </div>
                    </div>

                    <div
                      className={`h-[24px] w-full ${PACK_SURFACE_BY_GRADE[selectedPackGrade]} foil-crimp-bottom border-t border-white/25`}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-6 text-xs font-mono text-zinc-500 tracking-wide">
                {phase === 'sealed'
                  ? `Drag the ${activeMeta.shortName.toLowerCase()} foil pull-tab right to shear open`
                  : phase === 'ripping'
                  ? `Shearing ${activeMeta.name.toLowerCase()} foil seal...`
                  : 'Unpacking numbered Series 01 assets...'}
              </p>
            </div>
          </div>
        ) : (
          /* REVEALED 3-CARD UNPACK STAGE */
          <div className="space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/[0.08] pb-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                  <span>Pack #{String(packCount).padStart(3, '0')} Unpacked</span>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: activeMeta.accentHex }}>{activeMeta.packTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{collectedCount}/100 Collected</span>
                </div>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-100">
                  Tap each card to reveal its foil grade
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {!allRevealed && (
                  <button
                    type="button"
                    onClick={revealAllSlots}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Reveal All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetForNextPack}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 bg-white/[0.03] text-zinc-200 text-xs font-medium hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rip Another Pack</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
              {currentPulls.map((pull, idx) => {
                const asset = LEGACY_ASSETS.find((a) => a.id === pull.assetId);
                if (!asset) return null;
                const isRevealed = Boolean(flippedSlots[idx]);
                const assetGradeMeta = GRADE_META[asset.grade];

                return (
                  <div key={pull.pullId} className="flex flex-col items-center space-y-4">
                    <div className="w-full max-w-[335px]">
                      {!isRevealed ? (
                        <button
                          type="button"
                          onClick={() => revealSlot(idx, asset)}
                          className="group relative w-full aspect-[5/7] rounded-2xl p-[1.5px] text-left transition-transform duration-200 hover:-translate-y-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-200"
                          style={{ background: assetGradeMeta.borderGradient }}
                        >
                          <div className="relative flex flex-col justify-between w-full h-full rounded-[15px] bg-[#0B0C0F] p-6 overflow-hidden">
                            <div
                              className="pointer-events-none absolute inset-0 opacity-20 group-hover:opacity-45 transition-opacity duration-300"
                              style={{
                                background: `radial-gradient(circle at 50% 45%, ${assetGradeMeta.glowRgba} 0%, transparent 70%)`,
                              }}
                            />

                            <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                              <span>SLOT 0{idx + 1}</span>
                              <span style={{ color: assetGradeMeta.accentHex }}>
                                {idx === 2 ? 'FEATURED HIT' : 'EDITION PULL'}
                              </span>
                            </div>

                            <div className="relative z-10 my-auto text-center space-y-4">
                              <div
                                className="mx-auto flex items-center justify-center w-16 h-16 rounded-full border bg-zinc-900/80 transition-colors"
                                style={{ borderColor: `${assetGradeMeta.accentHex}55` }}
                              >
                                <LegacyMonogram className="w-9 h-9" />
                              </div>
                              <div>
                                <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-zinc-100">
                                  Legacy Limited
                                </p>
                                <p className="mt-1 text-xs text-zinc-400">
                                  Click to reveal foil finish
                                </p>
                              </div>
                            </div>

                            <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-500 border-t border-white/[0.08] pt-3">
                              <span>SERIES 01</span>
                              <span>TAP TO FLIP</span>
                            </div>
                          </div>
                        </button>
                      ) : (
                        <div className="space-y-4">
                          <FoilCard3D
                            asset={asset}
                            serial={pull.serial}
                            foil={asset.defaultFoil}
                            renderMode="webgl"
                            revealFlash={flashSlots[idx] ?? 0}
                            autoOrbit={false}
                            onClick={() => onInspectPull(asset, pull.serial)}
                          />

                          <div className="flex items-center justify-between px-1">
                            <div className="text-xs text-zinc-400 truncate">
                              <span className="font-mono tabular-nums text-zinc-200">
                                {formatSerial(pull.serial, asset.editionSize)}
                              </span>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span style={{ color: assetGradeMeta.accentHex }}>
                                {assetGradeMeta.shortName}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onInspectPull(asset, pull.serial)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-100 hover:text-white underline underline-offset-4 decoration-zinc-600 hover:decoration-white transition-colors cursor-pointer shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
