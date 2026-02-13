import { Mood } from './types';

export const MOODS: Mood[] = [
  { id: 'amazing', label: 'رائع', icon: '😄', color: 'bg-yellow-400', hex: '#FFD700' },
  { id: 'happy', label: 'سعيد', icon: '😊', color: 'bg-green-500', hex: '#4CAF50' },
  { id: 'energetic', label: 'متحمس', icon: '🔥', color: 'bg-orange-500', hex: '#FF6D00' },
  { id: 'neutral', label: 'محايد', icon: '😐', color: 'bg-gray-400', hex: '#90A4AE' },
  { id: 'tired', label: 'متعب', icon: '😴', color: 'bg-indigo-400', hex: '#5C6BC0' },
  { id: 'anxious', label: 'قلق', icon: '😰', color: 'bg-purple-400', hex: '#AB47BC' },
  { id: 'bad', label: 'سيئ', icon: '😔', color: 'bg-red-500', hex: '#E53935' },
];

export const FONTS = [
  { name: 'Cairo', value: "'Cairo', sans-serif" },
  { name: 'Tajawal', value: "'Tajawal', sans-serif" },
  { name: 'Amiri', value: "'Amiri', serif" },
  { name: 'Sans Serif', value: "sans-serif" },
];

export const FONT_SIZES = [
  { label: 'صغير', value: '14px' },
  { label: 'عادي', value: '16px' },
  { label: 'كبير', value: '20px' },
  { label: 'ضخم', value: '28px' },
];

export const COLORS = [
  '#000000', '#444444', '#666666', 
  '#E53935', '#D81B60', '#8E24AA', 
  '#5E35B1', '#3949AB', '#1E88E5', 
  '#039BE5', '#00ACC1', '#00897B', 
  '#43A047', '#7CB342', '#C0CA33', 
  '#FDD835', '#FFB300', '#FB8C00', 
  '#F4511E', '#6D4C41'
];

export const HIGHLIGHT_COLORS = [
  'transparent',
  '#FFF9C4', // Yellow
  '#C8E6C9', // Green
  '#BBDEFB', // Blue
  '#E1BEE7', // Purple
  '#FFCCBC', // Orange
];