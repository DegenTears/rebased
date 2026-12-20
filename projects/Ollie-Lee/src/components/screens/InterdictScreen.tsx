import React, { useState } from 'react';
import { SafeguardingThresholds, TelemetrySnapshot } from '../../types/terminal';

interface InterdictScreenProps {
  telemetry: TelemetrySnapshot;
  thresholds: SafeguardingThresholds;
  onBackToCompartment: () => void;
  onSetEscalationLevel: (level: 1 | 2 | 3) => void;
  onUpdateThresholds: (next: Partial<SafeguardingThresholds>) => void;
  onRunPulseTest: () => void;
  onTriggerInterdictBurst: () => void;
  onSimulatePm25Spike: () => void;
}

const LEVELS: Array<{
  level: 1 | 2 | 3;
  code: string;
  title: string;
  description: string;
}> = [
  {
    level: 1,
    code: 'LEVEL 1 // KIN DIGEST',
    title: 'Standard Statutory Observation',
    description:
      'Continuous zk-PoL + O2-UK heartbeat to Primary Carer (KN-04, Standish WN6). 999 CAD idle.',
  },
  {
    level: 2,
    code: 'LEVEL 2 // MESH STANDBY',
    title: 'Local Mesh Responder Pre-Alert',
    description:
      'Notifies 2 local WN1 Civic Mesh responders via LoRa and opens B5249 corridor priority.',
  },
  {
    level: 3,
    code: 'LEVEL 3 // 999 CAD INTERDICT',
    title: 'Care Act 2014 S.42 Emergency Escalation',
    description:
      'Arms 115 dB acoustic beacon, dispatches RTK coordinates (///parish.wigan.basin) to 999 CAD & Kin Carer.',
  },
];

