import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, BookOpen, ImagePlus, Play } from 'lucide-react';
import type { Lesson, SiteConfig, Topic } from '../types';
import { resolveImageUrl } from '../lib/mediaUtils';
import { SpotlightCard } from './SpotlightCard';
import { BlurRevealText, MagneticButton } from './MotionPrimitives';

interface HomeViewProps {
  siteConfig: SiteConfig;
  topics: Topic[];
  lessons: Lesson[];
  isTeacherAuthorized: boolean;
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
  isTeacherAuthorized,
  onSelectTopic,
  onSelectLesson,
  onOpenBannerEditor,
  onViewAllTopics,
  onViewAllVideos,
}) => {
  const heroRef = useRef<HTMLDivElement>(null);
  const heroSrc = resolveImageUrl(siteConfig.heroImageUrl);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const imageParallaxScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const smoothPx = useSpring(px, { stiffness: 200, damping: 24 });
  const smoothPy = useSpring(py, { stiffness: 200, damping: 24 });
  const heroRotateY = useTransform(smoothPx, [0, 1], [-3.8, 3.8]);
  const heroRotateX = useTransform(smoothPy, [0, 1], [3.2, -3.2]);
  const heroGlare = useMotionTemplate`radial-gradient(640px circle at ${gx}% ${gy}%, var(--card-glare), transparent 60%)`;

  const handleHeroMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    if (e.pointerType === 'mouse') {
      px.set(nx);
      py.set(ny);
    }
    gx.set(nx * 100);
    gy.set(ny * 100);
  };

  const handleHeroLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  const featuredLessons = lessons.filter((l) => l.featured).slice(0, 3);
  const displayLessons = featuredLessons.length > 0 ? featuredLessons : lessons.slice(0, 3);

  const countLessonsInTopic = (topicId: string) =>
    lessons.filter((l) => l.topicId === topicId).length;

  const getTopicTitle = (topicId: string) =>
    topics.find((t) => t.id === topicId)?.title || 'สื่อการสอน';

  return (
    <div>
      {/* Interactive 3D Hero Stage — Strictly Read-Only for Students */}
      <section className="hero-section" aria-label="แบนเนอร์หลัก">
        <motion.div
          ref={heroRef}
          onPointerMove={handleHeroMove}
          onPointerLeave={handleHeroLeave}
          initial={{ opacity: 0, y: 20, scale: 0.98, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{
            rotateX: heroRotateX,
            rotateY: heroRotateY,
            transformStyle: 'preserve-3d',
          }}
          className={`hero-frame ${heroSrc ? 'has-image' : 'is-blank'}`}
        >
          {heroSrc ? (
            <>
              <motion.img
                src={heroSrc}
                alt={siteConfig.siteTitle}
                className="hero-image"
                style={{ y: imageParallaxY, scale: imageParallaxScale }}
              />
              <div className="hero-gradient-scrim" />
            </>
          ) : (
            <>
              <div className="optical-orbit-group" aria-hidden="true">
                <span className="optical-ring ring-1" />
                <span className="optical-ring ring-2" />
                <span className="optical-ring ring-3" />
              </div>
              <div className="optical-shimmer-sweep" aria-hidden="true" />
            </>
          )}

          <motion.div
            className="spotlight-sheen"
            style={{ background: heroGlare, opacity: 0.78 }}
            aria-hidden="true"
          />

          <div className="hero-content-layer">
            <div className="hero-top-bar">
              {siteConfig.heroCaption ? (
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="hero-caption-pill-inline"
                >
                  {siteConfig.heroCaption}
                </motion.div>
              ) : (
                <div />
              )}

              {/* Only visible to the signed-in teacher owner */}
              {isTeacherAuthorized && (
                <MagneticButton
                  id="btn-hero-edit-image"
                  type="button"
                  onClick={onOpenBannerEditor}
                  className="btn btn-glass btn-sm"
                >
                  <ImagePlus size={15} strokeWidth={2} />
                  <span>{heroSrc ? 'เปลี่ยนลิงก์รูปภาพ' : 'เพิ่มลิงก์รูปภาพ'}</span>
                </MagneticButton>
              )}
            </div>

            {!heroSrc && (
              <div className="hero-blank-center">
                <motion.div
                  className="blank-icon-badge"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden="true"
                >
                  {isTeacherAuthorized ? (
                    <ImagePlus size={25} strokeWidth={1.7} />
                  ) : (
                    <BookOpen size={25} strokeWidth={1.7} />
                  )}
                </motion.div>
                <p className="blank-canvas-hint">
                  {isTeacherAuthorized
                    ? 'พื้นที่แบนเนอร์หลัก • กดปุ่มเพิ่มลิงก์รูปภาพด้านบนเพื่ออัปเดต'
                    : 'เลือกหัวข้อการสอนด้านล่างเพื่อเริ่มเรียนรู้'}
                </p>
              </div>
            )}

            <div className={`hero-text-block ${heroSrc ? 'on-image' : 'on-blank'}`}>
              <BlurRevealText
                key={siteConfig.siteTitle}
                text={siteConfig.siteTitle}
                as="h1"
                className="hero-title"
                delay={0.08}
              />
              {siteConfig.siteSubtitle && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="hero-subtitle"
                >
                  {siteConfig.siteSubtitle}
                </motion.p>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Teaching Topics Row — 4-column 3D Tilt Glass Cards */}
      <section className="section-block" aria-labelledby="heading-topics">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="section-head"
        >
          <div>
            <h2 id="heading-topics" className="section-title">
              หัวข้อการสอน
            </h2>
            <p className="section-desc">เลือกหัวข้อเพื่อเปิดดูแบนเนอร์บทเรียนและวิดีโอสื่อการสอน</p>
          </div>
          {topics.length > 4 && (
            <MagneticButton type="button" onClick={onViewAllTopics} className="btn btn-subtle btn-sm">
              <span>ดูทั้งหมด</span>
              <ArrowRight size={15} />
            </MagneticButton>
          )}
        </motion.div>

        <div className="topics-grid">
          {topics.slice(0, 8).map((topic, index) => {
            const topicImg = resolveImageUrl(topic.bannerUrl);
            return (
              <motion.div
                key={topic.id}
                initial={{ opacity: 0, y: 22, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 280,
                  damping: 26,
                  delay: 0.12 + Math.min(index * 0.06, 0.26),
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
                          <span className="blank-slot-label">{topic.category || 'หัวข้อการสอน'}</span>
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

      {/* Featured Content Row — 3-column 3D Tilt Cards ("เนื้อหา 1-2-3") */}
      <section className="section-block" aria-labelledby="heading-featured">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="section-head"
        >
          <div>
            <h2 id="heading-featured" className="section-title">
              เนื้อหา
            </h2>
            <p className="section-desc">กดที่เนื้อหาเพื่อไปยังหน้าวิดีโอสื่อการสอนบทที่ 1–2–3</p>
          </div>
          <MagneticButton type="button" onClick={onViewAllVideos} className="btn btn-subtle btn-sm">
            <span>ดูทั้งหมด</span>
            <ArrowRight size={15} />
          </MagneticButton>
        </motion.div>

        <div className="featured-grid">
          {displayLessons.map((lesson, index) => {
            const bannerImg = resolveImageUrl(lesson.bannerImageUrl);
            return (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 270,
                  damping: 26,
                  delay: 0.22 + index * 0.075,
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
                          <span className="blank-slot-label">สื่อการสอน</span>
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
