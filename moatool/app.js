'use strict';
const $=s=>document.querySelector(s), el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function download(name,blob){const a=el('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
function copyText(t,btn){navigator.clipboard.writeText(t).then(()=>{if(btn){const o=btn.textContent;btn.textContent='복사됨 ✓';setTimeout(()=>btn.textContent=o,1200)}})}
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR',{maximumFractionDigits:Math.abs(n)>=100?0:6}):'—';
async function sha(algo,text){const b=await crypto.subtle.digest(algo,new TextEncoder().encode(text));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const TOOLS=[];function T(cat,icon,name,desc,kind,arg){TOOLS.push({id:'t'+TOOLS.length,cat,icon,name,desc,kind,arg})}

/* ---------- 텍스트 변환 도구 ---------- */
const words=s=>s.trim().split(/[\s_-]+/).filter(Boolean);
const TRANS={
 upper:s=>s.toUpperCase(),lower:s=>s.toLowerCase(),
 title:s=>s.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()),
 sentence:s=>s.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g,c=>c.toUpperCase()),
 reverse:s=>[...s].reverse().join(''),revWords:s=>s.split(/\s+/).reverse().join(' '),
 noSpace:s=>s.replace(/\s+/g,''),trimLines:s=>s.split('\n').map(x=>x.trim()).join('\n'),
 sortLines:s=>s.split('\n').sort((a,b)=>a.localeCompare(b,'ko')).join('\n'),
 sortLinesDesc:s=>s.split('\n').sort((a,b)=>b.localeCompare(a,'ko')).join('\n'),
 dedupeLines:s=>[...new Set(s.split('\n'))].join('\n'),
 shuffleLines:s=>{const a=s.split('\n');for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.join('\n')},
 lineNumbers:s=>s.split('\n').map((x,i)=>(i+1)+'. '+x).join('\n'),
 removeNumbers:s=>s.replace(/[0-9]/g,''),removePunct:s=>s.replace(/[^\p{L}\p{N}\s]/gu,''),
 slug:s=>s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,''),
 snake:s=>words(s.toLowerCase()).join('_'),kebab:s=>words(s.toLowerCase()).join('-'),
 camel:s=>words(s.toLowerCase()).map((w,i)=>i?w[0].toUpperCase()+w.slice(1):w).join(''),
 pascal:s=>words(s.toLowerCase()).map(w=>w[0].toUpperCase()+w.slice(1)).join(''),
 constant:s=>words(s.toUpperCase()).join('_'),
 rot13:s=>s.replace(/[a-z]/gi,c=>String.fromCharCode((c<='Z'?90:122)>=(c=c.charCodeAt(0)+13)?c:c-26)),
 spaceToComma:s=>s.trim().split(/\s+/).join(', '),commaToLine:s=>s.split(',').map(x=>x.trim()).join('\n'),
 lineToComma:s=>s.split('\n').map(x=>x.trim()).filter(Boolean).join(', '),
 wrapQuotes:s=>s.split('\n').map(x=>'"'+x.replace(/"/g,'\\"')+'"').join('\n'),
 removeEmpty:s=>s.split('\n').filter(x=>x.trim()).join('\n'),
 repeat2:s=>s+'\n'+s,
 b64enc:s=>btoa(unescape(encodeURIComponent(s))),b64dec:s=>decodeURIComponent(escape(atob(s.trim()))),
 urlenc:s=>encodeURIComponent(s),urldec:s=>decodeURIComponent(s.trim()),
 htmlenc:s=>esc(s),htmldec:s=>{const t=el('textarea');t.innerHTML=s;return t.value},
 hexenc:s=>[...new TextEncoder().encode(s)].map(b=>b.toString(16).padStart(2,'0')).join(' '),
 hexdec:s=>new TextDecoder().decode(new Uint8Array(s.trim().split(/[\s,]+/).filter(Boolean).map(x=>parseInt(x,16)))),
 binenc:s=>[...new TextEncoder().encode(s)].map(b=>b.toString(2).padStart(8,'0')).join(' '),
 bindec:s=>new TextDecoder().decode(new Uint8Array(s.trim().split(/\s+/).filter(Boolean).map(x=>parseInt(x,2)))),
 unicodeEsc:s=>[...s].map(c=>c.charCodeAt(0)>127?'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'):c).join(''),
 jsonFmt:s=>JSON.stringify(JSON.parse(s),null,2),jsonMin:s=>JSON.stringify(JSON.parse(s)),
 jsonValid:s=>{JSON.parse(s);return '✅ 올바른 JSON입니다.'},
 xmlFmt:s=>{let d=0;return s.replace(/>\s*</g,'>\n<').split('\n').map(l=>{if(/^<\//.test(l))d--;const r='  '.repeat(Math.max(d,0))+l;if(/^<[^!?/][^>]*[^/]>$/.test(l))d++;return r}).join('\n')},
 sqlFmt:s=>s.replace(/\s+/g,' ').replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|ON|AND|OR|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM)\b/gi,'\n$1').trim(),
 sqlMin:s=>s.replace(/\s+/g,' ').trim(),
 cssMin:s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s*([{}:;,>])\s*/g,'$1').replace(/;}/g,'}').trim(),
 jsMin:s=>s.replace(/\/\/.*$/gm,'').replace(/\s+/g,' ').trim(),
 htmlMin:s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/>\s+</g,'><').replace(/\s+/g,' ').trim(),
 csvToJson:s=>{const[a,...r]=s.trim().split('\n').map(l=>l.split(',').map(x=>x.trim()));return JSON.stringify(r.map(row=>Object.fromEntries(a.map((h,i)=>[h,row[i]??'']))),null,2)},
 jsonToCsv:s=>{const a=JSON.parse(s);const h=[...new Set(a.flatMap(o=>Object.keys(o)))];return[h.join(','),...a.map(o=>h.map(k=>JSON.stringify(o[k]??'')).join(','))].join('\n')},
 mdToHtml:s=>s.split('\n').map(l=>{l=esc(l).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/`(.+?)`/g,'<code>$1</code>');
   const m=l.match(/^(#{1,6})\s+(.*)/);if(m)return`<h${m[1].length}>${m[2]}</h${m[1].length}>`;
   if(/^[-*]\s+/.test(l))return'<li>'+l.slice(2)+'</li>';return l?'<p>'+l+'</p>':''}).join('\n'),
 htmlToText:s=>{const d=el('div');d.innerHTML=s;return d.textContent},
 morseEnc:s=>{const M={a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.',0:'-----',' ':'/'};return[...s.toLowerCase()].map(c=>M[c]||'').join(' ')},
 morseDec:s=>{const M={'.-':'a','-...':'b','-.-.':'c','-..':'d','.':'e','..-.':'f','--.':'g','....':'h','..':'i','.---':'j','-.-':'k','.-..':'l','--':'m','-.':'n','---':'o','.--.':'p','--.-':'q','.-.':'r','...':'s','-':'t','..-':'u','...-':'v','.--':'w','-..-':'x','-.--':'y','--..':'z','.----':'1','..---':'2','...--':'3','....-':'4','.....':'5','-....':'6','--...':'7','---..':'8','----.':'9','-----':'0','/':' '};return s.trim().split(/\s+/).map(c=>M[c]||'').join('')},
};
[['대문자 변환','영문 텍스트를 모두 대문자로','upper'],['소문자 변환','영문 텍스트를 모두 소문자로','lower'],
['제목형 변환','각 단어 첫 글자를 대문자로','title'],['문장형 변환','문장 첫 글자를 대문자로','sentence'],
['문자 뒤집기','텍스트 순서를 거꾸로','reverse'],['단어 순서 뒤집기','단어 순서를 거꾸로','revWords'],
['공백 제거','모든 공백 삭제','noSpace'],['줄 앞뒤 공백 제거','각 줄을 다듬기','trimLines'],
['줄 정렬 (오름차순)','줄 단위 가나다·ABC 정렬','sortLines'],['줄 정렬 (내림차순)','줄 단위 역순 정렬','sortLinesDesc'],
['중복 줄 제거','같은 줄은 하나만 남기기','dedupeLines'],['줄 섞기','줄 순서를 무작위로','shuffleLines'],
['줄 번호 붙이기','각 줄 앞에 번호 추가','lineNumbers'],['숫자 제거','텍스트에서 숫자 삭제','removeNumbers'],
['특수문자 제거','글자·숫자·공백만 남기기','removePunct'],['빈 줄 제거','빈 줄 삭제','removeEmpty'],
['URL 슬러그 만들기','제목을 URL용 문자열로','slug'],['snake_case 변환','언더스코어 표기법으로','snake'],
['kebab-case 변환','하이픈 표기법으로','kebab'],['camelCase 변환','카멜 표기법으로','camel'],
['PascalCase 변환','파스칼 표기법으로','pascal'],['CONSTANT_CASE 변환','상수 표기법으로','constant'],
['ROT13 변환','영문 ROT13 암호화·복호화','rot13'],['공백을 쉼표로','단어를 쉼표로 구분','spaceToComma'],
['쉼표를 줄바꿈으로','쉼표 목록을 줄 단위로','commaToLine'],['줄을 쉼표 목록으로','줄 목록을 한 줄로','lineToComma'],
['따옴표 감싸기','각 줄을 큰따옴표로 감싸기','wrapQuotes'],['모스부호 인코딩','영문·숫자를 모스부호로','morseEnc'],
['모스부호 디코딩','모스부호를 영문으로','morseDec']].forEach(([n,d,k])=>T('텍스트','🔤',n,d,'trans',k));

[['Base64 인코딩','텍스트를 Base64로','b64enc'],['Base64 디코딩','Base64를 텍스트로','b64dec'],
['URL 인코딩','퍼센트 인코딩','urlenc'],['URL 디코딩','퍼센트 디코딩','urldec'],
['HTML 엔티티 인코딩','< > & 등을 엔티티로','htmlenc'],['HTML 엔티티 디코딩','엔티티를 문자로','htmldec'],
['16진수 인코딩','텍스트를 hex 바이트로','hexenc'],['16진수 디코딩','hex를 텍스트로','hexdec'],
['2진수 인코딩','텍스트를 binary로','binenc'],['2진수 디코딩','binary를 텍스트로','bindec'],
['유니코드 이스케이프','한글 등을 \\uXXXX로','unicodeEsc'],
['JSON 포맷터','JSON 들여쓰기·정렬','jsonFmt'],['JSON 압축','JSON 한 줄로','jsonMin'],
['JSON 유효성 검사','JSON 문법 확인','jsonValid'],['XML 포맷터','XML 들여쓰기','xmlFmt'],
['SQL 포맷터','SQL 키워드 줄바꿈','sqlFmt'],['SQL 압축','SQL 한 줄로','sqlMin'],
['CSS 압축','CSS 공백·주석 제거','cssMin'],['JS 압축 (간이)','JS 공백·주석 제거','jsMin'],
['HTML 압축','HTML 공백·주석 제거','htmlMin'],
['마크다운 → HTML','간이 마크다운 변환','mdToHtml'],['HTML → 텍스트','태그 제거하고 본문만','htmlToText']]
.forEach(([n,d,k])=>T('개발자','💻',n,d,'trans',k));
T('데이터','📊','CSV → JSON','CSV 표를 JSON 배열로','trans','csvToJson');
T('데이터','📊','JSON → CSV','JSON 배열을 CSV 표로','trans','jsonToCsv');

/* ---------- 단위 변환 ---------- */
const UNITS={
 length:{name:'길이 변환',u:{mm:.001,cm:.01,m:1,km:1000,인치:.0254,피트:.3048,야드:.9144,마일:1609.344,평:3.305785}},
 weight:{name:'무게 변환',u:{mg:1e-6,g:.001,kg:1,t:1000,온스:.0283495,파운드:.453592,근:.6}},
 area:{name:'넓이 변환',u:{'㎡':1,'평':3.305785,'헥타르':10000,'㎢':1e6,'에이커':4046.86,'제곱피트':.092903}},
 volume:{name:'부피 변환',u:{mL:.001,L:1,'㎥':1000,갤런:3.78541,컵:.236588,큰술:.0147868,작은술:.00492892}},
 speed:{name:'속도 변환',u:{'m/s':1,'km/h':1/3.6,mph:.44704,노트:.514444}},
 data:{name:'데이터 용량 변환',u:{B:1,KB:1024,MB:1024**2,GB:1024**3,TB:1024**4,bit:.125}},
 time:{name:'시간 변환',u:{초:1,분:60,시간:3600,일:86400,주:604800,년:31557600}},
 pressure:{name:'압력 변환',u:{Pa:1,kPa:1000,bar:100000,atm:101325,psi:6894.76}},
 energy:{name:'에너지 변환',u:{J:1,kJ:1000,cal:4.184,kcal:4184,Wh:3600,kWh:3600000}},
 power:{name:'전력 변환',u:{W:1,kW:1000,마력:745.7}},
 angle:{name:'각도 변환',u:{도:1,라디안:57.29578,그라디안:.9}},
 temp:{name:'온도 변환',temp:true},
};
Object.entries(UNITS).forEach(([k,v])=>T('유틸리티','📐',v.name,'단위 간 즉시 변환','conv',k));

/* ---------- 계산기 ---------- */
const CALCS={
 percent:{f:[['기준값',100],['비율 (%)',20]],fn:([a,b])=>`${fmt(a)}의 ${b}% = ${fmt(a*b/100)}`},
 percentOf:{f:[['부분값',20],['전체값',100]],fn:([a,b])=>`${fmt(a)}은(는) ${fmt(b)}의 ${fmt(a/b*100)}%`},
 discount:{f:[['원가 (원)',50000],['할인율 (%)',30]],fn:([a,b])=>`할인가 ${fmt(a*(1-b/100))}원 · 절약 ${fmt(a*b/100)}원`},
 vat:{f:[['공급가액 (원)',100000]],fn:([a])=>`부가세 ${fmt(a*.1)}원 · 합계 ${fmt(a*1.1)}원`},
 vatReverse:{f:[['합계금액 (원)',110000]],fn:([a])=>`공급가액 ${fmt(a/1.1)}원 · 부가세 ${fmt(a-a/1.1)}원`},
 tip:{f:[['금액 (원)',50000],['팁 비율 (%)',10],['인원',4]],fn:([a,b,c])=>`팁 ${fmt(a*b/100)}원 · 1인당 ${fmt(a*(1+b/100)/c)}원`},
 bmi:{f:[['키 (cm)',170],['몸무게 (kg)',65]],fn:([h,w])=>{const b=w/(h/100)**2;return`BMI ${b.toFixed(1)} (${b<18.5?'저체중':b<23?'정상':b<25?'과체중':'비만'})`}},
 bmr:{f:[['키 (cm)',170],['몸무게 (kg)',65],['나이',30],['성별 (남=1, 여=0)',1]],fn:([h,w,a,s])=>`기초대사량 약 ${fmt(10*w+6.25*h-5*a+(s?5:-161))} kcal/일`},
 loan:{f:[['대출금 (원)',100000000],['연이율 (%)',4.5],['기간 (년)',20]],fn:([p,r,y])=>{const m=r/1200,n=y*12,x=p*m/(1-(1+m)**-n);return`월 상환액 ${fmt(x)}원 · 총 이자 ${fmt(x*n-p)}원`}},
 compound:{f:[['원금 (원)',1000000],['연수익률 (%)',5],['기간 (년)',10],['월 적립 (원)',100000]],fn:([p,r,y,m])=>{let v=p;for(let i=0;i<y*12;i++)v=v*(1+r/1200)+m;return`만기 금액 약 ${fmt(v)}원 (납입 ${fmt(p+m*y*12)}원)`}},
 simpleInt:{f:[['원금 (원)',1000000],['연이율 (%)',3],['기간 (년)',2]],fn:([p,r,y])=>`이자 ${fmt(p*r/100*y)}원 · 합계 ${fmt(p*(1+r/100*y))}원`},
 hourly:{f:[['월급 (원)',3000000],['월 근무시간',209]],fn:([a,b])=>`시급 약 ${fmt(a/b)}원`},
 aspect:{f:[['가로',1920],['세로',1080]],fn:([w,h])=>{const g=(a,b)=>b?g(b,a%b):a;const d=g(w,h);return`비율 ${w/d} : ${h/d} (${(w/h).toFixed(3)})`}},
 average:{text:'숫자 목록 (쉼표·공백 구분)',fn:s=>{const a=s.split(/[\s,]+/).filter(Boolean).map(Number);return`개수 ${a.length} · 합계 ${fmt(a.reduce((x,y)=>x+y,0))} · 평균 ${fmt(a.reduce((x,y)=>x+y,0)/a.length)} · 최소 ${fmt(Math.min(...a))} · 최대 ${fmt(Math.max(...a))}`}},
 median:{text:'숫자 목록',fn:s=>{const a=s.split(/[\s,]+/).filter(Boolean).map(Number).sort((x,y)=>x-y);const m=a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2;const avg=a.reduce((x,y)=>x+y,0)/a.length;const sd=Math.sqrt(a.reduce((x,y)=>x+(y-avg)**2,0)/a.length);return`중앙값 ${fmt(m)} · 평균 ${fmt(avg)} · 표준편차 ${fmt(sd)}`}},
 prime:{f:[['숫자',97]],fn:([n])=>{if(n<2)return'소수가 아닙니다';for(let i=2;i*i<=n;i++)if(n%i===0)return`${n}은(는) 소수가 아닙니다 (${i}로 나누어짐)`;return`${n}은(는) 소수입니다 ✅`}},
 factorial:{f:[['n (0~170)',10]],fn:([n])=>{let r=1;for(let i=2;i<=n;i++)r*=i;return`${n}! = ${r.toExponential(6)}`}},
 gcdlcm:{f:[['숫자 A',48],['숫자 B',36]],fn:([a,b])=>{const g=(x,y)=>y?g(y,x%y):x;const d=g(a,b);return`최대공약수 ${d} · 최소공배수 ${a*b/d}`}},
 baseConv:{f:[['10진수 숫자',255]],fn:([n])=>`2진수 ${n.toString(2)}\n8진수 ${n.toString(8)}\n16진수 ${n.toString(16).toUpperCase()}`},
 roman:{f:[['숫자 (1~3999)',2026]],fn:([n])=>{const t=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let r='';for(const[v,s]of t)while(n>=v){r+=s;n-=v}return r}},
 fraction:{f:[['분자',12],['분모',18]],fn:([a,b])=>{const g=(x,y)=>y?g(y,x%y):x;const d=g(Math.abs(a),Math.abs(b));return`${a}/${b} = ${a/d}/${b/d} = ${fmt(a/b)}`}},
 quadratic:{f:[['a',1],['b',-3],['c',2]],fn:([a,b,c])=>{const d=b*b-4*a*c;if(d<0)return'실근이 없습니다 (판별식 < 0)';return`x = ${fmt((-b+Math.sqrt(d))/(2*a))}, ${fmt((-b-Math.sqrt(d))/(2*a))}`}},
 triangle:{f:[['밑변',10],['높이',6]],fn:([a,b])=>`넓이 ${fmt(a*b/2)}`},
 circle:{f:[['반지름',5]],fn:([r])=>`넓이 ${fmt(Math.PI*r*r)} · 둘레 ${fmt(2*Math.PI*r)}`},
 pyth:{f:[['변 A',3],['변 B',4]],fn:([a,b])=>`빗변 ${fmt(Math.hypot(a,b))}`},
 ohm:{f:[['전압 (V)',220],['저항 (Ω)',100]],fn:([v,r])=>`전류 ${fmt(v/r)} A · 전력 ${fmt(v*v/r)} W`},
 margin:{f:[['판매가 (원)',10000],['원가 (원)',6000]],fn:([a,b])=>`이익 ${fmt(a-b)}원 · 마진율 ${fmt((a-b)/a*100)}% · 마크업 ${fmt((a-b)/b*100)}%`},
 roi:{f:[['투자금 (원)',1000000],['회수금 (원)',1300000]],fn:([a,b])=>`수익 ${fmt(b-a)}원 · ROI ${fmt((b-a)/a*100)}%`},
 breakeven:{f:[['고정비 (원)',1000000],['개당 판매가 (원)',10000],['개당 변동비 (원)',6000]],fn:([f,p,v])=>`손익분기 수량 ${fmt(Math.ceil(f/(p-v)))}개`},
 fuel:{f:[['거리 (km)',100],['연비 (km/L)',12],['유가 (원/L)',1700]],fn:([d,e,p])=>`필요 연료 ${fmt(d/e)} L · 비용 ${fmt(d/e*p)}원`},
 pace:{f:[['거리 (km)',10],['시간 (분)',50]],fn:([d,m])=>`페이스 ${fmt(m/d)}분/km · 속도 ${fmt(d/(m/60))} km/h`},
};
const CALC_NAMES={percent:'퍼센트 계산기',percentOf:'비율 계산기',discount:'할인 계산기',vat:'부가세 계산기',vatReverse:'부가세 역산',tip:'팁·더치페이 계산기',bmi:'BMI 계산기',bmr:'기초대사량 계산기',loan:'대출 상환 계산기',compound:'복리·적립 계산기',simpleInt:'단리 계산기',hourly:'시급 계산기',aspect:'화면 비율 계산기',average:'평균·합계 계산기',median:'중앙값·표준편차',prime:'소수 판별기',factorial:'팩토리얼 계산기',gcdlcm:'최대공약수·최소공배수',baseConv:'진법 변환기',roman:'로마 숫자 변환',fraction:'분수 약분',quadratic:'이차방정식 풀이',triangle:'삼각형 넓이',circle:'원 넓이·둘레',pyth:'피타고라스 계산기',ohm:'옴의 법칙 계산기',margin:'마진율 계산기',roi:'ROI 계산기',breakeven:'손익분기점 계산기',fuel:'유류비 계산기',pace:'러닝 페이스 계산기'};
Object.entries(CALC_NAMES).forEach(([k,n])=>T(['margin','roi','breakeven','vat','vatReverse'].includes(k)?'비즈니스':'유틸리티','🧮',n,'값을 넣으면 바로 계산','calc',k));

/* ---------- 커스텀 도구 등록 ---------- */
const CUSTOM=[
['이미지','🖼️','이미지 변환 (PNG)','이미지를 PNG로 변환','img','png'],
['이미지','🖼️','이미지 변환 (JPG)','이미지를 JPG로 변환','img','jpg'],
['이미지','🖼️','이미지 변환 (WebP)','이미지를 WebP로 변환','img','webp'],
['이미지','🗜️','이미지 압축','품질을 낮춰 용량 줄이기','img','compress'],
['이미지','📏','이미지 크기 조절','가로·세로 크기 변경','img','resize'],
['이미지','⬛','정사각형 자르기','가운데 기준 1:1 크롭','img','square'],
['이미지','🔄','이미지 90° 회전','오른쪽으로 회전','img','rot90'],
['이미지','🔄','이미지 180° 회전','뒤집어 회전','img','rot180'],
['이미지','↔️','이미지 좌우 반전','거울처럼 뒤집기','img','flipH'],
['이미지','↕️','이미지 상하 반전','위아래 뒤집기','img','flipV'],
['이미지','🌑','흑백 변환','그레이스케일 필터','img','gray'],
['이미지','📷','세피아 필터','빈티지 색감','img','sepia'],
['이미지','🌗','색상 반전','네거티브 효과','img','invert'],
['이미지','💧','이미지 흐리게','블러 효과','img','blur'],
['이미지','☀️','밝기 높이기','밝게 보정','img','bright'],
['이미지','🎚️','대비 높이기','명암 대비 강화','img','contrast'],
['이미지','🌈','채도 높이기','색을 진하게','img','saturate'],
['이미지','🔲','테두리 추가','색 테두리 두르기','img','border'],
['이미지','🏷️','워터마크 넣기','이미지에 텍스트 표시','img','watermark'],
['이미지','ℹ️','이미지 정보','크기·형식·용량 확인','img','info'],
['이미지','🎨','이미지 색상 추출','대표 색상 팔레트 뽑기','img','palette'],
['이미지','🧩','파비콘 만들기','32×32 PNG 아이콘','img','favicon'],
['PDF','📄','PDF 병합','여러 PDF를 하나로','pdfMerge'],
['PDF','✂️','PDF 분할·추출','페이지 범위 추출','pdfSplit'],
['PDF','🔄','PDF 페이지 회전','모든 페이지 90° 회전','pdfRotate'],
['PDF','🗑️','PDF 페이지 삭제','지정 페이지 제거','pdfDelete'],
['PDF','🔢','PDF 페이지 번호','하단에 번호 추가','pdfNumbers'],
['PDF','ℹ️','PDF 정보','페이지 수·크기 확인','pdfInfo'],
['PDF','🖼️','이미지 → PDF','JPG·PNG를 PDF로','imgToPdf'],
['PDF','📝','PDF → 텍스트','본문 텍스트 추출','pdfText'],
['데이터','📈','CSV 분석','행·열·통계 요약','csvAnalyze'],
['데이터','🧹','CSV 중복 행 제거','같은 행 정리','csvDedupe'],
['데이터','🔍','텍스트 비교 (Diff)','두 텍스트 차이 확인','diff'],
['개발자','🎫','JWT 디코더','헤더·페이로드 해석','jwt'],
['개발자','🔎','정규식 테스터','패턴 매칭 확인','regex'],
['개발자','⏱️','타임스탬프 변환','Unix 시간 ↔ 날짜','timestamp'],
['개발자','🆔','UUID 생성기','UUID v4 여러 개','uuid'],
['개발자','🎲','Nano ID 생성기','짧은 무작위 ID','nanoid'],
['개발자','📐','px ↔ rem 변환','CSS 단위 변환','pxrem'],
['텍스트','🔢','단어 수 세기','단어·문자·문장 통계','wordCount'],
['텍스트','📖','읽기 시간 계산','예상 낭독 시간','readTime'],
['텍스트','✍️','더미 텍스트 생성','로렘 입숨 문단','lorem'],
['텍스트','🔁','텍스트 반복','같은 문장 N번 반복','repeatText'],
['디자인','🎨','색상 변환기','HEX·RGB·HSL 변환','color'],
['디자인','🌈','그라디언트 생성기','CSS 그라디언트 코드','gradient'],
['디자인','🎭','팔레트 생성기','조화로운 색 조합','paletteGen'],
['디자인','👁️','대비 검사기','WCAG 명암비 확인','contrastCheck'],
['디자인','🌫️','그림자 생성기','CSS box-shadow','shadow'],
['디자인','⬜','모서리 둥글기','border-radius 미리보기','radius'],
['파일','🗜️','ZIP 만들기','여러 파일을 압축','zipCreate'],
['파일','📂','ZIP 내용 보기','압축 파일 목록 확인','zipList'],
['파일','ℹ️','파일 정보 검사','이름·크기·형식 확인','fileInfo'],
['파일','🔏','파일 해시 계산','SHA-256 체크섬','fileHash'],
['파일','🔡','파일 → Base64','파일을 데이터 URL로','fileB64'],
['유틸리티','🔳','QR 코드 생성기','링크·텍스트 QR 만들기','qr'],
['유틸리티','📅','날짜 차이 계산','두 날짜 사이 일수','dateDiff'],
['유틸리티','🎂','나이 계산기','만 나이·띠 확인','age'],
['유틸리티','⏳','디데이 계산기','목표일까지 남은 날','dday'],
['유틸리티','🧮','과학 계산기','수식 입력 계산','sciCalc'],
['유틸리티','🎲','주사위 굴리기','무작위 주사위','dice'],
['유틸리티','🪙','동전 던지기','앞면·뒷면 결정','coin'],
['유틸리티','🎯','무작위 숫자 뽑기','범위 내 난수','randNum'],
['유틸리티','👥','팀 나누기','이름 목록을 팀으로','teamSplit'],
['유틸리티','⏱️','스톱워치','시간 측정·랩 기록','stopwatch'],
['유틸리티','🍅','뽀모도로 타이머','25분 집중 타이머','pomodoro'],
['비즈니스','🧾','견적서 만들기','항목·합계 견적서 인쇄','invoice'],
['비즈니스','🧾','영수증 만들기','간이 영수증 인쇄','receipt'],
['소셜','🏷️','해시태그 생성기','키워드로 태그 만들기','hashtags'],
['소셜','✏️','글자 수 제한 검사','플랫폼별 길이 확인','charLimit'],
['소셜','😀','이모지 복사판','자주 쓰는 이모지 복사','emoji'],
['소셜','👤','아이디 생성기','닉네임 후보 만들기','username'],
['소셜','🖼️','소셜 이미지 메이커','텍스트 카드 이미지','socialImg'],
['보안','🔑','비밀번호 생성기','안전한 무작위 비밀번호','password'],
['보안','🛡️','비밀번호 강도 검사','길이·조합 평가','pwStrength'],
['보안','🔢','PIN 생성기','숫자 비밀번호','pin'],
['보안','🗝️','암호 문구 생성기','단어 조합 패스프레이즈','passphrase'],
['보안','🔐','텍스트 암호화','비밀번호로 AES 암호화','encrypt'],
['보안','🔓','텍스트 복호화','암호문 복원','decrypt'],
['보안','#️⃣','해시 생성기','SHA-1·256·384·512','hash'],
['미디어','🎵','오디오 정보·재생','길이 확인과 재생','audioInfo'],
['미디어','🎬','동영상 프레임 추출','현재 장면을 이미지로','videoFrame'],
['미디어','🎼','톤 생성기','주파수 소리 재생','tone'],
['미디어','🥁','메트로놈','BPM 박자 소리','metronome'],
];
CUSTOM.forEach(([c,i,n,d,k,a])=>T(c,i,n,d,k,a));

/* ---------- 공용 UI ---------- */
function ioPanel(body,runLabel,onRun,placeholder){
 body.innerHTML=`<label>입력</label><textarea id="in" placeholder="${esc(placeholder||'여기에 입력하세요')}"></textarea>
 <div class="actions"><button class="btn" id="run">${runLabel}</button><button class="btn sub" id="copy">결과 복사</button><button class="btn ghost" id="dl">결과 다운로드</button></div>
 <label>결과</label><div class="out" id="out">결과가 여기에 표시됩니다.</div>`;
 const out=body.querySelector('#out');
 const run=async()=>{try{out.textContent=await onRun(body.querySelector('#in').value)}catch(e){out.textContent='⚠️ 오류: '+e.message}};
 body.querySelector('#run').onclick=run;
 body.querySelector('#in').addEventListener('input',()=>{clearTimeout(body._t);body._t=setTimeout(run,350)});
 body.querySelector('#copy').onclick=e=>copyText(out.textContent,e.target);
 body.querySelector('#dl').onclick=()=>download('result.txt',new Blob([out.textContent],{type:'text/plain'}));
 return out;
}
function fileDrop(body,accept,multiple,onFiles,label){
 body.innerHTML=`<div class="drop" id="drop">${label||'파일을 끌어다 놓거나 클릭해서 선택하세요'}<br><small>파일은 서버로 전송되지 않습니다.</small></div>
 <input type="file" id="file" accept="${accept}" ${multiple?'multiple':''} hidden><div id="extra"></div><div class="out" id="out" style="margin-top:16px">파일을 선택하면 여기에 결과가 표시됩니다.</div>`;
 const drop=body.querySelector('#drop'),file=body.querySelector('#file'),out=body.querySelector('#out'),extra=body.querySelector('#extra');
 drop.onclick=()=>file.click();
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');handle(e.dataTransfer.files)};
 file.onchange=()=>handle(file.files);
 async function handle(fs){if(!fs.length)return;out.textContent='처리 중…';try{await onFiles([...fs],out,extra)}catch(e){out.textContent='⚠️ 오류: '+e.message}}
 return{out,extra};
}
function loadImage(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=rej;img.src=URL.createObjectURL(file)})}

/* ---------- 렌더러 ---------- */
const RENDER={
 trans(body,t){ioPanel(body,'변환하기',v=>TRANS[t.arg](v))},
 conv(body,t){
  const g=UNITS[t.arg];
  if(g.temp){body.innerHTML=`<div class="row"><div><label>값</label><input type="number" id="v" value="100"></div>
   <div><label>단위</label><select id="u"><option>섭씨 °C</option><option>화씨 °F</option><option>켈빈 K</option></select></div></div><div class="out" id="out" style="margin-top:16px"></div>`;
   const run=()=>{const v=+body.querySelector('#v').value,u=body.querySelector('#u').selectedIndex;const c=u===0?v:u===1?(v-32)*5/9:v-273.15;
    body.querySelector('#out').textContent=`섭씨 ${fmt(c)} °C\n화씨 ${fmt(c*9/5+32)} °F\n켈빈 ${fmt(c+273.15)} K`};
   body.oninput=run;run();return}
  const keys=Object.keys(g.u);
  body.innerHTML=`<div class="row"><div><label>값</label><input type="number" id="v" value="1"></div>
  <div><label>변환 전 단위</label><select id="from">${keys.map(k=>`<option>${k}</option>`).join('')}</select></div></div>
  <label>변환 결과</label><div class="out" id="out"></div>`;
  const run=()=>{const v=+body.querySelector('#v').value,f=body.querySelector('#from').value;
   body.querySelector('#out').textContent=keys.map(k=>`${k}: ${fmt(v*g.u[f]/g.u[k])}`).join('\n')};
  body.oninput=run;run();
 },
 calc(body,t){
  const c=CALCS[t.arg];
  if(c.text){ioPanel(body,'계산하기',v=>c.fn(v),c.text+' 예: 10, 20, 30');return}
  body.innerHTML=c.f.map(([n,v],i)=>`<label>${n}</label><input type="number" step="any" class="f" value="${v}">`).join('')+
   `<div class="actions"><button class="btn" id="run">계산하기</button></div><div class="out" id="out"></div>`;
  const run=()=>{try{body.querySelector('#out').textContent=c.fn([...body.querySelectorAll('.f')].map(x=>+x.value))}catch(e){body.querySelector('#out').textContent='⚠️ '+e.message}};
  body.querySelector('#run').onclick=run;body.oninput=run;run();
 },
 img(body,t){
  const op=t.arg;
  const extraHtml=op==='resize'?'<div class="row"><div><label>가로 (px)</label><input type="number" id="w" value="800"></div><div><label>세로 (px, 0=비율 유지)</label><input type="number" id="h" value="0"></div></div>'
   :op==='compress'?'<label>품질 (10~100)</label><input type="range" id="q" min="10" max="100" value="70">'
   :op==='watermark'?'<label>워터마크 텍스트</label><input type="text" id="wm" value="모아툴">'
   :op==='border'?'<label>테두리 색상</label><input type="color" id="bc" value="#3348c5">':'';
  fileDrop(body,'image/*',false,async([file],out,extra)=>{
   extra.innerHTML=extraHtml;
   const img=await loadImage(file);
   if(op==='info'){out.textContent=`파일명: ${file.name}\n형식: ${file.type}\n용량: ${fmt(file.size/1024)} KB\n크기: ${img.naturalWidth} × ${img.naturalHeight} px`;extra.append(img);img.className='preview';return}
   const cv=el('canvas');let w=img.naturalWidth,h=img.naturalHeight;
   const rot=op==='rot90';cv.width=rot?h:w;cv.height=rot?w:h;
   const ctx=cv.getContext('2d');
   const filters={gray:'grayscale(1)',sepia:'sepia(1)',invert:'invert(1)',blur:'blur(4px)',bright:'brightness(1.3)',contrast:'contrast(1.35)',saturate:'saturate(1.7)'};
   if(filters[op])ctx.filter=filters[op];
   if(op==='square'){const s=Math.min(w,h);cv.width=cv.height=s;ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,s,s)}
   else if(op==='resize'){const nw=+extra.querySelector('#w').value||w,nh=+extra.querySelector('#h').value||Math.round(h*nw/w);cv.width=nw;cv.height=nh;ctx.drawImage(img,0,0,nw,nh)}
   else if(op==='favicon'){cv.width=cv.height=32;ctx.drawImage(img,0,0,32,32)}
   else if(rot){ctx.translate(cv.width/2,cv.height/2);ctx.rotate(Math.PI/2);ctx.drawImage(img,-w/2,-h/2)}
   else if(op==='rot180'){ctx.translate(w,h);ctx.rotate(Math.PI);ctx.drawImage(img,0,0)}
   else if(op==='flipH'){ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(img,0,0)}
   else if(op==='flipV'){ctx.translate(0,h);ctx.scale(1,-1);ctx.drawImage(img,0,0)}
   else ctx.drawImage(img,0,0);
   if(op==='border'){ctx.filter='none';ctx.strokeStyle=extra.querySelector('#bc').value;ctx.lineWidth=Math.max(8,w/60);ctx.strokeRect(0,0,cv.width,cv.height)}
   if(op==='watermark'){ctx.filter='none';ctx.font=`bold ${Math.max(24,w/18)}px sans-serif`;ctx.fillStyle='rgba(255,255,255,.85)';ctx.strokeStyle='rgba(0,0,0,.5)';const txt=extra.querySelector('#wm').value;ctx.strokeText(txt,20,cv.height-24);ctx.fillText(txt,20,cv.height-24)}
   if(op==='palette'){
     const s=el('canvas');s.width=s.height=60;const sx=s.getContext('2d');sx.drawImage(img,0,0,60,60);
     const d=sx.getImageData(0,0,60,60).data,map={};
     for(let i=0;i<d.length;i+=16){const k=[d[i],d[i+1],d[i+2]].map(v=>Math.round(v/32)*32).join(',');map[k]=(map[k]||0)+1}
     const top=Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k])=>'#'+k.split(',').map(v=>(+v).toString(16).padStart(2,'0')).join(''));
     out.innerHTML=top.map(c=>`<span style="display:inline-block;width:56px;height:56px;border-radius:10px;background:${c};margin:4px" title="${c}"></span>`).join('')+'\n'+top.join('  ');
     return}
   cv.className='preview';extra.append(cv);
   const type=op==='jpg'||op==='compress'?'image/jpeg':op==='webp'?'image/webp':'image/png';
   const ext=type.split('/')[1].replace('jpeg','jpg');
   const q=op==='compress'?(+extra.querySelector('#q').value)/100:.92;
   const btn=el('button','btn','결과 다운로드');btn.style.marginTop='14px';
   btn.onclick=()=>cv.toBlob(b=>download('moatool.'+ext,b),type,q);
   extra.append(el('br'),btn);
   out.textContent=`처리 완료: ${cv.width} × ${cv.height} px · ${ext.toUpperCase()}로 저장할 수 있습니다.`;
  },'이미지를 끌어다 놓거나 클릭해서 선택하세요');
 },
};

