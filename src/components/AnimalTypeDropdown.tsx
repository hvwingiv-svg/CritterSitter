import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { PET_SPECIES_LIST, PetSpecies } from '../types';

interface AnimalTypeDropdownProps {
  value: PetSpecies;
  onChange: (next: PetSpecies) => void;
  buttonClassName?: string;
  chevronClassName?: string;
  menuClassName?: string;
}

export const AnimalTypeDropdown: React.FC<AnimalTypeDropdownProps> = ({
  value,
  onChange,
  buttonClassName = 'px-4 py-2.5 text-center text-sm font-semibold bg-white border border-slate-200 rounded-2xl shadow-xs',
  chevronClassName = 'w-4 h-4 right-3.5',
  menuClassName = 'rounded-2xl py-1',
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
    <div ref={containerRef} className="relative w-full min-w-0" data-no-swipe="true">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Type of pet"
        onClick={() => setIsOpen((open) => !open)}
        className={`relative w-full transition-colors cursor-pointer focus:outline-none focus:border-[#0d5c46] ${buttonClassName} ${
          value ? 'text-slate-900' : 'text-slate-400'
        }`}
      >
        <span className="truncate block">{value || 'Select pet type'}</span>
        <ChevronDown
          aria-hidden="true"
          className={`text-slate-400 absolute top-1/2 -translate-y-1/2 transition-transform duration-150 ${chevronClassName} ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            role="listbox"
            aria-label="Pet type options"
            data-no-swipe="true"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`absolute left-0 right-0 top-full mt-1.5 z-50 max-h-56 overflow-y-auto overscroll-contain bg-white border border-slate-200 shadow-lg text-left ${menuClassName}`}
          >
            {PET_SPECIES_LIST.map((species) => {
              const isSelected = species === value;
              return (
                <li
                  key={species}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChange(species);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0d5c46]/10 text-[#0d5c46] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{species}</span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="w-4 h-4 shrink-0 text-[#0d5c46]"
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
