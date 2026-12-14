import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Chip, Label, Muted, Screen, Stepper, Title } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  ACTIVITY_LABEL,
  calcTargets,
  GOAL_LABEL,
  type ActivityLevel,
  type Goal,
  type Profile,
  type Sex,
} from '@/lib/nutrition';
import { useAppStore } from '@/state/app-store';

const GOAL_DESC: Record<Goal, string> = {
  bulk: '근육을 키우고 싶어요. 열량과 단백질을 충분히, 운동 전후 식사까지 챙겨요.',
  diet: '체지방을 줄이고 싶어요. 열량은 줄이고 단백질은 넉넉히.',
  balanced: '지금 체중을 유지하며 골고루 먹고 싶어요.',
};

function NumberField({ label, value, onChange, unit }: { label: string; value: string; onChange: (v: string) => void; unit: string }) {
  return (
    <View style={{ flex: 1, gap: Spacing.one }}>
      <Muted>{label}</Muted>
      <View style={styles.inputWrap}>
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))}
          keyboardType="numeric"
          style={styles.input}
          maxLength={5}
          accessibilityLabel={label}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const { profile, setProfile } = useAppStore();
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? 'bulk');
  const [sex, setSex] = useState<Sex>(profile?.sex ?? 'female');
  const [age, setAge] = useState(profile ? String(profile.age) : '');
  const [height, setHeight] = useState(profile ? String(profile.heightCm) : '');
  const [weight, setWeight] = useState(profile ? String(profile.weightKg) : '');
  const [activity, setActivity] = useState<ActivityLevel>(profile?.activity ?? 'light');
  const [over14, setOver14] = useState(!!profile);
  const [works, setWorks] = useState(profile ? profile.workoutHour !== null : true);
  const [workoutHour, setWorkoutHour] = useState(profile?.workoutHour ?? 19);

  const ageN = Number(age);
  const heightN = Number(height);
  const weightN = Number(weight);
  const valid = ageN >= 14 && ageN <= 100 && heightN >= 100 && heightN <= 230 && weightN >= 30 && weightN <= 250;
  const draft: Profile | null = valid ? { sex, age: ageN, heightCm: heightN, weightKg: weightN, activity, goal, workoutHour: works ? workoutHour : null } : null;
  const preview = draft ? calcTargets(draft) : null;

  function save() {
    if (!draft) return;
    setProfile(draft);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Screen edges={['bottom']}>
      {/* 처음 설정할 때는 뒤로 갈 곳이 없으므로 뒤로가기를 숨깁니다. */}
      <Stack.Screen options={{ headerBackVisible: !!profile, gestureEnabled: !!profile }} />
      <View style={{ gap: Spacing.one }}>
        <Title>어떤 목표로 식단을 관리할까요?</Title>
        <Muted>목표에 맞춰 하루 열량과 탄단지를 계산해 드려요.</Muted>
      </View>

      <View style={{ gap: Spacing.two }}>
        {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
          <Pressable
            key={g}
            accessibilityRole="radio"
            accessibilityState={{ selected: goal === g }}
            onPress={() => setGoal(g)}
            style={[styles.goalCard, goal === g && styles.goalCardSelected]}>
            <Text style={[styles.goalTitle, goal === g && { color: Colors.primaryDark }]}>{GOAL_LABEL[g]}</Text>
            <Muted>{GOAL_DESC[g]}</Muted>
          </Pressable>
        ))}
      </View>

      <Card>
        <Label>기본 정보</Label>
        <View style={styles.row}>
          <Chip label="여성" selected={sex === 'female'} onPress={() => setSex('female')} />
          <Chip label="남성" selected={sex === 'male'} onPress={() => setSex('male')} />
        </View>
        <View style={styles.row}>
          <NumberField label="나이" value={age} onChange={setAge} unit="세" />
          <NumberField label="키" value={height} onChange={setHeight} unit="cm" />
          <NumberField label="몸무게" value={weight} onChange={setWeight} unit="kg" />
        </View>
        <Label>평소 활동량</Label>
        <View style={styles.wrap}>
          {(Object.keys(ACTIVITY_LABEL) as ActivityLevel[]).map((a) => (
            <Chip key={a} label={ACTIVITY_LABEL[a]} selected={activity === a} onPress={() => setActivity(a)} />
          ))}
        </View>
      </Card>

      <Card>
        <Label>보통 몇 시에 운동하세요?</Label>
        <Muted>운동 전후 식사를 알맞게 안내하는 데 써요.</Muted>
        <View style={styles.row}>
          <Chip label="운동해요" selected={works} onPress={() => setWorks(true)} />
          <Chip label="운동 안 해요" selected={!works} onPress={() => setWorks(false)} />
        </View>
        {works && (
          <View style={styles.hourRow}>
            <Text style={{ color: Colors.text, fontSize: 15 }}>운동 시작</Text>
            <Stepper value={workoutHour} onChange={setWorkoutHour} min={0} max={23} unit="시" />
          </View>
        )}
      </Card>

      {preview && (
        <Card style={{ backgroundColor: Colors.primarySoft, borderColor: Colors.primarySoft, gap: Spacing.one }}>
          <Text style={styles.previewTitle}>하루 목표 {preview.kcal.toLocaleString('ko-KR')}kcal</Text>
          <Text style={styles.previewBody}>
            탄수화물 {preview.carbs}g · 단백질 {preview.protein}g · 지방 {preview.fat}g
          </Text>
        </Card>
      )}

      {/* 만 14세 미만은 법정대리인 동의가 필요하므로 가입을 받지 않습니다. 건강정보 별도 동의는 4단계(로그인)에서 추가합니다. */}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: over14 }}
        onPress={() => setOver14(!over14)}
        style={styles.checkRow}>
        <View style={[styles.checkbox, over14 && styles.checkboxOn]}>{over14 && <Text style={styles.checkMark}>✓</Text>}</View>
        <Text style={{ color: Colors.text, flex: 1 }}>만 14세 이상입니다</Text>
      </Pressable>

      {age !== '' && ageN < 14 && <Muted style={{ color: Colors.danger }}>만 14세 이상만 이용할 수 있어요.</Muted>}

      <Button title="시작하기" onPress={save} disabled={!draft || !over14} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  hourRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  goalCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.three,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: Spacing.one,
  },
  goalCardSelected: { borderColor: Colors.primary, backgroundColor: '#F0FDF4' },
  goalTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.two,
  },
  input: { flex: 1, paddingVertical: 10, fontSize: 16, color: Colors.text, minWidth: 0 },
  unit: { color: Colors.textSecondary },
  previewTitle: { fontSize: 18, fontWeight: '800', color: Colors.primaryDark },
  previewBody: { fontSize: 14, color: Colors.primaryDark },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkMark: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
