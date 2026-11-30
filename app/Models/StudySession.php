<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudySession extends Model
{
    public const MODES = ['libre', 'pomodoro', 'examen'];

    protected $fillable = ['subject', 'mode', 'duration_seconds', 'started_at'];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime:Y-m-d\TH:i',
            'duration_seconds' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
