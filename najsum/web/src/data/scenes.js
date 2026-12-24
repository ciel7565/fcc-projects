// 풍경과 정물: 미리 계산해 둔 그림(tools/render)에 이름·보여 줄 자리·어울리는 소리를 붙인다
import { GEN } from './scenes.gen.js';
import { hashStr } from '../lib/util.js';

// [이름표, 이름, 작게 오려 보일 때의 세로 중심(위에서 0..1. 네모 표지와 낮은 띠가 다르면 [네모, 띠]), 오늘 화면 머리 카드에서의 세로 자리, 어울리는 소리]
const LIST = [
  ['dawn-sea', '일출 바다', 0.58, 1, { waves: 0.8, dawnmist: 0.5 }],
  ['moon-sea', '햇살 바다', [0.53, 0.48], 1, { waves: 0.7, birds: 0.35 }],
  ['island-dusk', '일출 섬', 0.62, 1, { waves: 0.6, birds: 0.35 }],
  ['day-ridge', '아침 능선', 0.45, 0.5, { wind: 0.6, birds: 0.4 }],
  ['lake', '일출 호수', 0.55, 0.7, { stillwater: 0.7, birds: 0.35 }],
  ['stars', '맑은 아침 하늘', 0.5, 0.4, { birds: 0.5, wind: 0.35 }],
  ['ripple', '햇살 물결', 0.6, 0.6, { stream: 0.6, stillwater: 0.5 }],
  ['snow-night', '햇살 숲', 0.56, 0.6, { birds: 0.5, wind: 0.4 }],
  ['rain-window', '햇살 창가', 0.5, 0.5, { birds: 0.35, dawnmist: 0.35 }],
  ['moon-jar', '햇살 항아리', [0.55, 0.6], 0.5, { birds: 0.5, stream: 0.3 }],
  ['sunbeam', '볕 드는 방', 0.5, 0.5, { birds: 0.4, dawnmist: 0.4 }],
  ['sand', '햇살 모래 정원', 0.55, 0.5, { wind: 0.4, stillwater: 0.4 }],
];
export const SCENES = LIST.filter((l) => GEN[l[0]]).map(([id, name, y, hy, mix]) => ({ id, name, y: [].concat(y)[0], yw: [].concat(y).pop(), hy, mix, ...GEN[id] }));
const BY = {};
for (const s of SCENES) BY[s.id] = s;
export const sceneById = (id) => BY[id] || SCENES[0];
export const imgUrl = (id, kind) => 'img/scenes/' + sceneById(id).id + '-' + kind + '.webp';   // kind: l 큰 그림, m 작은 그림, a 움직임용 보조 그림

// 주제·과정·깨우기마다 어울리는 그림
const MAP = {
  morning: 'dawn-sea', breath: 'ripple', calm: 'lake', heavy: 'day-ridge', kind: 'sunbeam', work: 'sunbeam', body: 'sand', sleep: 'sunbeam',
  start7: 'dawn-sea', sleep5: 'dawn-sea', calm7: 'lake', kind5: 'sunbeam', focus5: 'sunbeam',
  'm-wake': 'sunbeam', 'm-intent': 'dawn-sea', 'm-light': 'lake', 'b-anchor': 'ripple', 'b-count': 'sunbeam', 'b-long': 'island-dusk',
  'c-ground': 'snow-night', 'c-wave': 'dawn-sea', 'c-name': 'lake', 'h-weight': 'day-ridge', 'h-enough': 'dawn-sea', 'k-three': 'sunbeam', 'k-wish': 'dawn-sea',
  'w-reset': 'sand', 'w-eyes': 'day-ridge', 'w-before': 'sunbeam', 'y-scan': 'sand', 'y-shoulder': 'sunbeam', 's-down': 'sunbeam', 's-body': 'day-ridge', 's-count': 'dawn-sea',
  't-train': 'day-ridge', 't-island': 'dawn-sea', 't-forest': 'sunbeam', 'v-dawnsea': 'dawn-sea', 'v-ridge': 'day-ridge', 'v-moonjar': 'sunbeam', 'x-yeonsu': 'day-ridge', yeonsu7: 'day-ridge',
};
export const sceneOf = (id) => (BY[MAP[id]] ? MAP[id] : SCENES[hashStr(String(id)) % SCENES.length].id);
// 오늘 화면: 아침은 일출 바다, 낮은 볕 드는 방, 저녁은 아침 능선 실사
export const heroScene = (slot, illum) => (slot === 'morning' ? 'dawn-sea' : slot === 'day' ? 'sunbeam' : 'day-ridge');
