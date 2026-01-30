
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";

export default function ParentDashboard() {
  const { userData } = useAuth();

  return (
    <Card>
      <CardHeader>
        <CardTitle>ברוך הבא, {userData?.displayName || 'הורה'}</CardTitle>
        <CardDescription>
          כאן תוכל לראות את הדוחות וההתקדמות של הילדים שלך.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p>בקרוב יוצגו כאן דוחות מפורטים...</p>
      </CardContent>
    </Card>
  );
}
