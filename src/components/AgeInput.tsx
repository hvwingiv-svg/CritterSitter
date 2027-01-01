import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { formatAgeValue, parseAgeValue } from '../types';

interface AgeInputProps {
  value: string;
  onChange: (nextAge: string) => void;
  roundedClassName?: string;
  selectClassName?: string;
}

const YEAR_OPTIONS = Array.from({ length: 100 }, (_, i) => i);
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i);

type OpenMenu = 'years' | 'months' | null;

export const AgeInput: React.FC<AgeInputProps> = ({
  value,
  onChange,
  roundedClassName = 'rounded-md',
  selectClassName = 'pl-1.5 pr-4 py-1 text-[11px]',
}) => {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsed = parseAgeValue(value);
  const selectedYears = parsed.years || '0';
  const selectedMonths = parsed.months || '0';

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const handleSelectYears = (next: string) => {
    const clean = next === '0' ? '' : next;
    onChange(formatAgeValue(clean, parsed.months));
    setOpenMenu(null);
  };

  const handleSelectMonths = (next: string) => {
    const clean = next === '0' ? '' : next;
    onChange(formatAgeValue(parsed.years, clean));
    setOpenMenu(null);
  };

  return (
    <div
      ref={containerRef}
      data-no-swipe="true"
      className={`relative inline-flex items-center w-fit shrink-0 bg-slate-50 border border-slate-200 ${roundedClassName} focus-within:border-[#0d5c46]`}
    >
      {/* Years button */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={openMenu === 'years'}
        aria-label="Pet age years"
        onClick={() =>
          setOpenMenu((cur) => (cur === 'years' ? null : 'years'))
        }
        className={`relative flex items-center font-mono text-slate-700 cursor-pointer focus:outline-none ${selectClassName}`}
      >
        <span>{selectedYears} yr</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-2.5 h-2.5 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 transition-transform duration-150 ${
            openMenu === 'years' ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Months button */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={openMenu === 'months'}
        aria-label="Pet age months"
        onClick={() =>
          setOpenMenu((cur) => (cur === 'months' ? null : 'months'))
        }
        className={`relative flex items-center font-mono text-slate-700 border-l border-slate-200 cursor-pointer focus:outline-none ${selectClassName}`}
      >
        <span>{selectedMonths} mo</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-2.5 h-2.5 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 transition-transform duration-150 ${
            openMenu === 'months' ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {openMenu === 'years' && (
          <motion.ul
            role="listbox"
            aria-label="Years"
            data-no-swipe="true"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute left-0 top-full mt-1 z-40 w-24 max-h-48 overflow-y-auto overscroll-contain bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left"
          >
            {YEAR_OPTIONS.map((y) => {
              const val = String(y);
              const isSelected = val === selectedYears;
              return (
                <li key={y} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => handleSelectYears(val)}
                    className={`w-full flex items-center justify-between gap-1 px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0d5c46]/10 text-[#0d5c46] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{y} yr</span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="w-3 h-3 shrink-0 text-[#0d5c46]"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}

        {openMenu === 'months' && (
          <motion.ul
            role="listbox"
            aria-label="Months"
            data-no-swipe="true"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute right-0 top-full mt-1 z-40 w-24 max-h-48 overflow-y-auto overscroll-contain bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left"
          >
            {MONTH_OPTIONS.map((m) => {
              const val = String(m);
              const isSelected = val === selectedMonths;
              return (
                <li key={m} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => handleSelectMonths(val)}
                    className={`w-full flex items-center justify-between gap-1 px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0d5c46]/10 text-[#0d5c46] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{m} mo</span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="w-3 h-3 shrink-0 text-[#0d5c46]"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};
