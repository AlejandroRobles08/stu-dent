<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Calendario: clases, clínicas, exámenes y otros eventos.
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('type', 20)->default('clase'); // clase | clinica | examen | estudio | otro
            $table->dateTime('starts_at');
            $table->dateTime('ends_at')->nullable();
            $table->string('location')->nullable();
            $table->text('notes')->nullable();
            $table->unsignedInteger('reminder_minutes')->nullable(); // minutos antes del evento
            $table->timestamps();
            $table->index(['user_id', 'starts_at']);
        });

        // Bloques de estudio registrados con el cronómetro.
        Schema::create('study_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('subject')->nullable();
            $table->string('mode', 20); // libre | pomodoro | examen
            $table->unsignedInteger('duration_seconds');
            $table->dateTime('started_at');
            $table->timestamps();
            $table->index(['user_id', 'started_at']);
        });

        // Mazos y tarjetas de estudio.
        Schema::create('decks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('subject')->nullable();
            $table->string('color', 20)->default('teal');
            $table->timestamps();
        });

        Schema::create('flashcards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('deck_id')->constrained()->cascadeOnDelete();
            $table->text('front');
            $table->text('back');
            // Repetición espaciada (variante simple de SM-2).
            $table->unsignedInteger('repetitions')->default(0);
            $table->unsignedInteger('interval_days')->default(0);
            $table->decimal('ease', 4, 2)->default(2.5);
            $table->dateTime('due_at')->nullable();
            $table->dateTime('last_reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['deck_id', 'due_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('flashcards');
        Schema::dropIfExists('decks');
        Schema::dropIfExists('study_sessions');
        Schema::dropIfExists('events');
    }
};
