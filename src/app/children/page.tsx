
'use client';

import { redirect } from 'next/navigation';
import { useEffect } from 'react';

export default function RedirectToDashboardChildren() {
    useEffect(() => {
        redirect('/dashboard/children');
    }, []);
    return null;
}
