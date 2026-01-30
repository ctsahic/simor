
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { getMenuTemplate, saveMenuTemplate, type Meal, type MealItem, type MenuTemplate } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Trash2, Save, Utensils, Wheat, Flame, Droplet, X, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const mealIcons: { [key: string]: React.ReactNode } = {
  'ארוחת בוקר': <Wheat className="h-5 w-5 text-primary" />,
  'ארוחת צהריים': <Utensils className="h-5 w-5 text-primary" />,
  'ארוחת ערב': <Flame className="h-5 w-5 text-primary" />,
  'ארוחת ביניים': <Droplet className="h-5 w-5 text-primary" />,
};

export default function EditMenuTemplatePage() {
  const { userData } = useAuth();
  const params = useParams<{ menuId: string }>();
  const router = useRouter();
  const { toast } = useToast();
  
  const menuId = params.menuId;
  
  const [template, setTemplate] = useState<MenuTemplate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchTemplate = useCallback(async () => {
    if (!menuId) return;
    setIsLoading(true);
    try {
      const fetchedTemplate = await getMenuTemplate(menuId);
      if (fetchedTemplate) {
        // Ensure all items and meals have a unique ID and time
        const templateWithIds = {
            ...fetchedTemplate,
            menu: fetchedTemplate.menu.map(meal => ({
                ...meal,
                id: meal.id || `meal_${Math.random().toString(36).substr(2, 9)}`,
                time: meal.time || '00:00',
                items: meal.items.map(item => ({
                    ...item,
                    id: item.id || `item_${Math.random().toString(36).substr(2, 9)}`
                }))
            }))
        };
        setTemplate(templateWithIds);
      } else {
        toast({ variant: 'destructive', title: 'תבנית לא נמצאה' });
        router.push('/dashboard/menus');
      }
    } catch (error) {
      console.error('Failed to fetch template:', error);
      toast({ variant: 'destructive', title: 'שגיאה בטעינת התבנית' });
    } finally {
      setIsLoading(false);
    }
  }, [menuId, router, toast]);

  useEffect(() => {
    fetchTemplate();
  }, [fetchTemplate]);

  const handleFieldChange = (field: keyof MenuTemplate, value: string) => {
    if (!template) return;
    setTemplate({ ...template, [field]: value });
  };
  
  const handleMealChange = (mealIndex: number, field: keyof Meal, value: any) => {
    if (!template) return;
    const newMenu = [...template.menu];
    newMenu[mealIndex] = { ...newMenu[mealIndex], [field]: value };
    setTemplate({ ...template, menu: newMenu });
  };

  const handleItemChange = (mealIndex: number, itemIndex: number, field: keyof MealItem, value: string) => {
    if (!template) return;
    const newMenu = [...template.menu];
    const newItems = [...newMenu[mealIndex].items];
    newItems[itemIndex] = { ...newItems[itemIndex], [field]: value };
    handleMealChange(mealIndex, 'items', newItems);
  };
  
  const handleAddItem = (mealIndex: number) => {
    if (!template) return;
    const newItem: MealItem = {
        id: `item_${Date.now()}`,
        name: 'פריט חדש',
        servings: 'מנה אחת',
        consumed: false,
        comment: ''
    };
    const newMenu = [...template.menu];
    newMenu[mealIndex].items.push(newItem);
    setTemplate({ ...template, menu: newMenu });
  };

  const handleRemoveItem = (mealIndex: number, itemIndex: number) => {
    if (!template) return;
    const newMenu = [...template.menu];
    newMenu[mealIndex].items.splice(itemIndex, 1);
    setTemplate({ ...template, menu: newMenu });
  };
  
  const handleAddMeal = () => {
    if (!template) return;
    const newMeal: Meal = {
        id: `meal_${Date.now()}`,
        mealType: 'ארוחת ביניים',
        time: '10:00',
        items: []
    };
    setTemplate({ ...template, menu: [...template.menu, newMeal] });
  };
  
  const handleRemoveMeal = (mealIndex: number) => {
    if (!template) return;
    const newMenu = [...template.menu];
    newMenu.splice(mealIndex, 1);
    setTemplate({ ...template, menu: newMenu });
  };

  const handleSaveChanges = async () => {
    if (!template) return;
    setIsSaving(true);
    try {
      const { id, ...dataToSave } = template;
      await saveMenuTemplate(id, dataToSave);
      toast({ title: 'התבנית נשמרה בהצלחה' });
    } catch (error) {
      console.error('Failed to save template:', error);
      toast({ variant: 'destructive', title: 'שגיאה בשמירת התבנית' });
    } finally {
      setIsSaving(false);
    }
  };


  if (isLoading || !template) {
    return (
      <div>
        <Skeleton className="h-12 w-1/2 mb-4" />
        <Skeleton className="h-24 w-full mb-6" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Authorization check
  if (userData && template.authorId !== userData.id) {
    return <div>אין לך הרשאה לערוך תבנית זו.</div>;
  }

  return (
    <div className="space-y-6">
       <div className="flex justify-end items-center">
          <Button onClick={handleSaveChanges} disabled={isSaving}>
            <Save className="ml-2 h-4 w-4" />
            {isSaving ? 'שומר...' : 'שמור שינויים'}
          </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>עריכת תבנית תפריט</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="template-name">שם התבנית</Label>
            <Input
              id="template-name"
              value={template.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              className="text-lg font-semibold"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="template-description">תיאור</Label>
            <Textarea
              id="template-description"
              value={template.description}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              placeholder="לדוגמה: תפריט עשיר בחלבון, דל פחמימות..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ארוחות</CardTitle>
          <CardDescription>הוסף, ערוך או הסר ארוחות ופריטים בתבנית.</CardDescription>
        </CardHeader>
        <CardContent>
           <Accordion type="multiple" defaultValue={template.menu.map(m => m.id)} className="w-full">
            {template.menu.map((meal, mealIndex) => (
              <AccordionItem value={meal.id} key={meal.id}>
                <div className="flex items-center w-full">
                    <AccordionTrigger className="text-lg font-semibold hover:no-underline flex-grow">
                      <div className="flex items-center gap-3">
                        {mealIcons[meal.mealType] || <Utensils className="h-5 w-5 text-primary" />}
                        <span>{meal.mealType}</span>
                      </div>
                    </AccordionTrigger>
                    <Button variant="ghost" size="icon" onClick={() => handleRemoveMeal(mealIndex)} className="text-muted-foreground hover:text-destructive mr-2">
                        <Trash2 className="h-4 w-4"/>
                    </Button>
                </div>
                <AccordionContent>
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>סוג הארוחה</Label>
                             <Select
                                value={meal.mealType}
                                onValueChange={(value) => handleMealChange(mealIndex, 'mealType', value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="בחר סוג ארוחה" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ארוחת בוקר">ארוחת בוקר</SelectItem>
                                    <SelectItem value="ארוחת צהריים">ארוחת צהריים</SelectItem>
                                    <SelectItem value="ארוחת ערב">ארוחת ערב</SelectItem>
                                    <SelectItem value="ארוחת ביניים">ארוחת ביניים</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="space-y-1.5">
                            <Label htmlFor={`meal-time-${meal.id}`}>שעת הארוחה</Label>
                             <div className="relative">
                                <Clock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                <Input
                                    id={`meal-time-${meal.id}`}
                                    type="time"
                                    value={meal.time}
                                    onChange={(e) => handleMealChange(mealIndex, 'time', e.target.value)}
                                    className="pr-10"
                                />
                            </div>
                        </div>
                    </div>

                    {meal.items.map((item, itemIndex) => (
                      <div key={item.id} className="p-4 rounded-lg border bg-card/50 space-y-3">
                          <div className="flex items-start gap-4">
                            <div className="flex-grow grid grid-cols-2 gap-4">
                               <div className="space-y-1.5">
                                 <Label htmlFor={`item-name-${item.id}`}>שם הפריט</Label>
                                 <Input id={`item-name-${item.id}`} value={item.name} onChange={(e) => handleItemChange(mealIndex, itemIndex, 'name', e.target.value)} />
                               </div>
                               <div className="space-y-1.5">
                                 <Label htmlFor={`item-servings-${item.id}`}>כמות</Label>
                                 <Input id={`item-servings-${item.id}`} value={item.servings} onChange={(e) => handleItemChange(mealIndex, itemIndex, 'servings', e.target.value)} />
                               </div>
                            </div>
                             <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(mealIndex, itemIndex)} className="mt-7 text-muted-foreground hover:text-destructive">
                                <X className="h-4 w-4"/>
                            </Button>
                          </div>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={() => handleAddItem(mealIndex)}>
                      <PlusCircle className="mr-2 h-4 w-4" />
                      הוסף פריט לארוחה
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <Button variant="secondary" onClick={handleAddMeal} className="mt-6">
            <PlusCircle className="mr-2 h-4 w-4" />
            הוסף ארוחה חדשה
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
