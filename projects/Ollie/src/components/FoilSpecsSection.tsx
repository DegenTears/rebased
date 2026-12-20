import React from 'react';
import { Volume2 } from 'lucide-react';
import { AssetGrade, GRADE_META, SoundProfileId } from '../data/assets';
import { SOUND_PROFILES } from '../utils/soundEngine';

interface FoilSpecsSectionProps {
  activeSoundProfile: SoundProfileId;
  onSelectSoundProfile: (profile: SoundProfileId) => void;
  onStartRip: (grade: AssetGrade) => void;
}

const GRADES: AssetGrade[] = ['silver', 'gold', 'neon', 'members'];

export const FoilSpecsSection: React.FC<FoilSpecsSectionProps> = ({
  activeSoundProfile,
  onSelectSoundProfile,
  onStartRip,
}) => {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14 space-y-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 border-b border-white/[0.08] pb-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-mono text-zinc-400">100-Piece Edition Architecture</p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-100 [text-wrap:balance]">
            Four luxury foil grades. Zero third-party IP.
          </h2>
        </div>

        <div className="lg:col-span-7 space-y-5 text-sm sm:text-base leading-relaxed text-zinc-400">
          <p>
            Legacy Limited Series 01 spans exactly 100 numbered digital collectibles engineered
            for modern short-form creator agencies. Every crown, cinema lens, acoustic ribbon,
            obsidian slate, hourglass, and master key is an original studio sculpture free of
            platform trademarks or licensed marks.
          </p>
          <p>
            Each grade runs a dedicated physical lighting path inside our live WebGL fragment
            shader — dynamically re-grading sculptural bevel normals, brushed grain angles,
            micro-flake glimmer density, and audio-reactive harmonic reflections in real time.
          </p>
        </div>
      </div>

      {/* 01. Four Foil Grades Breakdown */}
      <div className="space-y-6">
        <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-zinc-100">
          01. Series 01 Foil Grades (100 Editions)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {GRADES.map((grade, idx) => {
            const meta = GRADE_META[grade];
            const range =
              grade === 'silver'
                ? 'LL-001 — LL-040'
                : grade === 'gold'
                ? 'LL-041 — LL-070'
                : grade === 'neon'
                ? 'LL-071 — LL-090'
                : 'LL-091 — LL-100';

            return (
              <div
                key={grade}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0B0C0F] p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                    <span>0{idx + 1}</span>
                    <span className="tabular-nums">{meta.count} Assets</span>
                  </div>
                  <h4
                    className="font-[family-name:var(--font-display)] text-2xl font-semibold"
                    style={{ color: meta.accentHex }}
                  >
                    {meta.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-400">{meta.description}</p>
                </div>

                <div className="pt-3 border-t border-white/[0.06] space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                    <span>Catalog Range</span>
                    <span className="text-zinc-300">{range}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartRip(grade)}
                    className="w-full py-2 rounded-lg border border-white/12 bg-white/[0.03] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    Rip {meta.shortName} Pack
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 02. Dynamic Studio Sound Profiles */}
      <div className="space-y-6">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-zinc-100">
            02. Dynamic Studio Sound Profiles
          </h3>
          <p className="mt-1.5 text-sm text-zinc-400">
            Select a synthesized acoustic profile to shape pack-rip foley, reveal fanfares, and
            live audio-reactive foil waves.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SOUND_PROFILES.map((profile) => {
            const active = activeSoundProfile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSelectSoundProfile(profile.id)}
                className={`rounded-xl border p-5 text-left transition-all cursor-pointer space-y-2.5 ${
                  active
                    ? 'border-zinc-200 bg-white/[0.08]'
                    : 'border-white/[0.08] bg-[#0B0C0F] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono tabular-nums text-zinc-400">
                    {profile.bpm} BPM
                  </span>
                  <Volume2
                    className={`w-4 h-4 ${active ? 'text-zinc-100' : 'text-zinc-500'}`}
                  />
                </div>
                <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-zinc-100">
                  {profile.name}
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">{profile.tagline}</p>
                <p className="pt-1 text-[11px] font-mono text-zinc-300">
                  {active ? 'Active Profile' : 'Click to Audition'}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
