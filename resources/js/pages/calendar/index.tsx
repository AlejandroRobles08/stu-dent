import PageHeader from '@/components/page-header';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { EVENT_TYPES, dateKey, formatDayLong, formatTime } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, CalendarEvent } from '@/types';
import { Head, router } from '@inertiajs/react';
import { Bell, CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import EventFormDialog from './event-form-dialog';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Calendario', href: '/calendario' }];
const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** Devuelve las 6 semanas (42 días) que se muestran en la cuadrícula del mes. */
function monthGrid(month: Date): Date[] {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // la semana empieza en lunes
    return Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i));
}

export default function CalendarPage({ events }: { events: CalendarEvent[] }) {
    const today = new Date();
    const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selected, setSelected] = useState(today);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<CalendarEvent | null>(null);
    const [notifPermission, setNotifPermission] = useState(() => ('Notification' in window ? Notification.permission : 'denied'));

    const byDay = useMemo(() => {
        const map = new Map<string, CalendarEvent[]>();
        for (const e of events) {
            const key = e.starts_at.slice(0, 10);
            map.set(key, [...(map.get(key) ?? []), e]);
        }
        return map;
    }, [events]);

    const days = monthGrid(month);
    const selectedEvents = byDay.get(dateKey(selected)) ?? [];
    const monthName = month.toLocaleDateString('es-MX', { month: 'long' });
    const monthLabel = `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${month.getFullYear()}`;

    const changeMonth = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
    const goToday = () => {
        setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
        setSelected(today);
    };

    const openNew = () => {
        setEditing(null);
        setDialogOpen(true);
    };
    const openEdit = (event: CalendarEvent) => {
        setEditing(event);
        setDialogOpen(true);
    };
    const remove = (event: CalendarEvent) => {
        if (confirm(`¿Eliminar "${event.title}"?`)) router.delete(route('events.destroy', event.id), { preserveScroll: true });
    };

    const askNotifications = async () => {
        if (!('Notification' in window)) return;
        setNotifPermission(await Notification.requestPermission());
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Calendario" />
            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <PageHeader
                    title="Calendario"
                    icon={CalendarDays}
                    iconClassName="bg-info text-white dark:text-[#001d31]"
                    description="Organiza tus clases, clínicas y exámenes."
                    actions={
                        <Button onClick={openNew}>
                            <Plus className="size-4" /> Nuevo evento
                        </Button>
                    }
                />

                {notifPermission === 'default' && (
                    <div className="bg-accent flex flex-wrap items-center gap-3 rounded-lg p-3 text-sm">
                        <Bell className="text-primary size-4" />
                        <p className="flex-1">Activa las notificaciones para recibir tus recordatorios aunque estés en otra pestaña.</p>
                        <Button size="sm" variant="outline" onClick={askNotifications}>
                            Activar
                        </Button>
                    </div>
                )}

                <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
                    {/* Cuadrícula del mes */}
                    <section className="card-soft p-3 md:p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold">{monthLabel}</h2>
                            <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon" onClick={() => changeMonth(-1)} aria-label="Mes anterior">
                                    <ChevronLeft className="size-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={goToday}>
                                    Hoy
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => changeMonth(1)} aria-label="Mes siguiente">
                                    <ChevronRight className="size-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="text-muted-foreground grid grid-cols-7 pb-1 text-center text-xs font-medium">
                            {WEEKDAYS.map((d) => (
                                <div key={d}>{d}</div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {days.map((day) => {
                                const key = dateKey(day);
                                const dayEvents = byDay.get(key) ?? [];
                                const inMonth = day.getMonth() === month.getMonth();
                                const isToday = key === dateKey(today);
                                const isSelected = key === dateKey(selected);
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => setSelected(day)}
                                        className={cn(
                                            'flex aspect-square flex-col items-center rounded-lg p-1 text-sm transition sm:aspect-auto sm:min-h-24 sm:items-stretch sm:p-1.5',
                                            inMonth ? 'hover:bg-accent' : 'text-muted-foreground/50',
                                            isSelected && 'bg-accent ring-primary ring-2',
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'flex size-7 items-center justify-center rounded-full text-sm sm:self-end',
                                                isToday && 'bg-primary text-primary-foreground font-semibold',
                                            )}
                                        >
                                            {day.getDate()}
                                        </span>
                                        {/* Celular: puntos de color */}
                                        <span className="mt-auto flex gap-0.5 sm:hidden">
                                            {dayEvents.slice(0, 3).map((e) => (
                                                <span key={e.id} className={cn('size-1.5 rounded-full', EVENT_TYPES[e.type].dot)} />
                                            ))}
                                        </span>
                                        {/* Tablet/escritorio: nombres de eventos */}
                                        <span className="mt-1 hidden flex-col gap-0.5 sm:flex">
                                            {dayEvents.slice(0, 2).map((e) => (
                                                <span key={e.id} className={cn('truncate rounded px-1 text-left text-[11px]', EVENT_TYPES[e.type].chip)}>
                                                    {formatTime(e.starts_at)} {e.title}
                                                </span>
                                            ))}
                                            {dayEvents.length > 2 && (
                                                <span className="text-muted-foreground text-left text-[11px]">+{dayEvents.length - 2} más</span>
                                            )}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="text-muted-foreground mt-3 flex flex-wrap gap-3 text-xs">
                            {Object.values(EVENT_TYPES).map((t) => (
                                <span key={t.label} className="flex items-center gap-1">
                                    <span className={cn('size-2 rounded-full', t.dot)} /> {t.label}
                                </span>
                            ))}
                        </div>
                    </section>

                    {/* Agenda del día seleccionado */}
                    <section className="card-soft p-4">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="font-semibold">{formatDayLong(selected)}</h2>
                            <Button size="sm" variant="ghost" onClick={openNew}>
                                <Plus className="size-4" /> Agregar
                            </Button>
                        </div>

                        {selectedEvents.length === 0 ? (
                            <p className="text-muted-foreground py-8 text-center text-sm">No hay eventos este día.</p>
                        ) : (
                            <ul className="grid gap-2">
                                {selectedEvents.map((e) => {
                                    const meta = EVENT_TYPES[e.type];
                                    return (
                                        <li key={e.id} className="rounded-lg border p-3">
                                            <div className="flex items-start gap-3">
                                                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', meta.chip)}>
                                                    <meta.icon className="size-4" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-medium">{e.title}</p>
                                                    <p className="text-muted-foreground flex items-center gap-1 text-xs">
                                                        <Clock className="size-3" />
                                                        {formatTime(e.starts_at)}
                                                        {e.ends_at && ` – ${formatTime(e.ends_at)}`}
                                                        {e.reminder_minutes !== null && <Bell className="ml-1 size-3" />}
                                                    </p>
                                                    {e.location && (
                                                        <p className="text-muted-foreground flex items-center gap-1 text-xs">
                                                            <MapPin className="size-3" /> {e.location}
                                                        </p>
                                                    )}
                                                    {e.notes && <p className="mt-1 text-sm whitespace-pre-line">{e.notes}</p>}
                                                </div>
                                                <div className="flex shrink-0">
                                                    <Button variant="ghost" size="icon" className="size-8" onClick={() => openEdit(e)} aria-label="Editar">
                                                        <Pencil className="size-3.5" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="size-8" onClick={() => remove(e)} aria-label="Eliminar">
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                </div>
            </div>

            <EventFormDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                event={editing}
                defaultStart={`${dateKey(selected)}T${String(Math.min(Math.max(new Date().getHours() + 1, 7), 21)).padStart(2, '0')}:00`}
            />
        </AppLayout>
    );
}
