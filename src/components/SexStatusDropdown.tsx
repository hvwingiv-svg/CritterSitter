import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { SEX_STATUS_CYCLE, SexStatus } from '../types';

interface SexStatusDropdownProps {
  value: SexStatus;
  onChange: (next: SexStatus) => void;
  align?: 'left' | 'center';
  buttonClassName?: string;
}

const OPTION_LABELS: Record<SexStatus, string> = {
  '': 'Sex / Spay-Neuter',
  'M-Neutered': 'M-Neutered',
  'M-Intact': 'M-Intact',
  'F-Spayed': 'F-Spayed',
  'F-Intact': 'F-Intact',
};

export const SexStatusDropdown: React.FC<SexStatusDropdownProps> = ({
  value,
  onChange,
  align = 'left',
  buttonClassName = 'px-2.5 py-0.5 rounded-lg text-[11px]',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-block" data-no-swipe="true">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Sex and spay/neuter status"
        onClick={() => setIsOpen((open) => !open)}
        className={`inline-flex items-center gap-1 font-semibold border transition-colors cursor-pointer focus:outline-none focus:border-[#0d5c46] ${buttonClassName} ${
          value
            ? 'bg-[#0d5c46]/10 text-[#0d5c46] border-[#0d5c46]/30'
            : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300'
        }`}
      >
        <span>{OPTION_LABELS[value]}</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            role="listbox"
            aria-label="Sex and spay/neuter status options"
            data-no-swipe="true"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`absolute top-full mt-1 z-40 min-w-[152px] bg-white border border-slate-200 rounded-lg shadow-lg py-1 overflow-hidden text-left ${
              align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0'
            }`}
          >
            {SEX_STATUS_CYCLE.map((option) => {
              const isSelected = option === value;
              return (
                <li
                  key={option || 'none'}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0d5c46]/10 text-[#0d5c46]'
                        : option === ''
                          ? 'text-slate-400 hover:bg-slate-50'
                          : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{OPTION_LABELS[option]}</span>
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
