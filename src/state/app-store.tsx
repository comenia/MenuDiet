import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { workoutPhaseAt, type FoodItem, type Profile, type WorkoutPhase } from '@/lib/nutrition';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'preWorkout' | 'postWorkout';

export const MEAL_TYPE_LABEL: Record<MealType, string> = {
  preWorkout: '운동 전',
  postWorkout: '운동 후',
  breakfast: '아침',
  lunch: '점심',
  dinner: '저녁',
  snack: '간식',
};

export function workoutPhaseOf(t: MealType): WorkoutPhase | null {
  if (t === 'preWorkout') return 'pre';
  if (t === 'postWorkout') return 'post';
  return null;
}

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

/** 운동 시각 근처면 운동 전/후, 아니면 시간대로 끼니를 추정합니다. */
export function guessMealType(now: Date, workoutHour: number | null): MealType {
  const h = now.getHours();
  const phase = workoutPhaseAt(h, workoutHour);
  if (phase === 'pre') return 'preWorkout';
  if (phase === 'post') return 'postWorkout';
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}
