

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getWeeklyMenuData, type DailyMenu, getUserData } from '@/lib/data';
import { DateRangePicker } from '@/components/date-range-picker';
import { DateRange } from 'react-day-picker';
import { addDays, format, isValid, parseISO } from 'date-fns';
import { he } from 'date-fns/locale';
import { FileText, Send, Smile, Frown, Printer } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

export default function PatientReportView() {
  const { user, userData } = useAuth();
  
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -6),
    to: new Date(),
  });
  
  const [reportData, setReportData] = useState<DailyMenu[] | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  
  const handleGenerateReport = useCallback(async () => {
    if (!user || !dateRange?.from || !dateRange?.to) return;
    
    setIsLoadingReport(true);
    setReportData(null);

    try {
      const data = await getWeeklyMenuData(user.uid, dateRange.from, dateRange.to);
      setReportData(data);
    } catch (error) {
      console.error("Failed to generate report:", error);
    } finally {
      setIsLoadingReport(false);
    }
  }, [user, dateRange]);
  
  useEffect(() => {
    if (user && dateRange?.from && dateRange?.to) {
        handleGenerateReport();
    }
  }, [user, dateRange, handleGenerateReport]);

  const renderFormattedDate = (dateString: string) => {
    const date = parseISO(dateString);
    if (isValid(date)) {
        return format(date, 'eeee, d MMMM yyyy', { locale: he });
    }
    return dateString;
  }
  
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


  const canGenerateReport = !!user;

  return (
    <div className="space-y-6">
      <Card className="no-print">
        <CardHeader>
          <CardTitle>הפקת דוח שבועי</CardTitle>
          <CardDescription>בחר טווח של 7 ימים כדי להפיק דוח צריכה. הדוח יכלול את כל הפריטים שאכלת וגם את אלו שלא.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <DateRangePicker date={dateRange} onDateChange={setDateRange} />
            <Button onClick={handleGenerateReport} disabled={isLoadingReport || !canGenerateReport} className="w-full sm:w-auto">
              <FileText className="ml-2 h-4 w-4" />
              {isLoadingReport ? 'מפיק דוח...' : 'הפק דוח'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoadingReport && (
          <Card>
              <CardHeader><Skeleton className="h-8 w-1/2" /></CardHeader>
              <CardContent className="space-y-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
              </CardContent>
          </Card>
      )}

      {reportData && (
        <Card className="printable-report">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>סיכום דוח</CardTitle>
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
            {reportData.length > 0 ? (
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
            ) : <p className="text-muted-foreground text-center py-8">לא נמצאו נתוני תפריט עבור טווח התאריכים שנבחר. יש לוודא שלמטופל/ת הוקצה תפריט בתאריכים אלו.</p>}

          </CardContent>
        </Card>
      )}
    </div>
  );
}
