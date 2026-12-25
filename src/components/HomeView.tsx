import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ImagePlus, Play } from 'lucide-react';
import type { Lesson, SiteConfig, Topic } from '../types';
import { resolveImageUrl } from '../lib/mediaUtils';
import { SpotlightCard } from './SpotlightCard';

interface HomeViewProps {
  siteConfig: SiteConfig;
  topics: Topic[];
  lessons: Lesson[];
  onSelectTopic: (topicId: string) => void;
  onSelectLesson: (lessonId: string) => void;
  onOpenBannerEditor: () => void;
  onViewAllTopics: () => void;
  onViewAllVideos: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  siteConfig,
  topics,
  lessons,
  onSelectTopic,
  onSelectLesson,
  onOpenBannerEditor,
  onViewAllTopics,
  onViewAllVideos,
}) => {
  const heroSrc = resolveImageUrl(siteConfig.heroImageUrl);
  const featuredLessons = lessons.filter((l) => l.featured).slice(0, 3);
  const displayLessons = featuredLessons.length > 0 ? featuredLessons : lessons.slice(0, 3);

  const countLessonsInTopic = (topicId: string) =>
    lessons.filter((l) => l.topicId === topicId).length;

  const getTopicTitle = (topicId: string) =>
    topics.find((t) => t.id === topicId)?.title || 'สื่อการสอน';

  return (
    <div>
      {/* Hero Banner Slot — Matches PDF Page 1 top box + "ให้เพิ่มรูป" */}
      <section className="hero-section" aria-label="แบนเนอร์หลัก">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`hero-frame ${heroSrc ? 'has-image' : 'is-blank'}`}
        >
          {heroSrc ? (
            <>
              <img src={heroSrc} alt={siteConfig.siteTitle} className="hero-image" />
              <div className="hero-gradient-scrim" />
            </>
          ) : (
            <div className="hero-blank-canvas">
              <div className="blank-icon-badge" aria-hidden="true">
                <ImagePlus size={24} strokeWidth={1.6} />
              </div>
              <p className="blank-canvas-hint">พื้นที่แบนเนอร์หลัก • ฝากลิงก์รูปภาพได้ที่หน้าหลังบ้านคุณครู</p>
            </div>
          )}

          {siteConfig.heroCaption && (
            <div className="hero-caption-pill">{siteConfig.heroCaption}</div>
          )}

          <div className="hero-edit-float">
            <button
              id="btn-hero-edit-image"
              type="button"
              onClick={onOpenBannerEditor}
              className="btn btn-glass btn-sm"
            >
              <ImagePlus size={15} strokeWidth={2} />
              <span>{heroSrc ? 'เปลี่ยนลิงก์รูปภาพ' : 'เพิ่มลิงก์รูปภาพ'}</span>
            </button>
          </div>

          <div className="hero-overlay">
            <div className={`hero-text-block ${heroSrc ? 'on-image' : 'on-blank'}`}>
              <h1 className="hero-title">{siteConfig.siteTitle}</h1>
              {siteConfig.siteSubtitle && (
                <p className="hero-subtitle">{siteConfig.siteSubtitle}</p>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Teaching Topics Row — Matches PDF Page 1 middle 4-card row "หัวข้อการสอน" */}
      <section className="section-block" aria-labelledby="heading-topics">
        <div className="section-head">
          <div>
            <h2 id="heading-topics" className="section-title">
              หัวข้อการสอน
            </h2>
            <p className="section-desc">เลือกหัวข้อเพื่อเปิดดูแบนเนอร์บทเรียนและวิดีโอสื่อการสอน</p>
          </div>
          {topics.length > 4 && (
            <button type="button" onClick={onViewAllTopics} className="btn btn-subtle btn-sm">
              <span>ดูทั้งหมด</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>

        <div className="topics-grid">
          {topics.slice(0, 8).map((topic, index) => {
            const topicImg = resolveImageUrl(topic.bannerUrl);
            return (
              <motion.div
                key={topic.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(index * 0.06, 0.28),
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <SpotlightCard>
                  <button
                    id={`topic-card-${topic.id}`}
                    type="button"
                    onClick={() => onSelectTopic(topic.id)}
                    className="topic-card-btn"
                  >
                    <div className="topic-card-media">
                      {topicImg ? (
                        <img src={topicImg} alt={topic.title} loading="lazy" />
                      ) : (
                        <div className="blank-card-slot">
                          <span className="blank-slot-index">
                            {String(topic.order || index + 1).padStart(2, '0')}
                          </span>
                          <span className="blank-slot-label">พื้นที่รูปหัวข้อ</span>
                        </div>
                      )}
                    </div>
                    <div className="topic-card-body">
                      <div className="topic-meta-row">
                        <span className="topic-category">{topic.category || 'หัวข้อการสอน'}</span>
                        <span className="topic-count">{countLessonsInTopic(topic.id)} บทเรียน</span>
                      </div>
                      <h3 className="topic-card-title">{topic.title}</h3>
                      {topic.subtitle && <p className="topic-card-subtitle">{topic.subtitle}</p>}
                    </div>
                  </button>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured Content Row — Matches PDF Page 1 bottom 3-card row "เนื้อหา 1-2-3" */}
      <section className="section-block" aria-labelledby="heading-featured">
        <div className="section-head">
          <div>
            <h2 id="heading-featured" className="section-title">
              เนื้อหา
            </h2>
            <p className="section-desc">กดที่เนื้อหาเพื่อไปยังหน้าวิดีโอสื่อการสอนบทที่ 1–2–3</p>
          </div>
          <button type="button" onClick={onViewAllVideos} className="btn btn-subtle btn-sm">
            <span>ดูทั้งหมด</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="featured-grid">
          {displayLessons.map((lesson, index) => {
            const bannerImg = resolveImageUrl(lesson.bannerImageUrl);
            return (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.48,
                  delay: 0.08 + index * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <SpotlightCard>
                  <button
                    id={`featured-lesson-${lesson.id}`}
                    type="button"
                    onClick={() => onSelectLesson(lesson.id)}
                    className="lesson-card-btn"
                  >
                    <div className="lesson-card-media">
                      {bannerImg ? (
                        <img src={bannerImg} alt={lesson.bannerTitle} loading="lazy" />
                      ) : (
                        <div className="blank-card-slot">
                          <span className="blank-slot-index">
                            {String(lesson.order).padStart(2, '0')}
                          </span>
                          <span className="blank-slot-label">พื้นที่รูปแบนเนอร์</span>
                        </div>
                      )}
                      <span className="lesson-order-badge">บทที่ {lesson.order}</span>
                      <span className="lesson-play-badge" aria-hidden="true">
                        <Play size={16} fill="currentColor" strokeWidth={0} />
                      </span>
                    </div>
                    <div className="lesson-card-body">
                      <span className="lesson-topic-label">{getTopicTitle(lesson.topicId)}</span>
                      <h3 className="lesson-card-title">{lesson.bannerTitle}</h3>
                      {lesson.summary && <p className="lesson-card-summary">{lesson.summary}</p>}
                      <div className="lesson-card-footer">
                        <span>เปิดหน้าเนื้อหา</span>
                        <ArrowRight size={15} />
                      </div>
                    </div>
                  </button>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
