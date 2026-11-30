<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Flashcard extends Model
{
    protected $fillable = ['front', 'back'];

    protected function casts(): array
    {
        return [
            'due_at' => 'datetime',
            'last_reviewed_at' => 'datetime',
            'ease' => 'float',
        ];
    }

    public function deck(): BelongsTo
    {
        return $this->belongsTo(Deck::class);
    }

    /** Tarjetas pendientes de repaso: nuevas o con fecha vencida. */
    public function scopeDue(Builder $query): Builder
    {
        return $query->where(fn ($q) => $q->whereNull('due_at')->orWhere('due_at', '<=', now()));
    }

    /**
     * Aplica una calificación de repaso (variante simple de SM-2).
     * 0 = Otra vez, 1 = Difícil, 2 = Bien, 3 = Fácil.
     */
    public function review(int $rating): void
    {
        $ease = $this->ease;

        if ($rating === 0) {
            $this->repetitions = 0;
            $this->interval_days = 0;
            $this->ease = max(1.3, $ease - 0.2);
            $this->due_at = now()->addMinutes(10);
        } else {
            $interval = match (true) {
                $this->repetitions === 0 => 1,
                $this->repetitions === 1 => 3,
                default => (int) round($this->interval_days * $ease),
            };

            if ($rating === 1) {
                $interval = max(1, (int) round(max($this->interval_days, 1) * 1.2));
                $this->ease = max(1.3, $ease - 0.15);
            } elseif ($rating === 3) {
                $interval = (int) round($interval * 1.3) + 1;
                $this->ease = $ease + 0.15;
            }

            $this->repetitions++;
            $this->interval_days = $interval;
            $this->due_at = now()->addDays($interval);
        }

        $this->last_reviewed_at = now();
        $this->save();
    }
}
