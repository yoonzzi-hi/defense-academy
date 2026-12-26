/* 영웅 키트 데이터: 성장 타입 · 마나 총량 · 액티브 스킬.
 * 성장 타입 배정은 GDD v0.4 §4(확정). 그 밖의 모든 수치·스킬 내용은 "테스트용 임시값"이며 협의 후 바뀝니다.
 * 스킬 설명 문구는 fx 값에서 자동 생성됩니다(kitDesc). 수치만 고치면 설명도 같이 바뀝니다. */

/* 전투 공통값 (임시) */
const KIT_RULE={manaPerSec:8, startMana:0, bossStun:.5, echoPower:.6};

/* 성장 타입별 성급 배율 [1성,2성,3성,각성] (임시). 영구 레벨이 생기면 레벨 곡선을 여기에 추가합니다. */
const GROWTH={
 일반형:{curve:[1,1.8,3.2,5.5],desc:'성급에 따라 고르게 성장'},
 초반강세형:{curve:[1.12,1.9,3.1,5.1],desc:'1·2성이 강하고 3성부터 성장이 완만'},
 대기만성형:{curve:[.92,1.75,3.45,6.2],desc:'1·2성은 약하고 3성부터 크게 성장'},
 특수형:{curve:[.96,1.75,3.1,5.4],desc:'기본은 보통 이하, 스킬 조건을 맞추면 강화'},
 성급특화형:{curve:[.97,1.75,3.9,6.3],desc:'3성이 되면 능력이 크게 도약'}
};

/* 방어력 (임시): 받는 피해 = 공격 × 100/(100+방어력). 방어 관통은 그만큼 방어력을 무시한다.
 * 화상 피해는 방어력을 무시한다. 영웅 방어력은 KITS의 def, 적 방어력은 ENEMY_DEF. */
const defMul=(def,pierce=0)=>100/(100+Math.max(0,def*(1-pierce)));
const ENEMY_DEF={낙서:5,지각:0,골렘:35,보스:20,바르가스:30};

/* 상태이상을 거는 적 (임시, 2장부터 등장). base=원래 적, every=공격 몇 번마다, 기존 그림에 색만 입힌다. */
const STATUS_FOES={
 '불씨 낙서':{base:'낙서',tint:'#ff5a1f',def:5,st:{k:'burn',every:1,t:3,v:.02}},
 '재 지각':{base:'지각',tint:'#5b7cff',def:0,st:{k:'slow',every:1,t:3,v:.3}},
 '용암 골렘':{base:'골렘',tint:'#ff3a10',def:40,st:{k:'stun',every:3,t:1}}
};
const STATUS_KO={burn:'화상',slow:'둔화',stun:'기절'};

/* 시너지 세부값 (임시) */
const COMBO={wallSec:10,wildMax:5,breathEvery:10,bandPerAct:3,bandPerSkill:10,finaleRange:3,finaleStun:.8,finaleKeep:50};

/* fx 종류
 *  hit    피해: k=공격력 배수, who=front|lane|area|self|many, r=반경, n=대상 수, times=연속 타격,
 *         luck=[확률,배수], burn/stun/mark=초, slow=[비율,초]
 *  dev    설치 장치: k=1초마다 공격력 배수, sec=지속
 *  heal   회복: k=회복력 배수 또는 pct=최대체력 비율, who
 *  shield 보호막: pct=대상 최대체력 비율, sec, who
 *  buff   s=A 공격력|S 공격속도|D 받는 피해 감소, v, sec, who
 *  mana   v=마나, who
 * who(아군) = self|adj(본인+상하좌우)|near(2.5타일)|low(체력 낮은 n명)|all
 * cond(특수형) = {k:종류, v, x:배수} : 조건 충족 시 스킬 효과 배수 */
