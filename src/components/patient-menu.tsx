
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { getDailyMenu, saveDailyMenu, type Meal, getUserData, getMenuTemplates, type MenuTemplate, assignTemplateToPatient } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Utensils, Droplet, Flame, Wheat, MessageSquarePlus, ArrowRight, Clock, Replace } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/lib/auth';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const mealIcons: { [key: string]: React.ReactNode } = {
  'ארוחת בוקר': <Wheat className="h-5 w-5 text-primary" />,
  'ארוחת צהריים': <Utensils className="h-5 w-5 text-primary" />,
  'ארוחת ערב': <Flame className="h-5 w-5 text-primary" />,
  'ארוחת ביניים': <Droplet className="h-5 w-5 text-primary" />,
};

interface PatientMenuProps {
  patientId?: string;
}

export default function PatientMenu({ patientId: propsPatientId }: PatientMenuProps) {
  const { userData: loggedInUserData } = useAuth();
  const patientId = propsPatientId || loggedInUserData?.id;
  const [menu, setMenu] = useState<Meal[] | null>(null);
  const [patientName, setPatientName] = useState('');
  const [hebrewDate, setHebrewDate] = useState('');
  const [openCommentIds, setOpenCommentIds] = useState<string[]>([]);
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);

  // For template assignment
  const [templates, setTemplates] = useState<MenuTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);


  const fetchMenuAndPatientData = useCallback(async () => {
    if (!patientId) return;
    setIsLoading(true);
    try {
        const [dailyMenu, patientData] = await Promise.all([
            getDailyMenu(patientId, new Date()),
            getUserData(patientId)
        ]);

        setMenu(dailyMenu);
        setPatientName(patientData?.displayName || 'המטופל/ת');

        // Pre-open comment textareas for items that already have comments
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
            description: "אנא נסה שוב מאוחר יותר.",
        });
    } finally {
        setIsLoading(false);
    }
  }, [patientId, toast]);
  

  const upcomingMealId = useMemo(() => {
    if (!menu) return null;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Current time in minutes from midnight

    let closestMealId = null;
    let smallestDiff = Infinity;

    menu.forEach(meal => {
        if (!meal.time) return;
        const [hours, minutes] = meal.time.split(':').map(Number);
        const mealTime = hours * 60 + minutes;
        const diff = mealTime - currentTime;
        
        // Find the next upcoming meal of the day
        if (diff >= 0 && diff < smallestDiff) {
            smallestDiff = diff;
            closestMealId = meal.id;
        }
    });

    return closestMealId || (menu.length > 0 ? menu[0].id : null);
  }, [menu]);

  useEffect(() => {
    const today = new Date();
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    setHebrewDate(new Intl.DateTimeFormat('he-IL', options).format(today));
    fetchMenuAndPatientData();
  }, [patientId, toast, fetchMenuAndPatientData]);

  // Fetch templates when dialog is about to open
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
          ? {
              ...meal,
              items: meal.items.map(item =>
                item.id === itemId ? { ...item, consumed } : item
              ),
            }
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
          ? {
              ...meal,
              items: meal.items.map(item =>
                item.id === itemId ? { ...item, comment } : item
              ),
            }
          : meal
      )
    );
  };

  const handleToggleComment = (itemId: string) => {
    setOpenCommentIds(prev =>
        prev.includes(itemId)
            ? prev.filter(id => id !== itemId)
            : [...prev, itemId]
    );
  };

  const handleSaveChanges = async () => {
    if (!menu || !patientId) return;
    try {
        await saveDailyMenu(patientId, menu, new Date());
        toast({
          title: "השינויים נשמרו",
          description: "התפריט שלך עודכן בהצלחה.",
        });
    } catch (error) {
        console.error("Failed to save menu:", error);
        toast({
            variant: "destructive",
            title: "שגיאה בשמירת התפריט",
            description: "לא ניתן היה לשמור את השינויים. אנא נסה שוב.",
        });
    }
  };

  const handleAssignTemplate = async () => {
    if (!patientId || !selectedTemplate) return;
    setIsAssigning(true);
    try {
        const newMenu = await assignTemplateToPatient(patientId, selectedTemplate, new Date());
        setMenu(newMenu); // Update UI immediately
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


  if (isLoading) {
      return (
          <div className="w-full max-w-4xl mx-auto space-y-6">
              <Card>
                  <CardHeader>
                    <Skeleton className="h-8 w-3/4" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                      {[...Array(4)].map((_, i) => (
                          <div key={i} className="space-y-2">
                              <Skeleton className="h-10 w-1/4" />
                              <div className="p-4 rounded-lg border bg-card/50 space-y-3">
                                <Skeleton className="h-6 w-full" />
                              </div>
                               <div className="p-4 rounded-lg border bg-card/50 space-y-3">
                                <Skeleton className="h-6 w-full" />
                              </div>
                          </div>
                      ))}
                  </CardContent>
              </Card>
          </div>
      )
  }

  if (!menu) {
      return (
        <div className="text-center py-10">
          <p className="text-muted-foreground">לא נטען תפריט עבור המטופל.</p>
          {loggedInUserData?.role === 'nutritionist' && (
            <p className="text-muted-foreground">ייתכן שיש צורך להקצות לו תבנית תפריט.</p>
          )}
        </div>
      )
  }
  
  const canSaveChanges = loggedInUserData?.role === 'child' || loggedInUserData?.role === 'nutritionist';

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between font-headline">
             <div className="flex items-center gap-4">
              <span>התפריט של {patientName || '...'} ליום {hebrewDate}</span>
            </div>
             {loggedInUserData?.role === 'nutritionist' && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline">
                            <Replace className="ml-2 h-4 w-4" />
                            החלף תפריט
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>החלפת תפריט</DialogTitle>
                            <DialogDescription>
                                בחר תבנית תפריט קיימת כדי להחליף את התפריט הנוכחי של המטופל/ת.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                            <Label htmlFor='template-select' className='mb-2 block'>בחר תבנית</Label>
                            <Select onValueChange={setSelectedTemplate} defaultValue={selectedTemplate || undefined}>
                                <SelectTrigger id='template-select'>
                                    <SelectValue placeholder="בחר תבנית מהרשימה..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {templates.length > 0 ? (
                                        templates.map(template => (
                                            <SelectItem key={template.id} value={template.id}>
                                                {template.name}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <div className='p-4 text-sm text-center text-muted-foreground'>לא נמצאו תבניות.</div>
                                    )}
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
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible defaultValue={upcomingMealId || undefined} className="w-full">
            {menu.map(meal => (
              <AccordionItem value={meal.id} key={meal.id}>
                <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                   <div className="flex items-center gap-3">
                    {mealIcons[meal.mealType] || <Utensils className="h-5 w-5 text-primary" />}
                    <span>{meal.mealType}</span>
                  </div>
                  {meal.time && (
                      <div className="flex items-center gap-2 text-sm font-normal text-muted-foreground mr-auto ml-4">
                          <Clock className="h-4 w-4" />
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
                            <Checkbox
                              id={`item-${item.id}`}
                              checked={item.consumed}
                              onCheckedChange={checked => handleToggleConsumed(meal.id, item.id, !!checked)}
                              aria-label={`סמן כנאכל: ${item.name}`}
                              disabled={!canSaveChanges}
                            />
                            <Label htmlFor={`item-${item.id}`} className="text-base cursor-pointer">
                              {item.name}
                            </Label>
                          </div>
                          <span className="text-sm text-muted-foreground">{item.servings}</span>
                        </div>
                        {openCommentIds.includes(item.id) ? (
                            <Textarea
                                placeholder="הוסף הערה..."
                                value={item.comment}
                                onChange={e => handleCommentChange(meal.id, item.id, e.target.value)}
                                className="bg-background"
                                disabled={!canSaveChanges}
                            />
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
        </CardContent>
      </Card>
      {canSaveChanges && (
          <div className="flex justify-end">
            <Button onClick={handleSaveChanges}>
              שמור שינויים
            </Button>
          </div>
      )}
    </div>
  );
}
