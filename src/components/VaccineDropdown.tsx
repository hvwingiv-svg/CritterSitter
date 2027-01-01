import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { PetSpecies, VACCINES_BY_SPECIES } from '../types';

interface VaccineDropdownProps {
  value: string;
  species: PetSpecies;
  onChange: (nextName: string) => void;
  placeholder?: string;
  buttonClassName?: string;
}

export const VaccineDropdown: React.FC<VaccineDropdownProps> = ({
  value,
  species,
  onChange,
  placeholder = 'Select vaccine',
  buttonClassName = 'px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg',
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

  const speciesVaccines = species ? VACCINES_BY_SPECIES[species] ?? [] : [];
  const hasCustomSavedValue =
    Boolean(value) && !speciesVaccines.includes(value);
  const options = hasCustomSavedValue
    ? [value, ...speciesVaccines]
    : speciesVaccines;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-w-0"
      data-no-swipe="true"
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Vaccine name"
        onClick={() => setIsOpen((open) => !open)}
        className={`w-full flex items-center justify-between gap-1 text-left transition-colors cursor-pointer focus:outline-none focus:border-[#0d5c46] ${buttonClassName} ${
          value ? 'text-slate-800' : 'text-slate-400'
        }`}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            role="listbox"
            aria-label={species ? `${species} vaccines` : 'Vaccines'}
            data-no-swipe="true"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute left-0 right-0 top-full mt-1 z-50 max-h-52 overflow-y-auto overscroll-contain bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left min-w-[200px]"
          >
            {options.length === 0 ? (
              <li className="px-3 py-2 text-[11px] text-slate-500">
                {species
                  ? `No routine vaccines listed for ${species}.`
                  : 'Select a pet type on the Name screen first.'}
              </li>
            ) : (
              options.map((vaxName) => {
                const isSelected = vaxName === value;
                return (
                  <li
                    key={vaxName}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(vaxName);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] font-medium text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0d5c46]/10 text-[#0d5c46] font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{vaxName}</span>
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          className="w-3.5 h-3.5 shrink-0 text-[#0d5c46]"
                        />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};
