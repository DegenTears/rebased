import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  AssetGrade,
  GRADE_META,
  LEGACY_ASSETS,
  LegacyAsset,
  VaultedPull,
  formatSerial,
} from '../data/assets';
import { FoilCard3D } from './FoilCard3D';
import { soundEngine } from '../utils/soundEngine';

interface AssetVaultProps {
  vaultedPulls: VaultedPull[];
  onInspectAsset: (asset: LegacyAsset, serial: number) => void;
  onGoToPackRip: () => void;
}

type VaultFilter = 'all' | 'owned' | AssetGrade;
const PAGE_SIZE = 12;

export const AssetVault: React.FC<AssetVaultProps> = ({
  vaultedPulls,
  onInspectAsset,
  onGoToPackRip,
}) => {
  const [filter, setFilter] = useState<VaultFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const pullsByAsset = useMemo(() => {
    const map: Record<string, VaultedPull[]> = {};
    for (const p of vaultedPulls) {
      if (!map[p.assetId]) map[p.assetId] = [];
      map[p.assetId].push(p);
    }
    return map;
  }, [vaultedPulls]);

  const gradeOwnership = useMemo(() => {
    const counts: Record<AssetGrade, number> = { silver: 0, gold: 0, neon: 0, members: 0 };
    for (const asset of LEGACY_ASSETS) {
      if ((pullsByAsset[asset.id]?.length ?? 0) > 0) {
        counts[asset.grade]++;
      }
    }
    return counts;
  }, [pullsByAsset]);

  const uniqueOwnedCount = Object.keys(pullsByAsset).length;

  const filteredAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEGACY_ASSETS.filter((asset) => {
      if (filter === 'owned' && (pullsByAsset[asset.id]?.length ?? 0) === 0) return false;
      if (filter !== 'all' && filter !== 'owned' && asset.grade !== filter) return false;
      if (q) {
        const hay = `${asset.code} ${asset.title} ${asset.subtitle} ${asset.gradeLabel} ${asset.agencyUtility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, pullsByAsset, query]);

  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageAssets = filteredAssets.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filterOptions: { id: VaultFilter; label: string }[] = [
    { id: 'all', label: 'All 100' },
    { id: 'owned', label: `Unpacked (${uniqueOwnedCount})` },
    { id: 'silver', label: 'Silver (40)' },
    { id: 'gold', label: 'Gold (30)' },
    { id: 'neon', label: 'Neon (20)' },
    { id: 'members', label: 'Members (10)' },
  ];

  const handleFilterChange = (next: VaultFilter) => {
    soundEngine.playTick();
    setFilter(next);
    setPage(1);
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14 space-y-8">
      {/* Header & Mastery Progress */}
      <div className="space-y-6 border-b border-white/[0.08] pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
              <span>Legacy Limited 100-Piece Archive</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-zinc-200">{uniqueOwnedCount}/100 Collected</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{vaultedPulls.length} Total Pulls</span>
            </div>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-100">
              Series 01 Asset Vault
            </h2>
          </div>

          {/* Search box */}
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search LL-001..100 or title"
              aria-label="Search 100 digital assets"
              className="w-full rounded-lg border border-white/12 bg-white/[0.03] pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/35 transition-colors"
            />
          </div>
        </div>

        {/* Grade Breakdown Progress Strip (Clean unboxed typography) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          {(['silver', 'gold', 'neon', 'members'] as AssetGrade[]).map((g) => {
            const meta = GRADE_META[g];
            const owned = gradeOwnership[g];
            const pct = Math.round((owned / meta.count) * 100);
            return (
              <div key={g} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium" style={{ color: meta.accentHex }}>
                    {meta.name}
                  </span>
                  <span className="font-mono tabular-nums text-zinc-400">
                    {owned}/{meta.count}
                  </span>
                </div>
                <div className="h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: meta.accentHex }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Segmented Grade Filter */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/[0.08]">
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleFilterChange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === opt.id
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-mono tabular-nums text-zinc-500">
            Showing {pageAssets.length} of {filteredAssets.length} editions
          </span>
        </div>
      </div>

      {/* Vault Grid */}
      {pageAssets.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0C0F] px-8 py-16 text-center space-y-4">
          <p className="font-[family-name:var(--font-display)] text-3xl font-semibold text-zinc-100">
            {filter === 'owned'
              ? 'No unpacked editions yet'
              : 'No matching editions found'}
          </p>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {filter === 'owned'
              ? 'Tear open a Silver, Gold, Neon, or Specialised Members foil pack to begin archiving the 100-piece Series 01 collection.'
              : 'Try clearing your search query or switching to another foil grade filter.'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={filter === 'owned' ? onGoToPackRip : () => { setQuery(''); setFilter('all'); }}
              className="px-5 py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              {filter === 'owned' ? 'Rip Sealed Pack' : 'Show All 100 Editions'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {pageAssets.map((asset) => {
              const pulls = pullsByAsset[asset.id] ?? [];
              const lowestSerial =
                pulls.length > 0 ? Math.min(...pulls.map((p) => p.serial)) : asset.defaultSerial;
              const gMeta = GRADE_META[asset.grade];

              return (
                <div key={asset.id} className="flex flex-col space-y-3.5">
                  <FoilCard3D
                    asset={asset}
                    serial={lowestSerial}
                    foil={asset.defaultFoil}
                    renderMode="fast"
                    compact
                    onClick={() => {
                      soundEngine.playTick();
                      onInspectAsset(asset, lowestSerial);
                    }}
                  />

                  <div className="px-1 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span className="truncate">
                        {pulls.length > 0 ? (
                          <>
                            <span
                              className="font-medium tabular-nums"
                              style={{ color: gMeta.accentHex }}
                            >
                              Unpacked {pulls.length}×
                            </span>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatSerial(lowestSerial, asset.editionSize)}
                            </span>
                          </>
                        ) : (
                          <span>Vault Preview · {asset.code}</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTick();
                          onInspectAsset(asset, lowestSerial);
                        }}
                        className="text-zinc-200 hover:text-white underline underline-offset-4 decoration-zinc-700 hover:decoration-zinc-200 transition-colors cursor-pointer shrink-0 ml-2"
                      >
                        WebGL View
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed line-clamp-2">
                      {asset.agencyUtility}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Crisp Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/[0.08] pt-6">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  soundEngine.playTick();
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/12 bg-white/[0.03] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-mono tabular-nums text-zinc-400">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  soundEngine.playTick();
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/12 bg-white/[0.03] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
