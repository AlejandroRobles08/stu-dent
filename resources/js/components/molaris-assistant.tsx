import { MolarisAvatar } from '@/components/molaris';
import { SpeakButton } from '@/components/speak-button';
import { autoSpeak, stopSpeaking } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { type AssistantContext, type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import {
    CalendarPlus,
    FileText,
    Folder,
    FolderOpen,
    HeartPulse,
    Layers,
    LoaderCircle,
    MessageCircleQuestion,
    RotateCcw,
    SendHorizontal,
    Sparkles,
    X,
} from 'lucide-react';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

/* ---------- Tipos ---------- */

interface AssistantAction {
    type: 'evento' | 'flashcards';
    label: string;
    url: string;
}

interface ChatMessage {
    id?: number;
    context?: AssistantContext | null;
    role: 'user' | 'assistant';
    content: string;
    actions?: AssistantAction[];
    error?: boolean;
}

const SUGGESTIONS = [
    'Explícame la clasificación de cavidades de Black',
    'Crea 5 flashcards de anestésicos locales',
    'Agenda mi clínica de mañana a las 9 am',
    'Me siento muy estresado por mi examen',
];

/** Abre el chat desde cualquier parte de la app, opcionalmente con una pregunta. */
export function openMolaris(prompt?: string, context?: AssistantContext) {
    window.dispatchEvent(new CustomEvent('molaris:open', { detail: { prompt, context } }));
}

/* ---------- Markdown mínimo (negritas, listas, saltos de línea) sin HTML inyectado ---------- */

function inline(text: string): ReactNode[] {
    return text
        .split(/(\*\*[^*]+\*\*)/g)
        .map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

function RichText({ text }: { text: string }) {
    const blocks: ReactNode[] = [];
    let list: { ordered: boolean; items: string[] } | null = null;

    const flush = () => {
        if (!list) return;
        const Tag = list.ordered ? 'ol' : 'ul';
        blocks.push(
            <Tag key={blocks.length} className={cn('my-1 grid gap-0.5 pl-5', list.ordered ? 'list-decimal' : 'list-disc')}>
                {list.items.map((item, i) => (
                    <li key={i}>{inline(item)}</li>
                ))}
            </Tag>,
        );
        list = null;
    };

    for (const raw of text.split('\n')) {
        const line = raw.trimEnd();
        const bullet = line.match(/^\s*[-*•]\s+(.*)/);
        const numbered = line.match(/^\s*\d+[.)]\s+(.*)/);
        if (bullet || numbered) {
            const ordered = !!numbered;
            if (list && list.ordered !== ordered) flush();
            list ??= { ordered, items: [] };
            list.items.push((bullet ?? numbered)![1]);
            continue;
        }
        flush();
        if (line.trim() === '') continue;
        const heading = line.match(/^#{1,4}\s+(.*)/);
        blocks.push(
            <p key={blocks.length} className={cn(heading && 'font-semibold')}>
                {inline(heading ? heading[1] : line)}
            </p>,
        );
    }
    flush();
    return <div className="grid gap-1.5">{blocks}</div>;
}

/* ---------- Peticiones ---------- */

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

/* ---------- Carpeta o archivo compartido ---------- */

function ContextChip({ context, onRemove }: { context: AssistantContext; onRemove?: () => void }) {
    const Icon = context.type === 'folder' ? Folder : FileText;
    return (
        <span className="bg-tertiary-soft text-foreground inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium">
            <Icon className="size-3.5 shrink-0" />
            <span className="truncate">{context.name}</span>
            {onRemove && (
                <button type="button" onClick={onRemove} className="hover:text-destructive -mr-1 rounded-full p-0.5" aria-label="Dejar de compartir">
                    <X className="size-3" />
                </button>
            )}
        </span>
    );
}

/* ---------- Presentación al iniciar sesión ---------- */

const CAPABILITIES = [
    { icon: MessageCircleQuestion, text: 'Resolver tus dudas de la carrera: anatomía, operatoria, endodoncia, farmacología y más.' },
    { icon: Layers, text: 'Crear flashcards para que repases con repetición espaciada.' },
    { icon: CalendarPlus, text: 'Agendar tus clases, clínicas y exámenes en el calendario, con recordatorio.' },
    { icon: FolderOpen, text: 'Leer tus documentos y apuntes para resumirlos o explicártelos.' },
    { icon: HeartPulse, text: 'Escucharte cuando el estrés te gane y darte ideas para recuperar la calma.' },
];

function introSpeech(salutation: string) {
    return (
        `¡Hola, ${salutation}! Soy el Doctor Molaris, tu asistente virtual en stu-dent. ` +
        'Puedo resolver tus dudas de la carrera, crear flashcards para que repases, agendar tus clases, clínicas y exámenes, ' +
        'leer tus documentos para resumirlos, y escucharte cuando te sientas estresado. ' +
        'Cuando me necesites, búscame en la esquina de la pantalla.'
    );
}

function MolarisIntro({ salutation, onChat, onClose }: { salutation: string; onChat: () => void; onClose: () => void }) {
    // La presentación se escucha sola (solo aquí; en el resto de la app la voz la inicia el usuario).
    useEffect(() => {
        const t = setTimeout(() => autoSpeak('molaris-intro', introSpeech(salutation)), 700);
        return () => clearTimeout(t);
    }, [salutation]);

    return (
        <section
            role="dialog"
            aria-labelledby="molaris-intro-title"
            className="bg-card animate-in fade-in slide-in-from-bottom-4 fixed inset-x-4 bottom-40 z-50 max-h-[calc(100dvh-12rem)] overflow-y-auto rounded-2xl border shadow-2xl duration-300 sm:inset-x-auto sm:right-6 sm:bottom-28 sm:w-[380px]"
        >
            <header className="from-primary-soft to-tertiary-soft relative flex items-center gap-3 bg-gradient-to-r p-4">
                <MolarisAvatar className="ring-background size-14 shrink-0 ring-2" />
                <div className="min-w-0">
                    <p id="molaris-intro-title" className="text-lg leading-tight font-bold">
                        ¡Hola, {salutation}! 👋
                    </p>
                    <p className="text-muted-foreground text-sm">Soy el Dr. Molaris, tu asistente virtual 🦷</p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="text-muted-foreground hover:bg-background/60 hover:text-foreground absolute top-2 right-2 rounded-full p-1.5"
                    aria-label="Cerrar presentación"
                >
                    <X className="size-4" />
                </button>
            </header>

            <div className="grid gap-3 p-4">
                <p className="text-sm">Estoy aquí para acompañarte en la carrera. Esto es lo que puedo hacer por ti:</p>
                <ul className="grid gap-2.5">
                    {CAPABILITIES.map(({ icon: Icon, text }) => (
                        <li key={text} className="flex items-start gap-2.5 text-sm">
                            <span className="bg-primary-soft text-primary mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg">
                                <Icon className="size-4" />
                            </span>
                            <span className="leading-snug">{text}</span>
                        </li>
                    ))}
                </ul>
                <p className="text-muted-foreground text-xs">Cuando me necesites, búscame aquí en la esquina. 👇</p>

                <SpeakButton
                    id="molaris-intro"
                    text={introSpeech(salutation)}
                    label="Escuchar mi presentación"
                    className="text-primary hover:bg-primary-soft w-fit px-2 py-1 text-xs font-semibold"
                />

                <div className="flex gap-2 pt-1">
                    <button
                        type="button"
                        onClick={onClose}
                        className="hover:bg-secondary flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition"
                    >
                        Ahora no
                    </button>
                    <button
                        type="button"
                        onClick={onChat}
                        className="bg-primary text-primary-foreground flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition hover:opacity-90"
                    >
                        ¡Platiquemos!
                    </button>
                </div>
            </div>
        </section>
    );
}

/* ---------- Componente ---------- */

export function MolarisAssistant() {
    const { auth, molarisIntro } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    // Presentación justo después de iniciar sesión (el servidor la marca una sola vez por login).
    const [showIntro, setShowIntro] = useState(() => !!molarisIntro);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    // Carpeta o archivo de Documentos que acompaña los mensajes mientras esté activo.
    const [context, setContext] = useState<AssistantContext | null>(null);
    const [showHint, setShowHint] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Historial guardado en la cuenta: se carga la primera vez que se abre el chat.
    useEffect(() => {
        if (!open || loaded) return;
        fetch(route('assistant.history'), { headers: { Accept: 'application/json' } })
            .then((res) => (res.ok ? res.json() : Promise.reject()))
            .then((data) => setMessages((prev) => [...(data.messages ?? []), ...prev]))
            .catch(() => {
                /* si falla, se empieza con el chat vacío */
            })
            .finally(() => setLoaded(true));
        // Limpia el historial que versiones anteriores guardaban en el navegador.
        try {
            localStorage.removeItem(`stu-dent:molaris:${auth.user.id}`);
        } catch {
            /* ignorar */
        }
    }, [open, loaded, auth.user.id]);

    // Al cerrar el chat se detiene la voz.
    useEffect(() => {
        if (!open) stopSpeaking();
    }, [open]);

    // Burbuja de bienvenida la primera vez que se ve el asistente (si no está la presentación).
    useEffect(() => {
        if (showIntro) return;
        try {
            if (!localStorage.getItem('stu-dent:molaris-hint')) {
                const t = setTimeout(() => setShowHint(true), 1500);
                return () => clearTimeout(t);
            }
        } catch {
            /* ignorar */
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, sending, open]);

    useEffect(() => {
        if (open) setTimeout(() => inputRef.current?.focus(), 50);
    }, [open]);

    const send = async (text: string) => {
        const content = text.trim();
        if (!content || sending) return;

        setMessages((prev) => [...prev, { role: 'user', content, context }]);
        setInput('');
        setSending(true);

        try {
            const res = await fetch(route('assistant.chat'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
                body: JSON.stringify({ message: content, context: context ? { type: context.type, id: context.id } : null }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || 'No pude responder en este momento.');

            setMessages((prev) => [...prev, { id: data.id, role: 'assistant', content: data.reply, actions: data.actions }]);
            // Si el asistente creó algo, refresca los datos de la página actual.
            if (data.actions?.length) router.reload();
        } catch (e) {
            setMessages((prev) => [...prev, { role: 'assistant', content: (e as Error).message, error: true }]);
        } finally {
            setSending(false);
        }
    };

    // Permite abrir el chat desde otros componentes (p. ej. el panel de Inicio).
    useEffect(() => {
        const onOpen = (e: Event) => {
            setOpen(true);
            const detail = (e as CustomEvent<{ prompt?: string; context?: AssistantContext }>).detail;
            if (detail?.prompt) setInput(detail.prompt);
            if (detail?.context) setContext(detail.context);
        };
        window.addEventListener('molaris:open', onOpen);
        return () => window.removeEventListener('molaris:open', onOpen);
    }, []);

    const markHintSeen = () => {
        try {
            localStorage.setItem('stu-dent:molaris-hint', '1');
        } catch {
            /* ignorar */
        }
    };

    const closeIntro = () => {
        stopSpeaking();
        setShowIntro(false);
        markHintSeen();
    };

    const startChatFromIntro = () => {
        closeIntro();
        setOpen(true);
    };

    const toggle = () => {
        setOpen((o) => !o);
        setShowHint(false);
        setShowIntro(false);
        try {
            localStorage.setItem('stu-dent:molaris-hint', '1');
        } catch {
            /* ignorar */
        }
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        send(input);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send(input);
        }
    };

    const reset = () => {
        if (messages.length > 0 && !confirm('¿Empezar una conversación nueva? Se borrará el historial guardado.')) return;
        stopSpeaking();
        setMessages([]);
        setContext(null);
        fetch(route('assistant.clear'), {
            method: 'DELETE',
            headers: { Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
        }).catch(() => {
            /* ignorar */
        });
    };

    return (
        <>
            {/* Panel de chat: pantalla completa en celular, ventana flotante desde tablet */}
            {open && (
                <section
                    role="dialog"
                    aria-label="Chat con el Dr. Molaris"
                    className="bg-background animate-in fade-in slide-in-from-bottom-4 fixed inset-0 z-50 flex flex-col duration-200 sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(620px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:shadow-2xl"
                >
                    <header className="from-primary-soft to-tertiary-soft flex items-center gap-3 border-b bg-gradient-to-r px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:rounded-t-2xl">
                        <MolarisAvatar className="ring-background size-10 ring-2" />
                        <div className="min-w-0 flex-1">
                            <p className="leading-tight font-bold">Dr. Molaris</p>
                            <p className="text-muted-foreground flex items-center gap-1 text-xs">
                                <span className="size-1.5 rounded-full bg-emerald-500" /> Tu mentor de estudio · IA
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={reset}
                            className="text-muted-foreground hover:bg-background/60 hover:text-foreground rounded-full p-2"
                            aria-label="Nueva conversación"
                            title="Nueva conversación"
                        >
                            <RotateCcw className="size-4" />
                        </button>
                        <button
                            type="button"
                            onClick={toggle}
                            className="text-muted-foreground hover:bg-background/60 hover:text-foreground rounded-full p-2"
                            aria-label="Cerrar chat"
                        >
                            <X className="size-5" />
                        </button>
                    </header>

                    <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
                        {!loaded && (
                            <div className="text-muted-foreground flex justify-center pt-8">
                                <LoaderCircle className="size-5 animate-spin" />
                            </div>
                        )}

                        {loaded && messages.length === 0 && (
                            <div className="flex flex-col items-center gap-3 pt-4 text-center">
                                <MolarisAvatar className="size-20" />
                                <div>
                                    <p className="font-semibold">¡Hola, {auth.user.salutation}! 👋</p>
                                    <p className="text-muted-foreground text-sm">
                                        Pregúntame dudas de la carrera, pídeme flashcards o que agende tus clases y clínicas.
                                    </p>
                                </div>
                                <div className="grid w-full gap-2">
                                    {SUGGESTIONS.map((s) => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => send(s)}
                                            className="bg-surface-low hover:bg-secondary rounded-xl px-3 py-2 text-left text-sm transition"
                                        >
                                            <Sparkles className="text-tertiary mr-1.5 inline size-3.5" />
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {messages.map((m, i) =>
                            m.role === 'user' ? (
                                <div key={i} className="flex flex-col items-end gap-1">
                                    {m.context && <ContextChip context={m.context} />}
                                    <p className="bg-primary text-primary-foreground max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-sm whitespace-pre-line">
                                        {m.content}
                                    </p>
                                </div>
                            ) : (
                                <div key={i} className="flex items-end gap-2">
                                    <MolarisAvatar className="size-7" />
                                    <div className="grid max-w-[85%] gap-2">
                                        <div
                                            className={cn(
                                                'rounded-2xl rounded-bl-md px-3.5 py-2 text-sm leading-relaxed',
                                                m.error ? 'bg-destructive/10 text-destructive' : 'bg-surface-low',
                                            )}
                                        >
                                            <RichText text={m.content} />
                                        </div>
                                        {!m.error && (
                                            <SpeakButton
                                                id={`molaris-${m.id ?? i}`}
                                                text={m.content}
                                                label="Reproducir"
                                                className="text-muted-foreground hover:bg-surface-low hover:text-foreground w-fit px-2 py-0.5 text-xs font-medium"
                                            />
                                        )}
                                        {m.actions?.map((a, j) => (
                                            <Link
                                                key={j}
                                                href={a.url}
                                                className="bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition"
                                            >
                                                {a.type === 'evento' ? <CalendarPlus className="size-3.5" /> : <Layers className="size-3.5" />}
                                                {a.label}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            ),
                        )}

                        {sending && (
                            <div className="flex items-end gap-2">
                                <MolarisAvatar className="size-7" />
                                <div
                                    className="bg-surface-low flex gap-1 rounded-2xl rounded-bl-md px-4 py-3"
                                    aria-label="El Dr. Molaris está escribiendo"
                                >
                                    {[0, 150, 300].map((d) => (
                                        <span
                                            key={d}
                                            className="bg-muted-foreground size-1.5 animate-bounce rounded-full"
                                            style={{ animationDelay: `${d}ms` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {context && (
                        <div className="flex items-center gap-2 border-t px-3 pt-2 text-xs">
                            <span className="text-muted-foreground">Leyendo:</span>
                            <ContextChip context={context} onRemove={() => setContext(null)} />
                        </div>
                    )}
                    <form
                        onSubmit={onSubmit}
                        className={cn('flex items-end gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]', !context && 'border-t')}
                    >
                        <textarea
                            ref={inputRef}
                            rows={1}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={onKeyDown}
                            placeholder="Escribe tu pregunta…"
                            maxLength={2000}
                            className="border-input bg-background focus-visible:ring-ring max-h-32 min-h-10 flex-1 resize-none rounded-xl border px-3 py-2 text-base focus-visible:ring-2 focus-visible:outline-none sm:text-sm"
                        />
                        <button
                            type="submit"
                            disabled={sending || !input.trim()}
                            className="bg-primary text-primary-foreground flex size-10 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-40"
                            aria-label="Enviar"
                        >
                            {sending ? <LoaderCircle className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}
                        </button>
                    </form>
                    <p className="text-muted-foreground px-3 pb-2 text-center text-[10px]">
                        Asistente con IA: puede equivocarse. Verifica la información clínica con tus docentes.
                    </p>
                </section>
            )}

            {showIntro && !open && <MolarisIntro salutation={auth.user.salutation} onChat={startChatFromIntro} onClose={closeIntro} />}

            {/* Botón flotante. En celular queda arriba de la barra de pestañas. */}
            <div className={cn('fixed right-4 bottom-20 z-40 flex items-end gap-2 md:right-6 md:bottom-6', open && 'max-sm:hidden')}>
                {showHint && !open && !showIntro && (
                    <button
                        type="button"
                        onClick={toggle}
                        className="bg-card animate-in fade-in slide-in-from-right-2 mb-2 max-w-52 rounded-2xl rounded-br-sm border px-3 py-2 text-left text-xs shadow-lg"
                    >
                        <span className="font-bold">¿Dudas sobre algún tema?</span>
                        <br />
                        <span className="text-muted-foreground">Pregúntale al Dr. Molaris 🦷</span>
                    </button>
                )}
                <button
                    type="button"
                    onClick={toggle}
                    aria-label={open ? 'Cerrar chat del Dr. Molaris' : 'Abrir chat del Dr. Molaris'}
                    aria-expanded={open}
                    className="group bg-background ring-primary relative size-14 rounded-full shadow-xl ring-2 transition hover:scale-105 active:scale-95 md:size-16"
                >
                    {open ? (
                        <span className="bg-primary text-primary-foreground flex size-full items-center justify-center rounded-full">
                            <X className="size-6" />
                        </span>
                    ) : (
                        <>
                            <MolarisAvatar className="size-full" />
                            <span className="border-background absolute top-0.5 right-0.5 size-3.5 rounded-full border-2 bg-emerald-500" />
                        </>
                    )}
                </button>
            </div>
        </>
    );
}
