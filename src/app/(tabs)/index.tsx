import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Disclaimer, MacroBars, Muted, ProgressBar, Screen, Title } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import {
  calcTargets,
  dailyFeedback,
  GOAL_LABEL,
  perPerson,
  roundNutrients,
  sumNutrients,
  workoutMealTarget,
  workoutPhaseAt,
  type Profile,
} from '@/lib/nutrition';
import { pickMealPhoto } from '@/lib/pick-photo';
import { isSameDay, MEAL_TYPE_LABEL, useAppStore, type Meal } from '@/state/app-store';

export default function TodayScreen() {
  const { profile, meals } = useAppStore();
  const now = useNow();
  if (!profile) return <Redirect href="/onboarding" />;

  const target = calcTargets(profile);
  const todayMeals = meals.filter((m) => isSameDay(m.createdAt, now));
  const intake = roundNutrients(sumNutrients(todayMeals.map((m) => perPerson(m.items, m.people))));
  const hour = new Date(now).getHours();
  const tips = dailyFeedback(profile.goal, intake, target, Math.min(hour / 20, 1));

  async function startCapture(source: 'camera' | 'library') {
    const uri = await pickMealPhoto(source);
    if (uri) router.push({ pathname: '/result', params: { photoUri: uri } });
  }

  return (
    <Screen>
      <View>
        <Muted>{GOAL_LABEL[profile.goal]} 목표</Muted>
        <Title>오늘의 식단</Title>
      </View>

      <Card>
        <View style={styles.kcalRow}>
          <Text style={styles.kcalBig}>{intake.kcal.toLocaleString('ko-KR')}</Text>
          <Text style={styles.kcalTarget}> / {target.kcal.toLocaleString('ko-KR')} kcal</Text>
        </View>
        <ProgressBar value={intake.kcal} max={target.kcal} color={Colors.primary} />
        <MacroBars intake={intake} target={target} />
      </Card>

      {profile.workoutHour !== null && <WorkoutCard profile={profile} todayMeals={todayMeals} hour={hour} />}

      {todayMeals.length > 0 && (
        <Card style={{ backgroundColor: Colors.primarySoft, borderColor: Colors.primarySoft, gap: Spacing.two }}>
          {tips.map((t) => (
            <Text key={t} style={styles.tip}>
              • {t}
            </Text>
          ))}
        </Card>
      )}

      <View style={{ gap: Spacing.two }}>
        <Button title="📷  사진 찍어 기록하기" onPress={() => startCapture('camera')} />
        <Button title="앨범에서 선택" variant="secondary" onPress={() => startCapture('library')} />
      </View>

      <Card>
        <Text style={styles.sectionTitle}>오늘 먹은 것</Text>
        {todayMeals.length === 0 ? (
          <Muted>아직 기록이 없어요. 식사 사진을 찍으면 칼로리와 탄단지를 자동으로 계산해 드려요.</Muted>
        ) : (
          todayMeals.map((m) => {
            const n = roundNutrients(perPerson(m.items, m.people));
            return (
              <Pressable key={m.id} style={styles.mealRow}>
                <Image source={{ uri: m.photoUri }} style={styles.thumb} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.mealTitle}>
                    {MEAL_TYPE_LABEL[m.mealType]} · {m.items.map((i) => i.name).join(', ')}
                  </Text>
                  <Muted>
                    {n.kcal}kcal · 탄 {n.carbs}g 단 {n.protein}g 지 {n.fat}g
                    {m.people > 1 ? ` (${m.people}명 중 1인분)` : ''}
                  </Muted>
                </View>
              </Pressable>
            );
          })
        )}
      </Card>

      <Disclaimer />
    </Screen>
  );
}

function WorkoutCard({ profile, todayMeals, hour }: { profile: Profile; todayMeals: Meal[]; hour: number }) {
  const workoutHour = profile.workoutHour ?? 0;
  const phase = workoutPhaseAt(hour, workoutHour);
  const rows = (['pre', 'post'] as const).map((p) => {
    const meal = todayMeals.find((m) => m.mealType === (p === 'pre' ? 'preWorkout' : 'postWorkout'));
    const target = workoutMealTarget(p, profile.weightKg);
    const protein = meal ? Math.round(perPerson(meal.items, meal.people).protein) : null;
    return { p, label: p === 'pre' ? '운동 전' : '운동 후', target, protein };
  });

  let tip: string;
  if (phase === 'pre') {
    const left = (workoutHour - hour + 24) % 24;
    tip = `운동 ${left}시간 전이에요. 밥·바나나처럼 탄수화물 위주로, 기름진 음식은 피해서 드세요.`;
  } else if (phase === 'post') {
    tip = `운동 후 2시간 안에 단백질 ${rows[1].target.proteinMin}g 이상과 탄수화물을 함께 드세요.`;
  } else {
    tip = `오늘 ${workoutHour}시 운동 예정이에요. 단백질은 3~4시간 간격으로 나눠 드세요.`;
  }

  return (
    <Card style={{ gap: Spacing.two }}>
      <Text style={styles.sectionTitle}>운동 전후 식사</Text>
      {rows.map((r) => (
        <View key={r.p} style={styles.workoutRow}>
          <Text style={styles.workoutLabel}>{r.label}</Text>
          {r.protein === null ? (
            <Muted>아직 기록 없음</Muted>
          ) : (
            <Text style={{ color: r.protein >= r.target.proteinMin ? Colors.primaryDark : Colors.warning, fontWeight: '600' }}>
              {r.protein >= r.target.proteinMin ? '✓' : '!'} 단백질 {r.protein}/{r.target.proteinMin}g
            </Text>
          )}
        </View>
      ))}
      <Muted>{tip}</Muted>
    </Card>
  );
}

const styles = StyleSheet.create({
  workoutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  workoutLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  kcalRow: { flexDirection: 'row', alignItems: 'baseline' },
  kcalBig: { fontSize: 34, fontWeight: '800', color: Colors.text },
  kcalTarget: { fontSize: 16, color: Colors.textSecondary },
  tip: { fontSize: 14, color: Colors.primaryDark, lineHeight: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  mealRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  thumb: { width: 56, height: 56, borderRadius: Radius.sm, backgroundColor: Colors.border },
  mealTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
});
