'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  Eye,
  FolderPlus,
  Layers,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudio } from '@/lib/studioContext';
import { parseSlidesFromMarkdown } from '@/lib/slideParser';
import { isSafeMediaUrl } from '@/lib/mediaUtils';
import type { Category, CategoryAccent, CategoryIconName, Lesson } from '@/lib/types';
import { ACCENT_STYLES, CATEGORY_ICON_OPTIONS, CategoryIcon } from '@/components/CategoryIcon';
import { SlideCardRenderer } from '@/components/SlideCardRenderer';

type AdminTab = 'overview' | 'content' | 'announcement';
type ContentSubTab = 'lessons' | 'categories';

const SAMPLE_SLIDE_TEMPLATE = `## หัวข้อย่อยที่ 1: บทนำและแนวคิดสำคัญ
### คำอธิบายสั้นๆ ประจำสไลด์
พิมพ์เนื้อหาสรุปบทเรียนตรงนี้ ระบบจะแบ่งสไลด์ให้อัตโนมัติเมื่อขึ้นหัวข้อใหม่ด้วย ## หรือคั่นด้วย ---

- ประเด็นสำคัญข้อที่ 1
- ประเด็นสำคัญข้อที่ 2

> ข้อคิดสำคัญหรือจุดที่ควรเน้นสำหรับนักเรียน

---

## หัวข้อย่อยที่ 2: ตัวอย่างและการประยุกต์ใช้
1. ขั้นตอนหรือตัวอย่างที่ 1
2. ขั้นตอนหรือตัวอย่างที่ 2`;

