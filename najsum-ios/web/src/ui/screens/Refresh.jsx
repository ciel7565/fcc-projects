import { useState, useEffect, useRef } from 'preact/hooks';
import { Page } from '../common.jsx';
import { Icon } from '../icons.jsx';
import { nav, ui } from '../ui.js';
import { useStore, actions, getState } from '../../store.js';
import { WEATHERS, weatherById, SENTENCES, SEASON_SENTENCES, WEEKDAY_SENTENCES, BODY_ACTIONS, SMALL_STARTS, STEPS } from '../../data/refresh.js';
import { dateKey, dayIndex, WEEK } from '../../lib/util.js';
import { P } from '../../platform.js';
import { speakGuide, stopGuide } from '../../voice-guide.js';

const RISK = /(죽고\s*싶|자살|자해|사라지고\s*싶|끝내고\s*싶)/;
function Crisis() {
  return (
    <div class="rf-crisis" role="alert">
      <b>혼자 견디지 않아도 돼요</b>
      <p>많이 힘든 마음이 들면 지금 바로 도움을 청해 주세요. 자살예방 상담전화는 24시간 연결됩니다.</p>
      <div class="btn-row">
        <a class="btn" href="tel:109">109 전화하기</a>
        <a class="btn ghost" href="tel:15770199">1577-0199</a>
      </div>
      <p class="hint">위급한 상황이면 119로 전화하세요.</p>
    </div>
  );
}

