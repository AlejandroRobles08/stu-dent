import { speak, useSpeech } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { LoaderCircle, Square, Volume2 } from 'lucide-react';
import { type MouseEvent } from 'react';

interface Props {
    id: string;
    text: string;
    label?: string;
    className?: string;
}

/** Botón "Reproducir" con la voz del Dr. Molaris. Si ya está sonando, lo detiene. */
export function SpeakButton({ id, text, label, className }: Props) {
    const { id: current, status, error, errorId } = useSpeech();
    const active = current === id;
    const loading = active && status === 'loading';
    const playing = active && status === 'playing';

    const onClick = (e: MouseEvent) => {
        e.stopPropagation();
        speak(id, text);
    };

    const Icon = loading ? LoaderCircle : playing ? Square : Volume2;
    const title = playing ? 'Detener' : 'Escuchar';

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <button
                type="button"
                data-speak-id={id}
                onClick={onClick}
                aria-label={label ? `${title}: ${label}` : title}
                title={title}
                className={cn('inline-flex items-center gap-1.5 rounded-full transition', className)}
            >
                <Icon className={cn('size-3.5', loading && 'animate-spin', playing && 'fill-current')} />
                {label && <span>{playing ? 'Detener' : label}</span>}
            </button>
            {errorId === id && error && <span className="text-destructive text-xs">{error}</span>}
        </span>
    );
}
