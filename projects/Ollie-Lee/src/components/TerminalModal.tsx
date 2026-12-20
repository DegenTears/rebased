import React, { useState } from 'react';
import { formatBlockDisplay } from '../data/terminalData';
import { SecondaryResponder, TelemetrySnapshot } from '../types/terminal';
import { CarerPortrait } from './CarerPortrait';

export type ModalPayload =
  | { kind: 'document'; title: string; subtitle: string; content: string; filename: string; mimeType: string }
  | { kind: 'hardware' }
  | { kind: 'profile' };

interface TerminalModalProps {
  modal: ModalPayload | null;
  onClose: () => void;
  telemetry: TelemetrySnapshot;
  onToggleLive: () => void;
  responders: SecondaryResponder[];
  onNotifyResponder: (id: string) => void;
}

export const TerminalModal: React.FC<TerminalModalProps> = ({
  modal,
  onClose,
  telemetry,
  onToggleLive,
  responders,
  onNotifyResponder,
}) => {
  const [copied, setCopied] = useState(false);

  if (!modal) return null;

  const handleCopy = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-pitch/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-concrete-light border-2 border-pitch shadow-[6px_6px_0px_#09090B] max-h-[88vh] flex flex-col">
        {/* Modal Header */}
        <div className="bg-pitch text-on-pitch px-4 py-3 flex items-center justify-between border-b-2 border-pitch shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[18px] text-acid">
              {modal.kind === 'hardware'
                ? 'sensors'
                : modal.kind === 'profile'
                  ? 'badge'
                  : 'description'}
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider truncate">
              {modal.kind === 'hardware'
                ? 'BLE STRAP ENCLAVE // HARDWARE DIAGNOSTICS'
                : modal.kind === 'profile'
                  ? 'WN1 SUBJECT & KIN CARER REGISTRY'
                  : modal.title}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 bg-concrete-light text-pitch border border-pitch flex items-center justify-center hover:bg-acid transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-3">
          {modal.kind === 'document' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-concrete border-2 border-pitch p-2.5">
                <span className="font-mono text-[10px] font-bold uppercase text-pitch-muted">
                  {modal.subtitle}
                </span>
                <span className="bg-acid text-on-acid border border-pitch px-2 py-0.5 font-mono text-[10px] font-bold">
                  SIGNED ENCLAVE EXPORT
                </span>
              </div>
              <pre className="bg-pitch text-acid font-mono text-[11px] leading-relaxed p-3.5 border-2 border-pitch overflow-x-auto whitespace-pre-wrap">
                {modal.content}
              </pre>
            </>
          )}

          {modal.kind === 'hardware' && (
            <>
              <div className="bg-acid border-2 border-pitch p-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase text-pitch-muted block">
                    ACTIVE BLOCK HEIGHT
                  </span>
                  <span className="font-display text-[22px] font-extrabold text-pitch tabular-nums">
                    {formatBlockDisplay(telemetry.blockHeight)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleLive}
                  className={`px-3 py-2 border-2 border-pitch font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                    telemetry.isLive
                      ? 'bg-pitch text-acid hover:bg-cobalt hover:text-on-cobalt'
                      : 'bg-concrete-light text-pitch hover:bg-cobalt hover:text-on-cobalt'
                  }`}
                >
                  {telemetry.isLive ? 'PAUSE LIVE STREAM' : 'RESUME LIVE STREAM'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-concrete border-2 border-pitch p-3">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    BLE RSSI LINK
                  </span>
                  <span className="font-mono text-[16px] font-bold text-pitch tabular-nums">
                    {telemetry.bleRssiDbm} dBm
                  </span>
                  <span className="text-[11px] text-cobalt font-semibold block">Enclave Bonded</span>
                </div>
                <div className="bg-concrete border-2 border-pitch p-3">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    STRAP CELL CHARGE
                  </span>
                  <span className="font-mono text-[16px] font-bold text-pitch tabular-nums">
                    {telemetry.strapBatteryPct}%
                  </span>
                  <span className="text-[11px] text-pitch-muted block">~11 Days Remaining</span>
                </div>
                <div className="bg-concrete border-2 border-pitch p-3">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    ORDNANCE RTK FIX
                  </span>
                  <span className="font-mono text-[16px] font-bold text-cobalt tabular-nums">
                    ±{telemetry.rtkErrorMeters.toFixed(1)}m
                  </span>
                  <span className="font-mono text-[10px] text-pitch block">///parish.wigan.basin</span>
                </div>
                <div className="bg-concrete border-2 border-pitch p-3">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    CHASSIS INTEGRITY
                  </span>
                  <span className="font-mono text-[16px] font-bold text-pitch tabular-nums">
                    {telemetry.chassisAnomalies} ANOMALIES
                  </span>
                  <span className="text-[11px] text-cobalt font-semibold block">Hall Seal Intact</span>
                </div>
              </div>
            </>
          )}

          {modal.kind === 'profile' && (
            <>
              <div className="bg-concrete border-2 border-pitch p-3 flex flex-col gap-1">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  SAFEGUARDED RESIDENT NODE
                </span>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[17px] font-bold">
                    Elderly Resident (WN1)
                  </span>
                  <span className="bg-pitch text-acid font-mono text-[10px] font-bold px-2 py-0.5">
                    CARE ACT S.42
                  </span>
                </div>
                <span className="font-mono text-[11px] text-pitch-muted">
                  Location Lock: ///parish.wigan.basin · Zero PII Stored On-Wire
                </span>
              </div>

              <div className="bg-concrete border-2 border-pitch p-3 flex items-center gap-3">
                <CarerPortrait sizeClass="w-16 h-16" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[17px] font-bold truncate">
                      Designated Carer [KN-04]
                    </span>
                    <span className="bg-acid text-on-acid border border-pitch font-mono text-[10px] font-bold px-2 py-0.5">
                      PRIMARY KIN CARER
                    </span>
                  </div>
                  <p className="text-[12px] text-pitch-muted mt-0.5">
                    Standish (WN6) · {telemetry.carerDistanceKm.toFixed(1)} km · ~{telemetry.carerEtaMin} min motor
                  </p>
                  <p className="font-mono text-[10px] text-cobalt font-bold mt-1">
                    O2-UK {telemetry.carrierLatencyMs}ms · SMS ACK CONFIRMED
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] font-bold uppercase text-pitch-muted">
                  LOCAL MESH SECONDARY SAFEGUARD ({responders.length} RESPONDERS)
                </span>
                {responders.map((resp) => (
                  <div
                    key={resp.id}
                    className="bg-concrete border-2 border-pitch p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-[14px] font-bold truncate">{resp.name}</div>
                      <div className="font-mono text-[10px] text-pitch-muted">
                        {resp.role} · {resp.ward} · {resp.distanceKm} km (~{resp.etaMin}m)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNotifyResponder(resp.id)}
                      className={`px-2.5 py-1.5 border-2 border-pitch font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0 transition-colors ${
                        resp.status === 'STANDBY'
                          ? 'bg-concrete-light text-pitch hover:bg-acid'
                          : 'bg-cobalt text-on-cobalt'
                      }`}
                    >
                      {resp.status === 'STANDBY' ? 'PING MESH' : resp.status}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-concrete border-t-2 border-pitch flex items-center justify-end gap-2 shrink-0">
          {modal.kind === 'document' && (
            <>
              <button
                type="button"
                onClick={() => handleCopy(modal.content)}
                className="bg-concrete-light text-pitch border-2 border-pitch px-3 py-2 font-mono text-[10px] font-bold uppercase hover:bg-acid transition-colors cursor-pointer"
              >
                {copied ? 'COPIED TO CLIPBOARD' : 'COPY PAYLOAD'}
              </button>
              <button
                type="button"
                onClick={() => handleDownload(modal.filename, modal.content, modal.mimeType)}
                className="bg-cobalt text-on-cobalt border-2 border-pitch px-3 py-2 font-mono text-[10px] font-bold uppercase hover:bg-pitch transition-colors cursor-pointer"
              >
                DOWNLOAD FILE
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="bg-pitch text-on-pitch border-2 border-pitch px-4 py-2 font-mono text-[10px] font-bold uppercase hover:bg-acid hover:text-on-acid transition-colors cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
