import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Muted, Screen, Title } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { perPerson, roundNutrients, sumNutrients } from '@/lib/nutrition';
import { MEAL_TYPE_LABEL, useAppStore, type Meal } from '@/state/app-store';

function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function dayLabel(ts: number) {
  const d = new Date(ts);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

export default function JournalScreen() {
  const { meals, removeMeal } = useAppStore();

  const groups = new Map<string, Meal[]>();
  for (const m of meals) {
    const key = dayKey(m.createdAt);
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }

  return (
    <Screen>
      <Title>식단 기록</Title>
      {meals.length === 0 && <Muted>아직 기록이 없어요. 오늘 탭에서 식사 사진을 찍어보세요.</Muted>}
      {[...groups.values()].map((dayMeals) => {
        const total = roundNutrients(sumNutrients(dayMeals.map((m) => perPerson(m.items, m.people))));
        return (
          <Card key={dayKey(dayMeals[0].createdAt)}>
            <View style={styles.rowBetween}>
              <Text style={styles.day}>{dayLabel(dayMeals[0].createdAt)}</Text>
              <Text style={styles.total}>{total.kcal.toLocaleString('ko-KR')} kcal</Text>
            </View>
            <Muted>
              탄 {total.carbs}g · 단 {total.protein}g · 지 {total.fat}g
            </Muted>
            {dayMeals.map((m) => {
              const n = roundNutrients(perPerson(m.items, m.people));
              return (
                <View key={m.id} style={styles.mealRow}>
                  <Image source={{ uri: m.photoUri }} style={styles.thumb} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mealTitle}>
                      {MEAL_TYPE_LABEL[m.mealType]} · {n.kcal}kcal
                    </Text>
                    <Muted>{m.items.map((i) => i.name).join(', ')}</Muted>
                  </View>
                  <Pressable accessibilityLabel="기록 삭제" onPress={() => removeMeal(m.id)} style={{ padding: Spacing.one }}>
                    <Text style={{ color: Colors.textSecondary }}>삭제</Text>
                  </Pressable>
                </View>
              );
            })}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  day: { fontSize: 16, fontWeight: '700', color: Colors.text },
  total: { fontSize: 16, fontWeight: '700', color: Colors.primaryDark },
  mealRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  thumb: { width: 48, height: 48, borderRadius: Radius.sm, backgroundColor: Colors.border },
  mealTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
});
