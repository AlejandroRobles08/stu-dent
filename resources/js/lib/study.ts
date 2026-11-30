import type { DeckColor, EventType, StudyMode } from '@/types';
import { BookOpen, GraduationCap, type LucideIcon, NotebookPen, Sparkles, Stethoscope } from 'lucide-react';

/* ---------- Tipos de evento del calendario ---------- */

export const EVENT_TYPES: Record<EventType, { label: string; icon: LucideIcon; dot: string; chip: string }> = {
    clase: {
        label: 'Clase',
        icon: GraduationCap,
        dot: 'bg-sky-500',
        chip: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
    },
    clinica: {
        label: 'Clínica',
        icon: Stethoscope,
        dot: 'bg-teal-500',
        chip: 'bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300',
    },
    examen: {
        label: 'Examen',
        icon: NotebookPen,
        dot: 'bg-rose-500',
        chip: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
    },
    estudio: {
        label: 'Estudio',
        icon: BookOpen,
        dot: 'bg-violet-500',
        chip: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
    },
    otro: {
        label: 'Otro',
        icon: Sparkles,
        dot: 'bg-amber-500',
        chip: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    },
};

export const REMINDER_OPTIONS: { value: string; label: string }[] = [
    { value: '', label: 'Sin recordatorio' },
    { value: '0', label: 'A la hora del evento' },
    { value: '10', label: '10 minutos antes' },
    { value: '30', label: '30 minutos antes' },
    { value: '60', label: '1 hora antes' },
    { value: '120', label: '2 horas antes' },
    { value: '1440', label: '1 día antes' },
];

export const STUDY_MODES: Record<StudyMode, string> = {
    libre: 'Libre',
    pomodoro: 'Pomodoro',
    examen: 'Modo examen',
};

/* ---------- Colores de mazos ---------- */

export const DECK_COLORS: Record<DeckColor, { swatch: string; card: string; text: string }> = {
    teal: { swatch: 'bg-teal-500', card: 'from-teal-500 to-emerald-500', text: 'text-teal-700 dark:text-teal-300' },
    sky: { swatch: 'bg-sky-500', card: 'from-sky-500 to-blue-500', text: 'text-sky-700 dark:text-sky-300' },
    violet: { swatch: 'bg-violet-500', card: 'from-violet-500 to-purple-500', text: 'text-violet-700 dark:text-violet-300' },
    rose: { swatch: 'bg-rose-500', card: 'from-rose-500 to-pink-500', text: 'text-rose-700 dark:text-rose-300' },
    amber: { swatch: 'bg-amber-500', card: 'from-amber-500 to-orange-500', text: 'text-amber-700 dark:text-amber-300' },
    lime: { swatch: 'bg-lime-500', card: 'from-lime-500 to-green-500', text: 'text-lime-700 dark:text-lime-300' },
};

/* ---------- Fechas (todas en hora local) ---------- */

/** Convierte "YYYY-MM-DDTHH:mm" (sin zona) a Date local. */
export function parseLocal(value: string): Date {
    const [date, time = '00:00'] = value.split('T');
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Date → "YYYY-MM-DD" */
export function dateKey(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date → "YYYY-MM-DDTHH:mm" (para inputs datetime-local) */
export function toLocalInput(d: Date): string {
    return `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTime(value: string): string {
    return parseLocal(value).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

export function formatDayLong(d: Date): string {
    const text = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Hoy", "Mañana" o la fecha corta. */
export function relativeDay(value: string): string {
    const d = parseLocal(value);
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    if (dateKey(d) === dateKey(today)) return 'Hoy';
    if (dateKey(d) === dateKey(tomorrow)) return 'Mañana';
    return d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Segundos → "1 h 05 min" o "12 min" */
export function formatDuration(seconds: number): string {
    const totalMinutes = Math.round(seconds / 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h === 0) return `${m} min`;
    return `${h} h ${pad(m)} min`;
}

/** Segundos → "MM:SS" o "H:MM:SS" para el cronómetro */
export function formatClock(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
