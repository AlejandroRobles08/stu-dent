import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { BellRing, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface ToastMessage {
    id: number;
    text: string;
    kind?: 'success' | 'reminder';
}

let pushToast: (text: string, kind?: ToastMessage['kind']) => void = () => {};

/** Muestra un aviso desde cualquier parte de la app. */
export function toast(text: string, kind: ToastMessage['kind'] = 'success') {
    pushToast(text, kind);
}

/** Contenedor de avisos. También muestra los mensajes flash que manda Laravel. */
export function FlashToaster() {
    const { flash } = usePage<SharedData>().props;
    const [messages, setMessages] = useState<ToastMessage[]>([]);

    useEffect(() => {
        pushToast = (text, kind = 'success') => {
            const id = Date.now() + Math.random();
            setMessages((prev) => [...prev, { id, text, kind }]);
            setTimeout(() => setMessages((prev) => prev.filter((m) => m.id !== id)), kind === 'reminder' ? 12000 : 3500);
        };
    }, []);

    useEffect(() => {
        if (flash?.success) toast(flash.success);
    }, [flash]);

    return (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4 md:top-auto md:right-4 md:bottom-4 md:left-auto md:items-end">
            {messages.map((m) => (
                <div
                    key={m.id}
                    role="status"
                    className="bg-card text-card-foreground animate-in fade-in slide-in-from-top-2 md:slide-in-from-bottom-2 pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border p-3 text-sm shadow-lg"
                >
                    {m.kind === 'reminder' ? (
                        <BellRing className="mt-0.5 size-4 shrink-0 text-amber-500" />
                    ) : (
                        <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" />
                    )}
                    <p className="flex-1">{m.text}</p>
                    <button
                        type="button"
                        aria-label="Cerrar aviso"
                        onClick={() => setMessages((prev) => prev.filter((x) => x.id !== m.id))}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}
