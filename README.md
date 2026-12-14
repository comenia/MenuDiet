# MenuDiet

운동하는 사람의 벌크업을 돕는 사진 식단 관리 앱입니다. 사진을 찍으면 칼로리와 탄단지를 분석하고, 운동 전후 식사가 목표에 맞는지(운동 후 단백질 0.25~0.4g/kg 등) 알려줍니다. 다이어트·균형 식단 목표도 고를 수 있습니다. Expo(React Native) 기반이며 Android를 먼저 출시하고 iOS로 확장합니다.

## 진행 단계

1. **앱 뼈대와 화면** (현재): 목표·운동 시간 설정, 오늘 요약(운동 전후 식사 체크), 촬영/앨범 선택, 분석 결과(가짜 데이터), 인원수 확인, 식단 기록
2. AI 사진 분석 연동 (AI API + 식약처 영양성분 DB)
3. 목적별 분석·인원수 판단 고도화
4. 통합 계정과 권한 테이블 (Supabase)
5. 웹 정기결제 (PortOne + 토스페이먼츠). 앱 안에는 결제 버튼·링크를 두지 않습니다.
6. 출시 준비 (비공개 테스트 12명·14일)
7. iOS 확장 (Apple IAP 포함)

## 실행

```bash
npm install
npx expo start        # Expo Go 앱으로 QR 스캔, 또는 a(Android 에뮬레이터) / w(웹)
npm test              # 영양 계산 로직 테스트
npm run typecheck
npx expo lint
```

## 구조

- `src/app/` 화면(Expo Router). `(tabs)/` 오늘·기록·내 정보 탭, `onboarding.tsx` 목표 설정, `result.tsx` 분석 결과
- `src/lib/nutrition.ts` 기초대사량(Mifflin-St Jeor), 목적별 목표, 인원수 나누기, 부족/초과 안내
- `src/lib/analyzeMeal.ts` 사진 분석(현재는 가짜 결과, 2단계에서 서버 호출로 교체)
- `src/state/app-store.tsx` 프로필·식단 상태(현재 메모리 저장, 4단계에서 서버 저장)
