'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap, Lock, Search, SlidersHorizontal } from 'lucide-react';
import { useStudio } from '@/lib/studioContext';
import { AnnouncementBar } from './AnnouncementBar';
import { QuickSearchModal } from './QuickSearchModal';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const { setQuickSearchOpen, isTeacherAuthorized, focusMode, toast } = useStudio();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-slate-900">
      <AnnouncementBar />

      {/* Top Navigation (auto-hides in Lesson Player Focus Mode) */}
      <AnimatePresence initial={false}>
        {!focusMode && (
          <motion.header
            key="global-header"
            initial={{ y: -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="sticky top-0 z-30 border-b border-slate-200/70 bg-[#FAFAFA]/85 backdrop-blur-xl"
          >
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
              {/* Brand */}
              <Link
                href="/"
                className="group flex items-center gap-2.5 rounded-xl py-1 pr-2 transition-opacity hover:opacity-90"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 transition-transform duration-200 group-hover:scale-105">
                  <GraduationCap size={19} strokeWidth={2.1} />
                </span>
                <div className="leading-tight">
                  <span className="block text-[15px] font-bold tracking-tight text-slate-900">
                    ห้องเรียนสื่อการสอน
                  </span>
                  <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                    สังคมศึกษา • หน้าที่พลเมือง • ประวัติศาสตร์
                  </span>
                </div>
              </Link>

              {/* Center Quick Search Trigger */}
              <button
                id="btn-header-quick-search"
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="hidden max-w-md flex-1 items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm text-slate-400 shadow-xs transition-all hover:border-indigo-300 hover:text-slate-600 md:flex"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search size={15} className="text-slate-400" />
                  <span className="truncate">ค้นหาบทเรียน วิชา หรือหัวข้อย่อยในสไลด์...</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="keycap">Ctrl</span>
                  <span className="keycap">K</span>
                </span>
              </button>

              {/* Right Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuickSearchOpen(true)}
                  aria-label="ค้นหาด่วน"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 md:hidden"
                >
                  <Search size={17} />
                </button>

                <Link
                  href="/"
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    pathname === '/'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  บทเรียนทั้งหมด
                </Link>

                {/* Show Teacher Dashboard pill in top bar ONLY when signed in as verified teacher */}
                {isTeacherAuthorized && (
                  <Link
                    id="nav-teacher-dashboard"
                    href="/admin"
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                      pathname?.startsWith('/admin')
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                        : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    }`}
                  >
                    <SlidersHorizontal size={14} />
                    <span>หลังบ้านครู</span>
                  </Link>
                )}
              </div>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Minimalist Footer with discreet Teacher Admin link */}
      {!focusMode && (
        <footer className="mt-16 border-t border-slate-200/70 bg-white/70">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">ห้องเรียนสื่อการสอนออนไลน์</span>
              <span>•</span>
              <span>กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม</span>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="inline-flex items-center gap-1.5 text-slate-500 transition-colors hover:text-indigo-600"
              >
                <Search size={13} />
                <span>ค้นหาด่วน (Ctrl + K)</span>
              </button>
              <Link
                id="link-footer-admin"
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <Lock size={12} />
                <span>สำหรับผู้สอน</span>
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Command Palette */}
      <QuickSearchModal />

      {/* Smooth Toast Feedback */}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2">
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium text-white shadow-xl ${
                toast.tone === 'error'
                  ? 'bg-rose-600'
                  : toast.tone === 'success'
                    ? 'bg-slate-900'
                    : 'bg-slate-800'
              }`}
              role="status"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  toast.tone === 'error'
                    ? 'bg-rose-200'
                    : toast.tone === 'success'
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
                }`}
              />
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
