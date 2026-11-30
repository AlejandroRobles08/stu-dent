<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirect;
use Throwable;

class GoogleController extends Controller
{
    /**
     * Envía al usuario a la pantalla de inicio de sesión de Google.
     */
    public function redirect(): SymfonyRedirect
    {
        $driver = Socialite::driver('google');

        // "hd" hace que Google muestre solo cuentas del dominio institucional.
        if ($domain = config('services.google.allowed_domain')) {
            $driver->with(['hd' => $domain, 'prompt' => 'select_account']);
        }

        return $driver->redirect();
    }

    /**
     * Google regresa aquí: se crea o vincula el usuario y se inicia sesión.
     */
    public function callback(): RedirectResponse
    {
        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (Throwable $e) {
            report($e); // queda en storage/logs/laravel.log para poder diagnosticar

            return redirect()->route('login')
                ->withErrors(['email' => 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.']);
        }

        // Segunda capa de seguridad: el parámetro "hd" se puede manipular en el navegador,
        // así que se vuelve a comprobar el dominio con los datos que firma Google.
        $domain = config('services.google.allowed_domain');
        if ($domain && strcasecmp($googleUser->user['hd'] ?? '', $domain) !== 0) {
            return redirect()->route('login')
                ->withErrors(['email' => "Solo se permiten cuentas institucionales (@{$domain})."]);
        }

        // Busca por google_id y, si no existe, por email para vincular cuentas.
        $user = User::where('google_id', $googleUser->getId())->first()
            ?? User::where('email', $googleUser->getEmail())->first();

        if ($user) {
            $user->update([
                'google_id' => $googleUser->getId(),
                'avatar' => $googleUser->getAvatar(),
            ]);
        } else {
            $user = User::create([
                'name' => $googleUser->getName() ?? $googleUser->getEmail(),
                'email' => $googleUser->getEmail(),
                'google_id' => $googleUser->getId(),
                'avatar' => $googleUser->getAvatar(),
            ]);
        }

        if (! $user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        Auth::login($user, remember: true);
        request()->session()->regenerate();

        return redirect()->intended(route('dashboard', absolute: false));
    }
}
