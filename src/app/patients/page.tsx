
'use client';

import { redirect } from 'next/navigation';
import { useEffect } from 'react';

// This page's logic is now handled by /dashboard/children.
// We redirect to consolidate logic and avoid code duplication.
export default function PatientsRedirectPage() {
    useEffect(() => {
        redirect('/dashboard/children');
    }, []);
    
    return null; // Or a loading spinner
}
