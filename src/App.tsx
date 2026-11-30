import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CuratorProfileData,
  DEFAULT_CURATOR_PROFILE,
  PORTFOLIO_SECTIONS,
} from './data/portfolioData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  isBootstrappedAdmin,
  signInWithGoogleAdmin,
  signOutFirebase,
} from './firebase';
import { AppLang, loadSavedLang, saveLang, UI_TEXT } from './lib/i18n';
import {
  addDocumentFiles,
  cacheCloudRecordsLocally,
  deleteDocumentRecord,
  deleteNoteRecord,
  deleteReviewRecord,
  exportPortfolioBackup,
  getAllDocuments,
  getAllNotes,
  getAllReviews,
  getSavedProfile,
  importPortfolioBackup,
  loadUiSessionState,
  PortfolioReviewRecord,
  requestPersistentStorage,
  ReviewAuthorRole,
  saveCustomPhoto,
  saveNoteRecord,
  saveProfileData,
  saveReviewRecord,
  saveUiSessionState,
  SectionNoteRecord,
  updateDocumentRecord,
  UploadedDocumentRecord,
} from './lib/portfolioStorage';
import {
  deleteDocumentFromCloud,
  deleteNoteFromCloud,
  deleteReviewFromCloud,
  fetchPublicCloudPortfolio,
  publishAllLocalToCloud,
  syncDocumentToCloud,
  syncNoteToCloud,
  syncProfileToCloud,
  syncReviewToCloud,
} from './lib/cloudSync';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { AnimatedBackdrop } from './components/AnimatedBackdrop';
import { AppPage, Header } from './components/Header';
import { HeroCover } from './components/HeroCover';
import { ContentsGrid } from './components/ContentsGrid';
import { PortfolioWorkspace } from './components/PortfolioWorkspace';
import { AwardsGalleryPage } from './components/AwardsGalleryPage';
import { ReviewsBookPage } from './components/ReviewsBookPage';
import { FullPortfolioPrintModal } from './components/FullPortfolioPrintModal';
import { Footer } from './components/Footer';
import { EditPasswordModal } from './components/EditPasswordModal';
import { QrCodeModal } from './components/QrCodeModal';

const EDIT_SESSION_KEY = 'portfolio_2026_edit_unlocked';

