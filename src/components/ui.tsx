import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import type { MacroKey, Nutrients } from '@/lib/nutrition';

export function Screen({ children, edges }: { children: ReactNode; edges?: ('top' | 'bottom')[] }) {
  return (
    <SafeAreaView style={styles.screen} edges={edges ?? ['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
      ]}>
      <Text style={[styles.buttonText, { color: primary ? '#fff' : Colors.primaryDark }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 20,
  step = 1,
  unit = '',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityLabel="줄이기"
        style={styles.stepBtn}
        onPress={() => onChange(Math.max(min, value - step))}>
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>
        {value}
        {unit}
      </Text>
      <Pressable
        accessibilityLabel="늘리기"
        style={styles.stepBtn}
        onPress={() => onChange(Math.min(max, value + step))}>
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

export function ProgressBar({
  value,
  max,
  color,
  overIsBad = true,
}: {
  value: number;
  max: number;
  color: string;
  /** 목표를 넘으면 빨간색으로 표시할지. 단백질처럼 넘어도 괜찮으면 false. */
  overIsBad?: boolean;
}) {
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  const over = overIsBad && max > 0 && value > max * 1.1;
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${ratio * 100}%`, backgroundColor: over ? Colors.danger : color }]} />
    </View>
  );
}

const MACROS = [
  { key: 'carbs', label: '탄수화물', color: Colors.carbs },
  { key: 'protein', label: '단백질', color: Colors.protein },
  { key: 'fat', label: '지방', color: Colors.fat },
] as const;

/**
 * 탄단지 막대 3개. target이 없으면 섭취량만 보여줍니다.
 * overOk에 든 영양소는 목표를 넘어도 빨간색으로 표시하지 않습니다 (예: 벌크업 중 단백질·탄수화물).
 */
export function MacroBars({
  intake,
  target,
  overOk = ['protein'],
}: {
  intake: Nutrients;
  target?: Nutrients;
  overOk?: MacroKey[];
}) {
  return (
    <View style={{ gap: Spacing.three }}>
      {MACROS.map((m) => (
        <View key={m.key} style={{ gap: Spacing.one }}>
          <View style={styles.rowBetween}>
            <Text style={styles.macroLabel}>{m.label}</Text>
            <Text style={styles.macroValue}>
              {Math.round(intake[m.key])}g{target ? ` / ${target[m.key]}g` : ''}
            </Text>
          </View>
          <ProgressBar
            value={intake[m.key]}
            max={target ? target[m.key] : intake[m.key] || 1}
            color={m.color}
            overIsBad={!overOk.includes(m.key)}
          />
        </View>
      ))}
    </View>
  );
}

export function Disclaimer() {
  return (
    <Muted style={{ textAlign: 'center', fontSize: 12 }}>
      AI가 사진으로 추정한 값이며 실제와 다를 수 있어요. 의학적 조언이 아니며, 질환이 있다면 전문가와 상담하세요.
    </Muted>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.three, paddingBottom: Spacing.five * 2 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.three },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  title: { fontSize: 22, fontWeight: '700', color: Colors.text },
  label: { fontSize: 15, fontWeight: '600', color: Colors.text },
  muted: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  button: { borderRadius: Radius.md, paddingVertical: 15, alignItems: 'center' },
  buttonPrimary: { backgroundColor: Colors.primary },
  buttonSecondary: { backgroundColor: Colors.primarySoft },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  chipSelected: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 14, color: Colors.text },
  chipTextSelected: { color: Colors.primaryDark, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 20, color: Colors.primaryDark, fontWeight: '700', lineHeight: 22 },
  stepValue: { minWidth: 56, textAlign: 'center', fontSize: 16, fontWeight: '700', color: Colors.text },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: Colors.border, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  macroLabel: { fontSize: 14, color: Colors.text },
  macroValue: { fontSize: 14, color: Colors.textSecondary },
});
