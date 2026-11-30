import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';

type Step = { label: string; seconds: number; scale: number };

const TECHNIQUES: { id: string; name: string; description: string; steps: Step[] }[] = [
    {
        id: 'cuadrada',
        name: 'Respiración cuadrada',
        description: '4-4-4-4 · Calma rápida antes de un examen o una clínica.',
        steps: [
            { label: 'Inhala', seconds: 4, scale: 1 },
            { label: 'Sostén', seconds: 4, scale: 1 },
            { label: 'Exhala', seconds: 4, scale: 0.55 },
            { label: 'Sostén', seconds: 4, scale: 0.55 },
        ],
    },
    {
        id: '478',
        name: 'Respiración 4-7-8',
        description: 'Ayuda a relajarte y conciliar el sueño.',
        steps: [
            { label: 'Inhala', seconds: 4, scale: 1 },
            { label: 'Sostén', seconds: 7, scale: 1 },
            { label: 'Exhala', seconds: 8, scale: 0.55 },
        ],
    },
    {
        id: 'coherente',
        name: 'Respiración coherente',
        description: '5-5 · Ritmo suave para bajar el estrés mientras estudias.',
        steps: [
            { label: 'Inhala', seconds: 5, scale: 1 },
            { label: 'Exhala', seconds: 5, scale: 0.55 },
        ],
    },
];

export default function BreathingExercise() {
    const [techniqueId, setTechniqueId] = useState(TECHNIQUES[0].id);
    const [running, setRunning] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState(TECHNIQUES[0].steps[0].seconds);
    const [cycles, setCycles] = useState(0);

    const technique = TECHNIQUES.find((t) => t.id === techniqueId)!;
    const step = technique.steps[stepIndex];

    useEffect(() => {
        if (!running) return;
        const id = window.setTimeout(() => {
            if (secondsLeft > 1) {
                setSecondsLeft((s) => s - 1);
                return;
            }
            const next = (stepIndex + 1) % technique.steps.length;
            if (next === 0) setCycles((c) => c + 1);
            setStepIndex(next);
            setSecondsLeft(technique.steps[next].seconds);
        }, 1000);
        return () => clearTimeout(id);
    }, [running, secondsLeft, stepIndex, technique]);

    const select = (id: string) => {
        const t = TECHNIQUES.find((x) => x.id === id)!;
        setTechniqueId(id);
        setRunning(false);
        setStepIndex(0);
        setSecondsLeft(t.steps[0].seconds);
        setCycles(0);
    };

    // Al iniciar, el círculo parte de pequeño para que la primera inhalación se vea crecer.
    const scale = running ? step.scale : 0.55;

    return (
        <section className="card-soft grid gap-5 p-4 md:grid-cols-[1fr_auto] md:p-6">
            <div className="grid content-start gap-3">
                <div>
                    <h2 className="font-semibold">Respiración guiada</h2>
                    <p className="text-muted-foreground text-sm">Sigue el círculo: crece al inhalar y se encoge al exhalar.</p>
                </div>
                <div className="grid gap-2">
                    {TECHNIQUES.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => select(t.id)}
                            className={cn(
                                'rounded-lg border p-3 text-left transition',
                                techniqueId === t.id ? 'border-primary bg-accent' : 'hover:bg-accent/50',
                            )}
                        >
                            <p className="text-sm font-medium">{t.name}</p>
                            <p className="text-muted-foreground text-xs">{t.description}</p>
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-4 md:w-72">
                <div className="relative flex size-56 items-center justify-center">
                    <div className="bg-primary/10 absolute inset-0 rounded-full" />
                    <div
                        className="bg-primary/80 absolute inset-0 rounded-full shadow-lg ease-in-out"
                        style={{
                            transform: `scale(${scale})`,
                            transitionProperty: 'transform',
                            transitionDuration: running && step.label !== 'Sostén' ? `${step.seconds}s` : '0.6s',
                        }}
                    />
                    <div className="text-primary-foreground relative text-center">
                        <p className="text-lg font-semibold">{running ? step.label : 'Listo'}</p>
                        {running && <p className="text-3xl font-bold tabular-nums">{secondsLeft}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Button onClick={() => setRunning((r) => !r)}>
                        {running ? <Pause className="size-4" /> : <Play className="size-4" />}
                        {running ? 'Pausar' : 'Comenzar'}
                    </Button>
                    <span className="text-muted-foreground text-sm">{cycles} ciclos</span>
                </div>
            </div>
        </section>
    );
}
