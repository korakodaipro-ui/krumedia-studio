'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, FolderOpen, Layers, Search, X } from 'lucide-react';
import { useStudio } from '@/lib/studioContext';
import { parseSlidesFromMarkdown } from '@/lib/slideParser';

interface CommandItem {
  id: string;
  kind: 'category' | 'lesson' | 'slide';
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

export const QuickSearchModal: React.FC = () => {
  const router = useRouter();
  const { quickSearchOpen, setQuickSearchOpen, categories, lessons } = useStudio();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (quickSearchOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [quickSearchOpen]);

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];
    const catNameById = new Map(categories.map((c) => [c.id, c.name]));

    for (const cat of categories) {
      const lessonCount = lessons.filter((l) => l.categoryId === cat.id && l.published).length;
      items.push({
        id: `cat-${cat.id}`,
        kind: 'category',
        title: cat.name,
        subtitle: `${cat.description} (${lessonCount} บทเรียน)`,
        href: `/?category=${encodeURIComponent(cat.id)}#lessons-section`,
        badge: 'รายวิชา',
      });
    }

    for (const lesson of lessons.filter((l) => l.published)) {
      const catName = catNameById.get(lesson.categoryId) || 'บทเรียน';
      const slides = parseSlidesFromMarkdown(lesson.markdownContent, lesson.title);

      items.push({
        id: `lesson-${lesson.id}`,
        kind: 'lesson',
        title: lesson.title,
        subtitle: `${catName} • ${slides.length} สไลด์ • ${lesson.summary}`,
        href: `/lessons/${lesson.id}`,
        badge: 'บทเรียน',
      });

      for (const slide of slides) {
        items.push({
          id: `slide-${lesson.id}-${slide.index}`,
          kind: 'slide',
          title: slide.title,
          subtitle: `${catName} › ${lesson.title} (สไลด์ที่ ${slide.index + 1})`,
          href: `/lessons/${lesson.id}?slide=${slide.index}`,
          badge: `สไลด์ ${slide.index + 1}`,
        });
      }
    }

    return items;
  }, [categories, lessons]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show categories + lessons by default when query is empty
      return allItems.filter((item) => item.kind !== 'slide').slice(0, 10);
    }
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item: CommandItem) => {
    setQuickSearchOpen(false);
    router.push(item.href);
  };

  useEffect(() => {
    if (!quickSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setQuickSearchOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filteredItems.length ? (prev + 1) % filteredItems.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length ? (prev - 1 + filteredItems.length) % filteredItems.length : 0,
        );
      } else if (e.key === 'Enter' && filteredItems[activeIndex]) {
        e.preventDefault();
        handleSelect(filteredItems[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickSearchOpen, filteredItems, activeIndex]);

  return (
    <AnimatePresence>
      {quickSearchOpen && (
        <motion.div
          key="quick-search-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => setQuickSearchOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/35 px-4 pt-[11vh] backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="ค้นหาด่วน"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
              <Search size={18} className="shrink-0 text-indigo-600" />
              <input
                ref={inputRef}
                id="input-quick-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อบทเรียน รายวิชา หรือหัวข้อย่อยในสไลด์ (เช่น เศรษฐศาสตร์, สงครามเย็น, วินัย)..."
                className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="ล้างคำค้นหา"
                >
                  <X size={15} />
                </button>
              )}
              <span className="keycap hidden sm:inline-flex">Esc</span>
            </div>

            {/* Results List */}
            <div className="max-h-[56vh] overflow-y-auto p-2">
              {filteredItems.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-slate-500">
                  ไม่พบบทเรียนหรือหัวข้อสไลด์ที่ตรงกับ &ldquo;{query}&rdquo;
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredItems.map((item, idx) => {
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(item)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-indigo-50/90 text-indigo-950'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                            item.kind === 'category'
                              ? 'border-amber-200/80 bg-amber-50 text-amber-600'
                              : item.kind === 'lesson'
                                ? 'border-indigo-200/80 bg-indigo-50 text-indigo-600'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {item.kind === 'category' ? (
                            <FolderOpen size={16} />
                          ) : item.kind === 'lesson' ? (
                            <BookOpen size={16} />
                          ) : (
                            <Layers size={16} />
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-semibold text-slate-900">
                              {item.title}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                item.kind === 'category'
                                  ? 'bg-amber-100/80 text-amber-800'
                                  : item.kind === 'lesson'
                                    ? 'bg-indigo-100/80 text-indigo-700'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.badge}
                            </span>
                          </div>
                          <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
                        </div>

                        <ArrowRight
                          size={15}
                          className={`shrink-0 transition-transform ${
                            isSelected ? 'translate-x-0.5 text-indigo-600' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="keycap">↑</span>
                  <span className="keycap">↓</span>
                  <span>เลือก</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="keycap">Enter</span>
                  <span>เปิดสไลด์ทันที</span>
                </span>
              </div>
              <span className="hidden sm:inline">ค้นหาได้ทั้งรายวิชา บทเรียน และหัวข้อย่อยสไลด์</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
