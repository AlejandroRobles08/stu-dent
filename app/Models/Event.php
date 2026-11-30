<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Event extends Model
{
    public const TYPES = ['clase', 'clinica', 'examen', 'estudio', 'otro'];

    protected $fillable = ['title', 'type', 'starts_at', 'ends_at', 'location', 'notes', 'reminder_minutes'];

    protected function casts(): array
    {
        // Formato sin zona horaria: el navegador lo interpreta como hora local.
        return [
            'starts_at' => 'datetime:Y-m-d\TH:i',
            'ends_at' => 'datetime:Y-m-d\TH:i',
            'reminder_minutes' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
