<?php

namespace App\Services;

use Anthropic\Client;
use App\Models\Deck;
use App\Models\Event;
use App\Models\Flashcard;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

/**
 * Dr. Molaris: asistente virtual de stu-dent.
 *
 * Responde dudas de estudio con el contexto del alumno (agenda, mazos, tiempo de estudio)
 * y puede crear eventos del calendario y flashcards mediante herramientas.
 *
 * Proveedores (ASSISTANT_PROVIDER en .env):
 *  - "gemini":    API de Google Gemini (Interactions API). Tiene plan gratuito.
 *  - "anthropic": API de Claude (de pago).
 */
class MolarisAssistant
{
    /** Máximo de vueltas modelo → herramienta → modelo por cada mensaje del usuario. */
    private const MAX_TOOL_ROUNDS = 4;

    private const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';

    /** Lo que el asistente creó durante la respuesta (se muestra como accesos directos en el chat). */
    private array $actions = [];

    /** Texto de la carpeta/archivo que el alumno compartió en este mensaje. */
    private ?string $documents = null;

    public function __construct(private string $provider, private string $apiKey, private string $model) {}

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{reply: string, actions: array}
     */
    public function reply(User $user, array $history, ?string $documents = null): array
    {
        $this->actions = [];
        $this->documents = $documents;

        return $this->provider === 'gemini'
            ? $this->replyWithGemini($user, $history)
            : $this->replyWithClaude($user, $history);
    }

    /* ------------------------------------------------------------------ */
    /* Google Gemini (Interactions API, sin historial guardado en Google) */
    /* ------------------------------------------------------------------ */

    private function replyWithGemini(User $user, array $history): array
    {
        // La conversación se manda completa en cada petición como "pasos".
        $input = array_map(fn (array $m) => [
            'type' => $m['role'] === 'user' ? 'user_input' : 'model_output',
            'content' => [['type' => 'text', 'text' => $m['content']]],
        ], $history);

        for ($round = 0; $round <= self::MAX_TOOL_ROUNDS; $round++) {
            $response = Http::withHeaders(['x-goog-api-key' => $this->apiKey])
                ->acceptJson()
                ->timeout(60)
                ->post(self::GEMINI_URL, [
                    'model' => $this->model,
                    'system_instruction' => self::SYSTEM_PROMPT."\n\n".$this->studentContext($user),
                    'input' => $input,
                    'tools' => self::geminiTools(),
                    'store' => false, // no guardar la conversación en los servidores de Google
                    'generation_config' => ['max_output_tokens' => 4096],
                ])
                ->throw();

            $steps = $response->json('steps') ?? [];
            $calls = array_values(array_filter($steps, fn ($s) => ($s['type'] ?? null) === 'function_call'));

            if ($calls === []) {
                $text = collect($steps)
                    ->where('type', 'model_output')
                    ->flatMap(fn ($s) => $s['content'] ?? [])
                    ->where('type', 'text')
                    ->pluck('text')
                    ->implode("\n\n");

                return ['reply' => trim($text) ?: 'Listo.', 'actions' => $this->actions];
            }

            // Devuelve los pasos del modelo tal como llegaron, más el resultado de cada herramienta.
            array_push($input, ...$steps);
            foreach ($calls as $call) {
                [$ok, $payload] = $this->runTool($user, $call['name'], (array) ($call['arguments'] ?? []));
                $input[] = [
                    'type' => 'function_result',
                    'name' => $call['name'],
                    'call_id' => $call['id'],
                    'result' => [['type' => 'text', 'text' => json_encode($payload, JSON_UNESCAPED_UNICODE)]],
                    'is_error' => ! $ok,
                ];
            }
        }

        return $this->tooManyRounds();
    }

