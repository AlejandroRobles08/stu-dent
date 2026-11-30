<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Document extends Model
{
    protected $fillable = ['folder_id', 'name', 'path', 'mime', 'size', 'text'];

    /** El texto extraído puede ser muy largo: no se manda a las páginas. */
    protected $hidden = ['text', 'path'];

    protected $appends = ['readable'];

    protected static function booted(): void
    {
        // Al borrar el registro también se borra el archivo.
        static::deleting(fn (Document $d) => Storage::disk('local')->delete($d->path));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function folder(): BelongsTo
    {
        return $this->belongsTo(Folder::class);
    }

    /** Si el Dr. Molaris puede leer su contenido. */
    public function getReadableAttribute(): bool
    {
        return filled($this->attributes['text'] ?? null);
    }
}