async function pdfDoc(file){return PDFLib.PDFDocument.load(await file.arrayBuffer())}
function parsePages(str,count){const set=new Set();str.split(',').forEach(p=>{p=p.trim();if(!p)return;
 if(p.includes('-')){let[a,b]=p.split('-').map(Number);for(let i=a;i<=b;i++)if(i>=1&&i<=count)set.add(i-1)}
 else{const n=+p;if(n>=1&&n<=count)set.add(n-1)}});return[...set].sort((a,b)=>a-b)}
Object.assign(RENDER,{
 pdfMerge(body){fileDrop(body,'application/pdf',true,async(files,out)=>{
   const doc=await PDFLib.PDFDocument.create();
   for(const f of files){const src=await pdfDoc(f);(await doc.copyPages(src,src.getPageIndices())).forEach(p=>doc.addPage(p))}
   download('merged.pdf',new Blob([await doc.save()],{type:'application/pdf'}));
   out.textContent=`✅ ${files.length}개 PDF, 총 ${doc.getPageCount()}페이지를 병합해 다운로드했습니다.`})},
 pdfSplit(body){let file;fileDrop(body,'application/pdf',false,async([f],out,extra)=>{file=f;const d=await pdfDoc(f);
   extra.innerHTML=`<label>추출할 페이지 (예: 1-3, 5) · 전체 ${d.getPageCount()}페이지</label><input type="text" id="pages" value="1">
   <div class="actions"><button class="btn" id="go">추출해 다운로드</button></div>`;
   extra.querySelector('#go').onclick=async()=>{const src=await pdfDoc(file);const idx=parsePages(extra.querySelector('#pages').value,src.getPageCount());
    if(!idx.length){out.textContent='⚠️ 올바른 페이지 범위를 입력하세요.';return}
    const doc=await PDFLib.PDFDocument.create();(await doc.copyPages(src,idx)).forEach(p=>doc.addPage(p));
    download('extracted.pdf',new Blob([await doc.save()],{type:'application/pdf'}));
    out.textContent=`✅ ${idx.length}페이지를 추출했습니다.`};
   out.textContent='페이지 범위를 입력하세요.'})},
 pdfRotate(body){fileDrop(body,'application/pdf',false,async([f],out)=>{const d=await pdfDoc(f);
   d.getPages().forEach(p=>p.setRotation(PDFLib.degrees((p.getRotation().angle+90)%360)));
   download('rotated.pdf',new Blob([await d.save()],{type:'application/pdf'}));out.textContent='✅ 모든 페이지를 90° 회전했습니다.'})},
 pdfDelete(body){let file;fileDrop(body,'application/pdf',false,async([f],out,extra)=>{file=f;const d=await pdfDoc(f);
   extra.innerHTML=`<label>삭제할 페이지 (예: 2, 4-5) · 전체 ${d.getPageCount()}페이지</label><input type="text" id="pages">
   <div class="actions"><button class="btn" id="go">삭제해 다운로드</button></div>`;
   extra.querySelector('#go').onclick=async()=>{const src=await pdfDoc(file);const del=new Set(parsePages(extra.querySelector('#pages').value,src.getPageCount()));
    const keep=src.getPageIndices().filter(i=>!del.has(i));if(!keep.length){out.textContent='⚠️ 모든 페이지를 삭제할 수 없습니다.';return}
    const doc=await PDFLib.PDFDocument.create();(await doc.copyPages(src,keep)).forEach(p=>doc.addPage(p));
    download('trimmed.pdf',new Blob([await doc.save()],{type:'application/pdf'}));out.textContent=`✅ ${del.size}페이지를 삭제했습니다.`};
   out.textContent='삭제할 페이지를 입력하세요.'})},
 pdfNumbers(body){fileDrop(body,'application/pdf',false,async([f],out)=>{const d=await pdfDoc(f);
   const font=await d.embedFont(PDFLib.StandardFonts.Helvetica);
   d.getPages().forEach((p,i)=>{const{width}=p.getSize();p.drawText(String(i+1),{x:width/2-6,y:24,size:12,font,color:PDFLib.rgb(.35,.35,.35)})});
   download('numbered.pdf',new Blob([await d.save()],{type:'application/pdf'}));out.textContent='✅ 페이지 번호를 추가했습니다.'})},
 pdfInfo(body){fileDrop(body,'application/pdf',false,async([f],out)=>{const d=await pdfDoc(f);const p=d.getPage(0).getSize();
   out.textContent=`파일명: ${f.name}\n용량: ${fmt(f.size/1024)} KB\n페이지: ${d.getPageCount()}쪽\n첫 페이지 크기: ${Math.round(p.width)} × ${Math.round(p.height)} pt\n제목: ${d.getTitle()||'—'}`})},
 imgToPdf(body){fileDrop(body,'image/png,image/jpeg',true,async(files,out)=>{const doc=await PDFLib.PDFDocument.create();
   for(const f of files){const bytes=await f.arrayBuffer();const img=f.type==='image/png'?await doc.embedPng(bytes):await doc.embedJpg(bytes);
    const page=doc.addPage([img.width,img.height]);page.drawImage(img,{x:0,y:0,width:img.width,height:img.height})}
   download('images.pdf',new Blob([await doc.save()],{type:'application/pdf'}));out.textContent=`✅ ${files.length}장의 이미지를 PDF로 만들었습니다.`})},
 pdfText(body){fileDrop(body,'application/pdf',false,async([f],out)=>{
   pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;let text='';
   for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);const tc=await page.getTextContent();
    text+=`\n--- ${i}페이지 ---\n`+tc.items.map(x=>x.str).join(' ')}
   out.textContent=text.trim()||'추출된 텍스트가 없습니다 (스캔 이미지 PDF일 수 있습니다).'})},
 csvAnalyze(body){ioPanel(body,'분석하기',v=>{const rows=v.trim().split('\n').map(l=>l.split(','));const head=rows[0];
   return`행 ${rows.length-1}개 · 열 ${head.length}개\n`+head.map((h,i)=>{const vals=rows.slice(1).map(r=>r[i]);const nums=vals.map(Number).filter(x=>!isNaN(x)&&x!=='');
    const empty=vals.filter(x=>!x||!x.trim()).length;
    return`${h}: 빈 값 ${empty}개`+(nums.length?` · 평균 ${fmt(nums.reduce((a,b)=>a+b,0)/nums.length)} · 최소 ${fmt(Math.min(...nums))} · 최대 ${fmt(Math.max(...nums))}`:'')}).join('\n')},
   '이름,나이,점수\n홍길동,30,90\n김철수,25,80')},
 csvDedupe(body){ioPanel(body,'중복 제거',v=>{const lines=v.trim().split('\n');const[head,...rest]=lines;
   const uniq=[...new Set(rest)];return head+'\n'+uniq.join('\n')+`\n\n(중복 ${rest.length-uniq.length}행 제거됨)`})},
 diff(body){body.innerHTML=`<div class="row"><div><label>원본</label><textarea id="a"></textarea></div>
   <div><label>비교본</label><textarea id="b"></textarea></div></div>
   <div class="actions"><button class="btn" id="go">비교하기</button></div><div class="out" id="out"></div>`;
   body.querySelector('#go').onclick=()=>{const a=body.querySelector('#a').value.split('\n'),b=body.querySelector('#b').value.split('\n');
    const out=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i]===b[i])out.push('  '+(a[i]??''));
     else{if(a[i]!=null)out.push('- '+a[i]);if(b[i]!=null)out.push('+ '+b[i])}}
    body.querySelector('#out').textContent=out.join('\n')||'차이가 없습니다.'}},
 jwt(body){ioPanel(body,'해석하기',v=>{const[h,p]=v.trim().split('.');const dec=s=>JSON.stringify(JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))),null,2);
   return'헤더:\n'+dec(h)+'\n\n페이로드:\n'+dec(p)+'\n\n(서명 검증은 하지 않습니다)'},'eyJhbGciOi...')},
 regex(body){body.innerHTML=`<label>정규식 패턴</label><input type="text" id="pat" value="[0-9]+">
   <label>플래그</label><input type="text" id="flag" value="g"><label>테스트 문자열</label><textarea id="txt">주문번호 12345, 금액 9900원</textarea>
   <div class="actions"><button class="btn" id="go">매칭 확인</button></div><div class="out" id="out"></div>`;
   body.querySelector('#go').onclick=()=>{try{const re=new RegExp(body.querySelector('#pat').value,body.querySelector('#flag').value);
    const m=[...body.querySelector('#txt').value.matchAll(re)];
    body.querySelector('#out').textContent=m.length?m.map((x,i)=>`${i+1}. "${x[0]}" (위치 ${x.index})`).join('\n'):'매칭 없음'}catch(e){body.querySelector('#out').textContent='⚠️ '+e.message}}},
 timestamp(body){body.innerHTML=`<label>Unix 타임스탬프 (초 또는 밀리초)</label><input type="number" id="ts" value="${Math.floor(Date.now()/1000)}">
   <label>날짜·시간</label><input type="text" id="dt" value="${new Date().toISOString().slice(0,19)}">
   <div class="actions"><button class="btn" id="go">변환하기</button><button class="btn sub" id="now">현재 시간</button></div><div class="out" id="out"></div>`;
   const run=()=>{let ts=+body.querySelector('#ts').value;if(ts<1e12)ts*=1000;const d=new Date(ts);
    const d2=new Date(body.querySelector('#dt').value);
    body.querySelector('#out').textContent=`타임스탬프 → ${d.toLocaleString('ko-KR')} (ISO ${d.toISOString()})\n날짜 → Unix ${Math.floor(d2.getTime()/1000)}초`};
   body.querySelector('#go').onclick=run;body.querySelector('#now').onclick=()=>{body.querySelector('#ts').value=Math.floor(Date.now()/1000);run()};run()},
 uuid(body){genPanel(body,'UUID 생성',()=>Array.from({length:10},()=>crypto.randomUUID()).join('\n'))},
 nanoid(body){genPanel(body,'ID 생성',()=>{const c='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
   return Array.from({length:10},()=>Array.from({length:21},()=>c[Math.random()*c.length|0]).join('')).join('\n')})},
 pxrem(body){body.innerHTML=`<div class="row"><div><label>px</label><input type="number" id="px" value="16"></div>
   <div><label>기준 폰트 크기</label><input type="number" id="base" value="16"></div></div><div class="out" id="out" style="margin-top:16px"></div>`;
   const run=()=>{const px=+body.querySelector('#px').value,b=+body.querySelector('#base').value;
    body.querySelector('#out').textContent=`${px}px = ${fmt(px/b)}rem = ${fmt(px/b)}em`};body.oninput=run;run()},
});
function genPanel(body,label,fn){
 body.innerHTML=`<div class="actions"><button class="btn" id="go">${label}</button><button class="btn sub" id="copy">복사</button></div><div class="out" id="out"></div>`;
 const out=body.querySelector('#out');const run=()=>out.textContent=fn();
 body.querySelector('#go').onclick=run;body.querySelector('#copy').onclick=e=>copyText(out.textContent,e.target);run();
}

