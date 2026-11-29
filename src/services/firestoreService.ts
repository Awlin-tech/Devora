import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  sanitizeInsightPayloadForBlueprint,
  sanitizeNotePayloadForBlueprint,
  type MarketSearchResult,
} from '../utils/grounding';
import type { ThemeMode } from '../utils/theme';

export interface FirestoreSavedInsight {
  id: string;
  uid: string;
  careerSlug: string;
  careerTitle: string;
  query: string;
  summary: string;
  sourceUrls: string[];
  sourceTitles: string[];
  createdAtMs: number;
}

export interface FirestoreBuildNote {
  id: string;
  uid: string;
  projectTitle: string;
  content: string;
  status: 'active' | 'archived';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FirestoreWorkspacePreference {
  uid: string;
  preferredTheme: ThemeMode;
  selectedCareerSlug: string;
  updatedAtMs: number;
}

function toMillis(value: unknown): number {
  if (!value) return Date.now();
  if (typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return Date.now();
}

export async function syncPrivateUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<void> {
  const safeEmail = params.email.trim().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)) return;
  const fallbackName = safeEmail.split('@')[0] || 'Student';
  const safeName = (params.displayName.trim() || fallbackName).slice(0, 120);
  const path = `users/${params.uid}/private/profile`;

  try {
    await setDoc(doc(db, 'users', params.uid, 'private', 'profile'), {
      uid: params.uid,
      email: safeEmail,
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getWorkspacePreferences(
  uid: string
): Promise<FirestoreWorkspacePreference | null> {
  const path = `users/${uid}/preferences/workspace`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'preferences', 'workspace'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid || uid),
      preferredTheme: data.preferredTheme === 'light' ? 'light' : 'dark',
      selectedCareerSlug: typeof data.selectedCareerSlug === 'string' ? data.selectedCareerSlug : '',
      updatedAtMs: toMillis(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncWorkspacePreferences(params: {
  uid: string;
  preferredTheme: ThemeMode;
  selectedCareerSlug?: string;
}): Promise<void> {
  const path = `users/${params.uid}/preferences/workspace`;
  const cleanSlug = (params.selectedCareerSlug || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);

  try {
    await setDoc(doc(db, 'users', params.uid, 'preferences', 'workspace'), {
      uid: params.uid,
      preferredTheme: params.preferredTheme,
      selectedCareerSlug: cleanSlug,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSavedMarketInsights(
  uid: string,
  onData: (insights: FirestoreSavedInsight[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/marketInsights`;
  const q = query(
    collection(db, 'users', uid, 'marketInsights'),
    where('uid', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FirestoreSavedInsight[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid || uid),
          careerSlug: String(data.careerSlug || ''),
          careerTitle: String(data.careerTitle || ''),
          query: String(data.query || ''),
          summary: String(data.summary || ''),
          sourceUrls: Array.isArray(data.sourceUrls) ? data.sourceUrls.map(String) : [],
          sourceTitles: Array.isArray(data.sourceTitles) ? data.sourceTitles.map(String) : [],
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export async function saveMarketInsightToFirestore(params: {
  uid: string;
  careerSlug: string;
  insight: MarketSearchResult;
}): Promise<string> {
  const path = `users/${params.uid}/marketInsights`;
  const payload = sanitizeInsightPayloadForBlueprint({
    uid: params.uid,
    careerSlug: params.careerSlug,
    careerTitle: params.insight.careerTitle,
    query: params.insight.query,
    summary: params.insight.summary,
    sources: params.insight.sources,
  });

  try {
    const ref = await addDoc(collection(db, 'users', params.uid, 'marketInsights'), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSavedMarketInsight(uid: string, insightId: string): Promise<void> {
  const path = `users/${uid}/marketInsights/${insightId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'marketInsights', insightId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeBuildNotes(
  uid: string,
  onData: (notes: FirestoreBuildNote[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/buildNotes`;
  const q = query(
    collection(db, 'users', uid, 'buildNotes'),
    where('uid', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const notes: FirestoreBuildNote[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid || uid),
          projectTitle: String(data.projectTitle || ''),
          content: String(data.content || ''),
          status: data.status === 'archived' ? 'archived' : 'active',
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      notes.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(notes);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export async function createBuildNote(params: {
  uid: string;
  projectTitle: string;
  content: string;
}): Promise<string> {
  const path = `users/${params.uid}/buildNotes`;
  const sanitized = sanitizeNotePayloadForBlueprint({
    projectTitle: params.projectTitle,
    content: params.content,
  });

  if (!sanitized.content) {
    throw new Error('Note content cannot be empty.');
  }

  try {
    const ref = await addDoc(collection(db, 'users', params.uid, 'buildNotes'), {
      uid: params.uid,
      projectTitle: sanitized.projectTitle,
      content: sanitized.content,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function archiveBuildNote(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/buildNotes/${noteId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'buildNotes', noteId), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBuildNote(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/buildNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'buildNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
