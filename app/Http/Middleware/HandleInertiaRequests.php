<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return array_merge(parent::share($request), [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],
            // Presentación del Dr. Molaris justo después de iniciar sesión (se consume una sola vez).
            'molarisIntro' => fn () => $request->user() ? (bool) $request->session()->pull('molaris_intro', false) : false,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
            ],
            // Eventos con recordatorio en las próximas 24 h; el navegador programa los avisos.
            'reminders' => fn () => $request->user()
                ? $request->user()->events()
                    ->whereNotNull('reminder_minutes')
                    ->whereBetween('starts_at', [now(), now()->addDay()])
                    ->orderBy('starts_at')
                    ->get(['id', 'title', 'type', 'starts_at', 'location', 'reminder_minutes'])
                : [],
        ]);
    }
}
