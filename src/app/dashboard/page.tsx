
'use client';

import PatientDashboard from '@/components/patient-dashboard';
import NutritionistDashboard from '@/components/nutritionist-dashboard';
import ParentDashboard from '@/components/parent-dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !userData) {
    return (
       <div className="w-full max-w-4xl mx-auto space-y-6">
            <Skeleton className="h-12 w-1/2 mb-4" />
            <Skeleton className="h-64 w-full" />
        </div>
    );
  }

  switch (userData.role) {
    case 'child':
      return <PatientDashboard />;
    case 'parent':
      return <ParentDashboard />;
    case 'nutritionist':
      // By default, the nutritionist dashboard will be shown.
      // To see patients, they need to navigate to /patients
      return <NutritionistDashboard />;
    default:
      // Redirect to login or show an error if role is unknown
      router.push('/login');
      return null;
  }
}
