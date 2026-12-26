import React from 'react';
import {
  Atom,
  BookOpen,
  Compass,
  Cpu,
  Globe2,
  Landmark,
  Scale,
  Sparkles,
} from 'lucide-react';
import type { CategoryAccent, CategoryIconName } from '@/lib/types';

export const CATEGORY_ICON_OPTIONS: Array<{ value: CategoryIconName; label: string }> = [
  { value: 'scale', label: 'ตราชั่ง (หน้าที่พลเมือง)' },
  { value: 'globe', label: 'ลูกโลก (สังคมศึกษา)' },
  { value: 'landmark', label: 'อนุสรณ์สถาน (ประวัติศาสตร์)' },
  { value: 'book', label: 'หนังสือเรียน' },
  { value: 'compass', label: 'เข็มทิศ (ภูมิศาสตร์)' },
  { value: 'sparkles', label: 'ประกายความรู้' },
  { value: 'cpu', label: 'เทคโนโลยี' },
  { value: 'atom', label: 'วิทยาศาสตร์' },
];

export const ACCENT_STYLES: Record<
  CategoryAccent,
  {
    badgeBg: string;
    badgeText: string;
    iconBg: string;
    iconColor: string;
    borderHover: string;
    barBg: string;
  }
> = {
  indigo: {
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700',
    iconBg: 'bg-indigo-50 border-indigo-100',
    iconColor: 'text-indigo-600',
    borderHover: 'hover:border-indigo-200',
    barBg: 'bg-indigo-500',
  },
  amber: {
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
    iconBg: 'bg-amber-50 border-amber-100',
    iconColor: 'text-amber-600',
    borderHover: 'hover:border-amber-200',
    barBg: 'bg-amber-500',
  },
  emerald: {
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    iconBg: 'bg-emerald-50 border-emerald-100',
    iconColor: 'text-emerald-600',
    borderHover: 'hover:border-emerald-200',
    barBg: 'bg-emerald-500',
  },
  slate: {
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-700',
    iconBg: 'bg-slate-100 border-slate-200',
    iconColor: 'text-slate-700',
    borderHover: 'hover:border-slate-300',
    barBg: 'bg-slate-600',
  },
};

export const CategoryIcon: React.FC<{
  icon: CategoryIconName;
  size?: number;
  className?: string;
}> = ({ icon, size = 20, className = '' }) => {
  switch (icon) {
    case 'scale':
      return <Scale size={size} className={className} />;
    case 'globe':
      return <Globe2 size={size} className={className} />;
    case 'landmark':
      return <Landmark size={size} className={className} />;
    case 'compass':
      return <Compass size={size} className={className} />;
    case 'sparkles':
      return <Sparkles size={size} className={className} />;
    case 'cpu':
      return <Cpu size={size} className={className} />;
    case 'atom':
      return <Atom size={size} className={className} />;
    default:
      return <BookOpen size={size} className={className} />;
  }
};
