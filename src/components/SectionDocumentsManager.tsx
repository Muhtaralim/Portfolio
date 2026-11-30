import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  FolderUp,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { PortfolioSectionMeta } from '../data/portfolioData';
import {
  formatFileSize,
  getFileExtensionLabel,
  isImageType,
  isPdfType,
  isVideoType,
  SectionNoteRecord,
  UploadedDocumentRecord,
} from '../lib/portfolioStorage';

interface SectionDocumentsManagerProps {
  section: PortfolioSectionMeta;
  documents: UploadedDocumentRecord[];
  notes: SectionNoteRecord[];
  isEditMode: boolean;
  onOpenDocument: (docId: string) => void;
  onUploadFiles: (sectionId: number, files: File[]) => Promise<void>;
  onUpdateDocument: (doc: UploadedDocumentRecord) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
  onReorderDocument: (sectionId: number, id: string, direction: 'up' | 'down') => Promise<void>;
  onSaveNote: (
    sectionId: number,
    note: { id?: string; title: string; content: string }
  ) => Promise<SectionNoteRecord>;
  onDeleteNote: (id: string) => Promise<void>;
}

function ImageThumb({ doc }: { doc: UploadedDocumentRecord }) {
  const url = useMemo(() => URL.createObjectURL(doc.blob), [doc.blob]);
  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return (
    <img
      src={url}
      alt={doc.title}
      className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

function getFileIcon(doc: UploadedDocumentRecord) {
  if (isImageType(doc.fileType, doc.fileName)) return ImageIcon;
  if (isVideoType(doc.fileType, doc.fileName)) return Film;
  if (/\.(xls|xlsx|csv)$/i.test(doc.fileName)) return FileSpreadsheet;
  return FileText;
}

export function SectionDocumentsManager({
  section,
  documents,
  notes,
  isEditMode,
  onOpenDocument,
  onUploadFiles,
  onUpdateDocument,
  onDeleteDocument,
  onReorderDocument,
  onSaveNote,
  onDeleteNote,
}: SectionDocumentsManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Editing document metadata with real-time autosave
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editDocTitle, setEditDocTitle] = useState('');
  const [editDocDate, setEditDocDate] = useState('');
  const [editDocDesc, setEditDocDesc] = useState('');
  const docDirtyRef = useRef(false);

  // Adding / editing text notes with real-time autosave
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const noteDirtyRef = useRef(false);

  // In-section quick filter & search (shown when section has 3+ documents)
  const [docFilter, setDocFilter] = useState<'all' | 'images' | 'files'>('all');
  const [docSearch, setDocSearch] = useState('');

  useEffect(() => {
    setDocFilter('all');
    setDocSearch('');
  }, [section.id]);

  useEffect(() => {
    if (!isEditMode) {
      setShowNoteForm(false);
      setEditingDocId(null);
    }
  }, [isEditMode]);

  const latestRef = useRef({
    sectionId: section.id,
    documents,
    editingDocId,
    editDocTitle,
    editDocDate,
    editDocDesc,
    editingNoteId,
    noteTitle,
    noteContent,
    onUpdateDocument,
    onSaveNote,
  });

  useEffect(() => {
    latestRef.current = {
      sectionId: section.id,
      documents,
      editingDocId,
      editDocTitle,
      editDocDate,
      editDocDesc,
      editingNoteId,
      noteTitle,
      noteContent,
      onUpdateDocument,
      onSaveNote,
    };
  }, [
    section.id,
    documents,
    editingDocId,
    editDocTitle,
    editDocDate,
    editDocDesc,
    editingNoteId,
    noteTitle,
    noteContent,
    onUpdateDocument,
    onSaveNote,
  ]);

  // Debounced autosave for note draft
  useEffect(() => {
    if (!showNoteForm || !noteDirtyRef.current) return;
    if (!noteTitle.trim() && !noteContent.trim()) return;

    const timer = setTimeout(() => {
      noteDirtyRef.current = false;
      void onSaveNote(section.id, {
        id: editingNoteId || undefined,
        title: noteTitle.trim() || 'Текстовый блок',
        content: noteContent.trim(),
      }).then((saved) => {
        if (!editingNoteId && saved?.id) {
          setEditingNoteId(saved.id);
        }
      });
    }, 550);

    return () => clearTimeout(timer);
  }, [showNoteForm, noteTitle, noteContent, editingNoteId, section.id, onSaveNote]);

  // Debounced autosave for document metadata edits (title, date, description)
  useEffect(() => {
    if (!editingDocId || !docDirtyRef.current) return;
    const targetDoc = documents.find((d) => d.id === editingDocId);
    if (!targetDoc) return;

    const timer = setTimeout(() => {
      docDirtyRef.current = false;
      void onUpdateDocument({
        ...targetDoc,
        title: editDocTitle.trim() || targetDoc.fileName,
        dateLabel: editDocDate.trim(),
        description: editDocDesc.trim(),
      });
    }, 550);

    return () => clearTimeout(timer);
  }, [editingDocId, editDocTitle, editDocDate, editDocDesc, documents, onUpdateDocument]);

  // Flush any pending unsaved note or document metadata edits on unmount / section switch
  useEffect(() => {
    return () => {
      const cur = latestRef.current;
      if (noteDirtyRef.current && (cur.noteTitle.trim() || cur.noteContent.trim())) {
        noteDirtyRef.current = false;
        void cur.onSaveNote(cur.sectionId, {
          id: cur.editingNoteId || undefined,
          title: cur.noteTitle.trim() || 'Текстовый блок',
          content: cur.noteContent.trim(),
        });
      }
      if (docDirtyRef.current && cur.editingDocId) {
        const targetDoc = cur.documents.find((d) => d.id === cur.editingDocId);
        if (targetDoc) {
          docDirtyRef.current = false;
          void cur.onUpdateDocument({
            ...targetDoc,
            title: cur.editDocTitle.trim() || targetDoc.fileName,
            dateLabel: cur.editDocDate.trim(),
            description: cur.editDocDesc.trim(),
          });
        }
      }
    };
  }, []);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setIsUploading(true);
    try {
      await onUploadFiles(section.id, files);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (folderInputRef.current) folderInputRef.current.value = '';
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFilesSelected(e.target.files);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (!isEditMode) return;
    void handleFilesSelected(e.dataTransfer.files);
  };

  const startEditDoc = (doc: UploadedDocumentRecord) => {
    docDirtyRef.current = false;
    setEditingDocId(doc.id);
    setEditDocTitle(doc.title);
    setEditDocDate(doc.dateLabel);
    setEditDocDesc(doc.description);
  };

  const commitEditDoc = async (doc: UploadedDocumentRecord) => {
    if (docDirtyRef.current) {
      docDirtyRef.current = false;
      await onUpdateDocument({
        ...doc,
        title: editDocTitle.trim() || doc.fileName,
        dateLabel: editDocDate.trim(),
        description: editDocDesc.trim(),
      });
    }
    setEditingDocId(null);
  };

  const handleDownloadDoc = (doc: UploadedDocumentRecord) => {
    const url = URL.createObjectURL(doc.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const openNewNoteForm = () => {
    noteDirtyRef.current = false;
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
    setShowNoteForm(true);
  };

  const openEditNoteForm = (note: SectionNoteRecord) => {
    noteDirtyRef.current = false;
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setShowNoteForm(true);
  };

  const submitNote = async () => {
    if (!noteTitle.trim() && !noteContent.trim()) return;
    noteDirtyRef.current = false;
    await onSaveNote(section.id, {
      id: editingNoteId || undefined,
      title: noteTitle.trim() || 'Текстовый блок',
      content: noteContent.trim(),
    });
    setShowNoteForm(false);
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
  };

  const allImageDocs = useMemo(
    () => documents.filter((d) => isImageType(d.fileType, d.fileName)),
    [documents]
  );
  const allOtherDocs = useMemo(
    () => documents.filter((d) => !isImageType(d.fileType, d.fileName)),
    [documents]
  );

  const normalizedQuery = docSearch.trim().toLowerCase();
  const matchesQuery = (doc: UploadedDocumentRecord) => {
    if (!normalizedQuery) return true;
    return (
      doc.title.toLowerCase().includes(normalizedQuery) ||
      doc.fileName.toLowerCase().includes(normalizedQuery) ||
      doc.description.toLowerCase().includes(normalizedQuery) ||
      doc.dateLabel.toLowerCase().includes(normalizedQuery)
    );
  };

  const imageDocs = docFilter === 'files' ? [] : allImageDocs.filter(matchesQuery);
  const otherDocs = docFilter === 'images' ? [] : allOtherDocs.filter(matchesQuery);
  const showFilterBar = documents.length >= 3;
  const hasActiveFilter = docFilter !== 'all' || normalizedQuery.length > 0;
  const noFilterMatches =
    showFilterBar && hasActiveFilter && imageDocs.length === 0 && otherDocs.length === 0;
  const isEmpty = documents.length === 0 && notes.length === 0;

  return (
    <div className="space-y-8">
      {/* Upload & Note Creation Area (Edit Mode Only) */}
      {isEditMode && (
        <div className="space-y-4 no-print">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border border-dashed p-7 sm:p-9 text-center transition-all duration-200 ${
              isDragging
                ? 'border-[#1E40C8] bg-[#EEF2FF] shadow-inner'
                : 'border-[#CBD4EC] bg-gradient-to-b from-[#F8FAFE] to-[#F3F6FC] hover:border-[#1E40C8]/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleInputChange}
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.mp4,.mov"
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              {...({ webkitdirectory: '' } as Record<string, string>)}
              onChange={handleInputChange}
              className="hidden"
            />

            <div className="w-13 h-13 mx-auto mb-4 rounded-2xl bg-white border border-[#E3E8F4] text-[#1E40C8] flex items-center justify-center shadow-sm">
              <UploadCloud className="w-6 h-6" aria-hidden="true" />
            </div>

            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1238]">
              {isUploading ? 'Сохраняем файлы...' : 'Загрузите документы, фото или целую папку'}
            </h2>
            <p className="text-xs sm:text-sm text-[#586384] mt-1.5 max-w-xl mx-auto leading-relaxed">
              {section.uploadHint}
            </p>
            <p className="text-xs text-[#586384]/85 mt-1">{section.acceptedExamples}</p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-sm font-semibold transition-all shadow-xs hover:shadow-md min-h-[42px] whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
                <span>Выбрать файлы</span>
              </button>

              <button
                type="button"
                disabled={isUploading}
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F2F5FC] text-[#0B1238] border border-[#DCE3F2] text-sm font-semibold transition-colors shadow-2xs min-h-[42px] whitespace-nowrap"
              >
                <FolderUp className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
                <span>Загрузить папку</span>
              </button>

              <button
                type="button"
                onClick={openNewNoteForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F2F5FC] text-[#0B1238] border border-[#DCE3F2] text-sm font-semibold transition-colors shadow-2xs min-h-[42px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
                <span>Добавить текст</span>
              </button>
            </div>
          </div>

          {/* Inline Add/Edit Note Form */}
          {showNoteForm && (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#2548E8]/35 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F173D]">
                  {editingNoteId ? 'Редактировать текстовый блок' : 'Новый текстовый блок'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNoteForm(false)}
                  aria-label="Отменить"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:bg-[#F2F5FC]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => {
                  noteDirtyRef.current = true;
                  setNoteTitle(e.target.value);
                }}
                placeholder="Заголовок (например: Итоги семестра или Педагогическое кредо)"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-[#DCE3F2] text-[#0F173D] placeholder:text-[#5B6688]/70 focus:outline-none focus:border-[#2548E8]"
              />
              <textarea
                rows={4}
                value={noteContent}
                onChange={(e) => {
                  noteDirtyRef.current = true;
                  setNoteContent(e.target.value);
                }}
                placeholder="Введите текст, описание мероприятий, выводы или список достижений..."
                className="w-full px-4 py-3 text-sm rounded-xl border border-[#DCE3F2] text-[#0F173D] placeholder:text-[#5B6688]/70 focus:outline-none focus:border-[#2548E8] resize-y"
              />
              <div className="flex items-center justify-between gap-2.5">
                <span className="text-[11px] text-[#5B6688]">
                  Текст сохраняется автоматически в IndexedDB
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNoteForm(false)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-[#5B6688] hover:bg-[#F2F5FC]"
                  >
                    Закрыть
                  </button>
                  <button
                    type="button"
                    onClick={() => void submitNote()}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#2548E8] hover:bg-[#0F173D] text-white text-sm font-semibold transition-colors"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Готово</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Text Notes List */}
      {notes.length > 0 && (
        <section aria-labelledby="section-notes-heading" className="space-y-4">
          <h2 id="section-notes-heading" className="sr-only">
            Текстовые материалы раздела
          </h2>
          {notes.map((note) => (
            <article
              key={note.id}
              className="p-6 rounded-2xl bg-[#F7F9FC] border border-[#E5E9F5]"
            >
              <div className="flex items-start justify-between gap-4 mb-2">
                <h3 className="text-base sm:text-lg font-bold text-[#0F173D] leading-snug">
                  {note.title}
                </h3>
                {isEditMode && (
                  <div className="flex items-center gap-1 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => openEditNoteForm(note)}
                      aria-label="Редактировать текст"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:text-[#2548E8] hover:bg-white transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteNote(note.id)}
                      aria-label="Удалить текст"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:text-red-600 hover:bg-white transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm sm:text-base text-[#232D54] leading-relaxed whitespace-pre-line">
                {note.content}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* Clean In-Section Filter & Search Bar (appears when 3+ files are uploaded) */}
      {showFilterBar && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#F7F9FC] border border-[#E3E8F4] no-print">
          <div
            role="group"
            aria-label="Фильтр файлов раздела"
            className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E3E8F4] self-start max-w-full overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setDocFilter('all')}
              aria-pressed={docFilter === 'all'}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                docFilter === 'all'
                  ? 'bg-[#0B1238] text-white'
                  : 'text-[#586384] hover:text-[#0B1238]'
              }`}
            >
              Все <span className="font-mono-num opacity-75 ml-1">{documents.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setDocFilter('images')}
              aria-pressed={docFilter === 'images'}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                docFilter === 'images'
                  ? 'bg-[#0B1238] text-white'
                  : 'text-[#586384] hover:text-[#0B1238]'
              }`}
            >
              Грамоты и фото{' '}
              <span className="font-mono-num opacity-75 ml-1">{allImageDocs.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setDocFilter('files')}
              aria-pressed={docFilter === 'files'}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                docFilter === 'files'
                  ? 'bg-[#0B1238] text-white'
                  : 'text-[#586384] hover:text-[#0B1238]'
              }`}
            >
              Документы{' '}
              <span className="font-mono-num opacity-75 ml-1">{allOtherDocs.length}</span>
            </button>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-[#586384] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Поиск в разделе..."
              aria-label="Поиск файлов в этом разделе"
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-white border border-[#DCE3F2] text-[#0B1238] placeholder:text-[#586384]/70 focus:outline-none focus:border-[#1E40C8]"
            />
            {docSearch && (
              <button
                type="button"
                onClick={() => setDocSearch('')}
                aria-label="Очистить поиск"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md flex items-center justify-center text-[#586384] hover:text-[#0B1238]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {noFilterMatches && (
        <div className="py-10 px-6 text-center rounded-2xl bg-[#F7F9FC] border border-[#E3E8F4] space-y-3 no-print">
          <p className="text-sm text-[#586384]">
            По выбранному фильтру материалы в этом разделе не найдены.
          </p>
          <button
            type="button"
            onClick={() => {
              setDocFilter('all');
              setDocSearch('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#DCE3F2] text-xs font-semibold text-[#0B1238] hover:border-[#1E40C8] transition-colors"
          >
            Сбросить фильтр
          </button>
        </div>
      )}

      {/* Uploaded Images & Certificates Photo Grid */}
      {imageDocs.length > 0 && (
        <section aria-labelledby="section-images-heading">
          <div className="flex items-baseline justify-between mb-4">
            <h2 id="section-images-heading" className="text-sm font-bold text-[#0F173D]">
              Изображения, грамоты и фотоматериалы
            </h2>
            <span className="font-mono-num text-xs text-[#5B6688]">{imageDocs.length} шт.</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {imageDocs.map((doc) => {
              const isEditing = editingDocId === doc.id;
              return (
                <div
                  key={doc.id}
                  className="rounded-2xl bg-white border border-[#E3E8F4] hover:border-[#1E40C8]/35 hover:shadow-[0_16px_34px_-18px_rgba(11,18,56,0.18)] transition-all duration-200 overflow-hidden flex flex-col group"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc.id)}
                    aria-label={`Открыть документ во весь экран: ${doc.title}`}
                    className="relative aspect-[4/3] w-full bg-[#F4F6FB] border-b border-[#E3E8F4]/70 overflow-hidden block text-left"
                  >
                    <ImageThumb doc={doc} />
                    <div className="absolute inset-0 bg-[#0B1238]/0 group-hover:bg-[#0B1238]/28 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 text-[#0B1238] text-xs font-semibold shadow-md">
                        <Eye className="w-3.5 h-3.5 text-[#1E40C8]" aria-hidden="true" />
                        <span>Открыть во весь экран</span>
                      </span>
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editDocTitle}
                          onChange={(e) => {
                            docDirtyRef.current = true;
                            setEditDocTitle(e.target.value);
                          }}
                          placeholder="Название"
                          className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                        />
                        <input
                          type="text"
                          value={editDocDate}
                          onChange={(e) => {
                            docDirtyRef.current = true;
                            setEditDocDate(e.target.value);
                          }}
                          placeholder="Дата / год"
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                        />
                        <textarea
                          rows={2}
                          value={editDocDesc}
                          onChange={(e) => {
                            docDirtyRef.current = true;
                            setEditDocDesc(e.target.value);
                          }}
                          placeholder="Краткое описание"
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#5B6688]">Автосохранение</span>
                          <button
                            type="button"
                            onClick={() => void commitEditDoc(doc)}
                            className="px-3 py-1 rounded-lg bg-[#2548E8] text-white text-xs font-semibold"
                          >
                            Готово
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <h3 className="text-sm font-bold text-[#0F173D] leading-snug line-clamp-2">
                            {doc.title}
                          </h3>
                          {doc.description && (
                            <p className="text-xs text-[#5B6688] mt-1 line-clamp-2 leading-relaxed">
                              {doc.description}
                            </p>
                          )}
                          <div className="text-[11px] text-[#5B6688] mt-2 font-mono-num">
                            {doc.dateLabel} · {formatFileSize(doc.fileSize)}
                          </div>
                        </div>

                        {isEditMode && (
                          <div className="pt-2.5 border-t border-[#E5E9F5] flex items-center justify-between gap-1 no-print">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void onReorderDocument(section.id, doc.id, 'up')}
                                aria-label="Переместить раньше"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:bg-[#F2F5FC] hover:text-[#0F173D]"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void onReorderDocument(section.id, doc.id, 'down')}
                                aria-label="Переместить позже"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:bg-[#F2F5FC] hover:text-[#0F173D]"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditDoc(doc)}
                                aria-label="Редактировать подпись"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:bg-[#F2F5FC] hover:text-[#2548E8]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void onDeleteDocument(doc.id)}
                                aria-label="Удалить файл"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6688] hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Uploaded Documents List (PDF, DOCX, PPTX, XLSX, Videos, etc.) */}
      {otherDocs.length > 0 && (
        <section aria-labelledby="section-files-heading">
          <div className="flex items-baseline justify-between mb-4">
            <h2 id="section-files-heading" className="text-sm font-bold text-[#0F173D]">
              Документы и файлы
            </h2>
            <span className="font-mono-num text-xs text-[#5B6688]">{otherDocs.length} шт.</span>
          </div>

          <div className="divide-y divide-[#E5E9F5] border border-[#E5E9F5] rounded-2xl bg-white overflow-hidden">
            {otherDocs.map((doc) => {
              const Icon = getFileIcon(doc);
              const isEditing = editingDocId === doc.id;
              const canPreview =
                isPdfType(doc.fileType, doc.fileName) || isVideoType(doc.fileType, doc.fileName);

              return (
                <div key={doc.id} className="p-4 sm:p-5">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={editDocTitle}
                          onChange={(e) => {
                            docDirtyRef.current = true;
                            setEditDocTitle(e.target.value);
                          }}
                          placeholder="Название документа"
                          className="sm:col-span-2 px-3.5 py-2 text-sm rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                        />
                        <input
                          type="text"
                          value={editDocDate}
                          onChange={(e) => {
                            docDirtyRef.current = true;
                            setEditDocDate(e.target.value);
                          }}
                          placeholder="Дата / год"
                          className="px-3.5 py-2 text-sm rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={editDocDesc}
                        onChange={(e) => {
                          docDirtyRef.current = true;
                          setEditDocDesc(e.target.value);
                        }}
                        placeholder="Описание документа (необязательно)"
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DCE3F2] focus:outline-none focus:border-[#2548E8]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#5B6688]">
                          Подпись сохраняется автоматически
                        </span>
                        <button
                          type="button"
                          onClick={() => void commitEditDoc(doc)}
                          className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2548E8] rounded-lg"
                        >
                          Готово
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#F2F5FC] text-[#2548E8] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-bold text-[#0F173D] leading-snug break-words">
                            {canPreview ? (
                              <button
                                type="button"
                                onClick={() => onOpenDocument(doc.id)}
                                aria-label={`Открыть документ: ${doc.title}`}
                                className="text-left hover:text-[#2548E8] transition-colors"
                              >
                                {doc.title}
                              </button>
                            ) : (
                              doc.title
                            )}
                          </h3>
                          {doc.description && (
                            <p className="text-xs sm:text-sm text-[#5B6688] mt-1 leading-relaxed">
                              {doc.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6688] mt-1.5 font-mono-num">
                            <span className="font-semibold text-[#2548E8]">
                              {getFileExtensionLabel(doc.fileName)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatFileSize(doc.fileSize)}</span>
                            {doc.dateLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{doc.dateLabel}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                        {canPreview && (
                          <button
                            type="button"
                            onClick={() => onOpenDocument(doc.id)}
                            aria-label={`Открыть документ: ${doc.title}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F173D] hover:bg-[#2548E8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#F5C431]" aria-hidden="true" />
                            <span>Открыть</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(doc)}
                          aria-label={`Скачать файл: ${doc.title}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F2F5FC] hover:bg-[#E5EBF9] text-[#0F173D] text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 text-[#2548E8]" aria-hidden="true" />
                          <span>Скачать</span>
                        </button>
                        {isEditMode && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditDoc(doc)}
                              aria-label="Редактировать"
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5B6688] hover:bg-[#F2F5FC] hover:text-[#2548E8]"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteDocument(doc.id)}
                              aria-label="Удалить"
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5B6688] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Clean Empty State in View Mode */}
      {isEmpty && !isEditMode && (
        <div className="py-12 px-5 text-center rounded-2xl bg-[#F7F9FC] border border-[#E5E9F5]">
          <p className="text-sm text-[#586384]">
            В этот раздел пока не добавлены материалы.
          </p>
        </div>
      )}
    </div>
  );
}
