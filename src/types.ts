export type WeightUnit = 'kg';

export const PET_SPECIES_LIST = [
  'Cat',
  'Dog',
  'Fish',
  'Bird',
  'Rabbit',
  'Hamster',
  'Guinea Pig',
  'Turtle',
  'Snake',
  'Lizard',
  'Ferret',
  'Gerbil',
  'Mouse',
  'Rat',
  'Chinchilla',
] as const;

export type PetSpecies = '' | (typeof PET_SPECIES_LIST)[number];

export const VACCINES_BY_SPECIES: Partial<Record<Exclude<PetSpecies, ''>, string[]>> = {
  Dog: [
    'Rabies',
    'DHPP / DA2PP (Distemper, Parvo)',
    'Bordetella (Kennel Cough)',
    'Leptospirosis',
    'Lyme Disease',
    'Canine Influenza (H3N2/H3N8)',
    'Parainfluenza',
  ],
  Cat: [
    'Rabies',
    'FVRCP (Distemper)',
    'FeLV (Feline Leukemia)',
    'FIV',
    'Bordetella',
    'Chlamydophila',
  ],
  Rabbit: ['RHDV2', 'Myxomatosis'],
  Ferret: ['Rabies', 'Canine Distemper'],
};

export function speciesNeedsVaccines(species: PetSpecies): boolean {
  if (!species) return true;
  return Boolean(VACCINES_BY_SPECIES[species]?.length);
}

export type SexStatus =
  | ''
  | 'M-Neutered'
  | 'M-Intact'
  | 'F-Spayed'
  | 'F-Intact';

export const SEX_STATUS_CYCLE: SexStatus[] = [
  '',
  'M-Neutered',
  'M-Intact',
  'F-Spayed',
  'F-Intact',
];

export function getNextSexStatus(current: SexStatus): SexStatus {
  const idx = SEX_STATUS_CYCLE.indexOf(current);
  if (idx === -1) return 'M-Neutered';
  return SEX_STATUS_CYCLE[(idx + 1) % SEX_STATUS_CYCLE.length];
}

export function formatWeightWithKg(
  weightVal: string,
  _unit: WeightUnit = 'kg'
): string {
  const trimmed = weightVal.trim();
  if (!trimmed) return '';
  return `${trimmed} kg`;
}

/**
 * Formats a phone number to 10 digits (3-digit area code + 7-digit number) as (XXX) XXX-XXXX.
 * Strips all non-digit characters and caps at 10 digits.
 */
export function formatPhone10Digits(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

/**
 * Allows only digits 0-9 and at most a single decimal point (.) for weight fields.
 */
export function filterWeightInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const normalized =
    parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : parts[0];
  return normalized.slice(0, 6);
}

export type AgeUnit = 'years' | 'months';

/**
 * Allows only 1 or 2 digits representing 1–99 (no letters, no leading zeros like 0, 01, 02, 03).
 */
export function filterAgeNumberInput(raw: string): string {
  return raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, 2);
}

/**
 * Allows only 1 or 2 digits representing 1–11 months (no letters, no leading zeros).
 */
export function filterAgeMonthsInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, 2);
  if (!digits) return '';
  const n = Number(digits);
  return n > 11 ? '11' : digits;
}

/**
 * Parses a stored age string (e.g., "1 year 3 months", "7 years", "6 months", or legacy "3 yrs" / "18 months") into years + months.
 */
export function parseAgeValue(raw: string): { years: string; months: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { years: '', months: '' };

  const yearsMatch = trimmed.match(/(\d+)\s*(?:y|yr|yrs|year|years)\b/i);
  const monthsMatch = trimmed.match(/(\d+)\s*(?:mo|mos|mon|month|months)\b/i);

  let y = yearsMatch ? parseInt(yearsMatch[1], 10) : 0;
  let m = monthsMatch ? parseInt(monthsMatch[1], 10) : 0;

  if (!yearsMatch && !monthsMatch) {
    const fallback = filterAgeNumberInput(trimmed);
    return { years: fallback, months: '' };
  }

  if (m >= 12) {
    y += Math.floor(m / 12);
    m = m % 12;
  }

  const years = y > 0 ? String(Math.min(y, 99)) : '';
  const months = m > 0 ? String(m) : '';
  return { years, months };
}

/**
 * Formats years (1–99) and months (1–11) into the stored pet.age string.
 */
