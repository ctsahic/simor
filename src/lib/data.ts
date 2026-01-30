

import { collection, doc, getDoc, getDocs, query, setDoc, where, addDoc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { startOfDay, endOfDay, eachDayOfInterval, subDays } from 'date-fns';


export interface User {
  id: string;
  email: string;
  role: 'child' | 'parent' | 'nutritionist';
  displayName: string;
  patientIds?: string[]; // for parent and nutritionist
  parentId?: string; // for child/patient
  nutritionistId?: string; // for child/patient
  height?: number;
  weight?: number;
  joinDate?: Timestamp;
  birthDate?: Timestamp;
  weightHistory?: WeightHistory[];
  heightHistory?: HeightHistory[];
}

export interface WeightHistory {
  date: Timestamp;
  weight: number;
}

export interface HeightHistory {
  date: Timestamp;
  height: number;
}


export interface Patient extends User {
  role: 'child'; // The role remains 'child' in the database for simplicity
  parentId: string;
  nutritionistId: string;
  height: number;
  weight: number;
  joinDate: Timestamp;
  birthDate: Timestamp;
  weightHistory: WeightHistory[];
  heightHistory: HeightHistory[];
}

export interface Parent extends User {
  role: 'parent';
  patientIds: string[];
}

export interface Nutritionist extends User {
  role: 'nutritionist';
  patientIds: string[];
}

export interface MealItem {
  id: string;
  name: string;
  servings: string;
  consumed: boolean;
  comment: string;
  nutritionistComment?: string;
}

export interface Meal {
  id:string;
  mealType: 'ארוחת בוקר' | 'ארוחת צהריים' | 'ארוחת ערב' | 'ארוחת ביניים';
  time: string;
  items: MealItem[];
}

export interface MenuTemplate {
    id: string;
    name: string;
    description: string;
    authorId: string; // Nutritionist's ID
    menu: Meal[];
}

export interface DailyMenu {
    date: string; // ISO date string (e.g., "2024-05-21")
    patientId: string;
    menu: Meal[];
}

export interface Report {
    id: string;
    patientId: string;
    nutritionistId: string;
    startDate: Timestamp;
    endDate: Timestamp;
    reportData: DailyMenu[];
    comments: string;
    createdAt: Timestamp;
    status: 'read' | 'unread';
}


const initialMenu: Meal[] = [
  {
    id: 'meal1',
    mealType: 'ארוחת בוקר',
    time: '08:00',
    items: [
      { id: 'item1-1', name: 'דגני בוקר עם חלב', servings: 'קערה אחת', consumed: false, comment: '' },
      { id: 'item1-2', name: 'בננה', servings: 'יחידה אחת', consumed: false, comment: '' },
      { id: 'item1-3', name: 'כוס מים', servings: '200 מ"ל', consumed: false, comment: '' },
    ],
  },
  {
    id: 'meal2',
    mealType: 'ארוחת צהריים',
    time: '13:00',
    items: [
      { id: 'item2-1', name: 'חזה עוף בגריל', servings: '150 גרם', consumed: false, comment: '' },
      { id: 'item2-2', name: 'אורז לבן', servings: 'כוס אחת', consumed: false, comment: '' },
      { id: 'item2-3', name: 'סלט ירקות', servings: 'קערה קטנה', consumed: false, comment: '' },
    ],
  },
  {
    id: 'meal3',
    mealType: 'ארוחת ביניים',
    time: '16:00',
    items: [
      { id: 'item3-1', name: 'יוגורט', servings: 'גביע אחד', consumed: false, comment: '' },
      { id: 'item3-2', name: 'תפוח', servings: 'יחידה אחת', consumed: false, comment: '' },
    ],
  },
  {
    id: 'meal4',
    mealType: 'ארוחת ערב',
    time: '19:00',
    items: [
      { id: 'item4-1', name: 'חביתה', servings: '2 ביצים', consumed: false, comment: '' },
      { id: 'item4-2', name: 'פרוסת לחם מלא', servings: '2 פרוסות', consumed: false, comment: '' },
      { id: 'item4-3', name: 'גבינה לבנה', servings: '2 כפות', consumed: false, comment: '' },
    ],
  },
];

const getISODateString = (date: Date): string => {
    return date.toISOString().split('T')[0];
}


export const getUserData = async (userId: string): Promise<User | null> => {
    const userDocRef = doc(db, 'users', userId);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
        const dbUser = { id: userDocSnap.id, ...userDocSnap.data() } as User;
        // To support legacy data, we check for childIds and rename to patientIds
        if (dbUser.hasOwnProperty('childIds')) {
            dbUser.patientIds = (dbUser as any).childIds;
            delete (dbUser as any).childIds;
        }
        return dbUser;
    }
    return null;
}

export const updateUserData = async (userId: string, data: Partial<User>) => {
    const userDocRef = doc(db, 'users', userId);
    await updateDoc(userDocRef, data);
};

