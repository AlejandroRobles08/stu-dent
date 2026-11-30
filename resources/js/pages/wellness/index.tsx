import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { ACTIVE_BREAKS, MOODS, TIP_CATEGORIES } from '@/lib/wellness';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { Dumbbell, LifeBuoy, Sprout } from 'lucide-react';
import { useState } from 'react';
import BreathingExercise from './breathing-exercise';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Bienestar', href: '/bienestar' }];
const MOOD_KEY = 'stu-dent:mood';

function todayMood(): number | null {
    try {
        const saved = JSON.parse(localStorage.getItem(MOOD_KEY) ?? 'null');
        return saved?.date === new Date().toDateString() ? saved.mood : null;
    } catch {
        return null;
    }
}

export default function Wellness() {
    const [mood, setMood] = useState<number | null>(todayMood);

    const pickMood = (index: number) => {
        setMood(index);
        try {
            localStorage.setItem(MOOD_KEY, JSON.stringify({ date: new Date().toDateString(), mood: index }));
        } catch {
            /* ignorar */
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Bienestar" />
            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <PageHeader icon={Sprout} iconClassName="bg-tertiary text-tertiary-foreground" title="Bienestar" description="Cuidarte también es parte de ser un buen profesional de la salud." />

                {/* Check-in de ánimo */}
                <section className="card-soft p-4 md:p-6">
                    <h2 className="font-semibold">¿Cómo te sientes hoy?</h2>
                    <div className="mt-3 grid grid-cols-5 gap-2">
                        {MOODS.map((m, i) => (
                            <button
                                key={m.label}
                                type="button"
                                onClick={() => pickMood(i)}
                                className={cn(
                                    'flex flex-col items-center gap-1 rounded-lg border p-2 transition',
                                    mood === i ? 'border-primary bg-accent' : 'hover:bg-accent/50',
                                )}
                            >
                                <span className="text-2xl md:text-3xl">{m.emoji}</span>
                                <span className="text-[11px] md:text-xs">{m.label}</span>
                            </button>
                        ))}
                    </div>
                    {mood !== null && <p className="bg-accent mt-3 rounded-lg p-3 text-sm">{MOODS[mood].advice}</p>}
                </section>

                <BreathingExercise />

                {/* Pausas activas */}
                <section className="card-soft p-4 md:p-6">
                    <div className="mb-3 flex items-center gap-2">
                        <Dumbbell className="text-primary size-5 shrink-0" />
                        <div>
                            <h2 className="font-semibold">Pausas activas</h2>
                            <p className="text-muted-foreground text-sm">La postura en clínica carga cuello, espalda y manos. Haz estas pausas entre pacientes o bloques de estudio.</p>
                        </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {ACTIVE_BREAKS.map((b) => (
                            <div key={b.title} className="rounded-lg border p-3">
                                <p className="text-sm font-medium">{b.title}</p>
                                <p className="text-muted-foreground mt-1 text-sm">{b.body}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Consejos */}
                <div className="grid gap-4 md:grid-cols-2">
                    {TIP_CATEGORIES.map((cat) => (
                        <section key={cat.title} className="card-soft p-4">
                            <div className="mb-3 flex items-center gap-2">
                                <span className={cn('flex size-8 items-center justify-center rounded-lg', cat.color)}>
                                    <cat.icon className="size-4" />
                                </span>
                                <h2 className="font-semibold">{cat.title}</h2>
                            </div>
                            <ul className="grid gap-2">
                                {cat.tips.map((tip) => (
                                    <li key={tip} className="flex gap-2 text-sm">
                                        <span className="text-primary mt-1.5 size-1.5 shrink-0 rounded-full bg-current" />
                                        {tip}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>

                {/* Apoyo */}
                <section className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-500/30 dark:bg-rose-500/10">
                    <LifeBuoy className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-300" />
                    <div className="text-sm">
                        <p className="font-semibold">No tienes que pasar por esto solo</p>
                        <p className="text-muted-foreground mt-1">
                            Si el estrés o la tristeza no se van, acércate al área de apoyo psicológico o tutorías de tu facultad. Si estás en una crisis o
                            piensas en hacerte daño, llama al <strong className="text-foreground">911</strong> o a la{' '}
                            <strong className="text-foreground">Línea de la Vida: 800 911 2000</strong> (México, gratuita las 24 h).
                        </p>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
