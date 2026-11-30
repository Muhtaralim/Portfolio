import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Cloud,
  CloudUpload,
  FileText,
  HeartHandshake,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Printer,
  QrCode,
  Search,
  StickyNote,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import { CuratorProfileData, PORTFOLIO_SECTIONS } from '../data/portfolioData';
import type { SaveSyncState } from '../App';
import { AppLang, SECTION_COPY_KK, UI_TEXT } from '../lib/i18n';
import {
  getFileExtensionLabel,
  SectionNoteRecord,
  UploadedDocumentRecord,
} from '../lib/portfolioStorage';
import { useFocusTrap } from '../lib/useFocusTrap';

export type AppPage = 'cover' | 'contents' | 'section' | 'awards' | 'reviews';

interface HeaderProps {
  profile: CuratorProfileData;
  page: AppPage;
  activeSectionId: number;
  countsBySection: Record<number, number>;
  documents: UploadedDocumentRecord[];
  notes: SectionNoteRecord[];
  saveSync: SaveSyncState;
  isEditMode: boolean;
  lang: AppLang;
  cloudUserEmail: string | null;
  isCloudAdmin: boolean;
  cloudBusy: boolean;
  onChangeLang: (next: AppLang) => void;
  onGoCover: () => void;
  onGoContents: () => void;
  onGoAwards: () => void;
  onGoReviews: () => void;
  onOpenSection: (id: number) => void;
  onOpenDocumentInSection: (sectionId: number, docId: string) => void;
  onRequestEditMode: () => void;
  onExitEditMode: () => void;
  onOpenQr: () => void;
  onOpenFullPrint: () => void;
  onSignInCloud: () => Promise<void>;
  onSignOutCloud: () => Promise<void>;
  onPublishCloud: () => Promise<void>;
}

