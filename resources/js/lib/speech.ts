import { useSyncExternalStore } from 'react';

/**
 * Voz del Dr. Molaris (ElevenLabs a través de POST /voz).
 * Un solo reproductor para toda la app: al reproducir algo nuevo se detiene lo anterior.
 */

type State = { id: string | null; status: 'idle' | 'loading' | 'playing'; error: string | null; errorId: string | null };

let state: State = { id: null, status: 'idle', error: null, errorId: null };
let audio: HTMLAudioElement | null = null;
let controller: AbortController | null = null;
const listeners = new Set<() => void>();
const urlCache = new Map<string, string>(); // texto → blob URL (no vuelve a pedir el mismo audio)
// Reproducción automática que el navegador bloqueó: se reintenta con la primera interacción del usuario.
let pendingAutoplay: ((e: Event) => void) | null = null;

function set(next: Partial<State>) {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
}

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function cancelPendingAutoplay() {
    if (!pendingAutoplay) return;
    window.removeEventListener('pointerdown', pendingAutoplay, true);
    window.removeEventListener('keydown', pendingAutoplay, true);
    pendingAutoplay = null;
}

export function stopSpeaking() {
    cancelPendingAutoplay();
    controller?.abort();
    controller = null;
    audio?.pause();
    audio = null;
    set({ id: null, status: 'idle' });
}

/** Lee `text` en voz alta. `id` identifica qué botón está sonando. Si ya suena ese id, lo detiene. */
export async function speak(id: string, text: string) {
    if (state.id === id && state.status !== 'idle') return stopSpeaking();
    stopSpeaking();
    set({ id, status: 'loading', error: null, errorId: null });

    try {
        let url = urlCache.get(text);
        if (!url) {
            controller = new AbortController();
            const res = await fetch(route('speech'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg, application/json', 'X-XSRF-TOKEN': xsrfToken() },
                body: JSON.stringify({ text }),
                signal: controller.signal,
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message || 'No pude reproducir el audio.');
            }
            url = URL.createObjectURL(await res.blob());
            urlCache.set(text, url);
        }
        if (state.id !== id) return; // el usuario pidió otra cosa mientras cargaba

        const player = new Audio(url);
        audio = player;
        player.onended = () => audio === player && set({ id: null, status: 'idle' });
        await player.play();
        set({ status: 'playing' });
    } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        if ((e as Error).name === 'NotAllowedError') {
            // El navegador no deja sonar audio sin interacción previa: queda listo para la primera.
            set({ id: null, status: 'idle' });
            waitForInteraction(id, text);
            return;
        }
        set({ id: null, status: 'idle', error: (e as Error).message, errorId: id });
    }
}

/**
 * Reproduce sola la voz (p. ej. la presentación del Dr. Molaris). Si el navegador bloquea el
 * audio automático (pasa cuando la página se abrió sin un clic, como al volver del login de Google),
 * suena en cuanto el usuario toque o teclee cualquier cosa.
 */
export function autoSpeak(id: string, text: string) {
    if (state.id === id) return;
    void speak(id, text);
}

function waitForInteraction(id: string, text: string) {
    cancelPendingAutoplay();
    const retry = (e: Event) => {
        // Un clic en el propio botón de voz ya lo maneja ese botón (si no, se iniciaría y detendría a la vez).
        if ((e.target as Element | null)?.closest?.(`[data-speak-id="${id}"]`)) return cancelPendingAutoplay();
        cancelPendingAutoplay();
        void speak(id, text);
    };
    pendingAutoplay = retry;
    window.addEventListener('pointerdown', retry, true);
    window.addEventListener('keydown', retry, true);
}

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

/** Estado del reproductor para pintar los botones (cargando / reproduciendo). */
export function useSpeech() {
    return useSyncExternalStore(subscribe, () => state);
}
