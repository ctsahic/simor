
'use client';

import { redirect } from 'next/navigation';
import { useEffect } from 'react';

export default function RedirectToDashboardReports() {
    useEffect(() => {
        redirect('/dashboard/reports');
    }, []);
    return null;
}
