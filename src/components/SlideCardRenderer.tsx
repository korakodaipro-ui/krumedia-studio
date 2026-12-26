'use client';

import React from 'react';
import { Lightbulb } from 'lucide-react';
import type { ParsedSlide } from '@/lib/types';

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface SlideCardRendererProps {
  slide: ParsedSlide;
  totalSlides: number;
  compact?: boolean;
}

export const SlideCardRenderer: React.FC<SlideCardRendererProps> = ({
  slide,
  totalSlides,
  compact = false,
}) => {
  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {/* Slide header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 tabular-nums">
            สไลด์ที่ {slide.index + 1} / {totalSlides}
          </span>
        </div>
        <h2
          className={`font-bold tracking-tight text-slate-900 leading-snug ${
            compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl lg:text-[26px]'
          }`}
        >
          {slide.title}
        </h2>
        {slide.subtitle && (
          <p className={`font-medium text-indigo-600/90 ${compact ? 'text-xs' : 'text-sm'}`}>
            {slide.subtitle}
          </p>
        )}
      </div>

      <div className="h-px bg-slate-100" />

      {/* Slide structured content blocks */}
      <div className={compact ? 'space-y-3 text-sm' : 'space-y-4 text-[15.5px]'}>
        {slide.blocks.map((block, bIdx) => {
          if (block.type === 'paragraph' && block.text) {
            return (
              <p key={bIdx} className="leading-relaxed text-slate-600">
                {renderInlineBold(block.text)}
              </p>
            );
          }

          if (block.type === 'bullet' && block.items) {
            return (
              <ul key={bIdx} className="space-y-2.5">
                {block.items.map((item, iIdx) => (
                  <li
                    key={iIdx}
                    className="flex items-start gap-3 rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-slate-700 leading-relaxed"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{renderInlineBold(item)}</span>
                  </li>
                ))}
              </ul>
            );
          }

          if (block.type === 'numbered' && block.items) {
            return (
              <ol key={bIdx} className="space-y-2.5">
                {block.items.map((item, iIdx) => (
                  <li
                    key={iIdx}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-slate-700 leading-relaxed shadow-2xs"
                  >
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600 tabular-nums">
                      {iIdx + 1}
                    </span>
                    <span>{renderInlineBold(item)}</span>
                  </li>
                ))}
              </ol>
            );
          }

          if (block.type === 'callout' && block.text) {
            return (
              <div
                key={bIdx}
                className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/75 px-4 py-3 text-amber-950"
              >
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-400/25 text-amber-600">
                  <Lightbulb size={15} />
                </span>
                <p className="text-sm font-medium leading-relaxed">
                  {renderInlineBold(block.text)}
                </p>
              </div>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};
