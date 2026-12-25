import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUp } from 'lucide-react';

/**
 * 21st.dev + Apple Liquid Silk Ambient Canvas
 * Subtle, slowly drifting frosted light orbs + smooth pointer-following optical glow.
 */
export const AmbientCanvas: React.FC = () => {
  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);
  const smoothX = useSpring(mouseX, { stiffness: 90, damping: 24, mass: 0.6 });
  const smoothY = useSpring(mouseY, { stiffness: 90, damping: 24, mass: 0.6 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [mouseX, mouseY]);

  const cursorGlow = useMotionTemplate`radial-gradient(520px circle at ${smoothX}px ${smoothY}px, var(--cursor-aura), transparent 72%)`;

  return (
    <div className="ambient-stage" aria-hidden="true">
      <motion.div
        className="ambient-orb orb-1"
        animate={{
          x: [0, 48, -24, 0],
          y: [0, -32, 26, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="ambient-orb orb-2"
        animate={{
          x: [0, -52, 32, 0],
          y: [0, 38, -24, 0],
          scale: [1, 0.94, 1.09, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="ambient-orb orb-3"
        animate={{
          x: [0, 28, -36, 0],
          y: [0, 24, -30, 0],
          scale: [1, 1.06, 0.95, 1],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div className="cursor-aura-layer" style={{ background: cursorGlow }} />
    </div>
  );
};

/**
 * Top hairline luminous scroll progress bar with Apple spring inertia.
 */
export const ScrollProgressHairline: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return <motion.div className="scroll-hairline" style={{ scaleX }} aria-hidden="true" />;
};

/**
 * Floating iOS-style Back-to-Top Glass Orb with animated SVG scroll progress ring.
 */
export const ScrollTopOrb: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const [visible, setVisible] = useState(false);
  const pathLength = useSpring(scrollYProgress, { stiffness: 220, damping: 28 });

  useEffect(() => {
    const unsub = scrollYProgress.on('change', (v) => {
      setVisible(v > 0.14);
    });
    return () => unsub();
  }, [scrollYProgress]);

  return (
    <motion.button
      type="button"
      aria-label="เลื่อนขึ้นด้านบน"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.72,
        y: visible ? 0 : 18,
        pointerEvents: visible ? 'auto' : 'none',
      }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className="scroll-top-orb"
    >
      <svg className="scroll-ring-svg" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" className="scroll-ring-track" />
        <motion.circle
          cx="22"
          cy="22"
          r="19"
          className="scroll-ring-fill"
          style={{ pathLength }}
        />
      </svg>
      <ArrowUp size={16} strokeWidth={2.2} />
    </motion.button>
  );
};

/**
 * 21st.dev Kinetic Blur-Fade Text Reveal (glides cleanly word-by-word out of optical blur).
 */
interface BlurRevealTextProps {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'p' | 'span';
  delay?: number;
}

export const BlurRevealText: React.FC<BlurRevealTextProps> = ({
  text,
  className = '',
  as = 'h1',
  delay = 0,
}) => {
  const chunks = text.trim().split(/\s+/).filter(Boolean);
  const Tag = as;

  return (
    <Tag className={className}>
      {chunks.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 14, filter: 'blur(9px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{
            duration: 0.52,
            delay: delay + Math.min(idx * 0.045, 0.35),
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ display: 'inline-block', marginRight: '0.28em' }}
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
};

/**
 * 21st.dev Magnetic Pill Button (subtly attracts toward pointer with Apple spring physics).
 */
interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  strength?: number;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.22,
  onClick,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 320, damping: 20, mass: 0.4 });

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(dx);
    y.set(dy);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      style={{ x: springX, y: springY }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 460, damping: 26 }}
      onClick={onClick}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
};

/**
 * 21st.dev + Apple TV/Wallet 3D Tilt Liquid Glass Card
 * Features physical 3D spring tilt, real-time optical glare sheen, and pointer-tracked luminous border rim.
 */
interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  tiltMax?: number;
}

export const TiltGlassCard: React.FC<TiltGlassCardProps> = ({
  children,
  className = '',
  interactive = true,
  tiltMax = 5.5,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const smoothPx = useSpring(px, { stiffness: 260, damping: 24, mass: 0.5 });
  const smoothPy = useSpring(py, { stiffness: 260, damping: 24, mass: 0.5 });

  const rotateY = useTransform(smoothPx, [0, 1], [-tiltMax, tiltMax]);
  const rotateX = useTransform(smoothPy, [0, 1], [tiltMax, -tiltMax]);

  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, var(--card-glare), transparent 62%)`;
  const borderRimBg = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, var(--card-rim-glow), transparent 65%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    if (e.pointerType === 'mouse') {
      px.set(normX);
      py.set(normY);
    }
    glareX.set(normX * 100);
    glareY.set(normY * 100);
  };

  const handlePointerLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div className="tilt-perspective-wrap">
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          interactive
            ? {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        whileHover={interactive ? { y: -5 } : undefined}
        whileTap={interactive ? { scale: 0.975 } : undefined}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        className={`spotlight-card ${className}`.trim()}
      >
        {interactive && (
          <>
            <motion.div className="spotlight-border-rim" style={{ background: borderRimBg }} />
            <motion.div className="spotlight-sheen" style={{ background: glareBg }} />
          </>
        )}
        <div className="spotlight-inner">{children}</div>
      </motion.div>
    </div>
  );
};
