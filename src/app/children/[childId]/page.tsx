
'use client';

import { redirect, useParams } from 'next/navigation';
import { useEffect } from 'react';

export default function RedirectToDashboardChild() {
    const params = useParams<{ childId: string }>();
    const childId = params.childId;
    useEffect(() => {
        if (childId) {
            redirect(`/dashboard/children/${childId}`);
        }
    }, [childId]);
    return null;
}