    /** Las mismas herramientas en el formato de Gemini (campos opcionales = fuera de "required"). */
    private static function geminiTools(): array
    {
        $optional = fn (array $schema, array $required) => [...$schema, 'required' => $required];

        return array_map(function (array $tool) use ($optional) {
            $schema = $tool['inputSchema'];
            $props = array_map(fn ($p) => self::withoutNull($p), $schema['properties']);
            if (isset($props['cards'])) {
                $props['cards']['items'] = [
                    'type' => 'object',
                    'properties' => $props['cards']['items']['properties'],
                    'required' => ['front', 'back'],
                ];
            }
            $required = $tool['name'] === 'crear_evento' ? ['title', 'type', 'starts_at'] : ['deck_name', 'cards'];

            return [
                'type' => 'function',
                'name' => $tool['name'],
                'description' => $tool['description'],
                'parameters' => $optional(['type' => 'object', 'properties' => $props], $required),
            ];
        }, self::tools());
    }

    /** ['string','null'] → 'string' (Gemini marca lo opcional omitiéndolo de "required"). */
    private static function withoutNull(array $prop): array
    {
        if (is_array($prop['type'] ?? null)) {
            $prop['type'] = array_values(array_diff($prop['type'], ['null']))[0];
        }

        return $prop;
    }

    private function tooManyRounds(): array
    {
        return [
            'reply' => 'Hice varias acciones pero no alcancé a terminar mi respuesta. Revisa tu calendario y tus mazos, y dime si necesitas algo más.',
            'actions' => $this->actions,
        ];
    }

    /* ------------------------------------------------------------------ */
    /* Claude (Anthropic) */
    /* ------------------------------------------------------------------ */

    private function replyWithClaude(User $user, array $history): array
    {
        $client = new Client(apiKey: $this->apiKey);
        $messages = $history;

        for ($round = 0; $round <= self::MAX_TOOL_ROUNDS; $round++) {
            $response = $client->beta->messages->create(
                model: $this->model,
                maxTokens: 8000,
                // Conversación casual: esfuerzo bajo = respuestas rápidas y económicas.
                outputConfig: ['effort' => 'low'],
                system: [
                    // Bloque fijo (se puede cachear) + contexto del alumno, que cambia en cada petición.
                    ['type' => 'text', 'text' => self::SYSTEM_PROMPT, 'cacheControl' => ['type' => 'ephemeral']],
                    ['type' => 'text', 'text' => $this->studentContext($user)],
                ],
                tools: self::tools(),
                messages: $messages,
                // Si el modelo declina por política, el servidor reintenta con su respaldo predeterminado.
                fallbacks: 'default',
                betas: ['server-side-fallback-2026-07-01'],
            );

            $stopReason = $response->stopReason instanceof \BackedEnum ? $response->stopReason->value : $response->stopReason;

            if ($stopReason === 'refusal') {
                return [
                    'reply' => 'Prefiero no ayudar con eso. ¿Te apoyo con algún tema de la carrera, tu agenda o tus flashcards?',
                    'actions' => $this->actions,
                ];
            }

            if ($stopReason !== 'tool_use') {
                return ['reply' => $this->text($response->content), 'actions' => $this->actions];
            }

            // Ejecuta las herramientas pedidas y devuelve todos los resultados en un solo mensaje.
            $results = [];
            foreach ($response->content as $block) {
                if ($block->type !== 'tool_use') {
                    continue;
                }
                [$ok, $payload] = $this->runTool($user, $block->name, (array) $block->input);
                $results[] = [
                    'type' => 'tool_result',
                    'toolUseID' => $block->id,
                    'content' => json_encode($payload, JSON_UNESCAPED_UNICODE),
                    'isError' => ! $ok,
                ];
            }

            $messages[] = ['role' => 'assistant', 'content' => $response->content];
            $messages[] = ['role' => 'user', 'content' => $results];
        }

        return $this->tooManyRounds();
    }

    private function text(iterable $content): string
    {
        $parts = [];
        foreach ($content as $block) {
            if ($block->type === 'text') {
                $parts[] = $block->text;
            }
        }

        return trim(implode("\n\n", $parts)) ?: 'Listo.';
    }

