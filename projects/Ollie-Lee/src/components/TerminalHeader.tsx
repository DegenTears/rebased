import React from 'react';
import { formatHeaderBlockDisplay } from '../data/terminalData';
import { TabId, TelemetrySnapshot } from '../types/terminal';

interface TerminalHeaderProps {
  telemetry: TelemetrySnapshot;
  onSelectTab: (tab: TabId) => void;
  onOpenHardwareModal: () => void;
  onOpenProfileModal: () => void;
}

export const TerminalHeader: React.FC<TerminalHeaderProps> = ({
  telemetry,
  onSelectTab,
  onOpenHardwareModal,
  onOpenProfileModal,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-pitch text-on-pitch border-b-2 border-pitch">
      <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectTab('compartment')}
          className="flex items-center gap-2.5 text-left cursor-pointer group min-h-[40px]"
          aria-label="Return to Compartment overview"
        >
          <div className="w-9 h-9 bg-acid text-on-acid flex items-center justify-center border-2 border-on-pitch shrink-0 group-hover:bg-cobalt group-hover:text-on-cobalt transition-colors">
            <span className="material-symbols-outlined text-[20px]">shield</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-acid whitespace-nowrap">
                CIVIC NODE
              </span>
              <span
                className={`w-2 h-2 ${telemetry.isLive ? 'bg-acid' : 'bg-concrete-light/50'}`}
                aria-hidden="true"
              />
            </div>
            <h1 className="font-display text-[15px] font-extrabold leading-none text-on-pitch whitespace-nowrap">
              Compartment
            </h1>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenHardwareModal}
            className="bg-concrete-light text-pitch px-2.5 py-1 border border-pitch flex flex-col items-end hover:bg-acid transition-colors cursor-pointer min-h-[38px] justify-center"
            title="Inspect BLE Strap Enclave & Block Telemetry"
          >
            <span className="font-mono text-[9px] font-bold flex items-center gap-1 whitespace-nowrap">
              <span className="material-symbols-outlined text-[11px]">sensors</span>
              {telemetry.isLive ? 'BLE ARMED' : 'BLE PAUSED'}
            </span>
            <span className="font-mono text-[9px] text-pitch-muted tabular-nums whitespace-nowrap">
              {formatHeaderBlockDisplay(telemetry.blockHeight)}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProfileModal}
            className="w-9 h-9 bg-cobalt text-on-cobalt flex items-center justify-center border border-on-pitch hover:bg-acid hover:text-on-acid transition-colors cursor-pointer shrink-0"
            aria-label="Open Resident and Carer Enclave Profile"
            title="Subject (WN1) & Carer Network"
          >
            <span className="material-symbols-outlined text-[18px]">person</span>
          </button>
        </div>
      </div>
    </header>
  );
};
