import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, Textarea } from '@/components/ui/textarea';
import { EVENT_TYPES, REMINDER_OPTIONS } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { CalendarEvent, EventType } from '@/types';
import { useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler, useEffect } from 'react';

type EventFormData = {
    title: string;
    type: EventType;
    starts_at: string;
    ends_at: string;
    location: string;
    notes: string;
    reminder_minutes: string;
    repeat_weeks: string;
};

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    event: CalendarEvent | null; // null = nuevo evento
    defaultStart: string;
}

const emptyForm = (start: string): EventFormData => {
    const [date, time = '08:00'] = start.split('T');
    const [h, m] = time.split(':').map(Number);
    const endHour = String(Math.min(h + 1, 23)).padStart(2, '0');
    return {
        title: '',
        type: 'clase',
        starts_at: start,
        ends_at: `${date}T${endHour}:${String(m).padStart(2, '0')}`,
        location: '',
        notes: '',
        reminder_minutes: '30',
        repeat_weeks: '0',
    };
};

export default function EventFormDialog({ open, onOpenChange, event, defaultStart }: Props) {
    const form = useForm<EventFormData>(emptyForm(defaultStart));

    // Rellena el formulario cada vez que se abre.
    useEffect(() => {
        if (!open) return;
        form.clearErrors();
        form.setData(
            event
                ? {
                      title: event.title,
                      type: event.type,
                      starts_at: event.starts_at,
                      ends_at: event.ends_at ?? '',
                      location: event.location ?? '',
                      notes: event.notes ?? '',
                      reminder_minutes: event.reminder_minutes === null ? '' : String(event.reminder_minutes),
                      repeat_weeks: '0',
                  }
                : emptyForm(defaultStart),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, event, defaultStart]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            ends_at: data.ends_at || null,
            reminder_minutes: data.reminder_minutes === '' ? null : Number(data.reminder_minutes),
            repeat_weeks: Number(data.repeat_weeks),
        }));
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };
        if (event) form.put(route('events.update', event.id), options);
        else form.post(route('events.store'), options);
    };

    const { data, setData, errors, processing } = form;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg">
                <DialogHeader>
                    <DialogTitle>{event ? 'Editar evento' : 'Nuevo evento'}</DialogTitle>
                    <DialogDescription>Clases, clínicas, exámenes o bloques de estudio.</DialogDescription>
                </DialogHeader>

                <form id="event-form" onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label>Tipo</Label>
                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(EVENT_TYPES) as EventType[]).map((type) => {
                                const meta = EVENT_TYPES[type];
                                return (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => setData('type', type)}
                                        className={cn(
                                            'flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition',
                                            data.type === type ? cn(meta.chip, 'border-transparent font-medium') : 'text-muted-foreground hover:bg-accent',
                                        )}
                                    >
                                        <meta.icon className="size-3.5" />
                                        {meta.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="title">Título</Label>
                        <Input
                            id="title"
                            required
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            placeholder={data.type === 'clinica' ? 'Ej. Clínica de Operatoria Dental' : 'Ej. Anatomía dental'}
                        />
                        <InputError message={errors.title} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="starts_at">Inicio</Label>
                            <Input
                                id="starts_at"
                                type="datetime-local"
                                required
                                value={data.starts_at}
                                onChange={(e) => setData('starts_at', e.target.value)}
                            />
                            <InputError message={errors.starts_at} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="ends_at">Fin</Label>
                            <Input id="ends_at" type="datetime-local" value={data.ends_at} onChange={(e) => setData('ends_at', e.target.value)} />
                            <InputError message={errors.ends_at} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="location">Lugar</Label>
                        <Input
                            id="location"
                            value={data.location}
                            onChange={(e) => setData('location', e.target.value)}
                            placeholder="Ej. Clínica 3, sillón 12"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="reminder">Recordatorio</Label>
                            <NativeSelect id="reminder" value={data.reminder_minutes} onChange={(e) => setData('reminder_minutes', e.target.value)}>
                                {REMINDER_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </div>
                        {!event && (
                            <div className="grid gap-2">
                                <Label htmlFor="repeat">Repetir cada semana</Label>
                                <NativeSelect id="repeat" value={data.repeat_weeks} onChange={(e) => setData('repeat_weeks', e.target.value)}>
                                    <option value="0">No repetir</option>
                                    {[3, 7, 11, 15].map((n) => (
                                        <option key={n} value={n}>
                                            Durante {n + 1} semanas
                                        </option>
                                    ))}
                                </NativeSelect>
                            </div>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="notes">Notas</Label>
                        <Textarea
                            id="notes"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            placeholder={data.type === 'clinica' ? 'Material a llevar, paciente, procedimiento…' : 'Temas, pendientes…'}
                        />
                    </div>
                </form>

                <DialogFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type="submit" form="event-form" disabled={processing}>
                        {processing && <LoaderCircle className="size-4 animate-spin" />}
                        {event ? 'Guardar cambios' : 'Crear evento'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
