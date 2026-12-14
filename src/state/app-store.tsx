import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { FoodItem, Profile } from '@/lib/nutrition';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEAL_TYPE_LABEL: Record<MealType, string> = {
  breakfast: '아침',
  lunch: '점심',
  dinner: '저녁',
  snack: '간식',
};

export type Meal = {
  id: string;
  createdAt: number;
  mealType: MealType;
  photoUri: string;
  /** 사진 속 전체 음식(인원수로 나누기 전). */
  items: FoodItem[];
  people: number;
};

type AppStore = {
  profile: Profile | null;
  meals: Meal[];
  setProfile: (p: Profile) => void;
  addMeal: (m: Omit<Meal, 'id' | 'createdAt'>) => void;
  removeMeal: (id: string) => void;
};

const Ctx = createContext<AppStore | null>(null);

// 1단계: 메모리에만 저장합니다. 4단계에서 로그인 + 서버 저장으로 바꿉니다.
export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);

  const value = useMemo<AppStore>(
    () => ({
      profile,
      meals,
      setProfile,
      addMeal: (m) =>
        setMeals((prev) => [{ ...m, id: `${Date.now()}`, createdAt: Date.now() }, ...prev]),
      removeMeal: (id) => setMeals((prev) => prev.filter((m) => m.id !== id)),
    }),
    [profile, meals],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}

export function isSameDay(a: number, b: number): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}

export function guessMealType(now = new Date()): MealType {
  const h = now.getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}
