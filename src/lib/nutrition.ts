// 영양 계산 로직. React Native에 의존하지 않는 순수 함수만 둡니다 (node --test로 테스트).

export type Sex = 'male' | 'female';
export type Goal = 'diet' | 'bulk' | 'balanced';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';

export type Profile = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
  /** 평소 운동 시작 시각(0~23시). 운동하지 않으면 null. */
  workoutHour: number | null;
};

export type Nutrients = {
  kcal: number;
  carbs: number; // g
  protein: number; // g
  fat: number; // g
};

export const ZERO: Nutrients = { kcal: 0, carbs: 0, protein: 0, fat: 0 };

export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const GOAL_LABEL: Record<Goal, string> = {
  bulk: '벌크업',
  diet: '다이어트',
  balanced: '균형 식단',
};

export const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  sedentary: '거의 안 움직여요',
  light: '가벼운 운동 (주 1~3회)',
  moderate: '보통 운동 (주 3~5회)',
  active: '활발한 운동 (주 6~7회)',
};

/** 하루 권장 섭취 열량 하한. 이보다 낮은 목표는 제안하지 않습니다. */
export const MIN_KCAL: Record<Sex, number> = { male: 1500, female: 1200 };

/** 기초대사량 (Mifflin-St Jeor). */
export function calcBmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'male' ? base + 5 : base - 161;
}

/** 하루 총 에너지 소비량. */
export function calcTdee(p: Profile): number {
  return calcBmr(p) * ACTIVITY_FACTOR[p.activity];
}

/** 목적별 하루 목표 열량과 탄단지(g). */
export function calcTargets(p: Profile): Nutrients {
  const tdee = calcTdee(p);
  let kcal: number;
  let protein: number;
  let fat: number;

  switch (p.goal) {
    case 'diet':
      kcal = Math.max(tdee * 0.8, MIN_KCAL[p.sex]);
      protein = 2.0 * p.weightKg;
      fat = (kcal * 0.25) / 9;
      break;
    case 'bulk':
      kcal = tdee * 1.1;
      protein = 1.8 * p.weightKg;
      fat = (kcal * 0.25) / 9;
      break;
    case 'balanced':
    default:
      kcal = Math.max(tdee, MIN_KCAL[p.sex]);
      protein = (kcal * 0.2) / 4;
      fat = (kcal * 0.3) / 9;
      break;
  }

  const carbs = Math.max((kcal - protein * 4 - fat * 9) / 4, 0);
  return roundNutrients({ kcal, carbs, protein, fat });
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return {
    kcal: a.kcal + b.kcal,
    carbs: a.carbs + b.carbs,
    protein: a.protein + b.protein,
    fat: a.fat + b.fat,
  };
}

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  return {
    kcal: n.kcal * factor,
    carbs: n.carbs * factor,
    protein: n.protein * factor,
    fat: n.fat * factor,
  };
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  return list.reduce(addNutrients, ZERO);
}

export function roundNutrients(n: Nutrients): Nutrients {
  return {
    kcal: Math.round(n.kcal),
    carbs: Math.round(n.carbs),
    protein: Math.round(n.protein),
    fat: Math.round(n.fat),
  };
}

/** 음식 한 가지: 100g당 영양소와 먹은 양(g). */
export type FoodItem = {
  id: string;
  name: string;
  grams: number;
  per100g: Nutrients;
};

export function itemNutrients(item: FoodItem): Nutrients {
  return scaleNutrients(item.per100g, item.grams / 100);
}

/** 사진 속 전체 음식을 인원수로 나눈 1인분 영양소. */
export function perPerson(items: FoodItem[], people: number): Nutrients {
  const total = sumNutrients(items.map(itemNutrients));
  return scaleNutrients(total, 1 / Math.max(1, Math.round(people)));
}

export type MacroKey = Exclude<keyof Nutrients, 'kcal'>;
export type Status = 'low' | 'ok' | 'high';

/** 목표 대비 상태. tolerance 비율 안이면 ok. */
export function compareToTarget(intake: number, target: number, tolerance = 0.1): Status {
  if (target <= 0) return 'ok';
  const ratio = intake / target;
  if (ratio < 1 - tolerance) return 'low';
  if (ratio > 1 + tolerance) return 'high';
  return 'ok';
}

const MACRO_LABEL: Record<MacroKey, string> = { carbs: '탄수화물', protein: '단백질', fat: '지방' };

/**
 * 하루 섭취량과 목표를 비교해 부족하거나 남는 영양소를 알려주는 문장.
 * dayProgress: 하루 중 지난 비율(0~1). 저녁 전에는 '부족' 판단을 미룹니다.
 */
