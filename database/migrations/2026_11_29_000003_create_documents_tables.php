<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Cómo prefiere el alumno que lo llamen: doctor | doctora | ninguno (null = detectar por el nombre).
        Schema::table('users', function (Blueprint $table) {
            $table->string('title', 10)->nullable()->after('name');
        });

        // Documentos tipo Drive: carpetas de un nivel y archivos.
        Schema::create('folders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('color', 20)->default('teal');
            $table->timestamps();
        });

        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('folder_id')->nullable()->constrained()->cascadeOnDelete(); // null = "Mi unidad"
            $table->string('name');
            $table->string('path');
            $table->string('mime', 120)->nullable();
            $table->unsignedBigInteger('size');
            $table->longText('text')->nullable(); // texto extraído para que el Dr. Molaris lo pueda leer
            $table->timestamps();
            $table->index(['user_id', 'folder_id']);
        });

        // Carpeta o documento que el alumno compartió con el asistente en ese mensaje.
        Schema::table('assistant_messages', function (Blueprint $table) {
            $table->json('context')->nullable()->after('actions');
        });
    }

    public function down(): void
    {
        Schema::table('assistant_messages', fn (Blueprint $table) => $table->dropColumn('context'));
        Schema::dropIfExists('documents');
        Schema::dropIfExists('folders');
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('title'));
    }
};