export interface SaveSyncState {
  status: 'ready' | 'saving' | 'saved' | 'error';
  lastSavedAt: string | null;
  detail: string;
  progress: number;
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function parseHashRoute(): { page: AppPage; sectionId: number } {
  if (typeof window === 'undefined') return { page: 'cover', sectionId: 1 };
  const hash = window.location.hash;
  if (hash === '#contents') {
    return { page: 'contents', sectionId: 1 };
  }
  if (hash === '#awards') {
    return { page: 'awards', sectionId: 1 };
  }
  if (hash === '#reviews') {
    return { page: 'reviews', sectionId: 1 };
  }
  const match = hash.match(/^#section-(\d+)$/);
  if (match) {
    const parsed = Number(match[1]);
    if (parsed >= 1 && parsed <= PORTFOLIO_SECTIONS.length) {
      return { page: 'section', sectionId: parsed };
    }
  }
  return { page: 'cover', sectionId: 1 };
}

function mergeById<T extends { id: string }>(localItems: T[], cloudItems: T[]): T[] {
  const map = new Map<string, T>();
  localItems.forEach((item) => map.set(item.id, item));
  cloudItems.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

export default function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [initialRoute] = useState(parseHashRoute);
  const [page, setPage] = useState<AppPage>(initialRoute.page);
  const [activeSectionId, setActiveSectionId] = useState<number>(initialRoute.sectionId);
  const [lang, setLang] = useState<AppLang>(loadSavedLang);

  const [isEditMode, setIsEditMode] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.sessionStorage.getItem(EDIT_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [fullPrintOpen, setFullPrintOpen] = useState(false);

  // Firebase Auth state for Cloud Sync
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const isCloudAdmin = isBootstrappedAdmin(firebaseUser);

  // Real-time autosave & cloud sync status
  const [saveSync, setSaveSync] = useState<SaveSyncState>(() => {
    const saved = loadUiSessionState();
    return {
      status: saved.lastSavedAt ? 'saved' : 'ready',
      lastSavedAt: saved.lastSavedAt ?? null,
      detail: 'Хранилище подключено',
      progress: 0,
    };
  });

  // Real user-managed persistent state (IndexedDB + Firestore Cloud Sync)
  const [profile, setProfile] = useState<CuratorProfileData>(DEFAULT_CURATOR_PROFILE);
  const [customPhotoBlob, setCustomPhotoBlob] = useState<Blob | null>(null);
  const [documents, setDocuments] = useState<UploadedDocumentRecord[]>([]);
  const [notes, setNotes] = useState<SectionNoteRecord[]>([]);
  const [reviews, setReviews] = useState<PortfolioReviewRecord[]>([]);
  const [pendingViewerDocId, setPendingViewerDocId] = useState<string | null>(null);

  const showCloudNotice = useCallback((msg: string) => {
    setCloudNotice(msg);
    window.setTimeout(() => {
      setCloudNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const handleChangeLang = useCallback((next: AppLang) => {
    setLang(next);
    saveLang(next);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    try {
      if (isEditMode) {
        window.sessionStorage.setItem(EDIT_SESSION_KEY, '1');
      } else {
        window.sessionStorage.removeItem(EDIT_SESSION_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [isEditMode]);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // Warn only if user tries to close the tab while a storage/cloud write is mid-flight
  useEffect(() => {
    if (saveSync.status !== 'saving') return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveSync.status]);

  const trackSync = useCallback(
    async <T,>(
      actionLabel: string,
      task: (reportProgress: (pct: number) => void) => Promise<T>
    ): Promise<T> => {
      let active = true;
      setSaveSync((prev) => ({
        ...prev,
        status: 'saving',
        detail: actionLabel,
        progress: 14,
      }));

      const tickTimer = window.setInterval(() => {
        if (!active) return;
        setSaveSync((prev) => {
          if (prev.status !== 'saving') return prev;
          const remaining = 88 - prev.progress;
          if (remaining <= 1) return prev;
          const step = Math.max(2, Math.round(remaining * 0.28));
          return { ...prev, progress: Math.min(88, prev.progress + step) };
        });
      }, 90);

      const reportProgress = (pct: number) => {
        if (!active) return;
        const clamped = Math.max(5, Math.min(99, Math.round(pct)));
        setSaveSync((prev) =>
          prev.status === 'saving' ? { ...prev, progress: Math.max(prev.progress, clamped) } : prev
        );
      };

      try {
        const result = await task(reportProgress);
        active = false;
        window.clearInterval(tickTimer);

        setSaveSync((prev) => ({ ...prev, status: 'saving', progress: 100 }));
        await new Promise((resolve) => window.setTimeout(resolve, 240));

        const savedAt = formatCurrentTime();
        saveUiSessionState({ lastSavedAt: savedAt });
        setSaveSync({
          status: 'saved',
          lastSavedAt: savedAt,
          detail: actionLabel,
          progress: 100,
        });
        return result;
      } catch (err) {
        active = false;
        window.clearInterval(tickTimer);
        setSaveSync((prev) => ({
          ...prev,
          status: 'error',
          detail: 'Ошибка сохранения',
          progress: 0,
        }));
        throw err;
      }
    },
    []
  );

  const loadAllFromStorage = useCallback(async () => {
    setSaveSync((prev) => ({
      ...prev,
      status: 'saving',
      detail: 'Загрузка портфолио',
      progress: 24,
    }));

    let localDocs: UploadedDocumentRecord[] = [];
    let localNotes: SectionNoteRecord[] = [];
    let localReviews: PortfolioReviewRecord[] = [];
    let localProfile: CuratorProfileData = DEFAULT_CURATOR_PROFILE;
    let localPhoto: Blob | null = null;

    try {
      const [docs, savedNotes, savedReviews, savedProf] = await Promise.all([
        getAllDocuments(),
        getAllNotes(),
        getAllReviews(),
        getSavedProfile(),
      ]);
      localDocs = docs;
      localNotes = savedNotes;
      localReviews = savedReviews;
      localProfile = savedProf.profile;
      localPhoto = savedProf.customPhotoBlob;

      setDocuments(localDocs);
      setNotes(localNotes);
      setReviews(localReviews);
      setProfile(localProfile);
      setCustomPhotoBlob(localPhoto);
    } catch {
      // Proceed to cloud fetch even if browser restricts IndexedDB
    }

    // Fetch public cloud data from Firestore so phones via QR code see published portfolio materials
    try {
      const cloud = await fetchPublicCloudPortfolio((pct) => {
        setSaveSync((prev) =>
          prev.status === 'saving'
            ? { ...prev, progress: Math.max(prev.progress, Math.min(95, pct)) }
            : prev
        );
      });

      if (cloud.hasCloudData) {
        const mergedDocs = mergeById(localDocs, cloud.documents).sort(
          (a, b) => a.order - b.order || a.createdAt - b.createdAt
        );
        const mergedNotes = mergeById(localNotes, cloud.notes).sort(
          (a, b) => a.order - b.order || a.createdAt - b.createdAt
        );
        const mergedReviews = mergeById(localReviews, cloud.reviews).sort(
          (a, b) => b.createdAt - a.createdAt
        );

        setDocuments(mergedDocs);
        setNotes(mergedNotes);
        setReviews(mergedReviews);
        if (cloud.profile) {
          setProfile(cloud.profile);
          void saveProfileData(cloud.profile).catch(() => {});
        }
        if (cloud.customPhotoBlob) {
          setCustomPhotoBlob(cloud.customPhotoBlob);
          void saveCustomPhoto(cloud.customPhotoBlob).catch(() => {});
        }

        void cacheCloudRecordsLocally({
          documents: cloud.documents,
          notes: cloud.notes,
          reviews: cloud.reviews,
        }).catch(() => {});
      }
    } catch (cloudErr) {
      // Offline or unpopulated cloud — gracefully rely on local IndexedDB data
      console.warn('Cloud fetch skipped:', cloudErr);
    }

    const savedUi = loadUiSessionState();
    setSaveSync({
      status: savedUi.lastSavedAt ? 'saved' : 'ready',
      lastSavedAt: savedUi.lastSavedAt ?? null,
      detail: 'Данные синхронизированы',
      progress: savedUi.lastSavedAt ? 100 : 0,
    });
  }, []);

  useEffect(() => {
    void loadAllFromStorage();
  }, [loadAllFromStorage]);

  const countsBySection = useMemo(() => {
    const map: Record<number, { docs: number; notes: number }> = {};
    PORTFOLIO_SECTIONS.forEach((s) => {
      map[s.id] = { docs: 0, notes: 0 };
    });
    documents.forEach((d) => {
      if (map[d.sectionId]) map[d.sectionId].docs += 1;
    });
    notes.forEach((n) => {
      if (map[n.sectionId]) map[n.sectionId].notes += 1;
    });
    return map;
  }, [documents, notes]);

  const totalCountsBySection = useMemo(() => {
    const map: Record<number, number> = {};
    Object.entries(countsBySection).forEach(([k, v]) => {
      map[Number(k)] = v.docs + v.notes;
    });
    return map;
  }, [countsBySection]);

  const totalBytes = useMemo(
    () => documents.reduce((acc, doc) => acc + doc.fileSize, 0),
    [documents]
  );

  /* -------------------------- Cloud Auth & Bulk Sync ---------------------- */

  const handleSignInCloud = useCallback(async () => {
    setCloudBusy(true);
    try {
      const user = await signInWithGoogleAdmin();
      if (isBootstrappedAdmin(user)) {
        showCloudNotice(
          lang === 'kk'
            ? 'Облако қосылды! Енді «Барлығын бұлтқа жариялау» батырмасын басыңыз.'
            : 'Облако подключено! Новые файлы синхронизируются автоматически; нажмите «Опубликовать всё в облако» для отправки уже загруженных файлов.'
        );
      } else {
        showCloudNotice(
          `Аккаунт ${user.email || ''} не имеет прав администратора (требуется ${BOOTSTRAPPED_ADMIN_EMAIL}).`
        );
      }
    } catch {
      showCloudNotice('Не удалось выполнить вход через Google. Разрешите всплывающие окна и попробуйте снова.');
    } finally {
      setCloudBusy(false);
    }
  }, [lang, showCloudNotice]);

  const handleSignOutCloud = useCallback(async () => {
    setCloudBusy(true);
    try {
      await signOutFirebase();
      showCloudNotice(lang === 'kk' ? 'Google аккаунтынан шықтыңыз.' : 'Вы вышли из облачного аккаунта.');
    } finally {
      setCloudBusy(false);
    }
  }, [lang, showCloudNotice]);

  const handlePublishAllToCloud = useCallback(async () => {
    if (!isCloudAdmin) {
      await handleSignInCloud();
      return;
    }
    setCloudBusy(true);
    try {
      const res = await trackSync(UI_TEXT[lang].cloudPublishing, (reportProgress) =>
        publishAllLocalToCloud(
          {
            profile,
            customPhotoBlob,
            notes,
            reviews,
            documents,
          },
          reportProgress
        )
      );
      if (res.skippedDocs > 0) {
        showCloudNotice(
          `В облако отправлено: ${res.syncedDocs}. Пропущено (больше 6 МБ): ${res.skippedDocs}.`
        );
      } else {
        showCloudNotice(UI_TEXT[lang].cloudPublished);
      }
    } catch (err) {
      showCloudNotice(
        err instanceof Error ? err.message : 'Не удалось синхронизировать с облаком.'
      );
    } finally {
      setCloudBusy(false);
    }
  }, [
    isCloudAdmin,
    handleSignInCloud,
    trackSync,
    lang,
    profile,
    customPhotoBlob,
    notes,
    reviews,
    documents,
    showCloudNotice,
  ]);

  /* -------------------------- User CRUD Handlers -------------------------- */

  const handleUploadFiles = useCallback(
    async (sectionId: number, files: File[]) => {
      await trackSync('Сохранение файлов', async (reportProgress) => {
        const sectionDocs = documents.filter((d) => d.sectionId === sectionId);
        const maxOrder = sectionDocs.reduce((m, d) => Math.max(m, d.order), -1);
        const created = await addDocumentFiles(sectionId, files, maxOrder + 1, (pct) => {
          reportProgress(isCloudAdmin ? Math.round(pct * 0.55) : pct);
        });
        setDocuments((prev) => [...prev, ...created]);

        if (isCloudAdmin) {
          let failedCloud = 0;
          for (let i = 0; i < created.length; i += 1) {
            try {
              await syncDocumentToCloud(created[i]);
            } catch {
              failedCloud += 1;
            }
            reportProgress(55 + Math.round(((i + 1) / Math.max(1, created.length)) * 42));
          }
          if (failedCloud > 0) {
            showCloudNotice(
              `Сохранено локально. ${failedCloud} файл(ов) превышают облачный лимит (~6 МБ).`
            );
          }
        }
      });
    },
    [documents, isCloudAdmin, showCloudNotice, trackSync]
  );

  const handleUpdateDocument = useCallback(
    async (updated: UploadedDocumentRecord) => {
      await trackSync('Обновление документа', async () => {
        await updateDocumentRecord(updated);
        setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        if (isCloudAdmin) {
          await syncDocumentToCloud(updated, true).catch(() => {});
        }
      });
    },
    [isCloudAdmin, trackSync]
  );

  const handleDeleteDocument = useCallback(
    async (id: string) => {
      await trackSync('Удаление документа', async () => {
        await deleteDocumentRecord(id);
        setDocuments((prev) => prev.filter((d) => d.id !== id));
        if (isCloudAdmin) {
          await deleteDocumentFromCloud(id).catch(() => {});
        }
      });
    },
    [isCloudAdmin, trackSync]
  );

  const handleReorderDocument = useCallback(
    async (sectionId: number, id: string, direction: 'up' | 'down') => {
      const sectionDocs = documents
        .filter((d) => d.sectionId === sectionId)
        .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

      const idx = sectionDocs.findIndex((d) => d.id === id);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sectionDocs.length) return;

      await trackSync('Сохранение порядка', async () => {
        const reordered = [...sectionDocs];
        const [moved] = reordered.splice(idx, 1);
        reordered.splice(targetIdx, 0, moved);

        const updatedSectionDocs = reordered.map((doc, i) => ({ ...doc, order: i }));
        await Promise.all(updatedSectionDocs.map((d) => updateDocumentRecord(d)));

        const updatedMap = new Map(updatedSectionDocs.map((d) => [d.id, d]));
        setDocuments((prev) =>
          prev
            .map((d) => updatedMap.get(d.id) || d)
            .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
        );

        if (isCloudAdmin) {
          await Promise.all(
            updatedSectionDocs.map((d) => syncDocumentToCloud(d, true).catch(() => {}))
          );
        }
      });
    },
    [documents, isCloudAdmin, trackSync]
  );

  const handleSaveNote = useCallback(
    async (
      sectionId: number,
      noteInput: { id?: string; title: string; content: string }
    ): Promise<SectionNoteRecord> => {
      return trackSync('Синхронизация заметки', async () => {
        const existing = noteInput.id ? notes.find((n) => n.id === noteInput.id) : undefined;
        const sectionNotes = notes.filter((n) => n.sectionId === sectionId);
        const maxOrder = sectionNotes.reduce((m, n) => Math.max(m, n.order), -1);

        const saved = await saveNoteRecord({
          id: existing?.id || noteInput.id,
          createdAt: existing?.createdAt,
          sectionId,
          title: noteInput.title,
          content: noteInput.content,
          order: existing ? existing.order : maxOrder + 1,
        });

        setNotes((prev) => {
          const existsInState = prev.some((n) => n.id === saved.id);
          if (existsInState) {
            return prev.map((n) => (n.id === saved.id ? saved : n));
          }
          return [...prev, saved];
        });

        if (isCloudAdmin) {
          await syncNoteToCloud(saved).catch(() => {});
        }
        return saved;
      });
    },
    [isCloudAdmin, notes, trackSync]
  );

  const handleDeleteNote = useCallback(
    async (id: string) => {
      await trackSync('Удаление заметки', async () => {
        await deleteNoteRecord(id);
        setNotes((prev) => prev.filter((n) => n.id !== id));
        if (isCloudAdmin) {
          await deleteNoteFromCloud(id).catch(() => {});
        }
      });
    },
    [isCloudAdmin, trackSync]
  );

  const handleSaveReview = useCallback(
    async (input: {
      id?: string;
      authorName: string;
      authorRole: ReviewAuthorRole;
      authorMeta: string;
      message: string;
      dateLabel: string;
    }) => {
      await trackSync('Сохранение отзыва', async () => {
        const existing = input.id ? reviews.find((r) => r.id === input.id) : undefined;
        const saved = await saveReviewRecord({
          id: existing?.id || input.id,
          createdAt: existing?.createdAt,
          authorName: input.authorName,
          authorRole: input.authorRole,
          authorMeta: input.authorMeta,
          message: input.message,
          dateLabel: input.dateLabel,
        });
        setReviews((prev) => {
          const existsInState = prev.some((r) => r.id === saved.id);
          if (existsInState) {
            return prev.map((r) => (r.id === saved.id ? saved : r));
          }
          return [saved, ...prev];
        });
        if (isCloudAdmin) {
          await syncReviewToCloud(saved).catch(() => {});
        }
      });
    },
    [isCloudAdmin, reviews, trackSync]
  );

  const handleDeleteReview = useCallback(
    async (id: string) => {
      await trackSync('Удаление отзыва', async () => {
        await deleteReviewRecord(id);
        setReviews((prev) => prev.filter((r) => r.id !== id));
        if (isCloudAdmin) {
          await deleteReviewFromCloud(id).catch(() => {});
        }
      });
    },
    [isCloudAdmin, trackSync]
  );

  const handleSaveProfile = useCallback(
    async (next: CuratorProfileData) => {
      await trackSync('Синхронизация профиля', async () => {
        await saveProfileData(next);
        setProfile(next);
        if (isCloudAdmin) {
          await syncProfileToCloud(next, customPhotoBlob).catch(() => {});
        }
      });
    },
    [customPhotoBlob, isCloudAdmin, trackSync]
  );

  const handleSavePhoto = useCallback(
    async (blob: Blob | null) => {
      await trackSync('Сохранение фото профиля', async () => {
        await saveCustomPhoto(blob);
        setCustomPhotoBlob(blob);
        if (isCloudAdmin) {
          await syncProfileToCloud(profile, blob).catch(() => {});
        }
      });
    },
    [isCloudAdmin, profile, trackSync]
  );

  const handleExportBackup = useCallback(async () => {
    await trackSync('Подготовка резервной копии', async (reportProgress) => {
      const blob = await exportPortfolioBackup(reportProgress);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `portfolio-2026-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }, [trackSync]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      await trackSync('Восстановление копии', async (reportProgress) => {
        await importPortfolioBackup(file, reportProgress);
        await loadAllFromStorage();
      });
    },
    [loadAllFromStorage, trackSync]
  );

  /* -------------------------- Separate Page Routing ----------------------- */

  const handleGoCover = useCallback(() => {
    setPage('cover');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#cover');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleGoContents = useCallback(() => {
    setPage('contents');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#contents');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleGoAwards = useCallback(() => {
    setPage('awards');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#awards');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleGoReviews = useCallback(() => {
    setPage('reviews');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#reviews');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenSection = useCallback((id: number) => {
    if (id < 1 || id > PORTFOLIO_SECTIONS.length) return;
    setPendingViewerDocId(null);
    setActiveSectionId(id);
    setPage('section');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `#section-${id}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenDocumentInSection = useCallback((sectionId: number, docId: string) => {
    if (sectionId < 1 || sectionId > PORTFOLIO_SECTIONS.length) return;
    setActiveSectionId(sectionId);
    setPage('section');
    setPendingViewerDocId(docId);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `#section-${sectionId}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleConsumePendingViewerDoc = useCallback(() => {
    setPendingViewerDocId(null);
  }, []);

  const handleRequestEditMode = useCallback(() => {
    setPasswordModalOpen(true);
  }, []);

  const handleUnlockEditMode = useCallback(() => {
    setIsEditMode(true);
  }, []);

  const handleExitEditMode = useCallback(() => {
    setIsEditMode(false);
  }, []);

  const handleOpenQr = useCallback(() => {
    setQrModalOpen(true);
  }, []);

  const handleOpenFullPrint = useCallback(() => {
    setFullPrintOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (page === 'cover' && e.key === 'ArrowRight') {
        handleGoContents();
      } else if (page === 'contents') {
        if (e.key === 'ArrowLeft') handleGoCover();
        else if (e.key === 'ArrowRight') handleOpenSection(1);
      } else if (page === 'section') {
        if (e.key === 'ArrowRight' && activeSectionId < PORTFOLIO_SECTIONS.length) {
          handleOpenSection(activeSectionId + 1);
        } else if (e.key === 'ArrowLeft') {
          if (activeSectionId > 1) handleOpenSection(activeSectionId - 1);
          else handleGoContents();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [page, activeSectionId, handleGoCover, handleGoContents, handleOpenSection]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseHashRoute();
      setPage(next.page);
      setActiveSectionId(next.sectionId);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col text-[#0B1238]">
      <AnimatedBackdrop />
      <CustomCursor />
      <Preloader profile={profile} onComplete={handlePreloaderComplete} />

      <Header
        profile={profile}
        page={page}
        activeSectionId={activeSectionId}
        countsBySection={totalCountsBySection}
        documents={documents}
        notes={notes}
        saveSync={saveSync}
        isEditMode={isEditMode}
        lang={lang}
        cloudUserEmail={firebaseUser?.email ?? null}
        isCloudAdmin={isCloudAdmin}
        cloudBusy={cloudBusy}
        onChangeLang={handleChangeLang}
        onGoCover={handleGoCover}
        onGoContents={handleGoContents}
        onGoAwards={handleGoAwards}
        onGoReviews={handleGoReviews}
        onOpenSection={handleOpenSection}
        onOpenDocumentInSection={handleOpenDocumentInSection}
        onRequestEditMode={handleRequestEditMode}
        onExitEditMode={handleExitEditMode}
        onOpenQr={handleOpenQr}
        onOpenFullPrint={handleOpenFullPrint}
        onSignInCloud={handleSignInCloud}
        onSignOutCloud={handleSignOutCloud}
        onPublishCloud={handlePublishAllToCloud}
      />

      {/* Transient Cloud Feedback Banner */}
      <AnimatePresence>
        {cloudNotice && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            role="status"
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] px-4 py-3 rounded-xl bg-[#0B1238] text-white text-xs sm:text-sm font-medium shadow-2xl border border-[#F5C431]/35 text-center no-print"
          >
            {cloudNotice}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10 flex-1">
        <AnimatePresence mode="wait">
          {page === 'cover' && (
            <motion.div
              key="page-cover"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <HeroCover
                profile={profile}
                customPhotoBlob={customPhotoBlob}
                ready={preloaderDone}
                lang={lang}
                onGoToContents={handleGoContents}
                onOpenAbout={() => handleOpenSection(1)}
                onOpenQr={handleOpenQr}
              />
            </motion.div>
          )}

          {page === 'contents' && (
            <motion.div
              key="page-contents"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ContentsGrid
                countsBySection={countsBySection}
                totalDocuments={documents.length}
                totalNotes={notes.length}
                totalReviews={reviews.length}
                totalBytes={totalBytes}
                isEditMode={isEditMode}
                lang={lang}
                onSelectSection={handleOpenSection}
                onGoCover={handleGoCover}
                onOpenAwards={handleGoAwards}
                onOpenReviews={handleGoReviews}
                onOpenFullPrint={handleOpenFullPrint}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            </motion.div>
          )}

          {page === 'awards' && (
            <motion.div
              key="page-awards"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <AwardsGalleryPage
                documents={documents}
                lang={lang}
                onGoContents={handleGoContents}
                onOpenSection={handleOpenSection}
              />
            </motion.div>
          )}

          {page === 'reviews' && (
            <motion.div
              key="page-reviews"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ReviewsBookPage
                reviews={reviews}
                isEditMode={isEditMode}
                lang={lang}
                onGoContents={handleGoContents}
                onSaveReview={handleSaveReview}
                onDeleteReview={handleDeleteReview}
              />
            </motion.div>
          )}

          {page === 'section' && (
            <motion.div
              key={`page-section-${activeSectionId}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <PortfolioWorkspace
                activeSectionId={activeSectionId}
                profile={profile}
                customPhotoBlob={customPhotoBlob}
                documents={documents}
                notes={notes}
                isEditMode={isEditMode}
                lang={lang}
                cloudAdminReady={isCloudAdmin}
                cloudBusy={cloudBusy}
                saveSync={saveSync}
                pendingViewerDocId={pendingViewerDocId}
                onConsumePendingViewerDoc={handleConsumePendingViewerDoc}
                onExitEditMode={handleExitEditMode}
                onSelectSection={handleOpenSection}
                onGoContents={handleGoContents}
                onOpenFullPrint={handleOpenFullPrint}
                onSignInCloud={handleSignInCloud}
                onPublishCloud={handlePublishAllToCloud}
                onUploadFiles={handleUploadFiles}
                onUpdateDocument={handleUpdateDocument}
                onDeleteDocument={handleDeleteDocument}
                onReorderDocument={handleReorderDocument}
                onSaveNote={handleSaveNote}
                onDeleteNote={handleDeleteNote}
                onSaveProfile={handleSaveProfile}
                onSavePhoto={handleSavePhoto}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer
        profile={profile}
        totalDocuments={documents.length}
        totalNotes={notes.length}
        totalReviews={reviews.length}
        isEditMode={isEditMode}
        lang={lang}
        onGoCover={handleGoCover}
        onGoContents={handleGoContents}
        onOpenAwards={handleGoAwards}
        onOpenReviews={handleGoReviews}
        onOpenFullPrint={handleOpenFullPrint}
        onRequestEditMode={handleRequestEditMode}
        onExitEditMode={handleExitEditMode}
        onOpenQr={handleOpenQr}
      />

      <EditPasswordModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onUnlock={handleUnlockEditMode}
      />

      <QrCodeModal
        open={qrModalOpen}
        profile={profile}
        onClose={() => setQrModalOpen(false)}
      />

      <FullPortfolioPrintModal
        open={fullPrintOpen}
        profile={profile}
        customPhotoBlob={customPhotoBlob}
        documents={documents}
        notes={notes}
        reviews={reviews}
        lang={lang}
        onClose={() => setFullPrintOpen(false)}
      />
    </div>
  );
}
