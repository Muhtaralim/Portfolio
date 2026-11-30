import { CuratorProfileData, DEFAULT_CURATOR_PROFILE } from '../data/portfolioData';

export interface UploadedDocumentRecord {
  id: string;
  sectionId: number;
  title: string;
  description: string;
  dateLabel: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  blob: Blob;
  createdAt: number;
  order: number;
}

export interface SectionNoteRecord {
  id: string;
  sectionId: number;
  title: string;
  content: string;
  createdAt: number;
  order: number;
}

export type ReviewAuthorRole = 'student' | 'parent' | 'colleague';

export interface PortfolioReviewRecord {
  id: string;
  authorName: string;
  authorRole: ReviewAuthorRole;
  authorMeta: string;
  message: string;
  dateLabel: string;
  createdAt: number;
}

interface StoredMetaRecord {
  key: string;
  value: unknown;
}

const DB_NAME = 'curator_portfolio_2026_db';
const DB_VERSION = 2;
const STORE_DOCS = 'documents';
const STORE_NOTES = 'notes';
const STORE_REVIEWS = 'reviews';
const STORE_META = 'meta';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        const docStore = db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
        docStore.createIndex('sectionId', 'sectionId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        const noteStore = db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
        noteStore.createIndex('sectionId', 'sectionId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_REVIEWS)) {
        db.createObjectStore(STORE_REVIEWS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/* ----------------------------- Documents CRUD ----------------------------- */

export async function getAllDocuments(): Promise<UploadedDocumentRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readonly');
    const req = tx.objectStore(STORE_DOCS).getAll();
    req.onsuccess = () => {
      const rows = (req.result as UploadedDocumentRecord[]) || [];
      rows.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function addDocumentFiles(
  sectionId: number,
  files: File[],
  startingOrder: number,
  onProgress?: (percent: number) => void
): Promise<UploadedDocumentRecord[]> {
  const db = await openDB();
  const created: UploadedDocumentRecord[] = [];
  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  onProgress?.(12);

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    const total = Math.max(1, files.length);
    let completed = 0;

    files.forEach((file, idx) => {
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const record: UploadedDocumentRecord = {
        id: generateId('doc'),
        sectionId,
        title: cleanName || file.name,
        description: '',
        dateLabel: todayLabel,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        blob: file,
        createdAt: Date.now() + idx,
        order: startingOrder + idx,
      };
      created.push(record);
      const req = store.put(record);
      req.onsuccess = () => {
        completed += 1;
        const pct = Math.min(96, 12 + Math.round((completed / total) * 84));
        onProgress?.(pct);
      };
    });

    tx.oncomplete = () => {
      onProgress?.(100);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });

  return created;
}

export async function updateDocumentRecord(record: UploadedDocumentRecord): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    tx.objectStore(STORE_DOCS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    tx.objectStore(STORE_DOCS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ------------------------------- Notes CRUD ------------------------------- */

export async function getAllNotes(): Promise<SectionNoteRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTES, 'readonly');
    const req = tx.objectStore(STORE_NOTES).getAll();
    req.onsuccess = () => {
      const rows = (req.result as SectionNoteRecord[]) || [];
      rows.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveNoteRecord(
  note: Omit<SectionNoteRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: number }
): Promise<SectionNoteRecord> {
  const db = await openDB();
  const full: SectionNoteRecord = {
    id: note.id || generateId('note'),
    sectionId: note.sectionId,
    title: note.title,
    content: note.content,
    createdAt: note.createdAt || Date.now(),
    order: note.order,
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NOTES, 'readwrite');
    tx.objectStore(STORE_NOTES).put(full);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return full;
}

export async function deleteNoteRecord(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NOTES, 'readwrite');
    tx.objectStore(STORE_NOTES).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ---------------------------- Profile & Photo ----------------------------- */

export async function getSavedProfile(): Promise<{
  profile: CuratorProfileData;
  customPhotoBlob: Blob | null;
}> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const store = tx.objectStore(STORE_META);
    const reqProfile = store.get('profile');
    const reqPhoto = store.get('customPhoto');

    tx.oncomplete = () => {
      const profRec = reqProfile.result as StoredMetaRecord | undefined;
      const photoRec = reqPhoto.result as StoredMetaRecord | undefined;
      resolve({
        profile: profRec?.value
          ? { ...DEFAULT_CURATOR_PROFILE, ...(profRec.value as Partial<CuratorProfileData>) }
          : DEFAULT_CURATOR_PROFILE,
        customPhotoBlob: (photoRec?.value as Blob) || null,
      });
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveProfileData(profile: CuratorProfileData): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key: 'profile', value: profile });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveCustomPhoto(blob: Blob | null): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    const store = tx.objectStore(STORE_META);
    if (blob) {
      store.put({ key: 'customPhoto', value: blob });
    } else {
      store.delete('customPhoto');
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ------------------------- Portable Backup Export/Import ------------------ */

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function exportPortfolioBackup(
  onProgress?: (percent: number) => void
): Promise<Blob> {
  onProgress?.(10);
  const [docs, notes, { profile, customPhotoBlob }] = await Promise.all([
    getAllDocuments(),
    getAllNotes(),
    getSavedProfile(),
  ]);
  onProgress?.(25);

  const totalDocs = Math.max(1, docs.length);
  const serializedDocs = [];
  for (let i = 0; i < docs.length; i += 1) {
    const d = docs[i];
    serializedDocs.push({
      id: d.id,
      sectionId: d.sectionId,
      title: d.title,
      description: d.description,
      dateLabel: d.dateLabel,
      fileName: d.fileName,
      fileType: d.fileType,
      fileSize: d.fileSize,
      createdAt: d.createdAt,
      order: d.order,
      dataUrl: await blobToBase64(d.blob),
    });
    onProgress?.(Math.min(88, 25 + Math.round(((i + 1) / totalDocs) * 63)));
  }

  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    customPhotoDataUrl: customPhotoBlob ? await blobToBase64(customPhotoBlob) : null,
    notes,
    documents: serializedDocs,
  };

  onProgress?.(100);
  return new Blob([JSON.stringify(payload)], { type: 'application/json' });
}

export async function importPortfolioBackup(
  file: File,
  onProgress?: (percent: number) => void
): Promise<void> {
  onProgress?.(10);
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Некорректный формат резервной копии');
  }

  onProgress?.(20);
  const db = await openDB();

  const docsToRestore: UploadedDocumentRecord[] = [];
  if (Array.isArray(parsed.documents)) {
    const total = Math.max(1, parsed.documents.length);
    for (let i = 0; i < parsed.documents.length; i += 1) {
      const item = parsed.documents[i];
      if (typeof item.dataUrl === 'string') {
        const blob = await dataUrlToBlob(item.dataUrl);
        docsToRestore.push({
          id: String(item.id || generateId('doc')),
          sectionId: Number(item.sectionId) || 1,
          title: String(item.title || item.fileName || 'Документ'),
          description: String(item.description || ''),
          dateLabel: String(item.dateLabel || ''),
          fileName: String(item.fileName || 'file'),
          fileType: String(item.fileType || blob.type || 'application/octet-stream'),
          fileSize: Number(item.fileSize || blob.size),
          blob,
          createdAt: Number(item.createdAt || Date.now()),
          order: Number(item.order || 0),
        });
      }
      onProgress?.(Math.min(78, 20 + Math.round(((i + 1) / total) * 58)));
    }
  }

  let restoredPhoto: Blob | null = null;
  if (typeof parsed.customPhotoDataUrl === 'string' && parsed.customPhotoDataUrl) {
    restoredPhoto = await dataUrlToBlob(parsed.customPhotoDataUrl);
  }

  onProgress?.(85);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_DOCS, STORE_NOTES, STORE_META], 'readwrite');
    const docStore = tx.objectStore(STORE_DOCS);
    const noteStore = tx.objectStore(STORE_NOTES);
    const metaStore = tx.objectStore(STORE_META);

    docStore.clear();
    noteStore.clear();

    docsToRestore.forEach((doc) => docStore.put(doc));

    if (Array.isArray(parsed.notes)) {
      parsed.notes.forEach((note: SectionNoteRecord) => {
        noteStore.put({
          id: String(note.id || generateId('note')),
          sectionId: Number(note.sectionId) || 1,
          title: String(note.title || ''),
          content: String(note.content || ''),
          createdAt: Number(note.createdAt || Date.now()),
          order: Number(note.order || 0),
        });
      });
    }

    if (parsed.profile) {
      metaStore.put({ key: 'profile', value: parsed.profile });
    }
    if (restoredPhoto) {
      metaStore.put({ key: 'customPhoto', value: restoredPhoto });
    }

    tx.oncomplete = () => {
      onProgress?.(100);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

/* ----------------------------- Reviews CRUD ------------------------------- */

export async function getAllReviews(): Promise<PortfolioReviewRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REVIEWS, 'readonly');
    const req = tx.objectStore(STORE_REVIEWS).getAll();
    req.onsuccess = () => {
      const rows = (req.result as PortfolioReviewRecord[]) || [];
      rows.sort((a, b) => b.createdAt - a.createdAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveReviewRecord(
  input: Omit<PortfolioReviewRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: number }
): Promise<PortfolioReviewRecord> {
  const db = await openDB();
  const record: PortfolioReviewRecord = {
    id: input.id || generateId('rev'),
    authorName: input.authorName,
    authorRole: input.authorRole,
    authorMeta: input.authorMeta,
    message: input.message,
    dateLabel: input.dateLabel,
    createdAt: input.createdAt ?? Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_REVIEWS, 'readwrite');
    tx.objectStore(STORE_REVIEWS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return record;
}

export async function deleteReviewRecord(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REVIEWS, 'readwrite');
    tx.objectStore(STORE_REVIEWS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function cacheCloudRecordsLocally(payload: {
  documents?: UploadedDocumentRecord[];
  notes?: SectionNoteRecord[];
  reviews?: PortfolioReviewRecord[];
}): Promise<void> {
  const db = await openDB();
  const stores: string[] = [];
  if (payload.documents?.length) stores.push(STORE_DOCS);
  if (payload.notes?.length) stores.push(STORE_NOTES);
  if (payload.reviews?.length) stores.push(STORE_REVIEWS);
  if (stores.length === 0) return;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    if (payload.documents?.length) {
      const s = tx.objectStore(STORE_DOCS);
      payload.documents.forEach((doc) => s.put(doc));
    }
    if (payload.notes?.length) {
      const s = tx.objectStore(STORE_NOTES);
      payload.notes.forEach((n) => s.put(n));
    }
    if (payload.reviews?.length) {
      const s = tx.objectStore(STORE_REVIEWS);
      payload.reviews.forEach((r) => s.put(r));
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function isImageType(fileType: string, fileName: string): boolean {
  if (fileType.startsWith('image/')) return true;
  return /\.(jpg|jpeg|png|webp|gif|bmp|svg)$/i.test(fileName);
}

export function isPdfType(fileType: string, fileName: string): boolean {
  return fileType === 'application/pdf' || /\.pdf$/i.test(fileName);
}

export function isVideoType(fileType: string, fileName: string): boolean {
  return fileType.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(fileName);
}

export function getFileExtensionLabel(fileName: string): string {
  const match = fileName.match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toUpperCase() : 'ФАЙЛ';
}

/* --------------------- Browser Persistent Storage & UI State -------------- */

const UI_STATE_KEY = 'curator_portfolio_2026_ui_state';

export interface StoredUiSessionState {
  isEditMode?: boolean;
  lastSavedAt?: string | null;
  theme?: 'light' | 'dark';
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
  return false;
}

export function loadUiSessionState(): StoredUiSessionState {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(UI_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredUiSessionState;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUiSessionState(partial: StoredUiSessionState): void {
  try {
    if (typeof window === 'undefined') return;
    const current = loadUiSessionState();
    window.localStorage.setItem(UI_STATE_KEY, JSON.stringify({ ...current, ...partial }));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

