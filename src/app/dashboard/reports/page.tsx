
'use client';

import { useAuth } from '@/lib/auth';
import { Skeleton } from '@/components/ui/skeleton';
import NutritionistReportView from '@/components/nutritionist-report-view';
import PatientReportView from '@/components/patient-report-view';

export default function ReportsPage() {
  const { userData, loading } = useAuth();

  if (loading || !userData) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/4" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (userData.role === 'nutritionist') {
    return <NutritionistReportView />;
  }

  // Default to patient view for 'child' and 'parent' roles
  return <PatientReportView />;
}
