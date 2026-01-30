
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { getUserData, updateUserData, type Patient } from '@/lib/data';
import { User, Calendar, Weight, Ruler, Save, ArrowLeft, FileText, LineChart, AreaChart, Gift } from 'lucide-react';
import { format, differenceInYears } from 'date-fns';
import { he } from 'date-fns/locale';
import Link from 'next/link';
import WeightHistoryChart from '@/components/weight-history-chart';
import HeightHistoryChart from '@/components/height-history-chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Timestamp } from 'firebase/firestore';
import { SimpleDatePicker } from '@/components/ui/simple-date-picker';


export default function PatientDetailsPage() {
  const { userData: loggedInUserData, loading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  
  const patientId = params.childId as string;
  
  const [patient, setPatient] = useState<Patient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [weight, setWeight] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [birthDate, setBirthDate] = useState<Date | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    const fetchPatientData = async () => {
      if (!patientId) return;

      // Authorization check
      if (loggedInUserData) {
          const isAuthorized = (loggedInUserData.role === 'nutritionist' && loggedInUserData.patientIds?.includes(patientId)) ||
                               (loggedInUserData.role === 'child' && loggedInUserData.id === patientId) ||
                               (loggedInUserData.role === 'parent' && loggedInUserData.patientIds?.includes(patientId));
          if (!isAuthorized) {
              console.warn("Unauthorized access to patient details:", { userId: loggedInUserData.id, patientId });
              return notFound();
          }
      } else {
        return router.push('/login');
      }

      setIsLoading(true);
      try {
        const patientData = await getUserData(patientId);
        if (patientData && patientData.role === 'child') {
          const patientWithDefaults = {
            ...patientData,
            joinDate: patientData.joinDate || Timestamp.now(),
            birthDate: patientData.birthDate || Timestamp.now(),
            weight: patientData.weight || 0,
            height: patientData.height || 0,
            weightHistory: patientData.weightHistory || [],
            heightHistory: patientData.heightHistory || [],
          } as Patient;

          setPatient(patientWithDefaults);
          setWeight(patientWithDefaults.weight?.toString() || '');
          setHeight(patientWithDefaults.height?.toString() || '');
          setBirthDate(patientWithDefaults.birthDate?.toDate());
        } else {
          toast({ variant: 'destructive', title: 'מטופל לא נמצא' });
          notFound();
        }
      } catch (error) {
        console.error('Failed to fetch patient data:', error);
        toast({ variant: 'destructive', title: 'שגיאה בטעינת נתוני המטופל' });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchPatientData();
  }, [patientId, toast, router, loggedInUserData, authLoading]);

  const handleSaveChanges = async () => {
    if (!patient) return;

    setIsSaving(true);
    const currentWeight = parseFloat(weight);
    const currentHeight = parseFloat(height);

    const newWeightHistoryEntry = { date: Timestamp.now(), weight: currentWeight };
    const newHeightHistoryEntry = { date: Timestamp.now(), height: currentHeight };
    
    const lastWeightEntry = patient.weightHistory && patient.weightHistory.length > 0
      ? patient.weightHistory[patient.weightHistory.length - 1]
      : null;
      
    const lastHeightEntry = patient.heightHistory && patient.heightHistory.length > 0
      ? patient.heightHistory[patient.heightHistory.length - 1]
      : null;

    let updatedWeightHistory = patient.weightHistory || [];
    if (!lastWeightEntry || lastWeightEntry.weight !== currentWeight) {
        updatedWeightHistory = [...updatedWeightHistory, newWeightHistoryEntry];
    }
    
    let updatedHeightHistory = patient.heightHistory || [];
    if (!lastHeightEntry || lastHeightEntry.height !== currentHeight) {
        updatedHeightHistory = [...updatedHeightHistory, newHeightHistoryEntry];
    }

    try {
      const updatedData: Partial<Patient> = {
        weight: currentWeight,
        height: currentHeight,
        weightHistory: updatedWeightHistory,
        heightHistory: updatedHeightHistory,
      };
      if (birthDate) {
        updatedData.birthDate = Timestamp.fromDate(birthDate);
      }
      
      await updateUserData(patient.id, updatedData);
      setPatient(prev => prev ? { ...prev, ...updatedData } : null);
      toast({ title: 'הפרטים נשמרו בהצלחה' });
    } catch (error) {
      console.error('Failed to save data:', error);
      toast({ variant: 'destructive', title: 'שגיאה בשמירת הנתונים' });
    } finally {
      setIsSaving(false);
    }
  };
  
  const calculateAge = (birthDate: Date | undefined) => {
    if (!birthDate) return 'לא ידוע';
    return differenceInYears(new Date(), birthDate);
  }

  if (isLoading || authLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/4" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!patient) {
    return null; // Or some "not found" component
  }
  
  const canEdit = loggedInUserData?.role === 'nutritionist';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-headline">פרטי מטופל/ת: {patient.displayName}</h1>
          <p className="text-muted-foreground">ניהול פרטים, מעקב וצפייה בתפריט.</p>
        </div>
        <Button asChild>
          <Link href={`/dashboard/children/${patientId}/menu`}>
            <FileText className="ml-2 h-4 w-4" />
            צפה בתפריט המטופל
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>פרטים אישיים</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-muted-foreground" />
              <span>{patient.displayName}</span>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <span>הצטרף/ה בתאריך: {patient.joinDate ? format(patient.joinDate.toDate(), 'd MMMM yyyy', { locale: he }) : 'לא ידוע'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Gift className="w-5 h-5 text-muted-foreground" />
              <span>גיל: {calculateAge(patient.birthDate?.toDate())}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>מדידות ופרטים</CardTitle>
            <CardDescription>עדכן את הגובה, המשקל ותאריך הלידה של המטופל/ת.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="height">גובה (ס"מ)</Label>
              <div className="relative">
                <Ruler className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input id="height" type="number" value={height} onChange={e => setHeight(e.target.value)} disabled={!canEdit} className="pr-10" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight">משקל (ק"ג)</Label>
              <div className="relative">
                <Weight className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input id="weight" type="number" value={weight} onChange={e => setWeight(e.target.value)} disabled={!canEdit} className="pr-10" />
              </div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="birthDate">תאריך לידה</Label>
              <SimpleDatePicker date={birthDate} onDateChange={setBirthDate} disabled={!canEdit} />
            </div>
             {canEdit && (
                 <div className="md:col-start-2">
                    <Button onClick={handleSaveChanges} disabled={isSaving} className="w-full">
                        <Save className="ml-2 h-4 w-4" />
                        {isSaving ? 'שומר...' : 'שמור שינויים'}
                    </Button>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      <Card>
          <CardHeader>
            <CardTitle>היסטוריית מדידות</CardTitle>
            <CardDescription>התקדמות המשקל והגובה של {patient.displayName} לאורך זמן.</CardDescription>
          </CardHeader>
          <CardContent>
             <Tabs defaultValue="weight">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="weight">
                        <LineChart className="ml-2 h-4 w-4"/>
                        היסטוריית משקל
                    </TabsTrigger>
                    <TabsTrigger value="height">
                        <AreaChart className="ml-2 h-4 w-4"/>
                        היסטוריית גובה
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="weight">
                     {patient.weightHistory && patient.weightHistory.length > 1 ? (
                        <WeightHistoryChart data={patient.weightHistory} />
                     ): (
                        <div className="text-center py-10 text-muted-foreground">
                            <p>אין מספיק נתונים להצגת גרף משקל.</p>
                            <p>יש לעדכן את המשקל לפחות פעמיים כדי לראות התקדמות.</p>
                        </div>
                     )}
                </TabsContent>
                <TabsContent value="height">
                     {patient.heightHistory && patient.heightHistory.length > 1 ? (
                        <HeightHistoryChart data={patient.heightHistory} />
                     ): (
                        <div className="text-center py-10 text-muted-foreground">
                            <p>אין מספיק נתונים להצגת גרף גובה.</p>
                            <p>יש לעדכן את הגובה לפחות פעמיים כדי לראות התקדמות.</p>
                        </div>
                     )}
                </TabsContent>
             </Tabs>
          </CardContent>
      </Card>

    </div>
  );
}
