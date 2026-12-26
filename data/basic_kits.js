/* v34: 일반 병종 4종(1코스트 기본 아카데미 병사)의 v33 키트 규격 — 성장 유형 · 마나 · 방어력 · 액티브 스킬.
 * data/hero_kits.js(영웅 40명, 불변) 로드 직후 KITS에 4종만 추가한다. 수치는 v33 임시값 규칙을 따른다. */
if (typeof KITS === 'object') Object.assign(KITS, {
 불검병: {g: '일반형', mana: 70, def: 10, skill: '불꽃 검격', fx: [{t: 'hit', who: 'front', k: 2.0, burn: 2}]},
 물창병: {g: '일반형', mana: 70, def: 12, skill: '밀물 찌르기', fx: [{t: 'hit', who: 'lane', k: 1.8}]},
 땅방패병: {g: '일반형', mana: 80, def: 16, skill: '철벽 방패', fx: [{t: 'shield', who: 'self', pct: .15, sec: 4}]},
 바람궁병: {g: '일반형', mana: 60, def: 5, skill: '연속 사격', fx: [{t: 'hit', who: 'front', k: 1.6, times: 2}]}
});
