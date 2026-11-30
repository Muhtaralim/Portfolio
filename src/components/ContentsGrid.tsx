import { ChangeEvent, useRef } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  FolderOpen,
  HeartHandshake,
  Printer,
  Trophy,
  Upload,
} from 'lucide-react';
import { CURATOR_PROFILE_FALLBACK, PORTFOLIO_SECTIONS } from '../data/portfolioData';
import { AppLang, SECTION_COPY_KK, UI_TEXT } from '../lib/i18n';
import { formatFileSize } from '../lib/portfolioStorage';

interface ContentsGridProps {
  countsBySection: Record<number, { docs: number; notes: number }>;
  totalDocuments: number;
  totalNotes: number;
  totalReviews: number;
  totalBytes: number;
  isEditMode: boolean;
  lang: AppLang;
  onSelectSection: (id: number) => void;
  onGoCover: () => void;
  onOpenAwards: () => void;
  onOpenReviews: () => void;
  onOpenFullPrint: () => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
}

const SECTION_DESCRIPTORS: Record<number, string> = {
  1: 'Образование, стаж работы и ценности',
  2: 'Грамоты, дипломы и профессиональные награды',
  3: 'Методические разработки и открытые уроки',
  4: 'Сертификаты и курсы повышения квалификации',
  5: 'Состав, структура и показатели группы 4ПВТ-23-2',
  6: 'Сценарии, планы и фотоотчёты кураторских часов',
  7: 'Планы, протоколы и взаимодействие с родителями',
  8: 'Традиции, внеучебная жизнь и события группы',
  9: 'Олимпиады, конкурсы и победы студентов',
  10: 'Итоги работы, выводы и педагогическое кредо',
  11: 'Материалы педагогической работы и успехи группы',
  12: 'Слайды и презентации для проведения кураторских часов',
  13: 'Личные профессиональные награды и достижения',
  14: 'Собрания, протоколы и взаимодействие с родителями',
  15: 'Работа в экспертных, творческих группах и проектах',
};

function formatMaterialsLabel(docs: number, notes: number, lang: AppLang): string {
  const parts: string[] = [];
  if (lang === 'kk') {
    if (docs > 0) parts.push(`${docs} файл`);
    if (notes > 0) parts.push(`${notes} жазба`);
    return parts.join(' · ');
  }
  if (docs > 0) {
    const word = docs === 1 ? 'файл' : docs >= 2 && docs <= 4 ? 'файла' : 'файлов';
    parts.push(`${docs} ${word}`);
  }
  if (notes > 0) {
    const word = notes === 1 ? 'текст' : notes >= 2 && notes <= 4 ? 'текста' : 'текстов';
    parts.push(`${notes} ${word}`);
  }
  return parts.join(' · ');
}

