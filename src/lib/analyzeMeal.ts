import type { FoodItem } from './nutrition';

export type MealAnalysis = {
  items: FoodItem[];
  /** AI가 그릇·수저 수로 추정한 인원수. 사람 얼굴은 분석하지 않습니다. */
  estimatedPeople: number;
  /** 0~1. 낮으면 결과 화면에서 확인을 더 강하게 요청합니다. */
  confidence: number;
};

/**
 * 1단계용 가짜 분석기. 2단계에서 서버(AI API + 식약처 영양성분 DB) 호출로 교체합니다.
 * 100g당 영양소는 화면 확인용 근사값입니다.
 */
export async function analyzeMeal(_photoUri: string): Promise<MealAnalysis> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return {
    estimatedPeople: 2,
    confidence: 0.72,
    items: [
      { id: 'kimchi-stew', name: '김치찌개', grams: 600, per100g: { kcal: 52, carbs: 3.2, protein: 4.1, fat: 2.6 } },
      { id: 'rice', name: '공기밥', grams: 420, per100g: { kcal: 150, carbs: 33, protein: 2.5, fat: 0.3 } },
      { id: 'egg-roll', name: '계란말이', grams: 160, per100g: { kcal: 160, carbs: 2.2, protein: 11, fat: 12 } },
      { id: 'kimchi', name: '배추김치', grams: 100, per100g: { kcal: 18, carbs: 3.5, protein: 1.3, fat: 0.3 } },
    ],
  };
}
