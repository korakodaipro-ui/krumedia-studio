import type { ParsedSlide, SlideBlock } from './types';

function parseBodyBlocks(lines: string[]): SlideBlock[] {
  const blocks: SlideBlock[] = [];
  let bulletBuffer: string[] = [];
  let numberedBuffer: string[] = [];

  const flushLists = () => {
    if (bulletBuffer.length > 0) {
      blocks.push({ type: 'bullet', items: [...bulletBuffer] });
      bulletBuffer = [];
    }
    if (numberedBuffer.length > 0) {
      blocks.push({ type: 'numbered', items: [...numberedBuffer] });
      numberedBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushLists();
      continue;
    }

    if (line.startsWith('>')) {
      flushLists();
      const calloutText = line.replace(/^>\s*/, '').trim();
      if (calloutText) {
        blocks.push({ type: 'callout', text: calloutText });
      }
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      if (numberedBuffer.length > 0) {
        blocks.push({ type: 'numbered', items: [...numberedBuffer] });
        numberedBuffer = [];
      }
      bulletBuffer.push(line.replace(/^[-*•]\s+/, '').trim());
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      if (bulletBuffer.length > 0) {
        blocks.push({ type: 'bullet', items: [...bulletBuffer] });
        bulletBuffer = [];
      }
      numberedBuffer.push(line.replace(/^\d+\.\s+/, '').trim());
      continue;
    }

    flushLists();
    blocks.push({ type: 'paragraph', text: line });
  }

  flushLists();
  return blocks;
}

/**
 * Automatically parses teacher Markdown content into individual slides.
 * Splits on explicit `---` horizontal rules AND on `## Heading` / `# Heading` boundaries.
 */
export function parseSlidesFromMarkdown(markdown: string, fallbackTitle = 'ภาพรวมบทเรียน'): ParsedSlide[] {
  const normalized = (markdown || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [
      {
        index: 0,
        title: fallbackTitle,
        blocks: [{ type: 'paragraph', text: 'ยังไม่มีเนื้อหาสไลด์ในบทเรียนนี้' }],
        rawText: '',
      },
    ];
  }

  // First split by explicit `---` dividers
  const dividerChunks = normalized
    .split(/\n\s*---+\s*\n/g)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  // Within each chunk, also split whenever a new `## ` or `# ` heading appears
  const rawSlides: string[] = [];
  for (const chunk of dividerChunks) {
    const lines = chunk.split('\n');
    let current: string[] = [];

    for (const line of lines) {
      const isHeading = /^#{1,2}\s+/.test(line.trim());
      if (isHeading && current.some((l) => l.trim().length > 0)) {
        rawSlides.push(current.join('\n').trim());
        current = [line];
      } else {
        current.push(line);
      }
    }

    if (current.some((l) => l.trim().length > 0)) {
      rawSlides.push(current.join('\n').trim());
    }
  }

  if (rawSlides.length === 0) {
    return [
      {
        index: 0,
        title: fallbackTitle,
        blocks: [{ type: 'paragraph', text: normalized }],
        rawText: normalized,
      },
    ];
  }

  return rawSlides.map((chunk, idx) => {
    const lines = chunk.split('\n');
    let title = '';
    let subtitle: string | undefined;
    const bodyLines: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!title && /^#{1,2}\s+/.test(trimmed)) {
        title = trimmed.replace(/^#{1,2}\s+/, '').trim();
        continue;
      }
      if (title && !subtitle && /^###\s+/.test(trimmed)) {
        subtitle = trimmed.replace(/^###\s+/, '').trim();
        continue;
      }
      bodyLines.push(lines[i]);
    }

    if (!title) {
      const firstLine = bodyLines.find((l) => l.trim().length > 0)?.trim() || '';
      title =
        firstLine.length > 0
          ? firstLine.replace(/^[-*•>\d.]+\s*/, '').slice(0, 72)
          : `สไลด์ที่ ${idx + 1}`;
    }

    return {
      index: idx,
      title,
      subtitle,
      blocks: parseBodyBlocks(bodyLines),
      rawText: chunk,
    };
  });
}

export function extractSlideTitles(markdown: string, fallbackTitle = 'ภาพรวมบทเรียน'): string[] {
  return parseSlidesFromMarkdown(markdown, fallbackTitle)
    .slice(0, 30)
    .map((s) => s.title.slice(0, 160));
}
