import React from 'react';
import { motion } from 'motion/react';
import type { FestivalMotif, WebsiteTheme } from '../data/themes';

interface FestivalThemeLayerProps {
  theme: WebsiteTheme;
  animationEnabled: boolean;
}

const MotifBadgeIcon: React.FC<{ motif: FestivalMotif }> = ({ motif }) => {
  switch (motif) {
    case 'diya':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M12 2C13.5 5 14.5 6.8 14.5 8.5C14.5 9.9 13.4 11 12 11C10.6 11 9.5 9.9 9.5 8.5C9.5 6.8 10.5 5 12 2Z" fill="#F59E0B" />
          <path d="M4 13H20C19.2 17.2 16 20 12 20C8 20 4.8 17.2 4 13Z" fill="#B45309" />
        </svg>
      );
    case 'ramzan':
    case 'eid-fitr':
    case 'eid-adha':
    case 'milad':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path
            d="M14.5 3.5A8.5 8.5 0 1 0 20.5 16.8A7 7 0 1 1 14.5 3.5Z"
            fill="#F59E0B"
          />
          <path
            d="M17.5 6.5L18.2 8.2L20 8.4L18.6 9.6L19 11.4L17.5 10.4L16 11.4L16.4 9.6L15 8.4L16.8 8.2Z"
            fill="#FBBF24"
          />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M12 2V5M8 7H16L17.5 14L14.5 19H9.5L6.5 14L8 7Z" stroke="#F59E0B" strokeWidth="1.8" fill="#FEF3C7" />
          <circle cx="12" cy="12.5" r="2" fill="#D97706" />
        </svg>
      );
    case 'kite':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M12 3L20 10L12 19L4 10L12 3Z" fill="#0EA5E9" />
          <path d="M12 3L12 19M4 10L20 10" stroke="#FDE047" strokeWidth="1.3" />
          <path d="M12 19C13.5 20.5 11.5 22 13.5 23" stroke="#EF4444" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'holi':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <circle cx="9" cy="10" r="4.5" fill="#EC4899" opacity="0.85" />
          <circle cx="15.5" cy="10" r="4" fill="#F59E0B" opacity="0.85" />
          <circle cx="12.5" cy="15" r="4" fill="#22C55E" opacity="0.85" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path
            d="M12 2L14.4 8.2L21 9L16 13.5L17.5 20L12 16.6L6.5 20L8 13.5L3 9L9.6 8.2Z"
            fill="#F59E0B"
          />
        </svg>
      );
  }
};

