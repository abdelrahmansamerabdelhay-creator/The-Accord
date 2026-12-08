import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { AcceptanceFormInput, AcceptanceRecord, CharterData } from '../types/charter';
import {
  DEFAULT_CHARTER,
  buildAcceptancePayload,
  generateReceiptCode,
  sanitizeCharterForSave,
} from '../utils/contractLogic';

const CHARTERS_COLLECTION = 'charters';
const MAIN_CHARTER_ID = 'main';
const ACCEPTANCES_COLLECTION = 'acceptances';

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function fetchActiveCharter(): Promise<{
  charter: CharterData;
  isCustom: boolean;
}> {
  const path = `${CHARTERS_COLLECTION}/${MAIN_CHARTER_ID}`;
  try {
    const snap = await getDoc(doc(db, CHARTERS_COLLECTION, MAIN_CHARTER_ID));
    if (!snap.exists()) {
      return { charter: DEFAULT_CHARTER, isCustom: false };
    }
    const raw = snap.data();
    const charter: CharterData = {
      title: typeof raw.title === 'string' ? raw.title : DEFAULT_CHARTER.title,
      subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : DEFAULT_CHARTER.subtitle,
      preamble: typeof raw.preamble === 'string' ? raw.preamble : DEFAULT_CHARTER.preamble,
      privacyStatement:
        typeof raw.privacyStatement === 'string'
          ? raw.privacyStatement
          : DEFAULT_CHARTER.privacyStatement,
      version: typeof raw.version === 'string' ? raw.version : DEFAULT_CHARTER.version,
      welcomeMessage:
        typeof raw.welcomeMessage === 'string' ? raw.welcomeMessage : DEFAULT_CHARTER.welcomeMessage,
      inviteUrl:
        typeof raw.inviteUrl === 'string' && raw.inviteUrl.trim()
          ? raw.inviteUrl.trim()
          : DEFAULT_CHARTER.inviteUrl,
      rules: Array.isArray(raw.rules) && raw.rules.length > 0 ? raw.rules : DEFAULT_CHARTER.rules,
      updatedAt: raw.updatedAt ? toIsoString(raw.updatedAt) : undefined,
      updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    };
    return { charter, isCustom: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitAcceptance(
  input: AcceptanceFormInput,
  charterVersion: string,
  signerUid: string,
): Promise<AcceptanceRecord> {
  const receiptCode = generateReceiptCode();
  const acceptanceId = `acc_${Date.now()}_${receiptCode.slice(-6)}`;
  const path = `${ACCEPTANCES_COLLECTION}/${acceptanceId}`;
  const payload = buildAcceptancePayload(input, charterVersion, signerUid, receiptCode);

  try {
    await setDoc(doc(db, ACCEPTANCES_COLLECTION, acceptanceId), {
      ...payload,
      acceptedAt: serverTimestamp(),
    });
    return {
      id: acceptanceId,
      ...payload,
      acceptedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveCharter(charter: CharterData, adminUid: string): Promise<CharterData> {
  const path = `${CHARTERS_COLLECTION}/${MAIN_CHARTER_ID}`;
  const sanitized = sanitizeCharterForSave(charter, adminUid);
  try {
    await setDoc(doc(db, CHARTERS_COLLECTION, MAIN_CHARTER_ID), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    return {
      ...sanitized,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAcceptances(limitCount = 50): Promise<AcceptanceRecord[]> {
  const path = ACCEPTANCES_COLLECTION;
  try {
    const q = query(
      collection(db, ACCEPTANCES_COLLECTION),
      orderBy('acceptedAt', 'desc'),
      limit(limitCount),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        memberName: typeof data.memberName === 'string' ? data.memberName : 'Unknown Member',
        memberNote: typeof data.memberNote === 'string' ? data.memberNote : '',
        charterVersion: typeof data.charterVersion === 'string' ? data.charterVersion : '2026.1',
        acknowledgedAll: Boolean(data.acknowledgedAll),
        receiptCode: typeof data.receiptCode === 'string' ? data.receiptCode : item.id,
        signerUid: typeof data.signerUid === 'string' ? data.signerUid : 'visitor',
        acceptedAt: toIsoString(data.acceptedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAcceptance(acceptanceId: string): Promise<void> {
  const path = `${ACCEPTANCES_COLLECTION}/${acceptanceId}`;
  try {
    await deleteDoc(doc(db, ACCEPTANCES_COLLECTION, acceptanceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
