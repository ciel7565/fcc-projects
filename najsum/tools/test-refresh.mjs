import { open, suite } from './testlib.mjs';
const T = await open(); const S = suite();
await S.step('온보딩 후 오늘 화면에 리프레시 카드', async () => {
  await T.goto(); await T.waitSel('.onb');
  await T.tap('시작하기'); await T.page.type('.onb input', '보리'); await T.tap('15분'); await T.tap('다음');
  await T.tap('낮숨 시작하기'); await T.waitSel('.tabbar'); await T.sleep(600);
  S.check(await T.has('3분 아침 리프레시'), '홈 카드 없음'); await T.shot('rf-home');
});
await S.step('1단계 날씨 폭풍 선택 시 109 안내', async () => {
  await T.tap('3분 아침 리프레시 시작'); await T.wait('오늘의 날씨'); await T.tap('폭풍');
  S.check(await T.has('109'), '109 안내 없음'); await T.shot('rf-1-weather');
});
await S.step('2단계 몸 깨우기 실사 선택', async () => {
  await T.tap('다음'); await T.wait('몸 깨우기'); await T.tap('기지개 켜기'); await T.shot('rf-2-body');
});
await S.step('뒤로 가기 단계 내 이동', async () => {
  await T.tap('이전'); await T.wait('오늘의 날씨'); await T.tap('다음'); await T.wait('몸 깨우기');
});
await S.step('3단계 문장 카드 선택·보관', async () => {
  await T.tap('다음'); await T.wait('오늘의 한마디'); await T.shot('rf-3-sentence');
  await T.page.evaluate(() => document.querySelector('.rf-sentence-main').click());
});
await S.step('4단계 작은 시작 선택', async () => {
  await T.tap('다음'); await T.wait('작은 시작'); await T.tap('물 한 잔 마시기'); await T.shot('rf-4-small');
});
await S.step('5단계 카드·메모·저장', async () => {
  await T.tap('다음'); await T.wait('하루 열기'); S.check(await T.has('치료나 상담 프로그램은 아니에요'), '고지 없음');
  await T.page.type('.rf-memo input', '오늘도 시작');
  await T.shot('rf-5-card');
  await T.tap('하루 열기', { nth: -1 }); await T.sleep(700);
  const st = await T.state();
  S.check(st.refresh && st.refresh.length === 1 && st.refresh[0].weather === 'storm', '저장 안 됨 ' + JSON.stringify(st.refresh));
});
await S.step('아침 달력', async () => {
  await T.tap('3분 아침 리프레시 시작'); await T.wait('오늘의 날씨');
  await T.tap('아침 달력'); await T.wait('이번 주'); S.check(await T.has('109'), '달력 109 없음'); await T.shot('rf-cal');
});
const ok = S.done(T.errors);
await T.close(); process.exit(ok ? 0 : 1);