Object.assign(RENDER,{
 wordCount(body){const out=ioPanel(body,'세기',v=>{const words=v.trim()?v.trim().split(/\s+/).length:0;
   return`단어 ${words}개 · 문자 ${v.length}자 (공백 제외 ${v.replace(/\s/g,'').length}자) · 문장 ${(v.match(/[.!?。]/g)||[]).length}개 · 줄 ${v?v.split('\n').length:0}줄 · 문단 ${v.trim()?v.trim().split(/\n\s*\n/).length:0}개`});
   body.querySelector('#in').dispatchEvent(new Event('input'))},
 readTime(body){ioPanel(body,'계산하기',v=>{const words=v.trim()?v.trim().split(/\s+/).length:0;
   return`단어 ${words}개\n읽기 약 ${fmt(words/200)}분 · 말하기 약 ${fmt(words/130)}분`})},
 lorem(body){genPanel(body,'문단 생성',()=>{const s=['빠른 갈색 여우가 게으른 개를 뛰어넘습니다.','오늘도 좋은 하루를 만들어 갑시다.','작은 습관이 큰 변화를 만듭니다.','기술은 사람의 일을 더 쉽게 돕습니다.','새로운 아이디어는 꾸준한 기록에서 나옵니다.'];
   return Array.from({length:3},()=>Array.from({length:4},()=>s[Math.random()*s.length|0]).join(' ')).join('\n\n')})},
 repeatText(body){body.innerHTML=`<label>반복할 텍스트</label><input type="text" id="t" value="안녕하세요">
   <label>횟수</label><input type="number" id="n" value="10"><div class="actions"><button class="btn" id="go">반복하기</button>
   <button class="btn sub" id="copy">복사</button></div><div class="out" id="out"></div>`;
   const run=()=>body.querySelector('#out').textContent=Array(Math.min(+body.querySelector('#n').value||0,10000)).fill(body.querySelector('#t').value).join('\n');
   body.querySelector('#go').onclick=run;body.querySelector('#copy').onclick=e=>copyText(body.querySelector('#out').textContent,e.target);run()},
 color(body){body.innerHTML=`<label>색상 선택</label><input type="color" id="c" value="#3348c5"><div class="swatch" id="sw"></div><div class="out" id="out" style="margin-top:14px"></div>`;
   const run=()=>{const hex=body.querySelector('#c').value;const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
    const mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255;let h=0;const d=mx-mn;
    if(d){if(mx===r/255)h=((g-b)/255/d)%6;else if(mx===g/255)h=(b-r)/255/d+2;else h=(r-g)/255/d+4;h*=60;if(h<0)h+=360}
    const l=(mx+mn)/2,s=d?d/(1-Math.abs(2*l-1)):0;
    body.querySelector('#sw').style.background=hex;
    body.querySelector('#out').textContent=`HEX ${hex.toUpperCase()}\nRGB rgb(${r}, ${g}, ${b})\nHSL hsl(${Math.round(h)}, ${Math.round(s*100)}%, ${Math.round(l*100)}%)`};
   body.oninput=run;run()},
 gradient(body){body.innerHTML=`<div class="row"><div><label>시작 색</label><input type="color" id="a" value="#667eea"></div>
   <div><label>끝 색</label><input type="color" id="b" value="#764ba2"></div></div>
   <label>각도 (도)</label><input type="range" id="deg" min="0" max="360" value="135">
   <div class="swatch" id="sw" style="margin-top:14px"></div><div class="out" id="out" style="margin-top:14px"></div>`;
   const run=()=>{const css=`linear-gradient(${body.querySelector('#deg').value}deg, ${body.querySelector('#a').value}, ${body.querySelector('#b').value})`;
    body.querySelector('#sw').style.background=css;body.querySelector('#out').textContent='background: '+css+';'};
   body.oninput=run;run()},
 paletteGen(body){genPanel(body,'팔레트 생성',()=>{const base=Math.random()*360;
   return[0,40,120,180,220].map(off=>{const h=(base+off)%360;return`hsl(${Math.round(h)}, 70%, 55%)`}).join('\n')});
   const out=body.querySelector('#out');const paint=()=>{out.innerHTML=out.textContent.split('\n').map(c=>
    `<span style="display:inline-block;width:72px;height:72px;border-radius:12px;background:${c};margin:4px" title="${c}"></span>`).join('')+'<br>'+esc(out.textContent)};
   paint();body.querySelector('#go').addEventListener('click',()=>setTimeout(paint))},
 contrastCheck(body){body.innerHTML=`<div class="row"><div><label>글자 색</label><input type="color" id="a" value="#17203a"></div>
   <div><label>배경 색</label><input type="color" id="b" value="#ffffff"></div></div>
   <div id="demo" style="padding:24px;border-radius:14px;margin-top:14px;font-size:20px;font-weight:800">미리보기 텍스트입니다</div>
   <div class="out" id="out" style="margin-top:14px"></div>`;
   const lum=hex=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*c[0]+.7152*c[1]+.0722*c[2]};
   const run=()=>{const a=body.querySelector('#a').value,b=body.querySelector('#b').value;
    const ratio=(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
    const demo=body.querySelector('#demo');demo.style.color=a;demo.style.background=b;
    body.querySelector('#out').textContent=`명암비 ${ratio.toFixed(2)} : 1\n일반 텍스트 AA ${ratio>=4.5?'통과 ✅':'미달 ❌'} · 큰 텍스트 AA ${ratio>=3?'통과 ✅':'미달 ❌'}`};
   body.oninput=run;run()},
 shadow(body){body.innerHTML=['가로 오프셋','세로 오프셋','흐림','퍼짐'].map((n,i)=>
   `<label>${n} (px)</label><input type="range" class="s" min="-30" max="60" value="${[0,10,24,0][i]}">`).join('')+
   `<div style="height:130px;display:grid;place-items:center"><div id="box" style="width:150px;height:90px;background:#fff;border-radius:16px"></div></div>
   <div class="out" id="out"></div>`;
   const run=()=>{const v=[...body.querySelectorAll('.s')].map(x=>x.value+'px').join(' ');
    body.querySelector('#box').style.boxShadow=v+' rgba(30,45,110,.25)';
    body.querySelector('#out').textContent=`box-shadow: ${v} rgba(30,45,110,.25);`};
   body.oninput=run;run()},
 radius(body){body.innerHTML=`<label>둥글기 (px)</label><input type="range" id="r" min="0" max="80" value="20">
   <div style="height:150px;display:grid;place-items:center"><div id="box" style="width:200px;height:110px;background:#667eea"></div></div>
   <div class="out" id="out"></div>`;
   const run=()=>{const v=body.querySelector('#r').value+'px';body.querySelector('#box').style.borderRadius=v;
    body.querySelector('#out').textContent='border-radius: '+v+';'};body.oninput=run;run()},
 zipCreate(body){fileDrop(body,'',true,async(files,out)=>{const zip=new JSZip();
   files.forEach(f=>zip.file(f.name,f));
   download('moatool.zip',await zip.generateAsync({type:'blob'}));
   out.textContent=`✅ ${files.length}개 파일을 ZIP으로 압축했습니다.`})},
 zipList(body){fileDrop(body,'.zip',false,async([f],out)=>{const zip=await JSZip.loadAsync(f);
   const names=Object.keys(zip.files);
   out.textContent=`총 ${names.length}개 항목\n`+names.map(n=>`${zip.files[n].dir?'📁':'📄'} ${n}`).join('\n')})},
 fileInfo(body){fileDrop(body,'',true,async(files,out)=>{
   out.textContent=files.map(f=>`${f.name}\n  형식 ${f.type||'알 수 없음'} · 용량 ${fmt(f.size/1024)} KB · 수정 ${new Date(f.lastModified).toLocaleString('ko-KR')}`).join('\n')})},
 fileHash(body){fileDrop(body,'',false,async([f],out)=>{const b=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());
   out.textContent=`${f.name}\nSHA-256: ${[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}`})},
 fileB64(body){fileDrop(body,'',false,async([f],out,extra)=>{const r=new FileReader();
   r.onload=()=>{out.textContent=r.result;const btn=el('button','btn sub','복사');btn.onclick=e=>copyText(r.result,e.target);extra.append(btn)};
   r.readAsDataURL(f)})},
 qr(body){body.innerHTML=`<label>내용 (링크·텍스트)</label><input type="text" id="t" value="https://example.com">
   <div class="actions"><button class="btn" id="go">QR 만들기</button><button class="btn sub" id="dl">PNG 다운로드</button></div>
   <div id="qr" style="background:#fff;padding:16px;display:inline-block;border-radius:14px"></div>`;
   const make=()=>{const box=body.querySelector('#qr');box.innerHTML='';
    new QRCode(box,{text:body.querySelector('#t').value||' ',width:240,height:240,correctLevel:QRCode.CorrectLevel.M})};
   body.querySelector('#go').onclick=make;
   body.querySelector('#dl').onclick=()=>{const img=body.querySelector('#qr img');if(img){const a=el('a');a.href=img.src;a.download='qr.png';a.click()}};
   make()},
 dateDiff(body){body.innerHTML=`<div class="row"><div><label>시작일</label><input type="date" id="a"></div>
   <div><label>종료일</label><input type="date" id="b"></div></div><div class="out" id="out" style="margin-top:16px"></div>`;
   const today=new Date().toISOString().slice(0,10);body.querySelector('#a').value=today;body.querySelector('#b').value=today;
   const run=()=>{const d=(new Date(body.querySelector('#b').value)-new Date(body.querySelector('#a').value))/86400000;
    body.querySelector('#out').textContent=`${fmt(Math.abs(d))}일 차이 (${fmt(Math.abs(d)/7)}주)`};body.oninput=run;run()},
 age(body){body.innerHTML=`<label>생년월일</label><input type="date" id="b" value="1990-01-01"><div class="out" id="out" style="margin-top:16px"></div>`;
   const run=()=>{const b=new Date(body.querySelector('#b').value),n=new Date();
    let age=n.getFullYear()-b.getFullYear();if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))age--;
    const animals=['원숭이','닭','개','돼지','쥐','소','호랑이','토끼','용','뱀','말','양'];
    body.querySelector('#out').textContent=`만 ${age}세 · ${animals[b.getFullYear()%12]}띠 · 살아온 날 ${fmt(Math.floor((n-b)/86400000))}일`};
   body.oninput=run;run()},
 dday(body){body.innerHTML=`<label>목표 날짜</label><input type="date" id="d"><div class="out" id="out" style="margin-top:16px"></div>`;
   body.querySelector('#d').value=new Date(Date.now()+30*86400000).toISOString().slice(0,10);
   const run=()=>{const t=new Date();t.setHours(0,0,0,0);const d=Math.round((new Date(body.querySelector('#d').value)-t)/86400000);
    body.querySelector('#out').textContent=d>0?`D-${d} (${d}일 남음)`:d===0?'D-Day! 오늘입니다 🎉':`D+${-d} (${-d}일 지남)`};
   body.oninput=run;run()},
 sciCalc(body){ioPanel(body,'계산하기',v=>{if(!/^[\d+\-*/().,%\s^a-z]*$/i.test(v))throw new Error('허용되지 않은 문자');
   const expr=v.replace(/\^/g,'**').replace(/\b(pi|e|sqrt|sin|cos|tan|log|abs|floor|ceil|round)\b/g,m=>
    m==='pi'?'Math.PI':m==='e'?'Math.E':'Math.'+(m==='log'?'log10':m));
   return fmt(Function('"use strict";return('+expr+')')())},'예: sqrt(144) + 2^10')},
 dice(body){genPanel(body,'굴리기',()=>{const d=()=>1+Math.random()*6|0;const a=d(),b=d();return`🎲 ${a} · 🎲 ${b} · 합계 ${a+b}`})},
 coin(body){genPanel(body,'던지기',()=>Math.random()<.5?'🪙 앞면':'🪙 뒷면')},
 randNum(body){body.innerHTML=`<div class="row"><div><label>최소</label><input type="number" id="a" value="1"></div>
   <div><label>최대</label><input type="number" id="b" value="100"></div></div>
   <label>개수</label><input type="number" id="n" value="6">
   <div class="actions"><button class="btn" id="go">뽑기</button></div><div class="out" id="out"></div>`;
   const run=()=>{const a=+body.querySelector('#a').value,b=+body.querySelector('#b').value,n=Math.min(+body.querySelector('#n').value,100);
    body.querySelector('#out').textContent=Array.from({length:n},()=>a+Math.floor(Math.random()*(b-a+1))).join(', ')};
   body.querySelector('#go').onclick=run;run()},
 teamSplit(body){body.innerHTML=`<label>이름 목록 (줄바꿈 구분)</label><textarea id="names">홍길동\n김철수\n이영희\n박민수\n최지우\n정대한</textarea>
   <label>팀 수</label><input type="number" id="n" value="2">
   <div class="actions"><button class="btn" id="go">팀 나누기</button></div><div class="out" id="out"></div>`;
   body.querySelector('#go').onclick=()=>{const names=body.querySelector('#names').value.split('\n').map(x=>x.trim()).filter(Boolean)
    .sort(()=>Math.random()-.5);const n=Math.max(1,+body.querySelector('#n').value);
    const teams=Array.from({length:n},()=>[]);names.forEach((x,i)=>teams[i%n].push(x));
    body.querySelector('#out').textContent=teams.map((t,i)=>`팀 ${i+1}: ${t.join(', ')}`).join('\n')}},
});