export function RefreshPage() {
  const st = useStore();
  const today = st.refresh.find((r) => r.k === dateKey());
  const [step, setStep] = useState(0);
  const [weather, setWeather] = useState(today ? today.weather : '');
  const [body, setBody] = useState(today ? today.body : '');
  const [sentence, setSentence] = useState(today ? today.sentence : '');
  const [small, setSmall] = useState(today ? today.small : (st.refreshTomorrow || ''));
  const [memo, setMemo] = useState(today ? (today.memo || '') : '');
  const [custom, setCustom] = useState(''); const [burden, setBurden] = useState(today ? (today.burden || '') : ''); const [again, setAgain] = useState(today ? (today.again || '') : '');
  const [cat, setCat] = useState(0);
  const [left, setLeft] = useState(STEPS[0].sec);
  const [paused, setPaused] = useState(false);
  const [seed, setSeed] = useState(0);
  const stepRef = useRef(0); stepRef.current = step;

  // 기기 뒤로 가기: 단계 안에서 먼저 뒤로 가고, 첫 단계에서만 화면을 나간다
  useEffect(() => {
    ui.guard = () => { if (stepRef.current > 0) { setStep(stepRef.current - 1); return true; } return false; };
    return () => { ui.guard = null; };
  }, []);
  useEffect(() => { setLeft(STEPS[step].sec); setPaused(false); }, [step]);
  // 단계마다 무엇을 하면 되는지, 고를 수 있는 것까지 목소리로 읽어 준다
  useEffect(() => {
    const extra = [
      '맑음, 산들바람, 흐림, 비, 폭풍 중에서 골라요.',
      '기지개 켜기, 물 한 잔, 커튼 열기, 집 앞까지 걷기 중에서 골라 실제로 해 봐요.',
      '문장 카드 세 장을 읽어 드릴게요. ' + cards.join(' '),
      '몸, 공간, 사람, 일 중에서 작은 일 하나를 골라요.',
      '오늘의 날씨 ' + w.name + '. ' + (sentence || cards[0]) + ' 작은 시작은 ' + (small || '물 한 잔 마시기') + '예요.',
    ][step];
    speakGuide((step + 1) + '단계, ' + STEPS[step].name + '. ' + STEPS[step].guide + '. ' + extra, { delay: 300 });
    // eslint-disable-next-line
  }, [step]);
  useEffect(() => { if (seed > 0 && step === 2) speakGuide('다른 문장 세 장이에요. ' + cards.join(' '), { delay: 200 }); }, [seed]);
  const spokeEnd = useRef(-1);
  useEffect(() => {
    if (left === 0 && !paused && spokeEnd.current !== step) {
      spokeEnd.current = step;
      speakGuide(STEPS[step].name + ' 시간이 다 됐어요. 천천히 다음으로 넘어가도 돼요.');
    }
  }, [left, paused, step]);
  useEffect(() => () => stopGuide(), []);
  useEffect(() => {
    if (paused || left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left, paused]);

  const w = weatherById(weather || 'cloudy');
  const season = Math.floor((new Date().getMonth() % 12) / 3); const pool = SENTENCES[w.id].concat(SEASON_SENTENCES[season], [WEEKDAY_SENTENCES[new Date().getDay()]]);
  const di = dayIndex(new Date());
  const cards = [0, 1, 2].map((i) => pool[(di + seed * 3 + i) % pool.length]);
  const totalLeft = STEPS.slice(step).reduce((a, s) => a + s.sec, 0) - (STEPS[step].sec - left);
  const hardDays = (() => { let n = 0; const byK = {}; st.refresh.forEach((r) => { byK[r.k] = r.weather; });
    for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); const v = byK[dateKey(d)]; if (v === 'rain' || v === 'storm') n++; }
    return n; })();

  const next = () => { if (st.settings.haptics) P.haptic('light'); stopGuide(); setStep(Math.min(4, step + 1)); };
  const finish = () => {
    actions.saveRefresh({ weather: weather || 'cloudy', body, sentence, small, burden, again, memo: memo.trim().slice(0, 80) });
    actions.setRefreshTomorrow('');
    if (st.settings.haptics) P.haptic('success');
    speakGuide('하루를 열었어요. 오늘의 날씨 ' + w.name + '. ' + (sentence || cards[0]) + ' 작은 시작, ' + (small || '물 한 잔 마시기') + '. 오늘도 내 속도로 가요.');
    nav.toast('오늘의 아침 카드가 저장됐어요');
    nav.pop(true);
  };
  const share = async () => {
    const text = `오늘의 날씨: ${w.name}\n“${sentence || cards[0]}”\n작은 시작: ${small || '물 한 잔 마시기'}\n— 낮숨 3분 아침 리프레시`;
    const r = await P.share({ title: '낮숨 아침 카드', text });
    if (r === 'copied') nav.toast('카드를 복사했어요');
  };

  return (
    <Page title="3분 아침 리프레시" right={<button class="icon-btn" aria-label="아침 달력" onClick={() => nav.push('refreshCal')}><Icon name="book" /></button>}><div data-voice-rich="1">
      <div class="rf-head">
        <img class="rf-hero" src={step === 1 && body ? (BODY_ACTIONS.find((b) => b.id === body) || {}).img : step === 3 ? 'img/refresh/walk.webp' : w.img} alt="" />
        <div class="rf-shade" />
        <div class="rf-head-text">
          <span class="eyebrow">{step + 1} / 5 · {STEPS[step].name}</span>
          <h2>{STEPS[step].guide}</h2>
          <span class="rf-time">{paused ? '쉬는 중' : left > 0 ? `이 단계 ${left}초 · 전체 약 ${Math.max(0, totalLeft)}초` : '천천히 해도 돼요'}</span>
        </div>
      </div>
      <div class="rf-dots" aria-hidden="true">{STEPS.map((s, i) => <i class={i < step ? 'done' : i === step ? 'on' : ''} />)}</div>
      <div class="bar rf-bar"><i style={{ width: ((step + (1 - left / STEPS[step].sec)) / 5) * 100 + '%' }} /></div>

      {step === 0 && (
        <div>
          <div class="rf-weathers">
            {WEATHERS.map((x) => (
              <button class={'rf-weather' + (weather === x.id ? ' on' : '')} aria-pressed={weather === x.id ? 'true' : 'false'} onClick={() => { setWeather(x.id); speakGuide('오늘의 날씨, ' + x.name + '. ' + x.desc + (x.id === 'storm' ? ' 혼자 견디지 않아도 돼요. 힘든 날엔 언제든 109로 전화할 수 있어요.' : '')); }}>
                <img src={x.img} alt="" /><b>{x.name}</b><span>{x.desc}</span>
              </button>
            ))}
          </div>
          {(weather === 'storm' || hardDays >= 3) && <Crisis />}
          <p class="hint">기분을 고르고, 몸을 깨우고, 작은 일 하나로 하루를 여는 3분 아침 루틴이에요. 어느 단계든 건너뛸 수 있어요.</p>
        </div>
      )}

      {step === 1 && (
        <div class="rf-bodies">
          {BODY_ACTIONS.map((b) => (
            <button class={'rf-body' + (body === b.id ? ' on' : '')} aria-pressed={body === b.id ? 'true' : 'false'} onClick={() => { setBody(b.id); speakGuide(b.name + '. ' + b.desc + '. 실제로 해 보고 다 하면 다음을 눌러요.'); }}>
              <img src={b.img} alt="" /><span><b>{b.name}</b><small>{b.desc}</small></span>{body === b.id && <Icon name="check" size={18} />}
            </button>
          ))}
          <p class="hint">고른 뒤 실제로 해 보고, 다 하면 다음으로 넘어가요. 60초를 다 쓰지 않아도 돼요.</p>
        </div>
      )}

      {step === 2 && (
        <div>
          {cards.map((c) => (
            <div class={'rf-sentence' + (sentence === c ? ' on' : '')}>
              <button class="rf-sentence-main" aria-pressed={sentence === c ? 'true' : 'false'} onClick={() => { setSentence(c); speakGuide(c); }}>“{c}”</button>
              <button class={'icon-btn sm' + (st.refreshFav.indexOf(c) >= 0 ? ' fav on' : '')} aria-label="문장 보관" onClick={() => { const on = st.refreshFav.indexOf(c) < 0; actions.toggleRefreshFav(c); speakGuide(on ? '문장을 보관했어요.' : '문장 보관을 풀었어요.'); }}><Icon name="heart" size={18} /></button>
            </div>
          ))}
          <button class="link" onClick={() => { setSeed(seed + 1); }}>다른 문장 보기</button>
          {st.refreshFav.length > 0 && <p class="hint">보관한 문장 {st.refreshFav.length}개는 아침 달력에서 볼 수 있어요.</p>}
        </div>
      )}

      {step === 3 && (
        <div>
          <div class="chips rf-cats">
            {SMALL_STARTS.map((g, i) => <button class={'chip' + (cat === i ? ' on' : '')} onClick={() => { setCat(i); speakGuide(g.cat + ' 작은 시작이에요. ' + g.items.join(', ') + ' 중에서 골라요.'); }}>{g.cat}</button>)}
            {st.refreshCustom.length > 0 && <button class={'chip' + (cat === 4 ? ' on' : '')} onClick={() => setCat(4)}>내 목록</button>}
          </div>
          <div class="rf-smalls">
            {(cat === 4 ? st.refreshCustom : SMALL_STARTS[cat].items).map((t) => (
              <button class={'rf-small' + (small === t ? ' on' : '')} aria-pressed={small === t ? 'true' : 'false'} onClick={() => { setSmall(t); speakGuide('작은 시작, ' + t + '. 골랐어요.'); }}>
                <span>{t}</span>{small === t && <Icon name="check" size={17} />}
              </button>
            ))}
          </div>
          <div class="rf-custom">
            <input value={custom} maxLength={40} placeholder="직접 적기 (예: 현관 앞 1분 서 있기)" aria-label="작은 시작 직접 적기"
              onInput={(e) => setCustom(e.target.value)} />
            <button class="btn sm" disabled={!custom.trim()} onClick={() => { const v = actions.addRefreshCustom(custom); if (v) { setSmall(v); setCustom(''); speakGuide('작은 시작에 ' + v + '을 추가하고 골랐어요.'); } }}>추가</button>
          </div>
          {st.refreshTomorrow && small === st.refreshTomorrow && <p class="hint">어제 미리 골라 둔 작은 시작이에요.</p>}
        </div>
      )}

      {step === 4 && (
        <div>
          <section class="rf-card">
            <img src="img/refresh/greet.webp" alt="" />
            <div class="rf-card-body">
              <span class="eyebrow">오늘의 아침 카드 · {w.name}</span>
              <p class="rf-card-sentence">“{sentence || cards[0]}”</p>
              <p><b>몸 깨우기</b> {(BODY_ACTIONS.find((b) => b.id === body) || {}).name || '건너뜀'}</p>
              <p><b>작은 시작</b> {small || '물 한 잔 마시기'}</p>
            </div>
          </section>
          <div class="rf-feedback"><b>오늘 루틴은 어땠어요?</b><div class="chips">{['부담 없었어요','조금 길었어요','쉬웠어요'].map(x=><button class={'chip'+(burden===x?' on':'')} onClick={()=>{ setBurden(x); speakGuide(x); }}>{x}</button>)}</div><div class="chips">{['내일도 쓰고 싶어요','가끔 쓰고 싶어요','오늘은 여기까지'].map(x=><button class={'chip'+(again===x?' on':'')} onClick={()=>{ setAgain(x); speakGuide(x); }}>{x}</button>)}</div></div>
          <label class="rf-memo">한 줄 메모 <small>(선택, 이 기기에만 저장돼요)</small>
            <input value={memo} maxLength={80} placeholder="오늘 아침, 한 줄로 남기면" onInput={(e) => setMemo(e.target.value)} />
          </label>
          {RISK.test(memo) && <Crisis />}
          <div class="btn-row">
            <button class="btn ghost" onClick={share}><Icon name="share" size={16} />카드 나누기</button>
            <button class="btn ghost" onClick={() => { actions.setRefreshTomorrow(small || '물 한 잔 마시기'); speakGuide('내일 작은 시작으로 ' + (small || '물 한 잔 마시기') + '을 골라 뒀어요.'); nav.toast('내일 작은 시작으로 골라 뒀어요'); }}>내일 것도 고르기</button>
          </div>
          <p class="hint">이 루틴은 생각과 행동이 기분에 영향을 준다는 흐름을 참고한 아침 습관이에요. 치료나 상담 프로그램은 아니에요. 기록은 이 기기 안에만 저장되고 밖으로 나가지 않아요.</p>
          <button class="link" onClick={() => nav.push('refreshCal')}>아침 달력 보기</button>
        </div>
      )}

      <div class="rf-nav">
        {step > 0
          ? <button class="btn ghost" onClick={() => { stopGuide(); setStep(step - 1); }}>이전</button>
          : <button class="btn ghost" onClick={() => nav.pop(true)}>닫기</button>}
        <button class="btn ghost" onClick={() => { const np = !paused; setPaused(np); speakGuide(np ? '잠시 멈췄어요. 쉬어도 돼요.' : '계속해요. ' + STEPS[step].guide); }}>{paused ? '계속' : '잠시 멈춤'}</button>
        {step < 4
          ? <button class="btn" onClick={next}>{(step === 0 && !weather) || (step === 1 && !body) || (step === 2 && !sentence) || (step === 3 && !small) ? '건너뛰기' : '다음'}</button>
          : <button class="btn" onClick={finish}>하루 열기</button>}
      </div>
      <p class="hint center">힘든 날엔 언제든 <a href="tel:109">109</a>로 전화할 수 있어요 (24시간).</p>
      </div>
    </Page>
  );
}

