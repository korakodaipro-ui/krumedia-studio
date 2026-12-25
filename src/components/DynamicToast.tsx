import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ToastNotice } from '../types';

interface DynamicToastProps {
  notice: ToastNotice | null;
}

export const DynamicToast: React.FC<DynamicToastProps> = ({ notice }) => {
  return (
    <div className="dynamic-toast-wrap" aria-live="polite" role="status">
      <AnimatePresence mode="wait">
        {notice && (
          <motion.div
            key={notice.id}
            initial={{ opacity: 0, y: -18, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            className={`dynamic-toast ${notice.tone === 'error' ? 'error' : ''}`.trim()}
          >
            <span className="dynamic-toast-dot" />
            <span>{notice.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
