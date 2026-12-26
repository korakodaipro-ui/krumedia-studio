'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  TEACHER_ADMIN_EMAIL,
} from './firebase';
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_CATEGORIES,
  DEFAULT_LESSONS,
  DEFAULT_VIEW_COUNTS,
} from './seedData';
import { extractSlideTitles } from './slideParser';
import type {
  AnnouncementConfig,
  Category,
  CategoryAccent,
  CategoryIconName,
  Lesson,
  ToastNotice,
} from './types';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function getStandaloneUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export interface StudioContextValue {
  announcement: AnnouncementConfig;
  categories: Category[];
  lessons: Lesson[];
  viewCounts: Record<string, number>;
  announcementDismissed: boolean;
  dismissAnnouncement: () => void;

  quickSearchOpen: boolean;
  setQuickSearchOpen: (open: boolean) => void;
  focusMode: boolean;
  setFocusMode: (focus: boolean) => void;

  user: User | null;
  authNoticeUrl: string | null;
  isTeacherAuthorized: boolean;
  isStudioClaimed: boolean;
  isOwner: boolean;
  busy: boolean;

  toast: ToastNotice | null;
  notify: (message: string, tone?: 'neutral' | 'success' | 'error') => void;

  signInTeacher: () => Promise<void>;
  signOutTeacher: () => Promise<void>;
  initializeStudio: () => Promise<void>;

  recordLessonView: (lessonId: string) => void;
  saveAnnouncement: (data: {
    enabled: boolean;
    message: string;
    tone: 'indigo' | 'amber';
  }) => Promise<void>;
  saveCategory: (
    data: {
      name: string;
      shortName: string;
      description: string;
      icon: CategoryIconName;
      accent: CategoryAccent;
      order: number;
    },
    editingId?: string,
  ) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveLesson: (
    data: {
      categoryId: string;
      order: number;
      title: string;
      summary: string;
      videoUrl: string;
      duration: string;
      markdownContent: string;
      published: boolean;
    },
    editingId?: string,
  ) => Promise<void>;
  deleteLesson: (lessonId: string) => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNoticeUrl, setAuthNoticeUrl] = useState<string | null>(null);

  const [announcementDoc, setAnnouncementDoc] = useState<AnnouncementConfig | null>(null);
  const [categoriesDocs, setCategoriesDocs] = useState<Category[]>([]);
  const [lessonsDocs, setLessonsDocs] = useState<Lesson[]>([]);
  const [liveStatsMap, setLiveStatsMap] = useState<Record<string, number>>({});
  const [localViewBonus, setLocalViewBonus] = useState<Record<string, number>>({});

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const recordedInSessionRef = useRef<Set<string>>(new Set());

  const notify = useCallback(
    (message: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
      const id = Date.now();
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    [],
  );

  // Global Ctrl+K / Cmd+K Quick Search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Auth state listener
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setAuthNoticeUrl(null);
      }
    });

    return () => {
      unsubAuth();
    };
  }, []);

  const isTeacherAuthorized = Boolean(
    user && user.email?.toLowerCase() === TEACHER_ADMIN_EMAIL && user.emailVerified,
  );

  // Public real-time Firestore listeners (zero-PII public educational data)
  useEffect(() => {
    const unsubAnnouncement = onSnapshot(
      doc(db, 'announcements', 'main'),
      (snap) => {
        if (snap.exists()) {
          setAnnouncementDoc({ id: snap.id, ...(snap.data() as Omit<AnnouncementConfig, 'id'>) });
        } else {
          setAnnouncementDoc(null);
        }
      },
      (err) => console.error('announcements listener error:', err),
    );

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
          .filter((c) => typeof c.name === 'string' && c.name.length > 0)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCategoriesDocs(list);
      },
      (err) => console.error('categories listener error:', err),
    );

    const unsubStats = onSnapshot(
      collection(db, 'lessonStats'),
      (snap) => {
        const next: Record<string, number> = {};
        for (const d of snap.docs) {
          const val = Number(d.data()?.views || 0);
          if (Number.isFinite(val) && val >= 0) {
            next[d.id] = val;
          }
        }
        setLiveStatsMap(next);
      },
      (err) => console.error('lessonStats listener error:', err),
    );

    return () => {
      unsubAnnouncement();
      unsubCategories();
      unsubStats();
    };
  }, []);

  // Scoped lessons listener: verified teacher admin sees all their lessons (including drafts);
  // students and non-admin visitors query only published == true to match Firestore rules.
  useEffect(() => {
    if (!authReady) return;
    const lessonsQuery =
      isTeacherAuthorized && user
        ? query(collection(db, 'lessons'), where('ownerId', '==', user.uid))
        : query(collection(db, 'lessons'), where('published', '==', true));

    const unsubLessons = onSnapshot(
      lessonsQuery,
      (snap) => {
        const list = snap.docs
          .flatMap((d): Lesson[] => {
            const raw = d.data() as Partial<Omit<Lesson, 'id'>>;
            if (
              typeof raw.categoryId !== 'string' ||
              raw.categoryId.length === 0 ||
              typeof raw.markdownContent !== 'string' ||
              raw.markdownContent.length === 0 ||
              typeof raw.title !== 'string' ||
              raw.title.length === 0
            ) {
              return [];
            }
            return [
              {
                id: d.id,
                ownerId: raw.ownerId || '',
                categoryId: raw.categoryId,
                order: Number(raw.order || 1),
                title: raw.title,
                summary: typeof raw.summary === 'string' ? raw.summary : '',
                videoUrl: typeof raw.videoUrl === 'string' ? raw.videoUrl : '',
                duration: typeof raw.duration === 'string' ? raw.duration : '',
                markdownContent: raw.markdownContent,
                slideTitles: Array.isArray(raw.slideTitles)
                  ? raw.slideTitles
                  : extractSlideTitles(raw.markdownContent, raw.title),
                published: raw.published !== false,
                createdAt: raw.createdAt || '',
                updatedAt: raw.updatedAt || '',
              },
            ];
          })
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setLessonsDocs(list);
      },
      (err) => console.error('lessons listener error:', err),
    );

    return () => {
      unsubLessons();
    };
  }, [authReady, isTeacherAuthorized, user]);

  const isStudioClaimed = Boolean(announcementDoc && announcementDoc.ownerId);
  const isOwner = Boolean(isTeacherAuthorized && announcementDoc?.ownerId === user?.uid);

  const announcement = useMemo<AnnouncementConfig>(
    () => announcementDoc || DEFAULT_ANNOUNCEMENT,
    [announcementDoc],
  );

  // Re-show announcement bar if teacher edits its message or re-enables it
  useEffect(() => {
    if (announcement.enabled) {
      setAnnouncementDismissed(false);
    }
  }, [announcement.message, announcement.enabled]);

  const categories = useMemo<Category[]>(
    () => (isStudioClaimed ? categoriesDocs : DEFAULT_CATEGORIES),
    [isStudioClaimed, categoriesDocs],
  );

  const lessons = useMemo<Lesson[]>(
    () => (isStudioClaimed ? lessonsDocs : DEFAULT_LESSONS),
    [isStudioClaimed, lessonsDocs],
  );

  const viewCounts = useMemo<Record<string, number>>(() => {
    const merged: Record<string, number> = {};
    for (const lesson of lessons) {
      const base = DEFAULT_VIEW_COUNTS[lesson.id] ?? 12;
      const persisted = liveStatsMap[lesson.id] ?? 0;
      const localBonus = persisted > 0 ? 0 : (localViewBonus[lesson.id] ?? 0);
      merged[lesson.id] = base + persisted + localBonus;
    }
    return merged;
  }, [lessons, liveStatsMap, localViewBonus]);

  const recordLessonView = useCallback((lessonId: string) => {
    if (!lessonId || recordedInSessionRef.current.has(lessonId)) return;
    recordedInSessionRef.current.add(lessonId);

    setLocalViewBonus((prev) => ({
      ...prev,
      [lessonId]: (prev[lessonId] || 0) + 1,
    }));

    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId }),
    }).catch(() => {
      // Keep local optimistic increment if offline
    });
  }, []);

  const ensureTeacherSignedIn = useCallback(async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;

    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return null;
    }

    if (window.self !== window.top) {
      setAuthNoticeUrl(standaloneUrl.toString());
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAuthNoticeUrl(null);
      return cred.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthNoticeUrl(getStandaloneUrl());
      }
      notify('ไม่สามารถเข้าสู่ระบบ Google ได้ กรุณาลองใหม่อีกครั้ง', 'error');
      return null;
    }
  }, [notify]);

  const bootstrapStudioIfNeeded = useCallback(
    async (
      signedUser: User,
      overrideAnnouncement?: Partial<AnnouncementConfig>,
    ): Promise<boolean> => {
      if (announcementDoc?.ownerId) {
        if (announcementDoc.ownerId !== signedUser.uid) {
          notify('บัญชีนี้ไม่ใช่ผู้ดูแลระบบของเว็บไซต์นี้', 'error');
          return false;
        }
        return true;
      }

      const now = new Date().toISOString();
      const parentBatch = writeBatch(db);

      parentBatch.set(doc(db, 'announcements', 'main'), {
        ownerId: signedUser.uid,
        enabled: overrideAnnouncement?.enabled ?? DEFAULT_ANNOUNCEMENT.enabled,
        message: overrideAnnouncement?.message ?? DEFAULT_ANNOUNCEMENT.message,
        tone: overrideAnnouncement?.tone ?? DEFAULT_ANNOUNCEMENT.tone,
        updatedAt: now,
      });

      for (const cat of DEFAULT_CATEGORIES) {
        parentBatch.set(doc(db, 'categories', cat.id), {
          ownerId: signedUser.uid,
          name: cat.name,
          shortName: cat.shortName,
          description: cat.description,
          icon: cat.icon,
          accent: cat.accent,
          order: Math.trunc(cat.order),
          createdAt: cat.createdAt,
          updatedAt: now,
        });
      }

      const lessonBatch = writeBatch(db);
      for (const lesson of DEFAULT_LESSONS) {
        lessonBatch.set(doc(db, 'lessons', lesson.id), {
          ownerId: signedUser.uid,
          categoryId: lesson.categoryId,
          order: Math.trunc(lesson.order),
          title: lesson.title,
          summary: lesson.summary,
          videoUrl: lesson.videoUrl,
          duration: lesson.duration,
          markdownContent: lesson.markdownContent,
          slideTitles: lesson.slideTitles,
          published: lesson.published,
          createdAt: lesson.createdAt,
          updatedAt: now,
        });
      }

      try {
        await parentBatch.commit();
        await lessonBatch.commit();
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'announcements/main');
      }
    },
    [announcementDoc, notify],
  );

  const signInTeacher = useCallback(async () => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (signed) {
        notify(`เข้าสู่ระบบแล้ว: ${signed.email || signed.displayName}`, 'success');
      }
    } finally {
      setBusy(false);
    }
  }, [ensureTeacherSignedIn, notify]);

  const signOutTeacher = useCallback(async () => {
    setBusy(true);
    try {
      await signOut(auth);
      notify('ออกจากระบบเรียบร้อยแล้ว', 'neutral');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  const initializeStudio = useCallback(async () => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      const ok = await bootstrapStudioIfNeeded(signed);
      if (ok) {
        notify('เปิดใช้งานระบบจัดการหลังบ้านเรียบร้อยแล้ว', 'success');
      }
    } catch {
      notify('ไม่สามารถเปิดใช้งานระบบหลังบ้านได้', 'error');
    } finally {
      setBusy(false);
    }
  }, [ensureTeacherSignedIn, bootstrapStudioIfNeeded, notify]);

  const saveAnnouncement = useCallback(
    async (data: { enabled: boolean; message: string; tone: 'indigo' | 'amber' }) => {
      setBusy(true);
      try {
        const signed = await ensureTeacherSignedIn();
        if (!signed) return;
        const now = new Date().toISOString();
        if (!announcementDoc?.ownerId) {
          await bootstrapStudioIfNeeded(signed, data);
        } else {
          await updateDoc(doc(db, 'announcements', 'main'), {
            enabled: Boolean(data.enabled),
            message: data.message.trim().slice(0, 300),
            tone: data.tone,
            updatedAt: now,
          });
        }
        notify('อัปเดตแถบประกาศปักหมุดเรียบร้อยแล้ว', 'success');
      } catch (err) {
        notify('ไม่สามารถบันทึกประกาศได้', 'error');
        handleFirestoreError(err, OperationType.WRITE, 'announcements/main');
      } finally {
        setBusy(false);
      }
    },
    [ensureTeacherSignedIn, announcementDoc, bootstrapStudioIfNeeded, notify],
  );

  const saveCategory = useCallback(
    async (
      data: {
        name: string;
        shortName: string;
        description: string;
        icon: CategoryIconName;
        accent: CategoryAccent;
        order: number;
      },
      editingId?: string,
    ) => {
      setBusy(true);
      try {
        const signed = await ensureTeacherSignedIn();
        if (!signed) return;
        const ok = await bootstrapStudioIfNeeded(signed);
        if (!ok) return;

        const now = new Date().toISOString();
        const payload = {
          name: data.name.trim().slice(0, 120),
          shortName: (data.shortName.trim() || data.name.trim()).slice(0, 60),
          description: data.description.trim().slice(0, 300),
          icon: data.icon,
          accent: data.accent,
          order: Math.trunc(Math.max(0, Math.min(999, Number(data.order) || 0))),
          updatedAt: now,
        };

        if (editingId) {
          await updateDoc(doc(db, 'categories', editingId), payload);
        } else {
          const targetId = makeDocId('cat');
          await setDoc(doc(db, 'categories', targetId), {
            ownerId: signed.uid,
            ...payload,
            createdAt: now,
          });
        }
        notify(editingId ? 'แก้ไขหมวดหมู่วิชาแล้ว' : 'เพิ่มหมวดหมู่วิชาใหม่แล้ว', 'success');
      } catch (err) {
        notify('ไม่สามารถบันทึกหมวดหมู่วิชาได้', 'error');
        handleFirestoreError(err, OperationType.WRITE, `categories/${editingId || 'new'}`);
      } finally {
        setBusy(false);
      }
    },
    [ensureTeacherSignedIn, bootstrapStudioIfNeeded, notify],
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      setBusy(true);
      try {
        const signed = await ensureTeacherSignedIn();
        if (!signed) return;
        if (!isStudioClaimed) {
          notify('กรุณากดเปิดใช้งานระบบหลังบ้านก่อนลบข้อมูล', 'error');
          return;
        }
        const relatedLessons = lessons.filter((l) => l.categoryId === categoryId);
        for (const l of relatedLessons) {
          await deleteDoc(doc(db, 'lessons', l.id));
        }
        await deleteDoc(doc(db, 'categories', categoryId));
        notify('ลบหมวดหมู่วิชาเรียบร้อยแล้ว', 'neutral');
      } catch (err) {
        notify('ไม่สามารถลบหมวดหมู่วิชาได้', 'error');
        handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
      } finally {
        setBusy(false);
      }
    },
    [ensureTeacherSignedIn, isStudioClaimed, lessons, notify],
  );

  const saveLesson = useCallback(
    async (
      data: {
        categoryId: string;
        order: number;
        title: string;
        summary: string;
        videoUrl: string;
        duration: string;
        markdownContent: string;
        published: boolean;
      },
      editingId?: string,
    ) => {
      setBusy(true);
      try {
        const signed = await ensureTeacherSignedIn();
        if (!signed) return;
        const ok = await bootstrapStudioIfNeeded(signed);
        if (!ok) return;

        const now = new Date().toISOString();
        const trimmedTitle = data.title.trim().slice(0, 180);
        const trimmedMd = data.markdownContent.trim().slice(0, 25000);
        const slideTitles = extractSlideTitles(trimmedMd, trimmedTitle);

        const payload = {
          categoryId: data.categoryId.trim().slice(0, 128),
          order: Math.trunc(Math.max(1, Math.min(999, Number(data.order) || 1))),
          title: trimmedTitle,
          summary: data.summary.trim().slice(0, 400),
          videoUrl: data.videoUrl.trim().slice(0, 1000),
          duration: data.duration.trim().slice(0, 30),
          markdownContent: trimmedMd,
          slideTitles,
          published: Boolean(data.published),
          updatedAt: now,
        };

        if (editingId) {
          await updateDoc(doc(db, 'lessons', editingId), payload);
        } else {
          const targetId = makeDocId('lesson');
          await setDoc(doc(db, 'lessons', targetId), {
            ownerId: signed.uid,
            ...payload,
            createdAt: now,
          });
        }
        notify(
          editingId
            ? `บันทึกการแก้ไขบทเรียน (${slideTitles.length} สไลด์) แล้ว`
            : `เพิ่มบทเรียนใหม่ (${slideTitles.length} สไลด์) เรียบร้อยแล้ว`,
          'success',
        );
      } catch (err) {
        notify('ไม่สามารถบันทึกบทเรียนได้', 'error');
        handleFirestoreError(err, OperationType.WRITE, `lessons/${editingId || 'new'}`);
      } finally {
        setBusy(false);
      }
    },
    [ensureTeacherSignedIn, bootstrapStudioIfNeeded, notify],
  );

  const deleteLesson = useCallback(
    async (lessonId: string) => {
      setBusy(true);
      try {
        const signed = await ensureTeacherSignedIn();
        if (!signed) return;
        if (!isStudioClaimed) {
          notify('กรุณากดเปิดใช้งานระบบหลังบ้านก่อนลบข้อมูล', 'error');
          return;
        }
        await deleteDoc(doc(db, 'lessons', lessonId));
        notify('ลบบทเรียนเรียบร้อยแล้ว', 'neutral');
      } catch (err) {
        notify('ไม่สามารถลบบทเรียนได้', 'error');
        handleFirestoreError(err, OperationType.DELETE, `lessons/${lessonId}`);
      } finally {
        setBusy(false);
      }
    },
    [ensureTeacherSignedIn, isStudioClaimed, notify],
  );

  const value = useMemo<StudioContextValue>(
    () => ({
      announcement,
      categories,
      lessons,
      viewCounts,
      announcementDismissed,
      dismissAnnouncement: () => setAnnouncementDismissed(true),
      quickSearchOpen,
      setQuickSearchOpen,
      focusMode,
      setFocusMode,
      user,
      authNoticeUrl,
      isTeacherAuthorized,
      isStudioClaimed,
      isOwner,
      busy,
      toast,
      notify,
      signInTeacher,
      signOutTeacher,
      initializeStudio,
      recordLessonView,
      saveAnnouncement,
      saveCategory,
      deleteCategory,
      saveLesson,
      deleteLesson,
    }),
    [
      announcement,
      categories,
      lessons,
      viewCounts,
      announcementDismissed,
      quickSearchOpen,
      focusMode,
      user,
      authNoticeUrl,
      isTeacherAuthorized,
      isStudioClaimed,
      isOwner,
      busy,
      toast,
      notify,
      signInTeacher,
      signOutTeacher,
      initializeStudio,
      recordLessonView,
      saveAnnouncement,
      saveCategory,
      deleteCategory,
      saveLesson,
      deleteLesson,
    ],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
