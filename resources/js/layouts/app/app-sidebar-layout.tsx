import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { FlashToaster } from '@/components/flash-toast';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { MolarisAssistant } from '@/components/molaris-assistant';
import { useReminders } from '@/hooks/use-reminders';
import { type BreadcrumbItem } from '@/types';

export default function AppSidebarLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItem[] }) {
    useReminders();

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {/* Espacio inferior para que la barra de pestañas y el botón del asistente no tapen el contenido */}
                <div className="flex flex-1 flex-col pb-36 md:pb-24">{children}</div>
            </AppContent>
            <MobileBottomNav />
            <MolarisAssistant />
            <FlashToaster />
        </AppShell>
    );
}
