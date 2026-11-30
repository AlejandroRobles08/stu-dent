import PageHeader from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { STUDY_MODES, formatClock, formatDuration, formatTime, toLocalInput } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, StudyMode, StudySession } from '@/types';
import { Head, router } from '@inertiajs/react';
import { Coffee, Flag, Pause, Play, RotateCcw, Timer, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Cronómetro', href: '/cronometro' }];
const STORAGE_KEY = 'stu-dent:timer';

const POMODORO_PRESETS = [
    { focus: 25, rest: 5, label: '25 / 5' },
    { focus: 50, rest: 10, label: '50 / 10' },
    { focus: 90, rest: 20, label: '90 / 20' },
];
const EXAM_PRESETS = [15, 30, 60, 120];

type Phase = 'enfoque' | 'descanso';

interface TimerState {
    mode: StudyMode;
    subject: string;
    running: boolean;
    accumulatedMs: number; // tiempo acumulado en la fase actual antes de la última pausa
    resumedAt: number | null; // Date.now() del último "iniciar/reanudar"
    sessionStart: string | null; // hora local en que empezó la sesión
    phase: Phase;
    cycles: number;
    focusMin: number;
    restMin: number;
    examMin: number;
}

const initialState: TimerState = {
    mode: 'pomodoro',
    subject: '',
    running: false,
    accumulatedMs: 0,
    resumedAt: null,
    sessionStart: null,
    phase: 'enfoque',
    cycles: 0,
    focusMin: 25,
    restMin: 5,
    examMin: 60,
};

function loadState(): TimerState {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? { ...initialState, ...JSON.parse(saved) } : initialState;
    } catch {
        return initialState;
    }
}

/** Sonido corto generado en el navegador (sin archivos de audio). */
function beep() {
    try {
        const ctx = new AudioContext();
        [0, 0.25, 0.5].forEach((t) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.value = 880;
            gain.gain.setValueAtTime(0.2, ctx.currentTime + t);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
            osc.connect(gain).connect(ctx.destination);
            osc.start(ctx.currentTime + t);
            osc.stop(ctx.currentTime + t + 0.2);
        });
    } catch {
        /* sin audio disponible */
    }
}

function notify(text: string) {
    if ('Notification' in window && Notification.permission === 'granted') new Notification('stu-dent', { body: text });
}

