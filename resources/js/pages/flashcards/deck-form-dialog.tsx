import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DECK_COLORS } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { Deck, DeckColor } from '@/types';
import { useForm } from '@inertiajs/react';
import { Check, LoaderCircle } from 'lucide-react';
import { FormEventHandler, useEffect } from 'react';

type DeckForm = { name: string; subject: string; color: DeckColor };

export default function DeckFormDialog({ open, onOpenChange, deck }: { open: boolean; onOpenChange: (o: boolean) => void; deck?: Deck }) {
    const { data, setData, post, put, processing, errors, clearErrors } = useForm<DeckForm>({ name: '', subject: '', color: 'teal' });

    useEffect(() => {
        if (!open) return;
        clearErrors();
        setData({ name: deck?.name ?? '', subject: deck?.subject ?? '', color: deck?.color ?? 'teal' });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, deck]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };
        if (deck) put(route('decks.update', deck.id), options);
        else post(route('decks.store'), options);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[calc(100%-1.5rem)] rounded-lg">
                <DialogHeader>
                    <DialogTitle>{deck ? 'Editar mazo' : 'Nuevo mazo'}</DialogTitle>
                </DialogHeader>
                <form id="deck-form" onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="deck-name">Nombre</Label>
                        <Input
                            id="deck-name"
                            required
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Ej. Nomenclatura dental"
                        />
                        <InputError message={errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="deck-subject">Materia</Label>
                        <Input id="deck-subject" value={data.subject} onChange={(e) => setData('subject', e.target.value)} placeholder="Ej. Anatomía" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Color</Label>
                        <div className="flex gap-2">
                            {(Object.keys(DECK_COLORS) as DeckColor[]).map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    aria-label={c}
                                    onClick={() => setData('color', c)}
                                    className={cn('flex size-8 items-center justify-center rounded-full text-white', DECK_COLORS[c].swatch)}
                                >
                                    {data.color === c && <Check className="size-4" />}
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type="submit" form="deck-form" disabled={processing}>
                        {processing && <LoaderCircle className="size-4 animate-spin" />}
                        {deck ? 'Guardar' : 'Crear mazo'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
