import React from 'react';
import { PRIMARY_CARER_CODE, PRIMARY_CARER_LABEL } from '../data/terminalData';

interface CarerPortraitProps {
  name?: string;
  sizeClass?: string;
}

export const CarerPortrait: React.FC<CarerPortraitProps> = ({
  name = PRIMARY_CARER_LABEL,
  sizeClass = 'w-14 h-14',
}) => {
  return (
    <div
      className={`${sizeClass} bg-pitch text-acid border-2 border-pitch shrink-0 flex flex-col items-center justify-center relative select-none`}
      role="img"
      aria-label={`Anonymised enclave badge for ${name}`}
      title="PII Redacted · Zero-Knowledge Carer Identifier"
    >
      <span className="material-symbols-outlined text-[20px] leading-none text-acid">
        shield_person
      </span>
      <span className="font-mono text-[9px] font-bold tracking-wider text-on-pitch mt-1 leading-none">
        {PRIMARY_CARER_CODE}
      </span>
    </div>
  );
};