export default function AdminDashboardPage() {
  const {
    announcement,
    categories,
    lessons,
    viewCounts,
    user,
    authNoticeUrl,
    isTeacherAuthorized,
    isStudioClaimed,
    isOwner,
    busy,
    signInTeacher,
    signOutTeacher,
    initializeStudio,
    saveAnnouncement,
    saveCategory,
    deleteCategory,
    saveLesson,
    deleteLesson,
    notify,
  } = useStudio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('lessons');

  // Announcement Settings form
  const [annEnabled, setAnnEnabled] = useState(announcement.enabled);
  const [annMessage, setAnnMessage] = useState(announcement.message);
  const [annTone, setAnnTone] = useState<'indigo' | 'amber'>(announcement.tone);

  useEffect(() => {
    setAnnEnabled(announcement.enabled);
    setAnnMessage(announcement.message);
    setAnnTone(announcement.tone);
  }, [announcement]);

  // Smart Lesson Editor form
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonCategoryId, setLessonCategoryId] = useState(categories[0]?.id || 'cat-civic');
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonDuration, setLessonDuration] = useState('12:00');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonMarkdown, setLessonMarkdown] = useState(SAMPLE_SLIDE_TEMPLATE);
  const [lessonPublished, setLessonPublished] = useState(true);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);

  // Category Editor form
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catShortName, setCatShortName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catIcon, setCatIcon] = useState<CategoryIconName>('book');
  const [catAccent, setCatAccent] = useState<CategoryAccent>('indigo');
  const [catOrder, setCatOrder] = useState(categories.length + 1);

  useEffect(() => {
    if (!categories.some((c) => c.id === lessonCategoryId) && categories[0]?.id) {
      setLessonCategoryId(categories[0].id);
    }
  }, [categories, lessonCategoryId]);

  // Live Auto-Split Slides Preview as teacher types!
  const previewSlides = useMemo(
    () => parseSlidesFromMarkdown(lessonMarkdown, lessonTitle || 'ตัวอย่างสไลด์บทเรียน'),
    [lessonMarkdown, lessonTitle],
  );

  useEffect(() => {
    if (previewSlideIdx >= previewSlides.length) {
      setPreviewSlideIdx(Math.max(0, previewSlides.length - 1));
    }
  }, [previewSlides.length, previewSlideIdx]);

  // Basic View Analytics calculations
  const analytics = useMemo(() => {
    const ranked = lessons
      .map((l) => ({
        lesson: l,
        category: categories.find((c) => c.id === l.categoryId),
        views: viewCounts[l.id] ?? 0,
      }))
      .sort((a, b) => b.views - a.views);

    const totalViews = ranked.reduce((sum, item) => sum + item.views, 0);
    const maxViews = ranked[0]?.views || 1;
    const mostPopular = ranked[0] || null;
    const activeLessonsCount = lessons.filter((l) => l.published).length;
    const totalSlidesCount = lessons.reduce((sum, l) => sum + (l.slideTitles?.length || 1), 0);

    return {
      ranked,
      totalViews,
      maxViews,
      mostPopular,
      activeLessonsCount,
      totalSlidesCount,
    };
  }, [lessons, categories, viewCounts]);

  // ==================== STRICT TEACHER LOCK SCREEN ====================
  if (!isTeacherAuthorized) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="soft-card flex w-full flex-col items-center rounded-3xl px-8 py-11 text-center"
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            {user ? <ShieldAlert size={26} /> : <Lock size={25} />}
          </span>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            {user ? 'บัญชีนี้ไม่มีสิทธิ์เข้าถึงหลังบ้าน' : 'แดชบอร์ดเฉพาะผู้สอนเท่านั้น'}
          </h1>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            {user
              ? `เข้าสู่ระบบด้วย ${user.email || user.displayName} — ผู้เรียนสามารถเข้าชมบทเรียนและสไลด์ได้จากหน้าหลักเท่านั้น ไม่สามารถแก้ไขข้อมูลได้`
              : 'หน้าจัดการบทเรียน สถิติการเข้าชม และแถบประกาศ สงวนสิทธิ์เฉพาะบัญชี Google ของคุณครูผู้ดูแลระบบเท่านั้น'}
          </p>

          {authNoticeUrl && (
            <div
              role="alert"
              className="mt-5 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs text-amber-900"
            >
              <span>หากหน้าต่างเข้าสู่ระบบไม่เปิดขึ้น กรุณาเปิดเว็บไซต์ในเบราว์เซอร์โดยตรง</span>
              <a
                href={authNoticeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
              >
                <span>Open in Browser to Sign In</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
            >
              <ArrowLeft size={15} />
              <span>กลับหน้าสื่อการสอน</span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={signOutTeacher}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <LogOut size={15} />
                <span>ออกจากระบบเพื่อเปลี่ยนบัญชี</span>
              </button>
            ) : (
              <button
                id="btn-admin-google-signin"
                type="button"
                onClick={signInTeacher}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 hover:bg-indigo-700 disabled:opacity-50"
              >
                <LogIn size={16} />
                <span>เข้าสู่ระบบผู้สอนด้วย Google</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  const canEdit = !isStudioClaimed || isOwner;

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonOrder(lessons.filter((l) => l.categoryId === lessonCategoryId).length + 1);
    setLessonDuration('12:00');
    setLessonSummary('');
    setLessonVideoUrl('');
    setLessonMarkdown(SAMPLE_SLIDE_TEMPLATE);
    setLessonPublished(true);
    setPreviewSlideIdx(0);
  };

  const startEditLesson = (l: Lesson) => {
    setEditingLessonId(l.id);
    setLessonTitle(l.title);
    setLessonCategoryId(l.categoryId);
    setLessonOrder(l.order);
    setLessonDuration(l.duration || '');
    setLessonSummary(l.summary);
    setLessonVideoUrl(l.videoUrl);
    setLessonMarkdown(l.markdownContent);
    setLessonPublished(l.published);
    setPreviewSlideIdx(0);
    setContentSubTab('lessons');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetCatForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatShortName('');
    setCatDescription('');
    setCatIcon('book');
    setCatAccent('indigo');
    setCatOrder(categories.length + 1);
  };

  const startEditCat = (c: Category) => {
    setEditingCatId(c.id);
    setCatName(c.name);
    setCatShortName(c.shortName);
    setCatDescription(c.description);
    setCatIcon(c.icon);
    setCatAccent(c.accent);
    setCatOrder(c.order);
  };

  const insertSnippet = (snippet: string) => {
    setLessonMarkdown((prev) => `${prev.trimEnd()}\n\n${snippet}`);
  };

  const handleLessonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim()) {
      notify('กรุณาระบุชื่อบทเรียน', 'error');
      return;
    }
    if (!isSafeMediaUrl(lessonVideoUrl)) {
      notify('ลิงก์วิดีโอไม่ถูกต้อง กรุณาใช้ลิงก์ https://', 'error');
      return;
    }
    if (!lessonMarkdown.trim()) {
      notify('กรุณาใส่เนื้อหาสไลด์อย่างน้อย 1 หัวข้อ', 'error');
      return;
    }
    await saveLesson(
      {
        categoryId: lessonCategoryId,
        order: lessonOrder,
        title: lessonTitle,
        summary: lessonSummary,
        videoUrl: lessonVideoUrl,
        duration: lessonDuration,
        markdownContent: lessonMarkdown,
        published: lessonPublished,
      },
      editingLessonId || undefined,
    );
    resetLessonForm();
  };

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      notify('กรุณาระบุชื่อรายวิชา', 'error');
      return;
    }
    await saveCategory(
      {
        name: catName,
        shortName: catShortName || catName,
        description: catDescription,
        icon: catIcon,
        accent: catAccent,
        order: catOrder,
      },
      editingCatId || undefined,
    );
    resetCatForm();
  };

  const handleAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAnnouncement({
      enabled: annEnabled,
      message: annMessage,
      tone: annTone,
    });
  };

  const activePreviewSlide = previewSlides[previewSlideIdx] || previewSlides[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
      {/* Admin Top Header */}
      <div className="soft-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
            <Sparkles size={13} className="text-amber-500" />
            <span>Teacher Admin Dashboard</span>
          </span>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            ระบบจัดการสื่อการสอนสำหรับผู้สอน
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {user?.email}
          </span>
          <button
            type="button"
            onClick={signOutTeacher}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut size={14} />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>

      {/* First-time Database Bootstrap Notice */}
      {!isStudioClaimed && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/75 px-5 py-3.5 text-sm text-indigo-950">
          <span>
            <strong>เริ่มต้นใช้งานครั้งแรก:</strong> กดปุ่มเพื่อบันทึกบทเรียนตั้งต้นทั้ง 3 วิชาลงฐานข้อมูลจริง (หรือกดบันทึกในแบบฟอร์มใดก็ได้)
          </span>
          <button
            type="button"
            onClick={initializeStudio}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save size={14} />
            <span>เปิดใช้งานฐานข้อมูลหลังบ้าน</span>
          </button>
        </div>
      )}

      {/* Main Split Layout: Clean 3-Tab Sidebar + Active Panel */}
      <div className="grid items-start gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="soft-card no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl p-2 lg:sticky lg:top-22 lg:flex-col">
          {[
            { id: 'overview' as const, label: 'ภาพรวมและสถิติ', icon: BarChart3 },
            { id: 'content' as const, label: 'บทเรียนและรายวิชา', icon: Layers },
            { id: 'announcement' as const, label: 'แถบประกาศปักหมุด', icon: Megaphone },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`admin-tab-${tab.id}`}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors lg:w-full ${
                  active ? 'text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-sidebar-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-indigo-50 border border-indigo-100"
                  />
                )}
                <Icon size={17} className="relative z-10 shrink-0" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        <section className="min-w-0">
          <AnimatePresence mode="wait">
            {/* ==================== TAB 1: OVERVIEW (ANALYTICS) ==================== */}
            {activeTab === 'overview' && (
              <motion.div
                key="tab-overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
                className="space-y-6"
              >
                {/* 3 KPI Summary Cards */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="soft-card rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">ยอดเข้าชมทั้งหมด</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Eye size={16} />
                      </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {analytics.totalViews.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      นับอัตโนมัติทุกครั้งที่ผู้เรียนเปิดบทเรียน
                    </p>
                  </div>

                  <div className="soft-card rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">บทเรียนยอดนิยมสูงสุด</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <Award size={16} />
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-1 text-lg font-bold text-slate-900">
                      {analytics.mostPopular?.lesson.title || '-'}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-amber-600 tabular-nums">
                      {analytics.mostPopular
                        ? `${analytics.mostPopular.views.toLocaleString()} ครั้งเข้าชม`
                        : 'ยังไม่มีข้อมูล'}
                    </p>
                  </div>

                  <div className="soft-card rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">บทเรียนที่เปิดสอน</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <BookOpen size={16} />
                      </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {analytics.activeLessonsCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      ครอบคลุม {categories.length} รายวิชา • {analytics.totalSlidesCount} สไลด์
                    </p>
                  </div>
                </div>

                {/* Ranked Bar Chart of Views per Lesson */}
                <div className="soft-card rounded-3xl p-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        สถิติการเข้าชมแยกตามบทเรียน
                      </h2>
                      <p className="text-xs text-slate-500">
                        เรียงลำดับจากบทเรียนที่นักเรียนเข้ามาทบทวนมากที่สุด
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {analytics.ranked.map((item, idx) => {
                      const accent = ACCENT_STYLES[item.category?.accent || 'indigo'];
                      const pct = Math.max(6, Math.round((item.views / analytics.maxViews) * 100));
                      return (
                        <div key={item.lesson.id} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 tabular-nums">
                                {idx + 1}
                              </span>
                              <Link
                                href={`/lessons/${item.lesson.id}`}
                                className="truncate font-semibold text-slate-900 hover:text-indigo-600"
                              >
                                {item.lesson.title}
                              </Link>
                              <span
                                className={`hidden rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${accent.badgeBg} ${accent.badgeText}`}
                              >
                                {item.category?.shortName || 'บทเรียน'}
                              </span>
                            </div>

                            <span className="shrink-0 text-xs font-bold text-slate-700 tabular-nums">
                              {item.views.toLocaleString()} ครั้ง
                            </span>
                          </div>

                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{
                                duration: 0.65,
                                delay: idx * 0.06,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className={`h-full rounded-full ${accent.barBg}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ==================== TAB 2: LESSONS & CATEGORIES + LIVE SLIDE SPLITTER ==================== */}
            {activeTab === 'content' && (
              <motion.div
                key="tab-content"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
                className="space-y-6"
              >
                {/* Sub-tabs */}
                <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setContentSubTab('lessons')}
                    className={`rounded-xl px-4 py-2 transition-colors ${
                      contentSubTab === 'lessons'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Smart Editor & แยกสไลด์อัตโนมัติ ({lessons.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setContentSubTab('categories')}
                    className={`rounded-xl px-4 py-2 transition-colors ${
                      contentSubTab === 'categories'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    จัดการหมวดหมู่วิชา ({categories.length})
                  </button>
                </div>

                {contentSubTab === 'lessons' ? (
                  <>
                    {/* Smart Content Editor + Live Interactive Slide Preview Side-by-Side */}
                    <div className="grid gap-6 xl:grid-cols-2">
                      {/* Editor Form */}
                      <form onSubmit={handleLessonSubmit} className="soft-card space-y-4 rounded-3xl p-6">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h2 className="text-lg font-bold text-slate-900">
                              {editingLessonId ? 'แก้ไขบทเรียนและสไลด์' : 'สร้างบทเรียนใหม่ (Auto-Split Slide)'}
                            </h2>
                            <p className="text-xs text-slate-500">
                              พิมพ์ <code className="rounded bg-slate-100 px-1 text-indigo-600">## หัวข้อ</code> หรือ{' '}
                              <code className="rounded bg-slate-100 px-1 text-indigo-600">---</code> ระบบจะแยกสไลด์และสร้างสารบัญให้อัตโนมัติทันที
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              ชื่อบทเรียน
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={180}
                              value={lessonTitle}
                              onChange={(e) => setLessonTitle(e.target.value)}
                              placeholder="เช่น เศรษฐศาสตร์ หรือ วินัยในตนเอง"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              รายวิชา / หมวดหมู่
                            </label>
                            <select
                              value={lessonCategoryId}
                              onChange={(e) => setLessonCategoryId(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            >
                              {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                ลำดับบท
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={999}
                                value={lessonOrder}
                                onChange={(e) => setLessonOrder(Number(e.target.value))}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                ความยาว
                              </label>
                              <input
                                type="text"
                                maxLength={30}
                                value={lessonDuration}
                                onChange={(e) => setLessonDuration(e.target.value)}
                                placeholder="12:30"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              คำอธิบายสั้นของบทเรียน
                            </label>
                            <input
                              type="text"
                              maxLength={400}
                              value={lessonSummary}
                              onChange={(e) => setLessonSummary(e.target.value)}
                              placeholder="สรุปสิ่งที่จะได้เรียนรู้ในบทนี้ 1–2 บรรทัด"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              ลิงก์วิดีโอ (YouTube / Google Drive / MP4 — ไม่บังคับ)
                            </label>
                            <input
                              type="url"
                              maxLength={1000}
                              value={lessonVideoUrl}
                              onChange={(e) => setLessonVideoUrl(e.target.value)}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Smart Markdown Editor with quick insert toolbar */}
                        <div>
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate-700">
                              เนื้อหาสไลด์ (แยกสไลด์อัตโนมัติด้วย ## หรือ ---)
                            </label>
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => insertSnippet('## หัวข้อสไลด์ใหม่\n- ประเด็นสำคัญ')}
                                className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                + หัวข้อ ##
                              </button>
                              <button
                                type="button"
                                onClick={() => insertSnippet('---\n\n## สไลด์ถัดไป\nเนื้อหา...')}
                                className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                              >
                                + คั่นสไลด์ ---
                              </button>
                              <button
                                type="button"
                                onClick={() => insertSnippet('> ประเด็นสำคัญที่ควรจดจำ')}
                                className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                              >
                                + กล่องเน้น &gt;
                              </button>
                            </div>
                          </div>
                          <textarea
                            rows={11}
                            value={lessonMarkdown}
                            onChange={(e) => setLessonMarkdown(e.target.value)}
                            className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                            placeholder="## หัวข้อที่ 1&#10;- จุดสำคัญ..."
                          />
                        </div>

                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={lessonPublished}
                            onChange={(e) => setLessonPublished(e.target.checked)}
                            className="h-4 w-4 rounded accent-indigo-600"
                          />
                          <span>เผยแพร่ให้ผู้เรียนเข้าชมได้ทันที</span>
                        </label>

                        <div className="flex items-center justify-end gap-2 pt-2">
                          {editingLessonId && (
                            <button
                              type="button"
                              onClick={resetLessonForm}
                              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                              ยกเลิกการแก้ไข
                            </button>
                          )}
                          <button
                            type="submit"
                            disabled={busy || !canEdit}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                          >
                            {editingLessonId ? <Save size={14} /> : <Plus size={14} />}
                            <span>
                              {editingLessonId
                                ? 'บันทึกการแก้ไขบทเรียน'
                                : `บันทึกบทเรียน (${previewSlides.length} สไลด์)`}
                            </span>
                          </button>
                        </div>
                      </form>

                      {/* LIVE Interactive Auto-Split Slide Preview */}
                      <div className="soft-card flex flex-col justify-between overflow-hidden rounded-3xl">
                        <div>
                          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              <span className="text-xs font-bold text-slate-800">
                                Live Preview — แยกสไลด์อัตโนมัติแบบเรียลไทม์
                              </span>
                            </div>
                            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 tabular-nums">
                              พบ {previewSlides.length} สไลด์
                            </span>
                          </div>

                          {/* Extracted Auto-generated Sub-topic TOC Pills */}
                          <div className="border-b border-slate-100 px-5 py-3">
                            <span className="mb-2 block text-[11px] font-semibold text-slate-400">
                              หัวข้อย่อยที่ดึงเข้าสารบัญ &amp; ค้นหา Ctrl+K อัตโนมัติ:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {previewSlides.map((s) => (
                                <button
                                  key={s.index}
                                  type="button"
                                  onClick={() => setPreviewSlideIdx(s.index)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    s.index === previewSlideIdx
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {s.index + 1}. {s.title}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Live Rendered Slide Card */}
                          <div className="p-6">
                            {activePreviewSlide && (
                              <SlideCardRenderer
                                slide={activePreviewSlide}
                                totalSlides={previewSlides.length}
                                compact
                              />
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                          <button
                            type="button"
                            disabled={previewSlideIdx <= 0}
                            onClick={() => setPreviewSlideIdx((p) => Math.max(0, p - 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                          >
                            <ChevronLeft size={14} />
                            <span>ก่อนหน้า</span>
                          </button>
                          <span className="text-xs font-semibold text-slate-500 tabular-nums">
                            สไลด์ {previewSlideIdx + 1} / {previewSlides.length}
                          </span>
                          <button
                            type="button"
                            disabled={previewSlideIdx >= previewSlides.length - 1}
                            onClick={() =>
                              setPreviewSlideIdx((p) => Math.min(previewSlides.length - 1, p + 1))
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            <span>ถัดไป</span>
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Existing Lessons List */}
                    <div className="soft-card rounded-3xl p-6">
                      <h3 className="mb-4 text-base font-bold text-slate-900">
                        บทเรียนทั้งหมดในระบบ ({lessons.length})
                      </h3>
                      <div className="space-y-2.5">
                        {lessons.map((l) => {
                          const cat = categories.find((c) => c.id === l.categoryId);
                          const accent = ACCENT_STYLES[cat?.accent || 'indigo'];
                          return (
                            <div
                              key={l.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${accent.badgeBg} ${accent.badgeText}`}
                                  >
                                    {cat?.shortName || 'บทเรียน'}
                                  </span>
                                  <span className="truncate text-sm font-bold text-slate-900">
                                    {l.title}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                  {l.slideTitles.length} สไลด์ • เข้าชม {(viewCounts[l.id] ?? 0).toLocaleString()} ครั้ง
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <Link
                                  href={`/lessons/${l.id}`}
                                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
                                >
                                  เปิดดู
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => startEditLesson(l)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
                                >
                                  <Edit3 size={13} />
                                  <span>แก้ไข</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy || !canEdit}
                                  onClick={() => deleteLesson(l.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <Trash2 size={13} />
                                  <span>ลบ</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  /* Categories Manager */
                  <div className="grid gap-6 lg:grid-cols-2">
                    <form onSubmit={handleCatSubmit} className="soft-card space-y-4 rounded-3xl p-6">
                      <h2 className="text-lg font-bold text-slate-900">
                        {editingCatId ? 'แก้ไขหมวดหมู่วิชา' : 'เพิ่มหมวดหมู่วิชาใหม่'}
                      </h2>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          ชื่อรายวิชาเต็ม
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={catName}
                          onChange={(e) => setCatName(e.target.value)}
                          placeholder="เช่น วิชาภูมิศาสตร์เพิ่มเติม"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            ชื่อย่อสำหรับป้ายแท็บ
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={catShortName}
                            onChange={(e) => setCatShortName(e.target.value)}
                            placeholder="เช่น ภูมิศาสตร์"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            ลำดับแสดงผล
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={catOrder}
                            onChange={(e) => setCatOrder(Number(e.target.value))}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            ไอคอนประจำวิชา
                          </label>
                          <select
                            value={catIcon}
                            onChange={(e) => setCatIcon(e.target.value as CategoryIconName)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                          >
                            {CATEGORY_ICON_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            โทนสีไฮไลต์
                          </label>
                          <select
                            value={catAccent}
                            onChange={(e) => setCatAccent(e.target.value as CategoryAccent)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                          >
                            <option value="indigo">Indigo (น้ำเงินคราม)</option>
                            <option value="amber">Warm Amber (เหลืองอำพัน)</option>
                            <option value="emerald">Emerald (เขียวมรกต)</option>
                            <option value="slate">Slate (เทาเรียบหรู)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          คำอธิบายรายวิชา
                        </label>
                        <textarea
                          rows={3}
                          maxLength={300}
                          value={catDescription}
                          onChange={(e) => setCatDescription(e.target.value)}
                          placeholder="คำอธิบายสั้นๆ ของรายวิชา"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        {editingCatId && (
                          <button
                            type="button"
                            onClick={resetCatForm}
                            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700"
                          >
                            ยกเลิก
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={busy || !canEdit}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <FolderPlus size={15} />
                          <span>{editingCatId ? 'บันทึกหมวดหมู่' : 'เพิ่มรายวิชา'}</span>
                        </button>
                      </div>
                    </form>

                    <div className="soft-card space-y-3 rounded-3xl p-6">
                      <h3 className="text-base font-bold text-slate-900">
                        รายวิชาทั้งหมด ({categories.length})
                      </h3>
                      {categories.map((c) => {
                        const accent = ACCENT_STYLES[c.accent] || ACCENT_STYLES.indigo;
                        const count = lessons.filter((l) => l.categoryId === c.id).length;
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accent.iconBg} ${accent.iconColor}`}
                              >
                                <CategoryIcon icon={c.icon} size={18} />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-slate-900">
                                  {c.name}
                                </p>
                                <p className="text-xs text-slate-500">{count} บทเรียน</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditCat(c)}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300"
                              >
                                แก้ไข
                              </button>
                              <button
                                type="button"
                                disabled={busy || !canEdit}
                                onClick={() => deleteCategory(c.id)}
                                className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                              >
                                ลบ
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ==================== TAB 3: ANNOUNCEMENT SETTINGS ==================== */}
            {activeTab === 'announcement' && (
              <motion.div
                key="tab-announcement"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
                className="soft-card rounded-3xl p-6 sm:p-8"
              >
                <form onSubmit={handleAnnouncementSubmit} className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      ตั้งค่าแถบปักหมุดประกาศ (Pinned Announcement Bar)
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      เปิด/ปิด และแก้ไขข้อความประกาศด้านบนสุดของเว็บไซต์ให้ผู้เรียนเห็นแบบเรียลไทม์
                    </p>
                  </div>

                  {/* Live Preview of the Top Announcement Bar */}
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-500">
                      ตัวอย่างแถบประกาศที่จะแสดงด้านบนเว็บ
                    </span>
                    <div
                      className={`flex items-center justify-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
                        !annEnabled
                          ? 'border-dashed border-slate-200 bg-slate-50 text-slate-400'
                          : annTone === 'amber'
                            ? 'border-amber-200 bg-amber-50 text-amber-950'
                            : 'border-indigo-700/30 bg-indigo-600 text-white'
                      }`}
                    >
                      <Megaphone size={15} />
                      <span>
                        {annEnabled
                          ? annMessage || '(ยังไม่ได้พิมพ์ข้อความประกาศ)'
                          : 'แถบประกาศถูกปิดการแสดงผลอยู่'}
                      </span>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">แสดงแถบประกาศด้านบนเว็บ</p>
                      <p className="text-xs text-slate-500">
                        สลับเปิดหรือปิดการแสดงผลได้ทันทีโดยไม่ต้องลบข้อความเดิม
                      </p>
                    </div>
                    <button
                      id="switch-announcement-enabled"
                      type="button"
                      role="switch"
                      aria-checked={annEnabled}
                      onClick={() => setAnnEnabled((prev) => !prev)}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                        annEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                          annEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      ข้อความประกาศ
                    </label>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={annMessage}
                      onChange={(e) => setAnnMessage(e.target.value)}
                      placeholder="เช่น ประกาศ: อย่าลืมทบทวนบทที่ 2 ก่อนสอบวันศุกร์นี้"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-semibold text-slate-700">
                      สีของแถบประกาศ
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAnnTone('indigo')}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                          annTone === 'indigo'
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        <span className="h-3 w-3 rounded-full bg-indigo-600" />
                        <span>Indigo เด่นชัด</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAnnTone('amber')}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                          annTone === 'amber'
                            ? 'border-amber-500 bg-amber-50 text-amber-800'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        <span className="h-3 w-3 rounded-full bg-amber-500" />
                        <span>Warm Amber นุ่มนวล</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      id="btn-save-announcement"
                      type="submit"
                      disabled={busy || !canEdit}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Save size={15} />
                      <span>บันทึกการตั้งค่าประกาศ</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
