import InputError from '@/components/input-error';
import { MolarisAvatar } from '@/components/molaris';
import { openMolaris } from '@/components/molaris-assistant';
import PageHeader from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { DECK_COLORS } from '@/lib/study';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, DeckColor, DocumentFile, Folder } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Download,
    File as FileIcon,
    FileImage,
    FileSpreadsheet,
    FileText,
    FolderInput,
    FolderOpen,
    FolderPlus,
    HardDrive,
    LoaderCircle,
    MoreVertical,
    Pencil,
    Presentation,
    Trash2,
    Upload,
} from 'lucide-react';
import { type DragEvent, FormEventHandler, useEffect, useRef, useState } from 'react';

interface Props {
    folders: Folder[];
    folder: Folder | null;
    documents: DocumentFile[];
    usedBytes: number;
    quotaBytes: number;
    extensions: string[];
    maxFileMb: number;
}

/* ---------- Utilidades ---------- */

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function fileIcon(doc: DocumentFile) {
    const ext = doc.name.split('.').pop()?.toLowerCase() ?? '';
    if (doc.mime?.startsWith('image/'))
        return { Icon: FileImage, className: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' };
    if (ext === 'pdf') return { Icon: FileText, className: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' };
    if (['doc', 'docx', 'txt', 'md'].includes(ext))
        return { Icon: FileText, className: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' };
    if (['ppt', 'pptx'].includes(ext))
        return { Icon: Presentation, className: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' };
    if (['xls', 'xlsx', 'csv'].includes(ext))
        return { Icon: FileSpreadsheet, className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' };
    return { Icon: FileIcon, className: 'bg-muted text-muted-foreground' };
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- Diálogo de carpeta ---------- */

function FolderDialog({ open, onOpenChange, folder }: { open: boolean; onOpenChange: (o: boolean) => void; folder?: Folder | null }) {
    const { data, setData, post, put, processing, errors, clearErrors } = useForm<{ name: string; color: DeckColor }>({ name: '', color: 'teal' });

    useEffect(() => {
        if (!open) return;
        clearErrors();
        setData({ name: folder?.name ?? '', color: folder?.color ?? 'teal' });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, folder]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };
        if (folder) put(route('folders.update', folder.id), options);
        else post(route('folders.store'), options);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[calc(100%-1.5rem)] rounded-lg">
                <DialogHeader>
                    <DialogTitle>{folder ? 'Editar carpeta' : 'Nueva carpeta'}</DialogTitle>
                </DialogHeader>
                <form id="folder-form" onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="folder-name">Nombre</Label>
                        <Input
                            id="folder-name"
                            required
                            autoFocus
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Ej. Endodoncia · 5.º semestre"
                        />
                        <InputError message={errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label>Color</Label>
                        <div className="flex gap-2">
                            {(Object.keys(DECK_COLORS) as DeckColor[]).map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    aria-label={c}
                                    onClick={() => setData('color', c)}
                                    className={cn('flex size-8 items-center justify-center rounded-full text-white', DECK_COLORS[c].swatch)}
                                >
                                    {data.color === c && <Check className="size-4" />}
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type="submit" form="folder-form" disabled={processing}>
                        {processing && <LoaderCircle className="size-4 animate-spin" />}
                        {folder ? 'Guardar' : 'Crear carpeta'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/* ---------- Botón del Dr. Molaris ---------- */

function AskMolarisButton({ onClick, label = 'Preguntar al Dr. Molaris', compact }: { onClick: () => void; label?: string; compact?: boolean }) {
    return (
        <button
            type="button"
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClick();
            }}
            title={label}
            aria-label={label}
            className={cn(
                'bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground inline-flex shrink-0 items-center gap-1.5 rounded-full text-xs font-semibold transition',
                compact ? 'p-0.5 pr-2.5' : 'p-0.5 pr-3',
            )}
        >
            <MolarisAvatar className="bg-background size-6" />
            {compact ? 'Molaris' : label}
        </button>
    );
}

/* ---------- Página ---------- */

export default function DocumentsIndex({ folders, folder, documents, usedBytes, quotaBytes, extensions, maxFileMb }: Props) {
    const [folderDialog, setFolderDialog] = useState<{ open: boolean; folder: Folder | null }>({ open: false, folder: null });
    const [dragging, setDragging] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);
    const upload = useForm<{ folder_id: number | null; files: File[] }>({ folder_id: null, files: [] });
    const uploadErrors = Object.entries(upload.errors)
        .filter(([k]) => k === 'files' || k.startsWith('files.'))
        .map(([, v]) => v);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Documentos', href: route('documents.index') },
        ...(folder ? [{ title: folder.name, href: route('documents.folder', folder.id) }] : []),
    ];

    const sendFiles = (list: FileList | File[] | null) => {
        const files = Array.from(list ?? []);
        if (files.length === 0) return;
        upload.transform(() => ({ folder_id: folder?.id ?? null, files }));
        upload.post(route('documents.store'), {
            forceFormData: true,
            preserveScroll: true,
            onFinish: () => {
                if (fileInput.current) fileInput.current.value = '';
            },
        });
    };

    const onDrop = (e: DragEvent) => {
        e.preventDefault();
        setDragging(false);
        sendFiles(e.dataTransfer.files);
    };

    const askFolder = (f: Folder) =>
        openMolaris(`Resúmeme los puntos clave de la carpeta «${f.name}» y dime qué temas debería repasar primero.`, {
            type: 'folder',
            id: f.id,
            name: f.name,
        });

    const askDocument = (d: DocumentFile) =>
        openMolaris(d.readable ? `Resúmeme «${d.name}» en puntos clave.` : `¿Qué puedes decirme de «${d.name}»?`, {
            type: 'document',
            id: d.id,
            name: d.name,
        });

    const deleteFolder = (f: Folder) => {
        if (confirm(`¿Eliminar la carpeta «${f.name}» y todos sus archivos?`)) router.delete(route('folders.destroy', f.id));
    };

    const renameDocument = (d: DocumentFile) => {
        const name = prompt('Nuevo nombre del archivo', d.name)?.trim();
        if (name && name !== d.name) router.put(route('documents.update', d.id), { name }, { preserveScroll: true });
    };

    const moveDocument = (d: DocumentFile, folderId: number | null) =>
        router.put(route('documents.update', d.id), { folder_id: folderId }, { preserveScroll: true });

    const deleteDocument = (d: DocumentFile) => {
        if (confirm(`¿Eliminar «${d.name}»?`)) router.delete(route('documents.destroy', d.id), { preserveScroll: true });
    };

    const usedPct = Math.min(100, (usedBytes / quotaBytes) * 100);
    const color = folder ? (DECK_COLORS[folder.color] ?? DECK_COLORS.teal) : null;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={folder ? `${folder.name} · Documentos` : 'Documentos'} />
            <div
                className="relative flex flex-1 flex-col gap-5 p-4 md:p-6"
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={(e) => {
                    if (e.currentTarget === e.target) setDragging(false);
                }}
                onDrop={onDrop}
            >
                {/* Zona para soltar archivos */}
                {dragging && (
                    <div className="border-primary bg-primary-soft/80 pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed backdrop-blur-sm">
                        <Upload className="text-primary size-10" />
                        <p className="text-primary font-semibold">Suelta tus archivos para subirlos{folder ? ` a «${folder.name}»` : ''}</p>
                    </div>
                )}

                <input
                    ref={fileInput}
                    type="file"
                    multiple
                    hidden
                    accept={extensions.map((e) => `.${e}`).join(',')}
                    onChange={(e) => sendFiles(e.target.files)}
                />

                {folder ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <Button asChild variant="ghost" size="icon" aria-label="Volver a Documentos">
                                <Link href={route('documents.index')}>
                                    <ArrowLeft className="size-4" />
                                </Link>
                            </Button>
                            <span
                                className={cn(
                                    'flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm',
                                    color!.card,
                                )}
                            >
                                <FolderOpen className="size-5" />
                            </span>
                            <div className="min-w-0">
                                <h1 className="truncate text-xl font-bold tracking-tight md:text-2xl">{folder.name}</h1>
                                <p className="text-muted-foreground text-sm">
                                    {documents.length} {documents.length === 1 ? 'archivo' : 'archivos'}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <AskMolarisButton onClick={() => askFolder(folder)} />
                            <Button onClick={() => fileInput.current?.click()} disabled={upload.processing}>
                                {upload.processing ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />} Subir
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="icon" aria-label="Opciones de la carpeta">
                                        <MoreVertical className="size-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setFolderDialog({ open: true, folder })}>
                                        <Pencil className="size-4" /> Editar carpeta
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="text-destructive" onClick={() => deleteFolder(folder)}>
                                        <Trash2 className="size-4" /> Eliminar carpeta
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                ) : (
                    <PageHeader
                        title="Documentos"
                        icon={HardDrive}
                        iconClassName="bg-primary text-primary-foreground"
                        description="Guarda tus apuntes, PDFs y presentaciones por materia. El Dr. Molaris puede leerlos contigo."
                        actions={
                            <>
                                <Button variant="outline" onClick={() => setFolderDialog({ open: true, folder: null })}>
                                    <FolderPlus className="size-4" /> Nueva carpeta
                                </Button>
                                <Button onClick={() => fileInput.current?.click()} disabled={upload.processing}>
                                    {upload.processing ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />} Subir
                                    archivos
                                </Button>
                            </>
                        }
                    />
                )}

                {/* Espacio usado y errores de subida */}
                <div className="grid gap-1.5">
                    <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                        <div className={cn('h-full rounded-full', usedPct > 90 ? 'bg-destructive' : 'bg-primary')} style={{ width: `${usedPct}%` }} />
                    </div>
                    <p className="text-muted-foreground text-xs">
                        {formatBytes(usedBytes)} de {formatBytes(quotaBytes)} usados · Máx. {maxFileMb} MB por archivo · Arrastra archivos aquí para
                        subirlos
                    </p>
                    {uploadErrors.map((err, i) => (
                        <InputError key={i} message={err} />
                    ))}
                </div>

                {/* Carpetas (solo en Mi unidad) */}
                {!folder && (
                    <section className="grid gap-3">
                        <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">Carpetas</h2>
                        {folders.length === 0 ? (
                            <button
                                type="button"
                                onClick={() => setFolderDialog({ open: true, folder: null })}
                                className="text-muted-foreground hover:border-primary hover:text-primary flex items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-sm transition"
                            >
                                <FolderPlus className="size-5" /> Crea una carpeta por materia: Anatomía, Periodoncia, Farmacología…
                            </button>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {folders.map((f) => {
                                    const c = DECK_COLORS[f.color] ?? DECK_COLORS.teal;
                                    return (
                                        <Link
                                            key={f.id}
                                            href={route('documents.folder', f.id)}
                                            className="card-soft hover:border-primary/40 group flex items-center gap-3 p-3 transition"
                                        >
                                            <span
                                                className={cn(
                                                    'flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white',
                                                    c.card,
                                                )}
                                            >
                                                <FolderOpen className="size-5" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-semibold">{f.name}</p>
                                                <p className="text-muted-foreground text-xs">
                                                    {f.documents_count ?? 0} {f.documents_count === 1 ? 'archivo' : 'archivos'} ·{' '}
                                                    {formatBytes(Number(f.documents_sum_size ?? 0))}
                                                </p>
                                            </div>
                                            <AskMolarisButton
                                                compact
                                                onClick={() => askFolder(f)}
                                                label={`Preguntar al Dr. Molaris sobre «${f.name}»`}
                                            />
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {/* Archivos */}
                <section className="grid gap-3">
                    {!folder && <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">Archivos sueltos</h2>}
                    {documents.length === 0 ? (
                        <button
                            type="button"
                            onClick={() => fileInput.current?.click()}
                            className="text-muted-foreground hover:border-primary hover:text-primary flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm transition"
                        >
                            <Upload className="size-8" />
                            <span className="font-medium">{folder ? 'Esta carpeta está vacía' : 'Aún no tienes archivos sueltos'}</span>
                            <span>Haz clic o arrastra PDF, Word, PowerPoint, imágenes…</span>
                        </button>
                    ) : (
                        <ul className="card-soft divide-y overflow-hidden">
                            {documents.map((d) => {
                                const { Icon, className } = fileIcon(d);
                                return (
                                    <li key={d.id} className="flex items-center gap-3 p-3">
                                        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', className)}>
                                            <Icon className="size-5" />
                                        </span>
                                        <a
                                            href={route('documents.download', d.id)}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="min-w-0 flex-1 hover:underline"
                                        >
                                            <p className="truncate text-sm font-medium">{d.name}</p>
                                            <p className="text-muted-foreground text-xs">
                                                {formatBytes(d.size)} · {formatDate(d.created_at)}
                                                {!d.readable && ' · El Dr. Molaris no puede leer su texto'}
                                            </p>
                                        </a>
                                        <AskMolarisButton
                                            compact
                                            onClick={() => askDocument(d)}
                                            label={`Preguntar al Dr. Molaris sobre «${d.name}»`}
                                        />
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" aria-label={`Opciones de ${d.name}`}>
                                                    <MoreVertical className="size-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-52">
                                                <DropdownMenuItem asChild>
                                                    <a href={route('documents.download', { document: d.id, descargar: 1 })}>
                                                        <Download className="size-4" /> Descargar
                                                    </a>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => renameDocument(d)}>
                                                    <Pencil className="size-4" /> Renombrar
                                                </DropdownMenuItem>
                                                {(folders.length > 0 || d.folder_id) && (
                                                    <>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuLabel className="text-muted-foreground flex items-center gap-1.5 text-xs font-normal">
                                                            <FolderInput className="size-3.5" /> Mover a
                                                        </DropdownMenuLabel>
                                                        {d.folder_id && (
                                                            <DropdownMenuItem onClick={() => moveDocument(d, null)}>
                                                                Archivos sueltos
                                                            </DropdownMenuItem>
                                                        )}
                                                        {folders
                                                            .filter((f) => f.id !== d.folder_id)
                                                            .map((f) => (
                                                                <DropdownMenuItem key={f.id} onClick={() => moveDocument(d, f.id)}>
                                                                    <span className={cn('size-2.5 rounded-full', DECK_COLORS[f.color]?.swatch)} />{' '}
                                                                    {f.name}
                                                                </DropdownMenuItem>
                                                            ))}
                                                    </>
                                                )}
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem className="text-destructive" onClick={() => deleteDocument(d)}>
                                                    <Trash2 className="size-4" /> Eliminar
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </div>

            <FolderDialog open={folderDialog.open} folder={folderDialog.folder} onOpenChange={(open) => setFolderDialog((s) => ({ ...s, open }))} />
        </AppLayout>
    );
}
