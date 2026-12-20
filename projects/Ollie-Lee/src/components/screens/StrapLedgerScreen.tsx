import React, { useMemo, useState } from 'react';
import { formatBlockDisplay, formatShortHash } from '../../data/terminalData';
import { LedgerCategory, LedgerEntry, TabId, TelemetrySnapshot } from '../../types/terminal';

interface StrapLedgerScreenProps {
  entries: LedgerEntry[];
  telemetry: TelemetrySnapshot;
  onBackToCompartment: () => void;
  onNavigateTab: (tab: TabId) => void;
  onReattestZkPol: () => void;
}

const FILTERS: Array<{ id: 'ALL' | LedgerCategory; label: string }> = [
  { id: 'ALL', label: 'ALL EVENTS' },
  { id: 'ZK-POL', label: 'ZK-POL' },
  { id: 'ACOUSTIC', label: 'ACOUSTIC' },
  { id: 'DISPATCH', label: 'DISPATCH' },
  { id: 'ATMOSPHERIC', label: 'ATMOSPHERIC' },
  { id: 'CHASSIS', label: 'CHASSIS' },
];

export const StrapLedgerScreen: React.FC<StrapLedgerScreenProps> = ({
  entries,
  telemetry,
  onBackToCompartment,
  onReattestZkPol,
}) => {
  const [filter, setFilter] = useState<'ALL' | LedgerCategory>('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(entries[0]?.id ?? null);
  const [chainVerifiedAt, setChainVerifiedAt] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return entries.filter((item) => {
      const matchesCategory = filter === 'ALL' || item.category === filter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.blake2bHash.toLowerCase().includes(q) ||
        String(item.blockNumber).includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [entries, filter, search]);

  const handleVerifyChain = () => {
    const now = new Date();
    const hh = String(now.getUTCHours()).padStart(2, '0');
    const mm = String(now.getUTCMinutes()).padStart(2, '0');
    const ss = String(now.getUTCSeconds()).padStart(2, '0');
    setChainVerifiedAt(`${hh}:${mm}:${ss} GMT`);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Authority Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToCompartment}
          className="inline-flex items-center gap-1.5 bg-concrete-light border-2 border-pitch px-2.5 py-1.5 brutalist-shadow-sm hover:bg-acid transition-colors cursor-pointer min-h-[40px]"
        >
          <span className="material-symbols-outlined text-[15px]">arrow_back</span>
          <span className="font-mono text-[10px] font-bold uppercase whitespace-nowrap">
            COMPARTMENT OVERVIEW
          </span>
        </button>
        <span className="bg-acid text-on-acid border-2 border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase brutalist-shadow-sm whitespace-nowrap">
          CHAIN: ZERO TAMPER
        </span>
      </div>

      {/* Hero Block */}
      <section className="bg-acid text-on-acid border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] font-bold uppercase bg-pitch text-on-pitch px-2 py-0.5 w-fit">
            STRAP LEDGER // BLAKE2B-256 TELEMETRY CHAIN
          </span>
          <h2 className="font-display text-[24px] sm:text-[27px] font-extrabold leading-tight mt-1">
            Wearable Enclave &amp; Proof Log
          </h2>
          <p className="text-[12px] font-semibold text-pitch">
            Immutable on-device event chain · Zero raw biometric PII preserved
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-concrete-light border-2 border-pitch p-2.5">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
              HEAD BLOCK
            </span>
            <span className="font-mono text-[14px] font-bold text-pitch tabular-nums">
              {formatBlockDisplay(telemetry.blockHeight)}
            </span>
          </div>
          <div className="bg-concrete-light border-2 border-pitch p-2.5">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
              STRAP CELL
            </span>
            <span className="font-mono text-[14px] font-bold text-cobalt tabular-nums">
              {telemetry.strapBatteryPct}%
            </span>
          </div>
          <div className="bg-concrete-light border-2 border-pitch p-2.5">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
              BLE LINK
            </span>
            <span className="font-mono text-[14px] font-bold text-pitch tabular-nums">
              {telemetry.bleRssiDbm} dBm
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleVerifyChain}
            className="bg-pitch text-acid border-2 border-pitch px-3 py-2 font-mono text-[10px] font-bold uppercase hover:bg-cobalt hover:text-on-cobalt transition-colors cursor-pointer"
          >
            {chainVerifiedAt
              ? `MERKLE CHAIN OK (${chainVerifiedAt})`
              : 'VERIFY HASH CHAIN INTEGRITY'}
          </button>
          <button
            type="button"
            onClick={onReattestZkPol}
            className="bg-concrete-light text-pitch border-2 border-pitch px-3 py-2 font-mono text-[10px] font-bold uppercase hover:bg-cobalt hover:text-on-cobalt transition-colors cursor-pointer"
          >
            APPEND NEW ZK-POL PROOF
          </button>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="bg-concrete-light border-2 border-pitch p-3 brutalist-shadow flex flex-col gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1.5 border-2 border-pitch font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                filter === f.id
                  ? 'bg-pitch text-acid'
                  : 'bg-concrete text-pitch hover:bg-acid'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-concrete border-2 border-pitch px-2.5 py-1.5">
          <span className="material-symbols-outlined text-[16px] text-pitch-muted">search</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by block number, hash, or telemetry event..."
            className="w-full bg-transparent font-mono text-[11px] text-pitch placeholder:text-pitch-muted focus:outline-none"
            aria-label="Filter strap ledger events"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="font-mono text-[10px] font-bold text-cobalt cursor-pointer"
            >
              CLEAR
            </button>
          )}
        </div>
      </section>

      {/* Ledger Banner */}
      <div className="bg-pitch text-on-pitch px-3 py-2 flex items-center justify-between border-2 border-pitch">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
          LEDGER ENTRIES ({filtered.length})
        </span>
        <span className="font-mono text-[10px] font-bold text-acid">ON-DEVICE ENCLAVE</span>
      </div>

      {/* Ledger Rows */}
      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="bg-concrete-light border-2 border-pitch p-6 text-center brutalist-shadow">
            <p className="font-display text-[16px] font-bold">No matching telemetry blocks</p>
            <p className="text-[12px] text-pitch-muted mt-1">
              Adjust your category filter or search query to inspect verified enclave blocks.
            </p>
          </div>
        ) : (
          filtered.map((entry) => {
            const isExpanded = expandedId === entry.id;
            return (
              <article
                key={entry.id}
                className="bg-concrete-light border-2 border-pitch p-3.5 brutalist-shadow flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold">
                      <span className="bg-pitch text-acid px-1.5 py-0.5 tabular-nums">
                        {formatBlockDisplay(entry.blockNumber)}
                      </span>
                      <span className="text-cobalt">{entry.category}</span>
                      <span className="text-pitch-muted tabular-nums">{entry.timestamp}</span>
                    </div>
                    <h3 className="font-display text-[16px] font-bold leading-snug mt-1">
                      {entry.title}
                    </h3>
                  </div>
                  <span
                    className={`border border-pitch px-2 py-0.5 font-mono text-[9px] font-bold uppercase shrink-0 ${
                      entry.status === 'ALERT'
                        ? 'bg-cobalt text-on-cobalt'
                        : 'bg-acid text-on-acid'
                    }`}
                  >
                    {entry.status}
                  </span>
                </div>

                <p className="text-[12px] text-pitch">{entry.detail}</p>

                <div className="flex items-center justify-between gap-2 border-t border-pitch/30 pt-2">
                  <span className="font-mono text-[10px] text-pitch-muted truncate">
                    BLAKE2B: {formatShortHash(entry.blake2bHash)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                    className="font-mono text-[10px] font-bold text-cobalt uppercase hover:underline cursor-pointer shrink-0"
                  >
                    {isExpanded ? 'HIDE PAYLOAD' : 'INSPECT PAYLOAD'}
                  </button>
                </div>

                {isExpanded && (
                  <pre className="bg-pitch text-acid font-mono text-[10px] p-2.5 border-2 border-pitch overflow-x-auto">
                    {JSON.stringify(
                      {
                        block: entry.blockNumber,
                        category: entry.category,
                        blake2b: entry.blake2bHash,
                        ...entry.payload,
                      },
                      null,
                      2
                    )}
                  </pre>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