export function ContentsGrid({
  countsBySection,
  totalDocuments,
  totalNotes,
  totalReviews,
  totalBytes,
  isEditMode,
  lang,
  onSelectSection,
  onGoCover,
  onOpenAwards,
  onOpenReviews,
  onOpenFullPrint,
  onExportBackup,
  onImportBackup,
}: ContentsGridProps) {
  const t = UI_TEXT[lang];
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Main 10 sections split strictly 5 + 5 in 2 columns (01–05 left, 06–10 right)
  const leftColumn = PORTFOLIO_SECTIONS.slice(0, 5);
  const rightColumn = PORTFOLIO_SECTIONS.slice(5, 10);
  // Additional 5 folder sections (11–15)
  const folderSections = PORTFOLIO_SECTIONS.slice(10);

  const filledSectionsCount = PORTFOLIO_SECTIONS.filter((sec) => {
    const st = countsBySection[sec.id];
    return sec.id === 1 || (st && st.docs + st.notes > 0);
  }).length;

  const getTitle = (id: number, fallback: string) =>
    lang === 'kk' && SECTION_COPY_KK[id] ? SECTION_COPY_KK[id].title : fallback;

  const getDescriptor = (id: number) =>
    lang === 'kk' && SECTION_COPY_KK[id]
      ? SECTION_COPY_KK[id].descriptor
      : SECTION_DESCRIPTORS[id];

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void onImportBackup(file);
    if (backupInputRef.current) backupInputRef.current.value = '';
  };

  return (
    <section
      aria-labelledby="contents-heading"
      className="relative min-h-[calc(100dvh-4rem)] flex items-center overflow-hidden py-8 sm:py-16"
    >
      <div className="relative max-w-6xl w-full mx-auto px-4 sm:px-8">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8 sm:mb-10">
          <button
            type="button"
            onClick={onGoCover}
            aria-label={`Вернуться на страницу: ${t.backToCover}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 hover:bg-white border border-[#E3E8F4] text-xs sm:text-sm font-semibold text-[#0B1238] transition-all duration-200 shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
            <span>{t.backToCover}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenFullPrint}
              aria-label={`Открыть сводную печать: ${t.fullPrint}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
            >
              <Printer className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
              <span>{t.fullPrint}</span>
            </button>

            {isEditMode && (
              <>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => void onExportBackup()}
                  title={t.saveBackup}
                  aria-label={t.saveBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
                >
                  <Download className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
                  <span>{t.backupShort}</span>
                </button>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  title={t.loadBackup}
                  aria-label={t.loadBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 hover:bg-white border border-[#E3E8F4] text-xs font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm whitespace-nowrap min-h-[40px]"
                >
                  <Upload className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
                  <span>{t.restoreShort}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Elevated Centered Editorial Heading + Clean Unboxed Real Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-9"
        >
          <div className="inline-flex items-center gap-3 mb-4" aria-hidden="true">
            <span className="w-12 h-px bg-[#0B1238]/20" />
            <span className="w-2 h-2 rotate-45 bg-[#F5C431]" />
            <span className="w-12 h-px bg-[#0B1238]/20" />
          </div>

          <h1
            id="contents-heading"
            className="font-display text-3xl sm:text-5xl font-bold text-[#0B1238] tracking-tight leading-tight"
          >
            {t.contentsTitle}
          </h1>

          <p className="text-sm sm:text-base text-[#586384] mt-3 leading-relaxed">
            {CURATOR_PROFILE_FALLBACK}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#586384]">
            <span>
              <strong className="font-mono-num text-[#0B1238]">
                {filledSectionsCount} / {PORTFOLIO_SECTIONS.length}
              </strong>{' '}
              {t.filledSections}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono-num text-[#1E40C8]">{totalDocuments}</strong>{' '}
              {t.filesWord}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono-num text-[#0B1238]">{totalNotes}</strong> {t.notesWord}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono-num text-[#0B1238]">{totalReviews}</strong>{' '}
              {t.reviewsWord}
            </span>
            {totalBytes > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{formatFileSize(totalBytes)}</span>
              </>
            )}
          </div>
        </motion.div>

        {/* Compact Showcase Row: Awards Gallery, Book of Gratitude, Full Portfolio PDF */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-8">
          <button
            type="button"
            onClick={onOpenAwards}
            aria-label={`Открыть раздел: ${t.awardsTitle}`}
            className="group text-left p-4 rounded-2xl bg-white/95 border border-[#E3E8F4] hover:border-[#F5C431] hover:shadow-md transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FDF7E2] text-[#B48204] group-hover:bg-[#0B1238] group-hover:text-[#F5C431] flex items-center justify-center shrink-0 transition-colors">
                <Trophy className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0B1238] truncate">{t.awardsTitle}</div>
                <div className="text-xs text-[#586384] font-mono-num mt-0.5">
                  {totalDocuments} {t.filesWord}
                </div>
              </div>
            </div>
            <ArrowUpRight
              className="w-4 h-4 text-[#586384] group-hover:text-[#1E40C8] shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onOpenReviews}
            aria-label={`Открыть раздел: ${t.reviewsTitle}`}
            className="group text-left p-4 rounded-2xl bg-white/95 border border-[#E3E8F4] hover:border-[#1E40C8]/45 hover:shadow-md transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FC] text-[#1E40C8] group-hover:bg-[#0B1238] group-hover:text-[#F5C431] flex items-center justify-center shrink-0 transition-colors">
                <HeartHandshake className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0B1238] truncate">{t.reviewsTitle}</div>
                <div className="text-xs text-[#586384] font-mono-num mt-0.5">
                  {totalReviews} {t.reviewsWord}
                </div>
              </div>
            </div>
            <ArrowUpRight
              className="w-4 h-4 text-[#586384] group-hover:text-[#1E40C8] shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onOpenFullPrint}
            aria-label={`Открыть окно печати: ${t.printDossierTitle}`}
            className="group text-left p-4 rounded-2xl bg-white/95 border border-[#E3E8F4] hover:border-[#0B1238]/40 hover:shadow-md transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#F4F6FC] text-[#0B1238] group-hover:bg-[#0B1238] group-hover:text-[#F5C431] flex items-center justify-center shrink-0 transition-colors">
                <Printer className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0B1238] truncate">
                  {t.printDossierTitle}
                </div>
                <div className="text-xs text-[#586384] mt-0.5 truncate">{t.fullPrint}</div>
              </div>
            </div>
            <ArrowUpRight
              className="w-4 h-4 text-[#586384] group-hover:text-[#1E40C8] shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Main 2-Column 5 + 5 Editorial Grid (01–05 Left, 06–10 Right) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-7 items-stretch">
          {[leftColumn, rightColumn].map((items, colIdx) => (
            <div key={colIdx} className="grid grid-rows-5 gap-3.5">
              {items.map((section, idx) => {
                const SectionIcon = section.icon;
                const stats = countsBySection[section.id] || { docs: 0, notes: 0 };
                const total = stats.docs + stats.notes;
                const materialsText = formatMaterialsLabel(stats.docs, stats.notes, lang);

                return (
                  <motion.button
                    key={section.id}
                    type="button"
                    onClick={() => onSelectSection(section.id)}
                    aria-label={`Открыть раздел ${section.id}: ${getTitle(section.id, section.title)}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.32,
                      delay: (colIdx * 5 + idx) * 0.025,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group relative w-full h-full text-left rounded-2xl bg-white/95 backdrop-blur-xs border border-[#E3E8F4] hover:border-[#1E40C8]/40 px-4 py-4 sm:px-5 sm:py-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-18px_rgba(11,18,56,0.18)] flex items-center justify-between gap-3.5 overflow-hidden min-h-[88px]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#0B1238] via-[#F5C431] to-[#1E40C8] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"
                    />

                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#F4F6FC] group-hover:bg-[#0B1238] border border-[#E3E8F4] group-hover:border-[#0B1238] flex items-center justify-center shrink-0 transition-colors duration-200">
                        <SectionIcon
                          className="w-5 h-5 text-[#1E40C8] group-hover:text-[#F5C431] transition-colors duration-200"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      </div>

                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-[15px] font-bold text-[#0B1238] group-hover:text-[#1E40C8] transition-colors leading-snug">
                          <span className="font-mono-num text-xs font-semibold text-[#C99608] mr-2">
                            {String(section.id).padStart(2, '0')}
                          </span>
                          {getTitle(section.id, section.title)}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-1">
                          <span className="text-[#586384] line-clamp-1">
                            {getDescriptor(section.id)}
                          </span>
                          {total > 0 && (
                            <>
                              <span className="text-[#586384]/55" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-mono-num font-semibold text-[#1E40C8] whitespace-nowrap">
                                {materialsText}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="w-8 h-8 rounded-xl bg-[#F4F6FC] group-hover:bg-[#F5C431] text-[#586384] group-hover:text-[#0B1238] flex items-center justify-center shrink-0 transition-all duration-200">
                      <ArrowUpRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Additional 5 Folder Sections (11–15) */}
        {folderSections.length > 0 && (
          <div className="mt-14 pt-10 border-t border-[#E3E8F4]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2.5">
                <FolderOpen className="w-4 h-4 text-[#C99608]" aria-hidden="true" />
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1238]">
                  {t.additionalMaterials}
                </h2>
              </div>
              <span className="text-xs font-mono-num text-[#586384]">
                11 — 15 · {t.foldersCount}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {folderSections.map((section, idx) => {
                const SectionIcon = section.icon;
                const stats = countsBySection[section.id] || { docs: 0, notes: 0 };
                const total = stats.docs + stats.notes;
                const materialsText = formatMaterialsLabel(stats.docs, stats.notes, lang);
                const isLastOdd =
                  folderSections.length % 2 === 1 && idx === folderSections.length - 1;

                return (
                  <motion.button
                    key={section.id}
                    type="button"
                    onClick={() => onSelectSection(section.id)}
                    aria-label={`Открыть раздел ${section.id}: ${getTitle(section.id, section.title)}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.32,
                      delay: 0.24 + idx * 0.03,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`group relative w-full text-left rounded-2xl bg-white/95 backdrop-blur-xs border border-[#E3E8F4] hover:border-[#1E40C8]/40 px-4 py-4 sm:px-5 sm:py-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-18px_rgba(11,18,56,0.18)] flex items-center justify-between gap-3.5 overflow-hidden min-h-[88px] ${
                      isLastOdd ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#0B1238] via-[#F5C431] to-[#1E40C8] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"
                    />

                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#FDF7E2] group-hover:bg-[#0B1238] border border-[#F5C431]/55 group-hover:border-[#0B1238] flex items-center justify-center shrink-0 transition-colors duration-200">
                        <SectionIcon
                          className="w-5 h-5 text-[#B48204] group-hover:text-[#F5C431] transition-colors duration-200"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-[15px] font-bold text-[#0B1238] group-hover:text-[#1E40C8] transition-colors leading-snug">
                          <span className="font-mono-num text-xs font-semibold text-[#C99608] mr-2">
                            {String(section.id).padStart(2, '0')}
                          </span>
                          {getTitle(section.id, section.title)}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-1">
                          <span className="text-[#586384] line-clamp-1">
                            {getDescriptor(section.id)}
                          </span>
                          {total > 0 && (
                            <>
                              <span className="text-[#586384]/55" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-mono-num font-semibold text-[#1E40C8] whitespace-nowrap">
                                {materialsText}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="w-8 h-8 rounded-xl bg-[#F4F6FC] group-hover:bg-[#F5C431] text-[#586384] group-hover:text-[#0B1238] flex items-center justify-center shrink-0 transition-all duration-200">
                      <ArrowUpRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {/* Subtle Calligraphic Flourish matching Slide 2 */}
        <div className="mt-12 flex flex-col items-center gap-3 text-center">
          <svg
            viewBox="0 0 220 24"
            className="w-44 h-5 text-[#0B1238]/28"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 12 C34 12, 42 4, 58 12 C70 19, 82 5, 98 12 C105 15, 110 8, 110 4 C110 8, 115 15, 122 12 C138 5, 150 19, 162 12 C178 4, 186 12, 210 12"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
