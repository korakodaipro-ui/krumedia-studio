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
            initial={{ opacity: 0, y: -26, scale: 0.72, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -20, scale: 0.8, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 460, damping: 28, mass: 0.7 }}
            className={`dynamic-toast ${notice.tone === 'error' ? 'error' : ''}`.trim()}
          >
            <span className="island-wave" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>{notice.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
