import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Play, Share2 } from 'lucide-react';
import type { Lesson, Topic } from '../types';
import { resolveImageUrl } from '../lib/mediaUtils';
import { SpotlightCard } from './SpotlightCard';
import { BlurRevealText, MagneticButton } from './MotionPrimitives';

interface TopicDetailViewProps {
  topic: Topic;
  lessons: Lesson[];
  onBack: () => void;
  onSelectLesson: (lessonId: string) => void;
  onShareTopic: () => void;
}

export const TopicDetailView: React.FC<TopicDetailViewProps> = ({
  topic,
  lessons,
  onBack,
  onSelectLesson,
  onShareTopic,
}) => {
  const sortedLessons = [...lessons].sort((a, b) => a.order - b.order);

  return (
    <div>
      <div className="page-header-bar">
        <MagneticButton id="btn-back-home" type="button" onClick={onBack} className="btn btn-glass btn-sm">
          <ArrowLeft size={16} />
          <span>กลับหน้าหลัก</span>
        </MagneticButton>

        <MagneticButton type="button" onClick={onShareTopic} className="btn btn-subtle btn-sm">
          <Share2 size={15} />
          <span>คัดลอกลิงก์หัวข้อนี้</span>
        </MagneticButton>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="topic-hero-header"
      >
        <div>
          <span className="topic-category">{topic.category || 'หัวข้อการสอน'}</span>
          <BlurRevealText text={topic.title} as="h1" className="topic-hero-title" delay={0.05} />
          {topic.subtitle && <p className="topic-hero-subtitle">{topic.subtitle}</p>}
        </div>
        <div className="step-number-pill">ทั้งหมด {sortedLessons.length} แบนเนอร์</div>
      </motion.div>

      {sortedLessons.length === 0 ? (
        <div className="empty-state">
          <p>ยังไม่มีแบนเนอร์บทเรียนในหัวข้อนี้ สามารถเพิ่มได้จากหน้าหลังบ้านคุณครู</p>
        </div>
      ) : (
        <div className="banners-grid">
          {sortedLessons.map((lesson, idx) => {
            const bannerImg = resolveImageUrl(lesson.bannerImageUrl);
            return (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 280,
                  damping: 26,
                  delay: Math.min(idx * 0.08, 0.32),
                }}
              >
                <SpotlightCard>
                  <button
                    id={`banner-card-${lesson.id}`}
                    type="button"
                    onClick={() => onSelectLesson(lesson.id)}
                    className="lesson-card-btn"
                  >
                    <div className="banner-card-media">
                      {bannerImg ? (
                        <img src={bannerImg} alt={lesson.bannerTitle} loading="lazy" />
                      ) : (
                        <div className="blank-card-slot is-large">
                          <span className="blank-slot-index">
                            {String(lesson.order).padStart(2, '0')}
                          </span>
                          <span className="blank-slot-label">พื้นที่รูปแบนเนอร์บทเรียน</span>
                        </div>
                      )}
                      <span className="lesson-play-badge" aria-hidden="true">
                        <Play size={16} fill="currentColor" strokeWidth={0} />
                      </span>
                    </div>
                    <div className="banner-card-content">
                      <div className="banner-step-row">
                        <span className="step-number-pill">
                          ลำดับที่ {String(lesson.order).padStart(2, '0')}
                        </span>
                        {lesson.duration && (
                          <span className="duration-label">{lesson.duration} นาที</span>
                        )}
                      </div>
                      <h2 className="banner-title">{lesson.bannerTitle}</h2>
                      {lesson.summary && <p className="banner-preview-text">{lesson.summary}</p>}
                    </div>
                  </button>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
