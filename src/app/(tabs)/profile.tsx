import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Label, Muted, Screen, Title } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { ACTIVITY_LABEL, calcTargets, GOAL_LABEL } from '@/lib/nutrition';
import { useAppStore } from '@/state/app-store';

export default function ProfileScreen() {
  const { profile } = useAppStore();
  if (!profile) return null;
  const t = calcTargets(profile);

  return (
    <Screen>
      <Title>내 정보</Title>

      <Card>
        <Label>목표: {GOAL_LABEL[profile.goal]}</Label>
        <Muted>
          {profile.sex === 'male' ? '남성' : '여성'} · {profile.age}세 · {profile.heightCm}cm · {profile.weightKg}kg
        </Muted>
        <Muted>
          {ACTIVITY_LABEL[profile.activity]}
          {profile.workoutHour !== null ? ` · 보통 ${profile.workoutHour}시에 운동` : ''}
        </Muted>
        <View style={styles.targetBox}>
          <Text style={styles.targetText}>하루 {t.kcal.toLocaleString('ko-KR')}kcal</Text>
          <Text style={styles.targetSub}>
            탄수화물 {t.carbs}g · 단백질 {t.protein}g · 지방 {t.fat}g
          </Text>
        </View>
        <Button title="목표 다시 설정" variant="secondary" onPress={() => router.push('/onboarding')} />
      </Card>

      {/* 앱 안에는 가격·결제 버튼·외부 결제 링크를 두지 않습니다 (Google Play 소비 전용 앱 정책). 이용 상태만 표시합니다. */}
      <Card>
        <Label>이용 중인 플랜</Label>
        <Muted>무료 플랜 · 하루 AI 분석 3회</Muted>
      </Card>

      <Muted style={{ fontSize: 12 }}>
        이 앱은 식습관 기록을 돕는 일반 건강관리 앱이며 질병의 진단·치료·예방을 위한 의료기기가 아닙니다.
      </Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  targetBox: { backgroundColor: Colors.primarySoft, borderRadius: 12, padding: Spacing.three, gap: 2 },
  targetText: { fontSize: 18, fontWeight: '800', color: Colors.primaryDark },
  targetSub: { fontSize: 14, color: Colors.primaryDark },
});
