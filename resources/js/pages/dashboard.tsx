import { MolarisAvatar } from '@/components/molaris';
import { openMolaris } from '@/components/molaris-assistant';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { DECK_COLORS, EVENT_TYPES, formatDuration, formatTime, parseLocal, relativeDay } from '@/lib/study';
import { cn } from '@/lib/utils';
import { ALL_TIPS } from '@/lib/wellness';
import type { BreadcrumbItem, CalendarEvent, Deck, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    Brain,
    CalendarDays,
    ChevronRight,
    Dumbbell,
    Flame,
    Layers,
    Lightbulb,
    MapPin,
    Play,
    Smile,
    Sprout,
    Timer,
    Wind,
    type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Inicio', href: '/dashboard' }];
const DAILY_GOAL_MINUTES = 120;

interface Props {
    week: { date: string; minutes: number }[];
    todayMinutes: number;
    weekMinutes: number;
    dueCards: number;
    totalCards: number;
    decks: Deck[];
    upcoming: CalendarEvent[];
}

function greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 19) return 'Buenas tardes';
    return 'Buenas noches';
}

/** Encabezado de tarjeta: ícono en recuadro de color + título (como en el diseño de Stitch). */
function CardTitle({
    icon: Icon,
    color,
    title,
    subtitle,
    badge,
}: {
    icon: LucideIcon;
    color: string;
    title: string;
    subtitle?: string;
    badge?: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', color)}>
                    <Icon className="size-5" />
                </span>
                <div>
                    <h2 className="leading-tight font-semibold">{title}</h2>
                    {subtitle && <p className="text-muted-foreground text-xs">{subtitle}</p>}
                </div>
            </div>
            {badge}
        </div>
    );
}

