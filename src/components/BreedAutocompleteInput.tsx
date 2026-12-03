import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import breedListData from '../../breed_list.json';
import { filterBreedInput } from '../types';

const BREED_NAMES: string[] = Array.from(
  new Set(
    (breedListData as Array<{ name?: unknown }>)
      .map((entry) => (typeof entry?.name === 'string' ? entry.name.trim() : ''))
      .filter(Boolean)
  )
).sort((a, b) => a.localeCompare(b));

interface BreedAutocompleteInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  className?: string;
}

function getMatchRank(breedLower: string, queryLower: string): number {
  if (breedLower.startsWith(queryLower)) return 0;
  if (
    breedLower.includes(` ${queryLower}`) ||
    breedLower.includes(`(${queryLower}`) ||
    breedLower.includes(`-${queryLower}`)
  ) {
    return 1;
  }
  return 2;
}

function renderHighlightedName(name: string, query: string): React.ReactNode {
  const idx = name.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return name;
  const before = name.slice(0, idx);
  const match = name.slice(idx, idx + query.length);
  const after = name.slice(idx + query.length);
  return (
    <>
      {before}
      <span className="font-semibold text-[#0d5c46]">{match}</span>
      {after}
    </>
  );
}

export const BreedAutocompleteInput: React.FC<BreedAutocompleteInputProps> = ({
  value,
  onChange,
  placeholder = 'Breed',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const query = value.trim();

  const matches = useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    return BREED_NAMES.filter((name) => name.toLowerCase().includes(q)).sort(
      (a, b) => {
        const rankDiff =
          getMatchRank(a.toLowerCase(), q) - getMatchRank(b.toLowerCase(), q);
        if (rankDiff !== 0) return rankDiff;
        return a.localeCompare(b);
      }
    );
  }, [query]);

  const showDropdown = isOpen && query.length > 0 && matches.length > 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const handleOutsidePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsidePointerDown);
    document.addEventListener('touchstart', handleOutsidePointerDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsidePointerDown);
      document.removeEventListener('touchstart', handleOutsidePointerDown);
    };
  }, []);

  const selectBreed = (breedName: string) => {
    onChange(breedName);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      setActiveIndex((prev) => (prev + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const chosen = matches[activeIndex] ?? matches[0];
      if (chosen) selectBreed(chosen);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative min-w-0">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        autoComplete="off"
        enterKeyHint="done"
        value={value}
        onChange={(e) => {
          const next = filterBreedInput(e.target.value);
          onChange(next);
          setIsOpen(next.trim().length > 0);
        }}
        onFocus={() => {
          if (value.trim().length > 0) {
            setIsOpen(true);
          }
        }}
        onBlur={() => {
          // Delay slightly so tapping a suggestion completes before closing
          window.setTimeout(() => setIsOpen(false), 120);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full min-w-0 ${className}`}
      />

      <AnimatePresence>
        {showDropdown && (
          <motion.ul
            role="listbox"
            aria-label="Matching breeds"
            data-no-swipe="true"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="no-print absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-40 w-[220px] max-w-[calc(100vw-48px)] bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-48 overflow-y-auto overscroll-contain text-left"
          >
            {matches.map((breedName, idx) => {
              const isHighlighted = idx === activeIndex;
              return (
                <li key={breedName} role="option" aria-selected={isHighlighted}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectBreed(breedName)}
                    className={`w-full text-left px-3 py-2 text-xs text-slate-800 transition-colors cursor-pointer ${
                      isHighlighted ? 'bg-slate-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    {renderHighlightedName(breedName, query)}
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
