/* v35: 일반 병종 16종(4직업 × 4속성 — 검병/방패병/궁수/사제, 각 불·물·땅·바람)의 v33 키트 규격 — 성장 유형 · 마나 · 방어력 · 액티브 스킬.
 * data/hero_kits.js(영웅 40명, 불변) 로드 직후 KITS에 16종만 추가한다(basic_kits.js). 수치는 v33 임시값 규칙을 따른 초안이다.
 *  - 검병(전사): 공격형 · def 9~11 · 마나 70 · 앞 1명 강타 + 속성 효과(불=화상, 물=감속, 땅=기절, 바람=추가타)
 *  - 방패병(수호자): 탱커형 · def 15~17 · 마나 80 · 본인 보호막 + 속성 효과(불=화상/반격, 물=감속, 땅=두꺼운 보호막, 바람=피해감소)
 *  - 궁수(사수): 원거리형 · def 5~6 · 마나 60 · 연사/관통/속성 디버프
 *  - 사제(지원가): heal 태그 필수 · def 8~10 · 마나 70 · 체력 비율이 가장 낮은 아군 회복 + 속성 보조(불=공격력, 물=대량 회복, 땅=보호막, 바람=공격속도)
 */
if (typeof KITS === 'object') Object.assign(KITS, {
 // ---- 검병 (전사) ----
 불검병: {g: '일반형', mana: 70, def: 10, skill: '불꽃 검격', fx: [{t: 'hit', who: 'front', k: 2.0, burn: 2}]},
 물검병: {g: '일반형', mana: 70, def: 10, skill: '청류 베기', fx: [{t: 'hit', who: 'front', k: 2.0, slow: [.3, 2]}]},
 땅검병: {g: '일반형', mana: 70, def: 11, skill: '대지 강타', fx: [{t: 'hit', who: 'front', k: 1.9, stun: 1.2}]},
 바람검병: {g: '일반형', mana: 70, def: 9, skill: '질풍 연격', fx: [{t: 'hit', who: 'front', k: 1.4, times: 2}]},
 // ---- 방패병 (수호자) ----
 불방패병: {g: '일반형', mana: 80, def: 16, skill: '불타는 방패', fx: [{t: 'shield', who: 'self', pct: .14, sec: 4}, {t: 'hit', who: 'self', r: 1.3, k: .8, burn: 2}]},
 물방패병: {g: '일반형', mana: 80, def: 15, skill: '밀물 방벽', fx: [{t: 'shield', who: 'self', pct: .15, sec: 4}, {t: 'hit', who: 'self', r: 1.4, k: .6, slow: [.3, 2]}]},
 땅방패병: {g: '일반형', mana: 80, def: 16, skill: '철벽 방패', fx: [{t: 'shield', who: 'self', pct: .15, sec: 4}]},
 바람방패병: {g: '일반형', mana: 80, def: 15, skill: '바람 장막', fx: [{t: 'shield', who: 'self', pct: .12, sec: 4}, {t: 'buff', who: 'self', s: 'D', v: .2, sec: 4}]},
 // ---- 궁수 (사수) ----
 불궁병: {g: '일반형', mana: 60, def: 5, skill: '화염 화살', fx: [{t: 'hit', who: 'front', k: 1.8, burn: 2}]},
 물궁병: {g: '일반형', mana: 60, def: 6, skill: '빙결 화살', fx: [{t: 'hit', who: 'front', k: 1.6, slow: [.35, 2]}]},
 땅궁병: {g: '일반형', mana: 60, def: 6, skill: '관통 화살', fx: [{t: 'hit', who: 'lane', k: 1.5}]},
 바람궁병: {g: '일반형', mana: 60, def: 5, skill: '연속 사격', fx: [{t: 'hit', who: 'front', k: 1.6, times: 2}]},
 // ---- 사제 / 힐러 (지원가 · heal 태그) ----
 불사제: {g: '일반형', mana: 70, def: 8, heal: 1, skill: '불씨의 기도', fx: [{t: 'heal', who: 'low', n: 1, k: 1.6}, {t: 'buff', who: 'near', s: 'A', v: .12, sec: 4}]},
 물사제: {g: '일반형', mana: 70, def: 9, heal: 1, skill: '성수의 물결', fx: [{t: 'heal', who: 'low', n: 1, k: 2.4}]},
 땅사제: {g: '일반형', mana: 70, def: 10, heal: 1, skill: '대지의 축복', fx: [{t: 'heal', who: 'low', n: 1, k: 1.4}, {t: 'shield', who: 'low', n: 1, pct: .12, sec: 4}]},
 바람사제: {g: '일반형', mana: 70, def: 8, heal: 1, skill: '바람의 찬가', fx: [{t: 'heal', who: 'low', n: 1, k: 1.4}, {t: 'buff', who: 'near', s: 'S', v: .15, sec: 4}]}
});
