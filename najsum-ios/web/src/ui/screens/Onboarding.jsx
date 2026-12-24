import { useState, useEffect } from 'preact/hooks';
import { ui } from '../ui.js';
import { Moon3D } from '../../fx/Moon3D.jsx';
import { Chips } from '../common.jsx';
import { LangButton } from '../LangPicker.jsx';
import { actions, getState } from '../../store.js';
import { P } from '../../platform.js';
import { ttsLang, sampleLine } from '../../i18n.js';
import { moonPhase } from '../../lib/util.js';
import { speakGuide } from '../../voice-guide.js';

const GOALS = [5, 10, 15, 20].map((m) => ({ id: m, name: m + '분' }));

export function Onboarding() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    speakGuide(['낮숨이에요. 태양처럼 몸을 깨우는 시간이에요. 기분을 고르고 몸을 깨우는 3분 아침 리프레시와 깨우기 안내를 목소리로 읽어 드려요.',
      '어떻게 불러 드릴까요? 이름은 비워 둬도 돼요. 하루에 얼마쯤 머물지 골라요.',
      '목소리를 한번 들어 볼까요? 들어 보기를 눌러 소리가 나는지 확인해요.'][step], { delay: 400 });
  }, [step]);
  useEffect(() => { ui.onbBack = step > 0 ? () => { setStep(step - 1); return true; } : null; return () => { ui.onbBack = null; }; }, [step]);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(10);
  const [heard, setHeard] = useState('');
  const mp = moonPhase();
  const finish = () => { actions.profile({ name: name.trim().slice(0, 12), goalMin: goal, createdAt: Date.now() }); actions.onboarded(); };
  const test = async () => {
    const s = getState().settings;
    const r = await P.tts.speak(sampleLine(), { rate: s.rate, pitch: s.pitch, volume: 1, voice: '', lang: ttsLang() });
    setHeard(r && r.voiced === false ? 'no' : 'yes');
  };
  return (
    <div class="onb">
      <div class="onb-moon"><Moon3D layer="onb" size={step === 0 ? 132 : 84} phase={mp.phase} /></div>
      {step === 0 && (
        <div class="onb-body">
          <h1>낮숨</h1>
          <p class="onb-lead">태양처럼 몸을 깨우는 시간</p>
          <p>아침 깨우기와 오후 활력에 맞춘 짧은 깨우기 안내과 호흡, 활력 이야기, 직접 섞는 배경음을 담았습니다. 모든 것은 이 기기 안에서만 움직이고, 기록도 여기에만 남습니다.</p>
          <div class="onb-lang"><LangButton /></div>
          <button class="btn moon block" onClick={() => setStep(1)}>시작하기</button>
        </div>
      )}
      {step === 1 && (
        <div class="onb-body">
          <h2>어떻게 불러 드릴까요?</h2>
          <input class="input" type="text" value={name} maxLength={12} placeholder="이름이나 별명 (비워 둬도 돼요)" aria-label="이름" onInput={(e) => setName(e.target.value)} />
          <h2>하루에 얼마쯤 머물까요?</h2>
          <Chips options={GOALS} value={goal} onChange={setGoal} />
          <p class="hint">나중에 설정에서 언제든 바꿀 수 있어요.</p>
          <button class="btn moon block" onClick={() => setStep(2)}>다음</button>
        </div>
      )}
      {step === 2 && (
        <div class="onb-body">
          <h2>목소리를 한번 들어 볼까요?</h2>
          <p>안내는 기기에 들어 있는 고른 언어의 음성이 읽어 드립니다. 소리가 나는지 먼저 확인해 보세요.</p>
          <button class="btn ghost block on-night" onClick={test}>들어 보기</button>
          {heard === 'yes' && <p class="hint">잘 들렸다면 준비가 끝났어요. 빠르기와 목소리는 설정에서 바꿀 수 있습니다.</p>}
          {heard === 'no' && <p class="hint">고른 언어의 음성을 찾지 못했어요. 그래도 자막과 배경음으로 진행할 수 있고, 기기 설정에서 음성을 내려받으면 목소리가 나옵니다.</p>}
          <button class="btn moon block" onClick={finish}>낮숨 시작하기</button>
        </div>
      )}
      <div class="onb-dots" aria-hidden="true">{[0, 1, 2].map((i) => <i class={i === step ? 'on' : ''} />)}</div>
    </div>
  );
}
