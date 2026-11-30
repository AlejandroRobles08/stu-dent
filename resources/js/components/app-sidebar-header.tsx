import { Breadcrumbs } from '@/components/breadcrumbs';
import { ThemeToggle } from '@/components/theme-toggle';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserInfo } from '@/components/user-info';
import { type BreadcrumbItem as BreadcrumbItemType, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const { auth } = usePage<SharedData>().props;

    return (
        <header className="bg-background/85 sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
                <ThemeToggle />
                <span className="bg-primary-soft text-primary hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex">
                    <span className="bg-primary size-2 animate-pulse rounded-full" />
                    Odontología
                </span>
                <Link href={route('profile.edit')} className="flex items-center gap-2 md:min-w-36 [&>div:last-child]:hidden md:[&>div:last-child]:grid">
                    <UserInfo user={auth.user} />
                </Link>
            </div>
        </header>
    );
}
