// 음성 스타일·감정 프리셋 (1.6.0)
// 기기 TTS 자체는 바꿀 수 없으므로 속도·높낮이·쉼·배경음 덕킹·종소리·음색(밝기) 조합으로 인상을 만든다.
// tone: -1(어둡고 깊은) ~ 1(밝고 맑은). 배경음·효과음은 WebAudio 필터로, TTS는 높낮이·속도로 근사한다.
export const VOICE_STYLES = [
  { id: 'calm', name: '상쾌', desc: '맑고 또렷하게 깨우는 음성', rate: 1.0, pitch: 1.08, pauseScale: 0.75, ambientVol: 0.45, duckLevel: 0.55, bellVol: 0.45, tone: -0.1 },
  { id: 'warm', name: '활기', desc: '따뜻하고 힘차게 일으키는 느낌', rate: 0.98, pitch: 1.06, pauseScale: 0.8, ambientVol: 0.5, duckLevel: 0.6, bellVol: 0.5, tone: 0.05 },
  { id: 'bright', name: '밝음', desc: '맑고 가볍게 깨우는 느낌', rate: 1.04, pitch: 1.12, pauseScale: 0.7, ambientVol: 0.4, duckLevel: 0.5, bellVol: 0.55, tone: 0.6 },
  { id: 'dark', name: '햇살', desc: '환하고 경쾌하게 깨우는 음색', rate: 1.08, pitch: 1.16, pauseScale: 0.6, ambientVol: 0.4, duckLevel: 0.5, bellVol: 0.55, tone: 0.8 },
  { id: 'whisper', name: '가볍게', desc: '가볍고 산뜻하게', rate: 1.02, pitch: 1.1, pauseScale: 0.7, ambientVol: 0.3, duckLevel: 0.4, bellVol: 0.4, tone: 0.3, voiceVol: 1 },
  { id: 'deep', name: '단단', desc: '낮지만 힘 있게 깨우는 울림', rate: 0.95, pitch: 0.92, pauseScale: 0.85, ambientVol: 0.45, duckLevel: 0.55, bellVol: 0.5, tone: -0.5 },
  { id: 'soft', name: '산뜻', desc: '부드럽지만 처지지 않게', rate: 0.97, pitch: 1.05, pauseScale: 0.85, ambientVol: 0.42, duckLevel: 0.5, bellVol: 0.42, tone: -0.15 },
  { id: 'clear', name: '명료', desc: '또렷하게 들리는 안내', rate: 1.02, pitch: 1.08, pauseScale: 0.7, ambientVol: 0.35, duckLevel: 0.45, bellVol: 0.5, tone: 0.35 },
  { id: 'slow', name: '여유', desc: '여유 있지만 깨어 있게', rate: 0.92, pitch: 1.0, pauseScale: 0.95, ambientVol: 0.4, duckLevel: 0.5, bellVol: 0.4, tone: -0.2 },
  { id: 'normal', name: '보통', desc: '일상 속도와 높낮이', rate: 1.02, pitch: 1.06, pauseScale: 0.75, ambientVol: 0.45, duckLevel: 0.6, bellVol: 0.5, tone: 0 },
];
export const EMOTIONS = [
  { id: 'none', name: '그대로', desc: '스타일 그대로', dRate: 0, dPitch: 0, dPause: 0, dTone: 0 },
  { id: 'calm', name: '상쾌', desc: '맑고 가볍게', dRate: 0.02, dPitch: 0.04, dPause: -0.1, dTone: 0.2 },
  { id: 'comfort', name: '응원', desc: '힘차게 응원하듯', dRate: 0.04, dPitch: 0.05, dPause: -0.15, dTone: 0.25 },
  { id: 'joy', name: '기쁨', desc: '밝고 가볍게', dRate: 0.07, dPitch: 0.08, dPause: -0.2, dTone: 0.3 },
  { id: 'focus', name: '집중', desc: '또렷하고 단단하게', dRate: 0.02, dPitch: -0.02, dPause: -0.1, dTone: 0.15 },
  { id: 'sleep', name: '깨우기', desc: '밝고 빠르게 몸을 깨우듯', dRate: 0.1, dPitch: 0.1, dPause: -0.3, dTone: 0.45 },
];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const styleById = (id) => VOICE_STYLES.find((x) => x.id === id) || VOICE_STYLES[0];
export const emotionById = (id) => EMOTIONS.find((x) => x.id === id) || EMOTIONS[0];
// 스타일+감정을 실제 설정 값으로 펼친다
export function applyStyleEmotion(styleId, emotionId) {
  const st = styleById(styleId), em = emotionById(emotionId);
  return {
    voiceStyle: st.id, emotion: em.id,
    rate: +clamp(st.rate + em.dRate, 0.6, 1.3).toFixed(2),
    pitch: +clamp(st.pitch + em.dPitch, 0.7, 1.3).toFixed(2),
    pauseScale: +clamp(st.pauseScale + em.dPause, 0.6, 2.2).toFixed(2),
    ambientVol: st.ambientVol, duckLevel: st.duckLevel, bellVol: st.bellVol,
    toneBright: +clamp(st.tone + em.dTone, -1, 1).toFixed(2),
    voiceVol: st.voiceVol == null ? 1 : st.voiceVol, // 속삭임(0.75)에서 다른 스타일로 바꿔도 작은 소리가 남지 않게
  };
}
export const toneLabel = (v) => v <= -0.6 ? '아주 어둡게' : v <= -0.25 ? '어둡게' : v < 0.25 ? '자연스럽게' : v < 0.6 ? '밝게' : '아주 밝게';

// 목소리 톤 프리셋 (1.8.0): 반음(semi) 단위 높낮이 + 음색 밝기 조합. TTS 자체 음색 변환은 아니고 피치·필터 인상 조절이다.
export const TONE_PRESETS = [
  { id: 'deep', name: '깊은 톤', desc: '아주 낮고 어둡게', semi: -6, bright: -0.6 },
  { id: 'low', name: '낮은 톤', desc: '낮고 차분하게', semi: -4, bright: -0.4 },
  { id: 'warm', name: '따뜻한 톤', desc: '포근하고 부드럽게', semi: -2, bright: 0.05 },
  { id: 'soft', name: '부드러운 톤', desc: '살짝 낮고 매끄럽게', semi: -1, bright: -0.2 },
  { id: 'mid', name: '중간 톤', desc: '기본 높낮이 그대로', semi: 0, bright: -0.1 },
  { id: 'clear', name: '맑은 톤', desc: '또렷하고 밝게', semi: 1, bright: 0.5 },
  { id: 'bright', name: '밝은 톤', desc: '가볍고 환하게', semi: 2, bright: 0.7 },
  { id: 'high', name: '높은 톤', desc: '높고 경쾌하게', semi: 3, bright: 0.4 },
];
export const tonePresetById = (id) => TONE_PRESETS.find((x) => x.id === id) || TONE_PRESETS[4];
export function applyTonePreset(id) { const p = tonePresetById(id); return { tonePreset: p.id, toneSemi: p.semi, toneBright: p.bright }; }
// 실제 TTS 피치: 기본 높낮이에 반음 이동을 곱한다 (기기 허용 0.5~2.0)
export const effectivePitch = (s) => +clamp((s.pitch || 1) * Math.pow(2, clamp(s.toneSemi || 0, -12, 12) / 12), 0.5, 2).toFixed(3);
export const semiLabel = (v) => !v ? '기본 높낮이' : (v > 0 ? '+' : '') + v + '반음' + (v > 0 ? ' 높게' : ' 낮게');
