'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Megaphone, X } from 'lucide-react';
import { useStudio } from '@/lib/studioContext';

export const AnnouncementBar: React.FC = () => {
  const { announcement, announcementDismissed, dismissAnnouncement, focusMode } = useStudio();

  const shouldShow =
    !focusMode && announcement.enabled && announcement.message.trim().length > 0 && !announcementDismissed;

  const isAmber = announcement.tone === 'amber';

  return (
    <AnimatePresence initial={false}>
      {shouldShow && (
        <motion.div
          key="announcement-bar"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div
            className={`relative flex items-center justify-center gap-3 px-4 py-2.5 text-sm border-b ${
              isAmber
                ? 'bg-amber-50/95 text-amber-950 border-amber-200/70'
                : 'bg-indigo-600 text-white border-indigo-700/40'
            }`}
            role="region"
            aria-label="ประกาศจากผู้สอน"
          >
            <div className="mx-auto flex max-w-6xl items-center justify-center gap-2.5 pr-7 text-center">
              <span
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  isAmber ? 'bg-amber-400/25 text-amber-700' : 'bg-white/15 text-amber-300'
                }`}
              >
                <Megaphone size={13} strokeWidth={2.2} />
              </span>
              <p className="font-medium leading-snug">{announcement.message}</p>
            </div>

            <button
              id="btn-dismiss-announcement"
              type="button"
              onClick={dismissAnnouncement}
              aria-label="ปิดแถบประกาศ"
              className={`absolute right-3 inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                isAmber
                  ? 'text-amber-700 hover:bg-amber-200/60'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
