import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Database,
  Download,
  LayoutGrid,
  Loader2,
  Lock,
  Printer,
  Upload,
} from 'lucide-react';
import { CuratorProfileData, PORTFOLIO_SECTIONS } from '../data/portfolioData';
import type { SaveSyncState } from '../App';
import { AppLang, SECTION_COPY_KK, UI_TEXT } from '../lib/i18n';
import {
  SectionNoteRecord,
  UploadedDocumentRecord,
} from '../lib/portfolioStorage';
import { DocumentViewerModal } from './DocumentViewerModal';
import { GeneralInfoEditor } from './GeneralInfoEditor';
import { SectionDocumentsManager } from './SectionDocumentsManager';

interface PortfolioWorkspaceProps {
  activeSectionId: number;
  profile: CuratorProfileData;
  customPhotoBlob: Blob | null;
  documents: UploadedDocumentRecord[];
  notes: SectionNoteRecord[];
  isEditMode: boolean;
  lang: AppLang;
  cloudAdminReady: boolean;
  cloudBusy: boolean;
  saveSync: SaveSyncState;
  pendingViewerDocId: string | null;
  onConsumePendingViewerDoc: () => void;
  onExitEditMode: () => void;
  onSelectSection: (id: number) => void;
  onGoContents: () => void;
  onOpenFullPrint: () => void;
  onSignInCloud: () => Promise<void>;
  onPublishCloud: () => Promise<void>;
  onUploadFiles: (sectionId: number, files: File[]) => Promise<void>;
  onUpdateDocument: (doc: UploadedDocumentRecord) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
  onReorderDocument: (sectionId: number, id: string, direction: 'up' | 'down') => Promise<void>;
  onSaveNote: (
    sectionId: number,
    note: { id?: string; title: string; content: string }
  ) => Promise<SectionNoteRecord>;
  onDeleteNote: (id: string) => Promise<void>;
  onSaveProfile: (next: CuratorProfileData) => Promise<void>;
  onSavePhoto: (blob: Blob | null) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
}

