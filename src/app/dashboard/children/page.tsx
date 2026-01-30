

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Mail, Search, User, X, PlusCircle, KeyRound, UserPlus } from 'lucide-react';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, arrayRemove, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import type { Patient, Nutritionist } from '@/lib/data';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Function to generate a random birth date for a child (e.g., 5-15 years old)
const getRandomBirthDate = (): Timestamp => {
    const today = new Date();
    const randomYear = today.getFullYear() - (Math.floor(Math.random() * 11) + 5); // 5 to 15 years ago
    const randomMonth = Math.floor(Math.random() * 12);
    const randomDay = Math.floor(Math.random() * 28) + 1; // Simplification to avoid month length issues
    return Timestamp.fromDate(new Date(randomYear, randomMonth, randomDay));
};


export default function ChildrenPage() {
  const { user, userData } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  
  const [associatedPatients, setAssociatedPatients] = useState<Patient[]>([]);
  const [isLoadingPatients, setIsLoadingPatients] = useState(true);
  
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientEmail, setNewPatientEmail] = useState('');
  const [newPatientPassword, setNewPatientPassword] = useState('');
  const [isCreatingPatient, setIsCreatingPatient] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // State for the confirmation dialog
  const [patientToRemove, setPatientToRemove] = useState<Patient | null>(null);

  // Redirect if not a nutritionist
  useEffect(() => {
    if (userData && userData.role !== 'nutritionist') {
      router.push('/dashboard');
    }
  }, [userData, router]);


  const fetchAssociatedPatients = async () => {
      if (!user || !userData || userData.role !== 'nutritionist') return;

      setIsLoadingPatients(true);
      try {
        const userDocSnap = await getDoc(doc(db, 'users', user.uid));
        if (userDocSnap.exists()) {
            const currentUserData = userDocSnap.data() as Nutritionist;
            const patientIds = currentUserData.patientIds || [];
            
            if (patientIds.length > 0) {
              const patientsQuery = query(collection(db, 'users'), where('__name__', 'in', patientIds));
              const patientsDocs = await getDocs(patientsQuery);
              const patientsData = patientsDocs.docs.map(d => ({...d.data(), id: d.id } as Patient));
              setAssociatedPatients(patientsData);
            } else {
              setAssociatedPatients([]);
            }
        }
      } catch (error) {
        console.error("Error fetching associated patients: ", error);
        toast({
          variant: 'destructive',
          title: 'שגיאה',
          description: 'לא ניתן היה לטעון את רשימת המטופלים המשויכים.',
        });
      } finally {
        setIsLoadingPatients(false);
      }
    };

  // Fetch associated patients on component mount
  useEffect(() => {
    if (userData?.role === 'nutritionist') {
      fetchAssociatedPatients();
    } else {
        setIsLoadingPatients(false);
    }
  }, [user, userData]);


  const handleSearchPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm) return;

    setIsSearching(true);
    setSearchResults([]);
    
    try {
        const usersRef = collection(db, 'users');
        const isEmail = searchTerm.includes('@');
        let q;

        if (isEmail) {
            q = query(usersRef, where('role', '==', 'child'), where('email', '==', searchTerm));
        } else {
            q = query(usersRef, where('role', '==', 'child'));
        }

        const querySnapshot = await getDocs(q);
        let results: Patient[] = [];

        if (isEmail) {
            results = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Patient));
        } else {
            results = querySnapshot.docs
                .map(doc => ({ ...doc.data(), id: doc.id } as Patient))
                .filter(patient => patient.displayName.toLowerCase().startsWith(searchTerm.toLowerCase()));
        }

        if (results.length === 0) {
            toast({
                variant: 'destructive',
                title: 'לא נמצא',
                description: 'לא נמצאו מטופלים התואמים את החיפוש.',
            });
        } else {
            setSearchResults(results);
        }
    } catch (error) {
        console.error("Error searching for patient: ", error);
        toast({
            variant: 'destructive',
            title: 'שגיאת חיפוש',
            description: 'אירעה שגיאה במהלך החיפוש. נסה שוב.',
        });
    } finally {
        setIsSearching(false);
    }
  };
  
  const handleAssociation = async (patient: Patient, associate: boolean) => {
    if (!user) return;
    
    const nutritionistRef = doc(db, 'users', user.uid);
    const patientRef = doc(db, 'users', patient.id);

    if (associate) {
        const originalSearchResults = [...searchResults];
        const updatedResults = searchResults.map(r => r.id === patient.id ? { ...r, isUpdating: true } : r);
        setSearchResults(updatedResults);
        
        try {
            await updateDoc(nutritionistRef, { patientIds: arrayUnion(patient.id) });
            await updateDoc(patientRef, { nutritionistId: user.uid });
            toast({ title: 'המטופל שויך בהצלחה' });
            if (!associatedPatients.some(c => c.id === patient.id)) {
                 setAssociatedPatients(prev => [...prev, patient]);
            }
            setSearchResults(prev => prev.filter(r => r.id !== patient.id));
        } catch (error) {
            console.error("Error updating association: ", error);
            toast({
                variant: 'destructive',
                title: 'שגיאה בעדכון',
                description: 'לא ניתן היה לעדכן את השיוך. נסה שוב.',
            });
            setSearchResults(originalSearchResults);
        }
    } else {
        setPatientToRemove(null); // Close the dialog
        try {
            await updateDoc(nutritionistRef, { patientIds: arrayRemove(patient.id) });
            await updateDoc(patientRef, { nutritionistId: '' });
            toast({ title: 'השיוך הוסר בהצלחה' });
            setAssociatedPatients(prev => prev.filter(c => c.id !== patient.id));
            setSearchResults(prev => prev.map(c => c.id === patient.id ? {...c, nutritionistId: ''} : c ));
        } catch (error) {
            console.error("Error removing association: ", error);
            toast({
                variant: 'destructive',
                title: 'שגיאה בהסרת השיוך',
                description: 'לא ניתן היה להסיר את השיוך.',
            });
        }
    }
  };

  const handleConfirmRemove = () => {
    if (patientToRemove) {
      handleAssociation(patientToRemove, false);
    }
  };


  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName || !newPatientEmail || !newPatientPassword || !user) return;

    setIsCreatingPatient(true);
    
    try {
      const { user: newPatientAuth } = await createUserWithEmailAndPassword(auth, newPatientEmail, newPatientPassword);

      const newPatientData: Patient = {
        id: newPatientAuth.uid,
        displayName: newPatientName,
        email: newPatientEmail,
        role: 'child',
        nutritionistId: user.uid,
        parentId: '',
        joinDate: Timestamp.now(),
        birthDate: getRandomBirthDate(),
        height: 0,
        weight: 0,
        weightHistory: [],
        heightHistory: [],
      };

      await setDoc(doc(db, 'users', newPatientAuth.uid), newPatientData);

      const nutritionistRef = doc(db, 'users', user.uid);
      await updateDoc(nutritionistRef, {
        patientIds: arrayUnion(newPatientAuth.uid)
      });
      
      toast({ title: "המטופל נוצר ושויך בהצלחה!" });
      setNewPatientName('');
      setNewPatientEmail('');
      setNewPatientPassword('');
      setIsCreateDialogOpen(false);
      await fetchAssociatedPatients(); 

    } catch (error: any) {
      console.error("Error creating patient user:", error);
      let description = "אירעה שגיאה. נסה שוב.";
      if (error.code === 'auth/email-already-in-use') {
        description = "כתובת המייל הזו כבר בשימוש.";
      } else if (error.code === 'auth/weak-password') {
        description = "הסיסמה חלשה מדי. אנא בחר סיסמה עם 6 תווים לפחות.";
      }
      toast({
        variant: 'destructive',
        title: 'שגיאה ביצירת משתמש',
        description: description,
      });
    } finally {
      setIsCreatingPatient(false);
    }
  };

  const isPatientAssociated = (patientId: string) => {
    return associatedPatients.some(c => c.id === patientId);
  }

  const renderPatientCard = (patientResult: Patient, isSearchResult: boolean) => {
    const isAssociated = isPatientAssociated(patientResult.id);
    const isUpdating = (patientResult as any).isUpdating;

    return (
        <Card key={patientResult.id} className="shadow-md">
            <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Avatar>
                        <AvatarFallback></AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-semibold">{patientResult.displayName}</p>
                        <p className="text-sm text-muted-foreground">{patientResult.email}</p>
                    </div>
                </div>
                 {isSearchResult ? (
                    isAssociated ? (
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" onClick={() => setPatientToRemove(patientResult)}>
                                הסר שיוך
                            </Button>
                        </AlertDialogTrigger>
                    ) : (
                        <Button onClick={() => handleAssociation(patientResult, true)} disabled={isUpdating} variant={'default'}>
                            {isUpdating ? 'משייך...' : 'הוסף לשיוך'}
                        </Button>
                    )
                 ) : (
                    <AlertDialogTrigger asChild>
                         <Button variant="destructive" onClick={() => setPatientToRemove(patientResult)}>
                            הסר שיוך
                        </Button>
                    </AlertDialogTrigger>
                 )}
            </CardContent>
        </Card>
    );
  }


  return (
    <AlertDialog onOpenChange={(open) => !open && setPatientToRemove(null)}>
        <div className="space-y-8">
        <Card>
            <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                <CardTitle>חיפוש ושיוך מטופלים</CardTitle>
                <CardDescription>חפש מטופל קיים לפי שם או כתובת מייל, או צור מטופל חדש במערכת.</CardDescription>
                </div>
                <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline">
                            <UserPlus className="h-4 w-4 ml-2" />
                            צור מטופל חדש
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>יצירת משתמש מטופל חדש</DialogTitle>
                            <DialogDescription>
                                מלא את הפרטים כדי ליצור משתמש חדש עבור מטופל. הוא ישויך אליך אוטומטית.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleCreatePatient}>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="new-patient-name">שם מלא</Label>
                                    <div className="relative">
                                        <User className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                        <Input id="new-patient-name" value={newPatientName} onChange={e => setNewPatientName(e.target.value)} placeholder="ישראל ישראלי" required className="pr-10" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="new-patient-email">דואר אלקטרוני</Label>
                                    <div className="relative">
                                        <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                        <Input id="new-patient-email" type="email" value={newPatientEmail} onChange={e => setNewPatientEmail(e.target.value)} placeholder="patient@example.com" required className="pr-10" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="new-patient-password">סיסמה</Label>
                                    <div className="relative">
                                        <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                        <Input id="new-patient-password" type="password" value={newPatientPassword} onChange={e => setNewPatientPassword(e.target.value)} placeholder="לפחות 6 תווים" required className="pr-10" />
                                    </div>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="ghost" onClick={() => setIsCreateDialogOpen(false)}>ביטול</Button>
                                <Button type="submit" disabled={isCreatingPatient}>
                                    <UserPlus className="h-4 w-4 ml-2" />
                                    {isCreatingPatient ? 'יוצר...' : 'צור משתמש'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
            </CardHeader>
            <CardContent>
            <form onSubmit={handleSearchPatient} className="flex flex-col sm:flex-row items-end gap-4">
                <div className="w-full space-y-2">
                <Label htmlFor="search-term">שם או דוא"ל</Label>
                <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                    id="search-term"
                    type="text"
                    placeholder="הקלד שם או אימייל..."
                    required
                    className="pr-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    disabled={isSearching}
                    />
                </div>
                </div>
                <Button type="submit" disabled={isSearching} className="w-full sm:w-auto">
                {isSearching ? 'מחפש...' : 'חפש'}
                </Button>
            </form>

            {searchResults.length > 0 && (
                <div className="mt-6">
                    <Separator />
                    <div className="mt-6 space-y-4">
                    {searchResults.map(patient => renderPatientCard(patient, true))}
                    </div>
                </div>
            )}
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
            <CardTitle>רשימת המטופלים שלי</CardTitle>
            <CardDescription>לחץ על מטופל כדי לראות את פרטיו. כאן תופיע רשימת המטופלים המשויכים אליך.</CardDescription>
            </CardHeader>
            <CardContent>
            {isLoadingPatients ? (
                <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                </div>
            ) : associatedPatients.length > 0 ? (
                <div className="space-y-4">
                {associatedPatients.map(patient => (
                    <Card key={patient.id} className="p-0 flex items-center justify-between hover:bg-muted/50 transition-colors">
                        <Link href={`/dashboard/children/${patient.id}`} className="flex-grow p-4">
                            <div className="flex items-center gap-4">
                                <Avatar>
                                    <AvatarFallback></AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold">{patient.displayName}</p>
                                    <p className="text-sm text-muted-foreground">{patient.email}</p>
                                </div>
                            </div>
                        </Link>
                        <div className="p-4">
                             <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" onClick={() => setPatientToRemove(patient)}>
                                    הסר שיוך
                                </Button>
                            </AlertDialogTrigger>
                        </div>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground text-center p-4">עדיין לא שייכת מטופלים.</p>
            )}
            </CardContent>
        </Card>
        </div>

         <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
                <AlertDialogDescription>
                    פעולה זו תסיר את השיוך של {patientToRemove?.displayName} ממך. לא ניתן לבטל פעולה זו.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setPatientToRemove(null)}>ביטול</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmRemove}>
                    כן, הסר שיוך
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
  );
}
