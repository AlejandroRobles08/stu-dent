import { SpeakButton } from '@/components/speak-button';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { stopSpeaking } from '@/lib/speech';
import { DECK_COLORS } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, Deck, Flashcard } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, PartyPopper, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';

const RATINGS = [
    {
        value: 0,
        label: 'Otra vez',
        hint: '10 min',
        key: '1',
        className: 'border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-500/10',
    },
    {
        value: 1,
        label: 'Difícil',
        hint: 'pronto',
        key: '2',
        className: 'border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-500/40 dark:text-amber-300 dark:hover:bg-amber-500/10',
    },
    {
        value: 2,
        label: 'Bien',
        hint: 'normal',
        key: '3',
        className: 'border-teal-300 text-teal-700 hover:bg-teal-50 dark:border-teal-500/40 dark:text-teal-300 dark:hover:bg-teal-500/10',
    },
    {
        value: 3,
        label: 'Fácil',
        hint: 'más tarde',
        key: '4',
        className: 'border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-500/40 dark:text-sky-300 dark:hover:bg-sky-500/10',
    },
];

export default function Review({ deck, cards }: { deck: Deck; cards: Flashcard[] }) {
    // Cola local: "Otra vez" devuelve la tarjeta al final de la sesión.
    const [queue, setQueue] = useState(cards);
    const [flipped, setFlipped] = useState(false);
    const [reviewed, setReviewed] = useState(0);
    const [correct, setCorrect] = useState(0);
    const color = DECK_COLORS[deck.color] ?? DECK_COLORS.teal;
    const card = queue[0];

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Flashcards', href: '/flashcards' },
        { title: deck.name, href: route('decks.show', deck.id) },
        { title: 'Repaso', href: route('decks.review', deck.id) },
    ];

    const rate = (rating: number) => {
        if (!card) return;
        router.post(route('flashcards.rate', card.id), { rating }, { preserveState: true, preserveScroll: true, only: ['flash'] });
        setReviewed((n) => n + 1);
        if (rating >= 2) setCorrect((n) => n + 1);
        setQueue((q) => (rating === 0 ? [...q.slice(1), q[0]] : q.slice(1)));
        setFlipped(false);
    };

    // La voz se detiene al voltear, cambiar de tarjeta o salir del repaso.
    useEffect(() => stopSpeaking, [card?.id, flipped]);

    // Atajos de teclado: espacio para voltear, 1-4 para calificar.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!card) return;
            if (e.code === 'Space') {
                e.preventDefault();
                setFlipped((f) => !f);
            } else if (flipped) {
                const r = RATINGS.find((x) => x.key === e.key);
                if (r) rate(r.value);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Repaso · ${deck.name}`} />
            <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex items-center justify-between gap-2">
                    <Button asChild variant="ghost" size="sm">
                        <Link href={route('decks.show', deck.id)}>
                            <ArrowLeft className="size-4" /> {deck.name}
                        </Link>
                    </Button>
                    <span className="text-muted-foreground text-sm">{queue.length} restantes</span>
                </div>

                {/* Barra de progreso */}
                <div className="bg-muted h-2 overflow-hidden rounded-full">
                    <div
                        className="bg-primary h-full transition-all"
                        style={{ width: `${reviewed + queue.length ? (reviewed / (reviewed + queue.length)) * 100 : 100}%` }}
                    />
                </div>

                {card ? (
                    <>
                        <div className="relative flex flex-1 flex-col">
                            <SpeakButton
                                id={`card-${card.id}-${flipped ? 'back' : 'front'}`}
                                text={flipped ? card.back : card.front}
                                label={flipped ? 'Escuchar respuesta' : 'Escuchar pregunta'}
                                className={cn(
                                    'absolute top-4 right-4 z-10 px-2.5 py-1 text-xs font-semibold',
                                    flipped ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-surface-low text-foreground hover:bg-secondary',
                                )}
                            />
                            <button
                                type="button"
                                onClick={() => setFlipped((f) => !f)}
                                className="group min-h-72 flex-1 [perspective:1200px] md:min-h-80"
                                aria-label={flipped ? 'Ver pregunta' : 'Ver respuesta'}
                            >
                                <div
                                    className={cn(
                                        'relative size-full min-h-72 transition-transform duration-500 [transform-style:preserve-3d] md:min-h-80',
                                        flipped && '[transform:rotateY(180deg)]',
                                    )}
                                >
                                    <div className="bg-card absolute inset-0 flex flex-col rounded-2xl border p-6 shadow-sm [backface-visibility:hidden]">
                                        <span className={cn('text-xs font-semibold tracking-wide uppercase', color.text)}>Pregunta</span>
                                        <p className="flex flex-1 items-center justify-center text-center text-xl font-medium whitespace-pre-line md:text-2xl">
                                            {card.front}
                                        </p>
                                        <span className="text-muted-foreground text-xs">Toca para ver la respuesta</span>
                                    </div>
                                    <div
                                        className={cn(
                                            'absolute inset-0 flex [transform:rotateY(180deg)] flex-col rounded-2xl bg-gradient-to-br p-6 text-white shadow-sm [backface-visibility:hidden]',
                                            color.card,
                                        )}
                                    >
                                        <span className="text-xs font-semibold tracking-wide uppercase opacity-80">Respuesta</span>
                                        <p className="flex flex-1 items-center justify-center text-center text-lg whitespace-pre-line md:text-xl">
                                            {card.back}
                                        </p>
                                        <span className="text-xs opacity-80">¿Qué tan bien la recordaste?</span>
                                    </div>
                                </div>
                            </button>
                        </div>

                        {flipped ? (
                            <div className="grid grid-cols-4 gap-2">
                                {RATINGS.map((r) => (
                                    <button
                                        key={r.value}
                                        type="button"
                                        onClick={() => rate(r.value)}
                                        className={cn(
                                            'flex flex-col items-center rounded-lg border-2 py-2 text-sm font-semibold transition',
                                            r.className,
                                        )}
                                    >
                                        {r.label}
                                        <span className="text-[11px] font-normal opacity-75">{r.hint}</span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <Button size="lg" onClick={() => setFlipped(true)}>
                                Mostrar respuesta
                            </Button>
                        )}
                        <p className="text-muted-foreground hidden text-center text-xs md:block">Atajos: Espacio para voltear · 1-4 para calificar</p>
                    </>
                ) : (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl border p-10 text-center">
                        <PartyPopper className="text-primary size-12" />
                        <div>
                            <h2 className="text-xl font-semibold">{reviewed > 0 ? '¡Repaso terminado!' : 'No hay tarjetas pendientes'}</h2>
                            <p className="text-muted-foreground text-sm">
                                {reviewed > 0
                                    ? `Repasaste ${reviewed} ${reviewed === 1 ? 'tarjeta' : 'tarjetas'} · ${Math.round((correct / reviewed) * 100)}% calificadas como Bien o Fácil.`
                                    : 'Vuelve más tarde: la repetición espaciada te avisará cuándo repasar.'}
                            </p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button asChild variant="outline">
                                <Link href={route('decks.show', deck.id)}>Volver al mazo</Link>
                            </Button>
                            <Button asChild>
                                <Link href={route('decks.review', deck.id)}>
                                    <RotateCcw className="size-4" /> Revisar de nuevo
                                </Link>
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
