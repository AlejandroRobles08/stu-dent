<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

/**
 * Voz del Dr. Molaris con ElevenLabs (texto → MP3).
 * Lee flashcards y respuestas del asistente. Los audios se guardan en storage/app/private/tts
 * para que repetir el mismo texto no gaste créditos.
 */
class SpeechController extends Controller
{
    private const MAX_CHARS = 2500;

    private const SETTINGS_VERSION = 'v2';

    public function speak(Request $request): Response
    {
        $data = $request->validate(['text' => ['required', 'string', 'max:10000']]);

        $text = $this->clean($data['text']);
        if ($text === '') {
            return response()->json(['message' => 'No hay texto para leer.'], 422);
        }

        $key = config('services.elevenlabs.key');
        if (blank($key)) {
            return response()->json(['message' => 'La voz aún no está configurada: falta ELEVENLABS_API_KEY en el archivo .env.'], 503);
        }

        $voice = config('services.elevenlabs.voice_id');
        $model = config('services.elevenlabs.model');
        // El hash incluye la voz, el modelo y la versión de ajustes: si cambian, se generan audios nuevos.
        $path = 'tts/'.sha1("{$voice}|{$model}|".self::SETTINGS_VERSION."|{$text}").'.mp3';
        $disk = Storage::disk('local');

        if (! $disk->exists($path)) {
            try {
                $response = Http::withHeaders(['xi-api-key' => $key])
                    ->accept('audio/mpeg')
                    ->timeout(60)
                    ->post("https://api.elevenlabs.io/v1/text-to-speech/{$voice}?output_format=mp3_44100_128", [
                        'text' => $text,
                        'model_id' => $model,
                        'language_code' => 'es',        // pronunciación en español aunque la voz sea en inglés
                        'voice_settings' => [
                            'stability' => 0.35,        // más variación en la entonación = menos robótico
                            'similarity_boost' => 0.8,
                            'style' => 0.3,             // un poco más de expresividad
                            'use_speaker_boost' => true,
                        ],
                    ]);
            } catch (ConnectionException $e) {
                report($e);

                return response()->json(['message' => 'No pude conectarme con el servicio de voz.'], 503);
            }

            if ($response->failed()) {
                report(new \RuntimeException('ElevenLabs '.$response->status().': '.$response->body()));

                return response()->json(['message' => match (true) {
                    str_contains($response->body(), 'missing_permissions') => 'La llave de ElevenLabs no tiene el permiso "Text to Speech". Actívalo en elevenlabs.io → API Keys.',
                    default => match ($response->status()) {
                        401 => 'La llave ELEVENLABS_API_KEY no es válida. Revísala en el archivo .env.',
                        402 => 'Esta voz requiere un plan de pago de ElevenLabs. Cambia ELEVENLABS_VOICE_ID en el .env.',
                        429 => 'Se alcanzó el límite del servicio de voz. Intenta en un momento.',
                        default => str_contains($response->body(), 'quota')
                            ? 'Se acabaron los créditos de voz de ElevenLabs este mes.'
                            : 'No pude generar el audio. Inténtalo de nuevo.',
                    },
                }], 503);
            }

            $disk->put($path, $response->body());
        }

        return response($disk->get($path), 200, [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'private, max-age=86400',
        ]);
    }

    /** Quita el formato de Markdown y emojis para que la voz no los lea. */
    private function clean(string $text): string
    {
        $text = preg_replace('/\*\*([^*]+)\*\*/u', '$1', $text);
        $text = preg_replace('/^\s*(#{1,4}|[-*•])\s+/mu', '', $text);
        $text = preg_replace('/[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}\x{FE0F}]/u', '', $text);
        $text = trim(preg_replace('/[ \t]+/u', ' ', $text));

        return mb_substr($text, 0, self::MAX_CHARS);
    }
}