export function dailyFeedback(goal: Goal, intake: Nutrients, target: Nutrients, dayProgress = 1): string[] {
  const tips: string[] = [];
  const kcalLeft = Math.round(target.kcal - intake.kcal);

  if (kcalLeft >= 0) {
    tips.push(`오늘 ${kcalLeft.toLocaleString('ko-KR')}kcal 더 먹을 수 있어요.`);
  } else if (goal === 'diet') {
    tips.push(`목표보다 ${Math.abs(kcalLeft).toLocaleString('ko-KR')}kcal 더 먹었어요. 다음 끼니는 가볍게 드세요.`);
  } else {
    tips.push(`목표보다 ${Math.abs(kcalLeft).toLocaleString('ko-KR')}kcal 더 먹었어요.`);
  }

  // 하루가 충분히 지나기 전(저녁 전)에는 '부족' 경고를 하지 않습니다.
  const judgeShortage = dayProgress >= 0.85;
  for (const key of ['protein', 'carbs', 'fat'] as MacroKey[]) {
    const status = compareToTarget(intake[key], target[key], 0.15);
    const gap = Math.round(Math.abs(target[key] - intake[key]));
    if (status === 'low' && judgeShortage && key !== 'fat') {
      tips.push(`${MACRO_LABEL[key]}이 ${gap}g 부족해요.${key === 'protein' ? ' 닭가슴살, 두부, 계란을 추천해요.' : ''}`);
    } else if (status === 'high') {
      tips.push(`${MACRO_LABEL[key]}을 ${gap}g 더 먹었어요.`);
    }
  }

  if (goal === 'bulk' && intake.protein < target.protein && judgeShortage) {
    tips.push('벌크업 중에는 끼니마다 단백질 30g 이상을 챙겨주세요.');
  }
  return tips;
}

// ---------------------------------------------------------------------------
// 운동 전후 끼니 (ISSN 영양 타이밍 입장문 기준, PMC5596471)
// - 운동 후 2시간 안에 단백질 0.25~0.4 g/kg (20~40g)
// - 운동 1~3시간 전: 탄수화물 위주, 소화를 위해 지방은 적게

export type WorkoutPhase = 'pre' | 'post';

export type WorkoutMealTarget = {
  /** 최소 단백질(g) */
  proteinMin: number;
  /** 권장 탄수화물(g) */
  carbs: number;
  /** 지방 상한(g). 없으면 제한 없음 */
  fatMax?: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

export function workoutMealTarget(phase: WorkoutPhase, weightKg: number): WorkoutMealTarget {
  if (phase === 'pre') {
    return {
      proteinMin: Math.round(clamp(0.25 * weightKg, 15, 30)),
      carbs: Math.round(1.0 * weightKg),
      fatMax: 15,
    };
  }
  return {
    proteinMin: Math.round(clamp(0.4 * weightKg, 20, 40)),
    carbs: Math.round(1.0 * weightKg),
  };
}

export type CheckResult = { ok: boolean; text: string };

/** 운동 전/후 한 끼가 목표에 맞는지 항목별로 확인합니다. */
export function checkWorkoutMeal(phase: WorkoutPhase, meal: Nutrients, weightKg: number): CheckResult[] {
  const t = workoutMealTarget(phase, weightKg);
  const protein = Math.round(meal.protein);
  const carbs = Math.round(meal.carbs);
  const fat = Math.round(meal.fat);
  const results: CheckResult[] = [
    protein >= t.proteinMin
      ? { ok: true, text: `단백질 ${protein}g (목표 ${t.proteinMin}g 이상)` }
      : { ok: false, text: `단백질 ${t.proteinMin - protein}g 부족 (${protein}/${t.proteinMin}g). 우유·프로틴·닭가슴살을 더해보세요.` },
    carbs >= t.carbs * 0.7
      ? { ok: true, text: `탄수화물 ${carbs}g (권장 ${t.carbs}g)` }
      : {
          ok: false,
          text: `탄수화물이 적어요 (${carbs}/${t.carbs}g). ${phase === 'pre' ? '바나나·밥·고구마로 에너지를 채우세요.' : '밥·빵으로 글리코겐을 회복하세요.'}`,
        },
  ];
  if (t.fatMax !== undefined) {
    results.push(
      fat <= t.fatMax
        ? { ok: true, text: `지방 ${fat}g (운동 전 ${t.fatMax}g 이하)` }
        : { ok: false, text: `지방이 많아요 (${fat}g). 운동 전에는 소화가 느려질 수 있어요.` },
    );
  }
  return results;
}

/**
 * 운동 시작 시각 기준으로 지금 먹는 끼니가 운동 전/후인지 판단합니다.
 * 운동 3시간 전 ~ 시작 전: 'pre', 운동 시작 후 3시간 이내(운동 1시간 + 2시간): 'post'.
 */
export function workoutPhaseAt(hour: number, workoutHour: number | null): WorkoutPhase | null {
  if (workoutHour === null) return null;
  const diff = (hour - workoutHour + 24) % 24; // 운동 시작 이후 경과 시간
  if (diff < 3) return 'post';
  if (diff >= 21) return 'pre';
  return null;
}
