import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { ArrowRight, Lock, Play } from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { DEFAULT_LESSONS, DEFAULT_SITE_CONFIG, DEFAULT_TOPICS } from './lib/seedData';
import { isSafeMediaUrl, resolveImageUrl } from './lib/mediaUtils';
import { isValidAppsScriptUrl, pullFromAppsScript, pushToAppsScript } from './lib/appsScript';
import type {
  AdminTab,
  AppView,
  Lesson,
  SiteConfig,
  TeacherSettings,
  ToastNotice,
  Topic,
} from './types';
import { Navbar } from './components/Navbar';
import { DynamicToast } from './components/DynamicToast';
import { SpotlightCard } from './components/SpotlightCard';
import {
  AmbientCanvas,
  BlurRevealText,
  ScrollProgressHairline,
  ScrollTopOrb,
} from './components/MotionPrimitives';
import { HomeView } from './components/HomeView';
import { TopicDetailView } from './components/TopicDetailView';
import { VideoLessonView } from './components/VideoLessonView';
import { TeacherAdminView } from './components/TeacherAdminView';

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

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authNoticeUrl, setAuthNoticeUrl] = useState<string | null>(null);

  const [siteConfigDoc, setSiteConfigDoc] = useState<SiteConfig | null>(null);
  const [topicsDocs, setTopicsDocs] = useState<Topic[]>([]);
  const [lessonsDocs, setLessonsDocs] = useState<Lesson[]>([]);
  const [teacherSettings, setTeacherSettings] = useState<TeacherSettings | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<AdminTab>('banner');
  const [videoTopicFilter, setVideoTopicFilter] = useState<string>('all');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<ToastNotice | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#090A0D' : '#F7F8FB');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const notify = useCallback((message: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
    const id = Date.now();
    setNotice({ id, message, tone });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Read initial deep-link query params (?topic=... / ?lesson=... / ?view=admin)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lessonParam = params.get('lesson');
    const topicParam = params.get('topic');
    const viewParam = params.get('view');

    if (lessonParam) {
      setSelectedLessonId(lessonParam);
      setView('lesson');
    } else if (topicParam) {
      setSelectedTopicId(topicParam);
      setView('topic-detail');
    } else if (viewParam === 'admin') {
      setView('admin');
    } else if (viewParam === 'topics') {
      setView('topics');
    } else if (viewParam === 'videos') {
      setView('videos');
    }
  }, []);

  const syncUrlParams = useCallback((next: { view?: AppView; topic?: string | null; lesson?: string | null }) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('view');
    url.searchParams.delete('topic');
    url.searchParams.delete('lesson');
    if (next.lesson) {
      url.searchParams.set('lesson', next.lesson);
    } else if (next.topic) {
      url.searchParams.set('topic', next.topic);
    } else if (next.view && next.view !== 'home') {
      url.searchParams.set('view', next.view);
    }
    window.history.replaceState({}, '', url.toString());
  }, []);

  // Public real-time Firestore listeners (anyone with link can view immediately)
  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'siteConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          setSiteConfigDoc({ id: snap.id, ...(snap.data() as Omit<SiteConfig, 'id'>) });
        } else {
          setSiteConfigDoc(null);
        }
      },
      (err) => {
        console.error('siteConfig listener error:', err);
      },
    );

    const unsubTopics = onSnapshot(
      collection(db, 'topics'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Topic, 'id'>) }))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setTopicsDocs(list);
      },
      (err) => {
        console.error('topics listener error:', err);
      },
    );

    const unsubLessons = onSnapshot(
      collection(db, 'lessons'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Lesson, 'id'>) }))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setLessonsDocs(list);
      },
      (err) => {
        console.error('lessons listener error:', err);
      },
    );

    return () => {
      unsubConfig();
      unsubTopics();
      unsubLessons();
    };
  }, []);

  // Auth listener & private owner-only teacherSettings listener
  useEffect(() => {
    let unsubSettings: Unsubscribe | null = null;
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      unsubSettings?.();
      unsubSettings = null;
      if (!nextUser) {
        setTeacherSettings(null);
        return;
      }
      setAuthNoticeUrl(null);
      unsubSettings = onSnapshot(
        doc(db, 'teacherSettings', nextUser.uid),
        (snap) => {
          if (snap.exists()) {
            setTeacherSettings(snap.data() as TeacherSettings);
          } else {
            setTeacherSettings(null);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `teacherSettings/${nextUser.uid}`),
      );
    });

    return () => {
      unsubSettings?.();
      unsubAuth();
    };
  }, []);

  const TEACHER_ADMIN_EMAIL = 'jiraphat202551@gmail.com';
  const isTeacherAuthorized = Boolean(
    user && user.email?.toLowerCase() === TEACHER_ADMIN_EMAIL && user.emailVerified,
  );
  const isStudioClaimed = Boolean(siteConfigDoc && siteConfigDoc.ownerId);
  const isOwner = Boolean(isTeacherAuthorized && siteConfigDoc?.ownerId === user?.uid);

  const activeSiteConfig = useMemo<SiteConfig>(
    () => siteConfigDoc || DEFAULT_SITE_CONFIG,
    [siteConfigDoc],
  );

  const activeTopics = useMemo<Topic[]>(
    () => (isStudioClaimed ? topicsDocs : DEFAULT_TOPICS),
    [isStudioClaimed, topicsDocs],
  );

  const activeLessons = useMemo<Lesson[]>(
    () => (isStudioClaimed ? lessonsDocs : DEFAULT_LESSONS),
    [isStudioClaimed, lessonsDocs],
  );

  // Update browser document title dynamically
  useEffect(() => {
    document.title = activeSiteConfig.siteTitle || 'สื่อการสอนออนไลน์';
  }, [activeSiteConfig.siteTitle]);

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
    async (signedUser: User, overrideConfig?: Partial<SiteConfig>): Promise<boolean> => {
      if (siteConfigDoc?.ownerId) {
        if (siteConfigDoc.ownerId !== signedUser.uid) {
          notify('บัญชีนี้ไม่ใช่เจ้าของระบบหลังบ้าน', 'error');
          return false;
        }
        return true;
      }

      const now = new Date().toISOString();
      const parentBatch = writeBatch(db);

      const initialConfig: Omit<SiteConfig, 'id'> = {
        ownerId: signedUser.uid,
        siteTitle: overrideConfig?.siteTitle ?? DEFAULT_SITE_CONFIG.siteTitle,
        siteSubtitle: overrideConfig?.siteSubtitle ?? DEFAULT_SITE_CONFIG.siteSubtitle,
        heroImageUrl: overrideConfig?.heroImageUrl ?? DEFAULT_SITE_CONFIG.heroImageUrl,
        heroCaption: overrideConfig?.heroCaption ?? DEFAULT_SITE_CONFIG.heroCaption,
        updatedAt: now,
      };
      parentBatch.set(doc(db, 'siteConfig', 'main'), initialConfig);

      for (const topic of DEFAULT_TOPICS) {
        parentBatch.set(doc(db, 'topics', topic.id), {
          ownerId: signedUser.uid,
          title: topic.title,
          subtitle: topic.subtitle,
          bannerUrl: topic.bannerUrl,
          category: topic.category,
          order: Math.trunc(topic.order),
          createdAt: topic.createdAt,
          updatedAt: now,
        });
      }

      const lessonBatch = writeBatch(db);
      for (const lesson of DEFAULT_LESSONS) {
        lessonBatch.set(doc(db, 'lessons', lesson.id), {
          ownerId: signedUser.uid,
          topicId: lesson.topicId,
          order: Math.trunc(lesson.order),
          bannerTitle: lesson.bannerTitle,
          bannerImageUrl: lesson.bannerImageUrl,
          videoTitle: lesson.videoTitle,
          videoUrl: lesson.videoUrl,
          summary: lesson.summary,
          outcomes: lesson.outcomes,
          duration: lesson.duration,
          featured: lesson.featured,
          createdAt: lesson.createdAt,
          updatedAt: now,
        });
      }

      try {
        await parentBatch.commit();
        await lessonBatch.commit();
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/main');
      }
    },
    [siteConfigDoc, notify],
  );

  const handleSignIn = async () => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (signed) {
        notify(`เข้าสู่ระบบแล้ว: ${signed.email || signed.displayName}`, 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut(auth);
      notify('ออกจากระบบเรียบร้อยแล้ว', 'neutral');
    } finally {
      setBusy(false);
    }
  };

  const handleInitializeStudio = async () => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      const ok = await bootstrapStudioIfNeeded(signed);
      if (ok) {
        notify('เปิดใช้งานระบบหลังบ้านเรียบร้อยแล้ว', 'success');
      }
    } catch {
      notify('เกิดข้อผิดพลาดในการเปิดใช้งานระบบหลังบ้าน', 'error');
    } finally {
      setBusy(false);
    }
  };

  const triggerAutoSyncIfEnabled = useCallback(
    async (
      signedUser: User,
      nextConfig: SiteConfig,
      nextTopics: Topic[],
      nextLessons: Lesson[],
    ) => {
      const targetUrl = teacherSettings?.appsScriptUrl?.trim() || '';
      const shouldAutoSync = teacherSettings?.autoSync !== false;
      if (!shouldAutoSync || !isValidAppsScriptUrl(targetUrl)) return;

      try {
        const result = await pushToAppsScript(targetUrl, {
          siteConfig: {
            siteTitle: nextConfig.siteTitle,
            siteSubtitle: nextConfig.siteSubtitle,
            heroImageUrl: nextConfig.heroImageUrl,
            heroCaption: nextConfig.heroCaption,
            updatedAt: nextConfig.updatedAt,
          },
          topics: nextTopics.map(({ ownerId: _o, ...rest }) => rest),
          lessons: nextLessons.map(({ ownerId: _o, ...rest }) => rest),
        });
        const syncedAt = result.syncedAt || new Date().toISOString();
        await setDoc(doc(db, 'teacherSettings', signedUser.uid), {
          ownerId: signedUser.uid,
          appsScriptUrl: targetUrl.slice(0, 1000),
          sheetName: teacherSettings?.sheetName || '',
          autoSync: true,
          lastSyncedAt: syncedAt,
          updatedAt: syncedAt,
        });
      } catch {
        notify('บันทึกบนเว็บแล้ว (ซิงก์ไป Google Sheets ไม่สำเร็จ ลองกดซิงก์อีกครั้งในแท็บ 4)', 'error');
      }
    },
    [teacherSettings, notify],
  );

  const handleSaveSiteConfig = async (data: {
    siteTitle: string;
    siteSubtitle: string;
    heroImageUrl: string;
    heroCaption: string;
  }) => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      const now = new Date().toISOString();
      if (!siteConfigDoc?.ownerId) {
        await bootstrapStudioIfNeeded(signed, data);
      } else {
        if (siteConfigDoc.ownerId !== signed.uid) {
          notify('บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูล', 'error');
          return;
        }
        await updateDoc(doc(db, 'siteConfig', 'main'), {
          ...data,
          updatedAt: now,
        });
      }
      const nextConfig: SiteConfig = {
        ...activeSiteConfig,
        ownerId: signed.uid,
        ...data,
        updatedAt: now,
      };
      await triggerAutoSyncIfEnabled(signed, nextConfig, activeTopics, activeLessons);
      notify('บันทึกแบนเนอร์และข้อมูลหน้าหลักแล้ว', 'success');
    } catch (err) {
      notify('บันทึกไม่สำเร็จ กรุณาตรวจสอบสิทธิ์บัญชี', 'error');
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/main');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTopic = async (
    data: {
      title: string;
      subtitle: string;
      bannerUrl: string;
      category: string;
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
        ...data,
        order: Math.trunc(Math.max(0, Math.min(999, Number(data.order) || 0))),
        updatedAt: now,
      };

      let nextTopics: Topic[];
      if (editingId) {
        await updateDoc(doc(db, 'topics', editingId), payload);
        nextTopics = activeTopics.map((t) =>
          t.id === editingId ? { ...t, ...payload } : t,
        );
      } else {
        const targetId = makeDocId('topic');
        const createdTopic: Topic = {
          id: targetId,
          ownerId: signed.uid,
          ...payload,
          createdAt: now,
        };
        await setDoc(doc(db, 'topics', targetId), {
          ownerId: signed.uid,
          ...payload,
          createdAt: now,
        });
        nextTopics = [...activeTopics, createdTopic];
      }
      await triggerAutoSyncIfEnabled(signed, activeSiteConfig, nextTopics, activeLessons);
      notify(editingId ? 'แก้ไขหัวข้อการสอนและอัปเดตชีตแล้ว' : 'เพิ่มหัวข้อการสอนและแยกชีตแล้ว', 'success');
    } catch (err) {
      notify('ไม่สามารถบันทึกหัวข้อได้', 'error');
      handleFirestoreError(err, OperationType.WRITE, `topics/${editingId || 'new'}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      if (!isStudioClaimed) {
        notify('กรุณากดเปิดใช้งานหลังบ้านก่อนลบข้อมูล', 'error');
        return;
      }
      const related = activeLessons.filter((l) => l.topicId === topicId);
      for (const l of related) {
        await deleteDoc(doc(db, 'lessons', l.id));
      }
      await deleteDoc(doc(db, 'topics', topicId));
      const nextTopics = activeTopics.filter((t) => t.id !== topicId);
      const nextLessons = activeLessons.filter((l) => l.topicId !== topicId);
      await triggerAutoSyncIfEnabled(signed, activeSiteConfig, nextTopics, nextLessons);
      notify('ลบหัวข้อการสอนแล้ว', 'neutral');
    } catch (err) {
      notify('ไม่สามารถลบหัวข้อได้', 'error');
      handleFirestoreError(err, OperationType.DELETE, `topics/${topicId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveLesson = async (
    data: {
      topicId: string;
      order: number;
      bannerTitle: string;
      bannerImageUrl: string;
      videoTitle: string;
      videoUrl: string;
      summary: string;
      outcomes: string[];
      duration: string;
      featured: boolean;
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
        ...data,
        order: Math.trunc(Math.max(1, Math.min(999, Number(data.order) || 1))),
        updatedAt: now,
      };

      let nextLessons: Lesson[];
      if (editingId) {
        await updateDoc(doc(db, 'lessons', editingId), payload);
        nextLessons = activeLessons.map((l) =>
          l.id === editingId ? { ...l, ...payload } : l,
        );
      } else {
        const targetId = makeDocId('lesson');
        const createdLesson: Lesson = {
          id: targetId,
          ownerId: signed.uid,
          ...payload,
          createdAt: now,
        };
        await setDoc(doc(db, 'lessons', targetId), {
          ownerId: signed.uid,
          ...payload,
          createdAt: now,
        });
        nextLessons = [...activeLessons, createdLesson];
      }
      await triggerAutoSyncIfEnabled(signed, activeSiteConfig, activeTopics, nextLessons);
      notify(editingId ? 'บันทึกการแก้ไขบทเรียนแล้ว' : 'เพิ่มบทเรียนวิดีโอใหม่แล้ว', 'success');
    } catch (err) {
      notify('ไม่สามารถบันทึกบทเรียนได้', 'error');
      handleFirestoreError(err, OperationType.WRITE, `lessons/${editingId || 'new'}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      if (!isStudioClaimed) {
        notify('กรุณากดเปิดใช้งานหลังบ้านก่อนลบข้อมูล', 'error');
        return;
      }
      await deleteDoc(doc(db, 'lessons', lessonId));
      const nextLessons = activeLessons.filter((l) => l.id !== lessonId);
      await triggerAutoSyncIfEnabled(signed, activeSiteConfig, activeTopics, nextLessons);
      notify('ลบบทเรียนแล้ว', 'neutral');
    } catch (err) {
      notify('ไม่สามารถลบบทเรียนได้', 'error');
      handleFirestoreError(err, OperationType.DELETE, `lessons/${lessonId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAppsScriptSettings = async (
    appsScriptUrl: string,
    sheetName: string,
    autoSync: boolean,
  ) => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      const now = new Date().toISOString();
      await setDoc(doc(db, 'teacherSettings', signed.uid), {
        ownerId: signed.uid,
        appsScriptUrl: appsScriptUrl.slice(0, 1000),
        sheetName: sheetName.slice(0, 120),
        autoSync: Boolean(autoSync),
        lastSyncedAt: teacherSettings?.lastSyncedAt || '',
        updatedAt: now,
      });
      notify('บันทึกการตั้งค่า Apps Script แล้ว', 'success');
    } catch (err) {
      notify('ไม่สามารถบันทึกการตั้งค่า Apps Script ได้', 'error');
      handleFirestoreError(err, OperationType.WRITE, 'teacherSettings');
    } finally {
      setBusy(false);
    }
  };

  const handlePushAppsScript = async (appsScriptUrl: string) => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      const result = await pushToAppsScript(appsScriptUrl, {
        siteConfig: {
          siteTitle: activeSiteConfig.siteTitle,
          siteSubtitle: activeSiteConfig.siteSubtitle,
          heroImageUrl: activeSiteConfig.heroImageUrl,
          heroCaption: activeSiteConfig.heroCaption,
          updatedAt: activeSiteConfig.updatedAt,
        },
        topics: activeTopics.map(({ ownerId: _o, ...rest }) => rest),
        lessons: activeLessons.map(({ ownerId: _o, ...rest }) => rest),
      });
      const syncedAt = result.syncedAt || new Date().toISOString();
      await setDoc(doc(db, 'teacherSettings', signed.uid), {
        ownerId: signed.uid,
        appsScriptUrl: appsScriptUrl.slice(0, 1000),
        sheetName: teacherSettings?.sheetName || '',
        autoSync: teacherSettings?.autoSync ?? true,
        lastSyncedAt: syncedAt,
        updatedAt: syncedAt,
      });
      const tabCount = result.tabs?.length ?? result.counts?.tabs ?? activeTopics.length;
      notify(`ส่งข้อมูลและแยกชีตอัตโนมัติ ${tabCount} หัวข้อเรียบร้อยแล้ว`, 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'เชื่อมต่อ Apps Script ไม่สำเร็จ';
      notify(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePullAppsScript = async (appsScriptUrl: string) => {
    setBusy(true);
    try {
      const signed = await ensureTeacherSignedIn();
      if (!signed) return;
      const ok = await bootstrapStudioIfNeeded(signed);
      if (!ok) return;

      const pulled = await pullFromAppsScript(appsScriptUrl);
      const now = new Date().toISOString();
      const parentBatch = writeBatch(db);
      const lessonBatch = writeBatch(db);

      const safeUrl = (val: unknown): string => {
        const str = String(val || '').trim().slice(0, 1000);
        return isSafeMediaUrl(str) ? str : '';
      };

      const sanitizeId = (val: unknown, prefix: string): string => {
        const cleaned = String(val || '')
          .replace(/\//g, '-')
          .trim()
          .slice(0, 128);
        return cleaned || makeDocId(prefix);
      };

      if (pulled.siteConfig) {
        parentBatch.update(doc(db, 'siteConfig', 'main'), {
          siteTitle: String(pulled.siteConfig.siteTitle || activeSiteConfig.siteTitle).slice(0, 120),
          siteSubtitle: String(pulled.siteConfig.siteSubtitle || '').slice(0, 300),
          heroImageUrl: safeUrl(pulled.siteConfig.heroImageUrl),
          heroCaption: String(pulled.siteConfig.heroCaption || '').slice(0, 120),
          updatedAt: now,
        });
      }

      const existingTopicIds = new Set(activeTopics.map((item) => item.id));
      const availableTopicIds = new Set(existingTopicIds);

      if (Array.isArray(pulled.topics)) {
        for (const t of pulled.topics) {
          const tid = sanitizeId(t.id, 'topic');
          availableTopicIds.add(tid);
          const topicFields = {
            title: String(t.title || 'หัวข้อการสอน').slice(0, 120),
            subtitle: String(t.subtitle || '').slice(0, 300),
            bannerUrl: safeUrl(t.bannerUrl),
            category: String(t.category || 'หัวข้อการสอน').slice(0, 60),
            order: Math.trunc(Math.max(0, Math.min(999, Number(t.order) || 0))),
            updatedAt: now,
          };
          if (existingTopicIds.has(tid)) {
            parentBatch.update(doc(db, 'topics', tid), topicFields);
          } else {
            parentBatch.set(doc(db, 'topics', tid), {
              ownerId: signed.uid,
              ...topicFields,
              createdAt: now,
            });
          }
        }
      }

      parentBatch.set(doc(db, 'teacherSettings', signed.uid), {
        ownerId: signed.uid,
        appsScriptUrl: appsScriptUrl.slice(0, 1000),
        sheetName: teacherSettings?.sheetName || '',
        autoSync: teacherSettings?.autoSync ?? true,
        lastSyncedAt: now,
        updatedAt: now,
      });

      await parentBatch.commit();

      const existingLessonIds = new Set(activeLessons.map((item) => item.id));
      const fallbackTopicId = Array.from(availableTopicIds)[0] || 'topic-1';

      if (Array.isArray(pulled.lessons) && pulled.lessons.length > 0) {
        for (const l of pulled.lessons) {
          const lid = sanitizeId(l.id, 'lesson');
          const rawTopicId = String(l.topicId || '').replace(/\//g, '-').trim().slice(0, 128);
          const resolvedTopicId = availableTopicIds.has(rawTopicId) ? rawTopicId : fallbackTopicId;
          const lessonFields = {
            topicId: resolvedTopicId,
            order: Math.trunc(Math.max(1, Math.min(999, Number(l.order) || 1))),
            bannerTitle: String(l.bannerTitle || 'บทเรียน').slice(0, 160),
            bannerImageUrl: safeUrl(l.bannerImageUrl),
            videoTitle: String(l.videoTitle || l.bannerTitle || 'บทเรียน').slice(0, 180),
            videoUrl: safeUrl(l.videoUrl),
            summary: String(l.summary || '').slice(0, 3000),
            outcomes: Array.isArray(l.outcomes)
              ? l.outcomes.slice(0, 10).map((o) => String(o).slice(0, 240))
              : [],
            duration: String(l.duration || '').slice(0, 30),
            featured: Boolean(l.featured),
            updatedAt: now,
          };
          if (existingLessonIds.has(lid)) {
            lessonBatch.update(doc(db, 'lessons', lid), lessonFields);
          } else {
            lessonBatch.set(doc(db, 'lessons', lid), {
              ownerId: signed.uid,
              ...lessonFields,
              createdAt: now,
            });
          }
        }
        await lessonBatch.commit();
      }
      notify('นำเข้าข้อมูลจาก Google Sheets เรียบร้อยแล้ว', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ดึงข้อมูลจาก Apps Script ไม่สำเร็จ';
      notify(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  // Navigation Handlers
  const openHome = () => {
    setView('home');
    setSelectedTopicId(null);
    setSelectedLessonId(null);
    syncUrlParams({ view: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTopicsList = () => {
    setView('topics');
    setSelectedTopicId(null);
    setSelectedLessonId(null);
    syncUrlParams({ view: 'topics' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openVideosList = () => {
    setView('videos');
    setSelectedTopicId(null);
    setSelectedLessonId(null);
    syncUrlParams({ view: 'videos' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setSelectedLessonId(null);
    setView('topic-detail');
    syncUrlParams({ topic: topicId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLesson = (lessonId: string) => {
    const found = activeLessons.find((l) => l.id === lessonId);
    if (found) setSelectedTopicId(found.topicId);
    setSelectedLessonId(lessonId);
    setView('lesson');
    syncUrlParams({ lesson: lessonId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdmin = (tab: AdminTab = 'banner') => {
    setAdminTab(tab);
    setView('admin');
    syncUrlParams({ view: 'admin' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyCurrentUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify('คัดลอกลิงก์แล้ว ส่งให้ผู้เรียนเปิดดูได้ทันที', 'success');
    } catch {
      notify('คัดลอกลิงก์จากแถบที่อยู่ด้านบนเพื่อแชร์ได้เลย', 'neutral');
    }
  };

  const currentTopic =
    activeTopics.find((t) => t.id === selectedTopicId) || activeTopics[0];

  const currentLesson =
    activeLessons.find((l) => l.id === selectedLessonId) || activeLessons[0];

  const currentLessonTopic = currentLesson
    ? activeTopics.find((t) => t.id === currentLesson.topicId)
    : undefined;

  const siblingLessons = currentLesson
    ? activeLessons.filter((l) => l.topicId === currentLesson.topicId)
    : [];

  const filteredAllVideos =
    videoTopicFilter === 'all'
      ? activeLessons
      : activeLessons.filter((l) => l.topicId === videoTopicFilter);

  const pageTransition = {
    initial: { opacity: 0, y: 18, scale: 0.985, filter: 'blur(8px)' },
    animate: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
    exit: { opacity: 0, y: -12, scale: 0.99, filter: 'blur(6px)' },
    transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
  };

  return (
    <>
      <AmbientCanvas />
      <ScrollProgressHairline />

      <div className="app-shell">
        <DynamicToast notice={notice} />

        <Navbar
          siteTitle={activeSiteConfig.siteTitle}
          activeView={view}
          theme={theme}
          isTeacherAuthorized={isTeacherAuthorized}
          onToggleTheme={toggleTheme}
          onNavigate={(target) => {
            if (target === 'home') openHome();
            else if (target === 'topics') openTopicsList();
            else if (target === 'videos') openVideosList();
            else openAdmin(adminTab);
          }}
          onCopyShareLink={copyCurrentUrl}
        />

        <main className="page-container">
          <AnimatePresence mode="wait">
            {view === 'home' && (
              <motion.div key="view-home" {...pageTransition}>
                <HomeView
                  siteConfig={activeSiteConfig}
                  topics={activeTopics}
                  lessons={activeLessons}
                  isTeacherAuthorized={isTeacherAuthorized}
                  onSelectTopic={openTopic}
                  onSelectLesson={openLesson}
                  onOpenBannerEditor={() => openAdmin('banner')}
                  onViewAllTopics={openTopicsList}
                  onViewAllVideos={openVideosList}
                />
              </motion.div>
            )}

            {view === 'topics' && (
              <motion.div key="view-topics" {...pageTransition}>
                <div className="section-head">
                  <div>
                    <BlurRevealText
                      text="หัวข้อการสอนทั้งหมด"
                      as="h1"
                      className="section-title"
                    />
                    <p className="section-desc">
                      เลือกหัวข้อการสอนเพื่อเข้าดูแบนเนอร์และวิดีโอบทเรียนแต่ละลำดับ
                    </p>
                  </div>
                </div>

                <div className="banners-grid">
                  {activeTopics.map((topic, idx) => {
                    const img = resolveImageUrl(topic.bannerUrl);
                    const count = activeLessons.filter((l) => l.topicId === topic.id).length;
                    return (
                      <motion.div
                        key={topic.id}
                        initial={{ opacity: 0, y: 22, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          type: 'spring',
                          stiffness: 280,
                          damping: 26,
                          delay: Math.min(idx * 0.07, 0.28),
                        }}
                      >
                        <SpotlightCard>
                          <button
                            type="button"
                            onClick={() => openTopic(topic.id)}
                            className="topic-card-btn"
                          >
                            <div className="banner-card-media">
                              {img ? (
                                <img src={img} alt={topic.title} loading="lazy" />
                              ) : (
                                <div className="blank-card-slot is-large">
                                  <span className="blank-slot-index">
                                    {String(topic.order || idx + 1).padStart(2, '0')}
                                  </span>
                                  <span className="blank-slot-label">พื้นที่รูปหัวข้อ</span>
                                </div>
                              )}
                            </div>
                            <div className="banner-card-content">
                              <div className="banner-step-row">
                                <span className="topic-category">
                                  {topic.category || 'หัวข้อการสอน'}
                                </span>
                                <span className="topic-count">{count} บทเรียน</span>
                              </div>
                              <h2 className="banner-title">{topic.title}</h2>
                              {topic.subtitle && (
                                <p className="banner-preview-text">{topic.subtitle}</p>
                              )}
                            </div>
                          </button>
                        </SpotlightCard>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {view === 'topic-detail' && currentTopic && (
              <motion.div key={`view-topic-${currentTopic.id}`} {...pageTransition}>
                <TopicDetailView
                  topic={currentTopic}
                  lessons={activeLessons.filter((l) => l.topicId === currentTopic.id)}
                  onBack={openHome}
                  onSelectLesson={openLesson}
                  onShareTopic={copyCurrentUrl}
                />
              </motion.div>
            )}

            {view === 'videos' && (
              <motion.div key="view-videos" {...pageTransition}>
                <div className="section-head">
                  <div>
                    <BlurRevealText
                      text="วิดีโอสื่อการสอนทั้งหมด"
                      as="h1"
                      className="section-title"
                    />
                    <p className="section-desc">
                      กรองตามหัวข้อการสอน หรือกดที่บทเรียนเพื่อรับชมพร้อมคำชี้แจงได้ทันที
                    </p>
                  </div>
                </div>

                {/* Morphing Topic Filter Chips */}
                <div className="filter-strip" role="tablist" aria-label="กรองตามหัวข้อ">
                  {[
                    { id: 'all', label: `ทั้งหมด (${activeLessons.length})` },
                    ...activeTopics.map((t) => ({
                      id: t.id,
                      label: t.title,
                    })),
                  ].map((chip) => {
                    const active = videoTopicFilter === chip.id;
                    return (
                      <motion.button
                        key={chip.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setVideoTopicFilter(chip.id)}
                        className={`filter-chip ${active ? 'active' : ''}`}
                      >
                        {active && (
                          <motion.span
                            layoutId="video-filter-pill"
                            className="filter-chip-bg"
                            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                          />
                        )}
                        {chip.label}
                      </motion.button>
                    );
                  })}
                </div>

                <motion.div layout className="featured-grid">
                  <AnimatePresence mode="popLayout">
                    {filteredAllVideos.map((lesson, idx) => {
                      const img = resolveImageUrl(lesson.bannerImageUrl);
                      const topicTitle =
                        activeTopics.find((t) => t.id === lesson.topicId)?.title || 'สื่อการสอน';
                      return (
                        <motion.div
                          key={lesson.id}
                          layout
                          initial={{ opacity: 0, scale: 0.94, y: 18 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.92, y: -10 }}
                          transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 26,
                            delay: Math.min(idx * 0.05, 0.2),
                          }}
                        >
                          <SpotlightCard>
                            <button
                              type="button"
                              onClick={() => openLesson(lesson.id)}
                              className="lesson-card-btn"
                            >
                              <div className="lesson-card-media">
                                {img ? (
                                  <img src={img} alt={lesson.bannerTitle} loading="lazy" />
                                ) : (
                                  <div className="blank-card-slot">
                                    <span className="blank-slot-index">
                                      {String(lesson.order).padStart(2, '0')}
                                    </span>
                                    <span className="blank-slot-label">สื่อการสอน</span>
                                  </div>
                                )}
                                <span className="lesson-order-badge">บทที่ {lesson.order}</span>
                                <span className="lesson-play-badge" aria-hidden="true">
                                  <Play size={16} fill="currentColor" strokeWidth={0} />
                                </span>
                              </div>
                              <div className="lesson-card-body">
                                <span className="lesson-topic-label">{topicTitle}</span>
                                <h2 className="lesson-card-title">{lesson.bannerTitle}</h2>
                                {lesson.summary && (
                                  <p className="lesson-card-summary">{lesson.summary}</p>
                                )}
                                <div className="lesson-card-footer">
                                  <span>เข้าชมวิดีโอ</span>
                                  <ArrowRight size={15} />
                                </div>
                              </div>
                            </button>
                          </SpotlightCard>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            )}

            {view === 'lesson' && currentLesson && (
              <motion.div key={`view-lesson-${currentLesson.id}`} {...pageTransition}>
                <VideoLessonView
                  lesson={currentLesson}
                  topic={currentLessonTopic}
                  siblingLessons={siblingLessons}
                  isTeacherAuthorized={isTeacherAuthorized}
                  onBackToTopic={() =>
                    currentLessonTopic ? openTopic(currentLessonTopic.id) : openHome()
                  }
                  onSelectLesson={openLesson}
                  onOpenAdminLessons={() => openAdmin('lessons')}
                  onShareLesson={copyCurrentUrl}
                />
              </motion.div>
            )}

            {view === 'admin' && (
              <motion.div key="view-admin" {...pageTransition}>
                <TeacherAdminView
                  user={user}
                  authNoticeUrl={authNoticeUrl}
                  isTeacherAuthorized={isTeacherAuthorized}
                  isStudioClaimed={isStudioClaimed}
                  isOwner={isOwner}
                  activeTab={adminTab}
                  onChangeTab={setAdminTab}
                  onBackToPublic={openHome}
                  siteConfig={activeSiteConfig}
                  topics={activeTopics}
                  lessons={activeLessons}
                  teacherSettings={teacherSettings}
                  busy={busy}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                  onInitializeStudio={handleInitializeStudio}
                  onSaveSiteConfig={handleSaveSiteConfig}
                  onSaveTopic={handleSaveTopic}
                  onDeleteTopic={handleDeleteTopic}
                  onSaveLesson={handleSaveLesson}
                  onDeleteLesson={handleDeleteLesson}
                  onSaveAppsScriptSettings={handleSaveAppsScriptSettings}
                  onPushAppsScript={handlePushAppsScript}
                  onPullAppsScript={handlePullAppsScript}
                  onNotify={notify}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="site-footer">
          <span>{activeSiteConfig.siteTitle}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span>โหมดผู้เรียน • เปิดดูสื่อการสอนได้ทันทีผ่านลิงก์</span>
            <button
              id="btn-footer-teacher"
              type="button"
              onClick={() => openAdmin('banner')}
              className="footer-teacher-link"
            >
              <Lock size={12} />
              <span>สำหรับผู้สอน</span>
            </button>
          </div>
        </footer>

        <ScrollTopOrb />
      </div>
    </>
  );
};

export default App;