export function PortfolioWorkspace({
  activeSectionId,
  profile,
  customPhotoBlob,
  documents,
  notes,
  isEditMode,
  lang,
  cloudAdminReady,
  cloudBusy,
  saveSync,
  pendingViewerDocId,
  onConsumePendingViewerDoc,
  onExitEditMode,
  onSelectSection,
  onGoContents,
  onOpenFullPrint,
  onSignInCloud,
  onPublishCloud,
  onUploadFiles,
  onUpdateDocument,
  onDeleteDocument,
  onReorderDocument,
  onSaveNote,
  onDeleteNote,
  onSaveProfile,
  onSavePhoto,
  onExportBackup,
  onImportBackup,
}: PortfolioWorkspaceProps) {
  const t = UI_TEXT[lang];
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [viewerDocId, setViewerDocId] = useState<string | null>(null);

  const currentIndex = PORTFOLIO_SECTIONS.findIndex((s) => s.id === activeSectionId);
  const currentSection = PORTFOLIO_SECTIONS[currentIndex] ?? PORTFOLIO_SECTIONS[0];
  const SectionIcon = currentSection.icon;
  const prevSection = currentIndex > 0 ? PORTFOLIO_SECTIONS[currentIndex - 1] : null;
  const nextSection =
    currentIndex < PORTFOLIO_SECTIONS.length - 1 ? PORTFOLIO_SECTIONS[currentIndex + 1] : null;

  const getTitle = (id: number, fallback: string) =>
    lang === 'kk' && SECTION_COPY_KK[id] ? SECTION_COPY_KK[id].title : fallback;

  const getShortTitle = (id: number, fallback: string) =>
    lang === 'kk' && SECTION_COPY_KK[id] ? SECTION_COPY_KK[id].shortTitle : fallback;

  const sectionDocs = documents.filter((d) => d.sectionId === activeSectionId);
  const sectionNotes = notes.filter((n) => n.sectionId === activeSectionId);

  useEffect(() => {
    if (!pendingViewerDocId) {
      setViewerDocId(null);
    }
  }, [activeSectionId, pendingViewerDocId]);

  useEffect(() => {
    if (!pendingViewerDocId) return;
    if (sectionDocs.some((d) => d.id === pendingViewerDocId)) {
      setViewerDocId(pendingViewerDocId);
      onConsumePendingViewerDoc();
    }
  }, [pendingViewerDocId, sectionDocs, onConsumePendingViewerDoc]);

  const handleExportClick = async () => {
    setBackupNotice('Подготовка резервной копии...');
    try {
      await onExportBackup();
      setBackupNotice('Резервная копия портфолио сохранена.');
    } catch {
      setBackupNotice('Не удалось экспортировать копию.');
    }
    setTimeout(() => setBackupNotice(null), 3500);
  };

  const handleImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupNotice('Восстанавливаем материалы...');
    try {
      await onImportBackup(file);
      setBackupNotice('Портфолио успешно восстановлено.');
    } catch {
      setBackupNotice('Не удалось прочитать файл копии.');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
      setTimeout(() => setBackupNotice(null), 3500);
    }
  };

  return (
    <section
      aria-labelledby="workspace-section-heading"
      className="relative min-h-[calc(100dvh-4rem)] py-6 sm:py-11"
    >
      <div className="relative max-w-5xl mx-auto px-4 sm:px-8 space-y-4 sm:space-y-5">
        {/* Clean Single-Row Page Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 no-print">
          <button
            type="button"
            onClick={onGoContents}
            aria-label={`Вернуться к странице: ${t.navContents}`}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-white/95 hover:bg-white border border-[#E3E8F4] text-xs sm:text-sm font-semibold text-[#0B1238] transition-all duration-200 shadow-2xs hover:shadow-sm min-h-[40px] whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
            <span>{t.navContents}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isEditMode && (
              <>
                {cloudAdminReady ? (
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void onPublishCloud()}
                    title={t.cloudPublish}
                    aria-label={cloudBusy ? t.cloudPublishing : t.cloudPublish}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs font-semibold transition-all shadow-2xs whitespace-nowrap min-h-[40px] disabled:opacity-60"
                  >
                    {cloudBusy ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#F5C431] animate-spin" aria-hidden="true" />
                    ) : (
                      <CloudUpload className="w-3.5 h-3.5 text-[#F5C431]" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{t.cloudPublish}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void onSignInCloud()}
                    title={t.cloudSignIn}
                    aria-label={t.cloudSignIn}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-[#EEF2FA] border border-[#1E40C8]/35 text-xs font-semibold text-[#1E40C8] transition-all shadow-2xs whitespace-nowrap min-h-[40px]"
                  >
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.cloudSignIn}</span>
                  </button>
                )}

                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => void handleExportClick()}
                  title={t.saveBackup}
                  aria-label={t.saveBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
                >
                  <Download className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
                  <span className="hidden lg:inline">{t.backupShort}</span>
                </button>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  title={t.loadBackup}
                  aria-label={t.loadBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
                >
                  <Upload className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
                  <span className="hidden lg:inline">{t.restoreShort}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onOpenFullPrint}
              title={t.printDossierTitle}
              aria-label={t.printDossierTitle}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
              <span className="hidden sm:inline">{t.fullPrint}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title={t.printBtn}
              aria-label={`${t.printBtn} текущего раздела`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
            >
              <Printer className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
              <span className="hidden md:inline">{t.printBtn}</span>
            </button>

            {isEditMode && (
              <button
                type="button"
                onClick={onExitEditMode}
                title={t.finishEdit}
                aria-label={`${t.finishEdit} редактирование`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-900 transition-colors whitespace-nowrap min-h-[40px]"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>{t.finishEdit}</span>
              </button>
            )}
          </div>
        </div>

        {backupNotice && (
          <div
            role="status"
            className="px-4 py-3 rounded-xl bg-[#0B1238] text-white text-xs sm:text-sm font-medium shadow-md no-print"
          >
            {backupNotice}
          </div>
        )}

        {/* Dedicated Monograph Folio Card for the Active Section */}
        <div className="bg-white rounded-[22px] sm:rounded-[26px] border border-[#E3E8F4] shadow-[0_24px_60px_-28px_rgba(11,18,56,0.16)] overflow-hidden">
          {/* Imperial Navy Editorial Header */}
          <div className="relative bg-imperial-banner text-white px-5 sm:px-10 pt-6 sm:pt-10 pb-6 sm:pb-7">
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 mb-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="font-mono-num font-semibold text-[#F5C431]">
                  {String(currentSection.id).padStart(2, '0')} / {PORTFOLIO_SECTIONS.length}
                </span>
                <span className="text-white/35 hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-300 hidden sm:inline">
                  {profile.fullName} · {profile.groupName}
                </span>
              </div>

              {/* Real-time Storage / Cloud Sync Status Indicator + Progress Bar */}
              {(isEditMode || saveSync.status === 'saving' || saveSync.status === 'error') && (
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-2 text-xs font-medium no-print"
                >
                  {saveSync.status === 'saving' && (
                    <>
                      <Loader2
                        className="w-3.5 h-3.5 text-[#F5C431] animate-spin shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[#F5C431] whitespace-nowrap">{saveSync.detail}</span>
                      <div
                        role="progressbar"
                        aria-label={saveSync.detail}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={saveSync.progress}
                        className="w-20 sm:w-28 h-1.5 rounded-full bg-white/15 overflow-hidden shrink-0"
                      >
                        <div
                          className="h-full w-full bg-gradient-to-r from-[#F5C431] via-[#FFE07D] to-[#34D399] rounded-full origin-left transition-transform duration-200 ease-out"
                          style={{
                            transform: `scaleX(${Math.max(0.05, Math.min(1, saveSync.progress / 100))})`,
                          }}
                        />
                      </div>
                      <span className="font-mono-num text-[#F5C431] w-8 text-right shrink-0">
                        {saveSync.progress}%
                      </span>
                    </>
                  )}
                  {saveSync.status === 'saved' && (
                    <>
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-emerald-300">
                        {cloudAdminReady ? t.cloudConnected : 'Автосохранение'}
                        {saveSync.lastSavedAt ? (
                          <span className="font-mono-num text-slate-300 ml-1.5">
                            · {saveSync.lastSavedAt}
                          </span>
                        ) : null}
                      </span>
                    </>
                  )}
                  {saveSync.status === 'error' && (
                    <>
                      <AlertCircle
                        className="w-3.5 h-3.5 text-rose-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-rose-300">{saveSync.detail}</span>
                    </>
                  )}
                  {saveSync.status === 'ready' && (
                    <>
                      <Database
                        className="w-3.5 h-3.5 text-slate-300 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-slate-300">
                        {cloudAdminReady ? t.cloudConnected : 'Автосохранение'}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
              <div
                aria-hidden="true"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 border border-[#F5C431]/35 text-[#F5C431] flex items-center justify-center shrink-0 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.4)]"
              >
                <SectionIcon className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.9} />
              </div>
              <h1
                id="workspace-section-heading"
                className="font-display text-xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-tight"
              >
                {getTitle(currentSection.id, currentSection.title)}
              </h1>
            </div>

            {/* Subtle champagne-gold accent rule */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#F5C431] via-[#F5C431]/45 to-transparent"
            />
          </div>

          {/* Body */}
          <div className="px-4 sm:px-10 py-6 sm:py-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSectionId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {activeSectionId === 1 && (
                  <GeneralInfoEditor
                    profile={profile}
                    customPhotoBlob={customPhotoBlob}
                    isEditMode={isEditMode}
                    onSaveProfile={onSaveProfile}
                    onSavePhoto={onSavePhoto}
                  />
                )}

                <SectionDocumentsManager
                  section={currentSection}
                  documents={sectionDocs}
                  notes={sectionNotes}
                  isEditMode={isEditMode}
                  onOpenDocument={setViewerDocId}
                  onUploadFiles={onUploadFiles}
                  onUpdateDocument={onUpdateDocument}
                  onDeleteDocument={onDeleteDocument}
                  onReorderDocument={onReorderDocument}
                  onSaveNote={onSaveNote}
                  onDeleteNote={onDeleteNote}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Clean Page-to-Page Pagination Footer */}
          <nav
            aria-label="Навигация по разделам портфолио"
            className="px-4 sm:px-10 py-4 sm:py-5 bg-[#F7F9FC] border-t border-[#E5E9F5] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 no-print"
          >
            {prevSection ? (
              <button
                type="button"
                onClick={() => onSelectSection(prevSection.id)}
                aria-label={`${t.prevSection}: ${prevSection.id}. ${getTitle(prevSection.id, prevSection.title)}`}
                className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-white hover:bg-[#EEF2FA] border border-[#E5E9F5] text-left transition-colors min-h-[48px] sm:max-w-[40%]"
              >
                <ArrowLeft className="w-4 h-4 text-[#2548E8] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#5B6688]">{t.prevSection}</div>
                  <div className="text-xs sm:text-sm font-bold text-[#0F173D] truncate">
                    {prevSection.id}. {getShortTitle(prevSection.id, prevSection.shortTitle)}
                  </div>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoContents}
                aria-label={`${t.back}: ${t.navContents}`}
                className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-white hover:bg-[#EEF2FA] border border-[#E5E9F5] text-left transition-colors min-h-[48px]"
              >
                <ArrowLeft className="w-4 h-4 text-[#2548E8] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[11px] font-medium text-[#5B6688]">{t.back}</div>
                  <div className="text-xs sm:text-sm font-bold text-[#0F173D]">{t.navContents}</div>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={onGoContents}
              aria-label={`Открыть содержание: ${t.allCountSections}`}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#5B6688] hover:text-[#0F173D] transition-colors whitespace-nowrap"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>{t.allCountSections}</span>
            </button>

            {nextSection ? (
              <button
                type="button"
                onClick={() => onSelectSection(nextSection.id)}
                aria-label={`${t.nextSection}: ${nextSection.id}. ${getTitle(nextSection.id, nextSection.title)}`}
                className="inline-flex items-center justify-end gap-3 px-4 py-3 rounded-xl bg-[#0F173D] hover:bg-[#2548E8] text-white text-right transition-colors min-h-[48px] sm:max-w-[40%]"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-300">{t.nextSection}</div>
                  <div className="text-xs sm:text-sm font-bold truncate">
                    {nextSection.id}. {getShortTitle(nextSection.id, nextSection.shortTitle)}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#F5C431] shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoContents}
                aria-label={`${t.endPortfolio}: ${t.toContents}`}
                className="inline-flex items-center justify-end gap-3 px-4 py-3 rounded-xl bg-[#0F173D] hover:bg-[#2548E8] text-white text-right transition-colors min-h-[48px]"
              >
                <div>
                  <div className="text-[11px] text-slate-300">{t.endPortfolio}</div>
                  <div className="text-xs sm:text-sm font-bold">{t.toContents}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#F5C431] shrink-0" aria-hidden="true" />
              </button>
            )}
          </nav>
        </div>
      </div>

      {/* Fullscreen Document Preview Modal (Portal-mounted from PortfolioWorkspace) */}
      <DocumentViewerModal
        documents={sectionDocs}
        activeDocId={viewerDocId}
        onClose={() => setViewerDocId(null)}
        onNavigate={(id) => setViewerDocId(id)}
      />
    </section>
  );
}