export const FestivalGreetingRibbon: React.FC<FestivalThemeLayerProps> = ({
  theme,
  animationEnabled,
}) => {
  if (theme.id === 'classic-crimson' || !theme.greetingText) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        backgroundColor: theme.bannerBg,
        borderColor: theme.bannerBorder,
        color: theme.bannerText,
      }}
      className="border-b px-3 py-1.5"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-center text-[11px] sm:text-xs font-semibold">
        {animationEnabled ? (
          <motion.span
            animate={{ scale: [1, 1.16, 1], rotate: [0, 4, -4, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <MotifBadgeIcon motif={theme.motif} />
          </motion.span>
        ) : (
          <MotifBadgeIcon motif={theme.motif} />
        )}
        <span>{theme.greetingText}</span>
        {animationEnabled && (
          <motion.span
            animate={{ opacity: [0.45, 1, 0.45] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden sm:inline-flex"
          >
            <MotifBadgeIcon motif={theme.motif} />
          </motion.span>
        )}
      </div>
    </motion.div>
  );
};

export const FestivalHeroAmbient: React.FC<FestivalThemeLayerProps> = ({
  theme,
  animationEnabled,
}) => {
  if (!animationEnabled || theme.motif === 'none') return null;

  const isMuslimSky =
    theme.motif === 'ramzan' ||
    theme.motif === 'eid-fitr' ||
    theme.motif === 'eid-adha' ||
    theme.motif === 'milad' ||
    theme.motif === 'lantern';

  const isKite = theme.motif === 'kite';
  const isDiya = theme.motif === 'diya';
  const isMandala = theme.motif === 'mandala' || theme.motif === 'peacock';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-14 h-56 overflow-hidden z-10 select-none"
    >
      {/* Left ambient motif */}
      {isMuslimSky && (
        <>
          <motion.div
            animate={{ y: [0, 7, 0], rotate: [-3, 3, -3] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden sm:block absolute left-4 top-2 opacity-80 drop-shadow-sm"
          >
            <svg viewBox="0 0 36 60" className="w-7 h-12">
              <line x1="18" y1="0" x2="18" y2="14" stroke="#D97706" strokeWidth="1.5" />
              <path d="M12 14H24L27 28L22 44H14L9 28L12 14Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
              <circle cx="18" cy="28" r="4" fill="#F59E0B" />
            </svg>
          </motion.div>
          <motion.div
            animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-4 sm:right-8 top-3 opacity-85"
          >
            <svg viewBox="0 0 36 36" className="w-7 h-7">
              <path
                d="M21 5A12 12 0 1 0 30 23.5A9.5 9.5 0 1 1 21 5Z"
                fill="#F59E0B"
              />
              <circle cx="25" cy="11" r="1.8" fill="#FBBF24" />
            </svg>
          </motion.div>
        </>
      )}

      {isDiya && (
        <>
          {[14, 86].map((leftPct, i) => (
            <motion.div
              key={leftPct}
              style={{ left: `${leftPct}%` }}
              animate={{ y: [0, -5, 0], opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 2.6 + i * 0.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:block absolute top-3"
            >
              <svg viewBox="0 0 32 32" className="w-7 h-7 drop-shadow">
                <path
                  d="M16 3C18 7 19.5 9.2 19.5 11.4C19.5 13.3 18 14.8 16 14.8C14 14.8 12.5 13.3 12.5 11.4C12.5 9.2 14 7 16 3Z"
                  fill="#FBBF24"
                />
                <path d="M6 17H26C24.8 22.5 20.8 26 16 26C11.2 26 7.2 22.5 6 17Z" fill="#B45309" />
              </svg>
            </motion.div>
          ))}
        </>
      )}

      {isKite && (
        <motion.div
          animate={{ x: [0, 14, -8, 0], y: [0, -8, 4, 0], rotate: [-6, 8, -6] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-6 top-4 opacity-80"
        >
          <svg viewBox="0 0 36 42" className="w-8 h-9">
            <path d="M18 3L31 15L18 30L5 15L18 3Z" fill="#0EA5E9" stroke="#FDE047" strokeWidth="1.5" />
            <path d="M18 30C21 34 15 37 19 40" stroke="#EF4444" strokeWidth="1.8" fill="none" />
          </svg>
        </motion.div>
      )}

      {isMandala && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
          className="hidden sm:block absolute right-6 top-2 opacity-30"
        >
          <svg viewBox="0 0 48 48" className="w-11 h-11">
            <circle cx="24" cy="24" r="18" fill="none" stroke={theme.particleColors[0]} strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="24" cy="24" r="11" fill="none" stroke={theme.particleColors[1]} strokeWidth="1.5" />
            <circle cx="24" cy="24" r="4" fill={theme.particleColors[0]} />
          </svg>
        </motion.div>
      )}

      {/* Subtle floating festival sparkles for all active festival themes */}
      {[
        { left: '8%', delay: 0, dur: 4.2, size: 7, color: theme.particleColors[0] },
        { left: '22%', delay: 1.1, dur: 5.0, size: 6, color: theme.particleColors[1] },
        { left: '78%', delay: 0.6, dur: 4.6, size: 7, color: theme.particleColors[2] },
        { left: '91%', delay: 1.7, dur: 4.8, size: 6, color: theme.particleColors[0] },
      ].map((p, idx) => (
        <motion.span
          key={idx}
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
          initial={{ y: 24, opacity: 0 }}
          animate={{
            y: [24, -10, -28],
            opacity: [0, 0.75, 0],
            scale: [0.8, 1.15, 0.7],
          }}
          transition={{
            duration: p.dur,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute top-12 rounded-full"
        />
      ))}
    </div>
  );
};
