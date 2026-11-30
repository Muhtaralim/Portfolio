import { Lock, Printer, QrCode, Unlock } from 'lucide-react';
import { CuratorProfileData, PORTFOLIO_SECTIONS } from '../data/portfolioData';
import { AppLang, UI_TEXT } from '../lib/i18n';

interface FooterProps {
  profile: CuratorProfileData;
  totalDocuments: number;
  totalNotes: number;
  totalReviews: number;
  isEditMode: boolean;
  lang: AppLang;
  onGoCover: () => void;
  onGoContents: () => void;
  onOpenAwards: () => void;
  onOpenReviews: () => void;
  onOpenFullPrint: () => void;
  onRequestEditMode: () => void;
  onExitEditMode: () => void;
  onOpenQr: () => void;
}

export function Footer({
  profile,
  totalDocuments,
  totalNotes,
  totalReviews,
  isEditMode,
  lang,
  onGoCover,
  onGoContents,
  onOpenAwards,
  onOpenReviews,
  onOpenFullPrint,
  onRequestEditMode,
  onExitEditMode,
  onOpenQr,
}: FooterProps) {
  const t = UI_TEXT[lang];
  const totalMaterials = totalDocuments + totalNotes + totalReviews;

  return (
    <footer className="relative z-10 border-t border-[#E3E8F4]/90 bg-white/85 backdrop-blur-md no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#586384]">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1 text-center md:text-left">
          <span className="font-semibold text-[#0B1238]">{profile.fullName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-[#1E40C8] font-semibold">{profile.groupName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">
            {PORTFOLIO_SECTIONS.length} {t.sectionsWord}
            {totalMaterials > 0 ? ` · ${totalMaterials} ${t.filesWord}` : ''}
          </span>
        </div>

        <nav
          aria-label="Навигация в подвале"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-5 font-medium"
        >
          <button
            type="button"
            onClick={onGoCover}
            aria-label={`Перейти на страницу: ${t.navHome}`}
            className="hover:text-[#0B1238] transition-colors whitespace-nowrap py-1"
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={onGoContents}
            aria-label={`Перейти на страницу: ${t.navContents}`}
            className="hover:text-[#0B1238] transition-colors whitespace-nowrap py-1"
          >
            {t.navContents}
          </button>
          <button
            type="button"
            onClick={onOpenAwards}
            aria-label={`Перейти на страницу: ${t.navAwards}`}
            className="hover:text-[#0B1238] transition-colors whitespace-nowrap py-1"
          >
            {t.navAwards}
          </button>
          <button
            type="button"
            onClick={onOpenReviews}
            aria-label={`Перейти на страницу: ${t.navReviews}`}
            className="hover:text-[#0B1238] transition-colors whitespace-nowrap py-1"
          >
            {t.navReviews}
          </button>
          <button
            type="button"
            onClick={onOpenFullPrint}
            aria-label={`Открыть сводную печать: ${t.fullPrint}`}
            className="inline-flex items-center gap-1.5 hover:text-[#0B1238] transition-colors whitespace-nowrap py-1"
          >
            <Printer className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
            <span>{t.fullPrint}</span>
          </button>
          <button
            type="button"
            onClick={onOpenQr}
            aria-label={`Открыть ${t.qrCode}`}
            className="inline-flex items-center gap-1.5 text-[#1E40C8] hover:text-[#0B1238] font-semibold transition-colors whitespace-nowrap py-1"
          >
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.qrCode}</span>
          </button>
          {isEditMode ? (
            <button
              type="button"
              onClick={onExitEditMode}
              aria-label={`${t.exitEdit} из режима редактирования`}
              className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-900 font-semibold transition-colors whitespace-nowrap py-1"
            >
              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.exitEdit}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestEditMode}
              aria-label={`Включить ${t.editModeBtn}`}
              className="inline-flex items-center gap-1.5 text-[#586384] hover:text-[#0B1238] transition-colors whitespace-nowrap py-1"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.editModeBtn}</span>
            </button>
          )}
        </nav>
      </div>
    </footer>
  );
}
