// 태양: 지금 시간대의 해와 활력 안내, 한 달 달력
import { useMemo, useState } from 'preact/hooks';
import { Page, MonthGrid, Section } from '../common.jsx';
import { MoonGlyph } from '../art.jsx';
import { Moon3D } from '../../fx/Moon3D.jsx';
import { WEEK, dateKey } from '../../lib/util.js';
const pad = (n) => (n < 10 ? '0' : '') + n;
const fmtDay = (d) => (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEK[d.getDay()] + ')';
function sunStage(h) {
  if (h < 5) return ['새벽 전', '아직 해가 뜨기 전입니다. 가볍게 몸을 풀어 보세요.'];
  if (h < 8) return ['해 뜨는 시간', '아침 빛을 받으며 몸을 깨우기 좋은 때입니다.'];
  if (h < 11) return ['오전 햇살', '집중과 움직임에 좋은 환한 시간입니다.'];
  if (h < 15) return ['한낮의 해', '가장 밝은 시간입니다. 처지면 짧게 걸어 보세요.'];
  if (h < 18) return ['오후 햇살', '오후 활력으로 처진 몸을 다시 깨워 보세요.'];
  if (h < 21) return ['저녁 빛', '가볍게 몸을 풀며 하루를 정리하기 좋은 때입니다.'];
  return ['내일 아침 준비', '내일 아침을 위해 가볍게 스트레칭해 보세요.'];
}
export function MoonPage() {
  const now = useMemo(() => new Date(), []);
  const [ym, setYm] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [sel, setSel] = useState(null);
  const when = sel || now;
  const [name, desc] = sunStage(when.getHours());
  const todayKey = dateKey(now);
  const cell = (d, key) => (
    <button type="button" class={'cal-d moon-d' + (sel && dateKey(sel) === key ? ' sel' : '') + (key === todayKey ? ' today' : '')}
      aria-label={d + '일'} onClick={() => setSel(new Date(ym.getFullYear(), ym.getMonth(), d, 9))}>
      <MoonGlyph size={20} /><span>{d}</span>
    </button>
  );
  const rows = [['아침 깨우기', '일어나자마자 햇살과 스트레칭으로 몸을 깨웁니다.'],
    ['오전 집중', '환한 빛 아래에서 오늘의 한 가지를 정합니다.'],
    ['오후 활력', '처질 때 호흡과 움직임으로 기운을 채웁니다.'],
    ['저녁 충전', '가볍게 풀어 내일 아침을 준비합니다.']];
  return (
    <Page title="태양">
      <div class="moonp-hero">
        <div class="moonp-disc" style={{ width: '232px', height: '232px' }}><Moon3D size={232} /></div>
        <h2>{name}</h2>
        <p class="moonp-sub">{desc}</p>
        <p class="moonp-when">{fmtDay(when)} {pad(when.getHours())}:{pad(when.getMinutes())}</p>
        {sel && <div class="moonp-acts"><button type="button" class="chip-glass" onClick={() => setSel(null)}>지금으로</button></div>}
      </div>
      <Section title="하루의 활력">
        <div class="card list moon-cal">
          {rows.map((r) => <div class="row"><span class="row-icon"><MoonGlyph size={22} /></span><span class="row-main"><b>{r[0]}</b><span>{r[1]}</span></span></div>)}
        </div>
      </Section>
      <Section title="달력">
        <div class="card pad moon-cal"><MonthGrid ym={ym} onMove={setYm} cell={cell} future /></div>
        <p class="hint">날짜를 누르면 그날 아침 9시의 활력 안내를 보여 줍니다. 해 뜨는 시각은 지역과 계절에 따라 다릅니다.</p>
      </Section>
    </Page>
  );
}