export default function TimerPage({ todaySessions, subjects }: { todaySessions: StudySession[]; subjects: string[] }) {
    const [state, setState] = useState<TimerState>(loadState);
    const [now, setNow] = useState(Date.now());
    const stateRef = useRef(state);
    stateRef.current = state;

    // Guarda el estado para no perder el cronómetro al cambiar de página.
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            /* ignorar */
        }
    }, [state]);

    // Re-render cada 250 ms; el tiempo real sale de timestamps, así no se desfasa.
    useEffect(() => {
        if (!state.running) return;
        const id = window.setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(id);
    }, [state.running]);

    const elapsedMs = state.accumulatedMs + (state.running && state.resumedAt ? now - state.resumedAt : 0);
    const elapsed = elapsedMs / 1000;

    const target =
        state.mode === 'pomodoro' ? (state.phase === 'enfoque' ? state.focusMin : state.restMin) * 60 : state.mode === 'examen' ? state.examMin * 60 : null;
    const remaining = target !== null ? Math.max(0, target - elapsed) : null;
    const progress = target ? Math.min(1, elapsed / target) : (elapsed % 60) / 60;

    const saveSession = useCallback((seconds: number, s: TimerState) => {
        if (seconds < 60) return; // no guardar sesiones de menos de un minuto
        router.post(
            route('sessions.store'),
            {
                subject: s.subject.trim() || null,
                mode: s.mode,
                duration_seconds: Math.round(seconds),
                started_at: s.sessionStart ?? toLocalInput(new Date()),
            },
            { preserveScroll: true, preserveState: true },
        );
    }, []);

    // Fin de fase (Pomodoro) o fin del examen.
    useEffect(() => {
        if (!state.running || remaining === null || remaining > 0) return;
        const s = stateRef.current;
        beep();

        if (s.mode === 'pomodoro') {
            if (s.phase === 'enfoque') {
                saveSession(s.focusMin * 60, s);
                notify('¡Bloque de enfoque terminado! Toma un descanso.');
                setState({ ...s, phase: 'descanso', cycles: s.cycles + 1, accumulatedMs: 0, resumedAt: Date.now() });
            } else {
                notify('Descanso terminado. ¡A seguir!');
                setState({ ...s, phase: 'enfoque', accumulatedMs: 0, resumedAt: Date.now(), sessionStart: toLocalInput(new Date()) });
            }
        } else {
            saveSession(s.examMin * 60, s);
            notify('¡Tiempo! Terminó tu sesión de examen.');
            setState({ ...s, running: false, accumulatedMs: 0, resumedAt: null, sessionStart: null });
        }
    }, [remaining, state.running, saveSession]);

    const start = () =>
        setState((s) => ({
            ...s,
            running: true,
            resumedAt: Date.now(),
            sessionStart: s.sessionStart ?? toLocalInput(new Date()),
        }));

    const pause = () => setState((s) => ({ ...s, running: false, accumulatedMs: elapsedMs, resumedAt: null }));

    const reset = () => setState((s) => ({ ...s, running: false, accumulatedMs: 0, resumedAt: null, sessionStart: null, phase: 'enfoque', cycles: 0 }));

    const finish = () => {
        // En Pomodoro solo cuenta el tiempo de enfoque; el descanso no se guarda.
        if (!(state.mode === 'pomodoro' && state.phase === 'descanso')) saveSession(elapsed, state);
        reset();
    };

    const setMode = (mode: StudyMode) => {
        if (elapsed > 0 && !confirm('Cambiar de modo reinicia el cronómetro actual. ¿Continuar?')) return;
        setState((s) => ({ ...s, mode, running: false, accumulatedMs: 0, resumedAt: null, sessionStart: null, phase: 'enfoque', cycles: 0 }));
    };

    const removeSession = (id: number) => {
        if (confirm('¿Eliminar esta sesión?')) router.delete(route('sessions.destroy', id), { preserveScroll: true, preserveState: true });
    };

    const idle = !state.running && elapsed === 0;
    const todayTotal = todaySessions.reduce((sum, s) => sum + s.duration_seconds, 0);
    const isBreak = state.mode === 'pomodoro' && state.phase === 'descanso';

    // Anillo SVG
    const R = 120;
    const C = 2 * Math.PI * R;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={state.running ? `${formatClock(remaining ?? elapsed)} · Cronómetro` : 'Cronómetro'} />
            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <PageHeader icon={Timer} title="Cronómetro de estudio" description="Mide tus bloques de estudio o ponte a prueba contra el reloj." />

                <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
                    <section className="card-soft flex flex-col items-center gap-5 p-4 md:p-6">
                        {/* Selector de modo */}
                        <div className="bg-muted grid w-full max-w-md grid-cols-3 rounded-lg p-1">
                            {(Object.keys(STUDY_MODES) as StudyMode[]).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => state.mode !== m && setMode(m)}
                                    className={cn(
                                        'rounded-md py-1.5 text-sm font-medium transition',
                                        state.mode === m ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {STUDY_MODES[m]}
                                </button>
                            ))}
                        </div>

                        {/* Configuración (solo antes de empezar) */}
                        {idle && state.mode === 'pomodoro' && (
                            <div className="flex flex-wrap justify-center gap-2">
                                {POMODORO_PRESETS.map((p) => (
                                    <Button
                                        key={p.label}
                                        size="sm"
                                        variant={state.focusMin === p.focus ? 'default' : 'outline'}
                                        onClick={() => setState((s) => ({ ...s, focusMin: p.focus, restMin: p.rest }))}
                                    >
                                        {p.label} min
                                    </Button>
                                ))}
                            </div>
                        )}
                        {idle && state.mode === 'examen' && (
                            <div className="flex flex-wrap justify-center gap-2">
                                {EXAM_PRESETS.map((m) => (
                                    <Button
                                        key={m}
                                        size="sm"
                                        variant={state.examMin === m ? 'default' : 'outline'}
                                        onClick={() => setState((s) => ({ ...s, examMin: m }))}
                                    >
                                        {m < 60 ? `${m} min` : `${m / 60} h`}
                                    </Button>
                                ))}
                            </div>
                        )}

                        {/* Reloj */}
                        <div className="relative aspect-square w-full max-w-[280px]">
                            <svg viewBox="0 0 280 280" className="size-full -rotate-90">
                                <circle cx="140" cy="140" r={R} fill="none" strokeWidth="14" className="stroke-muted" />
                                <circle
                                    cx="140"
                                    cy="140"
                                    r={R}
                                    fill="none"
                                    strokeWidth="14"
                                    strokeLinecap="round"
                                    strokeDasharray={C}
                                    strokeDashoffset={C * (1 - progress)}
                                    className={cn('transition-[stroke-dashoffset] duration-300', isBreak ? 'stroke-amber-500' : 'stroke-primary')}
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-muted-foreground flex items-center gap-1 text-sm font-medium">
                                    {isBreak && <Coffee className="size-4" />}
                                    {state.mode === 'pomodoro' ? (isBreak ? 'Descanso' : 'Enfoque') : state.mode === 'examen' ? 'Tiempo restante' : 'Tiempo de estudio'}
                                </span>
                                <span className="font-mono text-5xl font-semibold tabular-nums md:text-6xl">{formatClock(remaining ?? elapsed)}</span>
                                {state.mode === 'pomodoro' && (
                                    <span className="text-muted-foreground mt-1 text-xs">
                                        {state.cycles} {state.cycles === 1 ? 'bloque completado' : 'bloques completados'}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Materia */}
                        <div className="grid w-full max-w-sm gap-1.5">
                            <Label htmlFor="subject">¿Qué estás estudiando?</Label>
                            <Input
                                id="subject"
                                list="subjects"
                                value={state.subject}
                                onChange={(e) => setState((s) => ({ ...s, subject: e.target.value }))}
                                placeholder="Ej. Periodoncia"
                            />
                            <datalist id="subjects">
                                {subjects.map((s) => (
                                    <option key={s} value={s} />
                                ))}
                            </datalist>
                        </div>

                        {/* Controles */}
                        <div className="flex flex-wrap justify-center gap-2">
                            {state.running ? (
                                <Button size="lg" variant="secondary" onClick={pause}>
                                    <Pause className="size-4" /> Pausar
                                </Button>
                            ) : (
                                <Button size="lg" onClick={start}>
                                    <Play className="size-4" /> {idle ? 'Iniciar' : 'Reanudar'}
                                </Button>
                            )}
                            {!idle && (
                                <>
                                    <Button size="lg" variant="outline" onClick={finish}>
                                        <Flag className="size-4" /> Terminar y guardar
                                    </Button>
                                    <Button size="lg" variant="ghost" onClick={() => confirm('¿Descartar este tiempo sin guardarlo?') && reset()}>
                                        <RotateCcw className="size-4" /> Reiniciar
                                    </Button>
                                </>
                            )}
                        </div>

                        {state.mode === 'examen' && idle && (
                            <p className="text-muted-foreground max-w-md text-center text-sm">
                                Simula un examen: guarda el celular, cierra otras pestañas y resuelve tu guía o tus flashcards antes de que se acabe el tiempo.
                            </p>
                        )}
                    </section>

                    {/* Sesiones de hoy */}
                    <section className="card-soft p-4">
                        <div className="mb-3">
                            <h2 className="font-semibold">Hoy</h2>
                            <p className="text-muted-foreground text-sm">
                                Total: <span className="text-foreground font-medium">{formatDuration(todayTotal)}</span>
                            </p>
                        </div>
                        {todaySessions.length === 0 ? (
                            <p className="text-muted-foreground py-8 text-center text-sm">Aún no registras sesiones hoy. ¡Empieza tu primer bloque!</p>
                        ) : (
                            <ul className="divide-y">
                                {todaySessions.map((s) => (
                                    <li key={s.id} className="flex items-center gap-3 py-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{s.subject ?? 'Sin materia'}</p>
                                            <p className="text-muted-foreground text-xs">
                                                {formatTime(s.started_at)} · {STUDY_MODES[s.mode]}
                                            </p>
                                        </div>
                                        <span className="text-sm tabular-nums">{formatDuration(s.duration_seconds)}</span>
                                        <Button variant="ghost" size="icon" className="size-8" onClick={() => removeSession(s.id)} aria-label="Eliminar sesión">
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
