
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft, BarChart2, FileText } from 'lucide-react';
import { useEffect, useState } from "react";
import { getUserData } from "@/lib/data";

export default function PatientDashboard() {
  const { userData, user } = useAuth();
  const [nutritionistName, setNutritionistName] = useState('');

  useEffect(() => {
    if (userData?.role === 'child' && userData.nutritionistId) {
        getUserData(userData.nutritionistId).then(nutritionist => {
            if (nutritionist) {
                setNutritionistName(nutritionist.displayName);
            }
        });
    }
  }, [userData]);


  return (
    <div className="space-y-6">
       <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground font-headline">ברוך הבא, {userData?.displayName || 'מטופל'}!</h1>
            <p className="text-muted-foreground">מכאן תוכל/י לראות את התפריט שלך ולהפיק דוחות שבועיים.</p>
            {nutritionistName && <p className="text-sm text-muted-foreground mt-1">מלווה על ידי: <span className="font-semibold">{nutritionistName}</span></p>}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
            <Link href={`/dashboard/children/${user?.uid}/menu`}>
                 <Card className="hover:border-primary/80 hover:shadow-lg transition-all h-full flex flex-col">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle>התפריט שלי להיום</CardTitle>
                            <FileText className="h-6 w-6 text-primary" />
                        </div>
                        <CardDescription>צפה וסמן מה אכלת היום מהתפריט שלך.</CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto">
                         <div className="flex items-center text-sm font-medium text-primary">
                            <span>עבור לתפריט</span>
                            <ArrowLeft className="h-4 w-4 mr-1" />
                        </div>
                    </CardContent>
                </Card>
            </Link>
             <Link href="/dashboard/reports">
                 <Card className="hover:border-primary/80 hover:shadow-lg transition-all h-full flex flex-col">
                    <CardHeader>
                         <div className="flex items-center justify-between">
                            <CardTitle>הדוחות שלי</CardTitle>
                            <BarChart2 className="h-6 w-6 text-primary" />
                        </div>
                        <CardDescription>הפק דוחות שבועיים ושלח אותם לתזונאי/ת שלך.</CardDescription>
                    </CardHeader>
                     <CardContent className="mt-auto">
                       <div className="flex items-center text-sm font-medium text-primary">
                            <span>עבור לדוחות</span>
                            <ArrowLeft className="h-4 w-4 mr-1" />
                        </div>
                    </CardContent>
                </Card>
            </Link>
        </div>
    </div>
  );
}