export function formatAgeValue(years: string, months: string): string {
  const cleanYears = filterAgeNumberInput(years);
  const cleanMonths = filterAgeMonthsInput(months);
  const parts: string[] = [];
  if (cleanYears) {
    parts.push(cleanYears === '1' ? '1 year' : `${cleanYears} years`);
  }
  if (cleanMonths) {
    parts.push(cleanMonths === '1' ? '1 month' : `${cleanMonths} months`);
  }
  return parts.join(' ');
}

/**
 * Allows digits, letters, spaces, '.', '/', and '-' for age fields (e.g., "3", "2 yrs", "6 mos", "1.5").
 */
export function filterAgeInput(raw: string): string {
  return raw.replace(/[^0-9a-zA-Z\s./-]/g, '').slice(0, 20);
}

/**
 * Allows letters, spaces, hyphens, apostrophes, and periods for pet name, breed, and contact name fields.
 * Prevents typing numbers or inappropriate symbols into name/breed inputs.
 */
export function filterNameInput(raw: string): string {
  return raw.replace(/[^\p{L}\s'.-]/gu, '').slice(0, 60);
}

/**
 * Allows letters, spaces, hyphens, apostrophes, periods, and parentheses for breed names
 * (e.g., "Poodle (Toy)", "Cocker Spaniel (American)").
 */
export function filterBreedInput(raw: string): string {
  return raw.replace(/[^\p{L}\s'.()-]/gu, '').slice(0, 60);
}

/**
 * Allows alphanumeric characters and hyphens (auto-uppercased, max 15 chars) for microchip numbers.
 */
export function filterChipInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 15);
}

/**
 * Allows alphanumeric characters only (auto-uppercased, max 6 chars) for sitter share codes.
 */
export function filterSitterCodeInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}


export interface VaccineRecord {
  id: string;
  name: string;
  dateGiven: string;
  expiresAt: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightLbs: string;
  weightUnit?: WeightUnit;
}

export interface PetProfile {
  slotIndex: number;
  name: string;
  species: PetSpecies;
  age: string;
  breed: string;
  sexStatus: SexStatus;
  weightLbs: string;
  weightUnit: WeightUnit;
  photoUrl: string;
  chipNumber: string;
  ownerPhone: string;
  backupContactName: string;
  backupContactPhone: string;
  lastSeenLocation: string;
  lastSeenLat: number | null;
  lastSeenLng: number | null;
  doNotChase: boolean;
  feeding: string;
  meds: string;
  walks: string;
  quirks: string;
  vetName: string;
  vetPhone: string;
  erHospital: string;
  emergencyAuth: string;
  vaccines: VaccineRecord[];
  weightHistory: WeightEntry[];
}

export interface IncludedSections {
  feeding: boolean;
  meds: boolean;
  walks: boolean;
  quirks: boolean;
  vet: boolean;
  emergencyAuth: boolean;
  vaccines: boolean;
}

export interface ShareConfig {
  selectedSlots: number[];
  included: IncludedSections;
}

export interface SharedSnapshot {
  pets: PetProfile[];
  included: IncludedSections;
}

export function createEmptyPet(slotIndex: number): PetProfile {
  return {
    slotIndex,
    name: '',
    species: '',
    age: '',
    breed: '',
    sexStatus: '',
    weightLbs: '',
    weightUnit: 'kg',
    photoUrl: '',
    chipNumber: '',
    ownerPhone: '',
    backupContactName: '',
    backupContactPhone: '',
    lastSeenLocation: '',
    lastSeenLat: null,
    lastSeenLng: null,
    doNotChase: false,
    feeding: '',
    meds: '',
    walks: '',
    quirks: '',
    vetName: '',
    vetPhone: '',
    erHospital: '',
    emergencyAuth: '',
    vaccines: [],
    weightHistory: [],
  };
}

export function getDefaultIncludedSections(): IncludedSections {
  return {
    feeding: true,
    meds: true,
    walks: true,
    quirks: true,
    vet: true,
    emergencyAuth: true,
    vaccines: true,
  };
}

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function sanitizePhotoUrl(val: unknown): string {
  if (typeof val !== 'string' || val.length === 0 || val.length > 350000) {
    return '';
  }
  return SAFE_DATA_IMAGE_RE.test(val) ? val : '';
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

const VALID_SEX_STATUSES: SexStatus[] = [
  '',
  'M-Neutered',
  'M-Intact',
  'F-Spayed',
  'F-Intact',
];

const VALID_SPECIES = new Set<string>(['', ...PET_SPECIES_LIST]);

export function sanitizePetProfile(raw: unknown, fallbackSlot = 0): PetProfile {
  const p =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const vaccinesRaw = Array.isArray(p.vaccines) ? p.vaccines.slice(0, 50) : [];
  const weightRaw = Array.isArray(p.weightHistory)
    ? p.weightHistory.slice(0, 50)
    : [];
  const rawSex = typeof p.sexStatus === 'string' ? (p.sexStatus as SexStatus) : '';
  const rawSpecies =
    typeof p.species === 'string' ? (p.species as PetSpecies) : '';

  return {
    slotIndex:
      typeof p.slotIndex === 'number' &&
      Number.isInteger(p.slotIndex) &&
      p.slotIndex >= 0 &&
      p.slotIndex < 10
        ? p.slotIndex
        : fallbackSlot,
    name: cleanText(p.name, 100),
    species: VALID_SPECIES.has(rawSpecies) ? rawSpecies : '',
    age: cleanText(p.age, 60),
    breed: cleanText(p.breed, 100),
    sexStatus: VALID_SEX_STATUSES.includes(rawSex) ? rawSex : '',
    weightLbs: cleanText(p.weightLbs, 40),
    weightUnit: 'kg',
    photoUrl: sanitizePhotoUrl(p.photoUrl),
    chipNumber: cleanText(p.chipNumber, 80),
    ownerPhone: cleanText(p.ownerPhone, 60),
    backupContactName: cleanText(p.backupContactName, 120),
    backupContactPhone: cleanText(p.backupContactPhone, 60),
    lastSeenLocation: cleanText(p.lastSeenLocation, 200),
    lastSeenLat:
      typeof p.lastSeenLat === 'number' &&
      Number.isFinite(p.lastSeenLat) &&
      p.lastSeenLat >= -90 &&
      p.lastSeenLat <= 90
        ? p.lastSeenLat
        : null,
    lastSeenLng:
      typeof p.lastSeenLng === 'number' &&
      Number.isFinite(p.lastSeenLng) &&
      p.lastSeenLng >= -180 &&
      p.lastSeenLng <= 180
        ? p.lastSeenLng
        : null,
    doNotChase: Boolean(p.doNotChase),
    feeding: cleanText(p.feeding, 2000),
    meds: cleanText(p.meds, 2000),
    walks: cleanText(p.walks, 2000),
    quirks: cleanText(p.quirks, 2000),
    vetName: cleanText(p.vetName, 120),
    vetPhone: cleanText(p.vetPhone, 60),
    erHospital: cleanText(p.erHospital, 200),
    emergencyAuth: cleanText(p.emergencyAuth, 2000),
    vaccines: vaccinesRaw.map((vItem, vIdx) => {
      const v =
        vItem && typeof vItem === 'object'
          ? (vItem as Record<string, unknown>)
          : {};
      return {
        id: cleanText(v.id, 60) || `v-${vIdx}`,
        name: cleanText(v.name, 120),
        dateGiven: cleanText(v.dateGiven, 30),
        expiresAt: cleanText(v.expiresAt, 30),
      };
    }),
    weightHistory: weightRaw.map((wItem, wIdx) => {
      const w =
        wItem && typeof wItem === 'object'
          ? (wItem as Record<string, unknown>)
          : {};
      return {
        id: cleanText(w.id, 60) || `w-${wIdx}`,
        date: cleanText(w.date, 30),
        weightLbs: cleanText(w.weightLbs, 40),
        weightUnit: 'kg',
      };
    }),
  };
}

export function sanitizeSnapshot(raw: unknown): SharedSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.pets) || obj.pets.length === 0) return null;

  const pets = obj.pets
    .slice(0, 10)
    .map((item, idx) => sanitizePetProfile(item, idx));
  const incRaw =
    obj.included && typeof obj.included === 'object'
      ? (obj.included as Record<string, unknown>)
      : {};

  return {
    pets,
    included: {
      feeding: incRaw.feeding !== false,
      meds: incRaw.meds !== false,
      walks: incRaw.walks !== false,
      quirks: incRaw.quirks !== false,
      vet: incRaw.vet !== false,
      emergencyAuth: incRaw.emergencyAuth !== false,
      vaccines: incRaw.vaccines !== false,
    },
  };
}