export function RefreshCalendarPage() {
  const st = useStore();
  useEffect(() => { speakGuide('아침 달력이에요. 날짜를 누르면 그날의 날씨와 문장과 작은 시작을 읽어 드려요.', { delay: 300 }); }, []);
  const byK = {}; st.refresh.forEach((r) => { byK[r.k] = r; });
  const days = [];
  for (let i = 27; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  const weekCount = days.slice(-7).filter((d) => byK[dateKey(d)]).length;
  const [sel, setSel] = useState(dateKey());
  const r = byK[sel];
  return (
    <Page title="아침 달력">
      <p class="lead">점수 없이 돌아보는 기록이에요. 이번 주 {weekCount}번, 지금까지 {st.refresh.length}번 아침을 열었어요.</p>
      <div class="rf-cal">
        {days.map((d) => { const k = dateKey(d), x = byK[k]; return (
          <button class={'rf-cal-d' + (x ? ' has' : '') + (sel === k ? ' on' : '')} aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일${x ? ' ' + weatherById(x.weather).name : ''}`} onClick={() => { setSel(k); speakGuide(x ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일, ' + weatherById(x.weather).name + '. ' + (x.sentence || '') + (x.small ? ' 작은 시작은 ' + x.small + '이었어요.' : '') + (x.memo ? ' 메모, ' + x.memo : '') : (d.getMonth() + 1) + '월 ' + d.getDate() + '일은 기록이 없어요. 빠진 날이 있어도 괜찮아요.'); }}>
            {x ? <img src={weatherById(x.weather).img} alt="" /> : <span>{d.getDate()}</span>}
          </button> ); })}
      </div>
      {r ? (
        <section class="card pad rf-cal-detail">
          <span class="eyebrow">{sel} · {weatherById(r.weather).name}</span>
          {r.sentence && <p class="rf-card-sentence">“{r.sentence}”</p>}
          {r.small && <p><b>작은 시작</b> {r.small}</p>}
          {r.memo && <p><b>메모</b> {r.memo}</p>}
        </section>
      ) : <p class="hint">이 날은 기록이 없어요. 빠진 날이 있어도 괜찮아요.</p>}
      {st.refreshFav.length > 0 && (
        <div>
          <h4>보관한 문장</h4>
          {st.refreshFav.map((t) => (
            <div class="rf-sentence"><span class="rf-sentence-main">“{t}”</span>
              <button class="icon-btn sm fav on" aria-label="보관 해제" onClick={() => { actions.toggleRefreshFav(t); speakGuide('보관을 풀었어요.'); }}><Icon name="heart" size={18} /></button></div>
          ))}
        </div>
      )}
      <Crisis />
      <p class="hint">기록은 이 기기 안에만 있어요. 설정에서 백업하거나 지울 수 있어요.</p>
      {st.refresh.length > 0 && (
        <button class="link" onClick={() => nav.confirm({ title: '아침 기록 지우기', body: '아침 달력과 보관 문장을 모두 지울까요?', ok: '지우기', danger: true, onOk: () => actions.clearRefresh() })}>아침 기록 모두 지우기</button>
      )}
    </Page>
  );
}
