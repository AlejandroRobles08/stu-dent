<?php

namespace App\Providers;

use Illuminate\Auth\Events\Login;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Al iniciar sesión (correo, Google o registro) el Dr. Molaris se presenta una vez.
        Event::listen(Login::class, fn () => session()->put('molaris_intro', true));
    }
}
