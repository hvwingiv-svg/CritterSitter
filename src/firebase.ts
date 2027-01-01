import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  getDefaultIncludedSections,
  sanitizePetProfile,
  sanitizeSnapshot,
  SharedSnapshot,
} from './types';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalAutoDetectLongPolling: true },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const VALID_CODE_RE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
const VALID_TOKEN_RE = /^[a-f0-9]{64}$/;

function generateRandomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

function generateSecretToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function buildFilteredSnapshotForCloud(raw: SharedSnapshot): SharedSnapshot {
  const inc = {
    feeding: Boolean(raw.included?.feeding),
    meds: Boolean(raw.included?.meds),
    walks: Boolean(raw.included?.walks),
    quirks: Boolean(raw.included?.quirks),
    vet: Boolean(raw.included?.vet),
    emergencyAuth: Boolean(raw.included?.emergencyAuth),
    vaccines: Boolean(raw.included?.vaccines),
  };

  const pets = raw.pets.slice(0, 10).map((pet, idx) => {
    const clean = sanitizePetProfile(pet, idx);
    return {
      slotIndex: clean.slotIndex,
      name: clean.name,
      species: clean.species,
      age: clean.age,
      breed: clean.breed,
      sexStatus: clean.sexStatus,
      weightLbs: clean.weightLbs,
      weightUnit: clean.weightUnit,
      photoUrl: clean.photoUrl,
      chipNumber: '',
      ownerPhone: inc.vet ? clean.ownerPhone : '',
      backupContactName: inc.vet ? clean.backupContactName : '',
      backupContactPhone: inc.vet ? clean.backupContactPhone : '',
      lastSeenLocation: '',
      lastSeenLat: null,
      lastSeenLng: null,
      doNotChase: false,
      feeding: inc.feeding ? clean.feeding : '',
      meds: inc.meds ? clean.meds : '',
      walks: inc.walks ? clean.walks : '',
      quirks: inc.quirks ? clean.quirks : '',
      vetName: inc.vet ? clean.vetName : '',
      vetPhone: inc.vet ? clean.vetPhone : '',
      erHospital: inc.vet ? clean.erHospital : '',
      emergencyAuth: inc.emergencyAuth ? clean.emergencyAuth : '',
      vaccines: inc.vaccines ? clean.vaccines : [],
      weightHistory: [],
    };
  });

  return { pets, included: inc };
}

async function pickUnusedCritterCode(): Promise<string> {
  for (let attempt = 0; attempt < 16; attempt++) {
    const candidate = generateRandomCode();
    const cardPath = `sitterCodes/${candidate}`;
    try {
      const existingSnap = await getDoc(doc(db, 'sitterCodes', candidate));
      if (!existingSnap.exists()) {
        return candidate;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, cardPath);
    }
  }
  return generateRandomCode();
}

export interface SaveCritterCodeParams {
  snapshot: SharedSnapshot;
  existingCode?: string;
  editToken?: string;
  pendingToken?: string;
  rotate?: boolean;
  onBeforeCommit?: (pending: {
    code: string;
    editToken: string;
    pendingToken: string;
  }) => void;
}

export interface SaveCritterCodeResult {
  code: string;
  editToken: string;
}