Object.assign(RENDER,{
 stopwatch(body){body.innerHTML=`<div class="stat"><div><b id="t">00:00.0</b>경과 시간</div></div>
   <div class="actions"><button class="btn" id="go">시작</button><button class="btn sub" id="lap">랩</button><button class="btn ghost" id="reset">초기화</button></div>
   <div class="out" id="out">랩 기록이 여기에 표시됩니다.</div>`;
   let start=0,acc=0,timer=null,laps=[];
   const show=()=>{const ms=acc+(timer?Date.now()-start:0);
    body.querySelector('#t').textContent=`${String(Math.floor(ms/60000)).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${Math.floor(ms/100)%10}`};
   body.querySelector('#go').onclick=e=>{if(timer){acc+=Date.now()-start;clearInterval(timer);timer=null;e.target.textContent='시작'}
    else{start=Date.now();timer=setInterval(show,50);e.target.textContent='일시정지'}};
   body.querySelector('#lap').onclick=()=>{laps.push(body.querySelector('#t').textContent);
    body.querySelector('#out').textContent=laps.map((l,i)=>`랩 ${i+1}: ${l}`).join('\n')};
   body.querySelector('#reset').onclick=()=>{acc=0;laps=[];clearInterval(timer);timer=null;show();
    body.querySelector('#out').textContent='랩 기록이 여기에 표시됩니다.'}},
 pomodoro(body){body.innerHTML=`<div class="stat"><div><b id="t">25:00</b><span id="mode">집중 시간</span></div></div>
   <div class="actions"><button class="btn" id="go">시작</button><button class="btn ghost" id="reset">초기화</button></div>`;
   let left=25*60,timer=null,focus=true;
   const show=()=>body.querySelector('#t').textContent=`${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`;
   body.querySelector('#go').onclick=e=>{if(timer){clearInterval(timer);timer=null;e.target.textContent='시작';return}
    e.target.textContent='일시정지';timer=setInterval(()=>{left--;if(left<0){focus=!focus;left=(focus?25:5)*60;
     body.querySelector('#mode').textContent=focus?'집중 시간':'휴식 시간';try{new AudioContext().createOscillator()}catch(_){}}show()},1000)};
   body.querySelector('#reset').onclick=()=>{clearInterval(timer);timer=null;left=25*60;focus=true;show()};show()},
 invoice(body){docGen(body,'견적서')},
 receipt(body){docGen(body,'영수증')},
 hashtags(body){ioPanel(body,'생성하기',v=>v.split(/[\s,]+/).filter(Boolean).map(w=>'#'+w.replace(/^#/,'')).join(' '),'여행 맛집 카페')},
 charLimit(body){ioPanel(body,'검사하기',v=>{const n=[...v].length;
   return`현재 ${n}자\nX(트위터) 280자 ${n<=280?'✅':'❌ 초과'}\n인스타그램 캡션 2,200자 ${n<=2200?'✅':'❌ 초과'}\n쓰레드 500자 ${n<=500?'✅':'❌ 초과'}`})},
 emoji(body){const list='😀 😂 🥰 😎 🤔 👍 👏 🙏 🔥 ✨ 🎉 ❤️ 💯 🚀 📌 ✅ ❌ ⚠️ 💡 📷 🎵 🍀 🌙 ☀️ 🌈 🐶 🐱 🍕 ☕ 🎂 🏆'.split(' ');
   body.innerHTML='<p>클릭하면 복사됩니다.</p>'+list.map(e=>`<button class="chip" style="font-size:26px;margin:4px">${e}</button>`).join('');
   body.querySelectorAll('.chip').forEach(b=>b.onclick=()=>copyText(b.textContent,b))},
 username(body){genPanel(body,'후보 생성',()=>{const a=['happy','blue','smart','tiny','brave','calm','lucky','nova','momo','kiki'];
   const b=['fox','cat','bear','star','moon','wave','leaf','code','day','lab'];
   return Array.from({length:10},()=>a[Math.random()*a.length|0]+'_'+b[Math.random()*b.length|0]+(Math.random()*99|0)).join('\n')})},
 socialImg(body){body.innerHTML=`<label>문구</label><input type="text" id="t" value="오늘도 좋은 하루">
   <div class="row"><div><label>배경 색</label><input type="color" id="bg" value="#3348c5"></div>
   <div><label>글자 색</label><input type="color" id="fg" value="#ffffff"></div></div>
   <div class="actions"><button class="btn" id="dl">PNG 다운로드</button></div><canvas id="cv" width="1080" height="1080" class="preview"></canvas>`;
   const cv=body.querySelector('#cv'),ctx=cv.getContext('2d');
   const draw=()=>{ctx.fillStyle=body.querySelector('#bg').value;ctx.fillRect(0,0,1080,1080);
    ctx.fillStyle=body.querySelector('#fg').value;ctx.font='bold 84px sans-serif';ctx.textAlign='center';
    const words=body.querySelector('#t').value.split(' ');let line='',y=500;const lines=[];
    words.forEach(w=>{if(ctx.measureText(line+' '+w).width>900){lines.push(line);line=w}else line=line?line+' '+w:w});lines.push(line);
    lines.forEach((l,i)=>ctx.fillText(l,540,y+i*110))};
   body.oninput=draw;draw();
   body.querySelector('#dl').onclick=()=>cv.toBlob(b=>download('social.png',b))},
 password(body){body.innerHTML=`<label>길이</label><input type="range" id="len" min="8" max="64" value="16">
   <label><input type="checkbox" id="sym" checked style="width:auto"> 특수문자 포함</label>
   <div class="actions"><button class="btn" id="go">생성하기</button><button class="btn sub" id="copy">복사</button></div><div class="out" id="out"></div>`;
   const run=()=>{let c='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    if(body.querySelector('#sym').checked)c+='!@#$%^&*()-_=+';
    const arr=new Uint32Array(+body.querySelector('#len').value);crypto.getRandomValues(arr);
    body.querySelector('#out').textContent=[...arr].map(n=>c[n%c.length]).join('')};
   body.querySelector('#go').onclick=run;body.oninput=run;
   body.querySelector('#copy').onclick=e=>copyText(body.querySelector('#out').textContent,e.target);run()},
 pwStrength(body){ioPanel(body,'검사하기',v=>{let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(v.length>=16)s++;
   if(/[a-z]/.test(v)&&/[A-Z]/.test(v))s++;if(/\d/.test(v))s++;if(/[^A-Za-z0-9]/.test(v))s++;
   return`강도: ${['매우 약함','약함','보통','좋음','강함','매우 강함','최상'][s]} (${s}/6)\n길이 ${v.length}자`})},
 pin(body){genPanel(body,'PIN 생성',()=>Array.from({length:5},()=>{
   const a=new Uint32Array(6);crypto.getRandomValues(a);return[...a].map(n=>n%10).join('')}).join('\n'))},
 passphrase(body){genPanel(body,'생성하기',()=>{const w=['사과','바다','하늘','책상','연필','강아지','커피','자전거','노을','바람','숲길','별빛','구름','피아노','등대','모래'];
   const a=new Uint32Array(4);crypto.getRandomValues(a);
   return[...a].map(n=>w[n%w.length]).join('-')+'-'+(Math.random()*90+10|0)})},
 encrypt(body){cryptoPanel(body,true)},
 decrypt(body){cryptoPanel(body,false)},
 hash(body){ioPanel(body,'해시 계산',async v=>(await Promise.all(['SHA-1','SHA-256','SHA-384','SHA-512']
   .map(async a=>a+': '+await sha(a,v)))).join('\n'))},
 audioInfo(body){fileDrop(body,'audio/*',false,async([f],out,extra)=>{
   const url=URL.createObjectURL(f);const au=el('audio');au.controls=true;au.src=url;extra.append(au);
   au.onloadedmetadata=()=>out.textContent=`${f.name}\n용량 ${fmt(f.size/1024)} KB · 길이 ${fmt(au.duration)}초`})},
 videoFrame(body){fileDrop(body,'video/*',false,async([f],out,extra)=>{
   const url=URL.createObjectURL(f);const v=el('video');v.controls=true;v.src=url;v.className='preview';extra.append(v);
   const btn=el('button','btn','현재 장면 저장');btn.style.marginTop='12px';extra.append(el('br'),btn);
   btn.onclick=()=>{const cv=el('canvas');cv.width=v.videoWidth;cv.height=v.videoHeight;
    cv.getContext('2d').drawImage(v,0,0);cv.toBlob(b=>download('frame.png',b))};
   v.onloadedmetadata=()=>out.textContent=`${f.name} · ${v.videoWidth}×${v.videoHeight} · ${fmt(v.duration)}초. 원하는 장면에서 일시정지 후 저장하세요.`})},
 tone(body){body.innerHTML=`<label>주파수 (Hz)</label><input type="range" id="f" min="50" max="2000" value="440">
   <div class="out" id="out"></div><div class="actions"><button class="btn" id="go">재생 / 정지</button></div>`;
   let ctx,osc;const show=()=>body.querySelector('#out').textContent=body.querySelector('#f').value+' Hz';
   body.oninput=()=>{show();if(osc)osc.frequency.value=+body.querySelector('#f').value};show();
   body.querySelector('#go').onclick=()=>{if(osc){osc.stop();osc=null;return}
    ctx=ctx||new AudioContext();osc=ctx.createOscillator();const g=ctx.createGain();g.gain.value=.08;
    osc.frequency.value=+body.querySelector('#f').value;osc.connect(g).connect(ctx.destination);osc.start()}},
 metronome(body){body.innerHTML=`<label>BPM</label><input type="range" id="bpm" min="40" max="200" value="90">
   <div class="out" id="out"></div><div class="actions"><button class="btn" id="go">시작 / 정지</button></div>`;
   let timer=null,ctx;const show=()=>body.querySelector('#out').textContent=body.querySelector('#bpm').value+' BPM';
   body.oninput=show;show();
   body.querySelector('#go').onclick=()=>{if(timer){clearInterval(timer);timer=null;return}
    ctx=ctx||new AudioContext();
    const tick=()=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;g.gain.value=.12;
     o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.07)};
    tick();timer=setInterval(tick,60000/+body.querySelector('#bpm').value)}},
});
function docGen(body,title){
 body.innerHTML=`<div class="row"><div><label>발행자</label><input type="text" id="from" value="모아상사"></div>
 <div><label>받는 분</label><input type="text" id="to" value="고객님"></div></div>
 <label>항목 (한 줄에 "품명, 수량, 단가")</label><textarea id="items">서비스 이용료, 1, 100000
추가 옵션, 2, 30000</textarea>
 <div class="actions"><button class="btn" id="go">미리보기</button><button class="btn sub" id="print">인쇄 / PDF 저장</button></div>
 <div id="doc" class="panel" style="margin:0"></div>`;
 const render=()=>{const rows=body.querySelector('#items').value.split('\n').filter(Boolean).map(l=>{
   const[n,q,p]=l.split(',').map(x=>x.trim());return{name:n,q:+q||1,p:+p||0}});
   const total=rows.reduce((s,r)=>s+r.q*r.p,0);
   body.querySelector('#doc').innerHTML=`<h2>${title}</h2><p>발행자: ${esc(body.querySelector('#from').value)} · 받는 분: ${esc(body.querySelector('#to').value)} · ${new Date().toLocaleDateString('ko-KR')}</p>
   <table><tr><th>품명</th><th>수량</th><th>단가</th><th>금액</th></tr>
   ${rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${r.q}</td><td>${fmt(r.p)}원</td><td>${fmt(r.q*r.p)}원</td></tr>`).join('')}
   <tr><th colspan="3">합계</th><th>${fmt(total)}원</th></tr></table>`};
 body.querySelector('#go').onclick=render;body.oninput=render;render();
 body.querySelector('#print').onclick=()=>{const w=open('','_blank');w.document.write('<html lang="ko"><head><title>'+title+'</title></head><body>'+body.querySelector('#doc').innerHTML+'</body></html>');w.document.close();w.print()};
}
async function deriveKey(pw,salt){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:120000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function cryptoPanel(body,enc){
 body.innerHTML=`<label>비밀번호</label><input type="password" id="pw">
 <label>${enc?'평문':'암호문 (Base64)'}</label><textarea id="in"></textarea>
 <div class="actions"><button class="btn" id="go">${enc?'암호화':'복호화'}</button><button class="btn sub" id="copy">결과 복사</button></div>
 <div class="out" id="out"></div>`;
 body.querySelector('#go').onclick=async()=>{const out=body.querySelector('#out');try{
  if(enc){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
   const key=await deriveKey(body.querySelector('#pw').value,salt);
   const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(body.querySelector('#in').value)));
   const all=new Uint8Array([...salt,...iv,...ct]);
   out.textContent=btoa(String.fromCharCode(...all));
  }else{const all=Uint8Array.from(atob(body.querySelector('#in').value.trim()),c=>c.charCodeAt(0));
   const key=await deriveKey(body.querySelector('#pw').value,all.slice(0,16));
   const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(16,28)},key,all.slice(28));
   out.textContent=new TextDecoder().decode(pt)}
 }catch(e){out.textContent='⚠️ 실패: 비밀번호나 입력값을 확인하세요.'}};
 body.querySelector('#copy').onclick=e=>copyText(body.querySelector('#out').textContent,e.target);
}


/* ---------- 추가 도구 (v2) ---------- */
const NEW_TOOLS=[
['이미지','🎛️','사진 편집기','밝기·대비·채도·흐림·회전 조절','photoEditor'],
['이미지','🧹','단색 배경 제거','모서리 색상을 투명하게','bgRemove'],
['이미지','🧩','이미지 콜라주','여러 이미지를 격자로 합치기','collage'],
['이미지','🕵️','이미지 메타데이터 제거','EXIF 등 정보 지우고 재저장','img','stripMeta'],
['PDF','💧','PDF 워터마크','모든 페이지에 텍스트 워터마크','pdfWatermark'],
['PDF','✍️','PDF 서명 넣기','손글씨 서명을 마지막 페이지에','pdfSign'],
['PDF','🖼️','PDF → 이미지','첫 페이지를 PNG로 저장','pdfToImg'],
['텍스트','📝','마크다운 편집기','실시간 미리보기','mdEditor'],
['개발자','🧾','JSON → YAML','JSON을 YAML로 변환','jsonYaml'],
['개발자','🧾','YAML → JSON','간단한 YAML을 JSON으로','yamlJson'],
['개발자','⏰','Cron 표현식 해석','cron 일정을 한국어로 설명','cronExplain'],
['개발자','🌐','서브넷 계산기','IP/CIDR 네트워크 정보','subnet'],
['데이터','📈','CSV 차트','숫자 열을 막대 차트로','csvChart'],
['미디어','✂️','오디오 자르기','구간을 WAV로 저장','audioTrim'],
['유틸리티','🔗','URL 파서','URL 구성 요소 분해','urlParse'],
['유틸리티','🎨','색상 이름 찾기','HEX 색상의 가까운 이름','colorName'],
['보안','🔑','비밀번호 유출 점검 형식','SHA-1 접두사 확인용 해시','hashPrefix'],
['소셜','📐','소셜 이미지 크기표','플랫폼별 권장 크기','socialSizes'],
];
NEW_TOOLS.forEach(([c,i,n,d,k,a])=>T(c,i,n,d,k,a));
function jsonToYaml(v,ind=0){const p='  '.repeat(ind);
 if(Array.isArray(v))return v.map(x=>typeof x==='object'&&x!==null?p+'-\n'+jsonToYaml(x,ind+1):p+'- '+JSON.stringify(x)).join('\n');
 if(v&&typeof v==='object')return Object.entries(v).map(([k,x])=>typeof x==='object'&&x!==null?p+k+':\n'+jsonToYaml(x,ind+1):p+k+': '+JSON.stringify(x)).join('\n');
 return p+JSON.stringify(v)}
function yamlToJson(s){const root={};const stack=[[-1,root]];
 for(const line of s.split('\n')){if(!line.trim()||line.trim().startsWith('#'))continue;
  const ind=line.match(/^\s*/)[0].length;const m=line.trim().match(/^([^:]+):\s*(.*)$/);if(!m)continue;
  while(stack.length>1&&ind<=stack[stack.length-1][0])stack.pop();
  const parent=stack[stack.length-1][1];let val=m[2];
  if(val===''){const o={};parent[m[1].trim()]=o;stack.push([ind,o])}
  else{try{val=JSON.parse(val)}catch{val=val.replace(/^['"]|['"]$/g,'')}parent[m[1].trim()]=val}}
 return root}
function cronExplain(s){const p=s.trim().split(/\s+/);if(p.length!==5)throw new Error('cron은 5개 필드(분 시 일 월 요일)여야 합니다');
 const names=['분','시','일','월','요일'];return p.map((x,i)=>`${names[i]}: ${x==='*'?'매번':x}`).join('\n')+'\n예: 0 9 * * 1-5 = 평일 오전 9시'}
function subnetCalc(cidr){const m=cidr.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/);if(!m)throw new Error('예: 192.168.0.1/24');
 const ip=m.slice(1,5).map(Number),bits=+m[5];if(ip.some(x=>x>255)||bits>32)throw new Error('잘못된 주소');
 const num=((ip[0]<<24)>>>0)+(ip[1]<<16)+(ip[2]<<8)+ip[3];const mask=bits===0?0:(0xffffffff<<(32-bits))>>>0;
 const net=(num&mask)>>>0,bcast=(net|(~mask>>>0))>>>0;const fmtIp=n=>[24,16,8,0].map(s=>(n>>>s)&255).join('.');
 return `네트워크: ${fmtIp(net)}\n브로드캐스트: ${fmtIp(bcast)}\n서브넷 마스크: ${fmtIp(mask)}\n사용 가능 호스트: ${bits>=31?Math.max(0,2**(32-bits)-2):2**(32-bits)-2}개`}
Object.assign(RENDER,{
 photoEditor(body){let img=null,rot=0,flip=1;
  body.innerHTML=`<div class="drop" id="drop">사진을 끌어다 놓거나 클릭해서 선택하세요</div><input type="file" id="file" accept="image/*" hidden>
  <div class="row"><div><label>밝기</label><input type="range" id="br" min="50" max="150" value="100"><label>대비</label><input type="range" id="ct" min="50" max="150" value="100"></div>
  <div><label>채도</label><input type="range" id="st" min="0" max="200" value="100"><label>흐림</label><input type="range" id="bl" min="0" max="10" value="0"></div></div>
  <div class="actions"><button class="btn sub" id="rot">↻ 90° 회전</button><button class="btn sub" id="flip">↔ 좌우 반전</button><button class="btn" id="dl">PNG 다운로드</button></div>
  <canvas class="preview" id="cv"></canvas><div class="out" id="out">사진을 선택하세요.</div>`;
  const cv=body.querySelector('#cv'),ctx=cv.getContext('2d');
  const draw=()=>{if(!img)return;const swap=rot%180!==0;cv.width=swap?img.height:img.width;cv.height=swap?img.width:img.height;
   ctx.save();ctx.filter=`brightness(${body.querySelector('#br').value}%) contrast(${body.querySelector('#ct').value}%) saturate(${body.querySelector('#st').value}%) blur(${body.querySelector('#bl').value}px)`;
   ctx.translate(cv.width/2,cv.height/2);ctx.rotate(rot*Math.PI/180);ctx.scale(flip,1);ctx.drawImage(img,-img.width/2,-img.height/2);ctx.restore();
   body.querySelector('#out').textContent=`${cv.width}×${cv.height} 편집 중`};
  const file=body.querySelector('#file');body.querySelector('#drop').onclick=()=>file.click();
  file.onchange=async()=>{img=await loadImage(file.files[0]);draw()};
  body.querySelector('#drop').ondrop=async e=>{e.preventDefault();img=await loadImage(e.dataTransfer.files[0]);draw()};
  body.querySelector('#drop').ondragover=e=>e.preventDefault();
  body.oninput=draw;body.querySelector('#rot').onclick=()=>{rot=(rot+90)%360;draw()};
  body.querySelector('#flip').onclick=()=>{flip*=-1;draw()};
  body.querySelector('#dl').onclick=()=>cv.toBlob(b=>download('edited.png',b),'image/png')},
 bgRemove(body){fileDrop(body,'image/*',false,async([f],out,extra)=>{
   const img=await loadImage(f),cv=el('canvas','preview');cv.width=img.width;cv.height=img.height;
   const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);const d=ctx.getImageData(0,0,cv.width,cv.height);
   const r=d.data[0],g=d.data[1],b=d.data[2];
   for(let i=0;i<d.data.length;i+=4){const dist=Math.hypot(d.data[i]-r,d.data[i+1]-g,d.data[i+2]-b);if(dist<60)d.data[i+3]=0;else if(dist<110)d.data[i+3]=Math.round((dist-60)/50*255)}
   ctx.putImageData(d,0,0);extra.replaceChildren(cv);
   const btn=el('button','btn','투명 PNG 다운로드');btn.onclick=()=>cv.toBlob(x=>download('transparent.png',x),'image/png');extra.append(btn);
   out.textContent='모서리 색상과 비슷한 배경을 투명하게 만들었습니다. 단색 배경에서 가장 잘 됩니다.'})},
 collage(body){fileDrop(body,'image/*',true,async(fs,out,extra)=>{
   const imgs=await Promise.all(fs.map(loadImage));const cols=Math.ceil(Math.sqrt(imgs.length)),rows=Math.ceil(imgs.length/cols),cell=600;
   const cv=el('canvas','preview');cv.width=cols*cell;cv.height=rows*cell;const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
   imgs.forEach((im,i)=>{const x=(i%cols)*cell,y=Math.floor(i/cols)*cell,s=Math.max(cell/im.width,cell/im.height);
     ctx.save();ctx.beginPath();ctx.rect(x,y,cell,cell);ctx.clip();ctx.drawImage(im,x+(cell-im.width*s)/2,y+(cell-im.height*s)/2,im.width*s,im.height*s);ctx.restore()});
   extra.replaceChildren(cv);const btn=el('button','btn','콜라주 PNG 다운로드');btn.onclick=()=>cv.toBlob(x=>download('collage.png',x),'image/png');extra.append(btn);
   out.textContent=`${imgs.length}장 · ${cols}×${rows} 격자`},'이미지 여러 장을 선택하세요')},
 pdfWatermark(body){let file=null;const{out,extra}=fileDrop(body,'application/pdf',false,async([f])=>{file=f;out.textContent=f.name+' 선택됨. 워터마크 문구를 입력하고 적용하세요.'});
   extra.innerHTML=`<label>워터마크 문구</label><input type="text" id="wm" value="CONFIDENTIAL"><div class="actions"><button class="btn" id="go">워터마크 적용·다운로드</button></div>`;
   extra.querySelector('#go').onclick=async()=>{if(!file){out.textContent='먼저 PDF를 선택하세요.';return}
    const{PDFDocument,StandardFonts,rgb,degrees}=PDFLib;const doc=await PDFDocument.load(await file.arrayBuffer());
    const font=await doc.embedFont(StandardFonts.HelveticaBold);const text=extra.querySelector('#wm').value||'CONFIDENTIAL';
    doc.getPages().forEach(pg=>{const{width,height}=pg.getSize();pg.drawText(text,{x:width/4,y:height/2,size:48,font,color:rgb(.6,.6,.6),opacity:.28,rotate:degrees(35)})});
    download('watermarked.pdf',new Blob([await doc.save()],{type:'application/pdf'}));out.textContent='완료: watermarked.pdf'}},
 pdfSign(body){let file=null;const{out,extra}=fileDrop(body,'application/pdf',false,async([f])=>{file=f;out.textContent=f.name+' 선택됨. 아래에 서명하세요.'});
   extra.innerHTML=`<label>서명 그리기</label><canvas class="sigpad" id="sig" width="800" height="220"></canvas>
   <div class="actions"><button class="btn sub" id="clear">지우기</button><button class="btn" id="go">마지막 페이지에 서명·다운로드</button></div>`;
   const cv=extra.querySelector('#sig'),ctx=cv.getContext('2d');ctx.lineWidth=3;ctx.lineCap='round';let drawing=false;
   const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
   cv.onpointerdown=e=>{drawing=true;ctx.beginPath();ctx.moveTo(...pos(e));cv.setPointerCapture(e.pointerId)};
   cv.onpointermove=e=>{if(drawing){ctx.lineTo(...pos(e));ctx.stroke()}};cv.onpointerup=()=>drawing=false;
   extra.querySelector('#clear').onclick=()=>ctx.clearRect(0,0,cv.width,cv.height);
   extra.querySelector('#go').onclick=async()=>{if(!file){out.textContent='먼저 PDF를 선택하세요.';return}
    const{PDFDocument}=PDFLib;const doc=await PDFDocument.load(await file.arrayBuffer());
    const png=await new Promise(r=>cv.toBlob(async b=>r(new Uint8Array(await b.arrayBuffer())),'image/png'));
    const sig=await doc.embedPng(png);const pg=doc.getPages().at(-1);const{width}=pg.getSize();
    pg.drawImage(sig,{x:width-260,y:40,width:220,height:60});
    download('signed.pdf',new Blob([await doc.save()],{type:'application/pdf'}));out.textContent='완료: signed.pdf'}},
 pdfToImg(body){fileDrop(body,'application/pdf',false,async([f],out,extra)=>{
   pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;const page=await pdf.getPage(1);
   const vp=page.getViewport({scale:2});const cv=el('canvas','preview');cv.width=vp.width;cv.height=vp.height;
   await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;extra.replaceChildren(cv);
   const btn=el('button','btn','PNG 다운로드');btn.onclick=()=>cv.toBlob(x=>download('pdf-page1.png',x),'image/png');extra.append(btn);
   out.textContent=`총 ${pdf.numPages}페이지 중 첫 페이지`})},
 mdEditor(body){body.innerHTML=`<div class="row"><div><label>마크다운</label><textarea id="in"># 제목\n\n**굵게**, *기울임*, \`코드\`\n\n- 항목 1\n- 항목 2</textarea></div>
   <div><label>미리보기</label><div class="mdprev" id="prev"></div></div></div>`;
   const run=()=>body.querySelector('#prev').innerHTML=TRANS.mdToHtml(body.querySelector('#in').value);
   body.oninput=run;run()},
 jsonYaml(body){ioPanel(body,'YAML로 변환',v=>jsonToYaml(JSON.parse(v)))},
 yamlJson(body){ioPanel(body,'JSON으로 변환',v=>JSON.stringify(yamlToJson(v),null,2))},
 cronExplain(body){ioPanel(body,'해석하기',v=>cronExplain(v),'예: 0 9 * * 1-5')},
 subnet(body){ioPanel(body,'계산하기',v=>subnetCalc(v),'예: 192.168.0.1/24')},
 csvChart(body){ioPanel(body,'차트 그리기',v=>{const lines=v.trim().split('\n');const rows=lines.slice(1).map(l=>l.split(','));
   return rows.map(r=>`${r[0]} ${'█'.repeat(Math.max(0,Math.round(+r[1]/10)))} ${r[1]}`).join('\n')},'이름,값\n사과,80\n배,50')},
 audioTrim(body){let file=null;const{out,extra}=fileDrop(body,'audio/*',false,async([f])=>{file=f;out.textContent=f.name+' 선택됨'});
   extra.innerHTML=`<div class="row"><div><label>시작 (초)</label><input type="number" id="s" value="0"></div><div><label>끝 (초)</label><input type="number" id="e" value="5"></div></div>
   <div class="actions"><button class="btn" id="go">잘라서 WAV 다운로드</button></div>`;
   extra.querySelector('#go').onclick=async()=>{if(!file){out.textContent='먼저 오디오를 선택하세요.';return}
    const ac=new AudioContext();const buf=await ac.decodeAudioData(await file.arrayBuffer());
    const s=Math.max(0,+extra.querySelector('#s').value),e=Math.min(buf.duration,+extra.querySelector('#e').value);
    const len=Math.floor((e-s)*buf.sampleRate);const off=new OfflineAudioContext(buf.numberOfChannels,len,buf.sampleRate);
    const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start(0,s,e-s);
    const rendered=await off.startRendering();
    const wav=encodeWav(rendered);download('trimmed.wav',new Blob([wav],{type:'audio/wav'}));out.textContent=`${s}초~${e}초 구간 저장 완료`}},
 urlParse(body){ioPanel(body,'분해하기',v=>{const u=new URL(v.trim());return `프로토콜: ${u.protocol}\n호스트: ${u.host}\n경로: ${u.pathname}\n쿼리: ${u.search}\n해시: ${u.hash}\n파라미터:\n`+[...u.searchParams].map(([k,x])=>`  ${k} = ${x}`).join('\n')},'https://example.com/path?a=1')},
 colorName(body){ioPanel(body,'찾기',v=>{const m=v.trim().match(/^#?([0-9a-f]{6})$/i);if(!m)throw new Error('예: #ff0000');
   const n=parseInt(m[1],16),r=n>>16,g=n>>8&255,b=n&255;
   const names={빨강:[255,0,0],주황:[255,128,0],노랑:[255,255,0],초록:[0,180,0],파랑:[0,0,255],보라:[128,0,255],분홍:[255,150,180],갈색:[140,90,40],검정:[0,0,0],흰색:[255,255,255],회색:[128,128,128]};
   const best=Object.entries(names).sort((a,c)=>Math.hypot(r-a[1][0],g-a[1][1],b-a[1][2])-Math.hypot(r-c[1][0],g-c[1][1],b-c[1][2]))[0];
   return `가장 가까운 색: ${best[0]}\nRGB(${r}, ${g}, ${b})`},'#ff6600')},
 hashPrefix(body){ioPanel(body,'해시 계산',async v=>'SHA-1: '+(await sha('SHA-1',v))+'\n앞 5자리(유출 점검용 접두사): '+(await sha('SHA-1',v)).slice(0,5).toUpperCase())},
 socialSizes(body){body.innerHTML=`<div class="out">인스타그램 게시물: 1080×1080 / 1080×1350
인스타그램 릴스·스토리: 1080×1920
유튜브 썸네일: 1280×720
유튜브 쇼츠: 1080×1920
X(트위터) 이미지: 1600×900
페이스북 게시물: 1200×630
네이버 블로그 대표이미지: 1200×900 권장
카카오톡 공유 이미지: 800×400</div>`},
});
function encodeWav(buf){const ch=buf.numberOfChannels,sr=buf.sampleRate,len=buf.length*ch*2+44;
 const ab=new ArrayBuffer(len),v=new DataView(ab);const ws=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 ws(0,'RIFF');v.setUint32(4,len-8,true);ws(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);
 v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);
 ws(36,'data');v.setUint32(40,len-44,true);let off=44;
 const chans=[...Array(ch)].map((_,i)=>buf.getChannelData(i));
 for(let i=0;i<buf.length;i++)for(let c=0;c<ch;c++){const s=Math.max(-1,Math.min(1,chans[c][i]));v.setInt16(off,s<0?s*0x8000:s*0x7fff,true);off+=2}
 return ab}

/* ---------- 다국어 (UI) ---------- */
const LANGS=[['ko','한국어'],['en','English'],['ja','日本語'],['zh','中文'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['ru','Русский'],['ar','العربية'],['hi','हिन्दी'],['vi','Tiếng Việt'],['th','ไทย'],['id','Bahasa Indonesia'],['it','Italiano'],['nl','Nederlands'],['tr','Türkçe'],['pl','Polski'],['uk','Українська'],['fa','فارسی'],['ur','اردو'],['bn','বাংলা'],['ta','தமிழ்'],['te','తెలుగు'],['mr','मराठी'],['sw','Kiswahili']];
const I18N={
ko:{hero:'필요한 도구, 브라우저에서 바로.',sub:'이미지·PDF·데이터·코드·텍스트·계산까지. 가입 없이, 설치 없이, 파일 업로드 없이 이 기기 안에서 처리합니다.',search:'도구 검색 (예: PDF 병합, 비밀번호, JSON)',all:'전체',fav:'⭐ 즐겨찾기',recent:'최근 사용',back:'← 전체 도구',local:'파일은 기기 안에서만 처리',tools:'개 도구',privacy:'개인정보 처리 방식',compact:'☰ 컴팩트 보기',comfy:'▦ 크게 보기',favOnly:'⭐ 즐겨찾기만'},
en:{hero:'Every tool you need, right in your browser.',sub:'Images, PDF, data, code, text and calculators. No sign-up, no install, no uploads — processed on this device.',search:'Search tools (e.g. merge PDF, password, JSON)',all:'All',fav:'⭐ Favorites',recent:'Recently used',back:'← All tools',local:'Files stay on this device',tools:' tools',privacy:'Privacy',compact:'☰ Compact view',comfy:'▦ Comfortable view',favOnly:'⭐ Favorites only'},
ja:{hero:'必要なツール、ブラウザですぐ。',sub:'画像・PDF・データ・コード・テキスト・計算まで。登録・インストール・アップロードなしで端末内処理。',search:'ツールを検索（例: PDF結合、パスワード、JSON）',all:'すべて',fav:'⭐ お気に入り',recent:'最近使用',back:'← すべてのツール',local:'ファイルは端末内のみで処理',tools:' ツール',privacy:'プライバシー',compact:'☰ コンパクト表示',comfy:'▦ 大きく表示',favOnly:'⭐ お気に入りのみ'},
zh:{hero:'所需工具，浏览器里直接用。',sub:'图片、PDF、数据、代码、文本与计算。无需注册、安装或上传，全部在本机处理。',search:'搜索工具（例如：合并PDF、密码、JSON）',all:'全部',fav:'⭐ 收藏',recent:'最近使用',back:'← 全部工具',local:'文件仅在本机处理',tools:' 个工具',privacy:'隐私',compact:'☰ 紧凑视图',comfy:'▦ 舒适视图',favOnly:'⭐ 仅收藏'},
es:{hero:'Todas las herramientas, en tu navegador.',sub:'Imágenes, PDF, datos, código, texto y calculadoras. Sin registro ni subidas: todo en este dispositivo.',search:'Buscar herramientas (PDF, contraseña, JSON)',all:'Todo',fav:'⭐ Favoritos',recent:'Recientes',back:'← Todas las herramientas',local:'Los archivos quedan en tu dispositivo',tools:' herramientas',privacy:'Privacidad',compact:'☰ Vista compacta',comfy:'▦ Vista amplia',favOnly:'⭐ Solo favoritos'},
fr:{hero:'Tous vos outils, dans le navigateur.',sub:'Images, PDF, données, code, texte et calculs. Sans inscription ni envoi : tout reste sur cet appareil.',search:'Rechercher un outil (PDF, mot de passe, JSON)',all:'Tout',fav:'⭐ Favoris',recent:'Récents',back:'← Tous les outils',local:'Fichiers traités sur cet appareil',tools:' outils',privacy:'Confidentialité',compact:'☰ Vue compacte',comfy:'▦ Vue large',favOnly:'⭐ Favoris uniquement'},
de:{hero:'Alle Werkzeuge direkt im Browser.',sub:'Bilder, PDF, Daten, Code, Text und Rechner. Ohne Anmeldung und Upload – alles auf diesem Gerät.',search:'Werkzeuge suchen (PDF, Passwort, JSON)',all:'Alle',fav:'⭐ Favoriten',recent:'Zuletzt verwendet',back:'← Alle Werkzeuge',local:'Dateien bleiben auf diesem Gerät',tools:' Werkzeuge',privacy:'Datenschutz',compact:'☰ Kompaktansicht',comfy:'▦ Große Ansicht',favOnly:'⭐ Nur Favoriten'},
pt:{hero:'Todas as ferramentas, no navegador.',sub:'Imagens, PDF, dados, código, texto e calculadoras. Sem cadastro nem upload: tudo neste dispositivo.',search:'Buscar ferramentas (PDF, senha, JSON)',all:'Tudo',fav:'⭐ Favoritos',recent:'Recentes',back:'← Todas as ferramentas',local:'Arquivos ficam neste dispositivo',tools:' ferramentas',privacy:'Privacidade',compact:'☰ Vista compacta',comfy:'▦ Vista ampla',favOnly:'⭐ Só favoritos'},
ru:{hero:'Все инструменты прямо в браузере.',sub:'Изображения, PDF, данные, код, текст и калькуляторы. Без регистрации и загрузок — всё на этом устройстве.',search:'Поиск инструментов (PDF, пароль, JSON)',all:'Все',fav:'⭐ Избранное',recent:'Недавние',back:'← Все инструменты',local:'Файлы остаются на устройстве',tools:' инструментов',privacy:'Конфиденциальность',compact:'☰ Компактно',comfy:'▦ Крупно',favOnly:'⭐ Только избранное'},
ar:{hero:'كل الأدوات التي تحتاجها في متصفحك.',sub:'صور وPDF وبيانات وكود ونصوص وحاسبات. بدون تسجيل أو رفع — كل شيء على هذا الجهاز.',search:'ابحث عن أداة (PDF، كلمة مرور، JSON)',all:'الكل',fav:'⭐ المفضلة',recent:'المستخدمة مؤخرًا',back:'← كل الأدوات',local:'الملفات تبقى على هذا الجهاز',tools:' أداة',privacy:'الخصوصية',compact:'☰ عرض مضغوط',comfy:'▦ عرض واسع',favOnly:'⭐ المفضلة فقط'},
hi:{hero:'हर ज़रूरी टूल, सीधे ब्राउज़र में।',sub:'इमेज, PDF, डेटा, कोड, टेक्स्ट और कैलकुलेटर। बिना साइन-अप और अपलोड — सब इसी डिवाइस पर।',search:'टूल खोजें (PDF, पासवर्ड, JSON)',all:'सभी',fav:'⭐ पसंदीदा',recent:'हाल में उपयोग',back:'← सभी टूल',local:'फ़ाइलें इसी डिवाइस पर रहती हैं',tools:' टूल',privacy:'गोपनीयता',compact:'☰ कॉम्पैक्ट दृश्य',comfy:'▦ बड़ा दृश्य',favOnly:'⭐ केवल पसंदीदा'},
vi:{hero:'Mọi công cụ bạn cần, ngay trong trình duyệt.',sub:'Ảnh, PDF, dữ liệu, mã, văn bản và máy tính. Không đăng ký, không tải lên — xử lý trên thiết bị này.',search:'Tìm công cụ (PDF, mật khẩu, JSON)',all:'Tất cả',fav:'⭐ Yêu thích',recent:'Đã dùng gần đây',back:'← Tất cả công cụ',local:'Tệp chỉ xử lý trên thiết bị',tools:' công cụ',privacy:'Quyền riêng tư',compact:'☰ Xem gọn',comfy:'▦ Xem lớn',favOnly:'⭐ Chỉ yêu thích'},
th:{hero:'ทุกเครื่องมือที่ต้องการ ในเบราว์เซอร์ของคุณ',sub:'รูปภาพ PDF ข้อมูล โค้ด ข้อความ และเครื่องคิดเลข ไม่ต้องสมัครหรืออัปโหลด ประมวลผลบนอุปกรณ์นี้',search:'ค้นหาเครื่องมือ (PDF, รหัสผ่าน, JSON)',all:'ทั้งหมด',fav:'⭐ รายการโปรด',recent:'ใช้ล่าสุด',back:'← เครื่องมือทั้งหมด',local:'ไฟล์อยู่บนอุปกรณ์นี้เท่านั้น',tools:' เครื่องมือ',privacy:'ความเป็นส่วนตัว',compact:'☰ มุมมองกะทัดรัด',comfy:'▦ มุมมองใหญ่',favOnly:'⭐ เฉพาะรายการโปรด'},
id:{hero:'Semua alat yang Anda butuhkan, di browser.',sub:'Gambar, PDF, data, kode, teks, dan kalkulator. Tanpa daftar atau unggah — semua di perangkat ini.',search:'Cari alat (PDF, kata sandi, JSON)',all:'Semua',fav:'⭐ Favorit',recent:'Terakhir dipakai',back:'← Semua alat',local:'File tetap di perangkat ini',tools:' alat',privacy:'Privasi',compact:'☰ Tampilan ringkas',comfy:'▦ Tampilan besar',favOnly:'⭐ Hanya favorit'},
it:{hero:'Tutti gli strumenti, nel browser.',sub:'Immagini, PDF, dati, codice, testo e calcolatrici. Senza registrazione né caricamenti: tutto su questo dispositivo.',search:'Cerca strumenti (PDF, password, JSON)',all:'Tutti',fav:'⭐ Preferiti',recent:'Recenti',back:'← Tutti gli strumenti',local:'I file restano su questo dispositivo',tools:' strumenti',privacy:'Privacy',compact:'☰ Vista compatta',comfy:'▦ Vista ampia',favOnly:'⭐ Solo preferiti'},
nl:{hero:'Alle tools die je nodig hebt, in je browser.',sub:'Afbeeldingen, PDF, data, code, tekst en rekenmachines. Zonder account of uploads — alles op dit apparaat.',search:'Zoek tools (PDF, wachtwoord, JSON)',all:'Alles',fav:'⭐ Favorieten',recent:'Recent gebruikt',back:'← Alle tools',local:'Bestanden blijven op dit apparaat',tools:' tools',privacy:'Privacy',compact:'☰ Compacte weergave',comfy:'▦ Grote weergave',favOnly:'⭐ Alleen favorieten'},
tr:{hero:'İhtiyacınız olan her araç, tarayıcınızda.',sub:'Görsel, PDF, veri, kod, metin ve hesaplayıcılar. Kayıt ve yükleme yok — her şey bu cihazda.',search:'Araç ara (PDF, parola, JSON)',all:'Tümü',fav:'⭐ Favoriler',recent:'Son kullanılanlar',back:'← Tüm araçlar',local:'Dosyalar bu cihazda kalır',tools:' araç',privacy:'Gizlilik',compact:'☰ Kompakt görünüm',comfy:'▦ Geniş görünüm',favOnly:'⭐ Yalnızca favoriler'},
pl:{hero:'Wszystkie narzędzia w przeglądarce.',sub:'Obrazy, PDF, dane, kod, tekst i kalkulatory. Bez rejestracji i wysyłania — wszystko na tym urządzeniu.',search:'Szukaj narzędzi (PDF, hasło, JSON)',all:'Wszystkie',fav:'⭐ Ulubione',recent:'Ostatnio używane',back:'← Wszystkie narzędzia',local:'Pliki zostają na tym urządzeniu',tools:' narzędzi',privacy:'Prywatność',compact:'☰ Widok kompaktowy',comfy:'▦ Widok duży',favOnly:'⭐ Tylko ulubione'},
uk:{hero:'Усі потрібні інструменти у браузері.',sub:'Зображення, PDF, дані, код, текст і калькулятори. Без реєстрації та завантажень — усе на цьому пристрої.',search:'Пошук інструментів (PDF, пароль, JSON)',all:'Усі',fav:'⭐ Обране',recent:'Нещодавні',back:'← Усі інструменти',local:'Файли залишаються на пристрої',tools:' інструментів',privacy:'Конфіденційність',compact:'☰ Компактно',comfy:'▦ Крупно',favOnly:'⭐ Лише обране'},
fa:{hero:'همه ابزارهای موردنیاز، در مرورگر شما.',sub:'تصویر، PDF، داده، کد، متن و ماشین‌حساب. بدون ثبت‌نام و بارگذاری — همه روی همین دستگاه.',search:'جستجوی ابزار (PDF، رمز عبور، JSON)',all:'همه',fav:'⭐ علاقه‌مندی‌ها',recent:'اخیراً استفاده‌شده',back:'← همه ابزارها',local:'فایل‌ها روی همین دستگاه می‌مانند',tools:' ابزار',privacy:'حریم خصوصی',compact:'☰ نمای فشرده',comfy:'▦ نمای بزرگ',favOnly:'⭐ فقط علاقه‌مندی‌ها'},
ur:{hero:'تمام ضروری ٹولز، آپ کے براؤزر میں۔',sub:'تصاویر، PDF، ڈیٹا، کوڈ، متن اور کیلکولیٹر۔ بغیر رجسٹریشن اور اپ لوڈ — سب اسی ڈیوائس پر۔',search:'ٹول تلاش کریں (PDF، پاس ورڈ، JSON)',all:'تمام',fav:'⭐ پسندیدہ',recent:'حال ہی میں استعمال',back:'← تمام ٹولز',local:'فائلیں اسی ڈیوائس پر رہتی ہیں',tools:' ٹولز',privacy:'رازداری',compact:'☰ مختصر منظر',comfy:'▦ بڑا منظر',favOnly:'⭐ صرف پسندیدہ'},
bn:{hero:'প্রয়োজনীয় সব টুল, আপনার ব্রাউজারেই।',sub:'ছবি, PDF, ডেটা, কোড, টেক্সট ও ক্যালকুলেটর। সাইন-আপ বা আপলোড ছাড়াই — সব এই ডিভাইসে।',search:'টুল খুঁজুন (PDF, পাসওয়ার্ড, JSON)',all:'সব',fav:'⭐ প্রিয়',recent:'সাম্প্রতিক',back:'← সব টুল',local:'ফাইল এই ডিভাইসেই থাকে',tools:' টুল',privacy:'গোপনীয়তা',compact:'☰ সংক্ষিপ্ত দৃশ্য',comfy:'▦ বড় দৃশ্য',favOnly:'⭐ শুধু প্রিয়'},
ta:{hero:'தேவையான அனைத்து கருவிகளும் உலாவியிலேயே.',sub:'படங்கள், PDF, தரவு, குறியீடு, உரை, கணக்கீடுகள். பதிவு/பதிவேற்றம் இல்லை — எல்லாம் இந்த சாதனத்தில்.',search:'கருவி தேடு (PDF, கடவுச்சொல், JSON)',all:'அனைத்தும்',fav:'⭐ பிடித்தவை',recent:'சமீபத்தியவை',back:'← அனைத்து கருவிகள்',local:'கோப்புகள் இந்த சாதனத்திலேயே',tools:' கருவிகள்',privacy:'தனியுரிமை',compact:'☰ சுருக்கக் காட்சி',comfy:'▦ பெரிய காட்சி',favOnly:'⭐ பிடித்தவை மட்டும்'},
te:{hero:'అవసరమైన అన్ని టూల్స్, మీ బ్రౌజర్‌లోనే.',sub:'చిత్రాలు, PDF, డేటా, కోడ్, టెక్స్ట్, కాలిక్యులేటర్లు. సైన్-అప్/అప్‌లోడ్ లేదు — అంతా ఈ పరికరంలోనే.',search:'టూల్ వెతకండి (PDF, పాస్‌వర్డ్, JSON)',all:'అన్నీ',fav:'⭐ ఇష్టమైనవి',recent:'ఇటీవల వాడినవి',back:'← అన్ని టూల్స్',local:'ఫైళ్లు ఈ పరికరంలోనే ఉంటాయి',tools:' టూల్స్',privacy:'గోప్యత',compact:'☰ కాంపాక్ట్ వీక్షణ',comfy:'▦ పెద్ద వీక్షణ',favOnly:'⭐ ఇష్టమైనవి మాత్రమే'},
mr:{hero:'आवश्यक सर्व टूल्स, तुमच्या ब्राउझरमध्येच.',sub:'प्रतिमा, PDF, डेटा, कोड, मजकूर आणि कॅल्क्युलेटर. साइन-अप/अपलोड नाही — सर्व याच डिव्हाइसवर.',search:'टूल शोधा (PDF, पासवर्ड, JSON)',all:'सर्व',fav:'⭐ आवडते',recent:'अलीकडील',back:'← सर्व टूल्स',local:'फाइल्स याच डिव्हाइसवर राहतात',tools:' टूल्स',privacy:'गोपनीयता',compact:'☰ कॉम्पॅक्ट दृश्य',comfy:'▦ मोठे दृश्य',favOnly:'⭐ फक्त आवडते'},
sw:{hero:'Zana zote unazohitaji, kwenye kivinjari chako.',sub:'Picha, PDF, data, msimbo, maandishi na vikokotoo. Bila kujisajili au kupakia — vyote kwenye kifaa hiki.',search:'Tafuta zana (PDF, nenosiri, JSON)',all:'Zote',fav:'⭐ Vipendwa',recent:'Vilivyotumika hivi karibuni',back:'← Zana zote',local:'Faili hubaki kwenye kifaa hiki',tools:' zana',privacy:'Faragha',compact:'☰ Mwonekano mfupi',comfy:'▦ Mwonekano mkubwa',favOnly:'⭐ Vipendwa tu'},
};
const CAT_I18N={en:{이미지:'Images',PDF:'PDF',데이터:'Data',개발자:'Developer',텍스트:'Text',디자인:'Design',파일:'Files',유틸리티:'Utilities',비즈니스:'Business',소셜:'Social',보안:'Security',미디어:'Media'},
ja:{이미지:'画像',데이터:'データ',개발자:'開発者',텍스트:'テキスト',디자인:'デザイン',파일:'ファイル',유틸리티:'ユーティリティ',비즈니스:'ビジネス',소셜:'ソーシャル',보안:'セキュリティ',미디어:'メディア'},
zh:{이미지:'图片',데이터:'数据',개발자:'开发者',텍스트:'文本',디자인:'设计',파일:'文件',유틸리티:'实用工具',비즈니스:'商务',소셜:'社交',보안:'安全',미디어:'媒体'}};
let curLang=localStorage.getItem('moatool-lang')||(navigator.language||'ko').slice(0,2);
if(!I18N[curLang])curLang='ko';
const tr=k=>(I18N[curLang]||I18N.ko)[k]||I18N.ko[k];
const catName=c=>c==='전체'?tr('all'):((CAT_I18N[curLang]||{})[c]||c);

/* ---------- 메인 UI ---------- */
const CATS=['전체',...new Set(TOOLS.map(t=>t.cat))];
let curCat='전체',curTool=null;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},
 set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
let favOnly=false;
function card(t){const b=el('button','card',
 `<span class="cat">${catName(t.cat)}</span><div class="ic">${t.icon}</div><h3>${t.name}</h3><p>${t.desc}</p>`);
 b.onclick=()=>openTool(t);return b}
function renderGrid(){
 const q=$('#search').value.trim().toLowerCase();
 const favs=store.get('favs',[]),recent=store.get('recent',[]);
 let list=TOOLS.filter(t=>(curCat==='전체'||t.cat===curCat)&&(!favOnly||favs.includes(t.id))&&
  (!q||(t.name+' '+t.desc+' '+t.cat+' '+catName(t.cat)).toLowerCase().includes(q)));
 const grid=$('#grid');grid.className='';grid.replaceChildren();
 if(curCat==='전체'&&!q&&!favOnly){
   for(const c of CATS.slice(1)){const items=list.filter(t=>t.cat===c);if(!items.length)continue;
     const sec=el('section','cat-section');sec.innerHTML=`<div class="cat-head"><h2>${catName(c)}</h2><span class="cnt">${items.length}</span></div>`;
     const g=el('div','grid');g.replaceChildren(...items.map(card));sec.append(g);grid.append(sec)}
 }else{grid.className='grid';grid.replaceChildren(...list.map(card))}
 $('#gridTitle').textContent=q?`🔍 ${list.length}`:curCat==='전체'?`${tr('all')} · ${list.length}`:`${catName(curCat)} · ${list.length}`;
 const favTools=favs.map(id=>TOOLS.find(t=>t.id===id)).filter(Boolean);
 $('#favSection').hidden=!favTools.length||!!q||favOnly;
 $('#favGrid').replaceChildren(...favTools.map(card));
 const recTools=recent.map(id=>TOOLS.find(t=>t.id===id)).filter(Boolean);
 $('#recentSection').hidden=!recTools.length||!!q||favOnly;
 $('#recentGrid').replaceChildren(...recTools.map(card));
}
function openTool(t){
 curTool=t;$('#homeView').hidden=true;$('#toolView').hidden=false;scrollTo(0,0);
 $('#toolCat').textContent=catName(t.cat);$('#toolTitle').textContent=t.icon+' '+t.name;$('#toolDesc').textContent=t.desc;
 updateFavBtn();
 const recent=[t.id,...store.get('recent',[]).filter(x=>x!==t.id)].slice(0,8);store.set('recent',recent);
 const body=$('#toolBody');body.innerHTML='';body.oninput=null;
 (RENDER[t.kind]||(()=>{body.textContent='준비 중입니다.'}))(body,t);
 location.hash=t.id;
}
function updateFavBtn(){const favs=store.get('favs',[]);
 $('#favBtn').textContent=curTool&&favs.includes(curTool.id)?'★ 즐겨찾기':'☆ 즐겨찾기'}
$('#favBtn').onclick=()=>{if(!curTool)return;let favs=store.get('favs',[]);
 favs=favs.includes(curTool.id)?favs.filter(x=>x!==curTool.id):[curTool.id,...favs];
 store.set('favs',favs);updateFavBtn()};
function goHome(){$('#toolView').hidden=true;$('#homeView').hidden=false;location.hash='';renderGrid()}
$('#backBtn').onclick=goHome;$('#homeBtn').onclick=e=>{e.preventDefault();goHome()};
$('#search').addEventListener('input',renderGrid);
function renderCats(){$('#cats').replaceChildren(...CATS.map(c=>{
 const n=c==='전체'?TOOLS.length:TOOLS.filter(t=>t.cat===c).length;
 const b=el('button','chip'+(c===curCat?' on':''),`${catName(c)} <small>${n}</small>`);
 b.onclick=()=>{curCat=c;renderCats();renderGrid()};return b}))}
function applyLang(){
 document.documentElement.lang=curLang;
 document.documentElement.dir=['ar','fa','ur'].includes(curLang)?'rtl':'ltr';
 $('#heroTitle').textContent=tr('hero');$('#heroSub').textContent=tr('sub');
 $('#search').placeholder=tr('search');$('#favTitle').textContent=tr('fav');
 $('#recentTitle').textContent=tr('recent');$('#privacyTitle').textContent=tr('privacy');
 $('#backBtn').textContent=tr('back');$('#localBadge').textContent=tr('local');
 $('#toolCount').textContent=TOOLS.length+tr('tools');
 $('#viewToggle').textContent=document.body.classList.contains('compact')?tr('comfy'):tr('compact');
 $('#favOnlyBtn').textContent=tr('favOnly');
 renderCats();renderGrid();
}
const langSel=$('#langSel');
langSel.replaceChildren(...LANGS.map(([code,name])=>{const o=el('option','',name);o.value=code;return o}));
langSel.value=curLang;
langSel.onchange=()=>{curLang=langSel.value;localStorage.setItem('moatool-lang',curLang);applyLang()};
$('#viewToggle').onclick=()=>{document.body.classList.toggle('compact');applyLang()};
$('#favOnlyBtn').onclick=()=>{favOnly=!favOnly;$('#favOnlyBtn').classList.toggle('on',favOnly);renderGrid()};
applyLang();
if(location.hash){const t=TOOLS.find(x=>x.id===location.hash.slice(1));if(t)openTool(t)}
