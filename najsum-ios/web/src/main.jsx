import { render } from 'preact';
import { useEffect } from 'preact/hooks';
import { initStore, useStore, flush, getState, update } from './store.js';
import { P } from './platform.js';
import { player, usePlayer, recoverPending } from './player.js';
import { engine } from './audio/engine.js';
import { ui, useUi, nav } from './ui/ui.js';
import { Icon } from './ui/icons.jsx';
import { Confirm } from './ui/common.jsx';
import { Home } from './ui/screens/Home.jsx';
import { Explore, CategoryPage, SessionSheet } from './ui/screens/Explore.jsx';
import { Programs, CoursePage } from './ui/screens/Programs.jsx';
import { Journal, JournalEdit } from './ui/screens/Journal.jsx';
import { Me, BadgesPage, FavoritesPage, HistoryPage } from './ui/screens/Me.jsx';
import { SettingsPage, RemindersPage, AboutPage } from './ui/screens/Settings.jsx';
import { TimerPage, BreathPage, SoundsPage } from './ui/screens/Tools.jsx';
import { PlayerOverlay, MiniPlayer } from './ui/screens/Player.jsx';
import { Onboarding } from './ui/screens/Onboarding.jsx';
import { SceneryPage, SceneSheet } from './ui/screens/Scenery.jsx';
import { MoonPage } from './ui/screens/MoonPage.jsx';
import { RefreshPage, RefreshCalendarPage } from './ui/screens/Refresh.jsx';
import { setCovered } from './fx/gl.js';
import { motion } from './fx/motion.js';
import { setLang, guessLang, onLang } from './i18n.js';
import { PlusHost } from './ui/Plus.jsx';
import { installVoiceGuide, speakGuide } from './voice-guide.js';

const TABS = [['home', '오늘', 'today', Home], ['explore', '둘러보기', 'compass', Explore], ['programs', '과정', 'path', Programs], ['journal', '일기', 'book', Journal], ['me', '나', 'user', Me]];
const PAGES = { category: CategoryPage, course: CoursePage, journalEdit: JournalEdit, badges: BadgesPage, favorites: FavoritesPage, history: HistoryPage, settings: SettingsPage, reminders: RemindersPage, about: AboutPage, timer: TimerPage, breath: BreathPage, sounds: SoundsPage, scenery: SceneryPage, moon: MoonPage, refresh: RefreshPage, refreshCal: RefreshCalendarPage };

function themeOf() {
  // 낮숨은 달숨과 반대인 아침 앱이라 밤에도 밝은 아침 테마를 유지한다.
  return 'light';
}
let lastChrome = '';
function applyTheme() {
  const st = getState(), ps = player.state;
  const t = themeOf(st.settings.theme);
  document.documentElement.setAttribute('data-theme', t);
  document.documentElement.setAttribute('data-motion', motion.rich() ? 'rich' : 'calm');
  const night = !st.onboarded || (ps.mode && ps.mode !== 'sound' && !ps.minimized && ps.status !== 'idle');
  // 오늘 화면의 3D 달은 다른 화면에 가려지면 쉰다
  setCovered('tab', !!(night || nav.top()));
  setCovered('page', !!night);                      // 풍경 감상·달 화면의 그림도 재생 화면에 가려지면 쉰다
  const scenery = !night && nav.top() && nav.top().name === 'scenery';
  const bg = '#FFF6E8';
  const key = bg;
  if (key !== lastChrome) { lastChrome = key; P.chrome({ bg, dark: false }); }
}

// 기기 뒤로 가기: 앱을 바로 백그라운드로 보내지 않고, 화면 안에서 하나씩 뒤로 간다.
// 확인 창 → 플러스 시트 → 시트 → 재생 화면(재생은 유지하고 접기) → 쌓인 페이지 →
// 온보딩 단계 → 이전 탭 순서로 닫고, 더 뒤로 갈 곳이 없을 때만 false를 돌려준다.
// false일 때만 기기 쪽이 앱을 백그라운드로 보낸다(재생 서비스는 그대로 이어진다).
function back() {
  if (ui.confirm) { nav.closeConfirm(); return true; }
  if (ui.plusClose) { ui.plusClose(); return true; }
  if (ui.sheet) { if (!ui.sheet.out) nav.closeSheet(); return true; }
  const ps = player.state;
  if (ps.mode && ps.mode !== 'sound' && !ps.minimized && ps.status !== 'idle') { if (ps.status === 'done') player.dismiss(); else player.minimize(true); return true; }
  if (nav.top()) { nav.pop(); return true; }
  if (ui.pages.length) return true; // 페이지가 물러나는 중이면 그 움직임이 끝날 때까지 뒤로 가기를 받는다
  if (ui.onbBack && ui.onbBack()) return true;
  return nav.backTab();
}

