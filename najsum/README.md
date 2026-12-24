# 낮숨 Android — najsum-android

낮숨(Najsum) 안드로이드 앱 소스. 신체를 깨우는 태양 깨우기·활력 호흡 앱 — 로그인·광고·인터넷 연결이 없습니다.

## 1.4.0 다국어 음성

- 언어(한국어·English·日本語·简体中文·Español·Français·Deutsch·Português·Русский)를 고르면 명상 대본 문장과 안내 음성이 그 언어로 나옵니다. 음성은 기기 TTS의 해당 언어 음성을 씁니다.
- 고른 언어 음성이 기기에 없으면 다른 언어로 읽지 않고 자막으로 진행하며, 화면에 음성 내려받기 안내가 뜹니다.
- 대본 번역 꾸러미는 `web/i18n/script-<언어>.js` (원고 `tools/i18n-scripts/`, 생성 `node tools/i18n-scripts-build.mjs`).
iOS 코드는 [najsum-ios](https://github.com/ciel7565/najsum-ios) 리포에 있습니다.

## 1.3.0 3분 아침 리프레시

- 오늘 화면에서 시작하는 5단계 3분 루틴: 오늘의 날씨(20초)·몸 깨우기(60초, 실사 사진 4종)·오늘의 한마디(40초, 기분별 문장 카드·보관)·작은 시작(30초, 몸/공간/사람/일+직접 추가)·하루 열기(30초, 아침 카드·한 줄 메모·나누기·내일 것 미리 고르기). 어느 단계든 건너뛰기·잠시 멈춤 가능, 기기 뒤로 가기는 단계 안에서 먼저 뒤로 간다.
- 아침 달력: 최근 28일 날씨 그림, 이번 주/누적 횟수(연속 끊김 벌칙 없음), 보관 문장, 기록 전체 삭제. 기록은 기기 안에만 저장.
- 안전: 폭풍 선택·힘든 날 반복·메모 위험 표현 시 자살예방 상담전화 109(24시간)·1577-0199 안내. 치료·상담 프로그램이 아니라는 고지 포함, 효과 표현 없음.

## 버전

- 패키지: `app.najsum`
- 버전: **1.3.0** (versionCode **5**)
- minSdk **26** (Android 8.0) · targetSdk **36**
- 권한: 알림(`POST_NOTIFICATIONS`), 포그라운드 서비스(미디어 재생), 부팅 후 재등록, 진동, 화면 깨우기. 정확한 알람 권한 없음(Play 정책). **인터넷 권한 없음.**

## 구성

| 경로 | 무엇 |
| --- | --- |
| `android/` | Android 껍데기 — `AndroidManifest.xml`, 자바 소스, 리소스, APK 빌드 스크립트(`build.sh`) |
| `web/` | 웹 화면 소스 (Preact) — `tools/build.mjs`로 `dist/www`를 만든다 |
| `tools/` | 웹 빌드·테스트·그림 계산 도구 |
| `build-najsum-aab.sh` | AAB 빌드 스크립트 (aapt2 + bundletool, Gradle 없음) |
| `.github/workflows/android.yml` | CI — AAB 빌드 |

## 빌드

### 1. 웹 화면 만들기

```bash
npm install
node tools/build.mjs   # dist/www 생성
```

### 2. APK (테스트용)

```bash
ANDROID_JAR=$ANDROID_HOME/platforms/android-36/android.jar android/build.sh
# KEYSTORE를 지정하지 않으면 시험용 디버그 키를 새로 만들어 서명한다.
```

### 3. AAB (Play 스토어 제출용)

```bash
ANDROID_JAR=$ANDROID_HOME/platforms/android-36/android.jar \
BUNDLETOOL_JAR=/path/to/bundletool.jar \
KEYSTORE=/path/to/release.keystore KS_PASS=... KEY_ALIAS=key0 \
  ./build-najsum-aab.sh
# 결과: build/najsum-1.4.0.aab
```

필요 도구: JDK 17+, Android SDK (platform `android-36`, build-tools `36.0.0` — aapt2, d8, zipalign, apksigner), bundletool, Node 20+.

## 서명

서명 키스토어는 이 리포에 없습니다. 출시용 키는 본인이 준비해 `KEYSTORE` 환경 변수로 지정할 것.
낮숨 Play 제출용 AAB는 `CN=Najsum Personal Build` 키로 서명됐습니다. 키를 바꾸면 기존 설치본 업데이트가 안 되니 같은 키를 계속 쓸 것.
키스토어와 비밀번호는 절대 커밋하지 말 것.

## Play 스토어

- AAB로 제출합니다 (APK 불가). targetSdk 36.
- 신규 개인 계정은 출시 전 14일·12명 이상의 비공개 테스트가 필요합니다.
