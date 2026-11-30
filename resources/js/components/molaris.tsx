import { cn } from '@/lib/utils';
import { ALL_TIPS } from '@/lib/wellness';
import { useState } from 'react';

export const MOLARIS_IMG = '/images/molaris.jpg';

/** Avatar redondo de la mascota Dr. Molaris. */
export function MolarisAvatar({ className }: { className?: string }) {
    return <img src={MOLARIS_IMG} alt="Dr. Molaris" className={cn('size-9 shrink-0 rounded-full object-cover object-top', className)} />;
}

/** Tarjetita del Dr. Molaris con un consejo al azar (barra lateral). Se oculta con la barra colapsada. */
export function MolarisTip() {
    const [tip] = useState(() => ALL_TIPS[Math.floor(Math.random() * ALL_TIPS.length)]);

    return (
        <div className="bg-tertiary-soft flex items-center gap-2 rounded-xl p-2 group-data-[collapsible=icon]:hidden">
            <MolarisAvatar />
            <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                    <span className="text-tertiary text-xs font-bold">Dr. Molaris</span>
                    <span className="bg-primary size-1.5 animate-pulse rounded-full" />
                </div>
                <p className="text-muted-foreground truncate text-xs" title={tip}>
                    “{tip}”
                </p>
            </div>
        </div>
    );
}