export default function Dashboard({ week, todayMinutes, weekMinutes, dueCards, totalCards, decks, upcoming }: Props) {
    const { auth } = usePage<SharedData>().props;
    const [tip] = useState(() => ALL_TIPS[Math.floor(Math.random() * ALL_TIPS.length)]);
    const [quote] = useState(() => ALL_TIPS[Math.floor(Math.random() * ALL_TIPS.length)]);
    const maxMinutes = Math.max(60, ...week.map((d) => d.minutes));
    const streak = (() => {
        let n = 0;
        for (let i = week.length - 1; i >= 0; i--) {
            if (week[i].minutes > 0) n++;
            else if (i !== week.length - 1) break; // hoy aún puede no tener estudio
        }
        return n;
    })();
    const next = upcoming[0];
    const goalPct = Math.min(100, Math.round((todayMinutes / DAILY_GOAL_MINUTES) * 100));
    const ringLength = 2 * Math.PI * 44;
    const todayText = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    const today = todayText.charAt(0).toUpperCase() + todayText.slice(1);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Inicio" />
            <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-4 md:p-6">
                {/* ===== Hero con el Dr. Molaris ===== */}
                <section className="card-soft from-card via-surface-low to-tertiary-soft relative overflow-hidden bg-gradient-to-r p-5 lg:p-8">
                    <div className="bg-primary-soft/60 pointer-events-none absolute -top-16 -right-16 size-80 rounded-full blur-3xl" />
                    <div className="bg-tertiary-soft pointer-events-none absolute right-1/3 -bottom-20 size-64 rounded-full blur-3xl" />

                    <div className="relative">
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold tracking-wide uppercase">
                                    <span className="bg-primary size-1.5 rounded-full" /> stu-dent
                                </span>
                                <span className="text-muted-foreground">{today}</span>
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                                    {greeting()}, {auth.user.salutation}! 🦷✨
                                </h1>
                                <p className="text-muted-foreground mt-1 md:text-base">
                                    {next ? (
                                        <>
                                            Tu próximo evento es <strong className="text-foreground">{next.title}</strong> ·{' '}
                                            <strong className="text-primary">
                                                {relativeDay(next.starts_at)} a las {formatTime(next.starts_at)}
                                            </strong>
                                            {next.location && <> ({next.location})</>}.
                                        </>
                                    ) : (
                                        'No tienes eventos próximos. ¡Buen momento para adelantar estudio!'
                                    )}
                                </p>
                            </div>

                            {/* Consejo del Dr. Molaris */}
                            <div className="bg-card/90 rounded-xl p-4 shadow-sm backdrop-blur">
                                <div className="flex items-start gap-3">
                                    <span className="bg-tertiary-soft text-tertiary mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                                        <Lightbulb className="size-4" />
                                    </span>
                                    <div>
                                        <p className="text-tertiary text-xs font-bold tracking-wider uppercase">Consejo del Dr. Molaris</p>
                                        <p className="mt-1 text-sm leading-relaxed">“{tip}”</p>
                                    </div>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openMolaris()}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-xs font-semibold transition"
                                    >
                                        <MolarisAvatar className="size-6" /> Pregúntale al Dr. Molaris
                                    </button>
                                    <Link
                                        href={route('wellness')}
                                        className="bg-tertiary-soft text-tertiary hover:bg-tertiary hover:text-tertiary-foreground inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
                                    >
                                        <Wind className="size-4" /> Respiración guiada (1 min)
                                    </Link>
                                    <Link
                                        href={route('decks.index')}
                                        className="bg-info-soft text-info hover:bg-info inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition hover:text-white"
                                    >
                                        <Brain className="size-4" /> {dueCards > 0 ? `Repasar ${dueCards} tarjetas` : 'Ir a mis flashcards'}
                                    </Link>
                                    <Link
                                        href={route('timer')}
                                        className="bg-secondary text-secondary-foreground hover:bg-primary-soft inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
                                    >
                                        <Timer className="size-4" /> Iniciar bloque de estudio
                                    </Link>
                                </div>
                            </div>

                            {/* Indicadores */}
                            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
                                <div className="bg-card/80 flex items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-sm">
                                    <div>
                                        <p className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-bold uppercase">
                                            <Timer className="text-primary size-4" /> Estudio de hoy
                                        </p>
                                        <p className="font-bold tabular-nums">
                                            {formatDuration(todayMinutes * 60)}
                                            <span className="text-muted-foreground text-xs font-normal"> · meta {DAILY_GOAL_MINUTES / 60} h</span>
                                        </p>
                                    </div>
                                    <div className="bg-secondary h-2.5 w-24 overflow-hidden rounded-full">
                                        <div className="from-primary to-info h-full rounded-full bg-gradient-to-r" style={{ width: `${goalPct}%` }} />
                                    </div>
                                </div>
                                <div className="bg-card/80 flex items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-sm">
                                    <div>
                                        <p className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-bold uppercase">
                                            <Flame className="text-destructive size-4" /> Racha de estudio
                                        </p>
                                        <p className="font-bold">
                                            🔥 {streak} {streak === 1 ? 'día' : 'días'} seguidos
                                        </p>
                                    </div>
                                    <span className="bg-primary-soft text-primary rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap">
                                        {formatDuration(weekMinutes * 60)} / sem
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ===== Rejilla de 3 columnas ===== */}
                <div className="grid items-start gap-6 lg:grid-cols-3">
                    {/* --- Columna 1: estudio --- */}
                    <div className="flex flex-col gap-6">
                        <section className="card-soft flex flex-col gap-4 p-5">
                            <CardTitle
                                icon={Timer}
                                color="bg-primary text-primary-foreground"
                                title="Bloque de estudio"
                                subtitle="Enfoque profundo, estilo Pomodoro"
                            />
                            <div className="flex justify-center py-1">
                                <div className="relative flex size-44 items-center justify-center">
                                    <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                                        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="6" className="stroke-secondary" />
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="44"
                                            fill="none"
                                            strokeWidth="6"
                                            strokeLinecap="round"
                                            className="stroke-primary transition-all duration-700"
                                            strokeDasharray={ringLength}
                                            strokeDashoffset={ringLength * (1 - goalPct / 100)}
                                        />
                                    </svg>
                                    <div className="absolute flex flex-col items-center">
                                        <span className="text-4xl font-bold tracking-tighter tabular-nums">{todayMinutes}</span>
                                        <span className="text-muted-foreground text-[11px] font-bold tracking-widest uppercase">min hoy</span>
                                    </div>
                                </div>
                            </div>
                            <Button asChild size="lg" className="h-11 font-bold">
                                <Link href={route('timer')}>
                                    <Play className="size-5" /> Iniciar sesión
                                </Link>
                            </Button>
                            <p className="bg-info-soft/60 text-info rounded-lg px-3 py-2 text-center text-xs">
                                {goalPct >= 100
                                    ? '¡Meta diaria cumplida! 🎉'
                                    : `Llevas ${goalPct}% de tu meta diaria de ${DAILY_GOAL_MINUTES / 60} h`}
                            </p>
                        </section>

                        <section className="card-soft flex flex-col gap-4 p-5">
                            <CardTitle
                                icon={Layers}
                                color="bg-tertiary text-tertiary-foreground"
                                title="Flashcards del día"
                                badge={
                                    <span className="bg-tertiary-soft text-tertiary rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                                        {dueCards} pendientes
                                    </span>
                                }
                            />
                            {decks.length === 0 ? (
                                <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
                                    Aún no tienes mazos. Crea uno por materia para empezar a repasar.
                                </p>
                            ) : (
                                <div className="grid gap-3">
                                    {decks.map((deck) => {
                                        const color = DECK_COLORS[deck.color] ?? DECK_COLORS.teal;
                                        const total = deck.flashcards_count ?? 0;
                                        const due = deck.due_count ?? 0;
                                        const upToDate = total > 0 ? Math.round(((total - due) / total) * 100) : 0;
                                        return (
                                            <Link
                                                key={deck.id}
                                                href={due > 0 ? route('decks.review', deck.id) : route('decks.show', deck.id)}
                                                className="group bg-surface-low hover:bg-secondary grid gap-1.5 rounded-xl p-4 transition"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <p className={cn('flex items-center gap-1.5 text-[11px] font-bold uppercase', color.text)}>
                                                            <span className={cn('size-2 rounded-full', color.swatch)} />{' '}
                                                            {deck.subject || 'Sin materia'}
                                                        </p>
                                                        <p className="font-semibold">{deck.name}</p>
                                                    </div>
                                                    <ArrowRight className="text-muted-foreground size-5 transition-transform group-hover:translate-x-1" />
                                                </div>
                                                <div className="text-muted-foreground flex justify-between text-[11px] font-semibold">
                                                    <span>{due > 0 ? `${due} por repasar` : 'Al día ✓'}</span>
                                                    <span className={color.text}>{upToDate}% al día</span>
                                                </div>
                                                <div className="bg-secondary h-1.5 overflow-hidden rounded-full">
                                                    <div className={cn('h-full rounded-full', color.swatch)} style={{ width: `${upToDate}%` }} />
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                            <Button asChild className="bg-tertiary text-tertiary-foreground hover:bg-tertiary/90 h-10 font-bold">
                                <Link href={route('decks.index')}>
                                    <Brain className="size-4" /> {totalCards > 0 ? 'Iniciar repetición espaciada' : 'Crear mi primer mazo'}
                                </Link>
                            </Button>
                        </section>
                    </div>

                    {/* --- Columna 2: agenda y semana --- */}
                    <div className="flex flex-col gap-6">
                        <section className="card-soft flex flex-col gap-4 p-5">
                            <CardTitle
                                icon={CalendarDays}
                                color="bg-info text-white dark:text-[#001d31]"
                                title="Próximos eventos"
                                subtitle="Clases, clínicas y exámenes"
                                badge={
                                    <Link href={route('events.index')} className="text-primary text-xs font-semibold whitespace-nowrap">
                                        Ver calendario
                                    </Link>
                                }
                            />
                            {upcoming.length === 0 ? (
                                <div className="text-muted-foreground flex flex-col items-center gap-2 py-6 text-center text-sm">
                                    <CalendarDays className="size-8" />
                                    No tienes eventos próximos.
                                </div>
                            ) : (
                                <ul className="grid gap-2">
                                    {upcoming.map((e, i) => {
                                        const meta = EVENT_TYPES[e.type];
                                        return (
                                            <li
                                                key={e.id}
                                                className={cn(
                                                    'flex items-center gap-3 rounded-xl p-3',
                                                    i === 0 ? 'bg-primary-soft/60 ring-primary/20 ring-1' : 'bg-surface-low',
                                                )}
                                            >
                                                <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', meta.chip)}>
                                                    <meta.icon className="size-5" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold">{e.title}</p>
                                                    <p className="text-primary truncate text-xs font-semibold">
                                                        {relativeDay(e.starts_at)} · {formatTime(e.starts_at)}
                                                    </p>
                                                    {e.location && (
                                                        <p className="text-muted-foreground flex items-center gap-1 truncate text-xs">
                                                            <MapPin className="size-3 shrink-0" /> {e.location}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold', meta.chip)}>
                                                    {meta.label}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>

                        <section className="card-soft flex flex-col gap-4 p-5">
                            <CardTitle
                                icon={BarChart3}
                                color="bg-primary-soft text-primary"
                                title="Tu semana"
                                subtitle="Minutos de estudio · últimos 7 días"
                                badge={
                                    <span className="text-muted-foreground text-xs font-semibold tabular-nums">
                                        {formatDuration(weekMinutes * 60)}
                                    </span>
                                }
                            />
                            <div className="flex h-44 items-end gap-2">
                                {week.map((d, i) => {
                                    const date = parseLocal(d.date);
                                    const isToday = i === week.length - 1;
                                    return (
                                        <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                                            <span className="text-muted-foreground text-[11px] tabular-nums">{d.minutes > 0 ? d.minutes : ''}</span>
                                            <div
                                                className={cn(
                                                    'w-full max-w-10 rounded-t-md transition-all',
                                                    isToday ? 'bg-primary' : 'bg-primary/30',
                                                )}
                                                style={{ height: `${Math.max(d.minutes > 0 ? 4 : 2, (d.minutes / maxMinutes) * 100)}%` }}
                                                title={`${d.minutes} min`}
                                            />
                                            <span className={cn('text-xs capitalize', isToday ? 'text-primary font-bold' : 'text-muted-foreground')}>
                                                {date.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </div>

                    {/* --- Columna 3: zona zen --- */}
                    <section className="card-soft flex flex-col gap-4 p-5">
                        <CardTitle
                            icon={Sprout}
                            color="bg-tertiary text-tertiary-foreground"
                            title="Zona Zen"
                            subtitle="Alivio y regulación del estrés"
                            badge={
                                <span className="bg-tertiary-soft text-tertiary rounded-full px-2.5 py-0.5 text-[11px] font-bold">Mindfulness</span>
                            }
                        />
                        <div className="grid gap-2">
                            {[
                                {
                                    icon: Wind,
                                    title: 'Respiración guiada',
                                    body: 'Calma los nervios antes de una clínica o examen',
                                    tone: 'bg-tertiary-soft text-tertiary',
                                },
                                {
                                    icon: Dumbbell,
                                    title: 'Pausas activas',
                                    body: 'Cuello, hombros y muñecas: cero dolor postural',
                                    tone: 'bg-info-soft text-info',
                                },
                                {
                                    icon: Smile,
                                    title: '¿Cómo te sientes hoy?',
                                    body: 'Registra tu ánimo y recibe una recomendación',
                                    tone: 'bg-primary-soft text-primary',
                                },
                            ].map((item) => (
                                <Link
                                    key={item.title}
                                    href={route('wellness')}
                                    className="group bg-surface-low hover:bg-secondary flex items-center justify-between gap-3 rounded-xl p-3 transition"
                                >
                                    <div className="flex items-center gap-3">
                                        <span
                                            className={cn(
                                                'flex size-9 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105',
                                                item.tone,
                                            )}
                                        >
                                            <item.icon className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-sm font-semibold">{item.title}</p>
                                            <p className="text-muted-foreground text-xs">{item.body}</p>
                                        </div>
                                    </div>
                                    <ChevronRight className="text-muted-foreground size-5 shrink-0" />
                                </Link>
                            ))}
                        </div>
                        <div className="from-tertiary-soft to-surface-low rounded-xl bg-gradient-to-br p-4">
                            <p className="text-tertiary text-[11px] font-bold tracking-wider uppercase">Inspiración del día</p>
                            <p className="mt-1 text-sm italic">“{quote}”</p>
                            <p className="text-muted-foreground mt-1 text-right text-[11px] font-semibold">— Dr. Molaris</p>
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
