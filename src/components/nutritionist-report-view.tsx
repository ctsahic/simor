

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getWeeklyMenuData, type DailyMenu, type Patient, getAggregateConsumptionData, AggregateConsumptionData, MealItem } from '@/lib/data';
import { DateRangePicker } from '@/components/date-range-picker';
import { DateRange } from 'react-day-picker';
import { addDays, format, isValid, parseISO } from 'date-fns';
import { he } from 'date-fns/locale';
import { FileText, Frown, Smile, Users, Printer } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import ConsumptionSummaryChart from './consumption-summary-chart';


export default function NutritionistReportView() {
  const { userData, loading } = useAuth();
  
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -6),
    to: new Date(),
  });
  
  const [reportData, setReportData] = useState<DailyMenu[] | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isLoadingPatients, setIsLoadingPatients] = useState(false);
  const [highlightSelect, setHighlightSelect] = useState(false);


  useEffect(() => {
    const fetchPatients = async () => {
      if (userData?.role === 'nutritionist' && userData.patientIds && userData.patientIds.length > 0) {
        setIsLoadingPatients(true);
        try {
          const q = query(collection(db, 'users'), where('__name__', 'in', userData.patientIds));
          const querySnapshot = await getDocs(q);
          const patientData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Patient));
          setPatients(patientData);
          if (!selectedPatientId) {
            setHighlightSelect(true);
          }
        } catch (error) {
          console.error("Failed to fetch patients:", error);
        } finally {
          setIsLoadingPatients(false);
        }
      }
    };
    if (!loading && userData) {
      fetchPatients();
    }
  }, [userData, loading, selectedPatientId]);

  // Stop highlighting after a few seconds regardless of selection
  useEffect(() => {
    if (highlightSelect) {
      const timer = setTimeout(() => {
        setHighlightSelect(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [highlightSelect]);


  const handleGenerateReport = useCallback(async () => {
    if (!selectedPatientId || !dateRange?.from || !dateRange?.to) return;
    
    setIsLoadingReport(true);
    setReportData(null);

    try {
      const data = await getWeeklyMenuData(selectedPatientId, dateRange.from, dateRange.to);
      setReportData(data);
    } catch (error) {
      console.error("Failed to generate report:", error);
    } finally {
      setIsLoadingReport(false);
    }
  }, [dateRange, selectedPatientId]);
  
  const handlePatientSelect = (patientId: string) => {
    setSelectedPatientId(patientId);
    setHighlightSelect(false); // Stop animation on selection
  };

  const renderFormattedDate = (dateString: string) => {
    const date = parseISO(dateString);
    if (isValid(date)) {
        return format(date, 'eeee, d MMMM yyyy', { locale: he });
    }
    return dateString;
  }

  const consumptionData = useMemo(() => {
    if (!reportData) return null;
    return getAggregateConsumptionData(reportData);
  }, [reportData]);

  const canGenerateReport = !!selectedPatientId;

  const pageTitle = "צפייה בדוחות";
  const pageDescription = "בחר מטופל וטווח תאריכים כדי לצפות בדוח.";
  const buttonText = isLoadingReport ? 'טוען דוח...' : 'צפה בדוח';
  
  const selectedPatientName = useMemo(() => {
    if (!selectedPatientId) return '';
    return patients.find(p => p.id === selectedPatientId)?.displayName || '';
  }, [selectedPatientId, patients]);

  const getConsumptionSummaryForDay = (dailyMenu: DailyMenu) => {
    let consumed = 0;
    let notConsumed = 0;
    dailyMenu.menu.forEach(meal => {
        meal.items.forEach(item => {
            if (item.consumed) {
                consumed++;
            } else {
                notConsumed++;
            }
        });
    });
    return { consumed, notConsumed };
  }

  const defaultAccordionValue = useMemo(() => {
    if (!reportData || reportData.length === 0) return [];
    // The latest date is the last one since the data is sorted.
    return [reportData[reportData.length - 1].date];
  }, [reportData]);


  return (
    <div className="space-y-6">
      <Card className="no-print">
        <CardHeader>
          <CardTitle>{pageTitle}</CardTitle>
          <CardDescription>{pageDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-auto">
                <Select onValueChange={handlePatientSelect} disabled={isLoadingPatients}>
                    <SelectTrigger className={cn("w-full sm:w-[280px] transition-all", { "animate-blink-red": highlightSelect })}>
                        <Users className="h-4 w-4 ml-2 text-muted-foreground" />
                        <SelectValue placeholder={isLoadingPatients ? "טוען מטופלים..." : "בחר מטופל/ת..."} />
                    </SelectTrigger>
                    <SelectContent>
                        {patients.map(p => <SelectItem key={p.id} value={p.id}>{p.displayName}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <DateRangePicker date={dateRange} onDateChange={setDateRange} />
            <Button onClick={handleGenerateReport} disabled={isLoadingReport || !canGenerateReport} className="w-full sm:w-auto">
              <FileText className="ml-2 h-4 w-4" />
              {buttonText}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoadingReport && (
          <Card>
              <CardHeader><Skeleton className="h-8 w-1/2" /></CardHeader>
              <CardContent className="space-y-4">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
              </CardContent>
          </Card>
      )}

      {reportData && consumptionData && (
        <Card className="printable-report">
          <CardHeader>
             <CardTitle>סיכום צריכה</CardTitle>
             <CardDescription>
                סה"כ מנות שנאכלו ושלא נאכלו עבור המטופל/ת בטווח התאריכים שנבחר.
            </CardDescription>
          </CardHeader>
          <CardContent>
              <ConsumptionSummaryChart data={consumptionData}/>
          </CardContent>
        </Card>
      )}

      {reportData && reportData.length > 0 && (
        <Card className="printable-report">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>דוח מפורט</CardTitle>
                {dateRange?.from && dateRange?.to && (
                     <CardDescription>
                        הדוח מציג נתונים עבור התאריכים: {format(dateRange.from, 'PPP', { locale: he })} - {format(dateRange.to, 'PPP', { locale: he })}
                    </CardDescription>
                )}
              </div>
               <Button variant="outline" size="sm" onClick={() => window.print()} className="no-print">
                  <Printer className="ml-2 h-4 w-4" />
                  הדפס דוח
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
                 <Accordion type="multiple" defaultValue={defaultAccordionValue} className="w-full space-y-2">
                    {reportData.map((dailyMenu) => {
                       const summary = getConsumptionSummaryForDay(dailyMenu);
                       return (
                        <AccordionItem value={dailyMenu.date} key={dailyMenu.date} className="border-b-0">
                           <Card className='shadow-sm'>
                             <AccordionTrigger className="p-4 text-lg font-bold hover:no-underline bg-muted/50 rounded-lg data-[state=closed]:shadow-sm data-[state=open]:rounded-b-none accordion-trigger">
                                <div className='flex items-center justify-between w-full'>
                                    <span>{renderFormattedDate(dailyMenu.date)}</span>
                                    <div className='flex items-center gap-4 text-sm font-medium mr-auto ml-4'>
                                        <div className='flex items-center gap-1.5 text-green-600'>
                                            <Smile className='h-5 w-5' />
                                            <span>{summary.consumed}</span>
                                        </div>
                                         <div className='flex items-center gap-1.5 text-destructive'>
                                            <Frown className='h-5 w-5' />
                                            <span>{summary.notConsumed}</span>
                                        </div>
                                    </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-4 pt-2 accordion-content">
                                <div className="space-y-4">
                                    {dailyMenu.menu.map(meal => (
                                        <div key={meal.id} className="pl-4">
                                            <h4 className="font-semibold text-lg">{meal.mealType} <span className="text-sm text-muted-foreground">({meal.time})</span></h4>
                                            <div className="border-r-2 border-border mt-2 space-y-3 pr-4">
                                                {meal.items.map(item => (
                                                    <div key={item.id} className="flex flex-col">
                                                        <div className="flex items-center gap-2">
                                                            {item.consumed ? 
                                                                <Smile className="h-5 w-5 text-green-500" /> : 
                                                                <Frown className="h-5 w-5 text-destructive" />
                                                            }
                                                            <span className={cn(item.consumed ? 'text-green-600' : 'text-destructive font-bold')}>
                                                                {item.name} ({item.servings})
                                                            </span>
                                                        </div>
                                                        {item.comment && (
                                                            <p className="text-sm text-muted-foreground italic mt-1 mr-7 bg-muted/50 p-2 rounded-md">
                                                                "{item.comment}"
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </AccordionContent>
                           </Card>
                        </AccordionItem>
                       )
                    })}
                 </Accordion>
          </CardContent>
        </Card>
      )}

       {reportData && reportData.length === 0 && (
         <Card>
            <CardContent>
                 <p className="text-muted-foreground text-center py-8">לא נמצאו נתוני תפריט עבור טווח התאריכים שנבחר. יש לוודא שלמטופל/ת הוקצה תפריט בתאריכים אלו.</p>
            </CardContent>
         </Card>
       )}
    </div>
  );
}
