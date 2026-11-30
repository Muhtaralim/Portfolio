import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Link2, QrCode, Smartphone, X } from 'lucide-react';
import { CuratorProfileData } from '../data/portfolioData';
import { useFocusTrap } from '../lib/useFocusTrap';

interface QrCodeModalProps {
  open: boolean;
  profile: CuratorProfileData;
  onClose: () => void;
}

type LinkScope = 'home' | 'current' | 'custom';

function getRootUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

function getCurrentUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.href;
}

export function QrCodeModal({ open, profile, onClose }: QrCodeModalProps) {
  const [scope, setScope] = useState<LinkScope>('home');
  const [customUrl, setCustomUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;
    setScope('home');
    setCustomUrl(getRootUrl());
    setCopied(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const activeUrl =
    scope === 'home'
      ? getRootUrl()
      : scope === 'current'
        ? getCurrentUrl()
        : customUrl.trim() || getRootUrl();

  const hasCurrentHash =
    typeof window !== 'undefined' &&
    window.location.hash !== '' &&
    window.location.hash !== '#cover';

  useEffect(() => {
    if (!open || !activeUrl) return;
    let cancelled = false;

    void QRCode.toDataURL(activeUrl, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0B1238',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeUrl]);

  const handleCopyLink = async () => {
    if (!activeUrl) return;
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadCard = async () => {
    if (!activeUrl || downloading) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const W = 1080;
      const H = 1360;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clean Alabaster card background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Top Imperial Navy header banner
      ctx.fillStyle = '#0B1238';
      ctx.fillRect(0, 0, W, 280);

      // Champagne gold accent stripe
      ctx.fillStyle = '#F5C431';
      ctx.fillRect(0, 280, W, 10);

      // Header typography
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F5C431';
      ctx.font = '600 28px Manrope, system-ui, sans-serif';
      ctx.fillText('ЭЛЕКТРОННОЕ ПОРТФОЛИО · 2026', W / 2, 96);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 52px "Playfair Display", Georgia, serif';
      ctx.fillText(profile.contestTitle, W / 2, 174);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 26px Manrope, system-ui, sans-serif';
      ctx.fillText(`${profile.fullName} · ${profile.groupName}`, W / 2, 232);

      // High-res QR canvas with Error Correction High
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, activeUrl, {
        width: 680,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#0B1238',
          light: '#FFFFFF',
        },
      });

      // Subtle framed QR block
      const boxSize = 724;
      const boxX = (W - boxSize) / 2;
      const boxY = 365;
      ctx.strokeStyle = '#E3E8F4';
      ctx.lineWidth = 4;
      ctx.strokeRect(boxX, boxY, boxSize, boxSize);
      ctx.drawImage(qrCanvas, boxX + 22, boxY + 22, 680, 680);

      // Bottom scan caption
      ctx.fillStyle = '#0B1238';
      ctx.font = '700 34px Manrope, system-ui, sans-serif';
      ctx.fillText('Наведите камеру телефона', W / 2, 1175);

      ctx.fillStyle = '#586384';
      ctx.font = '500 24px Manrope, system-ui, sans-serif';
      ctx.fillText('чтобы открыть интерактивное портфолио куратора', W / 2, 1222);

      // Subtle URL footer
      ctx.fillStyle = '#1E40C8';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      const displayUrl = activeUrl.length > 64 ? `${activeUrl.slice(0, 61)}...` : activeUrl;
      ctx.fillText(displayUrl, W / 2, 1295);

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `portfolio-2026-qr.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setDownloading(false);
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
          aria-labelledby="qr-modal-title"
          className="fixed inset-0 z-[140] flex items-center justify-center p-3 sm:p-4 no-print"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1238]/65 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-white border border-[#E3E8F4] shadow-2xl"
          >
            {/* Imperial Navy Header */}
            <div className="px-5 py-4 bg-imperial-banner text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-[#F5C431]/35 text-[#F5C431] flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 id="qr-modal-title" className="font-display text-lg font-bold leading-tight">
                    QR-код портфолио
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                    {profile.fullName} · {profile.groupName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно QR-кода"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Target link switcher */}
              <div
                role="group"
                aria-label="Выбор ссылки для QR-кода"
                className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F6FC] border border-[#E3E8F4]"
              >
                <button
                  type="button"
                  aria-pressed={scope === 'home'}
                  onClick={() => setScope('home')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    scope === 'home'
                      ? 'bg-[#0B1238] text-white shadow-2xs'
                      : 'text-[#586384] hover:text-[#0B1238]'
                  }`}
                >
                  Главная
                </button>
                <button
                  type="button"
                  aria-pressed={scope === 'current'}
                  disabled={!hasCurrentHash}
                  onClick={() => setScope('current')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none ${
                    scope === 'current'
                      ? 'bg-[#0B1238] text-white shadow-2xs'
                      : 'text-[#586384] hover:text-[#0B1238]'
                  }`}
                >
                  Этот раздел
                </button>
                <button
                  type="button"
                  aria-pressed={scope === 'custom'}
                  onClick={() => setScope('custom')}
                  className={`col-span-2 sm:col-span-1 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    scope === 'custom'
                      ? 'bg-[#0B1238] text-white shadow-2xs'
                      : 'text-[#586384] hover:text-[#0B1238]'
                  }`}
                >
                  Своя ссылка
                </button>
              </div>

              {scope === 'custom' && (
                <div>
                  <label
                    htmlFor="qr-custom-url-input"
                    className="block text-xs font-semibold text-[#586384] mb-1.5"
                  >
                    Адрес сайта для QR-кода
                  </label>
                  <div className="relative">
                    <Link2
                      className="w-4 h-4 text-[#586384] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="qr-custom-url-input"
                      type="url"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#DCE3F2] bg-[#F8FAFE] focus:bg-white focus:outline-none focus:border-[#1E40C8] text-[#0B1238]"
                    />
                  </div>
                </div>
              )}

              {/* Crisp Scannable QR Preview Card */}
              <div className="flex flex-col items-center">
                <div className="p-4 rounded-2xl bg-white border border-[#DCE3F2] shadow-[0_14px_34px_-18px_rgba(11,18,56,0.22)]">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR-код для открытия сайта ${activeUrl}`}
                      className="w-52 h-52 sm:w-60 sm:h-60 block rounded-lg"
                    />
                  ) : (
                    <div className="w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center text-xs text-[#586384]">
                      Генерация QR-кода...
                    </div>
                  )}
                </div>

                <div className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#586384] text-center">
                  <Smartphone className="w-3.5 h-3.5 text-[#1E40C8] shrink-0" aria-hidden="true" />
                  <span>Наведите камеру телефона, чтобы открыть портфолио</span>
                </div>

                <div className="mt-2 w-full px-3 py-2 rounded-xl bg-[#F6F8FC] border border-[#E3E8F4] text-[11px] font-mono-num text-[#586384] truncate text-center">
                  {activeUrl}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleDownloadCard()}
                  disabled={!qrDataUrl || downloading}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0B1238] hover:bg-[#1E40C8] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs min-h-[44px] disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-[#F5C431]" aria-hidden="true" />
                  <span>{downloading ? 'Сохранение...' : 'Скачать PNG'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F4F6FC] hover:bg-[#EAEFFA] text-[#0B1238] text-xs sm:text-sm font-semibold transition-colors min-h-[44px]"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      <span className="text-emerald-700">Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#1E40C8]" aria-hidden="true" />
                      <span>Копировать ссылку</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
