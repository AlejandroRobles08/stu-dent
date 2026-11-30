<?php

namespace App\Http\Controllers;

use App\Models\StudySession;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudySessionController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('timer/index', [
            'todaySessions' => $user->studySessions()
                ->whereDate('started_at', today())
                ->latest('started_at')
                ->get(),
            'subjects' => $user->studySessions()
                ->whereNotNull('subject')
                ->distinct()
                ->orderBy('subject')
                ->limit(20)
                ->pluck('subject'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['nullable', 'string', 'max:80'],
            'mode' => ['required', Rule::in(StudySession::MODES)],
            'duration_seconds' => ['required', 'integer', 'min:1', 'max:86400'],
            'started_at' => ['required', 'date'],
        ]);

        $request->user()->studySessions()->create($data);

        return back()->with('success', 'Sesión de estudio guardada.');
    }

    public function destroy(Request $request, StudySession $session): RedirectResponse
    {
        abort_unless($session->user_id === $request->user()->id, 403);
        $session->delete();

        return back()->with('success', 'Sesión eliminada.');
    }
}
