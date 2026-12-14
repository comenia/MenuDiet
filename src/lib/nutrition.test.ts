import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  calcBmr,
  calcTargets,
  compareToTarget,
  dailyFeedback,
  perPerson,
  type FoodItem,
  type Profile,
} from './nutrition.ts';

const male: Profile = { sex: 'male', age: 30, heightCm: 175, weightKg: 75, activity: 'moderate', goal: 'balanced' };

test('Mifflin-St Jeor 기초대사량', () => {
  // 10*75 + 6.25*175 - 5*30 + 5 = 1698.75
  assert.equal(calcBmr(male), 1698.75);
  assert.equal(calcBmr({ ...male, sex: 'female' }), 1698.75 - 166);
});

test('목적별 열량: 다이어트 < 균형 < 벌크업', () => {
  const diet = calcTargets({ ...male, goal: 'diet' });
  const balanced = calcTargets(male);
  const bulk = calcTargets({ ...male, goal: 'bulk' });
  assert.ok(diet.kcal < balanced.kcal && balanced.kcal < bulk.kcal);
  assert.equal(balanced.kcal, Math.round(1698.75 * 1.55));
  assert.equal(diet.protein, 150); // 2.0 g/kg
});

test('탄단지 열량 합이 목표 열량과 거의 같음', () => {
  for (const goal of ['diet', 'bulk', 'balanced'] as const) {
    const t = calcTargets({ ...male, goal });
    const kcal = t.carbs * 4 + t.protein * 4 + t.fat * 9;
    assert.ok(Math.abs(kcal - t.kcal) < 15, `${goal}: ${kcal} vs ${t.kcal}`);
  }
});

test('다이어트 목표는 최소 열량 아래로 내려가지 않음', () => {
  const small: Profile = { sex: 'female', age: 60, heightCm: 150, weightKg: 45, activity: 'sedentary', goal: 'diet' };
  assert.equal(calcTargets(small).kcal, 1200);
});

test('인원수로 나눈 1인분', () => {
  const rice: FoodItem = { id: 'r', name: '공기밥', grams: 420, per100g: { kcal: 150, carbs: 33, protein: 2.5, fat: 0.3 } };
  const one = perPerson([rice], 2);
  assert.equal(one.kcal, 315);
  assert.deepEqual(perPerson([rice], 0), perPerson([rice], 1));
});

test('목표 대비 상태', () => {
  assert.equal(compareToTarget(80, 100), 'low');
  assert.equal(compareToTarget(95, 100), 'ok');
  assert.equal(compareToTarget(120, 100), 'high');
});

test('저녁 전에는 부족 경고를 하지 않음', () => {
  const target = { kcal: 2000, carbs: 250, protein: 100, fat: 60 };
  const intake = { kcal: 600, carbs: 80, protein: 20, fat: 20 };
  const morning = dailyFeedback('diet', intake, target, 0.3);
  assert.equal(morning.length, 1);
  assert.match(morning[0], /1,400kcal/);
  const night = dailyFeedback('diet', intake, target, 1);
  assert.ok(night.some((t) => t.includes('단백질이 80g 부족')));
});
