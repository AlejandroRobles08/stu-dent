import { cn } from '@/lib/utils';
import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

/** Encabezado de sección al estilo del diseño de Stitch: ícono en recuadro de color + título. */
export default function PageHeader({
    title,
    description,
    actions,
    icon: Icon,
    iconClassName = 'bg-primary text-primary-foreground',
}: {
    title: string;
    description?: string;
    actions?: ReactNode;
    icon?: LucideIcon;
    iconClassName?: string;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
                {Icon && (
                    <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl shadow-sm', iconClassName)}>
                        <Icon className="size-5" />
                    </span>
                )}
                <div className="min-w-0">
                    <h1 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h1>
                    {description && <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>}
                </div>
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}
