// 2.1.0 모든 부분 음성 안내 정적 시험: 음성 연결 지점과 종소리 부재를 확인한다.
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let fail = 0;
const chk = (name, cond) => { console.log((cond ? 'OK  ' : 'FAIL') + ' ' + name); if (!cond) fail++; };

const vg = read('web/src/voice-guide.js');
chk('전역 버튼 음성', vg.includes('installVoiceGuide') && vg.includes("closest('button"));
chk('슬라이더·선택 음성', vg.includes("input[type=\"range\"]"));
chk('재생 중 양보', vg.includes('playerBusy'));
const main = read('web/src/main.jsx');
chk('앱 열 때 인사 음성', main.includes('모든 화면은 목소리로 안내'));
chk('토스트·확인창 음성', main.includes('u.toast.msg') && main.includes('u.confirm.title'));
const rf = read('web/src/ui/screens/Refresh.jsx');
chk('리프레시 단계 음성', rf.includes('단계, ') && rf.includes('문장 카드 세 장을 읽어 드릴게요'));
chk('리프레시 선택 음성', rf.includes('오늘의 날씨, ') && rf.includes('작은 시작, '));
chk('달력 음성', rf.includes('아침 달력이에요'));
chk('위기 안내 유지', rf.includes('tel:109'));
const pl = read('web/src/player.js');
chk('호흡 단계 음성', pl.includes('들이쉬어요.') && pl.includes('내쉬어요.'));
chk('타이머 중간·마침 음성', pl.includes('분 지났어요') && pl.includes('시간이 다 됐어요'));
const st = read('web/src/store.js');
chk('음성 설정 기본 켜짐', st.includes('voiceGuide: true') && st.includes('breathVoice: true'));
chk('종 강제 꺼짐 유지', st.includes("s.bell = 'none'") && st.includes('s.bellVol = 0'));
const tools = read('web/src/ui/screens/Tools.jsx');
chk('중간 종 문구 없음', !tools.includes('중간 종') && !tools.includes('차임'));
chk('버전 2.1.0', JSON.parse(read('package.json')).version === '2.1.0');
chk('매니페스트 code7', read('android/AndroidManifest.xml').includes('versionCode="7"'));
process.exit(fail ? 1 : 0);
