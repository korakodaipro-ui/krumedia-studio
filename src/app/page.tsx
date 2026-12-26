'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Eye,
  Layers,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { useStudio } from '@/lib/studioContext';
import { ACCENT_STYLES, CategoryIcon } from '@/components/CategoryIcon';

const HomeContent: React.FC = () => {
  const searchParams = useSearchParams();
  const { categories, lessons, viewCounts, setQuickSearchOpen } = useStudio();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    const catParam = searchParams.get('category');
    if (catParam && categories.some((c) => c.id === catParam)) {
      setSelectedCategory(catParam);
    }
  }, [searchParams, categories]);

  const publishedLessons = useMemo(
    () => lessons.filter((l) => l.published),
    [lessons],
  );

  const totalSlides = useMemo(
    () => publishedLessons.reduce((acc, l) => acc + (l.slideTitles?.length || 1), 0),
    [publishedLessons],
  );

  const visibleLessons = useMemo(() => {
    if (selectedCategory === 'all') return publishedLessons;
    return publishedLessons.filter((l) => l.categoryId === selectedCategory);
  }, [publishedLessons, selectedCategory]);

  const handleCategoryPick = (catId: string) => {
    setSelectedCategory(catId);
    const el = document.getElementById('lessons-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* ==================== HERO BANNER ==================== */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="soft-card relative overflow-hidden rounded-3xl px-6 py-8 sm:px-10 sm:py-11"
      >
        {/* Subtle warm ambient corner washes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full bg-indigo-100/55 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 h-72 w-72 rounded-full bg-amber-100/55 blur-3xl"
        />

        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Welcome Copy + Quick Search CTA */}
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles size={13} className="text-amber-500" />
              <span>สื่อการสอนออนไลน์ • เข้าเรียนได้ทันทีไม่ต้องล็อกอิน</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 leading-[1.28] sm:text-4xl lg:text-[42px]">
                เรียนรู้สังคมศึกษาและประวัติศาสตร์
                <span className="block text-indigo-600">อย่างเข้าใจง่าย เป็นระบบ</span>
              </h1>
              <p className="max-w-xl text-[15.5px] leading-relaxed text-slate-600">
                รวมบทเรียนวิดีโอและสไลด์สรุปเนื้อหาแบบโต้ตอบ ครอบคลุมวิชาหน้าที่พลเมือง
                สังคมศึกษา และประวัติศาสตร์ ค้นหาข้ามบทเรียนหรือกระโดดไปสไลด์ที่ต้องการได้ทันที
              </p>
            </div>

            {/* Hero Quick Search Trigger Button (Ctrl + K) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                id="btn-hero-quick-search"
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => setQuickSearchOpen(true)}
                className="group flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 text-left text-sm text-slate-500 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md hover:shadow-indigo-600/5 sm:w-auto sm:min-w-[340px]"
              >
                <span className="flex items-center gap-2.5">
                  <Search size={17} className="text-indigo-600 transition-transform group-hover:scale-110" />
                  <span className="font-medium text-slate-600">ค้นหาบทเรียน วิชา หรือสไลด์...</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="keycap">Ctrl</span>
                  <span className="keycap">K</span>
                </span>
              </motion.button>

              <motion.a
                href="#lessons-section"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition-colors hover:bg-indigo-700"
              >
                <span>เริ่มเรียนเลย</span>
                <ArrowRight size={16} />
              </motion.a>
            </div>

            {/* Minimalist Quick Metrics */}
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen size={14} className="text-indigo-500" />
                <strong className="font-semibold text-slate-800">{categories.length}</strong> รายวิชา
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Play size={14} className="text-amber-500" />
                <strong className="font-semibold text-slate-800">{publishedLessons.length}</strong> บทเรียน
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers size={14} className="text-indigo-500" />
                <strong className="font-semibold text-slate-800">{totalSlides}</strong> สไลด์สรุปพร้อมสารบัญ
              </span>
            </div>
          </div>

          {/* Right Column: Floating Illustrated Teacher Character */}
          <div className="relative flex items-center justify-center lg:col-span-5">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-full max-w-[390px]"
            >
              <div className="overflow-hidden rounded-3xl border border-slate-100 bg-[#FAFAFA] shadow-lg shadow-indigo-950/5">
                <img
                  src="/images/teacher-hero.jpg"
                  alt="ภาพประกอบคุณครูผู้สอนพร้อมสื่อการเรียนรู้ออนไลน์"
                  className="h-auto w-full object-cover"
                />
              </div>

              {/* Floating subtle EdTech micro-pill */}
              <motion.div
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                className="soft-card absolute -bottom-3 -left-3 hidden items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-semibold text-slate-700 sm:flex"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                  <Layers size={13} />
                </span>
                <span>สไลด์โต้ตอบ + คีย์ลัด [←] [→] [F]</span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* ==================== BENTO SUB-CATEGORIES GRID ==================== */}
      <section className="mt-12" aria-labelledby="categories-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="categories-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              เลือกรายวิชาที่ต้องการเรียนรู้
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              จัดหมวดหมู่ตามกลุ่มสาระฯ คลิกที่รายวิชาเพื่อกรองดูบทเรียนทั้งหมดในวิชานั้น
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {categories.map((cat, idx) => {
            const accent = ACCENT_STYLES[cat.accent] || ACCENT_STYLES.indigo;
            const catLessons = publishedLessons.filter((l) => l.categoryId === cat.id);
            const isSelected = selectedCategory === cat.id;

            return (
              <motion.button
                key={cat.id}
                id={`category-bento-${cat.id}`}
                type="button"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.42,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => handleCategoryPick(cat.id)}
                className={`soft-card soft-card-hover group flex flex-col justify-between rounded-2xl p-6 text-left ${
                  isSelected ? 'ring-2 ring-indigo-500/70 border-indigo-300' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${accent.iconBg} ${accent.iconColor} transition-transform duration-200 group-hover:scale-105`}
                    >
                      <CategoryIcon icon={cat.icon} size={21} />
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${accent.badgeBg} ${accent.badgeText}`}
                    >
                      {catLessons.length} บทเรียน
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900 transition-colors group-hover:text-indigo-600">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                    {cat.description}
                  </p>
                </div>

                {/* Topic Preview Pills */}
                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {catLessons.slice(0, 3).map((l) => (
                      <span
                        key={l.id}
                        className="max-w-full truncate rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        • {l.title}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs font-semibold text-indigo-600">
                    <span>ดูบทเรียนในวิชานี้</span>
                    <ArrowRight
                      size={14}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* ==================== LESSONS LIST SECTION ==================== */}
      <section id="lessons-section" className="mt-14 scroll-mt-24" aria-labelledby="lessons-heading">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 id="lessons-heading" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              รายการบทเรียนและสไลด์การสอน
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              กดเข้าชมเพื่อเปิดดูวิดีโอและสไลด์แบบโต้ตอบพร้อมสารบัญหัวข้อย่อย
            </p>
          </div>

          {/* Smooth Animated Category Filter Tabs */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
            {[
              { id: 'all', label: `ทั้งหมด (${publishedLessons.length})` },
              ...categories.map((c) => ({ id: c.id, label: c.shortName })),
            ].map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`filter-tab-${tab.id}`}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`relative shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-category-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-indigo-600 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <motion.div layout className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {visibleLessons.map((lesson, idx) => {
              const cat = categories.find((c) => c.id === lesson.categoryId);
              const accent = ACCENT_STYLES[cat?.accent || 'indigo'];
              const views = viewCounts[lesson.id] ?? 0;

              return (
                <motion.div
                  key={lesson.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.34,
                    delay: Math.min(idx * 0.05, 0.22),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.985 }}
                >
                  <Link
                    id={`lesson-card-${lesson.id}`}
                    href={`/lessons/${lesson.id}`}
                    className="soft-card soft-card-hover group flex h-full flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${accent.badgeBg} ${accent.badgeText}`}
                        >
                          {cat && <CategoryIcon icon={cat.icon} size={12} />}
                          <span>{cat?.shortName || 'บทเรียน'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 tabular-nums">
                          <Eye size={13} />
                          <span>{views.toLocaleString()}</span>
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-[17px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-indigo-600">
                        {lesson.title}
                      </h3>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
                        {lesson.summary}
                      </p>

                      {/* Auto-parsed Slide Sub-topic preview */}
                      {lesson.slideTitles && lesson.slideTitles.length > 0 && (
                        <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50/90 p-3">
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                            หัวข้อย่อยในสไลด์ ({lesson.slideTitles.length})
                          </span>
                          {lesson.slideTitles.slice(0, 2).map((st, sIdx) => (
                            <p
                              key={sIdx}
                              className="truncate text-xs font-medium text-slate-600"
                            >
                              {sIdx + 1}. {st}
                            </p>
                          ))}
                          {lesson.slideTitles.length > 2 && (
                            <p className="text-[11px] font-medium text-indigo-600">
                              + อีก {lesson.slideTitles.length - 2} สไลด์
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                      <div className="flex items-center gap-3 text-slate-500 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Layers size={13} className="text-indigo-500" />
                          {lesson.slideTitles.length} สไลด์
                        </span>
                        {lesson.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} className="text-amber-500" />
                            {lesson.duration}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                        <span>เปิดบทเรียน</span>
                        <ArrowRight
                          size={14}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </section>
    </div>
  );
};

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          กำลังโหลดคลังสื่อการสอน...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
