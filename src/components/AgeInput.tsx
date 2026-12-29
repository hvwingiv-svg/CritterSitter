import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  AgeUnit,
  filterAgeNumberInput,
  formatAgeValue,
  parseAgeValue,
} from '../types';

interface AgeInputProps {
  value: string;
  onChange: (nextAge: string) => void;
  roundedClassName?: string;
  inputClassName?: string;
  selectClassName?: string;
}

const NAV_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'Escape',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
]);

export const AgeInput: React.FC<AgeInputProps> = ({
  value,
  onChange,
  roundedClassName = 'rounded-md',
  inputClassName = 'px-1.5 py-1 text-[11px]',
  selectClassName = 'pl-1 pr-3.5 py-1 text-[10px]',
}) => {
  const parsed = parseAgeValue(value);
  const [unit, setUnit] = useState<AgeUnit>(parsed.unit);

  useEffect(() => {
    if (parsed.num) {
      setUnit(parsed.unit);
    }
  }, [parsed.num, parsed.unit]);

  const handleNumberKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || NAV_KEYS.has(e.key)) {
      return;
    }
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      return;
    }
    const target = e.currentTarget;
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const candidate =
      target.value.slice(0, start) + e.key + target.value.slice(end);
    if (candidate.startsWith('0') || candidate.length > 2) {
      e.preventDefault();
    }
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleanNum = filterAgeNumberInput(e.target.value);
    onChange(formatAgeValue(cleanNum, unit));
  };

  const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextUnit: AgeUnit = e.target.value === 'months' ? 'months' : 'years';
    setUnit(nextUnit);
    if (parsed.num) {
      onChange(formatAgeValue(parsed.num, nextUnit));
    }
  };

  return (
    <div
      className={`flex items-center min-w-0 bg-slate-50 border border-slate-200 ${roundedClassName} overflow-hidden focus-within:border-[#0d5c46]`}
    >
      <input
        type="text"
        inputMode="numeric"
        pattern="[1-9][0-9]?"
        maxLength={2}
        autoComplete="off"
        enterKeyHint="done"
        aria-label="Pet age"
        value={parsed.num}
        onKeyDown={handleNumberKeyDown}
        onChange={handleNumberChange}
        placeholder="Age"
        className={`w-full min-w-0 font-mono bg-transparent focus:outline-none ${inputClassName}`}
      />
      <div className="relative flex items-center shrink-0 border-l border-slate-200">
        <select
          value={unit}
          onChange={handleUnitChange}
          aria-label="Age unit"
          className={`appearance-none bg-transparent font-semibold text-slate-600 focus:outline-none cursor-pointer ${selectClassName}`}
        >
          <option value="years">years</option>
          <option value="months">months</option>
        </select>
        <ChevronDown
          aria-hidden="true"
          className="w-2.5 h-2.5 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none"
        />
      </div>
    </div>
  );
};
