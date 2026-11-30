import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CuratorProfileData, DEFAULT_CURATOR_PROFILE } from '../data/portfolioData';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  isImageType,
  PortfolioReviewRecord,
  ReviewAuthorRole,
  SectionNoteRecord,
  UploadedDocumentRecord,
} from './portfolioStorage';

const CHUNK_CHAR_SIZE = 420_000; // Safely below Firestore 650,000 rule bound & 1MB doc cap
const MAX_CHUNKS = 20; // Up to ~6MB binary payload per file

function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

function clip(value: string, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, b64] = dataUrl.split(',');
    if (!b64) return null;
    const match = header.match(/data:([^;]+);base64/i);
    return base64ToBlob(b64, match?.[1] || 'image/jpeg');
  } catch {
    return null;
  }
}

async function compressImageBlob(
  blob: Blob,
  maxDim: number,
  maxBytes: number,
  quality = 0.82
): Promise<Blob> {
  if (blob.size <= maxBytes) return blob;
  try {
    const url = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    URL.revokeObjectURL(url);

    let { naturalWidth: w, naturalHeight: h } = img;
    if (w > maxDim || h > maxDim) {
      const ratio = Math.min(maxDim / w, maxDim / h);
      w = Math.max(1, Math.round(w * ratio));
      h = Math.max(1, Math.round(h * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;
    ctx.drawImage(img, 0, 0, w, h);

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
    );
    return compressed && compressed.size < blob.size ? compressed : blob;
  } catch {
    return blob;
  }
}

/* =========================== PUBLIC CLOUD READS =========================== */

export interface CloudPortfolioSnapshot {
  hasCloudData: boolean;
  profile: CuratorProfileData | null;
  customPhotoBlob: Blob | null;
  notes: SectionNoteRecord[];
  reviews: PortfolioReviewRecord[];
  documents: UploadedDocumentRecord[];
}

export async function fetchPublicCloudPortfolio(
  onProgress?: (percent: number) => void
): Promise<CloudPortfolioSnapshot> {
  onProgress?.(15);

  // 1. Public Profile (singleton 'main')
  let cloudProfile: CuratorProfileData | null = null;
  let customPhotoBlob: Blob | null = null;
  try {
    const profSnap = await getDoc(doc(db, 'portfolioProfile', 'main'));
    if (profSnap.exists()) {
      const d = profSnap.data();
      const combinedEducation = `${String(d.university || '')}${String(d.specialty || '')}`.trim();
      cloudProfile = {
        fullName: String(d.fullName || DEFAULT_CURATOR_PROFILE.fullName),
        contestTitle: String(d.contestTitle || DEFAULT_CURATOR_PROFILE.contestTitle),
        groupName: String(d.groupName || DEFAULT_CURATOR_PROFILE.groupName),
        education: combinedEducation || DEFAULT_CURATOR_PROFILE.education,
        teachingExperience: String(
          d.teachingExperience || DEFAULT_CURATOR_PROFILE.teachingExperience
        ),
        curatorialExperience: String(
          d.curatorialExperience || DEFAULT_CURATOR_PROFILE.curatorialExperience
        ),
        values:
          Array.isArray(d.values) && d.values.length > 0
            ? d.values.map((v: unknown) => String(v))
            : DEFAULT_CURATOR_PROFILE.values,
      };
      if (typeof d.customPhotoDataUrl === 'string' && d.customPhotoDataUrl.startsWith('data:')) {
        customPhotoBlob = dataUrlToBlob(d.customPhotoDataUrl);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'portfolioProfile/main');
  }

  onProgress?.(35);

  // 2. Public Notes (explicit visibility filter matching Pillar 8 list rule)
  const notes: SectionNoteRecord[] = [];
  try {
    const notesQuery = query(
      collection(db, 'portfolioNotes'),
      where('visibility', '==', 'public')
    );
    const notesSnap = await getDocs(notesQuery);
    notesSnap.forEach((snap) => {
      const d = snap.data();
      notes.push({
        id: snap.id,
        sectionId: Number(d.sectionId) || 1,
        title: String(d.title || ''),
        content: String(d.content || ''),
        order: Number(d.order) || 0,
        createdAt: timestampToMs(d.createdAt),
      });
    });
    notes.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'portfolioNotes');
  }

  onProgress?.(50);

  // 3. Public Reviews (Book of Gratitude)
  const reviews: PortfolioReviewRecord[] = [];
  try {
    const reviewsQuery = query(
      collection(db, 'portfolioReviews'),
      where('visibility', '==', 'public')
    );
    const revSnap = await getDocs(reviewsQuery);
    revSnap.forEach((snap) => {
      const d = snap.data();
      const rawRole = String(d.authorRole || 'student');
      const authorRole: ReviewAuthorRole =
        rawRole === 'parent' || rawRole === 'colleague' ? rawRole : 'student';
      reviews.push({
        id: snap.id,
        authorName: String(d.authorName || ''),
        authorRole,
        authorMeta: String(d.authorMeta || ''),
        message: String(d.message || ''),
        dateLabel: String(d.dateLabel || ''),
        createdAt: timestampToMs(d.createdAt),
      });
    });
    reviews.sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'portfolioReviews');
  }

  onProgress?.(65);

  // 4. Public Documents + Chunks reassembly
  const documents: UploadedDocumentRecord[] = [];
  try {
    const docsQuery = query(
      collection(db, 'portfolioDocuments'),
      where('visibility', '==', 'public')
    );
    const docsSnap = await getDocs(docsQuery);
    const metaList = docsSnap.docs;

    for (let i = 0; i < metaList.length; i += 1) {
      const docSnap = metaList[i];
      const d = docSnap.data();
      const chunksPath = `portfolioDocuments/${docSnap.id}/chunks`;
      const chunksQuery = query(
        collection(db, chunksPath),
        where('visibility', '==', 'public')
      );
      const chunksSnap = await getDocs(chunksQuery);
      const slices: { index: number; data: string }[] = [];
      chunksSnap.forEach((c) => {
        const cd = c.data();
        slices.push({
          index: Number(cd.index) || 0,
          data: String(cd.data || ''),
        });
      });
      slices.sort((a, b) => a.index - b.index);
      const combinedBase64 = slices.map((s) => s.data).join('');
      if (!combinedBase64) continue;

      const fileType = String(d.fileType || 'application/octet-stream');
      const blob = base64ToBlob(combinedBase64, fileType);

      documents.push({
        id: docSnap.id,
        sectionId: Number(d.sectionId) || 1,
        title: String(d.title || d.fileName || ''),
        description: String(d.description || ''),
        dateLabel: String(d.dateLabel || ''),
        fileName: String(d.fileName || 'file'),
        fileType,
        fileSize: blob.size || Number(d.fileSize) || 0,
        blob,
        createdAt: timestampToMs(d.createdAt),
        order: Number(d.order) || 0,
      });

      onProgress?.(65 + Math.round(((i + 1) / Math.max(1, metaList.length)) * 30));
    }

    documents.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'portfolioDocuments');
  }

  onProgress?.(100);

  return {
    hasCloudData:
      Boolean(cloudProfile) || notes.length > 0 || reviews.length > 0 || documents.length > 0,
    profile: cloudProfile,
    customPhotoBlob,
    notes,
    reviews,
    documents,
  };
}

