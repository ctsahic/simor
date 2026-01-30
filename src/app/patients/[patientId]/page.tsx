
'use client';

import { redirect, useParams } from 'next/navigation';
import { useEffect } from 'react';

// This page's logic is now handled by /dashboard/children/[childId]
// We can redirect to consolidate logic and avoid code duplication.
// This also simplifies the navigation logic in the dashboard layout.
export default function PatientMenuRedirectPage() {
    const params = useParams<{ patientId: string }>();
    const patientId = params.patientId;

    useEffect(() => {
        if (patientId) {
            redirect(`/dashboard/children/${patientId}`);
        }
    }, [patientId]);
    
    return null; // Or a loading spinner
}
