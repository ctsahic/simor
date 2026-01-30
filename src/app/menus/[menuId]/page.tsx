
'use client';

import { redirect, useParams } from 'next/navigation';
import { useEffect } from 'react';

export default function RedirectToDashboardMenu() {
    const params = useParams<{ menuId: string }>();
    const menuId = params.menuId;
    useEffect(() => {
        if (menuId) {
            redirect(`/dashboard/menus/${menuId}`);
        }
    }, [menuId]);
    return null;
}
