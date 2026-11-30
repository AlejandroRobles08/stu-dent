<?php

namespace App\Http\Controllers;

use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\RateLimitException;
use App\Services\MolarisAssistant;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AssistantController extends Controller
{
    /** Mensajes a mostrar en el chat y a mandar como contexto al modelo. */
    private const HISTORY_LIMIT = 50;

    private const CONTEXT_LIMIT = 20;

    /** Máximo de caracteres de documentos por consulta (~15 mil tokens). */
    private const DOCUMENTS_CHARS = 60_000;

    /** Historial guardado de la cuenta (los más recientes, en orden cronológico). */
    public function history(Request $request): JsonResponse
    {
        $messages = $request->user()->assistantMessages()
            ->latest('id')
            ->limit(self::HISTORY_LIMIT)
            ->get(['id', 'role', 'content', 'actions', 'context'])
            ->reverse()
            ->values();

        return response()->json(['messages' => $messages]);
    }

    /** "Nueva conversación": borra el historial de la cuenta. */
    public function clear(Request $request): JsonResponse
    {
        $request->user()->assistantMessages()->delete();

        return response()->json(['ok' => true]);
    }

    public function chat(Request $request): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
            'context' => ['nullable', 'array'],
            'context.type' => ['required_with:context', 'in:folder,document'],
            'context.id' => ['required_with:context', 'integer'],
        ]);
        $user = $request->user();
        $content = trim($data['message']);

        $previous = $user->assistantMessages()
            ->latest('id')
            ->limit(self::CONTEXT_LIMIT - 1)
            ->get(['role', 'content'])
            ->reverse()
            ->map(fn ($m) => ['role' => $m->role, 'content' => $m->content])
            ->all();

        // Carpeta o archivo compartido con el asistente (botón "Preguntar al Dr. Molaris" en Documentos).
        [$context, $documents] = $this->documentsContext($user, $data['context'] ?? null);

        $history = $this->normalize([...$previous, ['role' => 'user', 'content' => $content]]);
        if ($content === '' || $history === [] || end($history)['role'] !== 'user') {
            return response()->json(['message' => 'Escribe una pregunta para el Dr. Molaris.'], 422);
        }

        $provider = config('services.assistant.provider') === 'anthropic' ? 'anthropic' : 'gemini';
        $key = config("services.{$provider}.key");
        $keyName = $provider === 'gemini' ? 'GEMINI_API_KEY' : 'ANTHROPIC_API_KEY';
        if (blank($key)) {
            return response()->json([
                'message' => "El Dr. Molaris aún no está configurado: falta {$keyName} en el archivo .env.",
            ], 503);
        }

        $assistant = new MolarisAssistant($provider, $key, config("services.{$provider}.model"));

        try {
            $result = $assistant->reply($user, $history, $documents);

            // Se guarda la pregunta y la respuesta solo si hubo respuesta (los errores no quedan en el historial).
            $user->assistantMessages()->create(['role' => 'user', 'content' => $content, 'context' => $context]);
            $reply = $user->assistantMessages()->create([
                'role' => 'assistant',
                'content' => $result['reply'],
                'actions' => $result['actions'] ?: null,
            ]);

            return response()->json([...$result, 'id' => $reply->id]);
        } catch (RequestException $e) {
            // Errores HTTP de Gemini
            report($e);
            $status = $e->response->status();

            return match (true) {
                $status === 429 => response()->json(['message' => 'Alcancé el límite gratuito de preguntas por ahora. Intenta de nuevo en un minuto. ⏳'], 429),
                in_array($status, [401, 403], true), $status === 400 && str_contains($e->response->body(), 'API_KEY') => response()->json(['message' => "La llave {$keyName} no es válida. Revísala en el archivo .env."], 503),
                default => response()->json(['message' => 'Tuve un problema para responder. Inténtalo de nuevo en un momento.'], 500),
            };
        } catch (ConnectionException $e) {
            report($e);

            return response()->json(['message' => 'No pude conectarme. Revisa tu conexión a internet e inténtalo otra vez.'], 503);
        } catch (AuthenticationException $e) {
            report($e);

            return response()->json(['message' => 'La llave ANTHROPIC_API_KEY no es válida. Revísala en el archivo .env.'], 503);
        } catch (RateLimitException $e) {
            return response()->json(['message' => 'Estoy recibiendo muchas preguntas. Intenta de nuevo en un minuto. ⏳'], 429);
        } catch (APIConnectionException $e) {
            report($e);

            return response()->json(['message' => 'No pude conectarme. Revisa tu conexión a internet e inténtalo otra vez.'], 503);
        } catch (APIStatusException|Throwable $e) {
            report($e);

            return response()->json(['message' => 'Tuve un problema para responder. Inténtalo de nuevo en un momento.'], 500);
        }
    }

    /**
     * Arma el texto de los documentos compartidos.
     *
     * @return array{0: ?array, 1: ?string} [etiqueta para el chat, texto para el modelo]
     */
    private function documentsContext($user, ?array $ref): array
    {
        if (! $ref) {
            return [null, null];
        }

        if ($ref['type'] === 'folder') {
            $folder = $user->folders()->find($ref['id']);
            if (! $folder) {
                return [null, null];
            }
            $docs = $folder->documents()->latest()->get();
            $label = ['type' => 'folder', 'id' => $folder->id, 'name' => $folder->name];
        } else {
            $doc = $user->documents()->find($ref['id']);
            if (! $doc) {
                return [null, null];
            }
            $docs = collect([$doc]);
            $label = ['type' => 'document', 'id' => $doc->id, 'name' => $doc->name];
        }

        // Reparte el espacio entre los archivos para no exceder el contexto del modelo.
        $budget = self::DOCUMENTS_CHARS;
        $parts = [];
        foreach ($docs as $doc) {
            if (blank($doc->text)) {
                $parts[] = "<documento nombre=\"{$doc->name}\">(Sin texto legible: es una imagen, un PDF escaneado o un formato que no puedo leer.)</documento>";

                continue;
            }
            if ($budget <= 0) {
                $parts[] = "<documento nombre=\"{$doc->name}\">(Omitido: no cupo en esta consulta. Pide al alumno que pregunte por este archivo por separado.)</documento>";

                continue;
            }
            $chunk = mb_substr($doc->text, 0, $budget);
            $budget -= mb_strlen($chunk);
            $cut = mb_strlen($chunk) < mb_strlen($doc->text) ? '
[… texto recortado]' : '';
            $parts[] = "<documento nombre=\"{$doc->name}\">
{$chunk}{$cut}
</documento>";
        }

        $scope = $label['type'] === 'folder' ? "la carpeta «{$label['name']}»" : "el archivo «{$label['name']}»";
        $text = "<documentos_compartidos>
El alumno te compartió {$scope}. Responde con base en este contenido y menciona de qué archivo sale cada dato (escribe el nombre entre «comillas», sin formato de código).
"
            .($parts ? implode('

', $parts) : '(La carpeta está vacía.)')
            .'
</documentos_compartidos>';

        return [$label, $text];
    }

    /**
     * La API exige que la conversación empiece con el usuario y alterne turnos.
     * Se descartan mensajes iniciales del asistente y se combinan los consecutivos del mismo rol.
     */
    private function normalize(array $messages): array
    {
        $result = [];
        foreach ($messages as $m) {
            $content = trim($m['content']);
            if ($content === '' || ($result === [] && $m['role'] !== 'user')) {
                continue;
            }
            $last = array_key_last($result);
            if ($last !== null && $result[$last]['role'] === $m['role']) {
                $result[$last]['content'] .= "\n\n".$content;
            } else {
                $result[] = ['role' => $m['role'], 'content' => $content];
            }
        }

        return $result;
    }
}
