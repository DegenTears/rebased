import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { AssetGrade, FoilParams, GRADE_META, LegacyAsset, formatSerial } from '../data/assets';
import { SilverFoilCanvas, SilverFoilCanvasHandle } from './SilverFoilCanvas';
import { LegacyMonogram } from './LegacyMonogram';

export interface FoilCard3DHandle {
  exportCardPng: () => void;
}

interface FoilCard3DProps {
  asset: LegacyAsset;
  serial?: number;
  foil: FoilParams;
  renderMode?: 'webgl' | 'fast';
  autoOrbit?: boolean;
  flipped?: boolean;
  audioEnergy?: number;
  revealFlash?: number;
  interactive?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}

function getFastGradeFilter(grade: AssetGrade): string {
  switch (grade) {
    case 'gold':
      return 'sepia(0.82) saturate(2.05) hue-rotate(-8deg) brightness(1.04) contrast(1.06)';
    case 'neon':
      return 'contrast(1.16) saturate(1.55) hue-rotate(175deg) brightness(0.98)';
    case 'members':
      return 'sepia(0.24) saturate(1.38) hue-rotate(290deg) brightness(1.06) contrast(1.08)';
    default:
      return 'contrast(1.04) brightness(1.02)';
  }
}

export const FoilCard3D = forwardRef<FoilCard3DHandle, FoilCard3DProps>(
  (
    {
      asset,
      serial,
      foil,
      renderMode = 'webgl',
      autoOrbit = false,
      flipped = false,
      audioEnergy = 0,
      revealFlash = 0,
      interactive = true,
      compact = false,
      onClick,
      className = '',
    },
    ref
  ) => {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const shaderRef = useRef<SilverFoilCanvasHandle | null>(null);

    const [pointer, setPointer] = useState({ x: 0, y: 0 });
    const [hovering, setHovering] = useState(false);

    useEffect(() => {
      if (!autoOrbit || hovering) return;
      let rafId = 0;
      const start = performance.now();
      const tick = (now: number) => {
        const t = (now - start) * 0.0011;
        setPointer({
          x: Math.sin(t) * 0.72,
          y: Math.sin(t * 1.45) * 0.42,
        });
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [autoOrbit, hovering]);

    const displaySerial = formatSerial(serial ?? asset.defaultSerial, asset.editionSize);
    const gradeMeta = GRADE_META[foil.grade];

    useImperativeHandle(ref, () => ({
      exportCardPng: () => {
        const shaderDataUrl = shaderRef.current?.captureCanvasDataUrl();
        if (!shaderDataUrl) return;

        const out = document.createElement('canvas');
        const W = 900;
        const H = 1260;
        out.width = W;
        out.height = H;
        const ctx = out.getContext('2d');
        if (!ctx) return;

        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#14161b');
        bgGrad.addColorStop(0.5, '#090a0d');
        bgGrad.addColorStop(1, '#12141a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        const borderGrad = ctx.createLinearGradient(0, 0, W, H);
        borderGrad.addColorStop(0, gradeMeta.accentHex);
        borderGrad.addColorStop(0.5, gradeMeta.secondaryHex);
        borderGrad.addColorStop(1, gradeMeta.accentHex);
        ctx.strokeStyle = borderGrad;
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, W - 36, H - 36);

        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 42, 42, W - 84, 960);

          ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(42, 42, W - 84, 960);

          ctx.fillStyle = gradeMeta.accentHex;
          ctx.font = '500 20px "JetBrains Mono", monospace';
          ctx.fillText(`LEGACY LIMITED · ${gradeMeta.name.toUpperCase()} · ${asset.code}`, 46, 1060);

          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 48px "Cormorant Garamond", Georgia, serif';
          ctx.fillText(asset.title, 44, 1124);

          ctx.fillStyle = '#b4bccb';
          ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(`${gradeMeta.name} · ${asset.finishLabel}`, 46, 1168);

          ctx.textAlign = 'right';
          ctx.fillStyle = gradeMeta.accentHex;
          ctx.font = '500 26px "JetBrains Mono", monospace';
          ctx.fillText(displaySerial, W - 46, 1124);

          ctx.fillStyle = '#7e8696';
          ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('Original IP-Free Agency Asset', W - 46, 1168);

          const link = document.createElement('a');
          link.download = `legacy-limited-${asset.code.toLowerCase()}-${foil.grade}.png`;
          link.href = out.toDataURL('image/png');
          link.click();
        };
        img.src = shaderDataUrl;
      },
    }));

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      setHovering(true);
      setPointer({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      });
    };

    const handlePointerLeave = () => {
      setHovering(false);
      if (!autoOrbit) {
        setPointer({ x: 0, y: 0 });
      }
    };

    const tiltX = -pointer.y * foil.tiltDepth;
    const tiltY = pointer.x * foil.tiltDepth + (flipped ? 180 : 0);

    const sheenX = 50 + pointer.x * 38;
    const sheenY = 50 + pointer.y * 38;

    return (
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={onClick}
        className={`perspective-stage select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
      >
        <div
          className="relative w-full aspect-[5/7] preserve-3d transition-transform duration-200 ease-out will-change-transform"
          style={{
            transform: `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`,
          }}
        >
          {/* FRONT FACE */}
          <div
            className="absolute inset-0 backface-hidden rounded-2xl p-[1.5px] shadow-[0_28px_70px_-18px_rgba(0,0,0,0.88)]"
            style={{
              background: gradeMeta.borderGradient,
              boxShadow: hovering
                ? `0 28px 70px -16px rgba(0,0,0,0.9), 0 0 38px -8px ${gradeMeta.glowRgba}`
                : '0 28px 70px -18px rgba(0,0,0,0.88)',
            }}
          >
            <div className="relative flex flex-col w-full h-full rounded-[15px] bg-[#0B0C0F] overflow-hidden">
              {/* Top precision serial & grade header */}
              <div
                className={`flex items-center justify-between border-b border-white/[0.08] bg-gradient-to-r from-[#111318] via-[#171a21] to-[#101216] ${
                  compact ? 'px-3 py-2' : 'px-4 py-2.5'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <LegacyMonogram className={compact ? 'w-4 h-4 shrink-0' : 'w-5 h-5 shrink-0'} />
                  <span
                    className={`font-mono tracking-[0.14em] truncate ${
                      compact ? 'text-[10px]' : 'text-[11px]'
                    }`}
                    style={{ color: gradeMeta.accentHex }}
                  >
                    {foil.grade === 'members' ? 'LEGACY MEMBERS' : 'LEGACY LIMITED'}
                  </span>
                </div>
                <span
                  className={`font-mono tabular-nums text-zinc-400 shrink-0 ${
                    compact ? 'text-[10px]' : 'text-[11px]'
                  }`}
                >
                  {displaySerial}
                </span>
              </div>

              {/* Core Artwork Viewport */}
              <div className="relative flex-1 overflow-hidden bg-[#090a0d]">
                {renderMode === 'webgl' ? (
                  <SilverFoilCanvas
                    ref={shaderRef}
                    imageUrl={asset.imageUrl}
                    alt={`${asset.title} — ${gradeMeta.name} digital asset`}
                    pointerX={pointer.x}
                    pointerY={pointer.y}
                    foil={foil}
                    audioEnergy={audioEnergy}
                    revealFlash={revealFlash}
                  />
                ) : (
                  /* High-FPS CSS Foil Mode for the 100-Asset Vault Grid */
                  <div className="relative w-full h-full overflow-hidden">
                    <img
                      src={asset.imageUrl}
                      alt={`${asset.title} — ${gradeMeta.name} digital asset`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300"
                      style={{
                        filter: getFastGradeFilter(foil.grade),
                        transform: hovering ? 'scale(1.03)' : 'scale(1)',
                      }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-200"
                      style={{
                        opacity: hovering ? 0.65 : 0.28,
                        background: `radial-gradient(circle at ${sheenX}% ${sheenY}%, ${gradeMeta.accentHex} 0%, ${gradeMeta.glowRgba} 34%, transparent 70%)`,
                      }}
                    />
                    <div
                      className="pointer-events-none absolute -inset-6 foil-sheen-sweep mix-blend-overlay transition-transform duration-200"
                      style={{
                        opacity: hovering ? 0.85 : 0.35,
                        transform: `translateX(${(pointer.x * 34).toFixed(1)}%)`,
                      }}
                    />
                    {foil.grade === 'members' && (
                      <div className="pointer-events-none absolute inset-2 rounded-lg border border-pink-100/25" />
                    )}
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B0C0F] via-[#0B0C0F]/45 to-transparent" />
              </div>

              {/* Clean Unboxed Editorial Plaque Footer */}
              <div
                className={`relative z-10 border-t border-white/[0.09] bg-gradient-to-b from-[#111318] to-[#0A0B0E] ${
                  compact ? 'px-3 py-2.5' : 'px-4 py-3.5'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3
                    className={`font-[family-name:var(--font-display)] font-semibold tracking-tight text-zinc-100 truncate ${
                      compact ? 'text-lg leading-tight' : 'text-2xl leading-tight'
                    }`}
                  >
                    {asset.title}
                  </h3>
                  <span
                    className={`font-mono text-zinc-400 shrink-0 ${
                      compact ? 'text-[10px]' : 'text-[11px]'
                    }`}
                  >
                    {asset.code}
                  </span>
                </div>
                <div
                  className={`mt-1 flex items-center gap-1.5 text-zinc-400 truncate ${
                    compact ? 'text-[11px]' : 'text-xs'
                  }`}
                >
                  <span className="font-medium shrink-0" style={{ color: gradeMeta.accentHex }}>
                    {gradeMeta.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{asset.archetype}</span>
                </div>
              </div>
            </div>
          </div>

          {/* BACK FACE — Engraved Certificate of Authenticity */}
          <div
            className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl p-[1.5px] shadow-[0_28px_70px_-18px_rgba(0,0,0,0.88)]"
            style={{ background: gradeMeta.borderGradient }}
          >
            <div className="relative flex flex-col justify-between w-full h-full rounded-[15px] bg-[#0B0C0F] p-6 overflow-hidden">
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  background: `radial-gradient(circle at ${50 - pointer.x * 30}% ${
                    50 + pointer.y * 30
                  }%, ${gradeMeta.accentHex} 0%, transparent 62%)`,
                }}
              />

              <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <LegacyMonogram className="w-7 h-7" />
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-zinc-100 leading-none">
                      Legacy Limited
                    </p>
                    <p className="mt-1 text-[11px] font-mono" style={{ color: gradeMeta.accentHex }}>
                      {gradeMeta.name.toUpperCase()}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-zinc-300">{displaySerial}</span>
              </div>

              <div className="relative z-10 space-y-4 my-auto py-4">
                <div>
                  <p className="text-[11px] font-mono text-zinc-500">Asset Designation</p>
                  <p className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-semibold text-zinc-100">
                    {asset.title}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {asset.code} · {asset.subtitle}
                  </p>
                </div>

                <div className="border-t border-white/[0.08] pt-3">
                  <p className="text-[11px] font-mono text-zinc-500">Creator Agency Utility</p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-200">{asset.agencyUtility}</p>
                </div>

                <div className="border-t border-white/[0.08] pt-3">
                  <p className="text-[11px] font-mono text-zinc-500">Origin & Rights</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {asset.provenanceNote}
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] font-mono text-zinc-500">
                <span>GRADE: {foil.grade.toUpperCase()}</span>
                <span>EDITION {asset.index} OF 100</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

FoilCard3D.displayName = 'FoilCard3D';