export function Header({
  profile,
  page,
  activeSectionId,
  countsBySection,
  documents,
  notes,
  saveSync,
  isEditMode,
  lang,
  cloudUserEmail,
  isCloudAdmin,
  cloudBusy,
  onChangeLang,
  onGoCover,
  onGoContents,
  onGoAwards,
  onGoReviews,
  onOpenSection,
  onOpenDocumentInSection,
  onRequestEditMode,
  onExitEditMode,
  onOpenQr,
  onOpenFullPrint,
  onSignInCloud,
  onSignOutCloud,
  onPublishCloud,
}: HeaderProps) {
  const t = UI_TEXT[lang];
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const drawerRef = useRef<HTMLElement | null>(null);

  useFocusTrap(drawerRef, drawerOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Lock background page scroll while mobile/desktop navigation drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const normalizedQuery = query.trim().toLowerCase();

  const getSectionTitle = (id: number, fallback: string) =>
    lang === 'kk' && SECTION_COPY_KK[id] ? SECTION_COPY_KK[id].title : fallback;

  const getSectionShortTitle = (id: number, fallback: string) =>
    lang === 'kk' && SECTION_COPY_KK[id] ? SECTION_COPY_KK[id].shortTitle : fallback;

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) return PORTFOLIO_SECTIONS;
    return PORTFOLIO_SECTIONS.filter((s) => {
      const kk = SECTION_COPY_KK[s.id];
      return (
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.shortTitle.toLowerCase().includes(normalizedQuery) ||
        (kk && kk.title.toLowerCase().includes(normalizedQuery)) ||
        (kk && kk.shortTitle.toLowerCase().includes(normalizedQuery)) ||
        String(s.id).includes(normalizedQuery)
      );
    });
  }, [normalizedQuery]);

  // Global instant search across all uploaded documents & notes
  const matchedDocuments = useMemo(() => {
    if (!normalizedQuery) return [];
    return documents
      .filter(
        (d) =>
          d.title.toLowerCase().includes(normalizedQuery) ||
          d.fileName.toLowerCase().includes(normalizedQuery) ||
          d.description.toLowerCase().includes(normalizedQuery) ||
          d.dateLabel.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 8);
  }, [documents, normalizedQuery]);

  const matchedNotes = useMemo(() => {
    if (!normalizedQuery) return [];
    return notes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(normalizedQuery) ||
          n.content.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 5);
  }, [notes, normalizedQuery]);

  const handleDrawerSelect = (id: number) => {
    setDrawerOpen(false);
    setQuery('');
    onOpenSection(id);
  };

  const handleOpenMatchedDoc = (doc: UploadedDocumentRecord) => {
    setDrawerOpen(false);
    setQuery('');
    onOpenDocumentInSection(doc.sectionId, doc.id);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#E3E8F4]/90 no-print">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand Wordmark -> Page 1 */}
          <button
            type="button"
            onClick={onGoCover}
            aria-label={`${t.brand} — ${t.navHome}`}
            className="font-display text-[15px] sm:text-[19px] font-bold tracking-tight text-[#0B1238] hover:text-[#1E40C8] transition-colors whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>

          {/* Zone 2: Clean single-line page navigation */}
          <nav
            aria-label="Основная навигация"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#586384]"
          >
            <button
              type="button"
              onClick={onGoCover}
              aria-label={`Перейти на страницу: ${t.navHome}`}
              aria-current={page === 'cover' ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                page === 'cover'
                  ? 'text-[#0B1238] font-semibold border-[#F5C431]'
                  : 'border-transparent hover:text-[#0B1238]'
              }`}
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={onGoContents}
              aria-label={`Перейти на страницу: ${t.navContents}`}
              aria-current={page === 'contents' ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                page === 'contents'
                  ? 'text-[#0B1238] font-semibold border-[#F5C431]'
                  : 'border-transparent hover:text-[#0B1238]'
              }`}
            >
              {t.navContents}
            </button>
            <button
              type="button"
              onClick={onGoAwards}
              aria-label={`Перейти на страницу: ${t.navAwards}`}
              aria-current={page === 'awards' ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                page === 'awards'
                  ? 'text-[#0B1238] font-semibold border-[#F5C431]'
                  : 'border-transparent hover:text-[#0B1238]'
              }`}
            >
              {t.navAwards}
            </button>
            <button
              type="button"
              onClick={onGoReviews}
              aria-label={`Перейти на страницу: ${t.navReviews}`}
              aria-current={page === 'reviews' ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                page === 'reviews'
                  ? 'text-[#0B1238] font-semibold border-[#F5C431]'
                  : 'border-transparent hover:text-[#0B1238]'
              }`}
            >
              {t.navReviews}
            </button>
          </nav>

          {/* Zone 3: Compact Language Toggle + Quick Jump & Global Search Drawer */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Язык интерфейса"
              className="inline-flex items-center p-0.5 rounded-xl bg-[#F2F5FC] border border-[#DCE3F2] shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeLang('ru')}
                aria-label="Переключить интерфейс на русский язык"
                aria-pressed={lang === 'ru'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  lang === 'ru'
                    ? 'bg-[#0B1238] text-white shadow-2xs'
                    : 'text-[#586384] hover:text-[#0B1238]'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('kk')}
                aria-label="Интерфейсті қазақ тіліне ауыстыру"
                aria-pressed={lang === 'kk'}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  lang === 'kk'
                    ? 'bg-[#0B1238] text-white shadow-2xs'
                    : 'text-[#586384] hover:text-[#0B1238]'
                }`}
              >
                ҚАЗ
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Открыть меню навигации: ${t.drawerTitle}`}
              className="relative inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B1238] hover:bg-[#1E40C8] rounded-xl transition-all duration-200 shadow-xs hover:shadow-md whitespace-nowrap shrink-0 min-h-[40px]"
              aria-expanded={drawerOpen}
              aria-controls="sections-drawer"
            >
              <Menu className="w-4 h-4 text-[#F5C431] shrink-0" aria-hidden="true" />
              <span>{t.allSectionsBtn}</span>
              {isEditMode && (
                <span
                  aria-label={t.editModeActive}
                  title={t.editModeActive}
                  className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                />
              )}
            </button>
          </div>
        </div>

        {/* Sleek Top-Bar Storage & Cloud Sync Progress Rail */}
        <div
          role="progressbar"
          aria-label="Синхронизация данных"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={saveSync.progress}
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#E3E8F4]/70 overflow-hidden transition-opacity duration-300 ${
            saveSync.status === 'saving' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="h-full w-full bg-gradient-to-r from-[#1E40C8] via-[#F5C431] to-[#10B981] origin-left transition-transform duration-200 ease-out"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, saveSync.progress / 100))})` }}
          />
        </div>
      </header>

      {/* Slide-over Quick Section Jump & Global Portfolio Search Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div id="sections-drawer" className="fixed inset-0 z-50 flex justify-end no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#0B1238]/45 backdrop-blur-xs"
            />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="sections-drawer-title"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-md bg-white h-dvh shadow-2xl flex flex-col border-l border-[#E3E8F4]"
            >
              <div className="px-5 sm:px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-4 sm:pb-5 bg-imperial-banner text-white flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <h2
                    id="sections-drawer-title"
                    className="font-display text-lg sm:text-xl font-bold text-white"
                  >
                    {t.drawerTitle}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1 truncate">
                    {profile.fullName} · {profile.groupName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Закрыть меню"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-5 sm:px-6 py-3.5 border-b border-[#E3E8F4] bg-[#F6F8FC] space-y-3 shrink-0">
                <label className="relative block">
                  <span className="sr-only">{t.searchPlaceholder}</span>
                  <Search
                    className="w-4 h-4 text-[#586384] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#DCE3F2] rounded-xl text-[#0B1238] placeholder:text-[#586384]/70 focus:outline-none focus:border-[#1E40C8]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Очистить поиск"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#586384] hover:text-[#0B1238]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </label>

                {/* Quick Feature Shortcuts inside Drawer */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onGoAwards();
                    }}
                    aria-label={`Перейти в раздел: ${t.navAwards}`}
                    aria-current={page === 'awards' ? 'page' : undefined}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      page === 'awards'
                        ? 'bg-[#0B1238] text-white border-[#0B1238]'
                        : 'bg-white text-[#0B1238] border-[#DCE3F2] hover:bg-[#EEF2FA]'
                    }`}
                  >
                    <Trophy
                      className={`w-3.5 h-3.5 shrink-0 ${
                        page === 'awards' ? 'text-[#F5C431]' : 'text-[#C99608]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t.navAwards}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onGoReviews();
                    }}
                    aria-label={`Перейти в раздел: ${t.navReviews}`}
                    aria-current={page === 'reviews' ? 'page' : undefined}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      page === 'reviews'
                        ? 'bg-[#0B1238] text-white border-[#0B1238]'
                        : 'bg-white text-[#0B1238] border-[#DCE3F2] hover:bg-[#EEF2FA]'
                    }`}
                  >
                    <HeartHandshake
                      className={`w-3.5 h-3.5 shrink-0 ${
                        page === 'reviews' ? 'text-[#F5C431]' : 'text-[#1E40C8]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t.navReviews}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenFullPrint();
                    }}
                    aria-label={`Открыть сводную печать: ${t.fullPrint}`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white text-[#0B1238] border border-[#DCE3F2] hover:bg-[#EEF2FA] transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#1E40C8] shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.fullPrint}</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 py-4 space-y-5">
                {/* Global Matched Uploaded Documents */}
                {matchedDocuments.length > 0 && (
                  <div className="space-y-1">
                    <div className="px-3 text-[11px] font-semibold text-[#586384]">
                      Найденные документы ({matchedDocuments.length})
                    </div>
                    {matchedDocuments.map((doc) => {
                      const sec = PORTFOLIO_SECTIONS.find((s) => s.id === doc.sectionId);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => handleOpenMatchedDoc(doc)}
                          className="w-full text-left px-3.5 py-3 rounded-xl hover:bg-[#F2F5FC] transition-colors flex items-start gap-3 group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#FDF7E2] text-[#B48204] flex items-center justify-center shrink-0 mt-0.5">
                            <FileText className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-[#0B1238] group-hover:text-[#1E40C8] truncate">
                              {doc.title}
                            </div>
                            <div className="text-xs text-[#586384] truncate mt-0.5">
                              <span className="font-mono-num text-[#1E40C8]">
                                {getFileExtensionLabel(doc.fileName)}
                              </span>
                              {' · '}
                              {sec
                                ? `${sec.id}. ${getSectionShortTitle(sec.id, sec.shortTitle)}`
                                : `#${doc.sectionId}`}
                            </div>
                          </div>
                          <ArrowRight
                            className="w-4 h-4 text-[#586384]/60 mt-1 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Global Matched Text Notes */}
                {matchedNotes.length > 0 && (
                  <div className="space-y-1">
                    <div className="px-3 text-[11px] font-semibold text-[#586384]">
                      Текстовые блоки ({matchedNotes.length})
                    </div>
                    {matchedNotes.map((note) => {
                      const sec = PORTFOLIO_SECTIONS.find((s) => s.id === note.sectionId);
                      return (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => handleDrawerSelect(note.sectionId)}
                          className="w-full text-left px-3.5 py-3 rounded-xl hover:bg-[#F2F5FC] transition-colors flex items-start gap-3 group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#F2F5FC] text-[#1E40C8] flex items-center justify-center shrink-0 mt-0.5">
                            <StickyNote className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-[#0B1238] group-hover:text-[#1E40C8] truncate">
                              {note.title}
                            </div>
                            <div className="text-xs text-[#586384] line-clamp-1 mt-0.5">
                              {sec
                                ? `${sec.id}. ${getSectionShortTitle(sec.id, sec.shortTitle)} · `
                                : ''}
                              {note.content}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sections List with Unique Lucide Icons */}
                <div className="space-y-1">
                  {normalizedQuery && (
                    <div className="px-3 text-[11px] font-semibold text-[#586384]">
                      {t.sectionsWord} ({filteredSections.length})
                    </div>
                  )}
                  {filteredSections.map((section) => {
                    const SectionIcon = section.icon;
                    const isActive = page === 'section' && section.id === activeSectionId;
                    const count = countsBySection[section.id] || 0;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => handleDrawerSelect(section.id)}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={`Раздел ${section.id}: ${getSectionTitle(section.id, section.title)}`}
                        className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors flex items-center gap-3.5 group ${
                          isActive
                            ? 'bg-[#0B1238] text-white shadow-xs'
                            : 'hover:bg-[#F2F5FC] text-[#0B1238]'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-white/12 text-[#F5C431]'
                              : 'bg-[#F4F6FC] text-[#1E40C8] group-hover:bg-white'
                          }`}
                        >
                          <SectionIcon className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold leading-snug">
                            <span
                              className={`font-mono-num text-xs mr-1.5 ${
                                isActive ? 'text-[#F5C431]' : 'text-[#C99608]'
                              }`}
                            >
                              {String(section.id).padStart(2, '0')}
                            </span>
                            {getSectionTitle(section.id, section.title)}
                          </div>
                          <div
                            className={`text-xs mt-0.5 font-mono-num ${
                              isActive ? 'text-slate-300' : 'text-[#586384]'
                            }`}
                          >
                            {count > 0 ? `${count} ${t.filesWord}` : t.open}
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                            isActive ? 'text-[#F5C431]' : 'text-[#586384]/55'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}

                  {normalizedQuery &&
                    filteredSections.length === 0 &&
                    matchedDocuments.length === 0 &&
                    matchedNotes.length === 0 && (
                      <div className="py-10 px-4 text-center text-sm text-[#586384]">
                        По запросу «{query}» ничего не найдено.
                      </div>
                    )}
                </div>
              </div>

              <div className="shrink-0 px-5 sm:px-6 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#E3E8F4] bg-[#F6F8FC] space-y-2.5">
                <nav
                  aria-label="Быстрые ссылки меню"
                  className="flex items-center justify-between gap-2 text-xs font-semibold"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onGoCover();
                    }}
                    aria-label={`Перейти на страницу: ${t.navHome}`}
                    aria-current={page === 'cover' ? 'page' : undefined}
                    className="py-1 text-[#586384] hover:text-[#0B1238] transition-colors whitespace-nowrap"
                  >
                    {t.navHome}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onGoContents();
                    }}
                    aria-label={`Перейти на страницу: ${t.navContents}`}
                    aria-current={page === 'contents' ? 'page' : undefined}
                    className="py-1 text-[#586384] hover:text-[#0B1238] transition-colors whitespace-nowrap"
                  >
                    {t.navContents}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenQr();
                    }}
                    aria-label={`Открыть ${t.qrCode}`}
                    className="inline-flex items-center gap-1.5 py-1 text-[#1E40C8] hover:text-[#0B1238] transition-colors whitespace-nowrap"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.qrCode}</span>
                  </button>
                </nav>

                {/* Edit Mode + Firebase Cloud Sync at the Very Bottom of the Menu (Password: 2026) */}
                {isEditMode ? (
                  <div className="space-y-2">
                    {/* Cloud Sync Controls (Available when Edit Mode is unlocked) */}
                    {isCloudAdmin ? (
                      <div className="p-2.5 rounded-xl bg-white border border-[#DCE3F2] space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E40C8] truncate">
                            <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{t.cloudConnected}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void onSignOutCloud()}
                            title={t.cloudSignOut}
                            aria-label={t.cloudSignOut}
                            className="inline-flex items-center gap-1 text-[#586384] hover:text-rose-600 transition-colors shrink-0"
                          >
                            <LogOut className="w-3 h-3" aria-hidden="true" />
                            <span>{t.exitEdit}</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={cloudBusy}
                          onClick={() => void onPublishCloud()}
                          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs font-semibold transition-colors disabled:opacity-60 min-h-[38px]"
                        >
                          {cloudBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5C431]" />
                          ) : (
                            <CloudUpload className="w-3.5 h-3.5 text-[#F5C431]" />
                          )}
                          <span>{cloudBusy ? t.cloudPublishing : t.cloudPublish}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={cloudBusy}
                        onClick={() => void onSignInCloud()}
                        className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#EEF2FA] border border-[#1E40C8]/35 text-xs font-semibold text-[#1E40C8] transition-colors min-h-[40px]"
                      >
                        <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {cloudUserEmail ? `${cloudUserEmail} · ${t.cloudSignIn}` : t.cloudSignIn}
                        </span>
                      </button>
                    )}

                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80">
                      <div className="flex items-center gap-2 min-w-0">
                        <Unlock className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                        <span className="text-xs font-semibold text-emerald-900 truncate">
                          {t.editModeActive}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onExitEditMode();
                          setDrawerOpen(false);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-900 transition-colors whitespace-nowrap shrink-0"
                      >
                        {t.exitEdit}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onRequestEditMode();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-[#EEF2FA] border border-[#DCE3F2] text-xs sm:text-sm font-semibold text-[#0B1238] transition-colors shadow-2xs min-h-[44px]"
                  >
                    <Lock className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
                    <span>{t.editModeBtn}</span>
                  </button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
