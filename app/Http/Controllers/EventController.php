<?php

namespace App\Http\Controllers;

use App\Models\Event;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('calendar/index', [
            'events' => $request->user()->events()->orderBy('starts_at')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $repeat = (int) $request->input('repeat_weeks', 0);

        $start = Carbon::parse($data['starts_at']);
        $end = isset($data['ends_at']) ? Carbon::parse($data['ends_at']) : null;

        // Eventos recurrentes (p. ej. una clase semanal): se crean copias semana a semana.
        for ($week = 0; $week <= $repeat; $week++) {
            $request->user()->events()->create([
                ...$data,
                'starts_at' => $start->copy()->addWeeks($week),
                'ends_at' => $end?->copy()->addWeeks($week),
            ]);
        }

        return back()->with('success', $repeat > 0 ? 'Eventos creados ('.($repeat + 1).' semanas).' : 'Evento creado.');
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        abort_unless($event->user_id === $request->user()->id, 403);
        $event->update($this->validated($request));

        return back()->with('success', 'Evento actualizado.');
    }

    public function destroy(Request $request, Event $event): RedirectResponse
    {
        abort_unless($event->user_id === $request->user()->id, 403);
        $event->delete();

        return back()->with('success', 'Evento eliminado.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'type' => ['required', Rule::in(Event::TYPES)],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'location' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'reminder_minutes' => ['nullable', 'integer', 'min:0', 'max:10080'],
            'repeat_weeks' => ['nullable', 'integer', 'min:0', 'max:20'],
        ], [], [
            'title' => 'título',
            'starts_at' => 'inicio',
            'ends_at' => 'fin',
        ]);
    }
}
