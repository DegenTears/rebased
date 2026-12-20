/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  AssetGrade,
  LEGACY_ASSETS,
  LegacyAsset,
  SoundProfileId,
  VaultedPull,
} from './data/assets';
import { PackRipStage } from './components/PackRipStage';
import { VisualizerStudio } from './components/VisualizerStudio';
import { AssetVault } from './components/AssetVault';
import { FoilSpecsSection } from './components/FoilSpecsSection';
import { SOUND_PROFILES, soundEngine } from './utils/soundEngine';

type ActiveView = 'pack-rip' | 'visualizer' | 'vault' | 'specs';

const VAULT_STORAGE_KEY = 'legacy_limited_vault_pulls_v2';
const PACK_COUNT_STORAGE_KEY = 'legacy_limited_pack_count_v2';

const GRADE_TO_DEFAULT_SOUND: Record<AssetGrade, SoundProfileId> = {
  silver: 'sterling-cinema',
  gold: 'bullion-vault',
  neon: 'neon-kinetic',
  members: 'members-private',
};

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('pack-rip');
  const [packResetKey, setPackResetKey] = useState(0);
  const [selectedPackGrade, setSelectedPackGrade] = useState<AssetGrade>('silver');
  const [selectedAsset, setSelectedAsset] = useState<LegacyAsset>(LEGACY_ASSETS[0]);
  const [selectedSerial, setSelectedSerial] = useState<number>(LEGACY_ASSETS[0].defaultSerial);
  const [soundProfile, setSoundProfile] = useState<SoundProfileId>('sterling-cinema');
  const [muted, setMuted] = useState(false);

  const [vaultedPulls, setVaultedPulls] = useState<VaultedPull[]>(() => {
    try {
      const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [packCount, setPackCount] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(PACK_COUNT_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vaultedPulls));
    } catch {
      // Ignore quota errors
    }
  }, [vaultedPulls]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PACK_COUNT_STORAGE_KEY, String(packCount));
    } catch {
      // Ignore quota errors
    }
  }, [packCount]);

  const collectedCount = useMemo(() => {
    const unique = new Set(vaultedPulls.map((p) => p.assetId));
    return unique.size;
  }, [vaultedPulls]);

  const handleSelectPackGrade = (grade: AssetGrade) => {
    setSelectedPackGrade(grade);
    const matchedSound = GRADE_TO_DEFAULT_SOUND[grade];
    setSoundProfile(matchedSound);
    soundEngine.setProfile(matchedSound);
  };

  const handleChangeSoundProfile = (profile: SoundProfileId) => {
    setSoundProfile(profile);
    soundEngine.setProfile(profile);
  };

  const handlePackUnpacked = (pulls: VaultedPull[]) => {
    setPackCount((c) => c + 1);
    setVaultedPulls((prev) => [...pulls, ...prev]);
  };

  const handleInspectAsset = (asset: LegacyAsset, serial?: number) => {
    setSelectedAsset(asset);
    setSelectedSerial(serial ?? asset.defaultSerial);
    setActiveView('visualizer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToFreshPack = (grade?: AssetGrade) => {
    soundEngine.playTick();
    if (grade) {
      handleSelectPackGrade(grade);
    }
    setActiveView('pack-rip');
    setPackResetKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavChange = (view: ActiveView) => {
    soundEngine.playTick();
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'pack-rip', label: 'Pack Rip' },
    { id: 'visualizer', label: 'Foil Visualizer' },
    { id: 'vault', label: 'Asset Vault' },
    { id: 'specs', label: 'Grades & Audio' },
  ];

  const activeProfileName =
    SOUND_PROFILES.find((p) => p.id === soundProfile)?.name ?? 'Sterling Cinema';

  return (
    <div className="min-h-screen flex flex-col bg-[#060608] text-[#F2F3F5]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060608]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavChange('pack-rip')}
            className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer hover:text-white transition-colors"
          >
            Legacy Limited
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavChange(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-zinc-100 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-zinc-200'
                      : 'hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleGoToFreshPack()}
              className="px-4 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rip Foil Pack
            </button>
          </div>
        </div>

        {/* Compact mobile navigation */}
        <nav
          aria-label="Mobile navigation"
          className="flex md:hidden items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-2 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavChange(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-white/10 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1">
        {activeView === 'pack-rip' && (
          <PackRipStage
            key={packResetKey}
            packCount={packCount}
            collectedCount={collectedCount}
            selectedPackGrade={selectedPackGrade}
            onSelectPackGrade={handleSelectPackGrade}
            onPackUnpacked={handlePackUnpacked}
            onInspectPull={(asset, serial) => handleInspectAsset(asset, serial)}
            onOpenVault={() => handleNavChange('vault')}
          />
        )}

        {activeView === 'visualizer' && (
          <VisualizerStudio
            selectedAsset={selectedAsset}
            selectedSerial={selectedSerial}
            soundProfile={soundProfile}
            onChangeSoundProfile={handleChangeSoundProfile}
            onSelectAsset={(asset, serial) => {
              setSelectedAsset(asset);
              setSelectedSerial(serial ?? asset.defaultSerial);
            }}
          />
        )}

        {activeView === 'vault' && (
          <AssetVault
            vaultedPulls={vaultedPulls}
            onInspectAsset={(asset, serial) => handleInspectAsset(asset, serial)}
            onGoToPackRip={() => handleGoToFreshPack()}
          />
        )}

        {activeView === 'specs' && (
          <FoilSpecsSection
            activeSoundProfile={soundProfile}
            onSelectSoundProfile={handleChangeSoundProfile}
            onStartRip={(grade) => handleGoToFreshPack(grade)}
          />
        )}
      </main>

      {/* Quiet Editorial Footer with Sound Profile & Mute Control */}
      <footer className="border-t border-white/[0.08] mt-auto">
        <div className="mx-auto flex flex-col sm:flex-row w-full max-w-6xl items-center justify-between gap-4 px-6 py-6 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-zinc-300 font-medium">Legacy Limited</span>
            <span aria-hidden="true">·</span>
            <span>Series 01 · 100 Editions</span>
            <span aria-hidden="true">·</span>
            <span>IP-Free Agency Assets</span>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavChange('specs')}
              className="text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Sound: {activeProfileName}
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
              aria-label={muted ? 'Unmute audio effects' : 'Mute audio effects'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{muted ? 'Audio Muted' : 'Audio On'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
