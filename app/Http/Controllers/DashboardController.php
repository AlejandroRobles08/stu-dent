<?php

namespace App\Http\Controllers;

use App\Models\Flashcard;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        // Minutos de estudio por día en los últimos 7 días.
        $sessions = $user->studySessions()
            ->where('started_at', '>=', today()->subDays(6))
            ->get(['duration_seconds', 'started_at']);

        $week = collect(range(6, 0))->map(function (int $daysAgo) use ($sessions) {
            $day = today()->subDays($daysAgo);

            return [
                'date' => $day->toDateString(),
                'minutes' => (int) round($sessions
                    ->filter(fn ($s) => $s->started_at->isSameDay($day))
                    ->sum('duration_seconds') / 60),
            ];
        });

        $deckIds = $user->decks()->pluck('id');

        return Inertia::render('dashboard', [
            'week' => $week,
            'todayMinutes' => $week->last()['minutes'],
            'weekMinutes' => $week->sum('minutes'),
            'dueCards' => Flashcard::whereIn('deck_id', $deckIds)->due()->count(),
            'totalCards' => Flashcard::whereIn('deck_id', $deckIds)->count(),
            'decks' => $user->decks()
                ->withCount(['flashcards', 'flashcards as due_count' => fn ($q) => $q->due()])
                ->orderByDesc('due_count')
                ->limit(3)
                ->get(),
            'upcoming' => $user->events()
                ->where('starts_at', '>=', now())
                ->orderBy('starts_at')
                ->limit(5)
                ->get(),
        ]);
    }
}
