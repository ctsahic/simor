'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Apple, KeyRound, Mail } from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Skeleton } from '@/components/ui/skeleton';

const mottos = [
    "הצלחה היא סך המאמצים הקטנים, החוזרים על עצמם יום יום.",
    "הדרך הטובה ביותר לחזות את העתיד היא ליצור אותו.",
    "כל מסע גדול מתחיל בצעד קטן אחד.",
    "התמדה היא לא מרוץ ארוך; היא הרבה מרוצים קצרים, אחד אחרי השני.",
    "ההבדל בין הרגיל ליוצא דופן הוא רק תוספת קטנה.",
];


export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('nutritionist@example.com');
  const [password, setPassword] = useState('password123');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const { user, loading } = useAuth();
  const [motto, setMotto] = useState('');

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);
  
  useEffect(() => {
    // Set motto on client side to avoid hydration mismatch
    setMotto(mottos[Math.floor(Math.random() * mottos.length)]);
  }, []);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // Navigation will be handled by the useEffect hook
    } catch (error: any) {
      console.error('Login failed:', error);
      toast({
        variant: "destructive",
        title: "שגיאת התחברות",
        description: "האימייל או הסיסמה שהזנת אינם נכונים. ודא שיצרת משתמש במסוף Firebase.",
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (loading || user) {
     return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <Skeleton className="h-8 w-3/4 mx-auto" />
                    <Skeleton className="h-4 w-1/2 mx-auto" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </CardContent>
                <CardFooter>
                    <Skeleton className="h-10 w-full" />
                </CardFooter>
            </Card>
        </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-full h-full bg-primary/20 -z-1" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 30%, 0 50%)' }}></div>
      <Card className="w-full max-w-md shadow-2xl z-10">
        <CardHeader className="text-center p-4 sm:p-6">
          <Apple className="h-12 w-12 sm:h-16 sm:w-16 mx-auto text-primary" />
          <CardTitle className="text-2xl sm:text-3xl font-headline font-bold">SimorED</CardTitle>
          <CardDescription>כניסה למערכת ניהול תזונה</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <div className="space-y-2">
              <Label htmlFor="email">דואר אלקטרוני</Label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input id="email" type="email" placeholder="user@example.com" required className="pr-10" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">סיסמה</Label>
              <div className="relative">
                <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input id="password" type="password" placeholder="********" required className="pr-10" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>
          </CardContent>
          <CardFooter className="p-4 sm:p-6">
            <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold" disabled={isLoggingIn}>
              {isLoggingIn ? 'מתחבר...' : 'כניסה'}
            </Button>
          </CardFooter>
        </form>
      </Card>
      
      {motto && (
        <p className="text-sm text-muted-foreground mt-8 text-center max-w-xs sm:max-w-md italic">
          "{motto}"
        </p>
      )}

      <footer className="absolute bottom-4 text-sm text-muted-foreground">
        © {new Date().getFullYear()} SimorED. כל הזכויות שמורות.
      </footer>
    </main>
  );
}
