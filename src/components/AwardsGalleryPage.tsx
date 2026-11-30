import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Eye,
  FileText,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { PORTFOLIO_SECTIONS } from '../data/portfolioData';
import { AppLang, SECTION_COPY_KK, UI_TEXT } from '../lib/i18n';
import {
  formatFileSize,
  getFileExtensionLabel,
  isImageType,
  isPdfType,
  UploadedDocumentRecord,
} from '../lib/portfolioStorage';
import { DocumentViewerModal } from './DocumentViewerModal';

interface AwardsGalleryPageProps {
  documents: UploadedDocumentRecord[];
  lang: AppLang;
  onGoContents: () => void;
  onOpenSection: (sectionId: number) => void;
}

type GalleryCategory = 'all' | 'awards' | 'certs' | 'students';

function GalleryThumb({ doc }: { doc: UploadedDocumentRecord }) {
  const url = useMemo(() => URL.createObjectURL(doc.blob), [doc.blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  return (
    <img
      src={url}
      alt={doc.title}
      className="w-full h-full object-contain p-2.5 transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function AwardsGalleryPage({
  documents,
  lang,
  onGoContents,
  onOpenSection,
}: AwardsGalleryPageProps) {
  const t = UI_TEXT[lang];
  const [category, setCategory] = useState<GalleryCategory>('all');
  const [search, setSearch] = useState('');
  const [viewerDocId, setViewerDocId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (category === 'awards' && doc.sectionId !== 2 && doc.sectionId !== 13) return false;
      if (category === 'certs' && doc.sectionId !== 4) return false;
      if (category === 'students' && doc.sectionId !== 9 && doc.sectionId !== 11) return false;

      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.dateLabel.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q)
      );
    });
  }, [documents, category, search]);

  const counts = useMemo(
    () => ({
      all: documents.length,
      awards: documents.filter((d) => d.sectionId === 2 || d.sectionId === 13).length,
      certs: documents.filter((d) => d.sectionId === 4).length,
      students: documents.filter((d) => d.sectionId === 9 || d.sectionId === 11).length,
    }),
    [documents]
  );

  const getSectionLabel = (id: number) => {
    if (lang === 'kk' && SECTION_COPY_KK[id]) return SECTION_COPY_KK[id].shortTitle;
    return PORTFOLIO_SECTIONS.find((s) => s.id === id)?.shortTitle || `#${id}`;
  };

  return (
    <section
      aria-labelledby="awards-gallery-heading"
      className="relative min-h-[calc(100dvh-4rem)] py-6 sm:py-12"
    >
      <div className="relative max-w-6xl mx-auto px-4 sm:px-8 space-y-7">
        {/* Top Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoContents}
            aria-label={`Вернуться к странице: ${t.navContents}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/95 hover:bg-white border border-[#E3E8F4] text-xs sm:text-sm font-semibold text-[#0B1238] transition-all shadow-2xs hover:shadow-sm min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
            <span>{t.navContents}</span>
          </button>

          <div className="font-mono-num text-xs font-semibold text-[#586384]">
            {filteredDocs.length} / {documents.length} {t.filesWord}
          </div>
        </div>

        {/* Hero Heading */}
        <div className="rounded-[24px] sm:rounded-[28px] bg-imperial-banner text-white px-5 sm:px-10 py-7 sm:py-10 relative overflow-hidden shadow-[0_24px_60px_-28px_rgba(11,18,56,0.28)]">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#F5C431]/35 text-[#F5C431] flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="awards-gallery-heading"
                className="font-display text-2xl sm:text-4xl font-bold tracking-tight"
              >
                {t.awardsTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                {t.awardsSubtitle}
              </p>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#F5C431] via-[#F5C431]/40 to-transparent"
          />
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-2xl bg-white/90 backdrop-blur-xs border border-[#E3E8F4] shadow-2xs">
          <div
            role="group"
            aria-label="Категории витрины"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F6FC] max-w-full overflow-x-auto no-scrollbar"
          >
            {(
              [
                ['all', t.awardsAll, counts.all],
                ['awards', t.awardsOnlyAwards, counts.awards],
                ['certs', t.awardsOnlyCertificates, counts.certs],
                ['students', t.awardsOnlyStudents, counts.students],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                aria-pressed={category === key}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === key
                    ? 'bg-[#0B1238] text-white'
                    : 'text-[#586384] hover:text-[#0B1238]'
                }`}
              >
                {label} <span className="font-mono-num opacity-70 ml-1">{count}</span>
              </button>
            ))}
          </div>

          <div className="relative md:w-72">
            <Search
              className="w-4 h-4 text-[#586384] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-[#F8FAFE] focus:bg-white border border-[#DCE3F2] text-[#0B1238] placeholder:text-[#586384]/70 focus:outline-none focus:border-[#1E40C8]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Очистить"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#586384] hover:text-[#0B1238]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Gallery Grid or Clean Empty State */}
        {filteredDocs.length === 0 ? (
          <div className="py-16 px-6 text-center rounded-2xl bg-white/90 border border-[#E3E8F4] space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F4F6FC] text-[#1E40C8] flex items-center justify-center">
              <Award className="w-7 h-7" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#586384] max-w-md mx-auto leading-relaxed">
              {t.awardsEmpty}
            </p>
            <button
              type="button"
              onClick={() => onOpenSection(2)}
              aria-label={`Перейти в раздел 2: ${getSectionLabel(2)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>{getSectionLabel(2)}</span>
              <ArrowUpRight className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDocs.map((doc, idx) => {
              const isImg = isImageType(doc.fileType, doc.fileName);
              const isPdf = isPdfType(doc.fileType, doc.fileName);
              return (
                <motion.article
                  key={doc.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.25) }}
                  className="rounded-2xl bg-white border border-[#E3E8F4] hover:border-[#1E40C8]/40 hover:shadow-[0_18px_38px_-18px_rgba(11,18,56,0.2)] transition-all overflow-hidden flex flex-col group"
                >
                  <button
                    type="button"
                    onClick={() => setViewerDocId(doc.id)}
                    aria-label={`Открыть документ: ${doc.title}`}
                    className="relative aspect-[4/3] w-full bg-[#F4F6FB] border-b border-[#E3E8F4]/80 overflow-hidden flex items-center justify-center text-left"
                  >
                    {isImg ? (
                      <GalleryThumb doc={doc} />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-white border border-[#DCE3F2] text-[#1E40C8] flex items-center justify-center shadow-xs">
                          <FileText className="w-7 h-7" aria-hidden="true" />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-[#1E40C8]">
                          {isPdf ? 'PDF' : getFileExtensionLabel(doc.fileName)}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-[#0B1238]/0 group-hover:bg-[#0B1238]/28 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-all inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 text-[#0B1238] text-xs font-semibold shadow-md">
                        <Eye className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
                        <span>{t.open}</span>
                      </span>
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenSection(doc.sectionId)}
                        aria-label={`Перейти в раздел ${doc.sectionId}: ${getSectionLabel(doc.sectionId)}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E40C8] hover:underline mb-1"
                      >
                        <span className="font-mono-num">
                          {String(doc.sectionId).padStart(2, '0')}
                        </span>
                        <span>· {getSectionLabel(doc.sectionId)}</span>
                      </button>
                      <h2 className="text-sm font-bold text-[#0B1238] leading-snug line-clamp-2">
                        {doc.title}
                      </h2>
                      {doc.description && (
                        <p className="text-xs text-[#586384] mt-1 line-clamp-2 leading-relaxed">
                          {doc.description}
                        </p>
                      )}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#586384] flex items-center justify-between pt-2 border-t border-[#F0F3FA]">
                      <span>{doc.dateLabel || '2026'}</span>
                      <span>{formatFileSize(doc.fileSize)}</span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      <DocumentViewerModal
        documents={filteredDocs}
        activeDocId={viewerDocId}
        onClose={() => setViewerDocId(null)}
        onNavigate={(id) => setViewerDocId(id)}
      />
    </section>
  );
}
