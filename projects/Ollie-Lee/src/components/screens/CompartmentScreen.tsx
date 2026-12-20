import React, { useState } from 'react';
import { formatBlockDisplay, formatShortHash } from '../../data/terminalData';
import {
  SafeguardingThresholds,
  SecondaryResponder,
  TabId,
  TelemetrySnapshot,
} from '../../types/terminal';
import { CarerPortrait } from '../CarerPortrait';

interface CompartmentScreenProps {
  telemetry: TelemetrySnapshot;
  thresholds: SafeguardingThresholds;
  resiliencePct: number;
  responders: SecondaryResponder[];
  toastMessage: string | null;
  onDismissToast: () => void;
  onToggleLive: () => void;
  onOpenProfileModal: () => void;
  onNavigateTab: (tab: TabId) => void;
  onRunPulseTest: () => void;
  onReattestZkPol: () => void;
  onTransmitToCarer: () => Promise<void>;
  onOpenDossierPdf: () => void;
  onOpenAuditJson: () => void;
}

export const CompartmentScreen: React.FC<CompartmentScreenProps> = ({
  telemetry,
  thresholds,
  resiliencePct,
  responders,
  toastMessage,
  onDismissToast,
  onToggleLive,
  onOpenProfileModal,
  onNavigateTab,
  onRunPulseTest,
  onReattestZkPol,
  onTransmitToCarer,
  onOpenDossierPdf,
  onOpenAuditJson,
}) => {
  const [dispatchPhase, setDispatchPhase] = useState<'idle' | 'sending' | 'acknowledged'>('idle');

  const atmosphericPass = telemetry.pm25 <= thresholds.maxPm25;
  const dispatchPass = telemetry.carerEtaMin <= thresholds.maxTransitMinutes;
  const acousticPass = telemetry.rtkErrorMeters <= 5;
  const zkPass = telemetry.chassisAnomalies === 0;
  const passCount = [atmosphericPass, acousticPass, dispatchPass, zkPass].filter(Boolean).length;

  const statusLabel =
    resiliencePct >= 90
      ? 'STATUS: LOW / NOMINAL'
      : resiliencePct >= 70
        ? 'STATUS: GUARDED / ADVISORY'
        : 'STATUS: ELEVATED / INTERDICT';

  const handleTransmit = async () => {
    if (dispatchPhase === 'sending') return;
    setDispatchPhase('sending');
    await onTransmitToCarer();
    setDispatchPhase('acknowledged');
    setTimeout(() => {
      setDispatchPhase('idle');
    }, 3800);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Authority Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenProfileModal}
          className="inline-flex items-center gap-1.5 bg-concrete-light border-2 border-pitch px-2.5 py-1.5 brutalist-shadow-sm hover:bg-acid transition-colors cursor-pointer min-h-[40px]"
        >
          <span className="material-symbols-outlined text-[15px]">arrow_back</span>
          <span className="font-mono text-[10px] font-bold uppercase whitespace-nowrap">
            CIVIC SAFEGUARD CONSOLE
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleLive}
          className={`border-2 border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase brutalist-shadow-sm cursor-pointer transition-colors min-h-[40px] whitespace-nowrap ${
            telemetry.isLive
              ? 'bg-acid text-on-acid hover:bg-pitch hover:text-acid'
              : 'bg-concrete-light text-pitch hover:bg-acid'
          }`}
          title="Toggle continuous telemetry sweep"
        >
          {telemetry.isLive ? 'SYS.LIVE' : 'SYS.HOLD'}
        </button>
      </div>

      {/* Acid-Lime Brutalist Hero Block */}
      <section className="bg-acid text-on-acid border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold uppercase bg-pitch text-on-pitch px-2 py-0.5 w-fit">
              DIRECTIVE 24-C // STATUTORY SAFEGUARDING AUDIT
            </span>
            <h2 className="font-display text-[25px] sm:text-[28px] font-extrabold leading-tight mt-1 text-balance">
              Multi-Vector Risk Assessment
            </h2>
            <p className="text-[12px] font-semibold text-pitch">
              Subject: Elderly Resident (WN1) · Primary Carer: Standish (WN6)
            </p>
          </div>
        </div>

        <div className="bg-concrete-light border-2 border-pitch p-3 flex items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase text-pitch-muted block">
              RESILIENCE
            </span>
            <span className="font-display text-[36px] font-extrabold leading-none text-pitch tabular-nums">
              {resiliencePct.toFixed(1)}%
            </span>
          </div>
          <div className="text-right flex flex-col items-end gap-1">
            <span className="bg-pitch text-acid font-mono text-[10px] font-bold px-2 py-0.5 whitespace-nowrap">
              {statusLabel}
            </span>
            <span className="font-mono text-[10px] text-pitch-muted tabular-nums">
              {telemetry.gmtTime} · {telemetry.isLive ? 'CONTINUOUS' : 'PAUSED'}
            </span>
          </div>
        </div>

        <div
          className="w-full h-3 bg-concrete-light border-2 border-pitch"
          role="progressbar"
          aria-valuenow={Math.round(resiliencePct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Enclave Resilience Score"
        >
          <div
            className="h-full bg-cobalt transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, resiliencePct))}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold">
          <span>ORDNANCE LOCK: WN1 BASIN</span>
          <span className="bg-cobalt text-on-cobalt px-2 py-0.5">
            {telemetry.escalationLevel === 1
              ? 'ENCLAVE SECURE'
              : `ESCALATION LVL ${telemetry.escalationLevel}`}
          </span>
        </div>
      </section>

      {/* Vector Matrix Banner */}
      <div className="bg-pitch text-on-pitch px-3 py-2 flex items-center justify-between border-2 border-pitch">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
          ACTIVE TELEMETRY VECTORS ({passCount}/4 PASS)
        </span>
        <span className="font-mono text-[10px] font-bold text-acid tabular-nums">
          {formatBlockDisplay(telemetry.blockHeight)}
        </span>
      </div>

      {/* 4 Telemetry Vector Cards (1 col mobile, 2 cols desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Vector 01 */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-pitch pb-2.5 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-cobalt shrink-0">air</span>
                <div className="min-w-0">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    VECTOR 01 // ATMOSPHERIC
                  </span>
                  <h3 className="font-display text-[17px] font-bold leading-tight truncate">
                    Environmental &amp; Respiratory
                  </h3>
                </div>
              </div>
              <span
                className={`border border-pitch px-2 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0 ${
                  atmosphericPass ? 'bg-acid text-on-acid' : 'bg-cobalt text-on-cobalt'
                }`}
              >
                {atmosphericPass ? 'TOLERABLE' : 'ELEVATED'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  INDOOR PARTICULATE
                </span>
                <span className="font-mono text-[14px] font-bold text-pitch tabular-nums">
                  {telemetry.pm25.toFixed(1)} µg/m³ <span className="text-cobalt text-[10px]">PM2.5</span>
                </span>
                <span className="text-[11px] font-semibold text-pitch mt-0.5">
                  {telemetry.filtrationActive ? 'Filtration Active' : 'Filtration Standby'}
                </span>
              </div>
              <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  CORRIDOR INDEX
                </span>
                <span className="font-mono text-[14px] font-bold text-pitch tabular-nums">
                  DAQI {telemetry.enclaveDaqi}{' '}
                  <span className="text-pitch-muted text-[10px]">/ ENCLAVE</span>
                </span>
                <span className="text-[11px] text-pitch-muted mt-0.5 tabular-nums">
                  Transit DAQI {telemetry.transitDaqi}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('transit')}
            className="bg-cobalt text-on-cobalt p-2.5 border-2 border-pitch flex items-start gap-2 text-left hover:bg-pitch transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] mt-0.5 shrink-0">alt_route</span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold uppercase block">
                  TRANSIT ADVISORY ACTIVE
                </span>
                <span className="font-mono text-[9px] underline">OPEN ROUTE MAP</span>
              </div>
              <p className="text-[12px] leading-snug mt-0.5">
                Recommend B5249 clean-air bypass for routine transport to minimize pulmonary load.
              </p>
            </div>
          </button>
        </section>

        {/* Vector 02 */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-pitch pb-2.5 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-pitch shrink-0">
                  emergency
                </span>
                <div className="min-w-0">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    VECTOR 02 // ACOUSTIC &amp; LOCATION
                  </span>
                  <h3 className="font-display text-[17px] font-bold leading-tight truncate">
                    Audible Dispatch &amp; RTK Fix
                  </h3>
                </div>
              </div>
              <span className="bg-pitch text-acid px-2 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0">
                {thresholds.acousticSirenArmed ? 'ARMED & HOT' : 'TEST MODE'}
              </span>
            </div>

            <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  TRANSDUCER CALIBRATION
                </span>
                <button
                  type="button"
                  onClick={onRunPulseTest}
                  className="font-mono text-[10px] font-bold text-cobalt hover:bg-acid hover:text-pitch px-1.5 py-0.5 border border-pitch bg-concrete-light transition-colors cursor-pointer"
                >
                  {telemetry.pulseDb} dB PULSE TEST OK · RE-TEST
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium">High-Decibel Emergency Threshold:</span>
                <span className="font-mono text-[13px] font-bold text-pitch tabular-nums">
                  115 dB {thresholds.acousticSirenArmed ? 'Ready' : 'Safe'}
                </span>
              </div>
            </div>

            <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px] text-cobalt">pin_drop</span>
                  ORDNANCE RTK ACCURACY
                </span>
                <span className="font-mono text-[10px] font-bold text-cobalt tabular-nums">
                  ±{telemetry.rtkErrorMeters.toFixed(1)}m CERTAIN
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-pitch">///parish.wigan.basin</span>
                <span className="font-mono text-[10px] font-bold text-pitch">
                  999 CAD ESCALATION: {telemetry.escalationLevel === 3 ? 'ACTIVE' : 'IDLE'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t-2 border-pitch pt-2">
            <span className="font-mono text-[10px] font-bold uppercase text-pitch-muted">
              LAST PULSE: {telemetry.lastPulseTime}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('interdict')}
              className="font-mono text-[10px] font-bold text-cobalt uppercase hover:underline cursor-pointer"
            >
              INTERDICT CONTROLS →
            </button>
          </div>
        </section>

        {/* Vector 03: Field ID Card */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-pitch pb-2.5 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-cobalt shrink-0">
                  quick_reference
                </span>
                <div className="min-w-0">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    VECTOR 03 // DISPATCH WINDOW
                  </span>
                  <h3 className="font-display text-[17px] font-bold leading-tight truncate">
                    Carer Proximity Corridor
                  </h3>
                </div>
              </div>
              <span
                className={`border border-pitch px-2 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0 ${
                  dispatchPass ? 'bg-acid text-on-acid' : 'bg-cobalt text-on-cobalt'
                }`}
              >
                {dispatchPass ? 'OPTIMAL' : 'DELAYED'}
              </span>
            </div>

            <div className="flex items-center gap-3 bg-concrete border-2 border-pitch p-2.5">
              <CarerPortrait name="Designated Carer [KN-04]" sizeClass="w-14 h-14" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[17px] font-bold truncate">
                    Designated Carer [KN-04]
                  </span>
                  <span className="font-mono text-[11px] font-bold bg-pitch text-acid px-1.5 py-0.5 tabular-nums shrink-0">
                    {telemetry.carerDistanceKm.toFixed(1)} km
                  </span>
                </div>
                <span className="text-[12px] text-pitch-muted block truncate">
                  Designated Kin Carer · Standish WN6
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  TRANSIT ESTIMATE
                </span>
                <span className="font-mono text-[14px] font-bold text-cobalt tabular-nums">
                  ~{telemetry.carerEtaMin} MIN MOTOR
                </span>
                <span className="text-[11px] text-pitch-muted tabular-nums">
                  Threshold: &lt;{thresholds.maxTransitMinutes} min
                </span>
              </div>
              <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  CARRIER ENCLAVE
                </span>
                <span className="font-mono text-[14px] font-bold text-pitch tabular-nums">
                  O2-UK {telemetry.carrierLatencyMs}ms
                </span>
                <span className="text-[11px] font-semibold text-cobalt">SMS Ack Confirmed</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t-2 border-pitch pt-2 gap-2">
            <span className="text-[12px] font-medium">Local Mesh Secondary Safeguard:</span>
            <button
              type="button"
              onClick={onOpenProfileModal}
              className="font-mono text-[10px] font-bold text-cobalt uppercase hover:underline cursor-pointer whitespace-nowrap"
            >
              STANDBY ({responders.length} Responders)
            </button>
          </div>
        </section>

        {/* Vector 04 */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b-2 border-pitch pb-2.5 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-pitch shrink-0">
                  verified_user
                </span>
                <div className="min-w-0">
                  <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                    VECTOR 04 // CRYPTOGRAPHIC SEAL
                  </span>
                  <h3 className="font-display text-[17px] font-bold leading-tight truncate">
                    Wellbeing &amp; zk-PoL Proof
                  </h3>
                </div>
              </div>
              <span className="bg-acid text-on-acid border border-pitch px-2 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0">
                ASSURED
              </span>
            </div>

            <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
                  ZK-PROOF OF LIFE (ON-DEVICE)
                </span>
                <span className="font-mono text-[10px] font-bold text-cobalt tabular-nums">
                  VALIDATED {telemetry.zkValidatedAt}
                </span>
              </div>
              <p className="font-mono text-[11px] text-pitch truncate">
                BLAKE2B: {formatShortHash(telemetry.zkHash)} (ZERO TAMPER)
              </p>
            </div>

            <div className="flex items-center justify-between bg-concrete border-2 border-pitch p-2.5">
              <span className="font-mono text-[10px] font-bold uppercase text-pitch-muted">
                CHASSIS CIRCUIT SENSORS
              </span>
              <span className="font-mono text-[10px] font-bold text-cobalt tabular-nums">
                {telemetry.chassisAnomalies} ANOMALIES
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t-2 border-pitch pt-2 gap-2">
            <button
              type="button"
              onClick={onReattestZkPol}
              className="font-mono text-[10px] font-bold uppercase bg-concrete border border-pitch px-2.5 py-1 hover:bg-acid transition-colors cursor-pointer"
            >
              RE-ATTEST ZK-POL
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('ledger')}
              className="font-mono text-[10px] font-bold text-cobalt uppercase hover:underline cursor-pointer"
            >
              OPEN STRAP LEDGER →
            </button>
          </div>
        </section>
      </div>

      {/* Brutalist Action Buttons */}
      <section className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handleTransmit}
          disabled={dispatchPhase === 'sending'}
          className="w-full bg-cobalt text-on-cobalt border-2 border-pitch brutalist-shadow font-display text-[15px] font-bold h-12 px-4 flex items-center justify-center gap-2 hover:bg-pitch transition-colors cursor-pointer disabled:opacity-85"
        >
          <span
            className={`material-symbols-outlined text-[19px] ${
              dispatchPhase === 'sending' ? 'animate-spin' : ''
            }`}
          >
            {dispatchPhase === 'sending'
              ? 'sync'
              : dispatchPhase === 'acknowledged'
                ? 'mark_email_read'
                : 'send'}
          </span>
          <span>
            {dispatchPhase === 'sending'
              ? 'DISPATCHING TO CARER ENCLAVE...'
              : dispatchPhase === 'acknowledged'
                ? 'ENCLAVE ACKNOWLEDGED (WN6)'
                : 'TRANSMIT REPORT TO CARER'}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenDossierPdf}
            className="bg-concrete-light text-pitch border-2 border-pitch brutalist-shadow-md h-11 px-3 flex items-center justify-center gap-1.5 hover:bg-acid transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-cobalt">
              picture_as_pdf
            </span>
            <span className="font-mono text-[10px] font-bold whitespace-nowrap">
              DOSSIER (.PDF)
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAuditJson}
            className="bg-concrete-light text-pitch border-2 border-pitch brutalist-shadow-md h-11 px-3 flex items-center justify-center gap-1.5 hover:bg-acid transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-pitch">data_object</span>
            <span className="font-mono text-[10px] font-bold whitespace-nowrap">
              AUDIT LOG (.JSON)
            </span>
          </button>
        </div>

        {toastMessage && (
          <div className="w-full bg-pitch text-acid border-2 border-pitch p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[18px] shrink-0">check_circle</span>
              <span className="font-mono text-[11px]">{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={onDismissToast}
              className="text-on-pitch hover:text-acid cursor-pointer shrink-0 p-1"
              aria-label="Dismiss notification"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}
      </section>

      {/* Statutory Footer */}
      <footer className="bg-pitch text-on-pitch border-2 border-pitch p-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-acid">
            <span className="material-symbols-outlined text-[14px]">gavel</span>
            <span className="font-mono text-[9px] font-bold tracking-widest uppercase">
              OFFICIAL-SENSITIVE // CROWN CIVIC SAFEGUARD
            </span>
          </div>
          <span className="font-mono text-[10px] text-concrete">ISO 27001</span>
        </div>
        <p className="font-mono text-[10px] text-concrete leading-relaxed">
          EQUALITY ACT 2010 · CARE ACT 2014 S.42 STATUTORY SAFEGUARDING ENCLAVE · ZERO PII
          TELEMETRY PRESERVED · AUTOMATED CIVIC CORRIDOR DISPATCH LEVEL {telemetry.escalationLevel}.
        </p>
      </footer>
    </div>
  );
};
