import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Home, PlayCircle, Share2, SlidersHorizontal } from 'lucide-react';
import type { AppView } from '../types';

interface NavbarProps {
  siteTitle: string;
  activeView: AppView;
  onNavigate: (view: 'home' | 'topics' | 'videos' | 'admin') => void;
  onCopyShareLink: () => void;
}

const NAV_ITEMS: Array<{
  id: 'home' | 'topics' | 'videos' | 'admin';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'หน้าหลัก', shortLabel: 'หน้าหลัก', icon: Home },
  { id: 'topics', label: 'หัวข้อการสอน', shortLabel: 'หัวข้อ', icon: BookOpen },
  { id: 'videos', label: 'วิดีโอสื่อการสอน', shortLabel: 'วิดีโอ', icon: PlayCircle },
  { id: 'admin', label: 'หลังบ้านคุณครู', shortLabel: 'หลังบ้าน', icon: SlidersHorizontal },
];

function getHighlightedTab(activeView: AppView): 'home' | 'topics' | 'videos' | 'admin' {
  if (activeView === 'topic-detail' || activeView === 'topics') return 'topics';
  if (activeView === 'lesson' || activeView === 'videos') return 'videos';
  if (activeView === 'admin') return 'admin';
  return 'home';
}

export const Navbar: React.FC<NavbarProps> = ({
  siteTitle,
  activeView,
  onNavigate,
  onCopyShareLink,
}) => {
  const highlighted = getHighlightedTab(activeView);

  return (
    <>
      <header className="top-nav-wrap">
        <nav className="top-nav" aria-label="เมนูหลัก">
          <div className="nav-pills">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = highlighted === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`nav-pill-btn ${isActive ? 'active' : ''}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="top-nav-pill"
                      className="nav-pill-indicator"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    />
                  )}
                  <span className="nav-circle-icon">
                    <Icon size={14} strokeWidth={2.1} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <span className="nav-brand-mobile">{siteTitle}</span>

          <div className="nav-actions">
            <button
              id="btn-share-link"
              type="button"
              onClick={onCopyShareLink}
              className="btn btn-glass btn-sm"
              title="คัดลอกลิงก์หน้านี้เพื่อแชร์ให้ผู้เรียน"
            >
              <Share2 size={15} strokeWidth={2} />
              <span>แชร์ลิงก์</span>
            </button>
          </div>
        </nav>
      </header>

      <nav className="mobile-dock-wrap" aria-label="แถบนำทางมือถือ">
        <div className="mobile-dock">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = highlighted === item.id;
            return (
              <button
                key={item.id}
                id={`mobile-tab-${item.id}`}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`mobile-dock-btn ${isActive ? 'active' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    className="mobile-dock-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                  />
                )}
                <Icon size={19} strokeWidth={isActive ? 2.3 : 1.8} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
