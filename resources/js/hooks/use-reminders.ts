import { toast } from '@/components/flash-toast';
import { EVENT_TYPES, formatTime, parseLocal } from '@/lib/study';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';

const SHOWN_KEY = 'stu-dent:reminders-shown';

function alreadyShown(): Set<string> {
    try {
        return new Set(JSON.parse(localStorage.getItem(SHOWN_KEY) ?? '[]'));
    } catch {
        return new Set();
    }
}

function markShown(key: string) {
    try {
        const shown = [...alreadyShown(), key].slice(-100);
        localStorage.setItem(SHOWN_KEY, JSON.stringify(shown));
    } catch {
        /* sin almacenamiento: el aviso podría repetirse, no es grave */
    }
}

/**
 * Programa los recordatorios de las próximas 24 h mientras la app está abierta.
 * Muestra un aviso dentro de la app y, si el usuario dio permiso, una notificación del navegador.
 */
export function useReminders() {
    const { reminders = [] } = usePage<SharedData>().props;

    useEffect(() => {
        const timers: number[] = [];
        const now = Date.now();

        for (const r of reminders) {
            const key = `${r.id}-${r.starts_at}-${r.reminder_minutes}`;
            if (alreadyShown().has(key)) continue;

            const fireAt = parseLocal(r.starts_at).getTime() - (r.reminder_minutes ?? 0) * 60_000;
            const delay = fireAt - now;
            // Si ya pasó la hora del aviso pero el evento no ha empezado, avisar de inmediato.
            if (delay > 24 * 3600_000 || parseLocal(r.starts_at).getTime() < now) continue;

            timers.push(
                window.setTimeout(
                    () => {
                        const label = EVENT_TYPES[r.type]?.label ?? 'Evento';
                        const text = `${label}: ${r.title} a las ${formatTime(r.starts_at)}${r.location ? ` · ${r.location}` : ''}`;
                        toast(text, 'reminder');
                        if ('Notification' in window && Notification.permission === 'granted') {
                            new Notification('Recordatorio de stu-dent', { body: text, icon: '/favicon.ico' });
                        }
                        markShown(key);
                    },
                    Math.max(0, delay),
                ),
            );
        }

        return () => timers.forEach(clearTimeout);
    }, [reminders]);
}
