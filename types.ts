export type MoodType = 'amazing' | 'happy' | 'energetic' | 'neutral' | 'tired' | 'anxious' | 'bad' | 'none';

export interface Mood {
  id: MoodType;
  label: string;
  icon: string;
  color: string;
  hex: string;
}

export interface LocationData {
  lat: number;
  lng: number;
  address: string;
  street?: string;
  buildingNumber?: string;
  district?: string;
  city?: string;
  snapshotUrl?: string;
  customName?: string; // User defined name for the location
}

export interface MapSettings {
  size: 'small' | 'medium' | 'large';
  opacity: number;
  note: string;
  image?: string; // Base64 of an added location photo
}

export interface JournalEntry {
  id: string;
  date: Date;
  mood: MoodType;
  content: string; // HTML content from rich text editor
  location?: LocationData;
  temperature?: number; // Recorded temperature
  images: string[];
  tags: string[];
}

export interface EditorToolbarState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  fontFamily: string;
  fontSize: string;
  color: string;
  backgroundColor: string;
}