
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { User, Mail, Save } from 'lucide-react';
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { updateUserData } from "@/lib/data";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsPage() {
  const { user, userData, loading } = useAuth();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (userData) {
      setDisplayName(userData.displayName);
      setEmail(userData.email);
    }
  }, [userData]);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !displayName) return;

    setIsSaving(true);
    try {
      await updateUserData(user.uid, { displayName });
      toast({
        title: "הפרטים עודכנו בהצלחה",
      });
      // Note: Email updates would require Firebase Auth email update flows which are more complex
      // and not implemented here for simplicity. We are only updating the display name in the database.
    } catch (error) {
      console.error("Failed to save user data:", error);
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: "לא ניתן היה לשמור את השינויים.",
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const isFormChanged = userData ? displayName !== userData.displayName : false;


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>הגדרות חשבון</CardTitle>
          <CardDescription>עדכן את פרטי החשבון שלך כאן.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
             <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-1/4 self-end" />
             </div>
          ) : (
            <form onSubmit={handleSaveChanges} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="displayName">שם מלא</Label>
                     <div className="relative">
                        <User className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                            id="displayName" 
                            value={displayName} 
                            onChange={(e) => setDisplayName(e.target.value)} 
                            required 
                            className="pr-10"
                        />
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="email">כתובת דוא"ל</Label>
                    <div className="relative">
                        <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                            id="email" 
                            type="email"
                            value={email} 
                            disabled 
                            className="pr-10 bg-muted/50"
                        />
                    </div>
                     <p className="text-xs text-muted-foreground pt-1">לא ניתן לשנות את כתובת המייל כרגע.</p>
                </div>
                <div className="flex justify-end">
                    <Button type="submit" disabled={isSaving || !isFormChanged}>
                        <Save className="ml-2 h-4 w-4" />
                        {isSaving ? 'שומר...' : 'שמור שינויים'}
                    </Button>
                </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
