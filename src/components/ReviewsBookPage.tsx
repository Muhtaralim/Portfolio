import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  HeartHandshake,
  Pencil,
  Plus,
  Quote,
  Trash2,
  X,
} from 'lucide-react';
import { AppLang, UI_TEXT } from '../lib/i18n';
import { PortfolioReviewRecord, ReviewAuthorRole } from '../lib/portfolioStorage';

interface ReviewsBookPageProps {
  reviews: PortfolioReviewRecord[];
  isEditMode: boolean;
  lang: AppLang;
  onGoContents: () => void;
  onSaveReview: (input: {
    id?: string;
    authorName: string;
    authorRole: ReviewAuthorRole;
    authorMeta: string;
    message: string;
    dateLabel: string;
  }) => Promise<void>;
  onDeleteReview: (id: string) => Promise<void>;
}

export function ReviewsBookPage({
  reviews,
  isEditMode,
  lang,
  onGoContents,
  onSaveReview,
  onDeleteReview,
}: ReviewsBookPageProps) {
  const t = UI_TEXT[lang];
  const [roleFilter, setRoleFilter] = useState<'all' | ReviewAuthorRole>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState<ReviewAuthorRole>('student');
  const [authorMeta, setAuthorMeta] = useState('');
  const [message, setMessage] = useState('');
  const [dateLabel, setDateLabel] = useState(() => new Date().getFullYear().toString());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditMode) {
      setShowForm(false);
      setEditingId(null);
    }
  }, [isEditMode]);

  const roleLabels: Record<ReviewAuthorRole, string> = {
    student: t.roleStudent,
    parent: t.roleParent,
    colleague: t.roleColleague,
  };

  const filtered = useMemo(() => {
    if (roleFilter === 'all') return reviews;
    return reviews.filter((r) => r.authorRole === roleFilter);
  }, [reviews, roleFilter]);

  const openNew = () => {
    setEditingId(null);
    setAuthorName('');
    setAuthorRole('student');
    setAuthorMeta('');
    setMessage('');
    setDateLabel(
      new Date().toLocaleDateString('ru-RU', {
        month: 'long',
        year: 'numeric',
      })
    );
    setShowForm(true);
  };

  const openEdit = (rev: PortfolioReviewRecord) => {
    setEditingId(rev.id);
    setAuthorName(rev.authorName);
    setAuthorRole(rev.authorRole);
    setAuthorMeta(rev.authorMeta);
    setMessage(rev.message);
    setDateLabel(rev.dateLabel);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !message.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSaveReview({
        id: editingId || undefined,
        authorName: authorName.trim(),
        authorRole,
        authorMeta: authorMeta.trim(),
        message: message.trim(),
        dateLabel: dateLabel.trim() || '2026',
      });
      setShowForm(false);
      setEditingId(null);
      setAuthorName('');
      setAuthorMeta('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="reviews-book-heading"
      className="relative min-h-[calc(100dvh-4rem)] py-6 sm:py-12"
    >
      <div className="relative max-w-5xl mx-auto px-4 sm:px-8 space-y-7">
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

          {isEditMode && !showForm && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs min-h-[40px]"
            >
              <Plus className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
              <span>{t.addReview}</span>
            </button>
          )}
        </div>

        {/* Hero Banner */}
        <div className="rounded-[24px] sm:rounded-[28px] bg-imperial-banner text-white px-5 sm:px-10 py-7 sm:py-10 relative overflow-hidden shadow-[0_24px_60px_-28px_rgba(11,18,56,0.28)]">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#F5C431]/35 text-[#F5C431] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="reviews-book-heading"
                className="font-display text-2xl sm:text-4xl font-bold tracking-tight"
              >
                {t.reviewsTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                {t.reviewsSubtitle}
              </p>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#F5C431] via-[#F5C431]/40 to-transparent"
          />
        </div>

        {/* Add / Edit Review Form (Edit Mode Only) */}
        {isEditMode && showForm && (
          <form
            onSubmit={handleSubmit}
            className="p-5 sm:p-6 rounded-2xl bg-white border border-[#1E40C8]/35 shadow-sm space-y-4 no-print"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0B1238]">
                {editingId ? 'Редактировать отзыв' : t.addReview}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Закрыть форму"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#586384] hover:bg-[#F2F5FC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#586384] mb-1">
                  Имя автора *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Например: Айгерим Нурланова"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:outline-none focus:border-[#1E40C8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#586384] mb-1">
                  Кто оставил отзыв
                </label>
                <select
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value as ReviewAuthorRole)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:outline-none focus:border-[#1E40C8]"
                >
                  <option value="student">{t.roleStudent}</option>
                  <option value="parent">{t.roleParent}</option>
                  <option value="colleague">{t.roleColleague}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#586384] mb-1">
                  Подпись / группа / должность
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={authorMeta}
                  onChange={(e) => setAuthorMeta(e.target.value)}
                  placeholder="Например: Студентка группы 4ПВТ-23-2"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:outline-none focus:border-[#1E40C8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#586384] mb-1">
                  Дата / год
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder="2026"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:outline-none focus:border-[#1E40C8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#586384] mb-1">
                Текст отзыва или благодарности *
              </label>
              <textarea
                rows={4}
                required
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Введите слова благодарности, впечатления о работе куратора..."
                className="w-full px-3.5 py-3 text-sm rounded-xl border border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:outline-none focus:border-[#1E40C8] resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#586384] hover:bg-[#F2F5FC]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <Check className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
                <span>{submitting ? 'Сохранение...' : 'Сохранить'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Role Filter */}
        {reviews.length > 0 && (
          <div
            role="group"
            aria-label="Фильтр отзывов по автору"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#E3E8F4] shadow-2xs max-w-full overflow-x-auto no-scrollbar"
          >
            {(
              [
                ['all', t.reviewsAll],
                ['student', t.roleStudent],
                ['parent', t.roleParent],
                ['colleague', t.roleColleague],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRoleFilter(key)}
                aria-pressed={roleFilter === key}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  roleFilter === key
                    ? 'bg-[#0B1238] text-white'
                    : 'text-[#586384] hover:text-[#0B1238]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Reviews Grid or Empty State */}
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center rounded-2xl bg-white/90 border border-[#E3E8F4] space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F4F6FC] text-[#1E40C8] flex items-center justify-center">
              <Quote className="w-7 h-7" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#586384] max-w-md mx-auto leading-relaxed">
              {t.reviewsEmpty}
            </p>
            {isEditMode && !showForm && (
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <Plus className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
                <span>{t.addReview}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((rev, idx) => (
              <motion.article
                key={rev.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.24) }}
                className="p-6 rounded-2xl bg-white border border-[#E3E8F4] shadow-[0_14px_34px_-22px_rgba(11,18,56,0.16)] flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F4F6FC] text-[#1E40C8] text-[11px] font-semibold">
                      {roleLabels[rev.authorRole]}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="font-mono-num text-[11px] text-[#586384]">
                        {rev.dateLabel}
                      </span>
                      {isEditMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(rev)}
                            aria-label={`Редактировать отзыв: ${rev.authorName}`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#586384] hover:text-[#1E40C8] hover:bg-[#F4F6FC] no-print"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteReview(rev.id)}
                            aria-label={`Удалить отзыв: ${rev.authorName}`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#586384] hover:text-rose-600 hover:bg-rose-50 no-print"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-sm sm:text-[15px] text-[#1C254B] leading-relaxed whitespace-pre-line">
                    «{rev.message}»
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[#F0F3FA]">
                  <div className="font-display text-base font-bold text-[#0B1238]">
                    {rev.authorName}
                  </div>
                  {rev.authorMeta && (
                    <div className="text-xs text-[#586384] mt-0.5">{rev.authorMeta}</div>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
