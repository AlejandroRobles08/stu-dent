import { isNavActive, mainNavItems } from '@/components/app-sidebar';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';

/** Barra de pestañas inferior para celulares (se oculta desde tablet en adelante). */
export function MobileBottomNav() {
    const page = usePage();

    return (
        <nav className="bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
            <ul className="grid grid-cols-6">
                {mainNavItems.map((item) => {
                    const active = isNavActive(item, page.url);
                    return (
                        <li key={item.url}>
                            <Link
                                href={item.url}
                                className={cn(
                                    'flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
                                    active ? 'text-primary' : 'text-muted-foreground',
                                )}
                            >
                                {item.icon && <item.icon className={cn('size-5', active && 'stroke-[2.5]')} />}
                                {item.title}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