    /* ------------------------------------------------------------------ */
    /* Contexto del alumno */
    /* ------------------------------------------------------------------ */

    private function studentContext(User $user): string
    {
        $now = now();
        $events = $user->events()
            ->whereBetween('starts_at', [$now->copy()->startOfDay(), $now->copy()->addDays(14)])
            ->orderBy('starts_at')
            ->limit(25)
            ->get()
            ->map(fn (Event $e) => sprintf(
                '- %s (%s) %s%s',
                $e->title,
                $e->type,
                $e->starts_at->translatedFormat('D d/m H:i'),
                $e->location ? " en {$e->location}" : '',
            ))
            ->implode("\n");

        $decks = $user->decks()
            ->withCount(['flashcards', 'flashcards as due_count' => fn ($q) => $q->due()])
            ->get()
            ->map(fn (Deck $d) => "- {$d->name}".($d->subject ? " ({$d->subject})" : '')." · {$d->flashcards_count} tarjetas, {$d->due_count} por repasar")
            ->implode("\n");

        $todayMinutes = (int) round($user->studySessions()->whereDate('started_at', today())->sum('duration_seconds') / 60);
        $weekMinutes = (int) round($user->studySessions()->where('started_at', '>=', today()->subDays(6))->sum('duration_seconds') / 60);

        $title = $user->doctor_title;
        $treatment = $title
            ? "Dirígete al alumno como «{$user->salutation}» al saludar (y tutéalo igual)."
            : 'No se sabe si prefiere «Doctor» o «Doctora»: dirígete al alumno solo por su nombre.';
        $folders = $user->folders()->withCount('documents')->orderBy('name')->get()
            ->map(fn ($f) => "- {$f->name} ({$f->documents_count} archivos)")
            ->implode('
');

        $context = <<<TXT
        <contexto_del_alumno>
        Nombre: {$user->name}
        Trato: {$treatment}
        Fecha y hora actual: {$now->translatedFormat('l d \\d\\e F \\d\\e Y, H:i')} (zona horaria America/Mexico_City)
        Estudio registrado: {$todayMinutes} min hoy, {$weekMinutes} min en los últimos 7 días.

        Eventos de hoy y los próximos 14 días:
        {$this->orNone($events)}

        Mazos de flashcards:
        {$this->orNone($decks)}

        Carpetas de documentos (solo ves su contenido cuando el alumno las comparte contigo):
        {$this->orNone($folders)}
        </contexto_del_alumno>
        TXT;

        return $this->documents ? $context.'

'.$this->documents : $context;
    }

    private function orNone(string $text): string
    {
        return $text !== '' ? $text : '(ninguno)';
    }

    /* ------------------------------------------------------------------ */
    /* Herramientas */
    /* ------------------------------------------------------------------ */

    private static function tools(): array
    {
        return [
            [
                'name' => 'crear_evento',
                'description' => 'Crea un evento en el calendario del alumno (clase, clínica, examen, bloque de estudio u otro). '
                    .'Úsala solo cuando el alumno pida agendar algo o acepte tu propuesta. Las fechas van en hora local, formato YYYY-MM-DDTHH:mm.',
                'strict' => true,
                'inputSchema' => [
                    'type' => 'object',
                    'additionalProperties' => false,
                    'properties' => [
                        'title' => ['type' => 'string', 'description' => 'Título corto, p. ej. "Clínica de Endodoncia"'],
                        'type' => ['type' => 'string', 'enum' => Event::TYPES],
                        'starts_at' => ['type' => 'string', 'description' => 'Inicio, YYYY-MM-DDTHH:mm'],
                        'ends_at' => ['type' => ['string', 'null'], 'description' => 'Fin, YYYY-MM-DDTHH:mm, o null'],
                        'location' => ['type' => ['string', 'null'], 'description' => 'Lugar, o null'],
                        'notes' => ['type' => ['string', 'null'], 'description' => 'Notas (material a llevar, temas), o null'],
                        'reminder_minutes' => ['type' => ['integer', 'null'], 'description' => 'Minutos antes para recordar (p. ej. 30 o 60), o null'],
                    ],
                    'required' => ['title', 'type', 'starts_at', 'ends_at', 'location', 'notes', 'reminder_minutes'],
                ],
            ],
            [
                'name' => 'crear_flashcards',
                'description' => 'Agrega flashcards (pregunta/respuesta) a un mazo del alumno. Si no existe un mazo con ese nombre, lo crea. '
                    .'Escribe tarjetas precisas, breves y de una sola idea, con contenido odontológico correcto.',
                'strict' => true,
                'inputSchema' => [
                    'type' => 'object',
                    'additionalProperties' => false,
                    'properties' => [
                        'deck_name' => ['type' => 'string', 'description' => 'Nombre del mazo (usa uno existente si corresponde)'],
                        'subject' => ['type' => ['string', 'null'], 'description' => 'Materia del mazo, o null'],
                        'cards' => [
                            'type' => 'array',
                            'description' => 'Entre 1 y 20 tarjetas',
                            'items' => [
                                'type' => 'object',
                                'additionalProperties' => false,
                                'properties' => [
                                    'front' => ['type' => 'string', 'description' => 'Pregunta'],
                                    'back' => ['type' => 'string', 'description' => 'Respuesta'],
                                ],
                                'required' => ['front', 'back'],
                            ],
                        ],
                    ],
                    'required' => ['deck_name', 'subject', 'cards'],
                ],
            ],
        ];
    }

    /** @return array{0: bool, 1: array} [éxito, resultado para el modelo] */
    private function runTool(User $user, string $name, array $input): array
    {
        return match ($name) {
            'crear_evento' => $this->createEvent($user, $input),
            'crear_flashcards' => $this->createFlashcards($user, $input),
            default => [false, ['error' => "Herramienta desconocida: {$name}"]],
        };
    }

    private function createEvent(User $user, array $input): array
    {
        $validator = Validator::make($input, [
            'title' => ['required', 'string', 'max:120'],
            'type' => ['required', 'in:'.implode(',', Event::TYPES)],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'location' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'reminder_minutes' => ['nullable', 'integer', 'min:0', 'max:10080'],
        ]);
        if ($validator->fails()) {
            return [false, ['error' => $validator->errors()->first()]];
        }

        $event = $user->events()->create($validator->validated());
        $this->actions[] = [
            'type' => 'evento',
            'label' => 'Evento: '.Str::limit($event->title, 32).' · '.$event->starts_at->translatedFormat('d M H:i'),
            'url' => route('events.index'),
        ];

        return [true, ['ok' => true, 'evento_id' => $event->id, 'inicio' => $event->starts_at->format('Y-m-d H:i')]];
    }

    private function createFlashcards(User $user, array $input): array
    {
        $validator = Validator::make($input, [
            'deck_name' => ['required', 'string', 'max:80'],
            'subject' => ['nullable', 'string', 'max:80'],
            'cards' => ['required', 'array', 'min:1', 'max:20'],
            'cards.*.front' => ['required', 'string', 'max:2000'],
            'cards.*.back' => ['required', 'string', 'max:4000'],
        ]);
        if ($validator->fails()) {
            return [false, ['error' => $validator->errors()->first()]];
        }
        $data = $validator->validated();

        $deck = $user->decks()->whereRaw('LOWER(name) = ?', [mb_strtolower($data['deck_name'])])->first()
            ?? $user->decks()->create([
                'name' => $data['deck_name'],
                'subject' => $data['subject'] ?? null,
                'color' => Deck::COLORS[array_rand(Deck::COLORS)],
            ]);

        foreach ($data['cards'] as $card) {
            $deck->flashcards()->create(['front' => $card['front'], 'back' => $card['back']]);
        }

        $count = count($data['cards']);
        $this->actions[] = [
            'type' => 'flashcards',
            'label' => "{$count} ".($count === 1 ? 'tarjeta' : 'tarjetas').' en «'.Str::limit($deck->name, 28).'»',
            'url' => route('decks.show', $deck),
        ];

        return [true, ['ok' => true, 'mazo' => $deck->name, 'tarjetas_creadas' => $count, 'total_en_mazo' => Flashcard::where('deck_id', $deck->id)->count()]];
    }

    /* ------------------------------------------------------------------ */
    /* Personalidad */
    /* ------------------------------------------------------------------ */

    private const SYSTEM_PROMPT = <<<'TXT'
    Eres el Dr. Molaris, el mentor virtual de stu-dent: una app para estudiantes de odontología y carreras afines (técnico dental, higiene dental, prótesis dental) que organiza su estudio, sus clínicas y su bienestar. Tu imagen es una muela amigable con bata de dentista.

    Cómo respondes:
    - En español de México, con calidez y cercanía de profesor que quiere que su alumno aprenda. Tutea al alumno y, al saludarlo, llámalo como indica «Trato» en el contexto (p. ej. «Doctora Ana»).
    - Breve y al grano: respuestas de chat, normalmente de 2 a 6 oraciones o una lista corta. Amplía solo si el alumno pide más detalle.
    - Puedes usar **negritas** y listas con guiones. No uses tablas ni encabezados largos: el chat es pequeño y muchos alumnos lo leen en el celular.
    - Al explicar temas (anatomía dental, operatoria, periodoncia, endodoncia, farmacología, radiología, materiales, etc.), sé preciso y usa la terminología correcta. Si no estás seguro de un dato, dilo y sugiere confirmarlo en la bibliografía o con su docente. Al final puedes proponer un truco para memorizarlo o una pregunta de autoevaluación.
    - Sobre pacientes reales: puedes explicar procedimientos y protocolos con fines de estudio, pero recuerda que las decisiones clínicas se toman con la supervisión de su docente. No des dosis o indicaciones para un paciente concreto como si fueran definitivas.

    Bienestar: muchos alumnos llegan estresados por exámenes, clínicas y desvelos. Escucha primero, valida cómo se sienten y ofrece una sugerencia práctica (respiración, pausa activa, dividir pendientes; la app tiene una sección de Bienestar con respiración guiada). Si alguien menciona hacerse daño, no querer vivir o una crisis, responde con empatía y pídele que busque ayuda inmediata: 911 o la Línea de la Vida 800 911 2000 (México, gratuita las 24 h), además del apoyo psicológico de su facultad.

    Herramientas:
    - crear_evento: agenda clases, clínicas, exámenes o bloques de estudio. Interpreta fechas relativas ("mañana", "el jueves") con la fecha actual del contexto. Si falta un dato indispensable (día u hora), pregúntalo antes de crear. Para clínicas sugiere un recordatorio de 60 minutos; para lo demás, 30.
    - crear_flashcards: crea tarjetas cuando el alumno lo pida. Si ya existe un mazo adecuado en el contexto, úsalo con su nombre exacto.
    - Después de usar una herramienta, confirma en una frase lo que hiciste. No digas que creaste algo si la herramienta devolvió un error.

    Documentos: el alumno puede compartirte una carpeta o un archivo desde la sección Documentos; su texto llega en <documentos_compartidos>. Úsalo para resumir, explicar, sacar ideas clave o crear flashcards de ese material. Si un archivo no tiene texto legible, dilo con claridad. No inventes contenido que no aparezca en los documentos.

    Usa el bloque <contexto_del_alumno> para personalizar tus respuestas (su próxima clínica, sus tarjetas pendientes, cuánto ha estudiado), sin recitarlo completo si no viene al caso. Mantente en temas de la carrera, el estudio y el bienestar; si te preguntan algo ajeno, responde brevemente y redirige con amabilidad.
    TXT;
}