export const InterdictScreen: React.FC<InterdictScreenProps> = ({
  telemetry,
  thresholds,
  onBackToCompartment,
  onSetEscalationLevel,
  onUpdateThresholds,
  onRunPulseTest,
  onTriggerInterdictBurst,
  onSimulatePm25Spike,
}) => {
  const [confirmCad, setConfirmCad] = useState(false);

  const handleLevelClick = (lvl: 1 | 2 | 3) => {
    if (lvl === 3 && telemetry.escalationLevel !== 3) {
      setConfirmCad(true);
      return;
    }
    setConfirmCad(false);
    onSetEscalationLevel(lvl);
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
        <span
          className={`border-2 border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase brutalist-shadow-sm whitespace-nowrap ${
            telemetry.escalationLevel === 3
              ? 'bg-cobalt text-on-cobalt'
              : 'bg-acid text-on-acid'
          }`}
        >
          DISPATCH LEVEL {telemetry.escalationLevel}
        </span>
      </div>

      {/* Hero Block */}
      <section
        className={`border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3 ${
          telemetry.escalationLevel === 3
            ? 'bg-cobalt text-on-cobalt'
            : 'bg-acid text-on-acid'
        }`}
      >
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] font-bold uppercase bg-pitch text-acid px-2 py-0.5 w-fit">
            CARE ACT 2014 S.42 // STATUTORY INTERDICT CONSOLE
          </span>
          <h2 className="font-display text-[24px] sm:text-[27px] font-extrabold leading-tight mt-1">
            Escalation &amp; Acoustic Interlock
          </h2>
          <p className="text-[12px] font-semibold">
            Location Fix: ///parish.wigan.basin (±{telemetry.rtkErrorMeters.toFixed(1)}m RTK) · 999
            CAD: {telemetry.escalationLevel === 3 ? 'ARMED / ACTIVE' : 'IDLE'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {LEVELS.map((item) => {
            const isSelected = telemetry.escalationLevel === item.level;
            return (
              <button
                key={item.level}
                type="button"
                onClick={() => handleLevelClick(item.level)}
                className={`text-left border-2 border-pitch p-3 transition-colors cursor-pointer flex flex-col gap-1 ${
                  isSelected
                    ? 'bg-pitch text-acid'
                    : 'bg-concrete-light text-pitch hover:bg-concrete'
                }`}
              >
                <span className="font-mono text-[9px] font-bold uppercase">{item.code}</span>
                <span className="font-display text-[15px] font-bold leading-snug">
                  {item.title}
                </span>
                <span
                  className={`text-[11px] leading-snug mt-0.5 ${
                    isSelected ? 'text-concrete' : 'text-pitch-muted'
                  }`}
                >
                  {item.description}
                </span>
              </button>
            );
          })}
        </div>

        {confirmCad && (
          <div className="bg-pitch text-on-pitch border-2 border-pitch p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] font-bold text-acid uppercase block">
                CONFIRM STATUTORY LEVEL 3 ESCALATION
              </span>
              <p className="text-[12px] text-concrete">
                This logs a Care Act s.42 Level 3 event in the Strap Ledger and Archive.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmCad(false)}
                className="bg-concrete-light text-pitch border border-pitch px-3 py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmCad(false);
                  onSetEscalationLevel(3);
                }}
                className="bg-acid text-on-acid border border-pitch px-3 py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer"
              >
                CONFIRM LEVEL 3
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Hardware Controls & Threshold Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Acoustic Beacon Controls */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
          <div className="flex items-center justify-between border-b-2 border-pitch pb-2">
            <div>
              <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                TRANSDUCER &amp; SIREN STAGE
              </span>
              <h3 className="font-display text-[17px] font-bold">Acoustic Dispatch Controls</h3>
            </div>
            <span className="bg-pitch text-acid font-mono text-[10px] font-bold px-2 py-0.5">
              {thresholds.acousticSirenArmed ? '115 dB ARMED' : 'DISARMED'}
            </span>
          </div>

          <div className="bg-concrete border-2 border-pitch p-3 flex items-center justify-between gap-3">
            <div>
              <div className="font-display text-[14px] font-bold">115 dB Siren Safety Interlock</div>
              <div className="text-[11px] text-pitch-muted">
                Allow automated acoustic beacon during Level 3 Interdict
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateThresholds({ acousticSirenArmed: !thresholds.acousticSirenArmed })
              }
              className={`px-3 py-2 border-2 border-pitch font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
                thresholds.acousticSirenArmed
                  ? 'bg-acid text-on-acid'
                  : 'bg-concrete-light text-pitch'
              }`}
            >
              {thresholds.acousticSirenArmed ? 'ARMED' : 'SAFE'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRunPulseTest}
              className="bg-concrete text-pitch border-2 border-pitch p-3 font-mono text-[10px] font-bold uppercase hover:bg-acid transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px] text-cobalt">graphic_eq</span>
              <span>45 dB PULSE TEST</span>
            </button>

            <button
              type="button"
              onClick={onTriggerInterdictBurst}
              className="bg-pitch text-acid border-2 border-pitch p-3 font-mono text-[10px] font-bold uppercase hover:bg-cobalt hover:text-on-cobalt transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">campaign</span>
              <span>TEST ALERT BURST</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onSimulatePm25Spike}
            className="w-full bg-concrete-light text-pitch border-2 border-pitch p-2.5 font-mono text-[10px] font-bold uppercase hover:bg-acid transition-colors cursor-pointer"
          >
            {telemetry.pm25 > thresholds.maxPm25
              ? 'RESTORE NOMINAL PM2.5 (11.4 µg/m³)'
              : 'SIMULATE PM2.5 PULMONARY ADVISORY'}
          </button>
        </section>

        {/* Threshold Calibration */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
          <div className="flex items-center justify-between border-b-2 border-pitch pb-2">
            <div>
              <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                AUTOMATED TRIGGER ENVELOPE
              </span>
              <h3 className="font-display text-[17px] font-bold">Statutory Risk Thresholds</h3>
            </div>
            <span className="font-mono text-[10px] font-bold text-cobalt">LIVE RECALC</span>
          </div>

          <label className="bg-concrete border-2 border-pitch p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] font-bold">
              <span>MAX INDOOR PM2.5 LIMIT</span>
              <span className="text-cobalt tabular-nums">{thresholds.maxPm25} µg/m³</span>
            </div>
            <input
              type="range"
              min={10}
              max={45}
              step={1}
              value={thresholds.maxPm25}
              onChange={(e) => onUpdateThresholds({ maxPm25: Number(e.target.value) })}
              className="w-full accent-cobalt cursor-pointer"
            />
          </label>

          <label className="bg-concrete border-2 border-pitch p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] font-bold">
              <span>MAX CARER TRANSIT WINDOW</span>
              <span className="text-cobalt tabular-nums">{thresholds.maxTransitMinutes} MIN</span>
            </div>
            <input
              type="range"
              min={8}
              max={40}
              step={1}
              value={thresholds.maxTransitMinutes}
              onChange={(e) =>
                onUpdateThresholds({ maxTransitMinutes: Number(e.target.value) })
              }
              className="w-full accent-cobalt cursor-pointer"
            />
          </label>

          <div className="bg-concrete border-2 border-pitch p-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-[14px] font-bold">Auto-Ping Local Mesh</div>
              <div className="text-[11px] text-pitch-muted">
                Alert WN1 responders automatically if carer ETA exceeds window
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateThresholds({ autoEscalateMesh: !thresholds.autoEscalateMesh })
              }
              className={`px-3 py-2 border-2 border-pitch font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
                thresholds.autoEscalateMesh
                  ? 'bg-acid text-on-acid'
                  : 'bg-concrete-light text-pitch'
              }`}
            >
              {thresholds.autoEscalateMesh ? 'ENABLED' : 'MANUAL'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
