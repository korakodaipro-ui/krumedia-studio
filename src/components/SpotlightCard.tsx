import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  interactive = true,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 50, y: 50 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y });
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      whileTap={interactive ? { scale: 0.985 } : undefined}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={`spotlight-card ${className}`.trim()}
    >
      {interactive && (
        <div
          className="spotlight-sheen"
          style={{
            background: `radial-gradient(420px circle at ${coords.x}% ${coords.y}%, rgba(255, 255, 255, 0.42), transparent 60%)`,
          }}
        />
      )}
      {children}
    </motion.div>
  );
};
