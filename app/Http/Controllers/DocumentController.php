<?php

namespace App\Http\Controllers;

use App\Models\Deck;
use App\Models\Document;
use App\Models\Folder;
use App\Support\DocumentText;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Documentos tipo Drive: carpetas de un nivel y archivos que el Dr. Molaris puede leer. */
class DocumentController extends Controller
{
    /** Espacio por cuenta (es una demo). */
    public const QUOTA_BYTES = 200 * 1024 * 1024;

    public const MAX_FILE_KB = 20 * 1024;

    public const EXTENSIONS = ['pdf', 'docx', 'doc', 'pptx', 'ppt', 'xlsx', 'xls', 'txt', 'md', 'csv', 'jpg', 'jpeg', 'png', 'webp', 'gif'];

    public function index(Request $request, ?Folder $folder = null): Response
    {
        if ($folder) {
            $this->authorizeOwner($request, $folder);
        }
        $user = $request->user();

        return Inertia::render('documents/index', [
            'folders' => $user->folders()->withCount('documents')->withSum('documents', 'size')->orderBy('name')->get(),
            'folder' => $folder,
            'documents' => $user->documents()
                ->where('folder_id', $folder?->id)
                ->latest()
                ->get(['id', 'folder_id', 'name', 'mime', 'size', 'created_at', 'text']),
            'usedBytes' => (int) $user->documents()->sum('size'),
            'quotaBytes' => self::QUOTA_BYTES,
            'extensions' => self::EXTENSIONS,
            'maxFileMb' => self::MAX_FILE_KB / 1024,
        ]);
    }

    /* ---------- Carpetas ---------- */

    public function storeFolder(Request $request): RedirectResponse
    {
        $folder = $request->user()->folders()->create($this->validatedFolder($request));

        return redirect()->route('documents.folder', $folder)->with('success', 'Carpeta creada.');
    }

    public function updateFolder(Request $request, Folder $folder): RedirectResponse
    {
        $this->authorizeOwner($request, $folder);
        $folder->update($this->validatedFolder($request));

        return back()->with('success', 'Carpeta actualizada.');
    }

    public function destroyFolder(Request $request, Folder $folder): RedirectResponse
    {
        $this->authorizeOwner($request, $folder);
        // Uno por uno para que también se borren los archivos del disco.
        $folder->documents()->get()->each->delete();
        $folder->delete();

        return redirect()->route('documents.index')->with('success', 'Carpeta eliminada.');
    }

    /* ---------- Archivos ---------- */

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'folder_id' => ['nullable', Rule::exists('folders', 'id')->where('user_id', $user->id)],
            'files' => ['required', 'array', 'min:1', 'max:10'],
            'files.*' => ['file', 'max:'.self::MAX_FILE_KB, 'extensions:'.implode(',', self::EXTENSIONS)],
        ], [
            'files.*.max' => 'Cada archivo puede pesar máximo '.(self::MAX_FILE_KB / 1024).' MB.',
            'files.*.extensions' => 'Tipo de archivo no permitido.',
        ]);

        $incoming = collect($data['files'])->sum(fn ($f) => $f->getSize());
        if ($user->documents()->sum('size') + $incoming > self::QUOTA_BYTES) {
            return back()->withErrors(['files' => 'No hay espacio suficiente: el límite es de '.(self::QUOTA_BYTES / 1024 / 1024).' MB por cuenta.']);
        }

        foreach ($data['files'] as $file) {
            $extension = strtolower($file->getClientOriginalExtension());
            $user->documents()->create([
                'folder_id' => $data['folder_id'] ?? null,
                'name' => mb_substr($file->getClientOriginalName(), 0, 200),
                'path' => $file->store("documents/{$user->id}", 'local'),
                'mime' => $file->getMimeType(),
                'size' => $file->getSize(),
                'text' => DocumentText::extract($file->getRealPath(), $extension),
            ]);
        }

        $count = count($data['files']);

        return back()->with('success', $count === 1 ? 'Archivo subido.' : "{$count} archivos subidos.");
    }

    /** Renombrar o mover a otra carpeta. */
    public function update(Request $request, Document $document): RedirectResponse
    {
        $this->authorizeOwner($request, $document);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:200'],
            'folder_id' => ['sometimes', 'nullable', Rule::exists('folders', 'id')->where('user_id', $request->user()->id)],
        ]);
        $document->update($data);

        return back()->with('success', array_key_exists('folder_id', $data) ? 'Archivo movido.' : 'Archivo renombrado.');
    }

    public function destroy(Request $request, Document $document): RedirectResponse
    {
        $this->authorizeOwner($request, $document);
        $document->delete();

        return back()->with('success', 'Archivo eliminado.');
    }

    /** Abre el archivo en el navegador (PDF e imágenes) o lo descarga (lo demás). */
    public function download(Request $request, Document $document): StreamedResponse
    {
        $this->authorizeOwner($request, $document);
        $disk = Storage::disk('local');
        abort_unless($disk->exists($document->path), 404);

        $inline = str_starts_with((string) $document->mime, 'image/') || $document->mime === 'application/pdf';

        return $inline && ! $request->boolean('descargar')
            ? $disk->response($document->path, $document->name, ['Content-Type' => $document->mime])
            : $disk->download($document->path, $document->name);
    }

    private function validatedFolder(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'color' => ['required', Rule::in(Deck::COLORS)],
        ]);
    }

    private function authorizeOwner(Request $request, Folder|Document $model): void
    {
        abort_unless($model->user_id === $request->user()->id, 404);
    }
}
