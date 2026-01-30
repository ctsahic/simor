
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';
import { createMenuTemplate, getMenuTemplates, deleteMenuTemplate, type MenuTemplate } from '@/lib/data';
import { FilePlus, Utensils, FolderOpen, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


export default function MenusPage() {
  const { user, userData } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [templates, setTemplates] = useState<MenuTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<MenuTemplate | null>(null);

  useEffect(() => {
    if (userData && userData.role === 'nutritionist') {
      const fetchTemplates = async () => {
        setIsLoading(true);
        try {
          const fetchedTemplates = await getMenuTemplates(userData.id);
          setTemplates(fetchedTemplates);
        } catch (error) {
          console.error('Failed to fetch menu templates:', error);
          toast({
            variant: 'destructive',
            title: 'שגיאה',
            description: 'לא ניתן היה לטעון את תבניות התפריטים.',
          });
        } finally {
          setIsLoading(false);
        }
      };
      fetchTemplates();
    } else if (userData && userData.role !== 'nutritionist') {
        router.push('/dashboard');
    } else {
        setIsLoading(false);
    }
  }, [userData, toast, router]);

  const handleCreateTemplate = async () => {
    if (!user) return;
    setIsCreating(true);
    try {
      const newTemplateId = await createMenuTemplate(user.uid);
      toast({
        title: 'תבנית חדשה נוצרה',
        description: 'כעת תוכל לערוך אותה.',
      });
      router.push(`/dashboard/menus/${newTemplateId}`);
    } catch (error) {
      console.error('Failed to create menu template:', error);
      toast({
        variant: 'destructive',
        title: 'שגיאה',
        description: 'יצירת התבנית נכשלה. נסה שוב.',
      });
    } finally {
      setIsCreating(false);
    }
  };
  
  const handleDeleteTemplate = async () => {
    if (!templateToDelete) return;
    try {
        await deleteMenuTemplate(templateToDelete.id);
        setTemplates(templates.filter(t => t.id !== templateToDelete.id));
        toast({ title: 'התבנית נמחקה בהצלחה' });
    } catch (error) {
        console.error('Failed to delete template:', error);
        toast({
            variant: 'destructive',
            title: 'שגיאה',
            description: 'מחיקת התבנית נכשלה.',
        });
    } finally {
        setTemplateToDelete(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
            <Skeleton className="h-12 w-1/2" />
            <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <AlertDialog onOpenChange={(open) => !open && setTemplateToDelete(null)}>
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-foreground font-headline">תבניות התפריטים שלי</h1>
                  <p className="text-muted-foreground mt-1">נהל, ערוך וצור תבניות תפריטים לשימוש חוזר עבור המטופלים שלך.</p>
              </div>
              <Button onClick={handleCreateTemplate} disabled={isCreating} className="w-full md:w-auto self-end md:self-center">
                  <FilePlus className="ml-2 h-4 w-4" />
                  {isCreating ? 'יוצר...' : 'צור תבנית חדשה'}
              </Button>
          </div>

          {templates.length > 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {templates.map((template) => (
                      <Card
                          key={template.id}
                          className="group relative flex flex-col justify-between hover:border-primary/80 hover:shadow-lg transition-all"
                      >
                          <div 
                              className="flex-grow cursor-pointer p-6"
                              onClick={() => router.push(`/dashboard/menus/${template.id}`)}
                          >
                            <div className='flex items-start gap-4 mb-4'>
                                <Utensils className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                                <div>
                                    <CardTitle className="text-xl font-bold break-words">{template.name}</CardTitle>
                                </div>
                            </div>
                            <CardDescription className="text-sm line-clamp-3 mb-4">{template.description || 'אין תיאור לתבנית זו.'}</CardDescription>
                          </div>
                          <div className="border-t bg-muted/30 px-6 py-3 mt-auto flex items-center justify-between">
                               <p className="text-sm font-medium text-muted-foreground">{template.menu.length} ארוחות</p>
                                <AlertDialogTrigger asChild>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                                        onClick={(e) => { e.stopPropagation(); setTemplateToDelete(template); }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        <span className="sr-only">מחק תבנית</span>
                                    </Button>
                                </AlertDialogTrigger>
                          </div>
                      </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
              <div className="text-center py-16 border-dashed border-2 rounded-lg bg-card/50">
                  <div className="flex justify-center mb-4">
                      <FolderOpen className="h-16 w-16 text-muted-foreground/50" />
                  </div>
              <h3 className="text-2xl font-semibold font-headline">עדיין אין לך תבניות</h3>
              <p className="text-muted-foreground mt-2 mb-6">לחץ על הכפתור למעלה כדי ליצור את התבנית הראשונה שלך.</p>
              <Button onClick={handleCreateTemplate} disabled={isCreating}>
                  <FilePlus className="ml-2 h-4 w-4" />
                  {isCreating ? 'יוצר...' : 'צור תבנית ראשונה'}
              </Button>
              </div>
          )}
        </div>

        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
                <AlertDialogDescription>
                   פעולה זו תמחק את התבנית "{templateToDelete?.name}" לצמיתות. לא ניתן לבטל פעולה זו.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setTemplateToDelete(null)}>ביטול</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteTemplate} className="bg-destructive hover:bg-destructive/90">
                    כן, מחק
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
  );
}
