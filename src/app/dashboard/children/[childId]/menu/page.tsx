
'use client';

import ChildMenu from '@/components/child-menu';
import { useAuth } from '@/lib/auth';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ChildMenuPage() {
  const { userData, loading } = useAuth();
  const router = useRouter();
  const params = useParams<{ childId: string }>();
  const patientId = params.childId;
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    // Only perform authorization check if auth loading is complete and we have user data.
    if (!loading && userData) {
      const authorized =
        (userData.role === 'nutritionist' && userData.patientIds?.includes(patientId)) ||
        (userData.role === 'child' && userData.id === patientId) ||
        (userData.role === 'parent' && userData.patientIds?.includes(patientId));

      setIsAuthorized(authorized);

      if (!authorized) {
        console.warn("Unauthorized access attempt for menu:", {
          userId: userData.id,
          userRole: userData.role,
          targetPatientId: patientId,
        });
        // Redirect only if we have determined the user is not authorized.
        router.push('/dashboard');
      }
    }
     // If loading is finished and there's no user, they should be at login anyway,
     // but this is a safeguard.
    if (!loading && !userData) {
      router.push('/login');
    }
  }, [userData, patientId, router, loading]);


  if (loading || isAuthorized === null) {
    // Show a loading state while we are authenticating or checking authorization.
    return <div>טוען נתונים...</div>;
  }

  if (!isAuthorized) {
    // This part will likely not be reached due to the redirect in useEffect,
    // but it's good practice as a fallback.
    return <div>אין לך הרשאת גישה לדף זה.</div>;
  }

  // If authorized, render the child menu.
  return <ChildMenu patientId={patientId} />;
}
