import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** 화면에 들어올 때마다 갱신되는 현재 시각(ms). 렌더 중 Date.now() 호출을 피합니다. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
    }, []),
  );
  return now;
}
