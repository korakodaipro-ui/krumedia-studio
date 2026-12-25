import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Film,
  Share2,
} from 'lucide-react';
import type { Lesson, Topic } from '../types';
import { parseVideoUrl } from '../lib/mediaUtils';
import { BlurRevealText, MagneticButton } from './MotionPrimitives';

interface VideoLessonViewProps {
  lesson: Lesson;
  topic?: Topic;
  siblingLessons: Lesson[];
  isTeacherAuthorized: boolean;
  onBackToTopic: () => void;
  onSelectLesson: (lessonId: string) => void;
  onOpenAdminLessons: () => void;
  onShareLesson: () => void;
}

export const VideoLessonView: React.FC<VideoLessonViewProps> = ({
  lesson,
  topic,
  siblingLessons,
  isTeacherAuthorized,
  onBackToTopic,
  onSelectLesson,
  onOpenAdminLessons,
  onShareLesson,
}) => {
  const sortedSiblings = [...siblingLessons].sort((a, b) => a.order - b.order);
  const currentIdx = sortedSiblings.findIndex((item) => item.id === lesson.id);
  const prevLesson = currentIdx > 0 ? sortedSiblings[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < sortedSiblings.length - 1
      ? sortedSiblings[currentIdx + 1]
      : null;

  const video = parseVideoUrl(lesson.videoUrl);

  return (
    <div>
      <div className="page-header-bar">
        <MagneticButton
          id="btn-back-topic"
          type="button"
          onClick={onBackToTopic}
          className="btn btn-glass btn-sm"
        >
          <ArrowLeft size={16} />
          <span>{topic ? `กลับไปหัวข้อ ${topic.title}` : 'กลับหน้าหลัก'}</span>
        </MagneticButton>

        <div className="lesson-stepper" role="navigation" aria-label="สลับบทเรียน">
          {sortedSiblings.map((item) => {
            const isActive = item.id === lesson.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => onSelectLesson(item.id)}
                className={`stepper-pill ${isActive ? 'active' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="lesson-stepper-active"
                    className="stepper-pill-bg"
                    transition={{ type: 'spring', stiffness: 440, damping: 30 }}
                  />
                )}
                {item.order}
              </motion.button>
            );
          })}
          <MagneticButton type="button" onClick={onShareLesson} className="btn btn-subtle btn-sm">
            <Share2 size={14} />
            <span>แชร์บทนี้</span>
          </MagneticButton>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={lesson.id}
          initial={{ opacity: 0, y: 18, scale: 0.985, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, scale: 0.99, filter: 'blur(4px)' }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="video-theater" aria-label="วิดีโอสื่อการสอน">
            {video.kind === 'youtube' || video.kind === 'gdrive' || video.kind === 'vimeo' ? (
              <iframe
                src={video.embedUrl}
                title={lesson.videoTitle || lesson.bannerTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : video.kind === 'direct' ? (
              <video src={video.embedUrl} controls playsInline preload="metadata" />
            ) : video.kind === 'external' ? (
              <div className="video-fallback-box">
                <Film size={32} strokeWidth={1.6} />
                <p style={{ margin: 0, fontWeight: 600 }}>ลิงก์วิดีโอสื่อการสอนภายนอก</p>
                <a
                  href={video.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-glass btn-sm"
                >
                  <span>เปิดรับชมวิดีโอ</span>
                  <ExternalLink size={15} />
                </a>
              </div>
            ) : (
              <div className="video-fallback-box is-blank-theater">
                <div className="optical-shimmer-sweep" aria-hidden="true" />
                <div className="ripple-play-wrap">
                  <span className="ripple-ring" aria-hidden="true" />
                  <span className="ripple-ring r2" aria-hidden="true" />
                  <div className="blank-icon-badge" aria-hidden="true">
                    <Film size={24} strokeWidth={1.7} />
                  </div>
                </div>
                <p style={{ margin: 0, fontWeight: 700, fontSize: '1.05rem', color: 'var(--ink-primary)' }}>
                  วิดีโอสื่อการสอน
                </p>
                <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-tertiary)' }}>
                  {isTeacherAuthorized
                    ? 'ยังไม่ได้เพิ่มลิงก์วิดีโอ (รองรับ YouTube, Google Drive, Vimeo หรือไฟล์ MP4)'
                    : 'ผู้สอนกำลังอัปเดตวิดีโอสำหรับบทเรียนนี้'}
                </p>
                {isTeacherAuthorized && (
                  <MagneticButton
                    type="button"
                    onClick={onOpenAdminLessons}
                    className="btn btn-accent btn-sm"
                  >
                    เพิ่มลิงก์วิดีโอที่หน้าหลังบ้าน
                  </MagneticButton>
                )}
              </div>
            )}
          </div>

          <article className="lesson-detail-card">
            <span className="lesson-heading-tag">
              วิดีโอสื่อการสอน{topic ? ` • ${topic.title}` : ''}
            </span>
            <BlurRevealText
              text={lesson.videoTitle || `หัวข้อ ${lesson.order}. ${lesson.bannerTitle}`}
              as="h1"
              className="lesson-main-title"
              delay={0.04}
            />

            <div className="lesson-divider" />

            <h2 className="explanation-label">คำชี้แจง — ผู้เรียนได้รับอะไรบ้างจากการดู</h2>
            <p className="explanation-body">
              {lesson.summary || 'ยังไม่มีคำชี้แจงเพิ่มเติมสำหรับบทเรียนนี้'}
            </p>

            {lesson.outcomes && lesson.outcomes.length > 0 && (
              <ul className="outcomes-list">
                {lesson.outcomes.map((point, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 320,
                      damping: 26,
                      delay: 0.12 + index * 0.07,
                    }}
                    className="outcome-item"
                  >
                    <span className="outcome-check" aria-hidden="true">
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                    <span>{point}</span>
                  </motion.li>
                ))}
              </ul>
            )}
          </article>

          <div className="lesson-nav-footer">
            {prevLesson ? (
              <MagneticButton
                type="button"
                onClick={() => onSelectLesson(prevLesson.id)}
                className="btn btn-glass"
              >
                <ArrowLeft size={16} />
                <span>
                  บทที่ {prevLesson.order}: {prevLesson.bannerTitle}
                </span>
              </MagneticButton>
            ) : (
              <div />
            )}

            {nextLesson && (
              <MagneticButton
                type="button"
                onClick={() => onSelectLesson(nextLesson.id)}
                className="btn btn-primary"
              >
                <span>
                  บทที่ {nextLesson.order}: {nextLesson.bannerTitle}
                </span>
                <ArrowRight size={16} />
              </MagneticButton>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
