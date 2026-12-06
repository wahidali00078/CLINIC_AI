import React, { useState } from 'react';
import { Calculator } from 'lucide-react';
import { DataSourceType } from '../../utils/formatters';
import { DataBadge } from './DataBadge';

interface FormulaHintProps {
  formula: string;
  label?: string;
  source?: DataSourceType;
  lastUpdated?: string;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Displays the exact calculation formula behind any financial metric on hover or click.
 */
export const FormulaHint: React.FC<FormulaHintProps> = ({
  formula,
  label,
  source,
  lastUpdated,
  children,
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <span
      className={`relative inline-flex items-center gap-1 ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          setOpen(prev => !prev);
        }}
        className="inline-flex items-center justify-center text-slate-400 hover:text-teal-700 transition-colors cursor-pointer"
        aria-label={label ? `Formula for ${label}` : 'Show formula'}
        title={formula}
      >
        <Calculator className="w-3 h-3" />
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 sm:w-72 p-2.5 rounded-xl bg-slate-900 text-white shadow-xl border border-slate-700 text-left pointer-events-none"
        >
          {label && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300 mb-1">
              {label}
            </div>
          )}
          <div className="text-[11px] font-mono leading-relaxed text-slate-100 break-words">
            {formula}
          </div>
          {source && (
            <div className="mt-2 pt-1.5 border-t border-slate-700/80 flex items-center justify-between gap-2">
              <DataBadge type={source} size="xs" showTooltip={false} />
              {lastUpdated && (
                <span className="text-[9px] text-slate-400">{lastUpdated}</span>
              )}
            </div>
          )}
        </div>
      )}
    </span>
  );
};
