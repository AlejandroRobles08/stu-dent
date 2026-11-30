import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
    /** Prefijos de URL que también marcan el elemento como activo. */
    match?: string[];
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    flash: { success: string | null };
    reminders: Reminder[];
    /** true solo en la primera página después de iniciar sesión. */
    molarisIntro: boolean;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    /** Preferencia guardada: null = detectar por el nombre. */
    title: 'doctor' | 'doctora' | 'ninguno' | null;
    /** "Doctor" / "Doctora" / null, ya resuelto con la preferencia o el nombre. */
    doctor_title: string | null;
    /** Saludo listo: "Doctora Ana", "Doctor Luis" o "Kim". */
    salutation: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export type EventType = 'clase' | 'clinica' | 'examen' | 'estudio' | 'otro';

export interface CalendarEvent {
    id: number;
    title: string;
    type: EventType;
    starts_at: string; // "YYYY-MM-DDTHH:mm" en hora local
    ends_at: string | null;
    location: string | null;
    notes: string | null;
    reminder_minutes: number | null;
}

export type Reminder = Pick<CalendarEvent, 'id' | 'title' | 'type' | 'starts_at' | 'location' | 'reminder_minutes'>;

export type StudyMode = 'libre' | 'pomodoro' | 'examen';

export interface StudySession {
    id: number;
    subject: string | null;
    mode: StudyMode;
    duration_seconds: number;
    started_at: string;
}

export type DeckColor = 'teal' | 'sky' | 'violet' | 'rose' | 'amber' | 'lime';

export interface Folder {
    id: number;
    name: string;
    color: DeckColor;
    documents_count?: number;
    documents_sum_size?: number | string | null;
}

export interface DocumentFile {
    id: number;
    folder_id: number | null;
    name: string;
    mime: string | null;
    size: number;
    created_at: string;
    /** Si el Dr. Molaris puede leer su texto. */
    readable: boolean;
}

/** Carpeta o archivo compartido con el Dr. Molaris. */
export interface AssistantContext {
    type: 'folder' | 'document';
    id: number;
    name: string;
}

export interface Deck {
    id: number;
    name: string;
    subject: string | null;
    color: DeckColor;
    flashcards_count?: number;
    due_count?: number;
}

export interface Flashcard {
    id: number;
    deck_id: number;
    front: string;
    back: string;
    repetitions: number;
    interval_days: number;
    due_at: string | null;
}
