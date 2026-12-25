import React from 'react';
import { motion } from 'framer-motion';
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

interface VideoLessonViewProps {
  lesson: Lesson;
  topic?: Topic;
  siblingLessons: Lesson[];
  onBackToTopic: () => void;
  onSelectLesson: (lessonId: string) => void;
  onOpenAdminLessons: () => void;
  onShareLesson: () => void;
}

export const VideoLessonView: React.FC<VideoLessonViewProps> = ({
  lesson,
  topic,
  siblingLessons,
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
        <button
          id="btn-back-topic"
          type="button"
          onClick={onBackToTopic}
          className="btn btn-glass btn-sm"
        >
          <ArrowLeft size={16} />
          <span>{topic ? `กลับไปหัวข้อ ${topic.title}` : 'กลับหน้าหลัก'}</span>
        </button>

        <div className="lesson-stepper" role="navigation" aria-label="สลับบทเรียน">
          {sortedSiblings.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectLesson(item.id)}
              className={`stepper-pill ${item.id === lesson.id ? 'active' : ''}`}
            >
              {item.order}
            </button>
          ))}
          <button type="button" onClick={onShareLesson} className="btn btn-subtle btn-sm">
            <Share2 size={14} />
            <span>แชร์บทนี้</span>
          </button>
        </div>
      </div>

      {/* Video Player Box — Matches PDF Page 3 "วิดีโอสื่อการสอน" / "VDIO" */}
      <motion.div
        key={lesson.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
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
              <div className="blank-icon-badge" aria-hidden="true">
                <Film size={24} strokeWidth={1.6} />
              </div>
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--ink-primary)' }}>
                พื้นที่วิดีโอสื่อการสอน
              </p>
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-tertiary)' }}>
                ยังไม่ได้เพิ่มลิงก์วิดีโอ (รองรับลิงก์ YouTube, Google Drive, Vimeo หรือไฟล์ MP4)
              </p>
              <button
                type="button"
                onClick={onOpenAdminLessons}
                className="btn btn-primary btn-sm"
              >
                เพิ่มลิงก์วิดีโอที่หน้าหลังบ้าน
              </button>
            </div>
          )}
        </div>

        {/* Lesson Heading + Explanation — Matches PDF Page 3 "หัวข้อ 1." & "คำชี้แจง ผู้เรียนได้รับอะไรบ้างจากการดู" */}
        <article className="lesson-detail-card">
          <span className="lesson-heading-tag">
            วิดีโอสื่อการสอน{topic ? ` • ${topic.title}` : ''}
          </span>
          <h1 className="lesson-main-title">
            {lesson.videoTitle || `หัวข้อ ${lesson.order}. ${lesson.bannerTitle}`}
          </h1>

          <div className="lesson-divider" />

          <h2 className="explanation-label">คำชี้แจง — ผู้เรียนได้รับอะไรบ้างจากการดู</h2>
          <p className="explanation-body">
            {lesson.summary || 'ยังไม่ได้เพิ่มคำชี้แจงสำหรับบทเรียนนี้'}
          </p>

          {lesson.outcomes && lesson.outcomes.length > 0 && (
            <ul className="outcomes-list">
              {lesson.outcomes.map((point, index) => (
                <li key={index} className="outcome-item">
                  <span className="outcome-check" aria-hidden="true">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <div className="lesson-nav-footer">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id)}
              className="btn btn-glass"
            >
              <ArrowLeft size={16} />
              <span>บทที่ {prevLesson.order}: {prevLesson.bannerTitle}</span>
            </button>
          ) : (
            <div />
          )}

          {nextLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id)}
              className="btn btn-primary"
            >
              <span>บทที่ {nextLesson.order}: {nextLesson.bannerTitle}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
