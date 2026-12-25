export interface SiteConfig {
  id: string;
  ownerId: string;
  siteTitle: string;
  siteSubtitle: string;
  heroImageUrl: string;
  heroCaption: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  bannerUrl: string;
  category: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  ownerId: string;
  topicId: string;
  order: number;
  bannerTitle: string;
  bannerImageUrl: string;
  videoTitle: string;
  videoUrl: string;
  summary: string;
  outcomes: string[];
  duration: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherSettings {
  ownerId: string;
  appsScriptUrl: string;
  sheetName: string;
  autoSync?: boolean;
  lastSyncedAt: string;
  updatedAt: string;
}

export type AppView = 'home' | 'topics' | 'topic-detail' | 'videos' | 'lesson' | 'admin';

export type AdminTab = 'banner' | 'topics' | 'lessons' | 'apps-script';

export interface ToastNotice {
  id: number;
  message: string;
  tone?: 'neutral' | 'success' | 'error';
}
