export type CategoryIconName =
  | 'scale'
  | 'globe'
  | 'landmark'
  | 'book'
  | 'sparkles'
  | 'compass'
  | 'cpu'
  | 'atom';

export type CategoryAccent = 'indigo' | 'amber' | 'emerald' | 'slate';

export interface AnnouncementConfig {
  id: string;
  ownerId: string;
  enabled: boolean;
  message: string;
  tone: 'indigo' | 'amber';
  updatedAt: string;
}

export interface Category {
  id: string;
  ownerId: string;
  name: string;
  shortName: string;
  description: string;
  icon: CategoryIconName;
  accent: CategoryAccent;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  ownerId: string;
  categoryId: string;
  order: number;
  title: string;
  summary: string;
  videoUrl: string;
  duration: string;
  markdownContent: string;
  slideTitles: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SlideBlock {
  type: 'paragraph' | 'bullet' | 'numbered' | 'callout';
  text?: string;
  items?: string[];
}

export interface ParsedSlide {
  index: number;
  title: string;
  subtitle?: string;
  blocks: SlideBlock[];
  rawText: string;
}

export interface ToastNotice {
  id: number;
  message: string;
  tone?: 'neutral' | 'success' | 'error';
}
