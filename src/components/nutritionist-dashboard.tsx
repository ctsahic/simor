
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { BarChart2, FileText, Users, Search, SortAsc, SortDesc } from 'lucide-react';
import { getMenuTemplates, getConsumptionSummaryForPatients, type PatientConsumptionSummary } from '@/lib/data';
import { type Nutritionist } from '@/lib/data';
import { Skeleton } from './ui/skeleton';
import ConsumptionSummaryChart from './consumption-summary-chart';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';


export default function NutritionistDashboard() {
  const { userData } = useAuth();
  
  const [patientCount, setPatientCount] = useState(0);
  const [templateCount, setTemplateCount] = useState(0);
  const [consumptionData, setConsumptionData] = useState<PatientConsumptionSummary[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    async function fetchData() {
        if (!userData || userData.role !== 'nutritionist') return;

        setIsLoading(true);
        try {
            const nutritionistData = userData as Nutritionist;
            const patientIds = nutritionistData.patientIds || [];
            setPatientCount(patientIds.length);

            const templatesPromise = getMenuTemplates(userData.id);
            const consumptionPromise = patientIds.length > 0 ? getConsumptionSummaryForPatients(patientIds) : Promise.resolve([]);

            const [templates, consumption] = await Promise.all([templatesPromise, consumptionPromise]);
            
            setTemplateCount(templates.length);
            setConsumptionData(consumption);

        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
        } finally {
            setIsLoading(false);
        }
    }
    fetchData();
  }, [userData]);

  const filteredAndSortedData = useMemo(() => {
    if (!consumptionData) return [];
    
    return consumptionData
      .filter(patient => 
        patient.patientName.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => {
        if (sortOrder === 'asc') {
          return a.patientName.localeCompare(b.patientName, 'he');
        } else {
          return b.patientName.localeCompare(a.patientName, 'he');
        }
      });
  }, [consumptionData, searchTerm, sortOrder]);


  const StatCard = ({ href, icon, title, value, description, isLoading }: { href: string, icon: React.ReactNode, title: string, value: number, description: string, isLoading: boolean }) => (
    <Link href={href}>
        <Card className="hover:border-primary/80 hover:shadow-lg transition-all h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-1/4 mt-1" />
                ) : (
                  <div className="text-2xl font-bold">
                    {value}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">{description}</p>
            </CardContent>
        </Card>
    </Link>
  );

  return (
    <div className="space-y-6">
        <div className="flex flex-col">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground font-headline">ברוכה הבאה, {userData?.displayName || 'תזונאית'}!</h1>
            <p className="text-muted-foreground mt-1">זהו מרכז הבקרה שלך. מכאן תוכלי לנהל מטופלים, תפריטים ודוחות.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
             <StatCard 
                href="/dashboard/children"
                icon={<Users className="h-4 w-4 text-muted-foreground" />}
                title="מטופלים"
                value={patientCount}
                description="סך הכל מטופלים משויכים"
                isLoading={isLoading}
             />
             <StatCard 
                href="/dashboard/menus"
                icon={<FileText className="h-4 w-4 text-muted-foreground" />}
                title="תפריטים"
                value={templateCount}
                description="סך כל התפריטים במערכת"
                isLoading={isLoading}
             />
             <StatCard 
                href="/dashboard/reports"
                icon={<BarChart2 className="h-4 w-4 text-muted-foreground" />}
                title="דוחות"
                value={3} // This is a placeholder
                description="דוחות שממתינים לקריאה"
                isLoading={false} // Hardcoded for now
             />
        </div>
        
        <Card>
            <CardHeader>
                <div className='flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4'>
                    <div>
                        <CardTitle>סיכום צריכה שבועי</CardTitle>
                        <CardDescription>סיכום דיווחי אכילה של כל מטופל בשבוע האחרון. לחץ על מטופל כדי לעבור לדף שלו.</CardDescription>
                    </div>
                    <div className='flex items-center gap-2 w-full sm:w-auto'>
                        <div className="relative w-full sm:w-auto">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="חפש מטופל..." 
                                className="pr-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <ToggleGroup type="single" value={sortOrder} onValueChange={(value) => value && setSortOrder(value)} aria-label="Sort order">
                            <ToggleGroupItem value="asc" aria-label="Sort ascending">
                                <SortAsc className="h-4 w-4" />
                            </ToggleGroupItem>
                            <ToggleGroupItem value="desc" aria-label="Sort descending">
                                <SortDesc className="h-4 w-4" />
                            </ToggleGroupItem>
                        </ToggleGroup>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="px-6 sm:px-12">
                {isLoading ? (
                    <div className="flex items-center justify-center h-[98px]">
                        <Skeleton className="h-full w-full" />
                    </div>
                ) : filteredAndSortedData.length > 0 ? (
                    <Carousel
                        opts={{
                            align: "start",
                            direction: 'rtl',
                            loop: false,
                        }}
                        className="w-full"
                    >
                        <CarouselContent>
                            {filteredAndSortedData.map(({ patientId, patientName, consumptionData }) => (
                               <CarouselItem key={patientId} className="md:basis-1/2 lg:basis-1/3">
                                  <Link href={`/dashboard/children/${patientId}`} className="block rounded-lg hover:bg-muted/50 p-3 transition-colors">
                                      <div className="flex flex-col items-center gap-2">
                                           {(consumptionData.consumed + consumptionData.notConsumed > 0) ? (
                                              <ConsumptionSummaryChart data={consumptionData} />
                                           ) : (
                                              <div className='h-[20px] w-full flex items-center justify-center bg-muted/30 rounded-md'>
                                                 <p className='text-xs text-muted-foreground'>אין נתוני צריכה</p>
                                              </div>
                                           )}
                                          <p className="text-sm font-medium text-center truncate w-full">{patientName}</p>
                                      </div>
                                  </Link>
                               </CarouselItem>
                            ))}
                        </CarouselContent>
                        <CarouselPrevious />
                        <CarouselNext />
                    </Carousel>
                ) : (
                    <div className='h-[98px] w-full flex items-center justify-center text-center'>
                        <p className='text-sm text-muted-foreground'>
                            {consumptionData && consumptionData.length > 0 ? "לא נמצאו מטופלים התואמים את החיפוש." : "אין מטופלים משויכים או שאין נתוני צריכה להצגה."}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    </div>
  );
}
