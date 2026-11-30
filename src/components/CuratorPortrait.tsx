import { useState } from 'react';
import { DEFAULT_CURATOR_PROFILE } from '../data/portfolioData';

interface CuratorPortraitProps {
  variant?: 'editorial' | 'hexagon';
  size?: 'md' | 'lg';
  customPhotoUrl?: string | null;
  curatorName?: string;
  groupName?: string;
  showCaption?: boolean;
  className?: string;
}

export function CuratorPortrait({
  variant = 'editorial',
  size = 'lg',
  customPhotoUrl = null,
  curatorName = DEFAULT_CURATOR_PROFILE.fullName,
  groupName = DEFAULT_CURATOR_PROFILE.groupName,
  showCaption = true,
  className = '',
}: CuratorPortraitProps) {
  const [imgError, setImgError] = useState(false);

  if (variant === 'editorial') {
    return (
      <div
        className={`relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-[#EEF2FA] border border-[#E3E8F4] ${className}`}
      >
        {customPhotoUrl ? (
          <img
            src={customPhotoUrl}
            alt={`Портрет куратора — ${curatorName}`}
            className="w-full h-full object-cover object-top"
          />
        ) : !imgError ? (
          <img
            src="/assets/aistudio/image_39943205.png"
            alt={`Портрет куратора — ${curatorName}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute max-w-none pointer-events-none select-none"
            style={{
              width: '516%',
              height: 'auto',
              left: '-56.2%',
              top: '-55.0%',
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0B1238] text-white p-6 text-center">
            <span className="font-display text-4xl font-bold text-[#F5C431]">ИН</span>
            <span className="text-xs mt-2 text-slate-200">{curatorName}</span>
          </div>
        )}
        {showCaption && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B1238]/80 via-[#0B1238]/25 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <div className="text-xs text-[#F5C431] font-medium">Группа {groupName}</div>
              <div className="font-display text-base font-semibold leading-snug mt-0.5">
                {curatorName}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  const sizeClasses = size === 'md' ? 'w-52 sm:w-64' : 'w-56 sm:w-72 lg:w-[310px]';

  return (
    <div className={`relative inline-block select-none ${sizeClasses} ${className}`}>
      <svg
        viewBox="0 0 116 100"
        className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] overflow-visible"
        aria-hidden="true"
      >
        <polygon
          points="29,3 87,3 114,50 87,97 29,97 2,50"
          fill="none"
          stroke="#F5C431"
          strokeWidth="2.2"
          strokeLinejoin="round"
          transform="rotate(-7 58 50)"
        />
        <polygon
          points="29,3 87,3 114,50 87,97 29,97 2,50"
          fill="none"
          stroke="#2548E8"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          transform="rotate(5 58 50)"
        />
      </svg>

      <div className="relative w-full aspect-[1.1547/1] clip-hexagon bg-[#E5E9F5] overflow-hidden shadow-md">
        {customPhotoUrl ? (
          <img
            src={customPhotoUrl}
            alt={`Портрет куратора — ${curatorName}`}
            className="w-full h-full object-cover object-top"
          />
        ) : !imgError ? (
          <img
            src="/assets/aistudio/image_39943205.png"
            alt={`Портрет куратора — ${curatorName}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute max-w-none pointer-events-none"
            style={{
              width: '269%',
              height: 'auto',
              left: '-5.4%',
              top: '-41.0%',
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0F173D] text-white p-4 text-center">
            <span className="font-display text-3xl font-bold text-[#F5C431]">ИН</span>
          </div>
        )}
      </div>
    </div>
  );
}