/* =========================== ADMIN CLOUD WRITES =========================== */

function requireAdminUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Для записи в облако необходимо войти через Google.');
  return uid;
}

export async function syncProfileToCloud(
  profile: CuratorProfileData,
  customPhotoBlob: Blob | null
): Promise<void> {
  const authorUid = requireAdminUid();
  const path = 'portfolioProfile/main';

  let customPhotoDataUrl: string | undefined;
  if (customPhotoBlob) {
    const compact = await compressImageBlob(customPhotoBlob, 900, 320_000, 0.8);
    const b64 = await blobToBase64(compact);
    const candidate = `data:${compact.type || 'image/jpeg'};base64,${b64}`;
    if (candidate.length <= 490_000) {
      customPhotoDataUrl = candidate;
    }
  }

  const values = (profile.values.length > 0 ? profile.values : DEFAULT_CURATOR_PROFILE.values)
    .slice(0, 10)
    .map((v) => clip(v, 80))
    .filter(Boolean);

  const rawEdu = (profile.education || '').trim();
  const eduPart1 = rawEdu.slice(0, 200);
  const eduPart2 = rawEdu.slice(200, 400);

  const payload: Record<string, unknown> = {
    fullName: clip(profile.fullName || DEFAULT_CURATOR_PROFILE.fullName, 160),
    contestTitle: clip(profile.contestTitle || DEFAULT_CURATOR_PROFILE.contestTitle, 160),
    groupName: clip(profile.groupName || DEFAULT_CURATOR_PROFILE.groupName, 60),
    university: eduPart1,
    specialty: eduPart2,
    teachingExperience: clip(profile.teachingExperience, 80),
    curatorialExperience: clip(profile.curatorialExperience, 80),
    values: values.length > 0 ? values : DEFAULT_CURATOR_PROFILE.values,
    visibility: 'public',
    authorUid,
    updatedAt: serverTimestamp(),
  };

  if (customPhotoDataUrl) {
    payload.customPhotoDataUrl = customPhotoDataUrl;
  }

  try {
    await setDoc(doc(db, 'portfolioProfile', 'main'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncNoteToCloud(note: SectionNoteRecord): Promise<void> {
  const authorUid = requireAdminUid();
  const id = sanitizeId(note.id);
  const path = `portfolioNotes/${id}`;
  const ref = doc(db, 'portfolioNotes', id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        sectionId: Math.min(15, Math.max(1, Number(note.sectionId) || 1)),
        title: clip(note.title || 'Текстовый блок', 200),
        content: clip(note.content, 15000),
        order: Math.min(10000, Math.max(0, Number(note.order) || 0)),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        sectionId: Math.min(15, Math.max(1, Number(note.sectionId) || 1)),
        title: clip(note.title || 'Текстовый блок', 200),
        content: clip(note.content, 15000),
        order: Math.min(10000, Math.max(0, Number(note.order) || 0)),
        visibility: 'public',
        authorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteNoteFromCloud(id: string): Promise<void> {
  requireAdminUid();
  const safeId = sanitizeId(id);
  const path = `portfolioNotes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'portfolioNotes', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncReviewToCloud(review: PortfolioReviewRecord): Promise<void> {
  const authorUid = requireAdminUid();
  const id = sanitizeId(review.id);
  const path = `portfolioReviews/${id}`;
  const ref = doc(db, 'portfolioReviews', id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        authorName: clip(review.authorName || 'Автор', 140),
        authorRole: review.authorRole,
        authorMeta: clip(review.authorMeta, 160),
        message: clip(review.message || ' ', 3000),
        dateLabel: clip(review.dateLabel, 40),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        authorName: clip(review.authorName || 'Автор', 140),
        authorRole: review.authorRole,
        authorMeta: clip(review.authorMeta, 160),
        message: clip(review.message || ' ', 3000),
        dateLabel: clip(review.dateLabel, 40),
        visibility: 'public',
        authorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteReviewFromCloud(id: string): Promise<void> {
  requireAdminUid();
  const safeId = sanitizeId(id);
  const path = `portfolioReviews/${safeId}`;
  try {
    await deleteDoc(doc(db, 'portfolioReviews', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncDocumentToCloud(
  record: UploadedDocumentRecord,
  metadataOnly = false
): Promise<void> {
  const authorUid = requireAdminUid();
  const id = sanitizeId(record.id);
  const path = `portfolioDocuments/${id}`;
  const ref = doc(db, 'portfolioDocuments', id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists() && metadataOnly) {
      await updateDoc(ref, {
        sectionId: Math.min(15, Math.max(1, Number(record.sectionId) || 1)),
        title: clip(record.title || record.fileName, 240),
        description: clip(record.description, 2000),
        dateLabel: clip(record.dateLabel, 60),
        order: Math.min(10000, Math.max(0, Number(record.order) || 0)),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    if (existingSnap.exists()) {
      // Metadata already exists with chunks; update metadata cleanly
      await updateDoc(ref, {
        sectionId: Math.min(15, Math.max(1, Number(record.sectionId) || 1)),
        title: clip(record.title || record.fileName, 240),
        description: clip(record.description, 2000),
        dateLabel: clip(record.dateLabel, 60),
        order: Math.min(10000, Math.max(0, Number(record.order) || 0)),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    // Prepare binary payload (compress large images gracefully so phones load fast)
    let uploadBlob = record.blob;
    let uploadType = record.fileType || 'application/octet-stream';
    if (isImageType(uploadType, record.fileName)) {
      uploadBlob = await compressImageBlob(record.blob, 1800, 480_000, 0.84);
      uploadType = uploadBlob.type || uploadType;
    }

    const base64 = await blobToBase64(uploadBlob);
    const chunks: string[] = [];
    for (let offset = 0; offset < base64.length; offset += CHUNK_CHAR_SIZE) {
      chunks.push(base64.slice(offset, offset + CHUNK_CHAR_SIZE));
    }

    if (chunks.length === 0 || chunks.length > MAX_CHUNKS) {
      throw new Error(
        `Файл «${record.fileName}» превышает облачный лимит (~6 МБ). Сожмите файл или используйте меньший размер.`
      );
    }

    // Atomic batch: creates parent doc + all binary chunks together (satisfies Pillar 7 existsAfter)
    const batch = writeBatch(db);
    batch.set(ref, {
      sectionId: Math.min(15, Math.max(1, Number(record.sectionId) || 1)),
      title: clip(record.title || record.fileName, 240),
      description: clip(record.description, 2000),
      dateLabel: clip(record.dateLabel, 60),
      fileName: clip(record.fileName || 'file', 240),
      fileType: clip(uploadType, 120),
      fileSize: Math.min(10_485_760, Math.max(0, uploadBlob.size)),
      order: Math.min(10000, Math.max(0, Number(record.order) || 0)),
      chunkCount: chunks.length,
      visibility: 'public',
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    chunks.forEach((slice, index) => {
      const chunkRef = doc(db, `portfolioDocuments/${id}/chunks`, `chunk_${index}`);
      batch.set(chunkRef, {
        index,
        data: slice,
        visibility: 'public',
        authorUid,
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDocumentFromCloud(id: string): Promise<void> {
  requireAdminUid();
  const safeId = sanitizeId(id);
  const path = `portfolioDocuments/${safeId}`;
  try {
    const chunksSnap = await getDocs(
      query(
        collection(db, `portfolioDocuments/${safeId}/chunks`),
        where('visibility', '==', 'public')
      )
    );
    const batch = writeBatch(db);
    chunksSnap.forEach((c) => batch.delete(c.ref));
    batch.delete(doc(db, 'portfolioDocuments', safeId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function publishAllLocalToCloud(
  payload: {
    profile: CuratorProfileData;
    customPhotoBlob: Blob | null;
    notes: SectionNoteRecord[];
    reviews: PortfolioReviewRecord[];
    documents: UploadedDocumentRecord[];
  },
  onProgress?: (percent: number) => void
): Promise<{ syncedDocs: number; skippedDocs: number }> {
  const totalSteps =
    1 + payload.notes.length + payload.reviews.length + payload.documents.length;
  let done = 0;
  const tick = () => {
    done += 1;
    onProgress?.(Math.min(98, Math.round((done / Math.max(1, totalSteps)) * 95)));
  };

  await syncProfileToCloud(payload.profile, payload.customPhotoBlob);
  tick();

  for (const note of payload.notes) {
    await syncNoteToCloud(note);
    tick();
  }

  for (const review of payload.reviews) {
    await syncReviewToCloud(review);
    tick();
  }

  let syncedDocs = 0;
  let skippedDocs = 0;
  for (const docRec of payload.documents) {
    try {
      await syncDocumentToCloud(docRec);
      syncedDocs += 1;
    } catch {
      skippedDocs += 1;
    }
    tick();
  }

  onProgress?.(100);
  return { syncedDocs, skippedDocs };
}
