import React from 'react';
import { Contrast, ExternalLink, ShieldCheck } from 'lucide-react';
import { FontScale } from '../types';

interface UtilityBarProps {
  fontScale: FontScale;
  onIncreaseFont: () => void;
  onDecreaseFont: () => void;
  onResetFont: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  onOpenTransparency: () => void;
  onOpenLgpd: () => void;
}

export const UtilityBar: React.FC<UtilityBarProps> = ({
  fontScale,
  onIncreaseFont,
  onDecreaseFont,
  onResetFont,
  highContrast,
  onToggleHighContrast,
  onOpenTransparency,
  onOpenLgpd,
}) => {
  return (
    <div className="w-full shrink-0 z-40">
      {/* Top Accessibility & Institutional Utilities Bar */}
      <div
        role="region"
        aria-label="Barra de acessibilidade e transparência institucional"
        className="w-full bg-[#111827] text-slate-100 hc:bg-black hc:text-white hc:border-b hc:border-white/70"
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs">
          {/* Left: Accessibility controls */}
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <span className="hidden md:inline text-slate-400 hc:text-yellow-300 font-medium">
              Acessibilidade:
            </span>
            <div
              className="inline-flex items-center gap-1"
              role="group"
              aria-label="Tamanho da fonte"
            >
              <button
                type="button"
                onClick={onDecreaseFont}
                disabled={fontScale === 'sm'}
                title="Diminuir tamanho da fonte"
                className="px-2 py-0.5 rounded text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 hc:border hc:border-white/50 hc:hover:border-yellow-400 hc:hover:text-yellow-300"
              >
                A-
              </button>
              <button
                type="button"
                onClick={onResetFont}
                title="Tamanho padrão da fonte"
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 hc:border hc:border-white/50 ${
                  fontScale === 'base'
                    ? 'bg-white/15 text-white hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                    : 'text-slate-300 hover:bg-white/10 hc:text-white'
                }`}
              >
                Padrão
              </button>
              <button
                type="button"
                onClick={onIncreaseFont}
                disabled={fontScale === 'xl'}
                title="Aumentar tamanho da fonte"
                className="px-2 py-0.5 rounded text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 hc:border hc:border-white/50 hc:hover:border-yellow-400 hc:hover:text-yellow-300"
              >
                A+
              </button>
            </div>

            <span className="text-slate-600 hc:text-white/50 select-none" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                highContrast
                  ? 'bg-yellow-400 text-black font-semibold'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Contrast className="w-3.5 h-3.5 shrink-0" />
              <span>Alto Contraste</span>
            </button>
          </div>

          {/* Right: Transparency link + discreet LGPD notice */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onOpenTransparency}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 hc:text-yellow-300"
            >
              <span>Portal da Transparência</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </button>

            <span className="text-slate-600 hc:text-white/50 select-none" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              onClick={onOpenLgpd}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 hc:text-white"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400 hc:text-yellow-400 shrink-0" />
              <span>LGPD · Lei nº 13.709/2018</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3px Decorative Regional Tricolor Signature (Black / Institutional Red / Gold) */}
      <div className="w-full h-[3px] flex shrink-0" aria-hidden="true">
        <div className="w-1/3 bg-[#111827] hc:bg-white" />
        <div className="w-1/3 bg-[#C8102E] hc:bg-yellow-400" />
        <div className="w-1/3 bg-[#EAB308] hc:bg-white" />
      </div>
    </div>
  );
};
