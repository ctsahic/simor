

'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Apple, BarChart2, Users, Settings, LogOut, Home, FileText } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

const pageTitles: { [key: string]: string } = {
  '/dashboard': 'ראשי',
  '/dashboard/menus': 'תפריטים',
  '/dashboard/children': 'מטופלים',
  '/dashboard/reports': 'דוחות',
  '/dashboard/settings': 'הגדרות',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, userData, loading } = useAuth();

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/login');
  };

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Loading...</p>
      </div>
    );
  }
  
  const getRoleInHebrew = (role: string | undefined) => {
    switch (role) {
        case 'child': return 'מטופל/ת';
        case 'parent': return 'הורה';
        case 'nutritionist': return 'תזונאי/ת';
        default: return 'טוען...';
    }
  }

  const getPageTitle = () => {
    const staticTitle = pageTitles[pathname];
    if (staticTitle) {
      return staticTitle;
    }
    if (pathname.match(/^\/dashboard\/children\/[^/]+$/)) {
      return 'פרטי מטופל';
    }
    if (pathname.match(/^\/dashboard\/children\/[^/]+\/menu$/)) {
      return 'תפריט מטופל';
    }
    if (pathname.startsWith('/dashboard/menus/')) {
      return 'עריכת תבנית';
    }
    return 'ראשי';
  }


  return (
    <SidebarProvider>
      <Sidebar side="right" collapsible="icon" className="no-print">
        <SidebarHeader>
          <Link href="/dashboard" className="flex items-center gap-2">
            <Apple className="w-8 h-8 text-primary" />
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
              <h2 className="font-bold text-lg font-headline">SimorED</h2>
            </div>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
             <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="ראשי" isActive={pathname === '/dashboard'}>
                <Link href="/dashboard">
                  <Home />
                  <span>ראשי</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {userData?.role === 'nutritionist' && (
              <>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="תפריטים" isActive={pathname.startsWith('/dashboard/menus')}>
                    <Link href="/dashboard/menus">
                      <FileText />
                      <span>תפריטים</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="מטופלים" isActive={pathname.startsWith('/dashboard/children')}>
                    <Link href="/dashboard/children">
                      <Users />
                      <span>מטופלים</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </>
            )}

            {userData?.role !== 'nutritionist' && (
              <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="התפריט שלי" isActive={pathname.startsWith('/dashboard/children/')}>
                    <Link href={`/dashboard/children/${user.uid}/menu`}>
                      <FileText />
                      <span>התפריט שלי</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
            )}

             <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="דוחות" isActive={pathname.startsWith('/dashboard/reports')}>
                 <Link href="/dashboard/reports">
                  <BarChart2 />
                  <span>דוחות</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <SidebarMenuButton asChild tooltip="הגדרות" isActive={pathname.startsWith('/dashboard/settings')}>
                <Link href="/dashboard/settings">
                  <Settings />
                  <span>הגדרות</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>

        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center gap-2 p-2">
            <Avatar>
              <AvatarImage src="https://placehold.co/40x40.png" data-ai-hint="woman smiling" alt="User" />
              <AvatarFallback></AvatarFallback>
            </Avatar>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
              <span className="font-semibold text-sm">{userData?.displayName || 'טוען...'}</span>
              <span className="text-xs text-muted-foreground">{getRoleInHebrew(userData?.role)}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="mr-auto group-data-[collapsible=icon]:hidden"
              onClick={handleSignOut}
              aria-label="התנתק"
            >
              <LogOut />
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-6 sticky top-0 z-40 no-print">
            <SidebarTrigger className="md:hidden"/>
            <h1 className="text-lg font-semibold">{getPageTitle()}</h1>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
