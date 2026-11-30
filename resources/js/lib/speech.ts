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

function set(next: Partial<State>) {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
}

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export function stopSpeaking() {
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
        set({ id: null, status: 'idle', error: (e as Error).message, errorId: id });
    }
}

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

/** Estado del reproductor para pintar los botones (cargando / reproduciendo). */
export function useSpeech() {
    return useSyncExternalStore(subscribe, () => state);
}
