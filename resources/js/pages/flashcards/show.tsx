import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { DECK_COLORS } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, Deck, Flashcard } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Brain, LoaderCircle, Pencil, Plus, Settings2, Trash2, X } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import DeckFormDialog from './deck-form-dialog';

function nextReview(card: Flashcard): string {
    if (!card.due_at) return 'Nueva';
    const due = new Date(card.due_at);
    const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
    if (days <= 0) return 'Pendiente';
    if (days === 1) return 'Mañana';
    return `En ${days} días`;
}

export default function DeckShow({ deck, cards }: { deck: Deck; cards: Flashcard[] }) {
    const [editingDeck, setEditingDeck] = useState(false);
    const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
    const color = DECK_COLORS[deck.color] ?? DECK_COLORS.teal;

    const form = useForm({ front: '', back: '' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Flashcards', href: '/flashcards' },
        { title: deck.name, href: route('decks.show', deck.id) },
    ];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setEditingCard(null);
                document.getElementById('front')?.focus();
            },
        };
        if (editingCard) form.put(route('flashcards.update', editingCard.id), options);
        else form.post(route('flashcards.store', deck.id), options);
    };

    const startEdit = (card: Flashcard) => {
        setEditingCard(card);
        form.setData({ front: card.front, back: card.back });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const cancelEdit = () => {
        setEditingCard(null);
        form.reset();
    };

    const removeCard = (card: Flashcard) => {
        if (confirm('¿Eliminar esta tarjeta?')) router.delete(route('flashcards.destroy', card.id), { preserveScroll: true });
    };

    const removeDeck = () => {
        if (confirm(`¿Eliminar el mazo "${deck.name}" y todas sus tarjetas?`)) router.delete(route('decks.destroy', deck.id));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={deck.name} />
            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                {/* Encabezado del mazo */}
                <div className={cn('flex flex-wrap items-end justify-between gap-3 rounded-xl bg-gradient-to-br p-5 text-white', color.card)}>
                    <div className="min-w-0">
                        <p className="text-xs font-medium tracking-wide uppercase opacity-80">{deck.subject || 'Sin materia'}</p>
                        <h1 className="truncate text-2xl font-semibold">{deck.name}</h1>
                        <p className="text-sm opacity-90">
                            {cards.length} tarjetas · {deck.due_count ?? 0} por repasar
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="secondary" size="icon" onClick={() => setEditingDeck(true)} aria-label="Editar mazo">
                            <Settings2 className="size-4" />
                        </Button>
                        <Button variant="secondary" size="icon" onClick={removeDeck} aria-label="Eliminar mazo">
                            <Trash2 className="size-4" />
                        </Button>
                        {(deck.due_count ?? 0) > 0 && (
                            <Button asChild variant="secondary">
                                <Link href={route('decks.review', deck.id)}>
                                    <Brain className="size-4" /> Repasar ahora
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
                    {/* Formulario de tarjeta */}
                    <form onSubmit={submit} className="card-soft grid h-fit gap-3 p-4 lg:sticky lg:top-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold">{editingCard ? 'Editar tarjeta' : 'Nueva tarjeta'}</h2>
                            {editingCard && (
                                <Button type="button" variant="ghost" size="icon" className="size-8" onClick={cancelEdit} aria-label="Cancelar edición">
                                    <X className="size-4" />
                                </Button>
                            )}
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="front">Pregunta (frente)</Label>
                            <Textarea
                                id="front"
                                required
                                value={form.data.front}
                                onChange={(e) => form.setData('front', e.target.value)}
                                placeholder="Ej. ¿Cuántas raíces tiene el primer molar superior?"
                            />
                            <InputError message={form.errors.front} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="back">Respuesta (reverso)</Label>
                            <Textarea
                                id="back"
                                required
                                value={form.data.back}
                                onChange={(e) => form.setData('back', e.target.value)}
                                placeholder="Ej. Tres: mesiovestibular, distovestibular y palatina."
                            />
                            <InputError message={form.errors.back} />
                        </div>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
                            {editingCard ? 'Guardar cambios' : 'Agregar tarjeta'}
                        </Button>
                    </form>

                    {/* Lista de tarjetas */}
                    <section className="grid h-fit gap-2">
                        {cards.length === 0 ? (
                            <p className="text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">
                                Este mazo está vacío. Escribe tu primera pregunta a la izquierda.
                            </p>
                        ) : (
                            cards.map((card) => (
                                <article
                                    key={card.id}
                                    className={cn('bg-card flex gap-3 rounded-lg border p-3', editingCard?.id === card.id && 'ring-primary ring-2')}
                                >
                                    <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-2 sm:gap-4">
                                        <p className="text-sm font-medium whitespace-pre-line">{card.front}</p>
                                        <p className="text-muted-foreground text-sm whitespace-pre-line">{card.back}</p>
                                    </div>
                                    <div className="flex shrink-0 flex-col items-end gap-1">
                                        <span className="text-muted-foreground text-[11px] whitespace-nowrap">{nextReview(card)}</span>
                                        <div className="flex">
                                            <Button variant="ghost" size="icon" className="size-7" onClick={() => startEdit(card)} aria-label="Editar">
                                                <Pencil className="size-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="size-7" onClick={() => removeCard(card)} aria-label="Eliminar">
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            ))
                        )}
                    </section>
                </div>
            </div>
            <DeckFormDialog open={editingDeck} onOpenChange={setEditingDeck} deck={deck} />
        </AppLayout>
    );
}
