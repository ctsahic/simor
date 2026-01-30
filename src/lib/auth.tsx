
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { User } from './data';

interface AuthContextType {
  user: FirebaseUser | null;
  userData: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, userData: null, loading: true });

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        
        if (userDocSnap.exists()) {
          const dbUser = userDocSnap.data() as User;
          setUserData(dbUser);
        } else {
          // If the user document doesn't exist, create it.
          // This is a common pattern for apps with separate Auth and DB.
          // For now, we'll default new users to the 'nutritionist' role for testing.
          console.log("Creating user document in Firestore for UID:", firebaseUser.uid);
          const newUser: User = {
            id: firebaseUser.uid,
            email: firebaseUser.email || 'no-email',
            role: 'nutritionist', // Default role for new sign-ups
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'New User',
          };
          await setDoc(userDocRef, newUser);
          setUserData(newUser);
        }
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
