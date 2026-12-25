import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Edit3,
  ExternalLink,
  FolderPlus,
  ImagePlus,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Save,
  ShieldAlert,
  Table2,
  Trash2,
  Video,
} from 'lucide-react';
import type { AdminTab, Lesson, SiteConfig, TeacherSettings, Topic } from '../types';
import { isSafeMediaUrl, resolveImageUrl } from '../lib/mediaUtils';
import {
  APPS_SCRIPT_CODE,
  isValidAppsScriptUrl,
  previewTopicSheetTabs,
} from '../lib/appsScript';
import { MagneticButton } from './MotionPrimitives';

interface TeacherAdminViewProps {
  user: User | null;
  authNoticeUrl: string | null;
  isTeacherAuthorized: boolean;
  isStudioClaimed: boolean;
  isOwner: boolean;
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  onBackToPublic: () => void;
  siteConfig: SiteConfig;
  topics: Topic[];
  lessons: Lesson[];
  teacherSettings: TeacherSettings | null;
  busy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onInitializeStudio: () => Promise<void>;
  onSaveSiteConfig: (data: {
    siteTitle: string;
    siteSubtitle: string;
    heroImageUrl: string;
    heroCaption: string;
  }) => Promise<void>;
  onSaveTopic: (
    data: {
      title: string;
      subtitle: string;
      bannerUrl: string;
      category: string;
      order: number;
    },
    editingId?: string,
  ) => Promise<void>;
  onDeleteTopic: (topicId: string) => Promise<void>;
  onSaveLesson: (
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
  ) => Promise<void>;
  onDeleteLesson: (lessonId: string) => Promise<void>;
  onSaveAppsScriptSettings: (
    appsScriptUrl: string,
    sheetName: string,
    autoSync: boolean,
  ) => Promise<void>;
  onPushAppsScript: (appsScriptUrl: string) => Promise<void>;
  onPullAppsScript: (appsScriptUrl: string) => Promise<void>;
  onNotify: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

const SIDEBAR_TABS: Array<{
  id: AdminTab;
  num: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'banner', num: '1', label: 'ฝากลิงก์รูปภาพแบนเนอร์', icon: ImagePlus },
  { id: 'topics', num: '2', label: 'เลือก หัวข้อ / เพิ่มหัวข้อ', icon: FolderPlus },
  { id: 'lessons', num: '3', label: 'เพิ่มลิงก์สื่อการสอน วิดีโอ', icon: Video },
  { id: 'apps-script', num: '4', label: 'เชื่อมต่อ Apps Script', icon: Link2 },
];

