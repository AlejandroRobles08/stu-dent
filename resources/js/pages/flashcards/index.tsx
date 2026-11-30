import PageHeader from '@/components/page-header';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { DECK_COLORS } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, Deck } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Brain, Layers, Plus } from 'lucide-react';
import { useState } from 'react';
import DeckFormDialog from './deck-form-dialog';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Flashcards', href: '/flashcards' }];

export default function DecksIndex({ decks }: { decks: Deck[] }) {
    const [open, setOpen] = useState(false);
    const totalDue = decks.reduce((sum, d) => sum + (d.due_count ?? 0), 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Flashcards" />
            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <PageHeader
                    title="Flashcards"
                    icon={Layers}
                    iconClassName="bg-tertiary text-tertiary-foreground"
                    description={
                        totalDue > 0
                            ? `Tienes ${totalDue} ${totalDue === 1 ? 'tarjeta pendiente' : 'tarjetas pendientes'} de repaso.`
                            : 'Repetición espaciada: repasa cada tarjeta justo antes de olvidarla.'
                    }
                    actions={
                        <Button onClick={() => setOpen(true)}>
                            <Plus className="size-4" /> Nuevo mazo
                        </Button>
                    }
                />

                {decks.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center">
                        <Layers className="text-muted-foreground size-10" />
                        <div>
                            <p className="font-medium">Aún no tienes mazos</p>
                            <p className="text-muted-foreground text-sm">Crea uno por materia: Anatomía, Farmacología, Endodoncia…</p>
                        </div>
                        <Button onClick={() => setOpen(true)}>
                            <Plus className="size-4" /> Crear mi primer mazo
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {decks.map((deck) => {
                            const color = DECK_COLORS[deck.color] ?? DECK_COLORS.teal;
                            return (
                                <div key={deck.id} className="card-soft overflow-hidden">
                                    <Link href={route('decks.show', deck.id)} className="block">
                                        <div className={cn('bg-gradient-to-br p-4 text-white', color.card)}>
                                            <p className="text-xs font-medium tracking-wide uppercase opacity-80">{deck.subject || 'Sin materia'}</p>
                                            <p className="mt-1 truncate text-lg font-semibold">{deck.name}</p>
                                        </div>
                                    </Link>
                                    <div className="flex items-center justify-between gap-2 p-4">
                                        <div className="text-sm">
                                            <p>
                                                <span className="font-semibold">{deck.flashcards_count}</span> tarjetas
                                            </p>
                                            <p className={cn('text-xs', deck.due_count ? color.text : 'text-muted-foreground')}>
                                                {deck.due_count ? `${deck.due_count} por repasar` : 'Al día ✓'}
                                            </p>
                                        </div>
                                        {deck.due_count ? (
                                            <Button asChild size="sm">
                                                <Link href={route('decks.review', deck.id)}>
                                                    <Brain className="size-4" /> Repasar
                                                </Link>
                                            </Button>
                                        ) : (
                                            <Button asChild size="sm" variant="outline">
                                                <Link href={route('decks.show', deck.id)}>Abrir</Link>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            <DeckFormDialog open={open} onOpenChange={setOpen} />
        </AppLayout>
    );
}
