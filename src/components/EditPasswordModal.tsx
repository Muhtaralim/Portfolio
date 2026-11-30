import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';

interface EditPasswordModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

const EDIT_MODE_PASSWORD = '2026';

export function EditPasswordModal({ open, onClose, onUnlock }: EditPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useFocusTrap(dialogRef, open, inputRef);

  useEffect(() => {
    if (!open) {
      setPassword('');
      setShowPassword(false);
      setError(null);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (password.trim() === EDIT_MODE_PASSWORD) {
      setError(null);
      setPassword('');
      onUnlock();
      onClose();
    } else {
      setError('Неверный пароль. Попробуйте ещё раз.');
      inputRef.current?.select();
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-password-title"
          className="fixed inset-0 z-[140] flex items-start sm:items-center justify-center p-4 pt-16 sm:pt-4 no-print"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1238]/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-sm rounded-2xl bg-white border border-[#E3E8F4] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-imperial-banner text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-[#F5C431]/35 text-[#F5C431] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="edit-password-title" className="font-display text-lg font-bold leading-tight">
                    Режим редактирования
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Доступ ко всем 15 разделам портфолио
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="edit-mode-password-input"
                  className="block text-xs font-semibold text-[#586384] mb-1.5"
                >
                  Введите пароль
                </label>
                <div className="relative">
                  <input
                    ref={inputRef}
                    id="edit-mode-password-input"
                    type={showPassword ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="off"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="••••"
                    className={`w-full pl-4 pr-11 py-3 rounded-xl border text-base font-mono-num tracking-[0.2em] text-[#0B1238] placeholder:tracking-[0.25em] placeholder:text-[#586384]/50 focus:outline-none transition-colors ${
                      error
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                        : 'border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:border-[#1E40C8]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#586384] hover:text-[#0B1238] hover:bg-[#EEF2FA] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-rose-600 mt-2">
                    {error}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#586384] hover:bg-[#F2F5FC] transition-colors min-h-[42px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs min-h-[42px]"
                >
                  <ShieldCheck className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
                  <span>Войти</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
