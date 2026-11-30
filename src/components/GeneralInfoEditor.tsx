import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Camera, Check, FileText, GraduationCap, Pencil, RotateCcw, X } from 'lucide-react';
import { CuratorProfileData, DEFAULT_CURATOR_PROFILE } from '../data/portfolioData';
import { CuratorPortrait } from './CuratorPortrait';

interface GeneralInfoEditorProps {
  profile: CuratorProfileData;
  customPhotoBlob: Blob | null;
  isEditMode: boolean;
  onSaveProfile: (next: CuratorProfileData) => Promise<void>;
  onSavePhoto: (blob: Blob | null) => Promise<void>;
}

export function GeneralInfoEditor({
  profile,
  customPhotoBlob,
  isEditMode,
  onSaveProfile,
  onSavePhoto,
}: GeneralInfoEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CuratorProfileData>(profile);
  const [valuesInput, setValuesInput] = useState(profile.values.join(', '));
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const isDirtyRef = useRef(false);
  const latestStateRef = useRef({ draft, valuesInput, onSaveProfile });

  useEffect(() => {
    latestStateRef.current = { draft, valuesInput, onSaveProfile };
  }, [draft, valuesInput, onSaveProfile]);

  useEffect(() => {
    if (!isEditMode) {
      setEditing(false);
    }
  }, [isEditMode]);

  useEffect(() => {
    if (!editing) {
      setDraft(profile);
      setValuesInput(profile.values.join(', '));
      isDirtyRef.current = false;
    }
  }, [profile, editing]);

  const buildProfilePayload = (d: CuratorProfileData, rawValues: string): CuratorProfileData => {
    const parsedValues = rawValues
      .split(/[,·•\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      ...d,
      values: parsedValues.length > 0 ? parsedValues : DEFAULT_CURATOR_PROFILE.values,
    };
  };

  // Real-time debounced autosave to IndexedDB while user edits profile fields
  useEffect(() => {
    if (!editing || !isDirtyRef.current) return;
    const timer = setTimeout(() => {
      isDirtyRef.current = false;
      void onSaveProfile(buildProfilePayload(draft, valuesInput));
    }, 550);

    return () => clearTimeout(timer);
  }, [draft, valuesInput, editing, onSaveProfile]);

  // Flush any pending unsaved profile edits if user navigates away mid-typing
  useEffect(() => {
    return () => {
      if (isDirtyRef.current) {
        isDirtyRef.current = false;
        const { draft: d, valuesInput: v, onSaveProfile: save } = latestStateRef.current;
        void save(buildProfilePayload(d, v));
      }
    };
  }, []);

  const customPhotoUrl = useMemo(() => {
    if (!customPhotoBlob) return null;
    return URL.createObjectURL(customPhotoBlob);
  }, [customPhotoBlob]);

  useEffect(() => {
    return () => {
      if (customPhotoUrl) URL.revokeObjectURL(customPhotoUrl);
    };
  }, [customPhotoUrl]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void onSavePhoto(file);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleSave = async () => {
    if (isDirtyRef.current) {
      isDirtyRef.current = false;
      await onSaveProfile(buildProfilePayload(draft, valuesInput));
    }
    setEditing(false);
  };

  return (
    <section
      aria-labelledby="general-info-heading"
      className="pb-10 mb-10 border-b border-[#E5E9F5]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Column: Real Portrait (from Slide 3 or user-uploaded replacement) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="py-3">
            <CuratorPortrait
              variant="hexagon"
              size="lg"
              customPhotoUrl={customPhotoUrl}
              curatorName={profile.fullName}
              groupName={profile.groupName}
            />
          </div>

          {isEditMode && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 no-print">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F2F5FC] hover:bg-[#E5EBF9] text-[#0F173D] text-xs font-semibold transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-[#2548E8]" aria-hidden="true" />
                <span>Заменить фото</span>
              </button>
              {customPhotoBlob && (
                <button
                  type="button"
                  onClick={() => void onSavePhoto(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#5B6688] hover:text-[#0F173D] hover:bg-[#F2F5FC]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Вернуть исходное</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Exact Authentic Fields from Slide 3 (with Edit Mode support) */}
        <div className="lg:col-span-7">
          {isEditMode && !editing && (
            <div className="flex justify-end mb-4 no-print">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F2F5FC] hover:bg-[#E5EBF9] text-[#0F173D] text-xs font-semibold transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-[#2548E8]" aria-hidden="true" />
                <span>Редактировать сведения</span>
              </button>
            </div>
          )}

          {editing ? (
            <div className="space-y-4 p-5 sm:p-6 rounded-2xl bg-[#F7F9FC] border border-[#2548E8]/30">
              <div className="flex items-center justify-between">
                <h2 id="general-info-heading" className="text-sm font-bold text-[#0F173D]">
                  Редактирование сведений
                </h2>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  aria-label="Закрыть"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:bg-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B6688] mb-1">ФИО</label>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => {
                    isDirtyRef.current = true;
                    setDraft({ ...draft, fullName: e.target.value });
                  }}
                  className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5B6688] mb-1">Группа</label>
                  <input
                    type="text"
                    value={draft.groupName}
                    onChange={(e) => {
                      isDirtyRef.current = true;
                      setDraft({ ...draft, groupName: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6688] mb-1">Конкурс</label>
                  <input
                    type="text"
                    value={draft.contestTitle}
                    onChange={(e) => {
                      isDirtyRef.current = true;
                      setDraft({ ...draft, contestTitle: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B6688] mb-1">Образование</label>
                <textarea
                  rows={3}
                  value={draft.education}
                  onChange={(e) => {
                    isDirtyRef.current = true;
                    setDraft({ ...draft, education: e.target.value });
                  }}
                  className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5B6688] mb-1">
                    Педагогический стаж
                  </label>
                  <input
                    type="text"
                    value={draft.teachingExperience}
                    onChange={(e) => {
                      isDirtyRef.current = true;
                      setDraft({ ...draft, teachingExperience: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6688] mb-1">
                    Стаж кураторской деятельности
                  </label>
                  <input
                    type="text"
                    value={draft.curatorialExperience}
                    onChange={(e) => {
                      isDirtyRef.current = true;
                      setDraft({ ...draft, curatorialExperience: e.target.value });
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B6688] mb-1">
                  Профессиональные ценности (через запятую)
                </label>
                <input
                  type="text"
                  value={valuesInput}
                  onChange={(e) => {
                    isDirtyRef.current = true;
                    setValuesInput(e.target.value);
                  }}
                  className="w-full px-3.5 py-2 text-sm bg-white rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="text-[11px] text-[#5B6688]">
                  Изменения сохраняются автоматически
                </span>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2548E8] hover:bg-[#0F173D] rounded-xl"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Готово</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-7">
              <div className="pb-6 border-b border-[#E3E8F4]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1E40C8] mb-1.5">
                  <FileText className="w-4 h-4 text-[#C99608]" aria-hidden="true" />
                  <span>ФИО куратора</span>
                </div>
                <h2
                  id="general-info-heading"
                  className="font-display text-2xl sm:text-3xl font-bold text-[#0B1238]"
                >
                  {profile.fullName}
                </h2>
                <p className="text-sm text-[#586384] mt-1.5">
                  Куратор группы{' '}
                  <span className="font-mono-num font-semibold text-[#1E40C8]">
                    {profile.groupName}
                  </span>
                </p>
              </div>

              <div className="pb-6 border-b border-[#E3E8F4]">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-[#1E40C8] mb-1.5">
                  <GraduationCap className="w-4 h-4 text-[#C99608]" aria-hidden="true" />
                  <span>Образование</span>
                </h3>
                <p className="text-base text-[#10183B] leading-relaxed">{profile.education}</p>
              </div>

              <div className="pb-6 border-b border-[#E3E8F4]">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-[#1E40C8] mb-3">
                  <Award className="w-4 h-4 text-[#C99608]" aria-hidden="true" />
                  <span>Стаж работы</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F8FC] border border-[#E3E8F4]">
                    <div className="text-xs text-[#586384]">Педагогический стаж</div>
                    <div className="font-mono-num text-2xl font-bold text-[#0B1238] mt-1">
                      {profile.teachingExperience}
                    </div>
                  </div>
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F8FC] border border-[#E3E8F4]">
                    <div className="text-xs text-[#586384]">Стаж кураторской деятельности</div>
                    <div className="font-mono-num text-2xl font-bold text-[#1E40C8] mt-1">
                      {profile.curatorialExperience}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#1E40C8] mb-2.5">
                  Мои профессиональные ценности
                </h3>
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-base font-medium text-[#0B1238]">
                  {profile.values.map((val, idx) => (
                    <span key={`${val}-${idx}`} className="inline-flex items-center gap-3.5">
                      <span>{val}</span>
                      {idx < profile.values.length - 1 && (
                        <span
                          className="w-1.5 h-1.5 rotate-45 bg-[#F5C431] inline-block"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
