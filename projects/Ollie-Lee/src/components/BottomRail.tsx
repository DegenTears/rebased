import React from 'react';
import { TabId } from '../types/terminal';

interface BottomRailProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  escalationLevel: 1 | 2 | 3;
}

const RAIL_ITEMS: Array<{ id: TabId; icon: string; label: string }> = [
  { id: 'compartment', icon: 'grid_view', label: 'COMPARTMENT' },
  { id: 'ledger', icon: 'receipt_long', label: 'STRAP LEDGER' },
  { id: 'transit', icon: 'near_me', label: 'TRANSIT' },
  { id: 'interdict', icon: 'gavel', label: 'INTERDICT' },
  { id: 'archive', icon: 'inventory_2', label: 'ARCHIVE' },
];

export const BottomRail: React.FC<BottomRailProps> = ({
  activeTab,
  onSelectTab,
  escalationLevel,
}) => {
  return (
    <nav
      aria-label="Primary Terminal Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 bg-concrete-light border-t-2 border-pitch"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-5 divide-x-2 divide-pitch h-14">
        {RAIL_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const isInterdictElevated = item.id === 'interdict' && escalationLevel > 1 && !isActive;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center cursor-pointer transition-colors px-1 min-h-[44px] ${
                isActive
                  ? 'bg-acid text-on-acid'
                  : isInterdictElevated
                    ? 'bg-cobalt text-on-cobalt hover:bg-pitch'
                    : 'text-pitch hover:bg-concrete'
              }`}
            >
              <span className="material-symbols-outlined text-[19px]">{item.icon}</span>
              <span className="font-mono text-[8px] sm:text-[9px] font-bold uppercase mt-0.5 whitespace-nowrap truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