const KITS={
 // 불
 루크:{g:'대기만성형',mana:90,def:22,skill:'홍염 가르기',fx:[{t:'hit',who:'area',r:1.2,k:2.6}]},
 브란:{g:'일반형',mana:90,def:40,skill:'전장의 북소리',fx:[{t:'shield',who:'self',pct:.15,sec:5},{t:'buff',who:'adj',s:'D',v:.2,sec:5}]},
 라비:{g:'일반형',mana:70,def:5,skill:'여우불 난사',fx:[{t:'hit',who:'many',n:4,k:1.6,burn:3}]},
 피아:{g:'대기만성형',mana:100,def:6,skill:'불꽃 폭풍',fx:[{t:'hit',who:'area',r:1.6,k:2.5,burn:3}]},
 레온:{g:'초반강세형',mana:100,def:25,skill:'왕의 심판',fx:[{t:'hit',who:'front',k:5},{t:'buff',who:'adj',s:'A',v:.15,sec:5}]},
 이그젤:{g:'일반형',mana:100,def:40,skill:'전원 정숙',fx:[{t:'hit',who:'self',r:2,k:1,stun:1.2},{t:'shield',who:'self',pct:.15,sec:5}]},
 루비:{g:'성급특화형',mana:110,def:9,skill:'용염 숨결',fx:[{t:'hit',who:'lane',k:3.2,burn:3}]},
 아일라:{g:'일반형',mana:90,def:7,skill:'돌격 신호',fx:[{t:'buff',who:'all',s:'A',v:.2,sec:6}]},
 잭:{g:'초반강세형',mana:80,def:8,skill:'판돈 올리기',fx:[{t:'hit',who:'front',k:3,luck:[.5,5.5]}]},
 노아:{g:'특수형',mana:100,def:12,skill:'과출력 포탑',fx:[{t:'dev',k:1,sec:6}],cond:{k:'solo',x:1.5}},
 // 물
 셀린:{g:'일반형',mana:80,def:22,skill:'물보라 연격',fx:[{t:'hit',who:'front',k:1.3,times:3}]},
 미레아:{g:'특수형',mana:110,def:9,skill:'성서의 빛',fx:[{t:'hit',who:'area',r:1.3,k:2.2},{t:'heal',who:'low',n:3,pct:.1}],cond:{k:'trait',v:'사제단',n:2,x:1.4}},
 포롱:{g:'특수형',mana:80,def:7,skill:'맑은 물방울',fx:[{t:'heal',who:'near',k:1.4},{t:'mana',who:'near',v:10}],cond:{k:'el',v:'물',n:3,x:1.4}},
 테오:{g:'일반형',mana:90,def:12,skill:'마력 레이저',fx:[{t:'hit',who:'lane',k:2.6}]},
 니아:{g:'성급특화형',mana:100,def:40,skill:'충격 방출',fx:[{t:'shield',who:'self',pct:.25,sec:6},{t:'hit',who:'self',r:1.5,k:3}]},
 리아:{g:'초반강세형',mana:90,def:8,skill:'왕실 일제사격',fx:[{t:'hit',who:'lane',k:2.7}]},
 네리스:{g:'대기만성형',mana:110,def:43,skill:'해일',fx:[{t:'hit',who:'self',r:2,k:3.5,slow:[.3,3]}]},
 유나:{g:'일반형',mana:90,def:10,skill:'앙코르',fx:[{t:'heal',who:'all',k:1.1},{t:'mana',who:'all',v:8}]},
 레인:{g:'초반강세형',mana:90,def:6,skill:'소나기',fx:[{t:'hit',who:'area',r:1.5,k:1.6,slow:[.4,3]}]},
 모아:{g:'일반형',mana:90,def:9,skill:'지원 드론 편대',fx:[{t:'shield',who:'low',n:3,pct:.12,sec:6}]},
 // 땅
 다몬:{g:'초반강세형',mana:90,def:37,skill:'최전선 사수',fx:[{t:'shield',who:'self',pct:.25,sec:6},{t:'buff',who:'self',s:'D',v:.2,sec:6}]},
 로웬:{g:'대기만성형',mana:110,def:25,skill:'대지 분쇄',fx:[{t:'hit',who:'area',r:1.5,k:3,stun:1}]},
 루루:{g:'일반형',mana:70,def:5,skill:'파워 코드',fx:[{t:'hit',who:'many',n:3,k:1.2},{t:'buff',who:'adj',s:'S',v:.2,sec:5}]},
 모스:{g:'대기만성형',mana:80,def:7,skill:'이끼 장막',fx:[{t:'heal',who:'near',k:1},{t:'shield',who:'near',pct:.08,sec:5}]},
 톨리:{g:'성급특화형',mana:90,def:12,skill:'개량 포탑',fx:[{t:'dev',k:.9,sec:7}]},
 베른:{g:'일반형',mana:90,def:22,skill:'선봉의 외침',fx:[{t:'hit',who:'front',k:3},{t:'buff',who:'adj',s:'D',v:.15,sec:5}]},
 하린:{g:'일반형',mana:100,def:40,skill:'성역',fx:[{t:'shield',who:'adj',pct:.15,sec:6},{t:'heal',who:'self',pct:.1}]},
 세아:{g:'특수형',mana:90,def:8,skill:'저음 공명',fx:[{t:'hit',who:'lane',k:2.3,slow:[.3,2]}],cond:{k:'trait',v:'밴드부',n:2,x:1.4}},
 피코:{g:'일반형',mana:100,def:9,skill:'운명의 주사위',fx:[{t:'hit',who:'area',r:1.4,k:2.2,luck:[.3,4.4]}]},
 미오:{g:'특수형',mana:80,def:7,skill:'긴급 구호',fx:[{t:'heal',who:'low',n:1,k:3}],cond:{k:'lowhp',v:.3,x:1.6}},
 // 바람
 시온:{g:'초반강세형',mana:100,def:40,skill:'바람의 성벽',fx:[{t:'shield',who:'adj',pct:.14,sec:6}]},
 키오:{g:'일반형',mana:90,def:12,skill:'태엽 지뢰',fx:[{t:'hit',who:'area',r:1.2,k:2.6,stun:.8}]},
 리에:{g:'대기만성형',mana:100,def:6,skill:'회오리',fx:[{t:'hit',who:'area',r:1.5,k:2.4,slow:[.3,2]}]},
 아르:{g:'대기만성형',mana:110,def:25,skill:'창공 낙하',fx:[{t:'hit',who:'lane',k:3.4}]},
 세린:{g:'일반형',mana:90,def:7,skill:'맑은 종소리',fx:[{t:'heal',who:'all',k:.8},{t:'buff',who:'all',s:'D',v:.12,sec:4}]},
 루안:{g:'일반형',mana:70,def:5,skill:'약점 포착',fx:[{t:'hit',who:'front',k:3.5,mark:4}]},
 제트:{g:'초반강세형',mana:80,def:19,skill:'돌풍 난타',fx:[{t:'hit',who:'front',k:.65,times:5}]},
 니코:{g:'특수형',mana:110,def:6,skill:'즉흥 피날레',fx:[{t:'hit',who:'area',r:1.6,k:2},{t:'buff',who:'near',s:'S',v:.12,sec:5}],cond:{k:'trait',v:'밴드부',n:2,x:1.4}},
 카이:{g:'성급특화형',mana:80,def:8,skill:'순풍의 일격',fx:[{t:'hit',who:'front',k:4}]},
 엘라:{g:'일반형',mana:90,def:12,skill:'속사 포탑',fx:[{t:'dev',k:.9,sec:6}]}
};