export const getDailyMenu = async (patientId: string, date: Date): Promise<Meal[] | null> => {
  const dateStr = getISODateString(date);
  const menuDocId = `dailyMenu-${patientId}-${dateStr}`;
  const menuDocRef = doc(db, 'menus', menuDocId);
  const menuDocSnap = await getDoc(menuDocRef);

  if (menuDocSnap.exists()) {
    const data = menuDocSnap.data();
    return data.menu as Meal[];
  } else {
    // If it's today's date and no menu exists, create one from a default template
    if (getISODateString(new Date()) === dateStr) {
      console.log(`Creating default menu for today: ${dateStr}`);
      const defaultMenu: DailyMenu = {
          date: dateStr,
          patientId,
          menu: initialMenu
      };
      await setDoc(menuDocRef, defaultMenu);
      return defaultMenu.menu;
    }
    // If it's a past or future date with no menu, return null
    return null;
  }
};

export const saveDailyMenu = async (patientId: string, menu: Meal[], date: Date) => {
    const dateStr = getISODateString(date);
    const menuDocId = `dailyMenu-${patientId}-${dateStr}`;
    const menuDocRef = doc(db, 'menus', menuDocId);
    await setDoc(menuDocRef, { menu: menu, patientId: patientId, date: dateStr }, { merge: true });
};

export const getWeeklyMenuData = async (patientId: string, startDate: Date, endDate: Date): Promise<DailyMenu[]> => {
    const dates = eachDayOfInterval({ start: startDate, end: endDate });
    const dateStrings = dates.map(getISODateString);
    const docIds = dateStrings.map(dateStr => `dailyMenu-${patientId}-${dateStr}`);

    if (docIds.length === 0) {
        return [];
    }

    const menusRef = collection(db, 'menus');
    const q = query(menusRef, where('__name__', 'in', docIds));
    const querySnapshot = await getDocs(q);

    const results: DailyMenu[] = querySnapshot.docs.map(doc => doc.data() as DailyMenu);

    results.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return results;
}

export type AggregateConsumptionData = {
    consumed: number;
    notConsumed: number;
}

export const getAggregateConsumptionData = (reportData: DailyMenu[]): AggregateConsumptionData => {
    let consumed = 0;
    let notConsumed = 0;

    for (const dailyMenu of reportData) {
        for (const meal of dailyMenu.menu) {
            for (const item of meal.items) {
                if (item.consumed) {
                    consumed++;
                } else {
                    notConsumed++;
                }
            }
        }
    }

    return { consumed, notConsumed };
};


export interface PatientConsumptionSummary {
    patientId: string;
    patientName: string;
    consumptionData: AggregateConsumptionData;
}


export const getConsumptionSummaryForPatients = async (patientIds: string[]): Promise<PatientConsumptionSummary[]> => {
    if (patientIds.length === 0) {
        return [];
    }

    const endDate = new Date();
    const startDate = subDays(endDate, 6);

    const patientDataPromises = patientIds.map(id => getUserData(id));
    const allPatients = await Promise.all(patientDataPromises);
    
    const summaryPromises = allPatients.map(async (patient) => {
        if (!patient) return null;

        const weeklyData = await getWeeklyMenuData(patient.id, startDate, endDate);
        const consumptionData = getAggregateConsumptionData(weeklyData);

        return {
            patientId: patient.id,
            patientName: patient.displayName,
            consumptionData: consumptionData
        };
    });

    const summaries = await Promise.all(summaryPromises);
    return summaries.filter((summary): summary is PatientConsumptionSummary => summary !== null);
}



// == Menu Templates ==

export const getMenuTemplates = async (authorId: string): Promise<MenuTemplate[]> => {
    const templatesRef = collection(db, 'menuTemplates');
    const q = query(templatesRef, where('authorId', '==', authorId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MenuTemplate));
}

export const getMenuTemplate = async (templateId: string): Promise<MenuTemplate | null> => {
    const templateRef = doc(db, 'menuTemplates', templateId);
    const docSnap = await getDoc(templateRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as MenuTemplate;
    }
    return null;
}

export const createMenuTemplate = async (authorId: string): Promise<string> => {
    const newTemplate: Omit<MenuTemplate, 'id'> = {
        name: 'תבנית תפריט חדשה',
        description: 'תיאור קצר של התפריט',
        authorId,
        menu: initialMenu, // Start with a default menu
    };
    const docRef = await addDoc(collection(db, 'menuTemplates'), newTemplate);
    return docRef.id;
}

export const saveMenuTemplate = async (templateId: string, data: Partial<MenuTemplate>) => {
    const templateRef = doc(db, 'menuTemplates', templateId);
    await setDoc(templateRef, data, { merge: true });
}

export const deleteMenuTemplate = async (templateId: string): Promise<void> => {
    const templateRef = doc(db, 'menuTemplates', templateId);
    await deleteDoc(templateRef);
}

export const assignTemplateToPatient = async (patientId: string, templateId: string, date: Date) => {
    const template = await getMenuTemplate(templateId);
    if (!template) {
        throw new Error('Template not found');
    }

    const newMenu = template.menu.map(meal => ({
        ...meal,
        items: meal.items.map(item => ({
            ...item,
            consumed: false,
            comment: '',
        }))
    }));

    await saveDailyMenu(patientId, newMenu, date);
    return newMenu; // Return the new menu so the UI can update
}
