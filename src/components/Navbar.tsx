import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Home, Moon, PlayCircle, Share2, SlidersHorizontal, Sun } from 'lucide-react';
import type { AppView } from '../types';
import { MagneticButton } from './MotionPrimitives';

interface NavbarProps {
  siteTitle: string;
  activeView: AppView;
  theme: 'light' | 'dark';
  isTeacherAuthorized: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: 'home' | 'topics' | 'videos' | 'admin') => void;
  onCopyShareLink: () => void;
}

const PUBLIC_NAV_ITEMS: Array<{
  id: 'home' | 'topics' | 'videos';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'หน้าหลัก', shortLabel: 'หน้าหลัก', icon: Home },
  { id: 'topics', label: 'หัวข้อการสอน', shortLabel: 'หัวข้อ', icon: BookOpen },
  { id: 'videos', label: 'วิดีโอสื่อการสอน', shortLabel: 'วิดีโอ', icon: PlayCircle },
];

const TEACHER_NAV_ITEM = {
  id: 'admin' as const,
  label: 'หลังบ้านคุณครู',
  shortLabel: 'หลังบ้าน',
  icon: SlidersHorizontal,
};

function getHighlightedTab(activeView: AppView): 'home' | 'topics' | 'videos' | 'admin' {
  if (activeView === 'topic-detail' || activeView === 'topics') return 'topics';
  if (activeView === 'lesson' || activeView === 'videos') return 'videos';
  if (activeView === 'admin') return 'admin';
  return 'home';
}

export const Navbar: React.FC<NavbarProps> = ({
  siteTitle,
  activeView,
  theme,
  isTeacherAuthorized,
  onToggleTheme,
  onNavigate,
  onCopyShareLink,
}) => {
  const highlighted = getHighlightedTab(activeView);
  const navItems = isTeacherAuthorized
    ? [...PUBLIC_NAV_ITEMS, TEACHER_NAV_ITEM]
    : PUBLIC_NAV_ITEMS;

  return (
    <>
      <header className="top-nav-wrap">
        <motion.nav
          initial={{ opacity: 0, y: -16, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="top-nav"
          aria-label="เมนูหลัก"
        >
          <div className="nav-pills">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = highlighted === item.id;
              return (
                <motion.button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onNavigate(item.id)}
                  className={`nav-pill-btn ${isActive ? 'active' : ''}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="top-nav-pill"
                      className="nav-pill-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    />
                  )}
                  <span className="nav-circle-icon">
                    <Icon size={14} strokeWidth={2.2} />
                  </span>
                  <span>{item.label}</span>
                </motion.button>
              );
            })}
          </div>

          <span className="nav-brand-mobile">{siteTitle}</span>

          <div className="nav-actions">
            <motion.button
              id="btn-toggle-theme"
              type="button"
              onClick={onToggleTheme}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              className="theme-toggle-btn"
              title={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
              aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -80, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 80, opacity: 0, scale: 0.5 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  style={{ display: 'inline-flex' }}
                >
                  {theme === 'dark' ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <MagneticButton
              id="btn-share-link"
              type="button"
              onClick={onCopyShareLink}
              className="btn btn-glass btn-sm"
              title="คัดลอกลิงก์หน้านี้เพื่อแชร์ให้ผู้เรียน"
            >
              <Share2 size={15} strokeWidth={2} />
              <span>แชร์ลิงก์</span>
            </MagneticButton>
          </div>
        </motion.nav>
      </header>

      <nav className="mobile-dock-wrap" aria-label="แถบนำทางมือถือ">
        <div
          className="mobile-dock"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, 1fr)` }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = highlighted === item.id;
            return (
              <motion.button
                key={item.id}
                id={`mobile-tab-${item.id}`}
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => onNavigate(item.id)}
                className={`mobile-dock-btn ${isActive ? 'active' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    className="mobile-dock-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 30 }}
                  />
                )}
                <motion.span
                  animate={{ scale: isActive ? 1.12 : 1, y: isActive ? -1 : 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  style={{ display: 'inline-flex' }}
                >
                  <Icon size={19} strokeWidth={isActive ? 2.3 : 1.8} />
                </motion.span>
                <span>{item.shortLabel}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