export const TeacherAdminView: React.FC<TeacherAdminViewProps> = ({
  user,
  authNoticeUrl,
  isTeacherAuthorized,
  isStudioClaimed,
  isOwner,
  activeTab,
  onChangeTab,
  onBackToPublic,
  siteConfig,
  topics,
  lessons,
  teacherSettings,
  busy,
  onSignIn,
  onSignOut,
  onInitializeStudio,
  onSaveSiteConfig,
  onSaveTopic,
  onDeleteTopic,
  onSaveLesson,
  onDeleteLesson,
  onSaveAppsScriptSettings,
  onPushAppsScript,
  onPullAppsScript,
  onNotify,
}) => {
  // Tab 1: Hero Banner form
  const [siteTitle, setSiteTitle] = useState(siteConfig.siteTitle);
  const [siteSubtitle, setSiteSubtitle] = useState(siteConfig.siteSubtitle);
  const [heroImageUrl, setHeroImageUrl] = useState(siteConfig.heroImageUrl);
  const [heroCaption, setHeroCaption] = useState(siteConfig.heroCaption);

  useEffect(() => {
    setSiteTitle(siteConfig.siteTitle);
    setSiteSubtitle(siteConfig.siteSubtitle);
    setHeroImageUrl(siteConfig.heroImageUrl);
    setHeroCaption(siteConfig.heroCaption);
  }, [siteConfig]);

  // Tab 2: Topic form
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicCategory, setTopicCategory] = useState('');
  const [topicSubtitle, setTopicSubtitle] = useState('');
  const [topicBannerUrl, setTopicBannerUrl] = useState('');
  const [topicOrder, setTopicOrder] = useState(topics.length + 1);

  // Tab 3: Lesson form
  const [selectedTopicFilter, setSelectedTopicFilter] = useState(topics[0]?.id || '');
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTopicId, setLessonTopicId] = useState(topics[0]?.id || '');
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonBannerTitle, setLessonBannerTitle] = useState('');
  const [lessonBannerImageUrl, setLessonBannerImageUrl] = useState('');
  const [lessonVideoTitle, setLessonVideoTitle] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonOutcomesText, setLessonOutcomesText] = useState('');
  const [lessonDuration, setLessonDuration] = useState('');
  const [lessonFeatured, setLessonFeatured] = useState(true);

  useEffect(() => {
    if (!lessonTopicId && topics[0]?.id) {
      setLessonTopicId(topics[0].id);
    }
    if (!selectedTopicFilter && topics[0]?.id) {
      setSelectedTopicFilter(topics[0].id);
    }
  }, [topics, lessonTopicId, selectedTopicFilter]);

  // Tab 4: Apps Script form
  const [appsScriptUrl, setAppsScriptUrl] = useState(teacherSettings?.appsScriptUrl || '');
  const [sheetName, setSheetName] = useState(teacherSettings?.sheetName || '');
  const [autoSync, setAutoSync] = useState(teacherSettings?.autoSync ?? true);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (teacherSettings) {
      setAppsScriptUrl(teacherSettings.appsScriptUrl || '');
      setSheetName(teacherSettings.sheetName || '');
      setAutoSync(teacherSettings.autoSync ?? true);
    }
  }, [teacherSettings]);

  const previewTabs = useMemo(() => previewTopicSheetTabs(topics), [topics]);

  // STRICT READ-ONLY GATE: Students and unauthenticated visitors CANNOT view or interact with any backoffice forms
  if (!isTeacherAuthorized) {
    return (
      <div className="teacher-lock-wrap">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="teacher-lock-card"
        >
          <div className="blank-icon-badge" style={{ marginBottom: 6 }} aria-hidden="true">
            {user ? <ShieldAlert size={25} strokeWidth={1.8} /> : <Lock size={24} strokeWidth={1.8} />}
          </div>

          <h1 className="admin-panel-title" style={{ fontSize: '1.5rem', marginBottom: 4 }}>
            {user ? 'บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูล' : 'พื้นที่เฉพาะผู้สอนเท่านั้น'}
          </h1>

          <p className="admin-panel-desc" style={{ maxWidth: 460, margin: '0 auto 20px' }}>
            {user
              ? `เข้าสู่ระบบด้วย ${user.email || user.displayName} — ผู้เรียนสามารถดูสื่อการสอนได้อย่างเดียว ไม่สามารถแก้ไขเนื้อหาหรือเข้าถึงระบบหลังบ้านได้`
              : 'ระบบหลังบ้านสงวนสิทธิ์เฉพาะคุณครูผู้ดูแลเว็บไซต์เท่านั้น ผู้เรียนสามารถเข้าชมบทเรียนได้ทันทีจากหน้าหลักโดยไม่ต้องเข้าสู่ระบบ'}
          </p>

          {authNoticeUrl && (
            <div className="notice-box" role="alert" style={{ width: '100%', textAlign: 'left' }}>
              <span>
                หากหน้าต่างเข้าสู่ระบบ Google ไม่เปิดขึ้น กรุณาเปิดเว็บไซต์ในเบราว์เซอร์โดยตรงเพื่อเข้าสู่ระบบ
              </span>
              <a
                href={authNoticeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-accent btn-sm"
              >
                <span>Open in Browser to Sign In</span>
                <ExternalLink size={14} />
              </a>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            <MagneticButton
              id="btn-lock-back-home"
              type="button"
              onClick={onBackToPublic}
              className="btn btn-glass"
            >
              <ArrowLeft size={16} />
              <span>กลับไปหน้าสื่อการสอน</span>
            </MagneticButton>

            {user ? (
              <MagneticButton
                id="btn-sign-out"
                type="button"
                onClick={onSignOut}
                className="btn btn-primary"
                disabled={busy}
              >
                <LogOut size={16} />
                <span>ออกจากระบบเพื่อเปลี่ยนบัญชี</span>
              </MagneticButton>
            ) : (
              <MagneticButton
                id="btn-sign-in-google"
                type="button"
                onClick={onSignIn}
                className="btn btn-accent"
                disabled={busy}
              >
                <LogIn size={16} />
                <span>เข้าสู่ระบบผู้สอนด้วย Google</span>
              </MagneticButton>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  const canEdit = !isStudioClaimed || isOwner;
  const heroPreview = resolveImageUrl(heroImageUrl);
  const topicPreview = resolveImageUrl(topicBannerUrl);
  const lessonBannerPreview = resolveImageUrl(lessonBannerImageUrl);

  const resetTopicForm = () => {
    setEditingTopicId(null);
    setTopicTitle('');
    setTopicCategory('');
    setTopicSubtitle('');
    setTopicBannerUrl('');
    setTopicOrder(topics.length + 1);
  };

  const startEditTopic = (t: Topic) => {
    setEditingTopicId(t.id);
    setTopicTitle(t.title);
    setTopicCategory(t.category);
    setTopicSubtitle(t.subtitle);
    setTopicBannerUrl(t.bannerUrl);
    setTopicOrder(t.order);
  };

  const resetLessonForm = (targetTopicId?: string) => {
    const tid = targetTopicId || lessonTopicId || topics[0]?.id || '';
    const existingCount = lessons.filter((l) => l.topicId === tid).length;
    setEditingLessonId(null);
    setLessonTopicId(tid);
    setLessonOrder(existingCount + 1);
    setLessonBannerTitle('');
    setLessonBannerImageUrl('');
    setLessonVideoTitle('');
    setLessonVideoUrl('');
    setLessonSummary('');
    setLessonOutcomesText('');
    setLessonDuration('');
    setLessonFeatured(true);
  };

  const startEditLesson = (l: Lesson) => {
    setEditingLessonId(l.id);
    setLessonTopicId(l.topicId);
    setLessonOrder(l.order);
    setLessonBannerTitle(l.bannerTitle);
    setLessonBannerImageUrl(l.bannerImageUrl);
    setLessonVideoTitle(l.videoTitle);
    setLessonVideoUrl(l.videoUrl);
    setLessonSummary(l.summary);
    setLessonOutcomesText((l.outcomes || []).join('\n'));
    setLessonDuration(l.duration || '');
    setLessonFeatured(Boolean(l.featured));
  };

  const handleBannerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteTitle.trim()) {
      onNotify('กรุณาระบุชื่อเว็บไซต์', 'error');
      return;
    }
    if (!isSafeMediaUrl(heroImageUrl)) {
      onNotify('ลิงก์รูปภาพไม่ถูกต้อง กรุณาใช้ลิงก์ https://', 'error');
      return;
    }
    await onSaveSiteConfig({
      siteTitle: siteTitle.trim().slice(0, 120),
      siteSubtitle: siteSubtitle.trim().slice(0, 300),
      heroImageUrl: heroImageUrl.trim().slice(0, 1000),
      heroCaption: heroCaption.trim().slice(0, 120),
    });
  };

  const handleTopicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim()) {
      onNotify('กรุณาระบุชื่อหัวข้อการสอน', 'error');
      return;
    }
    if (!isSafeMediaUrl(topicBannerUrl)) {
      onNotify('ลิงก์รูปภาพไม่ถูกต้อง กรุณาใช้ลิงก์ https://', 'error');
      return;
    }
    await onSaveTopic(
      {
        title: topicTitle.trim().slice(0, 120),
        subtitle: topicSubtitle.trim().slice(0, 300),
        bannerUrl: topicBannerUrl.trim().slice(0, 1000),
        category: (topicCategory.trim() || 'หัวข้อการสอน').slice(0, 60),
        order: Math.max(0, Math.min(999, Number(topicOrder) || 0)),
      },
      editingTopicId || undefined,
    );
    resetTopicForm();
  };

  const handleLessonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTopicId) {
      onNotify('กรุณาเลือกหัวข้อการสอนก่อน', 'error');
      return;
    }
    if (!lessonBannerTitle.trim()) {
      onNotify('กรุณาระบุชื่อแบนเนอร์บทเรียน', 'error');
      return;
    }
    if (!isSafeMediaUrl(lessonBannerImageUrl) || !isSafeMediaUrl(lessonVideoUrl)) {
      onNotify('ลิงก์รูปภาพหรือวิดีโอไม่ถูกต้อง กรุณาใช้ลิงก์ https://', 'error');
      return;
    }

    const parsedOutcomes = lessonOutcomesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10)
      .map((line) => line.slice(0, 240));

    await onSaveLesson(
      {
        topicId: lessonTopicId,
        order: Math.max(1, Math.min(999, Number(lessonOrder) || 1)),
        bannerTitle: lessonBannerTitle.trim().slice(0, 160),
        bannerImageUrl: lessonBannerImageUrl.trim().slice(0, 1000),
        videoTitle: (lessonVideoTitle.trim() || lessonBannerTitle.trim()).slice(0, 180),
        videoUrl: lessonVideoUrl.trim().slice(0, 1000),
        summary: lessonSummary.trim().slice(0, 3000),
        outcomes: parsedOutcomes,
        duration: lessonDuration.trim().slice(0, 30),
        featured: lessonFeatured,
      },
      editingLessonId || undefined,
    );
    resetLessonForm(lessonTopicId);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedCode(true);
      onNotify('คัดลอกโค้ด Code.gs (รุ่นแยกชีตตามหัวข้ออัตโนมัติ) แล้ว', 'success');
      setTimeout(() => setCopiedCode(false), 2400);
    } catch {
      onNotify('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกจากกล่องโค้ดด้านล่าง', 'error');
    }
  };

  const filteredLessons = lessons
    .filter((l) => !selectedTopicFilter || l.topicId === selectedTopicFilter)
    .sort((a, b) => a.order - b.order);

  return (
    <div>
      {/* Header Bar */}
      <div className="admin-header-card">
        <div>
          <span className="topic-category">โหมดผู้สอน (แก้ไขได้เฉพาะบัญชีนี้)</span>
          <h1 className="topic-hero-title" style={{ marginBottom: 4 }}>
            หลังบ้าน ของคุณครู
          </h1>
          <p className="section-desc" style={{ margin: 0 }}>
            ฝากลิงก์รูปภาพแบนเนอร์ เพิ่มหัวข้อ วางลิงก์วิดีโอ และแยกชีต Google Sheets ตามหัวข้ออัตโนมัติ
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {user && (
            <>
              <span className="step-number-pill">{user.email || user.displayName}</span>
              <button
                id="btn-sign-out"
                type="button"
                onClick={onSignOut}
                className="btn btn-subtle btn-sm"
                disabled={busy}
              >
                <LogOut size={15} />
                <span>ออกจากระบบ</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* First-time setup banner for teacher */}
      {!isStudioClaimed && (
        <div className="notice-box">
          <span>
            <strong>เริ่มต้นใช้งานครั้งแรก:</strong> กดปุ่มนี้เพื่อเปิดใช้งานหลังบ้านและบันทึกโครงสร้างเทมเพลตเริ่มต้น (หรือกดบันทึกในแบบฟอร์มใดก็ได้)
          </span>
          <button
            id="btn-init-studio"
            type="button"
            onClick={onInitializeStudio}
            className="btn btn-accent btn-sm"
            disabled={busy}
          >
            <Save size={15} />
            <span>เปิดใช้งานหลังบ้าน</span>
          </button>
        </div>
      )}

      {/* 2-Column Split Layout — Matches PDF Page 4 */}
      <div className="admin-split">
        <aside className="admin-sidebar" aria-label="เมนูหลังบ้าน">
          {SIDEBAR_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`admin-tab-${tab.id}`}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`admin-tab-btn ${isActive ? 'active' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-tab-bg"
                    className="admin-tab-active-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="admin-tab-num">{tab.num}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        <section className="admin-panel">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* TAB 1: ฝากลิงก์รูปภาพแบนเนอร์ */}
              {activeTab === 'banner' && (
                <form onSubmit={handleBannerSubmit} className="form-grid">
                  <div>
                    <h2 className="admin-panel-title">1. ฝากลิงก์รูปภาพแบนเนอร์หลัก</h2>
                    <p className="admin-panel-desc">
                      วางลิงก์รูปภาพของคุณเอง (รองรับลิงก์รูปทั่วไป และลิงก์แชร์รูปจาก Google Drive) พร้อมตั้งชื่อหน้าแรก
                    </p>
                  </div>

                  <div className="preview-banner-box">
                    {heroPreview ? (
                      <img src={heroPreview} alt="ตัวอย่างแบนเนอร์หลัก" />
                    ) : (
                      <div className="blank-card-slot is-large">
                        <span className="blank-slot-label">ยังไม่ได้ใส่ลิงก์รูปภาพแบนเนอร์</span>
                      </div>
                    )}
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="input-hero-url">
                      ลิงก์รูปภาพแบนเนอร์ (URL รูปภาพ หรือ ลิงก์ Google Drive)
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        id="input-hero-url"
                        type="url"
                        className="input-control"
                        placeholder="https://... หรือลิงก์แชร์ Google Drive (ตั้งค่าทุกคนที่มีลิงก์ดูได้)"
                        value={heroImageUrl}
                        onChange={(e) => setHeroImageUrl(e.target.value)}
                        maxLength={1000}
                      />
                      {heroImageUrl && (
                        <button
                          type="button"
                          className="btn btn-subtle btn-sm"
                          onClick={() => setHeroImageUrl('')}
                        >
                          ล้างรูป
                        </button>
                      )}
                    </div>
                    <span className="field-hint">
                      เว้นว่างไว้ได้หากต้องการแสดงกรอบว่างสไตล์มินิมอล
                    </span>
                  </div>

                  <div className="form-row-2">
                    <div className="field-group">
                      <label className="field-label" htmlFor="input-site-title">
                        ชื่อเว็บไซต์ / รายวิชา
                      </label>
                      <input
                        id="input-site-title"
                        type="text"
                        className="input-control"
                        placeholder="เช่น สื่อการสอนวิชาลีลาศ"
                        value={siteTitle}
                        onChange={(e) => setSiteTitle(e.target.value)}
                        maxLength={120}
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-hero-caption">
                        ข้อความป้ายด้านบน (ไม่บังคับ)
                      </label>
                      <input
                        id="input-hero-caption"
                        type="text"
                        className="input-control"
                        placeholder="เช่น ภาคเรียนที่ 2"
                        value={heroCaption}
                        onChange={(e) => setHeroCaption(e.target.value)}
                        maxLength={120}
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="input-site-subtitle">
                      คำอธิบายสั้นใต้ชื่อเว็บ
                    </label>
                    <textarea
                      id="input-site-subtitle"
                      className="textarea-control"
                      style={{ minHeight: 82 }}
                      placeholder="คำอธิบายรายวิชาหรือคำแนะนำการใช้งานสำหรับผู้เรียน"
                      value={siteSubtitle}
                      onChange={(e) => setSiteSubtitle(e.target.value)}
                      maxLength={300}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      id="btn-save-banner"
                      type="submit"
                      className="btn btn-primary"
                      disabled={busy || !canEdit}
                    >
                      <Save size={16} />
                      <span>{busy ? 'กำลังบันทึก...' : 'บันทึกแบนเนอร์และข้อมูลหน้าหลัก'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: เลือก หัวข้อ / เพิ่มหัวข้อ */}
              {activeTab === 'topics' && (
                <div>
                  <h2 className="admin-panel-title">
                    2. {editingTopicId ? 'แก้ไขหัวข้อการสอน' : 'เลือกหัวข้อ / เพิ่มหัวข้อการสอน'}
                  </h2>
                  <p className="admin-panel-desc">
                    เมื่อเพิ่มหรือเปลี่ยนชื่อหัวข้อ หากเปิดซิงก์ Apps Script ไว้ ระบบจะสร้างหรือเปลี่ยนชื่อแท็บชีตใน Google Sheets ให้อัตโนมัติด้วย
                  </p>

                  <form onSubmit={handleTopicSubmit} className="form-grid">
                    <div className="form-row-2">
                      <div className="field-group">
                        <label className="field-label" htmlFor="input-topic-title">
                          ชื่อหัวข้อการสอน
                        </label>
                        <input
                          id="input-topic-title"
                          type="text"
                          className="input-control"
                          placeholder="เช่น เต้นลีลาศ"
                          value={topicTitle}
                          onChange={(e) => setTopicTitle(e.target.value)}
                          maxLength={120}
                          required
                        />
                      </div>

                      <div className="field-group">
                        <label className="field-label" htmlFor="input-topic-category">
                          หมวดหมู่ย่อย
                        </label>
                        <input
                          id="input-topic-category"
                          type="text"
                          className="input-control"
                          placeholder="เช่น บทที่ 1 หรือ หมวดทักษะ"
                          value={topicCategory}
                          onChange={(e) => setTopicCategory(e.target.value)}
                          maxLength={60}
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="field-group">
                        <label className="field-label" htmlFor="input-topic-banner">
                          ลิงก์รูปปกหัวข้อ (ไม่บังคับ)
                        </label>
                        <input
                          id="input-topic-banner"
                          type="url"
                          className="input-control"
                          placeholder="https://... หรือลิงก์รูป Google Drive"
                          value={topicBannerUrl}
                          onChange={(e) => setTopicBannerUrl(e.target.value)}
                          maxLength={1000}
                        />
                      </div>

                      <div className="field-group">
                        <label className="field-label" htmlFor="input-topic-order">
                          ลำดับการแสดงผล
                        </label>
                        <input
                          id="input-topic-order"
                          type="number"
                          min={0}
                          max={999}
                          className="input-control"
                          value={topicOrder}
                          onChange={(e) => setTopicOrder(Number(e.target.value))}
                        />
                      </div>
                    </div>

                    {topicPreview && (
                      <div className="preview-banner-box" style={{ aspectRatio: '16 / 6' }}>
                        <img src={topicPreview} alt="ตัวอย่างรูปปกหัวข้อ" />
                      </div>
                    )}

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-topic-subtitle">
                        คำอธิบายหัวข้อ
                      </label>
                      <textarea
                        id="input-topic-subtitle"
                        className="textarea-control"
                        style={{ minHeight: 80 }}
                        placeholder="รายละเอียดสั้นๆ ของหัวข้อการสอนนี้"
                        value={topicSubtitle}
                        onChange={(e) => setTopicSubtitle(e.target.value)}
                        maxLength={300}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      {editingTopicId && (
                        <button
                          type="button"
                          onClick={resetTopicForm}
                          className="btn btn-subtle"
                          disabled={busy}
                        >
                          ยกเลิกการแก้ไข
                        </button>
                      )}
                      <button
                        id="btn-save-topic"
                        type="submit"
                        className="btn btn-primary"
                        disabled={busy || !canEdit}
                      >
                        {editingTopicId ? <Save size={16} /> : <Plus size={16} />}
                        <span>{editingTopicId ? 'บันทึกการแก้ไขหัวข้อ' : 'เพิ่มหัวข้อการสอน'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="admin-list">
                    <h3 style={{ margin: '8px 0 4px', fontSize: '1rem', fontWeight: 700 }}>
                      รายการหัวข้อทั้งหมด ({topics.length})
                    </h3>
                    {topics.map((t) => {
                      const thumb = resolveImageUrl(t.bannerUrl);
                      const count = lessons.filter((l) => l.topicId === t.id).length;
                      return (
                        <div key={t.id} className="admin-list-item">
                          {thumb ? (
                            <img src={thumb} alt={t.title} className="admin-item-thumb" />
                          ) : (
                            <span className="admin-thumb-placeholder">
                              {String(t.order).padStart(2, '0')}
                            </span>
                          )}
                          <div className="admin-item-info">
                            <p className="admin-item-title">{t.title}</p>
                            <p className="admin-item-meta">
                              ลำดับ {t.order} • {t.category} • {count} บทเรียน
                            </p>
                          </div>
                          <div className="admin-item-actions">
                            <button
                              type="button"
                              onClick={() => startEditTopic(t)}
                              className="btn btn-glass btn-sm"
                              disabled={busy}
                            >
                              <Edit3 size={14} />
                              <span>แก้ไข</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTopic(t.id)}
                              className="btn btn-danger-soft btn-sm"
                              disabled={busy || !canEdit}
                            >
                              <Trash2 size={14} />
                              <span>ลบ</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: เพิ่มลิงก์สื่อการสอน วิดีโอ */}
              {activeTab === 'lessons' && (
                <div>
                  <h2 className="admin-panel-title">
                    3. {editingLessonId ? 'แก้ไขบทเรียนและวิดีโอ' : 'เพิ่มลิงก์สื่อการสอน วิดีโอ'}
                  </h2>
                  <p className="admin-panel-desc">
                    เลือกหัวข้อการสอน แล้ววางลิงก์รูปแบนเนอร์ ลิงก์วิดีโอ (YouTube / Google Drive / MP4) และคำชี้แจง
                  </p>

                  <form onSubmit={handleLessonSubmit} className="form-grid">
                    <div className="form-row-2">
                      <div className="field-group">
                        <label className="field-label" htmlFor="select-lesson-topic">
                          เลือกหัวข้อการสอน
                        </label>
                        <select
                          id="select-lesson-topic"
                          className="select-control"
                          value={lessonTopicId}
                          onChange={(e) => {
                            setLessonTopicId(e.target.value);
                            setSelectedTopicFilter(e.target.value);
                          }}
                          required
                        >
                          {topics.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label className="field-label" htmlFor="input-lesson-order">
                          ลำดับบทเรียน (1, 2, 3, 4...)
                        </label>
                        <input
                          id="input-lesson-order"
                          type="number"
                          min={1}
                          max={999}
                          className="input-control"
                          value={lessonOrder}
                          onChange={(e) => setLessonOrder(Number(e.target.value))}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="field-group">
                        <label className="field-label" htmlFor="input-lesson-banner-title">
                          ชื่อแบนเนอร์บทเรียน
                        </label>
                        <input
                          id="input-lesson-banner-title"
                          type="text"
                          className="input-control"
                          placeholder="เช่น 1. แบนเนอร์ท่าแรก"
                          value={lessonBannerTitle}
                          onChange={(e) => setLessonBannerTitle(e.target.value)}
                          maxLength={160}
                          required
                        />
                      </div>

                      <div className="field-group">
                        <label className="field-label" htmlFor="input-lesson-duration">
                          ความยาววิดีโอ (ไม่บังคับ)
                        </label>
                        <input
                          id="input-lesson-duration"
                          type="text"
                          className="input-control"
                          placeholder="เช่น 06:30"
                          value={lessonDuration}
                          onChange={(e) => setLessonDuration(e.target.value)}
                          maxLength={30}
                        />
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-lesson-banner-url">
                        ลิงก์รูปภาพแบนเนอร์บทเรียน (URL รูปภาพ หรือ ลิงก์ Google Drive)
                      </label>
                      <input
                        id="input-lesson-banner-url"
                        type="url"
                        className="input-control"
                        placeholder="https://... (เว้นว่างไว้ได้หากยังไม่ใส่รูป)"
                        value={lessonBannerImageUrl}
                        onChange={(e) => setLessonBannerImageUrl(e.target.value)}
                        maxLength={1000}
                      />
                    </div>

                    {lessonBannerPreview && (
                      <div className="preview-banner-box" style={{ aspectRatio: '16 / 6' }}>
                        <img src={lessonBannerPreview} alt="ตัวอย่างแบนเนอร์บทเรียน" />
                      </div>
                    )}

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-lesson-video-url">
                        ลิงก์วิดีโอสื่อการสอน (YouTube / Google Drive / Vimeo / MP4)
                      </label>
                      <input
                        id="input-lesson-video-url"
                        type="url"
                        className="input-control"
                        placeholder="https://www.youtube.com/watch?v=... หรือ https://drive.google.com/file/d/.../view"
                        value={lessonVideoUrl}
                        onChange={(e) => setLessonVideoUrl(e.target.value)}
                        maxLength={1000}
                      />
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-lesson-video-title">
                        หัวข้อใต้วิดีโอ (เช่น หัวข้อ 1. ...)
                      </label>
                      <input
                        id="input-lesson-video-title"
                        type="text"
                        className="input-control"
                        placeholder="เว้นว่างเพื่อใช้ชื่อเดียวกับแบนเนอร์"
                        value={lessonVideoTitle}
                        onChange={(e) => setLessonVideoTitle(e.target.value)}
                        maxLength={180}
                      />
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-lesson-summary">
                        คำชี้แจง — ผู้เรียนได้รับอะไรบ้างจากการดู
                      </label>
                      <textarea
                        id="input-lesson-summary"
                        className="textarea-control"
                        placeholder="อธิบายจุดประสงค์และสิ่งที่ผู้เรียนจะได้รับจากการรับชมวิดีโอนี้"
                        value={lessonSummary}
                        onChange={(e) => setLessonSummary(e.target.value)}
                        maxLength={3000}
                      />
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="input-lesson-outcomes">
                        สรุปประเด็นสำคัญเป็นข้อๆ (ขึ้นบรรทัดใหม่เพื่อแยกข้อ ไม่บังคับ)
                      </label>
                      <textarea
                        id="input-lesson-outcomes"
                        className="textarea-control"
                        style={{ minHeight: 84 }}
                        placeholder={'ข้อที่ 1 ...\nข้อที่ 2 ...'}
                        value={lessonOutcomesText}
                        onChange={(e) => setLessonOutcomesText(e.target.value)}
                      />
                    </div>

                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={lessonFeatured}
                        onChange={(e) => setLessonFeatured(e.target.checked)}
                      />
                      <span>แสดงในแถว &ldquo;เนื้อหา&rdquo; หน้าแรก (บทเรียนแนะนำ 1–2–3)</span>
                    </label>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      {editingLessonId && (
                        <button
                          type="button"
                          onClick={() => resetLessonForm(lessonTopicId)}
                          className="btn btn-subtle"
                          disabled={busy}
                        >
                          ยกเลิกการแก้ไข
                        </button>
                      )}
                      <button
                        id="btn-save-lesson"
                        type="submit"
                        className="btn btn-primary"
                        disabled={busy || !canEdit}
                      >
                        {editingLessonId ? <Save size={16} /> : <Plus size={16} />}
                        <span>{editingLessonId ? 'บันทึกการแก้ไขบทเรียน' : 'เพิ่มบทเรียนวิดีโอ'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="admin-list">
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        marginBottom: 4,
                      }}
                    >
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                        บทเรียนในหัวข้อนี้ ({filteredLessons.length})
                      </h3>
                      <select
                        className="select-control"
                        style={{ width: 'auto', padding: '7px 12px', fontSize: '0.88rem' }}
                        value={selectedTopicFilter}
                        onChange={(e) => setSelectedTopicFilter(e.target.value)}
                      >
                        <option value="">ทุกหัวข้อ</option>
                        {topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    {filteredLessons.map((l) => {
                      const thumb = resolveImageUrl(l.bannerImageUrl);
                      return (
                        <div key={l.id} className="admin-list-item">
                          {thumb ? (
                            <img src={thumb} alt={l.bannerTitle} className="admin-item-thumb" />
                          ) : (
                            <span className="admin-thumb-placeholder">
                              {String(l.order).padStart(2, '0')}
                            </span>
                          )}
                          <div className="admin-item-info">
                            <p className="admin-item-title">{l.bannerTitle}</p>
                            <p className="admin-item-meta">
                              บทที่ {l.order}
                              {l.videoUrl ? ' • มีลิงก์วิดีโอแล้ว' : ' • ยังไม่มีลิงก์วิดีโอ'}
                            </p>
                          </div>
                          <div className="admin-item-actions">
                            <button
                              type="button"
                              onClick={() => startEditLesson(l)}
                              className="btn btn-glass btn-sm"
                              disabled={busy}
                            >
                              <Edit3 size={14} />
                              <span>แก้ไข</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLesson(l.id)}
                              className="btn btn-danger-soft btn-sm"
                              disabled={busy || !canEdit}
                            >
                              <Trash2 size={14} />
                              <span>ลบ</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: เชื่อมต่อ Apps Script (Auto-Split Topic Sheets) */}
              {activeTab === 'apps-script' && (
                <div className="form-grid">
                  <div>
                    <h2 className="admin-panel-title">
                      4. เชื่อมต่อ Google Apps Script (แยกชีตตามหัวข้ออัตโนมัติ)
                    </h2>
                    <p className="admin-panel-desc">
                      ระบบจะสร้างแท็บชีตแยกให้ทีละหัวข้อโดยอัตโนมัติใน Google Sheets ของคุณครู พร้อมรองรับการดึงข้อมูลจากทุกแท็บหัวข้อกลับเข้าเว็บ
                    </p>
                  </div>

                  {/* Live Preview of Auto-Separated Sheet Tabs */}
                  <div className="sheet-tabs-preview">
                    <div className="sheet-preview-head">
                      <Table2 size={16} />
                      <span>โครงสร้างแท็บชีตที่จะสร้างอัตโนมัติใน Google Sheets ({previewTabs.length + 3} แท็บ)</span>
                    </div>
                    <div className="sheet-chip-row">
                      <span className="sheet-tab-chip is-system">SiteConfig</span>
                      <span className="sheet-tab-chip is-system">Topics</span>
                      {previewTabs.map((tabName) => (
                        <span key={tabName} className="sheet-tab-chip is-topic">
                          {tabName}
                        </span>
                      ))}
                      <span className="sheet-tab-chip is-summary">AllLessons_รวม</span>
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="input-sheet-name">
                      ชื่อไฟล์ Google Sheet (สำหรับช่วยจำ)
                    </label>
                    <input
                      id="input-sheet-name"
                      type="text"
                      className="input-control"
                      placeholder="เช่น คลังสื่อการสอน 2569"
                      value={sheetName}
                      onChange={(e) => setSheetName(e.target.value)}
                      maxLength={120}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="input-apps-script-url">
                      ลิงก์ Web App URL จาก Google Apps Script (ลงท้ายด้วย /exec)
                    </label>
                    <input
                      id="input-apps-script-url"
                      type="url"
                      className="input-control"
                      placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                      value={appsScriptUrl}
                      onChange={(e) => setAppsScriptUrl(e.target.value)}
                      maxLength={1000}
                    />
                    {teacherSettings?.lastSyncedAt && (
                      <span className="field-hint">
                        ซิงก์ล่าสุดเมื่อ:{' '}
                        {new Date(teacherSettings.lastSyncedAt).toLocaleString('th-TH')}
                      </span>
                    )}
                  </div>

                  <label className="checkbox-row">
                    <input
                      id="checkbox-auto-sync"
                      type="checkbox"
                      checked={autoSync}
                      onChange={(e) => setAutoSync(e.target.checked)}
                    />
                    <span>แยกชีตและอัปเดต Google Sheets อัตโนมัติทุกครั้งที่เพิ่ม/แก้ไขหัวข้อหรือบทเรียน</span>
                  </label>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busy}
                      onClick={() => {
                        if (appsScriptUrl.trim() && !isValidAppsScriptUrl(appsScriptUrl)) {
                          onNotify('ลิงก์ต้องขึ้นต้นด้วย https://script.google.com/...', 'error');
                          return;
                        }
                        onSaveAppsScriptSettings(appsScriptUrl.trim(), sheetName.trim(), autoSync);
                      }}
                    >
                      <Save size={15} />
                      <span>บันทึกการตั้งค่า</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      disabled={busy || !isValidAppsScriptUrl(appsScriptUrl)}
                      onClick={() => onPushAppsScript(appsScriptUrl.trim())}
                    >
                      <CloudUpload size={15} />
                      <span>ส่งข้อมูล + แยกชีตตามหัวข้อทันที</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-glass btn-sm"
                      disabled={busy || !canEdit || !isValidAppsScriptUrl(appsScriptUrl)}
                      onClick={() => onPullAppsScript(appsScriptUrl.trim())}
                    >
                      <CloudDownload size={15} />
                      <span>ดึงข้อมูลจากทุกชีตหัวข้อเข้าเว็บ</span>
                    </button>
                  </div>

                  <div className="lesson-divider" style={{ margin: '6px 0' }} />

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                        โค้ด Google Apps Script — รุ่นแยกชีตตามหัวข้ออัตโนมัติ (Code.gs)
                      </h3>
                      <p className="field-hint" style={{ margin: '2px 0 0' }}>
                        วางใน Google Sheets &gt; ส่วนขยาย &gt; Apps Script แล้วกด Deploy เป็น Web App (เข้าถึงได้: ทุกคน)
                      </p>
                    </div>
                    <button type="button" onClick={handleCopyCode} className="btn btn-subtle btn-sm">
                      {copiedCode ? <Check size={15} /> : <Copy size={15} />}
                      <span>{copiedCode ? 'คัดลอกแล้ว' : 'คัดลอกโค้ด'}</span>
                    </button>
                  </div>

                  <pre className="code-block-pre">
                    <code>{APPS_SCRIPT_CODE}</code>
                  </pre>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
};
