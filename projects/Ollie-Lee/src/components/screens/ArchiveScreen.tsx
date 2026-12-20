import React, { useMemo, useState } from 'react';
import { ArchiveRecord } from '../../types/terminal';

interface ArchiveScreenProps {
  records: ArchiveRecord[];
  onBackToCompartment: () => void;
  onInspectRecord: (record: ArchiveRecord) => void;
  onGenerateNewDossier: () => void;
  onExportJsonSnapshot: () => void;
  onDeleteRecord: (id: string) => void;
}

const ARCHIVE_FILTERS: Array<{ id: 'ALL' | ArchiveRecord['type']; label: string }> = [
  { id: 'ALL', label: 'ALL RECORDS' },
  { id: 'DOSSIER_PDF', label: 'DOSSIERS' },
  { id: 'AUDIT_JSON', label: 'JSON LOGS' },
  { id: 'CARER_DISPATCH', label: 'DISPATCHES' },
  { id: 'INTERDICT_LOG', label: 'INTERDICTS' },
];

export const ArchiveScreen: React.FC<ArchiveScreenProps> = ({
  records,
  onBackToCompartment,
  onInspectRecord,
  onGenerateNewDossier,
  onExportJsonSnapshot,
  onDeleteRecord,
}) => {
  const [filter, setFilter] = useState<'ALL' | ArchiveRecord['type']>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesType = filter === 'ALL' || rec.type === filter;
      const matchesQuery =
        !q ||
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.blockRef.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [records, filter, search]);

  const handleDownloadRecord = (rec: ArchiveRecord) => {
    const isJson = rec.type === 'AUDIT_JSON';
    const ext = isJson ? 'json' : 'txt';
    const mime = isJson ? 'application/json' : 'text/plain';
    const blob = new Blob([rec.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.id}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
        <span className="bg-pitch text-acid border-2 border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase brutalist-shadow-sm whitespace-nowrap">
          ISO 27001 VAULT
        </span>
      </div>

      {/* Hero Summary */}
      <section className="bg-acid text-on-acid border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] font-bold uppercase bg-pitch text-on-pitch px-2 py-0.5 w-fit">
            STATUTORY ARCHIVE // SIGNED ENCLAVE BUNDLES
          </span>
          <h2 className="font-display text-[24px] sm:text-[27px] font-extrabold leading-tight mt-1">
            Risk Dossiers &amp; Audit Vault
          </h2>
          <p className="text-[12px] font-semibold text-pitch">
            Persistent Care Act s.42 evidentiary snapshots · Stored locally in browser enclave
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onGenerateNewDossier}
            className="bg-cobalt text-on-cobalt border-2 border-pitch brutalist-shadow-sm h-11 px-3 font-mono text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 hover:bg-pitch transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
            <span>GENERATE S.42 DOSSIER SNAPSHOT</span>
          </button>

          <button
            type="button"
            onClick={onExportJsonSnapshot}
            className="bg-concrete-light text-pitch border-2 border-pitch brutalist-shadow-sm h-11 px-3 font-mono text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 hover:bg-pitch hover:text-acid transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">data_object</span>
            <span>CREATE JSON AUDIT SNAPSHOT</span>
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-concrete-light border-2 border-pitch p-3 brutalist-shadow flex flex-col gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {ARCHIVE_FILTERS.map((f) => (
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
            placeholder="Search dossiers, dispatch receipts, or block refs..."
            className="w-full bg-transparent font-mono text-[11px] text-pitch placeholder:text-pitch-muted focus:outline-none"
            aria-label="Search statutory archive"
          />
        </div>
      </section>

      {/* Records List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {filtered.length === 0 ? (
          <div className="lg:col-span-2 bg-concrete-light border-2 border-pitch p-6 text-center brutalist-shadow">
            <p className="font-display text-[16px] font-bold">No archive records match filter</p>
            <p className="text-[12px] text-pitch-muted mt-1">
              Generate a new S.42 Dossier or clear the filter to view stored evidence.
            </p>
          </div>
        ) : (
          filtered.map((rec) => (
            <article
              key={rec.id}
              className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col justify-between gap-3"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-pitch text-acid font-mono text-[9px] font-bold px-2 py-0.5 uppercase">
                    {rec.type.replace('_', ' ')}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-cobalt tabular-nums">
                    {rec.blockRef}
                  </span>
                </div>
                <h3 className="font-display text-[16px] font-bold leading-snug">{rec.title}</h3>
                <p className="text-[12px] text-pitch-muted leading-snug">{rec.summary}</p>
                <div className="font-mono text-[10px] text-pitch">
                  {rec.createdAt} · HASH: {rec.hash}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t-2 border-pitch pt-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectRecord(rec)}
                    className="bg-acid text-on-acid border border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase hover:bg-cobalt hover:text-on-cobalt transition-colors cursor-pointer"
                  >
                    INSPECT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadRecord(rec)}
                    className="bg-concrete text-pitch border border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase hover:bg-acid transition-colors cursor-pointer"
                  >
                    DOWNLOAD
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteRecord(rec.id)}
                  className="text-pitch-muted hover:text-pitch font-mono text-[10px] font-bold uppercase cursor-pointer px-2 py-1"
                  aria-label={`Delete ${rec.title}`}
                >
                  PURGE
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