export function encodeSnapshotToHash(snapshot: SharedSnapshot): string {
  try {
    const json = JSON.stringify(snapshot);
    const encoded = btoa(encodeURIComponent(json));
    return `#card=${encoded}`;
  } catch {
    return '';
  }
}

export function decodeSnapshotFromHash(hash: string): SharedSnapshot | null {
  try {
    if (!hash.startsWith('#card=') || hash.length > 500000) return null;
    const raw = hash.slice('#card='.length);
    const json = decodeURIComponent(atob(raw));
    return sanitizeSnapshot(JSON.parse(json));
  } catch {
    return null;
  }
}

export function getDaysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T00:00:00');
  if (isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/** Read a named color from design/tokens.json (via src/tokens.css) for canvas drawing. */
function tokenColor(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return v || fallback;
}

export function exportCardAsImage(pets: PetProfile[], included: IncludedSections) {
  const canvas = document.createElement('canvas');
  const width = 800;
  const height = Math.max(960, 420 + pets.length * 500);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = tokenColor('cs-surface', '#ffffff');
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = tokenColor('cs-accent', '#0d5c46');
  ctx.fillRect(0, 0, width, 12);

  let y = 56;
  ctx.fillStyle = tokenColor('cs-ink', '#0f172a');
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Pet Care Card', 48, y);
  y += 36;

  const drawWrapped = (label: string, text: string, startY: number): number => {
    if (!text) return startY;
    ctx.fillStyle = tokenColor('cs-accent', '#0d5c46');
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 48, startY);
    let cy = startY + 24;
    ctx.fillStyle = tokenColor('cs-ink-2', '#1e293b');
    ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
    const words = text.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > width - 96) {
        ctx.fillText(line, 48, cy);
        line = w;
        cy += 24;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, 48, cy);
      cy += 32;
    }
    return cy;
  };

  for (const pet of pets) {
    ctx.strokeStyle = tokenColor('cs-line', '#e2e8f0');
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(width - 48, y);
    ctx.stroke();
    y += 36;

    ctx.fillStyle = tokenColor('cs-ink', '#0f172a');
    ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
    const subtitle = [pet.age, pet.breed, pet.sexStatus]
      .filter(Boolean)
      .join(' · ');
    const weightPart = pet.weightLbs
      ? `, ${formatWeightWithKg(pet.weightLbs, 'kg')}`
      : '';
    const headerLine = `${pet.name || 'Pet'}${subtitle || weightPart ? ` · ${subtitle}${weightPart}` : ''}`;
    ctx.fillText(headerLine, 48, y);
    y += 36;

    if (included.feeding && pet.feeding) y = drawWrapped('Feeding:', pet.feeding, y);
    if (included.meds && pet.meds) y = drawWrapped('Meds:', pet.meds, y);
    if (included.walks && pet.walks) y = drawWrapped('Walks:', pet.walks, y);
    if (included.quirks && pet.quirks) y = drawWrapped('Quirks:', pet.quirks, y);
    if (
      included.vet &&
      (pet.vetName ||
        pet.vetPhone ||
        pet.erHospital ||
        pet.backupContactName ||
        pet.backupContactPhone)
    ) {
      const vetParts = [pet.vetName, pet.vetPhone].filter(Boolean).join(', ');
      const erPart = pet.erHospital ? ` After-hours ER: ${pet.erHospital}.` : '';
      const backupPart =
        pet.backupContactName || pet.backupContactPhone
          ? ` Backup contact: ${[pet.backupContactName, pet.backupContactPhone]
              .filter(Boolean)
              .join(' ')}`
          : '';
      const vetLine = `${vetParts}${vetParts ? '.' : ''}${erPart}${backupPart}`.trim();
      y = drawWrapped('Vet & Emergency:', vetLine, y);
    }
    if (included.emergencyAuth && pet.emergencyAuth) {
      y = drawWrapped("If something's wrong:", pet.emergencyAuth, y);
    }
    if (included.vaccines && pet.vaccines.length > 0) {
      const vaxLine = pet.vaccines
        .map((v) => `${v.name} (exp. ${v.expiresAt || '—'})`)
        .join(' · ');
      y = drawWrapped('Vaccines:', vaxLine, y);
    }
    y += 16;
  }

  const firstPetName = (pets[0]?.name || 'pet').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const fileName = `${firstPetName}-care-card.png`;

  canvas.toBlob(async (blob) => {
    if (blob && typeof navigator !== 'undefined' && navigator.canShare) {
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Pet Care Card',
            files: [file],
          });
          return;
        } catch {
          // User dismissed share sheet or share failed; fall back to download
        }
      }
    }
    const link = document.createElement('a');
    link.download = fileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, 'image/png');
}
