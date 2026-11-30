<?php

namespace App\Http\Controllers;

use App\Models\Deck;
use App\Models\Flashcard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class FlashcardController extends Controller
{
    public function store(Request $request, Deck $deck): RedirectResponse
    {
        abort_unless($deck->user_id === $request->user()->id, 403);
        $deck->flashcards()->create($this->validated($request));

        return back()->with('success', 'Tarjeta agregada.');
    }

    public function update(Request $request, Flashcard $flashcard): RedirectResponse
    {
        $this->authorizeCard($request, $flashcard);
        $flashcard->update($this->validated($request));

        return back()->with('success', 'Tarjeta actualizada.');
    }

    public function destroy(Request $request, Flashcard $flashcard): RedirectResponse
    {
        $this->authorizeCard($request, $flashcard);
        $flashcard->delete();

        return back()->with('success', 'Tarjeta eliminada.');
    }

    /** Guarda la calificación de un repaso. Responde sin recargar la página. */
    public function rate(Request $request, Flashcard $flashcard): RedirectResponse
    {
        $this->authorizeCard($request, $flashcard);
        $data = $request->validate(['rating' => ['required', 'integer', 'min:0', 'max:3']]);
        $flashcard->review((int) $data['rating']);

        return back();
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'front' => ['required', 'string', 'max:2000'],
            'back' => ['required', 'string', 'max:4000'],
        ], [], ['front' => 'pregunta', 'back' => 'respuesta']);
    }

    private function authorizeCard(Request $request, Flashcard $flashcard): void
    {
        abort_unless($flashcard->deck->user_id === $request->user()->id, 403);
    }
}
