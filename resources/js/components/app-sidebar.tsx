import { MolarisTip } from '@/components/molaris';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { CalendarDays, FolderOpen, Home, Layers, Sprout, Timer } from 'lucide-react';
import AppLogo from './app-logo';

export const mainNavItems: NavItem[] = [
    { title: 'Inicio', url: '/dashboard', icon: Home },
    { title: 'Calendario', url: '/calendario', icon: CalendarDays },
    { title: 'Cronómetro', url: '/cronometro', icon: Timer },
    { title: 'Flashcards', url: '/flashcards', icon: Layers, match: ['/mazos'] },
    { title: 'Documentos', url: '/documentos', icon: FolderOpen },
    { title: 'Bienestar', url: '/bienestar', icon: Sprout },
];

export function isNavActive(item: NavItem, currentUrl: string): boolean {
    const path = currentUrl.split('?')[0];
    return path === item.url || [item.url, ...(item.match ?? [])].some((prefix) => path.startsWith(prefix + '/'));
}

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="gap-3 pt-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard">
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <MolarisTip />
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