/* 설명 문구 생성 */
const KIT_WHO={front:'앞쪽 적 1명',lane:'같은 열 뒤쪽 3타일까지의 적 모두',area:'대상 주변',self:'본인',adj:'본인과 상하좌우 아군',near:'2.5타일 안 아군',all:'아군 전체'};
function kitDesc(n){
 const k=KITS[n],p=v=>Math.round(v*100)+'%';
 const ally=f=>f.who=='low'?`체력이 낮은 아군 ${f.n}명`:KIT_WHO[f.who];
 const s=k.fx.map(f=>{
  if(f.t=='hit'){
   const who=f.who=='area'?`대상 주변 ${f.r}타일의 적`:f.who=='self'?`본인 주변 ${f.r}타일의 적`:f.who=='many'?`가까운 적 ${f.n}명`:KIT_WHO[f.who];
   const x=[];if(f.luck)x.push(`${p(f.luck[0])} 확률로 ${p(f.luck[1])}`);if(f.burn)x.push(`화상 ${f.burn}초`);if(f.stun)x.push(`기절 ${f.stun}초`);if(f.slow)x.push(`이동속도 -${p(f.slow[0])} ${f.slow[1]}초`);if(f.mark)x.push(`표식 ${f.mark}초(받는 피해 +10%)`);
   return `${who}에게 공격력 ${p(f.k)} 피해${f.times?` ${f.times}회`:''}${x.length?` (${x.join(', ')})`:''}`}
  if(f.t=='dev')return `${f.sec}초간 장치가 1초마다 앞쪽 적에게 공격력 ${p(f.k)} 피해`;
  if(f.t=='heal')return `${ally(f)} 회복 (${f.pct?'최대체력 '+p(f.pct):'회복력 '+p(f.k)})`;
  if(f.t=='shield')return `${ally(f)}에게 최대체력 ${p(f.pct)} 보호막 ${f.sec}초`;
  if(f.t=='buff')return `${ally(f)} ${({A:'공격력 +',S:'공격속도 +',D:'받는 피해 -'})[f.s]}${p(f.v)} ${f.sec}초`;
  if(f.t=='mana')return `${ally(f)} 마나 +${f.v}`+(f.who=='all'||f.who=='near'?' (본인 제외)':'');
 });
 const c=k.cond;
 if(c)s.push(`조건: ${c.k=='solo'?'상하좌우에 아군이 없으면':c.k=='lowhp'?`대상 체력이 ${p(c.v)} 이하면`:`${c.v} 영웅 ${c.n}명 이상이면`} 효과 ${p(c.x)}`);
 return s.join(' · ')}
if(typeof module!=='undefined')module.exports={ENEMY_DEF,STATUS_FOES,COMBO,KIT_RULE,GROWTH,KITS,kitDesc};
