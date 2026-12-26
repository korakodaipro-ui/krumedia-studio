'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Layers,
  LayoutPanelLeft,
  Maximize2,
  Minimize2,
  PlayCircle,
  Search,
} from 'lucide-react';
import { useStudio } from '@/lib/studioContext';
import { parseSlidesFromMarkdown } from '@/lib/slideParser';
import { parseVideoUrl } from '@/lib/mediaUtils';
import { ACCENT_STYLES, CategoryIcon } from '@/components/CategoryIcon';
import { SlideCardRenderer } from '@/components/SlideCardRenderer';

type StageMode = 'both' | 'slides' | 'video';

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 36 : -36,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -36 : 36,
    opacity: 0,
  }),
};

const LessonPlayerContent: React.FC = () => {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const {
    categories,
    lessons,
    viewCounts,
    recordLessonView,
    focusMode,
    setFocusMode,
    quickSearchOpen,
    setQuickSearchOpen,
  } = useStudio();

  const lesson = useMemo(
    () => lessons.find((l) => l.id === params?.id) || lessons[0],
    [lessons, params?.id],
  );

  const category = useMemo(
    () => categories.find((c) => c.id === lesson?.categoryId),
    [categories, lesson?.categoryId],
  );

  const siblingLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.categoryId === lesson?.categoryId && l.published)
        .sort((a, b) => a.order - b.order),
    [lessons, lesson?.categoryId],
  );

  const slides = useMemo(
    () => parseSlidesFromMarkdown(lesson?.markdownContent || '', lesson?.title || 'บทเรียน'),
    [lesson?.markdownContent, lesson?.title],
  );

  const initialSlide = useMemo(() => {
    const raw = Number(searchParams.get('slide'));
    if (Number.isInteger(raw) && raw >= 0 && raw < slides.length) return raw;
    return 0;
  }, [searchParams, slides.length]);

  const [currentSlide, setCurrentSlide] = useState(initialSlide);
  const [direction, setDirection] = useState(1);
  const [stageMode, setStageMode] = useState<StageMode>('both');
  const [visitedSlides, setVisitedSlides] = useState<Set<number>>(() => new Set([initialSlide]));

  // Sync slide when navigating directly from Ctrl+K Quick Search to ?slide=N
  useEffect(() => {
    setCurrentSlide(initialSlide);
    setVisitedSlides(new Set([initialSlide]));
  }, [lesson?.id, initialSlide]);

  // Reset Focus Mode when leaving the lesson player
  useEffect(() => {
    return () => setFocusMode(false);
  }, [setFocusMode]);

  // Increment view count automatically when student opens the lesson
  useEffect(() => {
    if (lesson?.id) {
      recordLessonView(lesson.id);
    }
  }, [lesson?.id, recordLessonView]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= slides.length) return;
      setDirection(nextIndex >= currentSlide ? 1 : -1);
      setCurrentSlide(nextIndex);
      setVisitedSlides((prev) => {
        const next = new Set(prev);
        next.add(nextIndex);
        return next;
      });
    },
    [currentSlide, slides.length],
  );

  // Keyboard shortcuts: Left / Right Arrow to navigate slides, F to toggle Focus Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (quickSearchOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(currentSlide + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(currentSlide - 1);
      } else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setFocusMode(!focusMode);
      } else if (e.key === 'Escape' && focusMode) {
        e.preventDefault();
        setFocusMode(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentSlide, goToSlide, focusMode, setFocusMode, quickSearchOpen]);

  if (!lesson) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-slate-600">ไม่พบบทเรียนที่ต้องการ</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft size={15} />
          <span>กลับหน้าหลัก</span>
        </Link>
      </div>
    );
  }

  const video = parseVideoUrl(lesson.videoUrl);
  const accent = ACCENT_STYLES[category?.accent || 'indigo'];
  const progressPercent = Math.round(((currentSlide + 1) / Math.max(1, slides.length)) * 100);
  const views = viewCounts[lesson.id] ?? 0;
  const activeSlide = slides[currentSlide] || slides[0];

  const currentSiblingIdx = siblingLessons.findIndex((item) => item.id === lesson.id);
  const nextLesson =
    currentSiblingIdx >= 0 && currentSiblingIdx < siblingLessons.length - 1
      ? siblingLessons[currentSiblingIdx + 1]
      : null;

  return (
    <div
      className={`mx-auto transition-all duration-300 ${
        focusMode ? 'max-w-5xl px-4 py-5 sm:px-6' : 'max-w-6xl px-4 py-6 sm:px-6 sm:py-8'
      }`}
    >
      {/* Top Action & Mode Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            id="btn-player-back"
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-indigo-300 hover:text-indigo-600"
          >
            <ArrowLeft size={14} />
            <span>หน้าหลัก</span>
          </Link>

          {category && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${accent.badgeBg} ${accent.badgeText}`}
            >
              <CategoryIcon icon={category.icon} size={12} />
              <span>{category.name}</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 tabular-nums">
            <Eye size={12} className="text-indigo-500" />
            <span>เข้าชม {views.toLocaleString()} ครั้ง</span>
          </span>

          {lesson.duration && (
            <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 tabular-nums sm:inline-flex">
              <Clock size={12} />
              <span>{lesson.duration}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-2xs">
            {[
              { id: 'both' as const, label: 'ทั้งหมด', icon: LayoutPanelLeft },
              { id: 'slides' as const, label: 'สไลด์', icon: Layers },
              { id: 'video' as const, label: 'วิดีโอ', icon: PlayCircle },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = stageMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setStageMode(mode.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setQuickSearchOpen(true)}
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs hover:border-indigo-300 hover:text-indigo-600 md:inline-flex"
            title="ค้นหาด่วน (Ctrl + K)"
          >
            <Search size={13} />
            <span className="keycap">Ctrl K</span>
          </button>

          {/* Focus Mode Toggle (F) */}
          <button
            id="btn-toggle-focus-mode"
            type="button"
            onClick={() => setFocusMode(!focusMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-2xs transition-all ${
              focusMode
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600'
            }`}
          >
            {focusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{focusMode ? 'ออกจากโหมดโฟกัส' : 'โหมดโฟกัส'}</span>
            <span className={`keycap hidden sm:inline-flex ${focusMode ? 'border-indigo-400 bg-indigo-500 text-white shadow-none' : ''}`}>
              F
            </span>
          </button>
        </div>
      </div>

      {/* Lesson Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {lesson.title}
        </h1>
        {lesson.summary && (
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-500">
            {lesson.summary}
          </p>
        )}
      </div>

      {/* Main Split-Screen Layout */}
      <div
        className={`grid items-start gap-6 ${
          focusMode ? 'grid-cols-1' : 'lg:grid-cols-[280px_minmax(0,1fr)]'
        }`}
      >
        {/* ==================== SIDEBAR: AUTO-GENERATED TABLE OF CONTENTS ==================== */}
        {!focusMode && (
          <aside className="space-y-4 lg:sticky lg:top-22">
            <div className="soft-card rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  สารบัญสไลด์ ({slides.length})
                </h2>
                <span className="text-xs font-semibold text-indigo-600 tabular-nums">
                  {progressPercent}%
                </span>
              </div>

              {/* Mini Progress Bar */}
              <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-amber-500"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>

              <nav className="space-y-1" aria-label="สารบัญหัวข้อย่อยของสไลด์">
                {slides.map((s) => {
                  const isActive = s.index === currentSlide;
                  const isVisited = visitedSlides.has(s.index);
                  return (
                    <button
                      key={s.index}
                      id={`toc-slide-${s.index}`}
                      type="button"
                      onClick={() => goToSlide(s.index)}
                      className={`relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                        isActive
                          ? 'text-indigo-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="toc-active-indicator"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl border border-indigo-200/80 bg-indigo-50/90"
                        />
                      )}
                      <span
                        className={`relative z-10 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : isVisited
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isVisited && !isActive ? <CheckCircle2 size={12} /> : s.index + 1}
                      </span>
                      <span className="relative z-10 line-clamp-2 leading-snug">{s.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sibling Lessons in same Subject */}
            {siblingLessons.length > 1 && (
              <div className="soft-card rounded-2xl p-4">
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  บทเรียนอื่นใน{category?.shortName || 'วิชานี้'}
                </h3>
                <div className="space-y-1">
                  {siblingLessons.map((sib) => {
                    const isCurrent = sib.id === lesson.id;
                    return (
                      <Link
                        key={sib.id}
                        href={`/lessons/${sib.id}`}
                        className={`block rounded-xl px-3 py-2 text-xs transition-colors ${
                          isCurrent
                            ? 'bg-slate-900 font-semibold text-white'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {sib.order}. {sib.title}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        )}

        {/* ==================== MAIN STAGE: VIDEO + INTERACTIVE SLIDES ==================== */}
        <div className="space-y-6">
          {/* Video Player Block */}
          {(stageMode === 'both' || stageMode === 'video') && (
            <motion.section
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="soft-card overflow-hidden rounded-3xl"
              aria-label="วิดีโอประกอบบทเรียน"
            >
              {video.kind === 'youtube' || video.kind === 'gdrive' || video.kind === 'vimeo' ? (
                <div className="aspect-video w-full bg-slate-950">
                  <iframe
                    src={video.embedUrl}
                    title={lesson.title}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                </div>
              ) : video.kind === 'direct' ? (
                <div className="aspect-video w-full bg-slate-950">
                  <video
                    src={video.embedUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full"
                  />
                </div>
              ) : video.kind === 'external' ? (
                <div className="flex flex-col items-center justify-center gap-3 bg-slate-50 px-6 py-10 text-center">
                  <Film size={28} className="text-indigo-500" />
                  <p className="text-sm font-semibold text-slate-800">วิดีโอสื่อการสอนภายนอก</p>
                  <a
                    href={video.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <span>เปิดรับชมวิดีโอ</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              ) : stageMode === 'video' ? (
                <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-slate-50/90 px-6 text-center">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                    <Film size={22} />
                  </span>
                  <p className="text-sm font-semibold text-slate-800">
                    บทเรียนนี้ใช้สไลด์สรุปแบบโต้ตอบเป็นหลัก
                  </p>
                  <p className="max-w-sm text-xs text-slate-500">
                    ผู้สอนยังไม่ได้แนบลิงก์วิดีโอเพิ่มเติม คุณสามารถศึกษาจากสไลด์สรุปเนื้อหาด้านล่างได้ทันที
                  </p>
                  <button
                    type="button"
                    onClick={() => setStageMode('slides')}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    สลับไปโหมดสไลด์เต็มจอ
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-2">
                    <PlayCircle size={15} className="text-indigo-500" />
                    <span>บทเรียนนี้พร้อมเรียนรู้ผ่านสไลด์สรุปเนื้อหาแบบโต้ตอบด้านล่าง</span>
                  </span>
                  <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 font-semibold text-amber-800">
                    {slides.length} สไลด์
                  </span>
                </div>
              )}
            </motion.section>
          )}

          {/* Interactive Slide Viewer */}
          {(stageMode === 'both' || stageMode === 'slides') && (
            <motion.section
              layout
              className="soft-card relative overflow-hidden rounded-3xl"
              aria-label="สไลด์บทเรียนแบบโต้ตอบ"
            >
              {/* Animated Top Slide Progress Bar */}
              <div className="h-1.5 w-full bg-slate-100">
                <motion.div
                  className="h-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-amber-500"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>

              {/* Slide Content Stage */}
              <div className="min-h-[380px] p-6 sm:p-9 lg:p-11">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={`${lesson.id}-${activeSlide.index}`}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SlideCardRenderer slide={activeSlide} totalSlides={slides.length} />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Slide Footer Controls + Minimalist Keycap Hints */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:px-9">
                <div className="flex items-center gap-2">
                  <motion.button
                    id="btn-prev-slide"
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={currentSlide <= 0}
                    onClick={() => goToSlide(currentSlide - 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                    <span>ก่อนหน้า</span>
                  </motion.button>

                  <motion.button
                    id="btn-next-slide"
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={currentSlide >= slides.length - 1}
                    onClick={() => goToSlide(currentSlide + 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs shadow-indigo-600/20 transition-colors hover:bg-indigo-700 disabled:opacity-40"
                  >
                    <span>สไลด์ถัดไป</span>
                    <ChevronRight size={15} />
                  </motion.button>
                </div>

                {/* Interactive Slide Indicator Dots */}
                <div className="hidden items-center gap-1.5 md:flex">
                  {slides.map((s) => (
                    <button
                      key={s.index}
                      type="button"
                      onClick={() => goToSlide(s.index)}
                      aria-label={`ไปสไลด์ที่ ${s.index + 1}`}
                      className={`h-2 rounded-full transition-all duration-200 ${
                        s.index === currentSlide
                          ? 'w-7 bg-indigo-600'
                          : 'w-2 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>

                {/* Minimalist Keycap Hints ([←] [→] [F]) */}
                <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="keycap">←</span>
                    <span className="keycap">→</span>
                    <span className="hidden sm:inline">สไลด์</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="keycap">F</span>
                    <span className="hidden sm:inline">โฟกัส</span>
                  </span>
                </div>
              </div>
            </motion.section>
          )}

          {/* Next Lesson CTA at end of slides */}
          {nextLesson && currentSlide === slides.length - 1 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="soft-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border-indigo-100 bg-indigo-50/40 px-6 py-4"
            >
              <div>
                <span className="text-xs font-semibold text-indigo-600">จบบทเรียนนี้แล้ว</span>
                <p className="text-sm font-bold text-slate-900">
                  บทถัดไป: {nextLesson.title}
                </p>
              </div>
              <Link
                href={`/lessons/${nextLesson.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                <span>เรียนบทถัดไป</span>
                <ArrowRight size={14} />
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function LessonPlayerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-500">
          กำลังเตรียมสไลด์และบทเรียน...
        </div>
      }
    >
      <LessonPlayerContent />
    </Suspense>
  );
}
