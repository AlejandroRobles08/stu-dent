<?php

use App\Http\Controllers\AssistantController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeckController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\FlashcardController;
use App\Http\Controllers\SpeechController;
use App\Http\Controllers\StudySessionController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return auth()->check() ? redirect()->route('dashboard') : redirect()->route('login');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Calendario y recordatorios
    Route::get('calendario', [EventController::class, 'index'])->name('events.index');
    Route::post('eventos', [EventController::class, 'store'])->name('events.store');
    Route::put('eventos/{event}', [EventController::class, 'update'])->name('events.update');
    Route::delete('eventos/{event}', [EventController::class, 'destroy'])->name('events.destroy');

    // Cronómetro
    Route::get('cronometro', [StudySessionController::class, 'index'])->name('timer');
    Route::post('sesiones', [StudySessionController::class, 'store'])->name('sessions.store');
    Route::delete('sesiones/{session}', [StudySessionController::class, 'destroy'])->name('sessions.destroy');

    // Flashcards
    Route::get('flashcards', [DeckController::class, 'index'])->name('decks.index');
    Route::post('mazos', [DeckController::class, 'store'])->name('decks.store');
    Route::get('mazos/{deck}', [DeckController::class, 'show'])->name('decks.show');
    Route::put('mazos/{deck}', [DeckController::class, 'update'])->name('decks.update');
    Route::delete('mazos/{deck}', [DeckController::class, 'destroy'])->name('decks.destroy');
    Route::get('mazos/{deck}/repasar', [DeckController::class, 'review'])->name('decks.review');
    Route::post('mazos/{deck}/tarjetas', [FlashcardController::class, 'store'])->name('flashcards.store');
    Route::put('tarjetas/{flashcard}', [FlashcardController::class, 'update'])->name('flashcards.update');
    Route::delete('tarjetas/{flashcard}', [FlashcardController::class, 'destroy'])->name('flashcards.destroy');
    Route::post('tarjetas/{flashcard}/calificar', [FlashcardController::class, 'rate'])->name('flashcards.rate');

    // Asistente virtual Dr. Molaris (máx. 20 mensajes por minuto)
    Route::post('asistente/chat', [AssistantController::class, 'chat'])->middleware('throttle:20,1')->name('assistant.chat');
    Route::get('asistente/historial', [AssistantController::class, 'history'])->name('assistant.history');
    Route::delete('asistente/historial', [AssistantController::class, 'clear'])->name('assistant.clear');

    // Voz (ElevenLabs): lectura de flashcards y respuestas del asistente
    Route::post('voz', [SpeechController::class, 'speak'])->middleware('throttle:30,1')->name('speech');

    // Documentos (tipo Drive)
    Route::get('documentos', [DocumentController::class, 'index'])->name('documents.index');
    Route::get('documentos/carpeta/{folder}', [DocumentController::class, 'index'])->name('documents.folder');
    Route::post('documentos', [DocumentController::class, 'store'])->name('documents.store');
    Route::put('documentos/{document}', [DocumentController::class, 'update'])->name('documents.update');
    Route::delete('documentos/{document}', [DocumentController::class, 'destroy'])->name('documents.destroy');
    Route::get('documentos/{document}/archivo', [DocumentController::class, 'download'])->name('documents.download');
    Route::post('carpetas', [DocumentController::class, 'storeFolder'])->name('folders.store');
    Route::put('carpetas/{folder}', [DocumentController::class, 'updateFolder'])->name('folders.update');
    Route::delete('carpetas/{folder}', [DocumentController::class, 'destroyFolder'])->name('folders.destroy');

    // Bienestar
    Route::get('bienestar', fn () => Inertia::render('wellness/index'))->name('wellness');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
