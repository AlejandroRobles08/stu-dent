<?php

namespace App\Http\Controllers;

use App\Models\Deck;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DeckController extends Controller
{
    public function index(Request $request): Response
    {
        $decks = $request->user()->decks()
            ->withCount([
                'flashcards',
                'flashcards as due_count' => fn ($q) => $q->due(),
            ])
            ->latest()
            ->get();

        return Inertia::render('flashcards/index', ['decks' => $decks]);
    }

    public function store(Request $request): RedirectResponse
    {
        $deck = $request->user()->decks()->create($this->validated($request));

        return redirect()->route('decks.show', $deck)->with('success', 'Mazo creado. ¡Agrega tus primeras tarjetas!');
    }

    public function show(Request $request, Deck $deck): Response
    {
        $this->authorizeDeck($request, $deck);

        return Inertia::render('flashcards/show', [
            'deck' => $deck->loadCount(['flashcards as due_count' => fn ($q) => $q->due()]),
            'cards' => $deck->flashcards()->latest()->get(),
        ]);
    }

    public function update(Request $request, Deck $deck): RedirectResponse
    {
        $this->authorizeDeck($request, $deck);
        $deck->update($this->validated($request));

        return back()->with('success', 'Mazo actualizado.');
    }

    public function destroy(Request $request, Deck $deck): RedirectResponse
    {
        $this->authorizeDeck($request, $deck);
        $deck->delete();

        return redirect()->route('decks.index')->with('success', 'Mazo eliminado.');
    }

    public function review(Request $request, Deck $deck): Response
    {
        $this->authorizeDeck($request, $deck);

        return Inertia::render('flashcards/review', [
            'deck' => $deck,
            'cards' => $deck->flashcards()->due()->orderByRaw('due_at IS NULL, due_at')->limit(50)->get(),
        ]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'subject' => ['nullable', 'string', 'max:80'],
            'color' => ['required', Rule::in(Deck::COLORS)],
        ], [], ['name' => 'nombre']);
    }

    private function authorizeDeck(Request $request, Deck $deck): void
    {
        abort_unless($deck->user_id === $request->user()->id, 403);
    }
}
