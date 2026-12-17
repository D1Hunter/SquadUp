import type { EventCategory } from '../types';

export interface CategoryMeta {
  value: EventCategory;
  label: string;
  emoji: string;
  color: string;
  badgeClass: string;
}

export const EVENT_CATEGORIES: CategoryMeta[] = [
  {
    value: 'sports',
    label: 'Спорт',
    emoji: '⚽',
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  {
    value: 'games',
    label: 'Ігри',
    emoji: '🎲',
    color: '#8b5cf6',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
  {
    value: 'walks',
    label: 'Прогулянки',
    emoji: '🚶',
    color: '#22c55e',
    badgeClass: 'bg-green-500/15 text-green-300 border-green-500/30',
  },
  {
    value: 'coffee',
    label: 'Кава / Спілкування',
    emoji: '☕',
    color: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  {
    value: 'party',
    label: 'Вечірки',
    emoji: '🎉',
    color: '#ec4899',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  },
  {
    value: 'tech',
    label: 'ІТ / Нетворкінг',
    emoji: '💻',
    color: '#3b82f6',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    value: 'music',
    label: 'Музика',
    emoji: '🎵',
    color: '#f43f5e',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  {
    value: 'travel',
    label: 'Подорожі',
    emoji: '🧭',
    color: '#06b6d4',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  {
    value: 'other',
    label: 'Інше',
    emoji: '✨',
    color: '#94a3b8',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
];

export const CATEGORY_MAP: Record<EventCategory, CategoryMeta> =
  EVENT_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.value] = item;
      return acc;
    },
    {} as Record<EventCategory, CategoryMeta>,
  );