import React from 'react';

interface ConsortiumCrestProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
}

export const ConsortiumCrest: React.FC<ConsortiumCrestProps> = ({
  size = 'md',
  variant = 'light',
}) => {
  const dimensions = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
  }[size];

  return (
    <div
      className={`${dimensions} shrink-0 flex items-center justify-center`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Outer Heraldic Shield */}
        <path
          d="M10 8H54V30C54 44.5 43.5 53.5 32 58C20.5 53.5 10 44.5 10 30V8Z"
          className={
            variant === 'dark'
              ? 'fill-zinc-900 stroke-zinc-600 hc:fill-black hc:stroke-yellow-400'
              : 'fill-white stroke-slate-300 hc:fill-black hc:stroke-yellow-400'
          }
          strokeWidth="2"
        />
        {/* Regional Tricolor Chief Bar inside Shield */}
        <path d="M12 10H25.3V15.5H12V10Z" fill="#111827" className="hc:fill-white" />
        <path d="M25.3 10H38.7V15.5H25.3V10Z" fill="#C8102E" className="hc:fill-yellow-400" />
        <path d="M38.7 10H52V15.5H38.7V10Z" fill="#EAB308" className="hc:fill-white" />

        {/* Architectural Valley / Sinos River & Civic Pillars */}
        <path
          d="M19 37C23.5 33 27.5 33 32 37C36.5 41 40.5 41 45 37"
          stroke="#C8102E"
          className="hc:stroke-yellow-400"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <path
          d="M21 43.5C25 40.5 28.5 40.5 32 43.5C35.5 46.5 39 46.5 43 43.5"
          stroke="#EAB308"
          className="hc:stroke-white"
          strokeWidth="2.25"
          strokeLinecap="round"
        />

        {/* Three Civic Columns representing Consorciated Municipalities */}
        <rect
          x="21"
          y="21"
          width="4"
          height="10"
          rx="1"
          className={
            variant === 'dark'
              ? 'fill-zinc-200 hc:fill-white'
              : 'fill-slate-800 hc:fill-white'
          }
        />
        <rect
          x="30"
          y="19"
          width="4"
          height="12"
          rx="1"
          className={
            variant === 'dark'
              ? 'fill-zinc-200 hc:fill-yellow-400'
              : 'fill-slate-800 hc:fill-yellow-400'
          }
        />
        <rect
          x="39"
          y="21"
          width="4"
          height="10"
          rx="1"
          className={
            variant === 'dark'
              ? 'fill-zinc-200 hc:fill-white'
              : 'fill-slate-800 hc:fill-white'
          }
        />
      </svg>
    </div>
  );
};
