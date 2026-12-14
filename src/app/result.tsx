import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Chip, Disclaimer, Label, MacroBars, Muted, Screen, Stepper } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { analyzeMeal, type MealAnalysis } from '@/lib/analyzeMeal';
import {
  calcTargets,
  checkWorkoutMeal,
  itemNutrients,
  perPerson,
  roundNutrients,
  workoutMealTarget,
  type FoodItem,
  type MacroKey,
} from '@/lib/nutrition';
import { guessMealType, MEAL_TYPE_LABEL, useAppStore, workoutPhaseOf, type MealType } from '@/state/app-store';

export default function ResultScreen() {
  const { photoUri } = useLocalSearchParams<{ photoUri: string }>();
  const { profile, addMeal } = useAppStore();

  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [error, setError] = useState(false);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [people, setPeople] = useState(1);
  const [peopleConfirmed, setPeopleConfirmed] = useState(false);
  const [mealType, setMealType] = useState<MealType>(() => guessMealType(new Date(), profile?.workoutHour ?? null));

  useEffect(() => {
    let alive = true;
    analyzeMeal(photoUri)
      .then((res) => {
        if (!alive) return;
        setAnalysis(res);
        setItems(res.items);
        setPeople(res.estimatedPeople);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [photoUri]);

  if (error) {
    return (
      <Screen edges={['bottom']}>
        <Muted>분석에 실패했어요. 잠시 후 다시 시도해 주세요.</Muted>
        <Button title="돌아가기" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (!analysis) {
    return (
      <View style={styles.loading}>
        {photoUri ? <Image source={{ uri: photoUri }} style={styles.loadingPhoto} contentFit="cover" /> : null}
        <ActivityIndicator size="large" color={Colors.primary} />
        <Muted>음식을 분석하고 있어요…</Muted>
      </View>
    );
  }

  const mine = roundNutrients(perPerson(items, people));
  // 한 끼 목표는 하루 목표의 1/3로 봅니다 (간식·운동 전후는 1/5).
  const share = mealType === 'breakfast' || mealType === 'lunch' || mealType === 'dinner' ? 1 / 3 : 1 / 5;
  const daily = profile ? calcTargets(profile) : null;
  const phase = workoutPhaseOf(mealType);
  const workoutTarget = phase && profile ? workoutMealTarget(phase, profile.weightKg) : null;
  const workoutChecks = phase && profile ? checkWorkoutMeal(phase, mine, profile.weightKg) : null;
  const mealTarget = daily
    ? roundNutrients({
        kcal: daily.kcal * share,
        // 운동 전후 끼니는 운동 영양 기준(단백질 최소량, 탄수화물 권장량)으로 막대를 그립니다.
        carbs: workoutTarget ? workoutTarget.carbs : daily.carbs * share,
        protein: workoutTarget ? workoutTarget.proteinMin : daily.protein * share,
        fat: workoutTarget?.fatMax ?? daily.fat * share,
      })
    : undefined;
  // 벌크업 중에는 한 끼 목표를 넘겨도 괜찮습니다. 운동 직전의 지방만 경고합니다.
  const overOk: MacroKey[] =
    profile?.goal === 'bulk' ? (phase === 'pre' ? ['protein', 'carbs'] : ['protein', 'carbs', 'fat']) : ['protein'];

  function updateGrams(id: string, grams: number) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, grams } : it)));
  }

  function save() {
    addMeal({ mealType, photoUri, items, people });
    router.dismissTo('/');
  }

  return (
    <Screen edges={['bottom']}>
      <View>
        <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
        <View style={styles.aiBadge}>
          <Text style={styles.aiBadgeText}>AI 추정</Text>
        </View>
      </View>

      {/* 인원수 확인: AI가 그릇·수저 수로 추정한 값을 사용자가 확인하거나 고칩니다. */}
      <Card style={!peopleConfirmed ? { borderColor: Colors.warning, backgroundColor: Colors.warningSoft } : undefined}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            <Label>{peopleConfirmed ? `${people}명이 함께 먹었어요` : `${analysis.estimatedPeople}인분으로 보여요. 맞나요?`}</Label>
            <Muted>그릇과 수저 수로 추정했어요. 내 몫만 기록돼요.</Muted>
          </View>
          <Stepper
            value={people}
            onChange={(v) => {
              setPeople(v);
              setPeopleConfirmed(true);
            }}
            unit="명"
          />
        </View>
        {!peopleConfirmed && <Button title="네, 맞아요" variant="secondary" onPress={() => setPeopleConfirmed(true)} />}
      </Card>

      <Card>
        <Label>언제 먹었나요?</Label>
        <View style={styles.wrap}>
          {(Object.keys(MEAL_TYPE_LABEL) as MealType[]).map((t) => (
            <Chip key={t} label={MEAL_TYPE_LABEL[t]} selected={mealType === t} onPress={() => setMealType(t)} />
          ))}
        </View>
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <Label>내 몫 {people > 1 ? `(1/${people})` : ''}</Label>
          <Text style={styles.kcal}>{mine.kcal.toLocaleString('ko-KR')} kcal</Text>
        </View>
        <MacroBars intake={mine} target={mealTarget} overOk={overOk} />
        {mealTarget && <Muted>막대 기준: {MEAL_TYPE_LABEL[mealType]} 한 끼 목표</Muted>}
      </Card>

      {workoutChecks && (
        <Card style={{ gap: Spacing.two }}>
          <Label>{phase === 'pre' ? '운동 전 식사 체크' : '운동 후 회복 식사 체크'}</Label>
          {workoutChecks.map((c) => (
            <Text key={c.text} style={[styles.check, { color: c.ok ? Colors.primaryDark : Colors.warning }]}>
              {c.ok ? '✓' : '!'} {c.text}
            </Text>
          ))}
          <Muted style={{ fontSize: 12 }}>
            {phase === 'pre' ? '운동 1~3시간 전에 먹는 것을 권해요.' : '운동 후 2시간 안에 먹는 것을 권해요.'}
          </Muted>
        </Card>
      )}

      <Card>
        <Label>인식한 음식 (전체 양)</Label>
        <Muted>양이 다르면 고쳐주세요. 정확할수록 기록이 좋아져요.</Muted>
        {items.map((it) => {
          const n = roundNutrients(itemNutrients(it));
          return (
            <View key={it.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{it.name}</Text>
                <Muted>{n.kcal}kcal</Muted>
              </View>
              <Stepper value={it.grams} onChange={(g) => updateGrams(it.id, g)} min={10} max={2000} step={10} unit="g" />
              <Pressable
                accessibilityLabel={`${it.name} 삭제`}
                onPress={() => setItems((prev) => prev.filter((p) => p.id !== it.id))}
                style={styles.remove}>
                <Text style={{ color: Colors.textSecondary, fontSize: 16 }}>✕</Text>
              </Pressable>
            </View>
          );
        })}
      </Card>

      <Button title="기록하기" onPress={save} disabled={items.length === 0} />
      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  loadingPhoto: { width: 220, height: 220, borderRadius: Radius.lg, opacity: 0.6 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.lg, backgroundColor: Colors.border },
  aiBadge: {
    position: 'absolute',
    top: Spacing.two,
    left: Spacing.two,
    backgroundColor: 'rgba(17,24,39,0.7)',
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  aiBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  kcal: { fontSize: 22, fontWeight: '800', color: Colors.text },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  itemName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  remove: { padding: Spacing.one },
  check: { fontSize: 14, lineHeight: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
