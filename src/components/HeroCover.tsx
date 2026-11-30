import { useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, QrCode } from 'lucide-react';
import { CuratorProfileData, DEFAULT_CURATOR_PROFILE } from '../data/portfolioData';
import { AppLang, UI_TEXT } from '../lib/i18n';
import { CuratorPortrait } from './CuratorPortrait';

interface HeroCoverProps {
  profile: CuratorProfileData;
  customPhotoBlob: Blob | null;
  ready: boolean;
  lang: AppLang;
  onGoToContents: () => void;
  onOpenAbout: () => void;
  onOpenQr: () => void;
}

export function HeroCover({
  profile,
  customPhotoBlob,
  ready,
  lang,
  onGoToContents,
  onOpenAbout,
  onOpenQr,
}: HeroCoverProps) {
  const t = UI_TEXT[lang];
  const displayContestTitle =
    lang === 'kk' && profile.contestTitle === DEFAULT_CURATOR_PROFILE.contestTitle
      ? t.coverContestDefault
      : profile.contestTitle;

  const customPhotoUrl = useMemo(() => {
    if (!customPhotoBlob) return null;
    return URL.createObjectURL(customPhotoBlob);
  }, [customPhotoBlob]);

  useEffect(() => {
    return () => {
      if (customPhotoUrl) URL.revokeObjectURL(customPhotoUrl);
    };
  }, [customPhotoUrl]);

  return (
    <section
      aria-labelledby="cover-heading"
      className="relative min-h-[calc(100dvh-4rem)] flex items-center overflow-hidden py-6 sm:py-14"
    >
      <div className="relative max-w-5xl w-full mx-auto px-4 sm:px-8">
        {/* Prestigious Editorial Monograph Cover Sheet */}
        <div className="relative rounded-[24px] sm:rounded-[28px] bg-white/90 backdrop-blur-md border border-[#E3E8F4]/90 shadow-[0_28px_70px_-30px_rgba(11,18,56,0.16)] overflow-hidden">
          {/* Refined gold-to-cobalt hairline crest along top edge */}
          <div
            aria-hidden="true"
            className="h-1 w-full bg-gradient-to-r from-[#0B1238] via-[#F5C431] to-[#1E40C8]"
          />

          <div className="p-5 sm:p-10 lg:p-14">
            {/* Top Hero Lockup: Title Directly Next to Curator Portrait */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-10">
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                  transition={{ duration: 0.45, delay: 0.05 }}
                  className="flex items-center justify-center sm:justify-start gap-2.5 sm:gap-3 text-xs sm:text-sm font-medium text-[#586384] mb-3.5 sm:mb-5"
                >
                  <span className="w-7 sm:w-8 h-[1.5px] bg-[#D9A404]" aria-hidden="true" />
                  <span>{t.coverTag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#1E40C8] font-semibold">2026</span>
                </motion.div>

                <motion.h1
                  id="cover-heading"
                  initial={{ opacity: 0, y: 16 }}
                  animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
                  transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-[34px] sm:text-5xl md:text-6xl lg:text-[68px] font-bold tracking-tight text-[#0B1238] leading-[1.04]"
                >
                  {t.coverHeading}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                  transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display italic text-[22px] sm:text-[28px] md:text-3xl lg:text-[38px] font-medium text-[#1E40C8] mt-2 sm:mt-2.5 leading-snug"
                >
                  {displayContestTitle}
                </motion.p>
              </div>

              {/* Curator Photo Directly Alongside Title */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="shrink-0 mx-auto sm:mx-0"
              >
                <div className="w-44 sm:w-48 md:w-56 lg:w-60 p-2 rounded-[22px] bg-[#F6F8FC] border border-[#E3E8F4] shadow-sm">
                  <CuratorPortrait
                    variant="editorial"
                    customPhotoUrl={customPhotoUrl}
                    curatorName={profile.fullName}
                    groupName={profile.groupName}
                    showCaption={false}
                    className="shadow-xs"
                  />
                </div>
              </motion.div>
            </div>

            {/* Authentic Curator Details Row */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="mt-8 sm:mt-10 pt-7 border-t border-[#E3E8F4] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6"
            >
              <div className="sm:col-span-2">
                <div className="text-xs text-[#586384] mb-1">{t.curatorLabel}</div>
                <div className="text-base sm:text-lg font-bold text-[#0B1238] leading-snug">
                  {profile.fullName}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#586384] mb-1">{t.groupLabel}</div>
                <div className="font-mono-num text-base sm:text-lg font-bold text-[#1E40C8]">
                  {profile.groupName}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#586384] mb-1">{t.experienceLabel}</div>
                <div className="text-sm sm:text-base font-semibold text-[#0B1238]">
                  <span className="font-mono-num">{profile.teachingExperience}</span>
                  <span className="text-[#586384] font-normal"> · {t.curatorExpShort} </span>
                  <span className="font-mono-num text-[#1E40C8]">
                    {profile.curatorialExperience}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Primary CTA -> Page 2 (Contents) + Secondary link to Section 1 & QR */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.5, delay: 0.36 }}
              className="mt-7 sm:mt-9 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3"
            >
              <button
                type="button"
                onClick={onGoToContents}
                aria-label={`${t.openContents} — перейти ко всем разделам портфолио`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 sm:py-4 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-sm sm:text-base font-semibold transition-all duration-200 shadow-[0_14px_30px_-12px_rgba(11,18,56,0.45)] hover:shadow-[0_18px_36px_-12px_rgba(30,64,200,0.45)] hover:-translate-y-0.5 min-h-[50px] group whitespace-nowrap"
              >
                <span>{t.openContents}</span>
                <ArrowRight
                  className="w-4 h-4 text-[#F5C431] transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onOpenAbout}
                aria-label={`Перейти в раздел 1: ${t.navAbout}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#F4F6FC] hover:bg-[#EAEFFA] text-[#0B1238] text-sm font-semibold transition-colors min-h-[50px] whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
                <span>{t.navAbout}</span>
              </button>

              <button
                type="button"
                onClick={onOpenQr}
                aria-label={`Открыть ${t.qrCode} для быстрого доступа к сайту`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#F4F6FC] border border-[#DCE3F2] text-[#0B1238] text-sm font-semibold transition-colors min-h-[50px] whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
                <span>{t.qrCode}</span>
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
