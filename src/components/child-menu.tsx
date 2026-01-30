
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getDailyMenu, saveDailyMenu, type Meal, getUserData, getMenuTemplates, type MenuTemplate, assignTemplateToPatient } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Utensils, Droplet, Flame, Wheat, MessageSquarePlus, Clock, Replace, ChevronLeft, ChevronRight as ChevronRightIcon } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/lib/auth';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { addDays, format, isToday } from 'date-fns';
import { he } from 'date-fns/locale';

const mealIcons: { [key: string]: React.ReactNode } = {
  'ארוחת בוקר': <Wheat className="h-6 w-6 text-primary" />,
  'ארוחת צהריים': <Utensils className="h-6 w-6 text-primary" />,
  'ארוחת ערב': <Flame className="h-6 w-6 text-primary" />,
  'ארוחת ביניים': <Droplet className="h-6 w-6 text-primary" />,
};

interface ChildMenuProps {
  patientId?: string;
}

export default function ChildMenu({ patientId: propsPatientId }: ChildMenuProps) {
  const { userData: loggedInUserData } = useAuth();
  const patientId = propsPatientId || loggedInUserData?.id;

  const [currentDate, setCurrentDate] = useState(new Date());
  const [menu, setMenu] = useState<Meal[] | null>(null);
  const [patientName, setPatientName] = useState('');
  const [nutritionistName, setNutritionistName] = useState('');
  const [openCommentIds, setOpenCommentIds] = useState<string[]>([]);
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isDataLoaded, setIsDataLoaded] = useState(false);


  // For template assignment
  const [templates, setTemplates] = useState<MenuTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch patient and nutritionist data once on mount
  useEffect(() => {
    async function fetchUserData() {
      if (!patientId) return;

      try {
        const patientData = await getUserData(patientId);
        setPatientName(patientData?.displayName || 'המטופל/ת');
        
        if (patientData?.nutritionistId) {
          const nutritionistData = await getUserData(patientData.nutritionistId);
          if (nutritionistData) {
            setNutritionistName(nutritionistData.displayName);
          }
        }
      } catch (error) {
         console.error("Failed to fetch user data:", error);
         toast({
            variant: "destructive",
            title: "שגיאה בטעינת נתוני משתמש",
        });
      } finally {
        setIsDataLoaded(true);
      }
    }
    fetchUserData();
  }, [patientId, toast]);


  const fetchDailyMenu = useCallback(async (date: Date) => {
    if (!patientId) return;
    setIsLoading(true);
    try {
        const dailyMenu = await getDailyMenu(patientId, date);
        setMenu(dailyMenu);

        const idsWithComments: string[] = [];
        dailyMenu?.forEach(meal => {
            meal.items.forEach(item => {
                if (item.comment) {
                    idsWithComments.push(item.id);
                }
            });
        });
        setOpenCommentIds(idsWithComments);
    } catch (error) {
        console.error("Failed to fetch menu:", error);
        toast({
            variant: "destructive",
            title: "שגיאה בטעינת התפריט",
            description: "ייתכן שלא קיים תפריט לתאריך זה.",
        });
        setMenu(null);
    } finally {
        setIsLoading(false);
    }
  }, [patientId, toast]);

  useEffect(() => {
    fetchDailyMenu(currentDate);
  }, [currentDate, fetchDailyMenu]);
  
  const upcomingMealId = useMemo(() => {
    if (!menu || !isToday(currentDate)) return null;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes(); 

    let closestMealId = null;
    let smallestDiff = Infinity;

    menu.forEach(meal => {
        if (!meal.time) return;
        const [hours, minutes] = meal.time.split(':').map(Number);
        const mealTime = hours * 60 + minutes;
        const diff = mealTime - currentTime;
        
        if (diff >= 0 && diff < smallestDiff) {
            smallestDiff = diff;
            closestMealId = meal.id;
        }
    });

    return closestMealId || (menu.length > 0 ? menu[0].id : null);
  }, [menu, currentDate]);

  useEffect(() => {
    if (isDialogOpen && loggedInUserData?.role === 'nutritionist') {
      const fetchTemplates = async () => {
        try {
          const fetchedTemplates = await getMenuTemplates(loggedInUserData.id);
          setTemplates(fetchedTemplates);
        } catch (error) {
          toast({ variant: 'destructive', title: 'שגיאה', description: 'לא ניתן לטעון תבניות.' });
        }
      };
      fetchTemplates();
    }
  }, [isDialogOpen, loggedInUserData, toast]);

  const handleToggleConsumed = (mealId: string, itemId: string, consumed: boolean) => {
    if (!menu) return;
    const canEdit = loggedInUserData?.role === 'child' || loggedInUserData?.role === 'nutritionist';
    if (!canEdit) {
      toast({ variant: 'destructive', title: 'אין הרשאה', description: 'רק המטופל/ת או התזונאי/ת יכולים לערוך.' });
      return;
    }

    setMenu(prevMenu =>
      prevMenu!.map(meal =>
        meal.id === mealId
          ? { ...meal, items: meal.items.map(item => item.id === itemId ? { ...item, consumed } : item) }
          : meal
      )
    );
  };

  const handleCommentChange = (mealId: string, itemId: string, comment: string) => {
     if (!menu) return;
     const canEdit = loggedInUserData?.role === 'child' || loggedInUserData?.role === 'nutritionist';
      if (!canEdit) {
        toast({ variant: 'destructive', title: 'אין הרשאה', description: 'רק המטופל/ת יכולים להוסיף הערות.' });
        return;
      }
    
    setMenu(prevMenu =>
      prevMenu!.map(meal =>
        meal.id === mealId
          ? { ...meal, items: meal.items.map(item => item.id === itemId ? { ...item, comment } : item) }
          : meal
      )
    );
  };

  const handleToggleComment = (itemId: string) => {
    setOpenCommentIds(prev => prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]);
  };

  const handleSaveChanges = async () => {
    if (!menu || !patientId) return;
    try {
        await saveDailyMenu(patientId, menu, currentDate);
        toast({ title: "השינויים נשמרו", description: "התפריט שלך עודכן בהצלחה." });
    } catch (error) {
        console.error("Failed to save menu:", error);
        toast({ variant: "destructive", title: "שגיאה בשמירת התפריט" });
    }
  };
  
  const handleAssignTemplate = async () => {
    if (!patientId || !selectedTemplate) return;
    setIsAssigning(true);
    try {
        const newMenu = await assignTemplateToPatient(patientId, selectedTemplate, currentDate);
        setMenu(newMenu);
        toast({ title: 'התפריט הוחלף בהצלחה' });
        setIsDialogOpen(false);
        setSelectedTemplate(null);
    } catch (error) {
        console.error("Failed to assign template:", error);
        toast({ variant: 'destructive', title: 'שגיאה בהחלפת תפריט' });
    } finally {
        setIsAssigning(false);
    }
  };

  const changeDay = (amount: number) => {
    setCurrentDate(prevDate => addDays(prevDate, amount));
  };
  
  const formattedDate = format(currentDate, 'eeee, d MMMM yyyy', { locale: he });
  
  if (!isDataLoaded) {
      return (
          <div className="w-full max-w-4xl mx-auto space-y-6">
              <Skeleton className="h-10 w-48" />
              <Card>
                  <CardHeader>
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-24 w-full" />
                  </CardContent>
              </Card>
          </div>
      )
  }
  
  const canSaveChanges = loggedInUserData?.role === 'child' || loggedInUserData?.role === 'nutritionist';

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center w-full">
                    <div className="flex flex-col items-center">
                        <Button variant="ghost" size="icon" onClick={() => changeDay(-1)} aria-label="היום הקודם">
                            <ChevronRightIcon className="h-6 w-6" />
                        </Button>
                        <span className="text-xs text-muted-foreground mt-1">יום אחורה</span>
                    </div>
                    
                    <div className="text-center">
                        <h2 className="text-lg sm:text-2xl font-bold font-headline">התפריט של {patientName || '...'}</h2>
                        <p className="text-sm text-muted-foreground">{formattedDate}</p>
                        {nutritionistName && loggedInUserData?.role !== 'nutritionist' && <p className="text-xs text-muted-foreground mt-1">בליווי: {nutritionistName}</p>}
                    </div>

                    <div className="flex flex-col items-center">
                        <Button variant="ghost" size="icon" onClick={() => changeDay(1)} disabled={isToday(currentDate)} aria-label="היום הבא">
                            <ChevronLeft className="h-6 w-6" />
                        </Button>
                        <span className="text-xs text-muted-foreground mt-1">יום קדימה</span>
                    </div>
                </div>

                {loggedInUserData?.role === 'nutritionist' && (
                    <div className="flex justify-center mt-4">
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                    <Replace className="ml-2 h-4 w-4" />
                                    החלף תפריט
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>החלפת תפריט</DialogTitle>
                                    <DialogDescription>בחר תבנית כדי להחליף את התפריט לתאריך {formattedDate}.</DialogDescription>
                                </DialogHeader>
                                <div className="py-4">
                                    <Label htmlFor='template-select' className='mb-2 block'>בחר תבנית</Label>
                                    <Select onValueChange={setSelectedTemplate} defaultValue={selectedTemplate || undefined}>
                                        <SelectTrigger id='template-select'><SelectValue placeholder="בחר תבנית מהרשימה..." /></SelectTrigger>
                                        <SelectContent>
                                            {templates.length > 0 ? (
                                                templates.map(template => <SelectItem key={template.id} value={template.id}>{template.name}</SelectItem>)
                                            ) : (<div className='p-4 text-sm text-center text-muted-foreground'>לא נמצאו תבניות.</div>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <DialogFooter>
                                    <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>ביטול</Button>
                                    <Button onClick={handleAssignTemplate} disabled={!selectedTemplate || isAssigning}>
                                        {isAssigning ? 'מחליף...' : 'החלף'}
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                )}
            </CardHeader>
            <CardContent>
             {isLoading ? (
                  <div className="space-y-4 pt-6">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-24 w-full" />
                  </div>
             ) : !menu ? (
                 <div className="text-center py-10">
                    <p className="text-muted-foreground">לא נטען תפריט לתאריך זה.</p>
                    {loggedInUserData?.role === 'nutritionist' && (
                        <p className="text-muted-foreground mt-2">באפשרותך להקצות תבנית תפריט לתאריך זה באמצעות כפתור "החלף תפריט".</p>
                    )}
                 </div>
             ) : (
                <Accordion type="single" collapsible defaultValue={upcomingMealId || undefined} className="w-full">
                    {menu.map(meal => (
                    <AccordionItem value={meal.id} key={meal.id}>
                        <AccordionTrigger className="text-xl font-semibold hover:no-underline py-6">
                        <div className="flex items-center gap-4">
                            {mealIcons[meal.mealType] || <Utensils className="h-6 w-6 text-primary" />}
                            <span>{meal.mealType}</span>
                        </div>
                        {meal.time && (
                            <div className="flex items-center gap-2 text-base font-normal text-muted-foreground mr-auto ml-4">
                                <Clock className="h-5 w-5" />
                                <span>{meal.time}</span>
                            </div>
                        )}
                        </AccordionTrigger>
                        <AccordionContent>
                        <div className="space-y-4 pt-2">
                            {meal.items.map(item => (
                            <div key={item.id} className="p-4 rounded-lg border bg-card/50 space-y-3">
                                <div className="flex items-center justify-between">
                                <div className="flex items-center gap-x-3">
                                    <Checkbox id={`item-${item.id}`} checked={item.consumed} onCheckedChange={checked => handleToggleConsumed(meal.id, item.id, !!checked)} aria-label={`סמן כנאכל: ${item.name}`} disabled={!canSaveChanges}/>
                                    <Label htmlFor={`item-${item.id}`} className="text-base cursor-pointer">{item.name}</Label>
                                </div>
                                <span className="text-sm text-muted-foreground">{item.servings}</span>
                                </div>
                                {openCommentIds.includes(item.id) ? (
                                    <Textarea placeholder="הוסף הערה..." value={item.comment} onChange={e => handleCommentChange(meal.id, item.id, e.target.value)} className="bg-background" disabled={!canSaveChanges}/>
                                ) : (
                                    item.comment ? (
                                        <p className="text-sm text-muted-foreground pl-2 pt-2 border-r-2 border-border pr-2">{item.comment}</p>
                                    ) : (
                                        <Button variant="ghost" size="sm" onClick={() => handleToggleComment(item.id)} className="flex items-center gap-2 text-muted-foreground" disabled={!canSaveChanges}>
                                            <MessageSquarePlus className="h-4 w-4" />
                                            הוסף הערה
                                        </Button>
                                    )
                                )}
                            </div>
                            ))}
                        </div>
                        </AccordionContent>
                    </AccordionItem>
                    ))}
                </Accordion>
            )}
            </CardContent>
        </Card>
      
      {canSaveChanges && menu && !isLoading && (
          <div className="flex justify-end">
            <Button onClick={handleSaveChanges}>שמור שינויים</Button>
          </div>
      )}
    </div>
  );
}