function App() {
  const u = useUi();
  const st = useStore();
  const ps = usePlayer();
  useEffect(applyTheme);
  useEffect(() => { const id = setInterval(applyTheme, 60000); return () => clearInterval(id); }, []);
  // 모든 부분 음성 안내: 알림 문구·확인 창·화면 이동을 목소리로 읽어 준다
  const toastKey = u.toast ? u.toast.key : 0;
  useEffect(() => { if (u.toast) speakGuide(u.toast.msg, { delay: 450 }); }, [toastKey]);
  const confirmKey = u.confirm ? (u.confirm.title || '') + (u.confirm.body || '') : '';
  useEffect(() => { if (u.confirm) speakGuide([u.confirm.title, u.confirm.body].filter(Boolean).join('. '), { delay: 350 }); }, [confirmKey]);
  const topName = nav.top() ? nav.top().name : '';
  useEffect(() => {
    const names = { home: '오늘 화면이에요.', explore: '둘러보기 화면이에요.', programs: '과정 화면이에요.', journal: '일기 화면이에요.', me: '나 화면이에요.' };
    if (!topName && names[u.tab]) speakGuide(names[u.tab], { delay: 500 });
  }, [u.tab, topName]);
  if (!st.onboarded) return <Onboarding />;
  const Tab = (TABS.find((t) => t[0] === u.tab) || TABS[0])[3];
  const mini = ps.mode && ps.status !== 'idle' && ps.status !== 'done' && (ps.mode === 'sound' || ps.minimized);
  return (
    <div class={'app' + (mini ? ' has-mini' : '') + (nav.top() ? ' has-page' : '') + (nav.top() && nav.top().name === 'scenery' ? ' has-scenery' : '')}>
      <main class="tabwrap" key={u.tab}><Tab /></main>
      <nav class="tabbar" aria-label="주 메뉴">
        <i class="tab-ind" style={{ '--i': Math.max(0, TABS.findIndex((t) => t[0] === u.tab)) }} />
        {TABS.map((t) => (
          <button class={u.tab === t[0] ? 'on' : ''} aria-current={u.tab === t[0] ? 'page' : undefined} onClick={() => nav.tab(t[0])}>
            <Icon name={t[2]} size={23} sw={u.tab === t[0] ? 2 : 1.6} /><span>{t[1]}</span>
          </button>
        ))}
      </nav>
      {u.pages.map((p) => { const C = PAGES[p.name]; return C ? <div class={'page-layer' + (p.out ? ' out' : '')} inert={p.out ? true : undefined} key={p.key}><C {...p.props} /></div> : null; })}
      <MiniPlayer />
      <PlayerOverlay />
      {u.sheet && u.sheet.name === 'session' && <SessionSheet key={u.sheet.key} {...u.sheet.props} />}
      {u.sheet && u.sheet.name === 'sceneSet' && <SceneSheet />}
      <PlusHost />
      {u.confirm && <Confirm />}
      {u.toast && <div class="toast" role="status" key={u.toast.key}>{u.toast.msg}</div>}
    </div>
  );
}

async function boot() {
  await initStore();
  P.setBackHandler(back);
  if (P.kind === 'web') {
    try {
      history.pushState({ d: 1 }, '');
      window.addEventListener('popstate', () => { if (back()) history.pushState({ d: 1 }, ''); else history.back(); });
    } catch (e) {}
    // 오프라인 보관은 웹으로 설치했을 때만 쓴다. 앱 안(Android·iOS)에서는 파일이 이미 꾸러미에 들어 있다
    if (!P.isNative && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else applyTheme(); });
  P.on('systemTheme', applyTheme);
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
  // 기기의 '동작 줄이기' 설정이 바뀌면 화면을 다시 그려 바로 따른다(3D 장면을 거두거나 다시 세운다)
  try { window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => update(() => {})); } catch (e) {}
  window.addEventListener('pagehide', flush);
  P.reminders.set(getState().reminders);
  recoverPending();
  
  document.documentElement.classList.add('k-' + P.kind);
  applyTheme(); // 첫 화면이 그려지기 전에 밝기·움직임 수준을 정해 둔다
  // 고른 언어(없으면 기기 언어)의 번역 꾸러미를 먼저 불러 첫 화면부터 그 언어로 보이게 한다. 늦어지면 기다리지 않는다.
  const want = getState().settings.lang || guessLang();
  if (want !== 'ko') await Promise.race([setLang(want), new Promise((r) => setTimeout(r, 1200))]);
  onLang(() => update(() => {}));   // 언어가 바뀌면 화면을 다시 그린다(직접 번역해 쓰는 곳들이 따라오게)
  installVoiceGuide();
  render(<App />, document.getElementById('app'));
  // 앱을 열면 인사와 오늘 할 일을 목소리로 알려 준다(설정에서 끌 수 있다)
  if (getState().onboarded) {
    const nm = getState().profile.name;
    setTimeout(() => speakGuide((nm ? nm + '님, ' : '') + '낮숨이에요. 기분을 고르고 몸을 깨우는 3분 아침 리프레시를 시작해 볼까요? 모든 화면은 목소리로 안내해 드려요.'), 900);
  }
}
boot();
