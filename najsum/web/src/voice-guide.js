// 모든 부분 음성 안내 — 화면 이동·선택·카드·달력·설정·타이머·호흡까지 목소리로 읽어 준다.
// 종소리는 쓰지 않는다. 안내가 필요한 모든 순간은 이 목소리 하나로 알린다.
import { P } from './platform.js';
import { getState } from './store.js';
import { ttsLang } from './i18n.js';
import { effectivePitch } from './voice-style.js';

let lastText = '', lastAt = 0, pendingTimer = 0, seq = 0;

export function voiceGuideOn() {
  const s = getState().settings;
  return s.voiceGuide !== false;
}
function playerBusy() {
  const p = (typeof window !== 'undefined' && window.__najsumPlayer) || null;
  return !!(p && (p.status === 'playing' || p.status === 'ending'));
}
// 문장 단위로 나눠 쉼을 넣어 읽는다. 너무 긴 화면 글은 앞부분만 읽어 지치지 않게 한다.
function toItems(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').replace(/[“”]/g, '').trim().slice(0, 420);
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?。])\s+|(?<=요)\s+(?=[가-힣])/).map((x) => x.trim()).filter(Boolean);
  return (parts.length ? parts : [clean]).slice(0, 6).map((t) => ({ t, p: 320 }));
}
// speakGuide(text, {force, delay, kind})
//  force: 재생 중(타이머·호흡·마침 안내처럼 재생 자체의 안내)에도 읽는다.
//  kind: 'breath'|'timer' 이면 각각의 세부 설정을 따른다.
export function speakGuide(text, opt = {}) {
  const s = getState().settings;
  if (s.voiceGuide === false) return false;
  if (opt.kind === 'breath' && s.breathVoice === false) return false;
  if (opt.kind === 'timer' && s.timerVoice === false) return false;
  const items = toItems(Array.isArray(text) ? text.join(' ') : text);
  if (!items.length) return false;
  const joined = items.map((x) => x.t).join(' ');
  const now = Date.now();
  if (joined === lastText && now - lastAt < 1500) return false; // 같은 안내 중복 방지
  const my = ++seq;
  clearTimeout(pendingTimer);
  const run = () => {
    if (my !== seq) return;
    if (!opt.force && playerBusy()) return; // 깨우기 안내 음성과 겹치지 않는다
    lastText = joined; lastAt = Date.now();
    P.tts.play(items, {
      start: 0, rate: s.rate || 1.04, pitch: effectivePitch(s),
      volume: s.voiceVol == null ? 1 : s.voiceVol, voice: s.voiceId || '', lang: ttsLang(),
    }).catch(() => {});
  };
  if (opt.delay) pendingTimer = setTimeout(run, opt.delay);
  else run();
  return true;
}
export function stopGuide() { seq++; clearTimeout(pendingTimer); lastText = ''; }
// 음성 안내를 끌 때: 예약된 안내와 지금 읽는 안내까지 멈춘다(깨우기 재생 중이면 건드리지 않는다)
export function stopGuideNow() { stopGuide(); if (!playerBusy()) { try { P.tts.stop(); } catch (e) {} } }

// 화면의 모든 버튼·링크·카드를 눌렀을 때 그 내용을 읽어 준다.
// 이미 풍부하게 읽어 주는 영역(data-voice-rich)과 재생 화면, 입력 칸은 건드리지 않는다.
let installed = false;
export function installVoiceGuide() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('click', (e) => {
    if (!voiceGuideOn()) return;
    const el = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], [role="tab"], [role="radio"], [role="switch"]') : null;
    if (!el || el.disabled) return;
    if (el.closest('[data-voice-rich], [data-no-voice], .player, .mini, .sheet-wrap .backdrop')) return;
    if (el.closest('input, select, textarea')) return;
    const label = (el.getAttribute('aria-label') || el.innerText || el.textContent || '')
      .replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!label || label.length < 2) return;
    const pressed = el.getAttribute('aria-pressed');
    const checked = el.getAttribute('aria-checked');
    let say = label;
    if (pressed === 'true') say = label + ', 선택했어요.';
    else if (checked === 'true') say = label + ', 켜졌어요.';
    else if (checked === 'false') say = label + ', 꺼졌어요.';
    // 화면 전환·재생 시작이 먼저 일어나도록 잠깐 기다렸다 읽는다(재생이 시작되면 양보한다)
    speakGuide(say, { delay: 380 });
  }, false);
  // 슬라이더·선택 칸을 바꿨을 때도 값과 함께 읽어 준다
  document.addEventListener('change', (e) => {
    if (!voiceGuideOn()) return;
    const el = e.target;
    if (!el || !el.matches || !el.matches('select, input[type="range"]')) return;
    if (el.closest('[data-no-voice]')) return;
    const label = el.getAttribute('aria-label') || '설정';
    const val = el.tagName === 'SELECT'
      ? (el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : el.value)
      : el.value;
    speakGuide(label + ', ' + val + '으로 바꿨어요.', { delay: 250 });
  }, false);
}