export async function saveCritterCodeToFirestore({
  snapshot,
  existingCode,
  editToken,
  pendingToken,
  rotate = false,
  onBeforeCommit,
}: SaveCritterCodeParams): Promise<SaveCritterCodeResult> {
  const cleanSnapshot = buildFilteredSnapshotForCloud(snapshot);
  if (cleanSnapshot.pets.length === 0) {
    throw new Error('Add at least one pet before generating a Critter Code.');
  }

  const normalizedCode = (existingCode || '').trim().toUpperCase();
  const hasValidExistingCode = VALID_CODE_RE.test(normalizedCode);
  const candidateTokens = [editToken, pendingToken]
    .map((t) => (typeof t === 'string' ? t.trim() : ''))
    .filter((t, i, arr) => VALID_TOKEN_RE.test(t) && arr.indexOf(t) === i);

  let existingDocActive = false;
  if (hasValidExistingCode) {
    const existingPath = `sitterCodes/${normalizedCode}`;
    try {
      const existingSnap = await getDoc(doc(db, 'sitterCodes', normalizedCode));
      if (existingSnap.exists()) {
        const data = existingSnap.data();
        existingDocActive = data?.revoked !== true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, existingPath);
    }
  }

  // Case 1: Update existing active code in-place (owner proves lock secret by rotating token)
  if (!rotate && hasValidExistingCode && existingDocActive && candidateTokens.length > 0) {
    for (const tokenToTry of candidateTokens) {
      let nextToken = generateSecretToken();
      if (nextToken === tokenToTry) {
        nextToken = generateSecretToken();
      }
      onBeforeCommit?.({
        code: normalizedCode,
        editToken: tokenToTry,
        pendingToken: nextToken,
      });

      const batch = writeBatch(db);
      batch.update(doc(db, 'sitterCodeLocks', normalizedCode), {
        prevSecretToken: tokenToTry,
        secretToken: nextToken,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'sitterCodes', normalizedCode), {
        snapshot: cleanSnapshot,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        return { code: normalizedCode, editToken: nextToken };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
          continue;
        }
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `sitterCodes/${normalizedCode}`
        );
      }
    }
  }

  // Case 2: Rotate away from an existing active code (atomically revoke old + create new)
  if (rotate && hasValidExistingCode && existingDocActive && candidateTokens.length > 0) {
    const newCode = await pickUnusedCritterCode();
    const newSecretToken = generateSecretToken();

    for (const tokenToTry of candidateTokens) {
      let revokeToken = generateSecretToken();
      if (revokeToken === tokenToTry) {
        revokeToken = generateSecretToken();
      }

      const batch = writeBatch(db);
      batch.update(doc(db, 'sitterCodeLocks', normalizedCode), {
        prevSecretToken: tokenToTry,
        secretToken: revokeToken,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'sitterCodes', normalizedCode), {
        snapshot: {
          pets: [],
          included: getDefaultIncludedSections(),
        },
        revoked: true,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'sitterCodeLocks', newCode), {
        code: newCode,
        secretToken: newSecretToken,
        prevSecretToken: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'sitterCodes', newCode), {
        code: newCode,
        snapshot: cleanSnapshot,
        revoked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        return { code: newCode, editToken: newSecretToken };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
          continue;
        }
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `sitterCodes/${newCode}`
        );
      }
    }
  }

  // Case 3: Create brand-new Critter Code + companion unreadable lock atomically
  // (Preserves normalizedCode if migrating an older non-Firestore code that isn't taken yet)
  const targetCode =
    !rotate && hasValidExistingCode && !existingDocActive
      ? normalizedCode
      : await pickUnusedCritterCode();
  const freshToken = generateSecretToken();

  const createBatch = writeBatch(db);
  createBatch.set(doc(db, 'sitterCodeLocks', targetCode), {
    code: targetCode,
    secretToken: freshToken,
    prevSecretToken: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  createBatch.set(doc(db, 'sitterCodes', targetCode), {
    code: targetCode,
    snapshot: cleanSnapshot,
    revoked: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await createBatch.commit();
    return { code: targetCode, editToken: freshToken };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `sitterCodes/${targetCode}`
    );
  }
}

export async function loadCritterCodeFromFirestore(
  rawCode: string
): Promise<SharedSnapshot | null> {
  const cleanCode = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (!VALID_CODE_RE.test(cleanCode)) {
    return null;
  }

  const cardPath = `sitterCodes/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'sitterCodes', cleanCode));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data?.revoked === true) return null;
    return sanitizeSnapshot(data?.snapshot);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, cardPath);
  }
}
