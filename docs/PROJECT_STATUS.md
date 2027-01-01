# 디펜스 아카데미 — 프로젝트 공통 현황판 (PROJECT_STATUS.md)

> **제미나이 · 지피티 · 클로드 공용 마스터 문서 (3사 AI 공용 허브)**
> 이 문서 하나만 먼저 읽으면 현재 버전·확보 에셋·남은 할 일·핵심 규칙이 전부 파악됩니다.
> 마지막 갱신: **2027-01-01** · 갱신자: 피클(v45 유지 + HD-2D 광장 파일럿 `?world=hd2d` 배포 — Three.js r188 · 새 그림 0장 · 기본 접속 v45 그대로·`?world=v42` 롤백 유지)
>
> **이 문서의 사본 2곳 (같은 내용):**
> - Google Drive 공용 허브 루트: `디펜스 아카데미 허브 / 00_PROJECT_STATUS.md`
> - GitHub 미러: https://github.com/yoonzzi-hi/defense-academy/blob/main/docs/PROJECT_STATUS.md

---

## ✨ HD-2D 광장 파일럿 `?world=hd2d` (2027-01-01) — **배포 완료 · 기본 접속은 v45 그대로, `?world=hd2d` 일 때만 Three.js HD-2D**

| 항목 | 내용 |
|---|---|
| 상태 | **배포 완료** — GitHub Pages `main` 반영 (코드 커밋 `03937a4`, Pages 빌드 `built`·커밋 `03937a4`) · 직전 `1f47bbd` |
| 라이브 | 기본(2D v45): https://yoonzzi-hi.github.io/defense-academy/ · HD-2D 파일럿: https://yoonzzi-hi.github.io/defense-academy/?world=hd2d · 디버그 HUD: `?world=hd2d&debug=1` · 낮: `?world=hd2d&time=day` · 롤백: `?world=v42` |
| 설계 근거 | 클로드 턴 22 HD-2D 상의 `downloads/defense-academy/hd2d-consult/claude_turn22_hd2d.md` 추천 1번(C안 1단계 광장 파일럿) · 윤찌 님 확정 |
| 검증 | `downloads/defense-academy/hd2d-pilot/verify_hd2d.py` — **로컬 PASS 22/22 · FAIL 0 · 콘솔 에러 0 · HTTP 404 0** (`hd2d_results.json`) |
| 라이브 검증 | `downloads/defense-academy/hd2d-pilot/live_check_hd2d.py` — **PASS 7/7 · FAIL 0** · 라이브 12파일 sha256 로컬 일치 · 콘솔 0 · 404 0 (`live_check_hd2d_results.json` · `hd2d_live_*.png`) |
| 신설 파일 | `vendor/three_da_r188.min.js` **553,000 B · gzip 137,518 B**(라이브 gzip 전송 139,603 B) + `vendor/three_da_r188.LICENSE.txt`(MIT) · `data/hd2d_config.js` 5,398 B(gzip 2,297 B) · `hub_render3d.js` 41,918 B(gzip 13,555 B) · `assets/world_v44/heroes40_rig8_C_4032.webp` 444,570 B |
| 수정 파일 | `hub_world.js` (+207/−9 → 149,243 B — HD 렌더 경로 분기·오버레이·project/pick) · `index.html` (+5/−1 → 1,768,899 B — `?world=hd2d` 일 때만 3D 3파일 동적 로드) · `scene_manager.js`·`data/hub_world_data.js`·`world_assets.json`·`hub_v41.js` **변경 0** |
| 무수정 | 전투 화면 · 기숙사 내부 · `data/hero_kits.js`·`data/basic_kits.js` · `sfx/` · `assets/world_v43/` · `assets/world_v44/heroes40_rig8_C.webp`·`ground_world.webp` · 새 그림 **0장**(이미지 생성 0) |
| 추가 다운로드 | 기본 v45 접속 시 HD-2D 파일 요청 **0건·0바이트** · `?world=hd2d` 시 JS 3파일 gzip 합계 **155,597 B**(로컬 gzip 153,370 B, ≤500KB) + 아틀라스 재배열본 444,570 B(이미지) |

### HD-2D 파일럿에서 만든 것 (클로드 턴 22 §3-2·§3-3 값)

1. **좌표·카메라** — 1m=월드 48px · `X=x/48` · `Z=y/48/sin40°` · 세운 판 높이 `h/48/cos40°` · 내려보는 각 40° · 시야각 22° · 카메라 거리 38.6m(넓게 보기 ÷0.85). 지면은 기존 `ground_world.webp`(3200×2000) 그대로, 그 바깥은 어두운 숲 바닥 판+안개로 빈 느낌 완화.
2. **영웅 아틀라스 무손실 재배열** — `heroes40_rig8_C.webp`(896×8960) → **`heroes40_rig8_C_4032.webp`(4032×2016·36열×18행·112px)** 로컬 Pillow lossless WebP 재배열(`idx=row*8+col → (idx%36, idx//36)`). 640칸 RGBA **완전 일치(불일치 0)** · 빈 8칸 알파 0 · 원본은 그대로. WebGL2 `MAX_TEXTURE_SIZE ≤ 4096` 안전.
3. **렌더러 `hub_render3d.js`** — `init/draw/project/pick/resize/dispose`. 아래 새 WebGL 캔버스(`#worldCanvas3d`)에 바닥·건물/나무/소품 빌보드(같은 줄 겹침 미세 깊이 오프셋)·지휘관(정지본/C안 8F 걷기)·NPC·영웅(정지 아틀라스/8F 리깅)·접지 그림자. 위 기존 `worldCanvas`(투명)에 포탈 링·이름표·말풍선·힌트·미니맵·HUD 를 `project(x, y, 높이)` 로 투영해 그린다. 재질: 배경 `LinearFilter`·캐릭터 `NearestFilter`·`alphaTest 0.5` · 배경 원래색 ×0.55(황혼)·캐릭터 ×0.85(얼굴 어두움 방지).
4. **빛** — 기본 **황혼(dusk)** + **낮(day)** 전환 버튼(HUD `☀️ 낮/🌙 황혼`, `?time=day` 지원). 해 `#FFAE72` 세기 1.15 · 그림자 맵 **1024**(유일한 실시간 그림자·지면만 받음) · 하늘빛 푸른 보라 0.58 · 등불은 지휘관과 가까운 **4개만** `#FFB060` 거리 7m **그림자 없음** + 가산 글로우 빌보드.
5. **후처리** — 내부 해상도 최대 **1280×720** · `BokehPass` 미사용 **커스텀 깊이 기반 DOF**(지휘관 앞뒤 3.2m 또렷 · 12탭) · Bloom(문턱 0.72 · 세기 0.38) · 안개(지휘관보다 6m 뒤부터).
6. **시야 가림** — 2D 원본 좌표는 그대로 두고, HD 렌더 층에서 카메라·지휘관 사이에 들어온 `fadeWhenBehind` 오브젝트(남쪽 벚나무 2그루 포함)를 화면 겹침 판정으로 0.30까지 부드럽게 반투명화.
7. **디버그·자동 품질** — `?world=hd2d&debug=1` 에서 미니맵 아래 좌측에 `FPS avg/cur · p95 ms · GPU renderer · 내부 해상도 · draw calls · 품질 단계 · 효과 S/D/B/F/L` 표시(기존 `#dbgPanel` 숨김). 첫 3초 측정 후 느리면 **DOF → Bloom → Shadow** 순으로 끄고 HUD 에 표시. `shadow=0&dof=0&bloom=0&fog=0&lights=0` 각각 개별 토글, `q=high` 로 자동 조절 고정.
8. **자동 2D 폴백** — WebGL 초기화 실패·컨텍스트 손실 시 예외 없이 기존 2D 렌더러로 자동 복귀(검증 L14·L15 PASS).
9. **최소 수정 3곳** — `hub_world.js`: ① `render()` → 장면(`render2D`/`hdRender`)·오버레이 분리 ② 이름표·말풍선 위치 `project(x,y,높이)` ③ `onTap()` 좌표 `pick(화면x, 화면y)`. 충돌·A*·포탈·대화·저장 불변.

### HD-2D 파일럿 검증 요약 (`verify_hd2d.py` — PASS 22/22 · FAIL 0)
- 정적 V01~V05: vendor gzip 137,518 B·JS 추가 합계 gzip ≤500KB · MIT 라이선스 유지 · 기존 에셋·전투 파일 무수정 · 아틀라스 4032 무손실(불일치 0) · 비교 이미지 `hd2d_pilot_vs_v45.png`
- 회귀 L01~L02: 기본 v45 (Three/HD 파일 요청 **0건** · 106 오브젝트 · 리깅 896×8960 · 콘솔 0 · 404 0) · `?world=v42` 롤백(타이틀→광장 6포탈)
- HD 런타임 L03~L09: 광장(황혼) · 본관 앞 · 낮 전환 버튼·`?time=day` · `debug=1` HUD · 영웅 10~14·NPC 2 표시·이름표 `project` 정렬 · **탭 이동 오차** 왕복 `project↔pick` 0.00px · A* 경로 끝 0.00px · 도착 4.29px(≤16px) · 발터 탭→대화 모달 · 영웅 말풍선 오버레이
- 모바일 L09~L10: 가로 915×412(내부 915×412·버튼 한 줄·가로 넘침 0) · 세로 412×915 `#rot` 회전 안내
- 효과 L11~L13: 개별 토글 5종 모두 해당 플래그만 false · 전체 off `-----` · 자동 품질 `SDBFL→S-BFL→S--FL→---FL` 순서 확인
- 폴백 L14~L15: WebGL 차단 시 2D 렌더 지속 · `webglcontextlost` 후 2D 자동 복귀
- 캡처(`downloads/defense-academy/hd2d-pilot/`): `hd2d_pilot_vs_v45.png`(v45·황혼 광장·본관 앞·낮 4단) · `hd2d_plaza_dusk.png` · `hd2d_mainhall_front.png` · `hd2d_day_toggle.png` · `hd2d_debug_hud_day.png` · `hd2d_talk_hero_bubble.png` · `hd2d_mobile_915x412_debug.png` · `hd2d_mobile_portrait_rot.png` · `hd2d_effects_all_off.png` · `hd2d_auto_quality_after.png` · `hd2d_fallback_2d.png` · `hd2d_contextlost_fallback_2d.png` · `v45_hub_regression.png` · `v42_rollback.png`

### HD-2D 파일럿 한계 · 남은 이슈
- **폰 실기기 미검증(최종 합격 판정 대기)** — 헤드리스 SwiftShader 측정(FPS 10~16 · p95 180~650ms)은 실기기 폰 성능 근거가 아니다. 윤찌 님 안드로이드 폰 크롬에서 `?world=hd2d&debug=1` 을 열어 광장을 한 바퀴 돌고 HUD(FPS·p95·GPU·품질)가 보이는 캡처를 받아야 1단계 합격 여부를 정한다. 자동 품질이 느린 기기에서 DOF→Bloom→Shadow 순으로 끈다.
- **추가 다운로드 총량** — JS 3파일 gzip 155,597 B(≤500KB) + 아틀라스 재배열본 444,570 B(이미지, webp 재압축 불가) = 약 600KB. 기본 v45 접속은 0바이트 추가.
- **벚나무 가림** — 남쪽 벚나무 2그루는 HD 층에서 지휘관을 가리면 0.30 반투명(2D 좌표 불변). 시작 위치에서는 두 그루가 지휘관 몸통을 완전히 덮지 않아 페이드가 약하게 시작된다(이동 시 적용 확인).
- **가로등 기울기** — 시야각 22°에서도 화면 양옆 가로등이 가장자리에서 살짝 기운다(미조치, 최소 조치 단계).
- **외곽 빈 공간** — 어두운 자연색 숲 바닥 판+안개로 완화했고 외곽 숲 그림은 0장(필요 시 4단계 선택 1장).
- **건물은 아직 평면 판** — 계단 단차·옆면 입체는 클로드 계획 3단계 과제. 먼지·반딧불·물 반짝임은 4단계 과제.
- 이름표·말풍선은 기존 2D 캔버스 오버레이를 `project` 로 투영해 그대로 재사용하므로 화면 가장자리에서는 2D 와 같은 방식으로 잘릴 수 있다.

---

## ✅ v45 (2027-01-01) — **배포 완료 · 선명한 체력·마력 게이지 + 속성별 큰 스킬 이펙트/마법진·스킬 배너 + 하단 자동/수동 스킬 바**

| 항목 | 내용 |
|---|---|
| 상태 | **배포 완료** — GitHub Pages `main` 반영 (코드 커밋 `b57273e`, Pages 빌드 `built`·커밋 `b57273e`) · 직전 `481cdaf`(v44 docs) |
| 라이브 | https://yoonzzi-hi.github.io/defense-academy/?v=45 (일반 접속도 v45) · 롤백/비교 `?v=45&world=v42` (기존 v42 광장 rev4) · 디버그 `?v=45&debug=1` |
| 검증 | `downloads/defense-academy/v45-deploy-qa/scripts/verify_v45.py` — **로컬 PASS 32/32 · FAIL 0 · 콘솔 에러 0 · HTTP 404 0** (`verify_v45_results.json`, `verify_run.log`) |
| 라이브 검증 | `live_check_v45.py` — **PASS 11/11 · FAIL 0** · 코어 9파일 sha256 로컬 일치(index.html 1,768,298 B `b959965b4a68`·hub_v41.js·hub_world.js·scene_manager.js·data/hub_world_data.js·data/hub_data.js·world_assets.json·data/hero_kits.js·data/basic_kits.js) · 콘솔 0 · 404 0 (`live_check_v45_results.json` · `v45_live_battle.png` · `v45_live_world.png`) |
| 수정 파일 | `index.html` **1종만** (+116 / −20행 · 1,768,298 B). `data/hero_kits.js`·`data/basic_kits.js`·`KITS`·`KIT_RULE`·`sfx_map.json`·에셋 **변경 0**(밸런스 수치 불변 · 생성 이미지 0장) |
| 회귀 | v44 허브 월드(에셋 38/38 · 지면 3200×2000 · C안 리깅 896×8960 · 영웅 10~14 · 오브젝트 106 · 미니맵 320×200/960×600 · 실습교관 복습 모달 닫기→월드 · 월드↔타이틀 왕복) · `?world=v42` 롤백 광장(6포탈) · 1-1 튜토리얼 스킬 바 숨김 — 전부 PASS |

### v45에서 통합한 것

1. **머리 위 체력·마력 게이지 확대** — 기존 20×2.5px HP / 20×1.7px MP → **영웅 폭 26px(테두리 포함 27.5px) · HP 3.4px · 구분선 0.6px · MP 3.0px**, 일반병은 폭 23px · HP 3.1 · MP 2.7px(캔버스 논리 좌표 440×332 · 백킹 ×2). 진한 반투명 프레임(영웅 금빛 `rgba(245,213,122,.82)` 테두리 · 일반병 은청 테두리), HP `#7ee06a`(+상단 하이라이트), MP **충전 중 `#2f8fff`→`#70dcff` 그라디언트**, **100% 만충 시 `#49c9ff`→`#fff3a8` + 황금 테두리(#ffe27a)·시안 글로우 펄스(약 0.8초 주기) + 오른쪽 위 별 반짝임**. 별표(★)는 프레임 위로, 상태이상(화상·둔화·기절)·장치 아이콘은 프레임 오른쪽 바깥으로 재배치해 겹침 0. 영웅/일반병 모두 표시.
2. **스킬 발동 연출 (시전 마법진 · 글로우 팝 · 속성별 큰 이펙트)** — `cast()` 시 발밑에 **속성색 확장 마법진**(불 `#ff6b3d` / 물 `#45b6ff` / 땅 `#9be05a`·`#f2e08a` / 바람 `#7ef0d8`·`#d9fff5`, 560ms · 외곽 링 + 내곽 링 + 회전 룬 틱 6개 + 초반 섬광, 아이소 축척 0.55)과 유닛 **글로우 팝 300ms**. `kitBurst`/`kitGlow` 지속 280ms → **430~540ms**, 크기 **약 1.45~1.55배**로 확대하고 타입별로 차별화 — `area`: magic_explosion ×1.5(최대 540ms) + 바닥 ground_shockwave 추가, `self`: ground_shockwave ×1.55 + hit_spark, `front`: 시전자·대상 중간에 slash_arc(88) + hit_spark(70), `lane`: beam_muzzle_flash(78), `many`: hit_spark(62) 순차(22ms 간격), `heal`/`shield`/`buff`/`mana`/`dev`: kitGlow 70~80px + 대상 발밑 링(dev는 시전자 링). `fxDraw` 프레임 간격을 `dur/4`로 일반화(기본 280ms는 기존 70ms/프레임 그대로). 기존 `VFX` 스트립(`assets/vfx_atlas_AB.webp`)만 사용.
3. **영웅 스킬 이름 배너** — 영웅(`!u.basic`)이 스킬을 쓸 때만 `#cvw` 상단 중앙에 컴팩트한 알약 배너 스택(최대 3개 · 1.25초 후 0.3초 페이드 · 슬라이드 인). **도트 얼굴 아이콘**(`HA` 아틀라스 셀의 56×56 얼굴 크롭, 22px 원형) + **영웅명 · [스킬명]**, 속성색 테두리·글로우, 기존 다크-네이비/골드 톤. 기존 `say()` 머리 위 텍스트는 유지(게이지 위로 `Y-50`, 8.5px로 살짝 키움). 1-1 튜토리얼(`TUT.on`) 중에는 표시하지 않음.
4. **하단 실시간 스킬 바 + 자동/수동 토글** — 전투 중(`phase==='fight'`, 튜토리얼·허브 제외)에만 `#side` 컬럼의 `#scroll`(상점) 아래·`#bar`(전투 버튼) 위에 표시. **`⚡ 자동` / `🎯 수동` 세그먼트 토글** — 기본 **자동**, `localStorage` 키 **`da_skill_auto_v45`**('1' 자동 / '0' 수동, reload 후 유지). 슬롯은 배치된 **영웅(!basic)만**, 도트 얼굴 32px 원형 크롭 + 속성색 테두리 + 하단 충전 게이지(`scaleX`), 46px(모바일 가로 42px), 사망 시 흐림·축소, 만충(`full`, 시안 펄스) / 발동 가능(`ready`, 황금 테두리·바운스) / 마나 부족 탭 시 `deny` 흔들림, 8명 이상이면 슬롯 줄 가로 스크롤(`overflow-x:auto`). **AUTO**: 기존처럼 `mp>=mana && kitReady`면 자동 발동(`kitTick`에 `skillAuto` 게이트 1곳). **MANUAL**: 만충 상태로 반짝이며 대기 → 슬롯 탭(또는 **전장의 해당 영웅 직접 탭**, 10px 이내) 시 즉시 `cast()`; 대상이 없으면 `대상 없음` 피드백. AUTO 중에도 만충 슬롯 탭 발동 가능(같은 `skillTap`).
5. **효과음 확인** — `cast()`의 `DA_SFX.playUnit(u.n,'skill')`이 `sfx/sfx_map.json`의 skill 블록(시전 `skill_cast` + 속성별 `skill_fire_burst`/`skill_water_wave`/`skill_earth_quake`/`skill_wind_tempest`/`skill_shield_wall`·`skill_heal_aura`·`skill_buff`·`skill_dev_turret` 등)을 이미 호출 — **누락 0**(56/56유닛 skill 블록 보유, 미오·물사제는 `heal_tick`) → 추가 연결 없음. 테스트 훅 `window.__v45`(skillAuto·setSkillAuto·cast·skillTap·slots·banners·rects) 추가.
6. **버전** — `index.html` 로더 `?v=45`(`hub_v41.js?v=45`, data·scene_manager·hub_world `?v=45`). `hub_world.js` 내부의 v44 에셋 쿼리 `?v=44`는 내용이 바뀌지 않은 v44 에셋 그대로라 유지. `?world=v42` 롤백 경로 그대로.

### v45 검증 요약 (`verify_v45.py` — PASS 32/32 · FAIL 0)
- 정적 S01~S07: `?v=45` 캐시 버스터·롤백 경로 · `index.html`만 수정(밸런스 데이터·에셋 diff 0) · 인라인 스크립트 구문 OK · v45 코드 마커(스킬 바/토글/배너/마법진/게이지 수치·색) · `KIT_RULE` 불변(manaPerSec 8·startMana 0·영웅 40+병종 16) · sfx_map 56유닛 skill 블록·속성 5종 효과음 · diff 내 금지 문자열 0
- 런타임 B~C (데스크톱 1280×720 · 무한모드 라운드 4 · 25적 · 루크·루비·미레아·브란 + 일반병 불검병을 게임 함수 `buy()`/`place()`로 실제 배치, QA용으로 gold=500·round만 지정):
  - **마나 0%** 시작 1.6/90(MP 바 파랑 픽셀 0 · HP 초록 0.89) → **4초 후 33.7**(파랑 ~0.4 · 슬롯 `data-mp` 일치) → **13.8초 전원 만충**(브란 MP 바 황금 픽셀 최대 0.64·파랑 최소 <0.2, 펄스 확인)
  - **AUTO**: 11.2초 브란 자동 발동 — 배너 `브란·전장의 북소리` · castRings 5 · 글로우 1 · vfx `ground_shockwave` 500ms/80px·`heal_notes` 500ms/70px · 슬롯 mp 0 → 스킬 바 4영웅 슬롯(일반병 제외)·데스크톱 무겹침 · 전투 종료(pick) 후 스킬 바 숨김
  - **MANUAL**: 토글 클릭 → `da_skill_auto_v45='0'` · reload 후 유지 · 만충 13.7초 뒤 2.5초 대기 동안 자동 발동 **0건** · 하단 슬롯 클릭 → casts +1 · mp ≤1.5(0으로 리셋) · 배너/마법진/큰 이펙트 · 마나 부족 슬롯 클릭 → `deny`(발동 0) · **전장 영웅 직접 탭** → 발동 성공(루비)
- 런타임 M (모바일 가로 915×412 · 라운드 3 · 터치 컨텍스트): 스킬 바 **[488,243,909,300]** = 상점 스크롤(4~241) 아래·전투 버튼(302~408) 위, 캔버스 `#cvw`(45..444 × 40..312, 높이 272 그대로)와 겹침 0, 문서 가로/세로 스크롤 없음, 슬롯 42px, 배너 [180,44,308,70] 캔버스 안·일시정지/시너지 칩과 비겹침, 수동 토글 + 슬롯 터치 탭 발동 성공(미레아)
- 허브 회귀 H·W: 기본 `?v=45` → v44 월드 정상 · 미니맵 확대/닫기 · 실습교관 `시나리오 복습` 모달 닫기 → 월드(930,1670) · 월드↔타이틀 왕복 · `?world=v42` 롤백 광장(6포탈) · 콘솔 에러 0 · 404 0
- 추가 프로브(별도 스크립트, 결과 기록): 8영웅 배치 시 슬롯 가로 스크롤(데스크톱 398>267 · 모바일 366>358)·문서 스크롤 0 · 1-1 튜토리얼(TUT.on, phase fight) 중 스킬 바 숨김
- 캡처(`downloads/defense-academy/v45-deploy-qa/`): `v45_battle_auto_desktop.png`(1280×720) · `v45_battle_manual_ready.png`(1280×720) · `v45_battle_mobile_915x412.png`(915×412) · `v45_skill_cast_fx.gif`(495×373 · 16프레임 · 1,979,240 B ≤3.5MB) · `v45_hub_regression.png`(1280×720)

### v45 라이브 검증 (2027-01-01, `live_check_v45.py` — PASS 11/11 · FAIL 0)
- L01 라이브 코어 9파일 sha256 로컬 일치(index.html `b959965b4a68` · 1,768,298 B) + v45 로더(스킬 바 DOM·`da_skill_auto_v45` 포함) · L02 `?v=45` v44 월드(에셋 38/38 · 지면 3200×2000 · 리깅 896×8960 · 영웅 11 · 오브젝트 106) · L02b 복습 모달 닫기→월드 · L04 라이브 전투 AUTO 자동 발동·배너·마법진·슬롯 4 · L05 MANUAL 전환(`'0'`)·만충 1.8초 대기 자동 발동 0 · L06 슬롯 클릭 수동 발동·mp 0·배너 `루크·홍염 가르기` · L08 `?world=v42` 롤백 · L09 콘솔 0·404 0 · L10 캡처 `v45_live_battle.png`·`v45_live_world.png`

### v45 한계 · 미결
- **폰 실기기 미검증** — FPS·터치·캡처는 전부 headless Chromium(소프트웨어 렌더링). 슬롯 터치 탭·전장 탭은 Playwright 마우스/터치 이벤트로만 확인.
- 검증 구동은 무한모드 라운드 4(또는 3)에서 `gold=500`·`hand` 지정으로 빠르게 영웅을 배치했다(제품 코드·밸런스 수치 변경 0, `buy()`/`place()`/`start()`/`cast()` 게임 함수 그대로 사용).
- 모바일에서 무한모드 시작 토스트(`∞ 무한모드 시작! — 라운드 1`, 2.8초)가 스킬 바 위를 잠깐 덮는다(준비 화면에 3초 이상 머무르면 사라짐 — 캡처는 토스트가 사라진 뒤 촬영).
- MP 만충 펄스는 사인파라 연속 캡처 중 한 순간의 황금 픽셀 비율이 0.33~0.64로 변한다(0.9초 표본의 최대값으로 검증).
- 마법진·글로우 팝·게이지는 캔버스 절차적 드로잉(신규 이미지 0장). `front` 스킬의 slash_arc 방향은 시전자→대상 좌우만 반영(상하 구분 없음). 장치(dev)·일반병 스킬은 배너 없음(영웅만).

---

## ✅ v44 (2026-12-31) — **배포 완료 · C안 8F 지휘관·영웅 40명 리깅 + 새 광장·잔디·연못 지형 + 실월드 미니맵**

| 항목 | 내용 |
|---|---|
| 상태 | **배포 완료** — GitHub Pages `main` 반영 (코드 커밋 `1d953da`, Pages 빌드 `built`) · 직전 `8eb0bab`(v43b docs) |
| 라이브 | https://yoonzzi-hi.github.io/defense-academy/?v=44 (일반 접속도 v44) · 롤백/비교 `?v=44&world=v42` (기존 v42 광장 rev4) · 디버그 `?v=44&debug=1` |
| 검증 | `downloads/defense-academy/v44-deploy-qa/verify_v44.py` — **로컬 PASS 37/37 · FAIL 0 · 콘솔 에러 0 · HTTP 404 0** (`verify_v44_results.json`, `verify_run.log`) |
| 라이브 검증 | `live_check_v44.py` — **PASS 11/11 · FAIL 0** · 코어 7파일 + `assets/world_v43/` 35 + `assets/world_v44/` 8 = 43파일 HTTP 200 + sha256 로컬 일치 · 콘솔 0 · 404 0 (`live_check_v44_results.json` · `v44_live_plaza.png` · `v44_live_hero_talk.png`) |
| 새 파일 | `assets/world_v44/` **8파일 1,531,722 B (1.46 MiB)** — `ground_world.webp` 993,102 · `heroes40_rig8_C.webp` 437,916 · `cmd_rig8_C_sw_strip.webp` 26,304 · `cmd_rig8_C_ne_strip.webp` 26,132 · `cmd_bare_sw.webp` 3,986 · `cmd_bare_ne.webp` 3,572 · `boulder_cluster.webp` 16,760 · `bush_hedge_long.webp` 23,950 · 합산 `assets/world_v43`(1,238,240 B) 포함 2,769,962 B |
| 수정 파일 | `hub_world.js`(139,054 B — bakeChunk 지면/AO·미니맵 베이스·drawChar/drawHero 리깅·CMD44·RIG·loadManifest 재베이크·APIs) · `data/hub_world_data.js`(37,359 B — v44·속도 120/150·자연물 5개) · `world_assets.json`(15,044 B — 38키·`?v=44`) · `scene_manager.js`(10,423 B — `peekPractice`·`onPracticeCancel`) · `hub_v41.js`(88,248 B · +6/−3 복습 모달 닫기 후크) · `index.html`(1,754,654 B · +3/−3 로더 `?v=44`·`hub_v41.js?v=44`) · 이 문서 |
| 회귀 | `1-1` 실전 튜토리얼 · 효과음 30종(단위 56 매핑) · 2장 적/웨이브 원문 · `?world=v42` 롤백 광장(6포탈·배경) · 포탈 5개 왕복 · 영웅 말걸기 대화 · 영웅 테스트 — 전부 PASS |

### v44에서 통합한 것

1. **C안(x=±3) 8F 맨손 지휘관** — 정지본 `cmd_bare_{sw,ne}.webp`(112×112 · 발끝 y=108) + 걷기 `cmd_rig8_C_{sw,ne}_strip.webp`(896×112 · 8프레임 · 70ms/컷 · 560ms 루프 · 120px/s · 발끝 y=108). `hub_world.js`의 `CMD44` 정의로 로드(표시 셀 96px=키 85.7px), SE=SW·NW=NE 좌우반전. `data/hub_data.js`의 v42 지휘관 정의는 `?world=v42` 롤백용으로 그대로 유지. 이동 속도 `speed 120 · boostSpeed 150`(기존 180/225).
2. **영웅 40명 C안 8F 파츠 리깅** — `heroes40_rig8_C.webp`(896×8960 = 8프레임×112 × 80행, 영웅 i의 SW=행 i×2·NE=행 i×2+1). 원본 `heroes40_game_atlas_v2.webp`에서 **자동 분류**: 아래 30행의 세로 투명 시임(좌우 부츠 틈) 검출 → **40명 전원 리깅형 / 폴백형 0명**(80뷰 모두 실제 틈 행 ≥60%). 발 x=±3(`−3·cos(2πk/8)` 반올림) · 발 y 앞뒤 원근 `[+2,+1,0,−2,−4,−3,−1,+1]`(오른발 4프레임 반대) · 매 프레임 동적 명도(먼 발 ×0.82·Z뒤 / 가까운 발 1.00·Z앞) · 몸통 바운스 2px · 머리 1프레임 지연 · 팔 세로 ±2·가로 ±1(몸통 중심 ±9px 바깥 마스크) · 1~2px 틈은 **캐릭터별 실제 외곽선색 자동 추출**(실루엣 경계 어두운 색 중앙값)로 메움. 동반 소품(노아 SW/NE의 소형 로봇 등)은 크로치 위 옆 조각이 다리와 이어져 있으면 통째로 그쪽 다리에 붙여 위·아래가 갈라지지 않게 처리. 폴백 코드 경로(`build_fallback_frame` — 부드러운 8F 바운스+머리 지연+미세 기울기+착지 스쿼시, 런타임 `RIG_FB`)는 구현·유지하되 이번 에셋에는 해당 영웅 없음. 용량: 256색 공통 팔레트(FASTOCTREE·무디더) 양자화 후 WebP lossless **437,916 B**(무손실 원본 2,671,190 B → 6.1배 경량 · 가시 픽셀 RGB MAE 5.68 · 알파 불일치 0).
3. **새 광장·잔디 + 지형 폴리싱 (생성 0장 · 로컬 Python 합성)** — `ground_world.webp` 3200×2000(q84, 993,102 B): ① 잔디 = `v44-revise/raw/raw_G5_grass_field.png` ×0.75(1152×768 최소오차 절단 롤) 타일 + 타일별 결정적 롤 오프셋 + 460/260px 저주파 톤 ±8%. ② 광장 = `v44-pilot/raw/raw01b_plaza_ground_pilot_retry.png` ×0.9(1382×922) → world (913,617), `build_plaza_revise.py` 로직 그대로(잔디 마스크 · 노란 햇빛 σ120 50% 감쇠 · 판석 줄눈 20% 완화 · 섬 잔디 Lab 통계 맞춤 · 알파 램프 8→56px ±24 노이즈) → 모자이크 중심이 분수 받침 (1600,1110)에 정렬. ③ 마당(모래)·정원(들풀) = 하드 엣지·테두리 선 제거, 노이즈 페더 마스크로 잔디에 융합(정원 들꽃 170송이·중앙 원형 판석). ④ 흙길 6구간(섬 바깥) = v43b 둥근 막대 길 제거 → `ground_dirt` 텍스처+노이즈 페더+가장자리 음영+**디딤돌 11개**(`stepping_stone_a/b`), 훈련장 안쪽 끝은 모래로 페이드. ⑤ 연못 = 파란 타원 제거 → `pond.webp`(660,820)+`reed_cluster` 3·`fern_flower_patch` 8·`boulder_cluster` 1(외 투영 그림자). ⑥ 외곽 = 평평한 숲 띠·회색 담장 선·동그란 캐노피(마당 침범) 제거 → 노이즈 경계의 어두운 숲 그라데이션(경계 96px 밖만). ⑦ 중앙 분수 회색 원·방사선 제거. ⑧ 접지 AO: 청크 굽기 시 건물 0.17·나무 0.16·담장 0.11·큰 소품 0.13 방사형 그라데이션을 지면에 굽고, 캐릭터 그림자 강화(rgba .42 + 외곽 .18).
4. **자연물 소품 5개 추가** — `boulder_cluster` 3(1210,600 · 1970,610 · 2880,1010) + `bush_hedge_long` 2(2450,1893 · 2230,1893) → 오브젝트 101→**106**(건물 7·담장 14·나무 32·소품 53). 기존 건물 7·나무 3·소품 35종은 전부 재사용(삭제 0), `world_assets.json` **38키**(v43 35키 `?v=44` + `ground_world`·`boulder_cluster`·`bush_hedge_long`).
5. **실월드 미니맵·확대 지도** — `buildMapBase()`가 `ground_world`를 축소 합성한 위에 실제 오브젝트 스프라이트(건물·나무·소품)를 월드 좌표 그대로 그려 베이스 생성(미니맵 320×200 · 확대 960×600). 오버레이는 벡터: 포탈 핀(잠금=회색·🔒) · 교직원·영웅 점 · 지휘관 화살표 · 현재 화면 사각형. **2중 라벨 제거**(확대 지도에서 구역명 9개만 1회, 건물 라벨 미표기). `loadManifest` 완료·`ground_world` 로드 시 지면 청크와 두 베이스를 실제 아트로 다시 굽는다(v43b는 이미지 로드 전 굽혀 폴백 단색이 남던 문제도 함께 해소).
6. **실습교관 '시나리오 복습' 모달만 닫으면 v42 훈련장 내부가 남던 버그 수정** — `scene_manager.js`에 `peekPractice`/`onPracticeCancel()` 추가, `hub_v41.js`의 복습 모달 사용자 닫기 경로(닫기 버튼·배경 클릭·ESC)에서 `practicePeekDismiss()` 호출 → 월드(훈련장 관문 앞 930,1668)로 복귀. 실제 연습 시작(`practice:go`)·영웅 테스트는 기존대로 동작(R07d·R07e·L05b PASS).
7. **버전** — 로더 `?v=44`, `world_assets.json`·`hub_world.js` 모든 요청 `?v=44`, `__v43.version = 'v44'`, `DA_WORLD_DATA.version = 'v44'`. `?world=v42` 롤백 경로는 v43 스크립트 자체를 로드하지 않는 기존 구조 그대로.

### v44 검증 요약 (`verify_v44.py` — PASS 37/37 · FAIL 0)
- 정적 S01~S09: 새 에셋 8종·규격(지면 3200×2000 · 리깅 896×8960 · 스트립 896×112 · 정지 112) · manifest 38키·v43 35키 종횡비/파일 정합 · world_data(v44·120/150·바위 3·덤불 2) · 금지 문자열 0 · 로더/롤백 경로 · 미니맵 실월드 베이스/라벨 1회 · bakeChunk 임시 도형 제거 · 리깅 리포트/시트 · 코어 최소 diff
- 런타임 R00~R26: 기본 진입 v44(에셋 38/38·지면·리깅·맵·걷기 스펙·오브젝트 106) · 신규/v43 에셋 HTTP 200 · 영웅 10~14 랜덤(기숙사 속성·혼합) · 5초 배회(전원 이동·리깅 animT) · 교직원 순찰 · 영웅 말걸기 · 발터/실습교관 모달 · **복습 모달 닫기→월드 복귀(닫기·ESC)** · 복습 시작/종료 · 영웅 테스트 왕복 · 포탈 5개 왕복 · 잠금 포탈 안내 · Y-sort/반투명 · 확대 지도 960×600 · 성능 · 롤백 v42 · 1-1 튜토리얼 · SFX 30 · 2장 · 모바일 915×412 · 세로 412×915 `#rot` · 캡처 · 콘솔/404 0
- 성능(헤드리스 Chromium): 데스크톱 1280×720 **59.0fps**(avg 16.94ms·p95 16.7ms·draw 74·chunks 9) · 모바일 915×412 **55.9fps**(draw 50·3초 걷기 dx 108)
- 캡처(`downloads/defense-academy/v44-deploy-qa/`): `v44_plaza_center_1280x720.png` · `v44_plaza_wide_1280x720.png` · `v44_pond_area_1280x720.png` · `v44_training_yard_1280x720.png` · `v44_world_minimap_expanded.png` · `v44_hero_dialogue_1280x720.png` · `v44_heroes40_rig_sheet.png`(3892×2338) · `v44_walk_c_cmd_vs_heroes.gif`(620×380 · 18프레임 · 80ms · **2,797,364 B** ≤3.5MB)
- 데이터: `hero_rig_report.json` — 영웅 40 · 뷰 80 · 리깅 80/폴백 0 · 구멍 0 · 경계 잘림 0 · 자동 검증 통과 76/80뷰(노아 SW/NE·포롱 SW/NE는 연결 성분 4 — 동반 로봇·물방울 조각) · 동반 소품 결합 7뷰(레온 SW·노아 SW/NE·네리스 SW/NE·세아 SW·아르 NE)

### v44 라이브 검증 (2026-12-31, `live_check_v44.py` — PASS 11/11 · FAIL 0)
- L01 코어 7파일 sha256 로컬 일치(라이브 `index.html` v44 로더 포함) · L02 `assets/world_v43/` 35 + `assets/world_v44/` 8 = **43파일 HTTP 200 + sha256 일치(2,769,962 B)** · L03 `?v=44` 월드(에셋 38/38 · 지면 3200×2000 · 리깅 896×8960 · 맵 320×200/960×600 · 걷기 스펙 120/8F/70ms · 영웅 13명 · 오브젝트 106) · L04 라이브 말걸기(리아) · L05 물 기숙사 왕복(960,865)+SFX 30 · **L05b 복습 모달 닫기→월드 복귀(930,1668)** · L06/L09 콘솔 0·404 0 · L07 `?v=44&world=v42` 롤백 · L08 `debug=1`·재접속 랜덤 세트 변경 · L10 라이브 캡처 2장(`v44_live_plaza.png` · `v44_live_hero_talk.png`)

### v44 한계 · 미결
- **폴백형 0명**: 자동 시임 검출에서 80뷰 전부 좌우 부츠 틈이 있어 40명 모두 리깅형으로 분류됐다(치마·로브로 잘라야 할 실루엣 없음). 폴백 생성기·런타임 경로는 코드로 남아 있으나 이번 에셋에는 적용 대상이 없다.
- 자동 리깅 흠: 미레아·포롱 등 옷자락·물방울이 다리와 이어져 함께 움직이며, 일부 프레임(F1/F5 착지 컷)에서 허리·옷자락에 1px 외곽선 틈 메움 선이 보인다(게임 표시 96px에서는 거의 안 보임 — 시트·GIF로 확인). 팔 스윙 마스크는 몸통 중심 ±9px 바깥 자동 추정이라 캐릭터별 해부학 검증은 아니다.
- 지휘관 이동 속도 180→120px/s(돌진 225→150)로 느려짐 — C안 스펙(70ms/컷 · 560ms 루프 · 120px/s)에 맞춘 값. 실기기에서 느리게 느껴지면 `data/hub_world_data.js`의 `player.speed/boostSpeed`만 조정하면 된다.
- 지면은 3200×2000 단일 WebP(약 25MB 디코드 메모리). 미니맵·확대 지도 베이스는 지면+오브젝트 스프라이트 1회 합성(에셋 로드 완료 시 재생성).
- FPS·캡처는 전부 headless Chromium(소프트웨어 렌더링) 측정 — **폰 실기기 미검증**. 걷기 리듬·속도감은 `v44_walk_c_cmd_vs_heroes.gif`로만 검수.
- 발터·실습교관은 기존 v41 스프라이트 유지(도트 통일 전, 미결). v43b `ground_*` 텍스처 6종은 manifest에 남아 로드되지만 지면 합성에는 미사용(삭제 금지 원칙). 광장 섬 왼쪽 위 노란 햇빛 잔여는 스펙(50% 감쇠) 그대로.

---

## ✅ v43b (2026-12-30) — **배포 완료 · 대형 스크롤 월드 최종 통합 (실아트 35종 + 영웅 40명 랜덤 배회·대화 + 교직원 순찰)**

| 항목 | 내용 |
|---|---|
| 상태 | **배포 완료** — GitHub Pages `main` 반영 (코드 커밋 `e45de70`, Pages 빌드 `built`) · 직전 `f79faae`(v42 docs) |
| 라이브 | https://yoonzzi-hi.github.io/defense-academy/?v=43 (또는 일반 접속 — v43b 월드가 바로 열림) · 롤백/비교 `?v=43&world=v42` (기존 v42 광장 rev4) · 디버그 `?v=43&debug=1` |
| 검증 | `downloads/defense-academy/v43b-deploy-qa/verify_v43b.py` — **로컬 PASS 33/33 · FAIL 0 · 콘솔 에러 0 · HTTP 404 0** (`verify_v43b_results.json`, 캡처 5장) |
| 라이브 검증 | `downloads/defense-academy/v43b-deploy-qa/live_check_v43b.py` — **PASS 10/10 · FAIL 0** · 코어 7파일 + `assets/world_v43/` 35파일 HTTP 200 + sha256 로컬 일치 · 콘솔 0 · 404 0 · 라이브 말걸기·물 기숙사 왕복·효과음 30 프리로드 (`live_check_v43b_results.json`, 캡처 2장) |
| 새 파일 | `assets/world_v43/` **35파일 1,238,240 B** (약 1.18 MiB · 5MB 예산 이내) · `data/hub_world_data.js`(36,236 B) · `world_assets.json`(13,599 B) · `scene_manager.js`(9,758 B) · `hub_world.js`(143,902 B) |
| 수정 파일 | `index.html`(1,754,657 B · +7/−0줄 로더 후크) · `hub_v41.js`(87,591 B · +4/−0줄 `onHubOpen`/`onInteriorExit` 후크) · 이 문서 |
| 회귀 | `1-1` 실전 튜토리얼 · 효과음 30종(단위 56 매핑) · 2장 적/웨이브(4개 웨이브 원문) · `?world=v42` 롤백 광장(6포탈·배경) — 전부 PASS |

### v43b에서 통합한 것

1. **실아트 35종 1:1 연결** — `downloads/defense-academy/v43-mvp-art/processed/webp/` 29종 + `v43-extra-art/processed/webp/` 6종(분수·참나무·소나무·남쪽 정문·목재 안내판·벚꽃나무)을 `assets/world_v43/<assetKey>.webp`로 복사하고 `world_assets.json`의 `src`를 전부 채웠다(placeholder 0 · 로드 35/35).
   - **건물·나무·분수·정문·안내판 = 각 manifest `world_size` 그대로**(종횡비 편차 ≤ 0.56%): 본관 564×440(문 폭 79·높이 141) · 물 기숙사 400×443 · 불 375×460 · 땅 **367×354**(346×334 × 1.06 등비) · 바람 409×415 · 훈련장 관문 342×291(개구부 150×130) · 정문 240×192(개구부 72×127) · 분수 240×182 · 참나무 282×300 · 소나무 190×271 · 벚꽃 265×300 · 안내판 150×180
   - 소품·담장은 실아트 비율을 지켜 0.42~0.48배로 환산(벤치 112×65 · 가로등 36×146 · 화단 151×72/148×81 · 담장 모듈 192×64 · 담장 끝 기둥 62×120 · 생울타리 198×72 · 훈련 소품 66~120px). `wall_corner`(장식 등불 기둥 141×366→62×161) 키를 새로 추가해 본관 계단 양옆에 배치 — **35키 전부 사용**
   - `data/hub_world_data.js`를 **발밑(footX, footY) 기준 `put()`/`prop()`**으로 재작성 — 오브젝트 101개(건물 7 · 담장 14 · 나무 32(참나무 15·소나무 8·벚꽃 9) · 소품 48) 전부 `world_assets.json`의 w/h와 동일(R00). 포탈 7개 링·경로·담장 3모듈/생울타리 4모듈·훈련장 관문 개구부에 맞춰 재배치(`door_water` 960,802 · `door_fire` 2240,802 · `door_earth` 640,1172 · `door_wind` 2560,1172 · `door_training` 930,1598 r60 · `door_main` 1600,722 · `door_south` 1600,1866)
   - 플라자 안내판(`prop_garden_board_2` 1720,1370) 추가 — 발터 순찰 구역(분수·안내판 주변). 지면 6종 256×256 WebP 패턴 사용
2. **영웅 40명 랜덤 배치 · 배회 · 말 걸기 대화** — 기존 `assets/heroes40_game_atlas_v2.webp`(1120×896 · 112px 셀 · SW/NE) 그대로 재사용, 외부 이미지 생성 0
   - 진입·재입장마다 **10~14명 랜덤**(10회 재배치 실측: 10·11·12·13·14명 + 세트 10종 모두 다름): 4대 기숙사 앞마당은 **같은 속성 위주**(문 앞 44px 반경 · 최대 2명), 광장 중앙/산책로/정원/훈련장 주변은 **속성 자유 혼합**(4~9명). 스폰 지점은 `canStand`(32px 격자)·포탈 링 회피·플레이어/교직원 거리 검사 통과(10회 × 전원 walkable)
   - 배회 AI: `idle(2~5초) ↔ walk(속도 52~90px/s · 홈 반경 44~116px)` · 5초 관찰 시 전원(11/11) 이동(최대 104px) · 이동 후에도 전원 walkable·포탈 링 미침범. 정지 도트에 통통 걷기 바운스(–3.2px)·좌우 기울기(±0.05rad)·숨쉬기 바운스(±0.8px)·진행 방향 좌우반전, SW(앞)/NE(뒤) 자동 전환
   - 말 걸기: 가까이서 `E`/`Space`/`Enter`/하단 버튼("💬 ○○에게 말 걸기") 또는 **영웅 직접 탭**(가까우면 즉시, 멀면 그 앞까지 걸어가 자동 대화 — 배회 중 이동하면 목표 재추적 최대 4회) → 영웅이 멈춰 지휘관을 바라보고 **머리 위 말풍선 + 하단 대화창**(이름·속성·직업·특성 + 대사, `다음 대사`/`닫기`, 대화 중 `E`=다음 대사·`Esc`=닫기). 닫으면 말풍선 2.2초 유지 후 소멸
   - 대사: **40명 전원 고유 대사 2종(총 80줄)** + 속성 기숙사 8줄 · 직업 12줄 · 캠퍼스 공용 4줄에서 조합(영웅당 5줄 풀 · 160회 시험 전부 3종 이상·중복 0)
   - **교직원 순찰**: 발터(분수·안내판 주변 홈 1740,1230 반경 130 · 42px/s) · 실습교관(훈련장 마당 홈 560,1640 반경 185 · 46px/s). 2명 모두 실측 이동(18~85px). 기존 기능 버튼 유지 — 발터 모달 `🏋️ 훈련장으로`·`⚔️ 출격(전투)`, 실습교관 모달 `💬 대화`·`📖 시나리오 복습`·`⚔️ 영웅 테스트`(열고 `#labExit` → 월드 훈련장 관문 앞 930,1668 복귀 확인). 인사 대사 3종 랜덤 + 말풍선
3. **기본 진입 v43b · `?world=v42` 롤백** — `index.html` 로더는 `world=v42`가 아니면 `?v=43b`로 `data/hub_world_data.js → scene_manager.js → hub_world.js` 로드 후 `sceneManager.boot()`. `?world=v42`면 v43 스크립트 자체가 로드되지 않아 기존 v42 타이틀·광장(rev4 6포탈·배경)→타이틀 왕복이 그대로 동작(R15·L07). `scene_manager.js`는 `onHubOpen`(월드/내부/타이틀 상태 분기)·`onInteriorExit`·`toFight`·`toTitle`(DAHub.toTitle 경유, gameOn이면 saveSnap)·`toLab`·`toPractice` 제공
   - 내부 맵(기숙사 4·훈련장)은 기존 v42 구동기를 그대로 감싸고, 5개 포탈 왕복 왕복 오차 **±0px**(물 960,865 · 불 2240,865 · 땅 640,1235 · 바람 2560,1235 · 훈련장 930,1668) · 복귀 후 1.1초 재진입 없음. 본관/정문 잠금 토스트 확인
4. **Y-sort · 반투명** — 분수(0.6)·참나무·소나무·벚꽃(0.55)·건물(0.5)·안내판(0.6) 앞/뒤 순서 확인, 뒤로 들어가면 250ms 보간 복귀(60ms 중간값 0.75~0.87 → 최종 1.0). 미니맵 확대(960×600)에 영웅 속성색 점 추가

### v43b 검증 요약 (`verify_v43b.py` — PASS 33/33 · FAIL 0)

- 정적: S01 새 파일·최소 diff(index +7/−0 · hub_v41 +4/−0) · S02 `world_assets.json` 35키 src 전부·종횡비·manifest world_size · S03 35파일 1,238,240 B · S04 월드 데이터 구조(포탈 7·영웅 40·벚꽃 9곳) · S05 금지 문자열 0 · S06 기본 로더/롤백 플래그
- 런타임: R00 오브젝트 101개 크기=매니페스트 · R01/R01b/R01c 기본 진입(쿼리 없음·`?v=43`)·에셋 35/35 HTTP 200 · R02 랜덤 10~14명(기숙사 속성 일치·혼합 4~9명) · R03 5초 배회(전원 이동) · R04 교직원 순찰 · R05 40명 대사 풀 · R06 말걸기(E·다음·탭·걸어가 말걸기·말풍선 소멸) · R07/R07b 발터·교관 모달·영웅 테스트 왕복 · R08 5포탈 왕복 · R09 본관/정문 잠금 · R10/R10b Y-sort·반투명 · R11 미니맵 확대 · R14 성능(60fps · avg 16.67ms · p95 16.7ms · drawCalls 73 · chunks 9) · R15 롤백 · R16 1-1 튜토리얼 · R17 SFX 30/56 프리로드 30 · R18 2장 보존 · R19 915×412(스크롤 0 · 59.9fps · drawCalls 47) · R20 412×915 `#rot` 정지·복귀 · R21 캡처 5장 · R22 콘솔 0·404 0
- 캡처(`downloads/defense-academy/v43b-deploy-qa/`): `v43b_plaza_center_1280x720.png` · `v43b_hero_dialogue_1280x720.png` · `v43b_training_yard_1280x720.png` · `v43b_world_overview_minimap.png` · `v43b_behind_tree_fade_1280x720.png`

### v43b 라이브 검증 (2026-12-30, `live_check_v43b.py` — PASS 10/10 · FAIL 0)

- L01 코어 7파일 sha256 일치 — `index.html` 1,754,657 B `7fe97e844c33` · `hub_v41.js` 87,591 B `69c996603fd2` · `data/hub_world_data.js` 36,236 B `f82bcab8d8ce` · `scene_manager.js` 9,758 B `62904113e049` · `hub_world.js` 143,902 B `68eccbc4cf17` · `world_assets.json` 13,599 B `a37b0d55f755` · `data/hub_data.js` 21,297 B `d4e0dd97e722`
- L02 `assets/world_v43/` 35파일 1,238,240 B HTTP 200 + sha256 일치 · L03 `?v=43` 월드 진입(35/35·아틀라스 1120×896·영웅 10~14) · L04 라이브 말걸기(레온 — 말풍선+대화창·다음 대사) · L05 물 기숙사 왕복(960,865) + SFX 30 프리로드 · L06/L09 콘솔 0·404 0 · L07 `?v=43&world=v42` 롤백 · L08 `debug=1`·재접속 랜덤 세트 변경 · L10 라이브 캡처 2장(`v43b_live_plaza.png` · `v43b_live_hero_talk.png`)

### v43b 한계 · 미검증

- **실기기 확인 미검증** — 헤드리스 데스크톱 1280×720 기준 60fps(avg 16.67ms) · 915×412 59.9fps. 사용자 안드로이드 실기기 FPS·터치 조이스틱 감도·발열은 미측정
- **영웅 도트는 SW/NE 정지 2컷만 재사용** — 별도 걷기 프레임 없이 바운스·기울기·좌우반전으로 보행 표현(외부 이미지 생성 0 조건)
- **시나리오 복습 모달을 닫으면** v42 훈련장 내부 맵 화면이 남는다(연습 시작 후 종료하면 월드 훈련장 관문 앞으로 정상 복귀 — R07b·실측 확인). 모달만 닫는 경우의 월드 복귀는 후속 정리 항목
- 라이브 말걸기 캡처(`v43b_live_hero_talk.png`)는 배회 중 영웅이 벚꽃나무 뒤에 겹친 순간 — 반투명(0.55)으로 대화창·말풍선은 정상 확인
- 헤드리스 환경에서는 영웅 배회·교직원 순찰 이동이 5초 표본 기준(전원 이동)으로만 검증

---

## ✅ v42 (2026-12-30) — **배포 완료 · 4종 묶음 통합(광장 rev4 · 지휘관 6프레임 걷기 · 1장 미니언 패밀리 4종 · 효과음 30종)**

| 항목 | 내용 |
|---|---|
| 상태 | **배포 완료** — GitHub Pages `main` 반영 (코드 커밋 `e22a73c`, Pages 빌드 `built`) · 직전 `186a537`(v41 docs) |
| 라이브 | https://yoonzzi-hi.github.io/defense-academy/?v=42 · `?v=42&hub=1` · `?v=42&hub=training` · 디버그 `?v=42&debug=1` |
| 검증 | `downloads/defense-academy/v42-deploy-qa/verify_v42.py` — **로컬 PASS 32/32 · FAIL 0 · 콘솔 에러 0 · HTTP 404 0** (`verify_v42_results.json`, 캡처 17장) |
| 라이브 검증 | `downloads/defense-academy/v42-deploy-qa/live_check_v42.py` — **PASS 9/9 · FAIL 0** · 코어 6파일 + 에셋 53파일 HTTP 200 + sha256 로컬 일치 · 콘솔 0 · 404 0 · 라이브 광장→물 기숙사→광장 왕복 · SFX 프리로드 30/30 (`live_check_v42_results.json`, 캡처 3장) |
| 새 파일 | `assets/hub_v41/maps/plaza_v2_A_rev4.webp`(222,754 B) · `assets/hub_v41/chars/commander_walk6_{sw,ne}_strip.webp`(105,342 / 94,570 B) · `assets/foes_v42/foe_{minion,small,giant,boss}_atlas.webp`(18,548 / 13,246 / 59,634 / 86,732 = 178,160 B) · `sfx/sfx_engine_v42.js`(12,358 B) · `sfx/sfx_map.json`(88,421 B) · `sfx/mp3/*.mp3` 30개(263,681 B) |
| 수정 파일 | `index.html`(1,753,885 B) · `hub_v41.js`(86,944 B) · `data/hub_data.js`(21,297 B) · `manifest.webmanifest`(`start_url ./?v=42`) · 이 문서 |
| 자산 합계 | `assets/hub_v41/` 19파일 **1,763,664 B** (v41 16파일 1,340,998 B + rev4 222,754 + 걷기 스트립 199,912) · `assets/foes_v42/` 4파일 178,160 B · `sfx/mp3/` 30파일 263,681 B → v42 에셋 총 **2,205,505 B** |

### v42에서 통합한 것 (지시: "지금까지 진행된 내용만 먼저 배포하고 대형 스크롤월드로 진행")

1. **광장 v2 A안 `rev4`** — `plaza_v2_A_rev4.webp`(1280×720, 대각선 3/4 훈련장 관문) 교체 · 기존 4속성 표지판 모달 제거(`openDormModal`·`dorm_sign`·`DORM_ORDER/DESC` 삭제) → **6개 직접 이동 입구**
   - `walkPoly` 5개(본 바닥 실측 오목 다각형 + 물·본관·불·바람 문 앞 계단) · `obstacles` 3개 = 분수대 ellipse (641,411) 94×52 · 벤치 rect (1102,600) 90×60 · 가로등 기둥 circle (1186,580) r22
   - 차단: 건물·화단·관문 담장·피어·생울타리·화로·모래 마당·근/먼 기둥·꽃덤불. 걷기 면적 **37.96%**(8px 격자 실측, 장애물 제외 · 도형 면적 39.62%)
   - 포탈(최종 좌표): 훈련장 `(126,616) r54`→`training` `from_plaza`(1080,452) / 복귀 `from_training` (196,648) · 땅 `(188,358) r52` + 계단 판정 `spot (190,412) r40`→`dorm_earth` (242,636) / 복귀 `from_dorm_earth` (336,470) · 물 `(403,251) r50`→`dorm_water` (118,412) / 복귀 `from_dorm_water` (403,318) · 본관 `(645,196) r70` `interact` `locked` interactR 76 "🚪 본관 문" → "🔒 본관 문은 아직 닫혀 있어요 — 스토리 준비 중이에요." · 불 `(915,251) r50`→`dorm_fire` (205,528) / 복귀 `from_dorm_fire` (915,322) · 바람 `(1134,344) r52`→`dorm_wind` (232,448) / 복귀 `from_dorm_wind` (1134,416)
   - 기본 스폰 (640,560) · 발터 NPC (500,536) · 기숙사 `to_plaza` 스폰을 `from_sign`→`from_dorm_{fire,water,earth,wind}`로 변경 · `data/hub_data.js`에 `order` 6맵 추가(빠른이동)
   - 포탈 링 가까이를 탭하면 트리거 안의 걸을 수 있는 지점을 목표로 잡도록 `onHubTap` 보강(땅처럼 판정원이 계단인 경우 포함)
   - 4기숙사 내부(`dorm_fire/water/earth/wind`)·훈련장(`training`)·실습교관·발터 에셋·좌표는 그대로 유지
2. **지휘관 ⑥ 스포티 6프레임 걷기** — `chars.commander.walk = {n:6, dur:108, frameW:192, feet:185}` (스트립 1152×192, 칸 192×192, 발끝 185/192=493/512와 동일 비율)
   - 이동속도 **170 px/s**(225→170) · **108 ms/frame** · **bounce 0**(그림에 구워짐) · 걷기 시작 시 통과 자세(F2) 한 프레임 앞에서 출발 · 정지 시 정적 스프라이트
   - 4방향: SW(`sw`, 정방향) · NE(`ne`, 정방향) · SE(`sw` 좌우반전) · NW(`ne` 좌우반전). 검증: 4방향 모두 700ms 안에 6프레임(0~5) 전환 확인, 정지 후 `frame -1`, 실측 170.0 px/s. 스트립 로드 실패 시 기존 `_l/_r` 4프레임 폴백 유지
3. **1장 미니언 패밀리 4종 풀세트** — `FOE_SHEETS` 아틀라스 4×2(행0 이동 4F `tpf` · 행1 공격 4F: 휘두름·명중 임팩트 i=2·후딜), `foeFrame(f,S,now)` 프레임 선택, `step()`에서 `f.ph += f.v*sv*dt/tpf` · `f.blocked` · `f.hitT` 기록
   - 새 키(1장 `WAVES[0..3]`에만 연결): `미니언`(c56, feet52, tpf .075, base 낙서) · `작은 미니언`(44/40/.08, 지각) · `거대 미니언`(112/108/.105, 골렘·big) · `보스 미니언`(128/124/.084, 보스) + `잿빛 미니언·잿빛 작은 미니언·잿빛 거대 미니언`(ASH_FOES2) + `잿빛 문지기`(= 보스 미니언 이미지, boss:1)
   - `WAVES` = `[{미니언:6},{미니언:10},{미니언:8,'작은 미니언':6},{'잿빛 미니언':12,'잿빛 작은 미니언':8,'잿빛 거대 미니언':4}, …2장 4개 웨이브는 원문 그대로]` · 튜토리얼 1-1 웨이브 키 `지각→작은 미니언` · `낙서→미니언`
   - **2장 보존**: `낙서·지각·골렘·보스`(이미지·수치 그대로, `img` 없음) · `STATUS_FOES`(불씨 낙서·재 지각·용암 골렘, 캔버스 틴트 · 아틀라스 아님) · `ASH_FOES`(잿빛 낙서·잿빛 지각·잿빛 골렘) · `바르가스`(h118, final) · `WAVES[4..7]` 원문 그대로 — 검증 R15
4. **영웅·일반병 공격·스킬 효과음 30종** — `sfx/mp3/*.mp3` 30개(263,681 B, 개별 MP3) · `sfx_engine_v42.js`(Web Audio, 첫 제스처 unlock + 자동 로드, 게임 `OPTS.sfx/muted` 공유) · `sfx_map.json`(56/56 유닛 · 30 사운드 · attack/enhanced/skill 레이어 전 유닛 보유)
   - 훅: 평타 `playUnit(n,'attack')` · 강화타/고유기 조건 성립 시 `'enhanced'` · 치명 `crit_hit` · 지원가 힐 `'attack'` · 스킬 `playUnit(n,'skill')` · 메아리 `skill_echo` · 기절 `stun_hit` · 둔화 `freeze_slow` · 화상 틱 `burn_tick` · 직접 타격 `enemy_hit_minion`(보스·훈련 더미 제외) · 적 처치 `enemy_ko` · 보스 스폰 `boss_roar` · 콤보 브레스 `boss_breath`
   - **음소거/볼륨 토글**: 스테이지 상단 정보줄 `#sfxBtn`(🏫 아카데미 왼쪽) + 허브 상단 바 `#hubSfxBtn` — 탭할 때마다 `🔊 70% → 🔊 100% → 🔉 35% → 🔇 음소거 → 🔊 70%` 순환, `localStorage da_opts_v27`(`sfx`,`muted`)에 저장, 옵션 모달의 음소거·슬라이더와 동기화, 기본 켜짐(자동재생 정책 준수 — 첫 터치 전에는 로드하지 않음)
   - 버전·캐시: `프로토타입 v42`(title·og·twitter·description 3곳) · `?v=42`(data 4 + hub_v41.js + sfx 엔진 + manifest + og 이미지 2) · 덱 제목 `v42` · `DEBUG v42` · `appVersion:'v42'` · `__v40/__v41/__v42.version === 'v42'`

### v42 검증 요약 (`verify_v42.py` — PASS 32/32 · FAIL 0)

- 정적: S01 버전 마커 · S02 허브 데이터(포탈 6·spot·표지판 제거·스폰·walk 설정·order) · S02b 엔진 수정 · S03 에셋(맵 7·캐릭터 10·스트립 2·아틀라스 4·mp3 30/263,681 B·매핑 56/30) · S04 v38~v41 회귀 마커 · S05 미니언 아틀라스/웨이브 정적 · S06 SFX 훅 정적 · S07 금지 문자열 0건 · S08 manifest
- 런타임(1280×720): R01 타이틀·허브 버튼 · R02 포탈 6 구성 · R03 5개 직접 이동 포탈 왕복(도착 스폰·복귀 스폰 일치) · R04 본관 잠김 안내 · R05 걷기 영역(차단 28/28 · 통과 23/23 · 판정 격자 훈련장 103·땅 98·물 16·불 25·바람 13점 · 면적 37.96%) · R06 6프레임 걷기 4방향·정지 복귀·170.0 px/s
- R07 전투 화면 SFX 토글 순환·저장 · R08 허브 토글·빠른이동 6맵 · R09 SFX 프리로드 30/30·매핑 56/56 · R10 lab UI 56종(불 14·1코스트 16·검색) · R11 lab 전투 SFX 호출(attack 61 · enhanced 5 · skill 2 · crit_hit 5 · burn_tick 14 · played 121 · skippedMissing 0) · 리셋·종료 localStorage 동일
- R12 아틀라스 4 로드(224/176/448/512) · R13 practice 1-3(미니언+작은 미니언) 걷기 ph 전진·공격 프레임(row1) 확인 · R14 practice 1-4(잿빛 3종+잿빛 문지기) · R15 practice 2-1 원본 보존(낙서·지각·골렘·불씨 낙서·시트 없음) · R16 시나리오 복습(모달·연습 클리어·다시하기·종료 원복, localStorage 무변경) · R17 1-1 실전 튜토리얼 새 미니언 키로 클리어(약 27초)
- R18 세로 412×915 `#rot` 정지·복귀 · R19 915×412 허브·전투(스크롤 없음, `#sfxBtn` 노출, visH 576.3) · R20 `?hub=training`·게임 중 허브 왕복·타이틀 · R21 `?debug=1`(DEBUG v42·LAB 로그·aborted) · R22 캡처 17장 · R23 콘솔 0·404 0

### v42 라이브 검증 (2026-12-30, `live_check_v42.py` — PASS 9/9 · FAIL 0)

- L01 코어 6파일 sha256 일치 — `index.html` 1,753,885 B `65813fe7…` · `hub_v41.js` 86,944 B `3b653ab4…` · `data/hub_data.js` 21,297 B `d4e0dd97…` · `manifest.webmanifest` 576 B `26c7e6a2…` · `sfx/sfx_engine_v42.js` 12,358 B `728e5888…` · `sfx/sfx_map.json` 88,421 B `ecd9ecb6…`
- L02 에셋 53파일(assets/hub_v41 19 + assets/foes_v42 4 + sfx/mp3 30, 2,205,505 B) HTTP 200 + sha256 일치
- L03~L06 4개 URL HTTP 200 · v42 마커 · 콘솔 0 · 404 0 (`?v=42` · `?v=42&hub=1` · `?v=42&hub=training` · `?v=42&debug=1`) · L06b 광장→물 기숙사(118,412)→광장(403,318) 탭 왕복 · SFX 프리로드 30/30 · 매핑 56 · L07 라이브 practice 1-3 미니언 아틀라스 전투 · L08 라이브 lab 56종
- 캡처(`downloads/defense-academy/v42-deploy-qa/`): `v42_live_plaza.png` · `v42_live_battle_minions.png` · `v42_live_lab.png` (+ 로컬 `v42_plaza_1280x720.png` · `v42_walk_frame_1280x720.png` · `v42_ch1_minions_battle_1280x720.png` · `v42_ch2_preserved_1280x720.png` · `v42_mobile_915x412.png` 외 12장)

### v42 한계 · 미검증

- **실기기 오디오 청취 미검증** — 헤드리스에서는 호출 카운트·매핑 오류 0·프리로드 30/30까지만 확인. 실제 소리 크기·음색·모바일 첫 터치 unlock은 실기기에서 확인 필요
- **터치 조이스틱·탭 이동은 1280×720 / 915×412 뷰포트 시뮬레이션까지** — 실기기 멀티터치 감도는 미검증(로직 변경 없음)
- **rev4 문 통과 높이 100px** — 기존 기숙사 문 아치와 동일 규격(참고 메모). 대형 스크롤월드 작업에서 문 높이·스케일을 다시 잡을 예정
- 광장 배경은 1280×720 고정 1장(스크롤 없음) — 대형 스크롤월드는 다음 단계

---

## ✅ v41 (2026-12-29) — **배포 완료 · 4대 기숙사 v2 완전체**

| 항목 | 내용 |
|---|---|
| 상태 | **배포 완료** — GitHub Pages `main` 반영 (코드 커밋 `02e86ff`, 빌드 `built`) · 직전 `20f9247`(v40 docs) |
| 라이브 | https://yoonzzi-hi.github.io/defense-academy/?v=41 · `?v=41&hub=1` · `?v=41&hub=dorm_fire` / `dorm_water` / `dorm_earth` / `dorm_wind` / `training` · 디버그 `?v=41&debug=1` |
| 검증 | `downloads/defense-academy/v41-deploy-qa/verify_v41.py` — **로컬 PASS 28/28 · FAIL 0 · 콘솔 에러 0 · HTTP 404 0** (`verify_v41_results.json`, 스크린샷 + 추가부) |
| 라이브 검증 | `downloads/defense-academy/v41-deploy-qa/live_check_v41.py` — **PASS 12/12 · FAIL 0** · 8개 URL HTTP 200 · 콘솔 에러 0 · 404 0 · 라이브 `index.html`/`hub_v41.js`/`data/hub_data.js`/manifest sha256 로컬 일치 · `assets/hub_v41/` 16파일 HTTP 200 + sha256 일치 · 라이브 불 기숙사 문 → 광장(1128,452) 복귀 확인 (`live_check_v41_results.json`, 캡처 7장) |
| 새 파일 | `data/hub_data.js` (맵 6개 독립 데이터) · `hub_v41.js` (허브 엔진 · 영웅 테스트 · 시나리오 복습) · `assets/hub_v41/` (맵 6 + 캐릭터 10 = 16파일, **1,340,998 B**) |
| 수정 파일 | `index.html` (v41 표기, `?v=41`, `#tsHub`/`#hubBtn`, lab 훅, 스크립트 태그) · `manifest.webmanifest` (`start_url ./?v=41`) · 이 문서 |
| 4대 기숙사 v2 | 불 `dorm_fire.webp`(부채꼴 화산석 대장간 대홀) · 물 `dorm_water.webp`(타원 수족관 파빌리온) · 땅 `dorm_earth.webp`(비대칭 L자 석굴 온실 아트리움) · 바람 `dorm_wind.webp`(팔각 하늘 전망대) **모두 교체 완료** + `data/hub_data.js` 좌표·오목 walkPoly·obstacles 확정 (출입구 `to_plaza` 1곳만, 테라스 문 제거, `artNote` 삭제) |
| 불 기숙사 v2 좌표 | 문 포탈 `to_plaza` (128,450) r58 → 광장 `from_dorm_fire` (1128,452) · 스폰 default (640,500) / from_plaza·from_sign (205,528) · walkPoly 2개(부채꼴 본바닥 + 문 앞 램프) · obstacles 8 (화로 제단 ellipse 648,296·168×70 / 곡선 버건디 벤치 ellipse 322,380·96×52 / 왼쪽 원탁 338,405·r34 / 푸프 3 944,380·r29 · 952,423·r29 · 1043,435·r30 / 오른쪽 황동 원탁 ellipse 997,406·36×35 / 문 옆 등잔 기둥 205,395·r18) |

### v41에서 만든 것 (지시: 광장·기숙사·훈련장을 걸어서 이동 + 훈련장에서 영웅 테스트/시나리오 복습 + 지휘관 ⑥ 스포티)

- **6맵 걷기 탐험 허브**: 중앙 광장 · 불/물/땅/바람 기숙사 · 훈련장. 1280×720 가상 좌표, cover-fit(맵 밖 여백 0).
  - 이동: **바닥 탭 이동**(목표 링) · **가상 드래그 조이스틱**(터치 위치에 표시) · **WASD/방향키**.
  - 캐릭터: **지휘관 ⑥ 스포티** SW/NE 정지 + 걷기 4프레임(`[l, idle, r, idle]` 140ms) + 좌우반전 4방향 + ±3px 바운스 + 발끝 앵커(493/512) + 타원 그림자 + Y정렬.
  - 광장: 왼쪽 다리 길 → **훈련장**(걸어서 입장) · 오른쪽 붉은 문 → **불 기숙사**(걸어서 입장) · 중앙 오른쪽 **기숙사 표지판**(코드 드로잉 나무 표지판 + 4색 깃발, 접근 시 4속성 선택 모달 → 불/물/땅/바람 기숙사) · 본관 계단 문 → 🔒 잠김 안내 · 분수대 옆 **발터 NPC**(대화 + [출격][훈련장으로]).
  - 기숙사(4종): 왼쪽 문 → 광장 복귀(불은 문 앞, 물·땅·바람은 표지판 앞) · 상단에 속성 분위기 1줄 + 소속 영웅 표시.
    - **불 v2**: 부채꼴 화산석 대장간 대홀 — 왼쪽 아래 붉은 아치 문(128,450) 1곳뿐 → 문 앞 램프 → 부채꼴 본바닥. 뒤 꼭지 독립 황동 화로 제단(3단 현무암)·왼쪽 곡선 버건디 벤치+원탁·오른쪽 푸프 3개+황동 원탁·좌우 3단 현무암 테라스·대장간 코너는 통행 불가 · 오른쪽 테라스 문 없음.
    - **물 v2**: 수족관 파빌리온(왼쪽 문 → 선착장 → 수로 위 아치 다리 → 타원 본바닥, 수로·조개 분수·소파 통행 불가).
    - **땅 v2**: 비대칭 L자 석굴 온실 아트리움(광산 터널 → 왼쪽 날개 → 뒤 홀, L자 오른쪽 아래 다크 영역 통행 불가).
    - **바람 v2**: 팔각 하늘 전망대(공중 석교 아치 게이트 → 팔각 플랫폼, 난간 밖 하늘·풍차 탑 밑동·데이베드 통행 불가).
  - 훈련장: 오른쪽 아치문 → 광장 왼쪽 길 앞 복귀 · 중앙 **실습교관 NPC** → `[⚔️ 영웅 테스트] [📖 시나리오 복습] [💬 대화] [닫기]`.
  - 상단 미니 바: 현재 위치 배지 + `[⚔️ 출격(전투)] [🧭 빠른이동] [❓ 도움말] [✕ 타이틀]`. 포탈 링 펄스 · 180ms 페이드 전환 · `#rot` 세로 오버레이 시 허브 루프 정지.
  - 진입: 타이틀 **`🏫 아카데미 탐험`** 버튼 · 스테이지 화면 상단 **`🏫 아카데미`** 버튼 · URL `?hub=1` / `?hub=training` / `?hub=dorm_water` 등.
- **① 영웅 테스트 (`MODE='lab'`)**: 56종(영웅 40+일반병 16) 전부 사용 · 속성/코스트 필터 + 이름 검색 · 보드 탭 배치/삭제 · **훈련 더미 HP 50,000 × 1/2/3체** · 실시간 **유닛별 누적 피해 · DPS(합계 포함)** · 리셋 · 배치 비우기 · 속도 1×/2× · `?debug=1` 패널 연동(라운드 `LAB` 로그) · 종료 시 훈련장 복귀.
  - 안전장치: `saveSnap`/`clearSnap`을 lab/practice에서 차단 + 시작 시 localStorage 전체 스냅샷 → 종료 시 복원. 영입·`ep:*:done`·`endless_best`·`round` 무변경(검증 R08).
- **② 시나리오 복습 (`MODE='practice'`)**: 클리어 스테이지(1-1~2-4, `ep:<id>:done` 또는 저장 `round`/1장 intro·영입 이력으로 판정)만 선택 가능 · 아무것도 안 깼으면 **1-1 연습 체험** 안내·버튼 · 컷신 `[건너뛰기(기본)|재생]` · 덱 `[현재 덱|추천 덱]` · 상단 **`연습 모드 · 보상/진행도 무영향`** 배지 + 바로 종료 버튼 · 클리어/패배 결과 모달([다시 하기][다른 스테이지][훈련장으로]).
  - 안전장치: 시작 시 전역 스냅샷 + `finally` 격 복원, 연습 중 localStorage 무변경·종료 시 전체 원복(검증 R11).

### 라이브 검증 (2026-12-29, `live_check_v41.py` — PASS 12/12 · FAIL 0)

- L01 라이브 `index.html`·`hub_v41.js`·`data/hub_data.js`·`manifest.webmanifest` sha256 로컬 일치 (index 1,746,750 B · hub_v41.js 83,874 B · hub_data.js 18,977 B)
- L02 `assets/hub_v41/` 16파일 HTTP 200 + sha256 일치 (1,340,998 B)
- L03~L10 8개 URL HTTP 200 · 콘솔 에러 0 · 404 0 — `?v=41` · `?v=41&hub=1` · `?v=41&hub=dorm_fire` · `?v=41&hub=dorm_water` · `?v=41&hub=dorm_earth` · `?v=41&hub=dorm_wind` · `?v=41&hub=training` · `?v=41&debug=1`
- L11 훈련장 → 실습교관 → 영웅 테스트(lab) 56종 UI 정상 · L12 불 기숙사 문 앞→키보드 보행으로 광장(1128,452) 복귀
- 캡처( `downloads/defense-academy/v41-deploy-qa/` ): `v41_live_plaza.png` · `v41_live_fire.png` · `v41_live_water.png` · `v41_live_earth.png` · `v41_live_wind.png` · `v41_live_training.png` · `v41_live_lab.png`

### ★ 기숙사 맵 교체하는 방법 (교체 지점)

- **4대 기숙사 v2 모두 교체 완료**(2026-12-29): `assets/hub_v41/maps/dorm_{fire,water,earth,wind}.webp` 덮어쓰기 + `data/hub_data.js`의 `maps.dorm_*` 객체마다 `walkPoly` · `obstacles` · `spawns`(default/from_plaza/from_sign) · `portals`(`to_plaza`만) · `sub` 갱신, `artNote` 삭제. `hub_v41.js`의 `DORM_DESC` 문구도 새 컨셉으로 맞춤(불 = `열정과 단조 · 부채꼴 화로 대홀`).
- 교체 후 `verify_v41.py`의 `GEO_V2`(R23 — 4기숙사 차단/통과) · S02(4기숙사 공통 검사)를 그 좌표에 맞춰 조정 후 재실행 → PASS면 커밋·푸시·배포·Drive 동기화(이 문서 → `00_PROJECT_STATUS.md`).

---

## 0. 한눈에 보기

| 항목 | 내용 |
|---|---|
| 프로젝트 | **디펜스 아카데미** — 7레인 × 10행 등각 타워/카드 디펜스 게임 (40명 영웅, 4기숙사) |
| 현재 라이브 배포 | **v41 = 아카데미 탐험 허브 · 4대 기숙사 v2 완전체**(광장 · 불/물/땅/바람 기숙사 v2 · 훈련장 · 지휘관 ⑥ 스포티 · 실습교관 · 영웅 테스트 · 시나리오 복습) + v40(가로 전용 전환·회전 오버레이·1장 스토리 정합) — https://yoonzzi-hi.github.io/defense-academy/?v=41 · 허브 `?v=41&hub=1` · 디버그 `?v=41&debug=1` |
| 저장소 | `yoonzzi-hi/defense-academy` · 게임 코드 커밋 `02e86ff` (v41, GitHub Pages branch `main`) · 직전 `20f9247`(v40 docs)·`3d9eb63`(v40)·`a6caf60`(v39)·`8a9619a`(v38)·`bd39f85`(v38 docs)·`5b9d299`(v37 docs) |
| 공용 허브 (Drive) | **디펜스 아카데미 허브** — https://drive.google.com/drive/folders/12_27Q0WIImJYZ6a4AA7IiobRp6JaYR89 |
| 공용 허브 (GitHub 미러) | https://github.com/yoonzzi-hi/defense-academy/tree/main/docs |
| 최근 완료 작업 | **v41 배포 (2026-12-29, 코드 `02e86ff`)** — 아카데미 탐험 허브(6맵 걷기 이동: 중앙 광장 · 4대 기숙사 v2 · 훈련장) · 지휘관 ⑥ 스포티 스프라이트 · 발터/실습교관 NPC · 영웅 테스트(56종·DPS) · 시나리오 복습(보상/진행도 무영향) · 불 기숙사 v2(부채꼴 화산석 대장간 대홀)로 4대 기숙사 v2 완전체 · `assets/hub_v41/` 16파일 1,340,998 B · 검증 28/28 PASS(콘솔 0·404 0) · 라이브 12/12 PASS — 상세는 위 v41 절 · v40 이하 그대로 유지 |
| 다음 단계 (미착수) | v42 구역 확장 → v43 1장 완성(다중 웨이브·홀로그램 스프라이트·`HERO_PARTY` 축소) · **안드로이드 실기기에서 v41 허브 확인(4대 기숙사 v2 벽·가구 충돌감, 포탈 문 앞 진입감, 915×412 가로 주소창 가림·터치 조이스틱·세로 회전 오버레이)** · v40 확인 항목(`⛶ 전체화면 · 가로 고정`, `?debug=1` FPS 전투 중 12유닛+VFX 50fps 이상·320ms 공격모션·VFX 0.6·속성 식별·`?unitView=sw`) · 2장 자연 난이도(실플레이) 튜닝 · 3장 「별빛 아래의 아카데미」 에셋·스테이지 제작·통합 |

---

## 0-1. 공용 허브 구조 — Google Drive `디펜스 아카데미 허브`

루트 폴더: **디펜스 아카데미 허브**
링크: https://drive.google.com/drive/folders/12_27Q0WIImJYZ6a4AA7IiobRp6JaYR89
폴더 ID: `12_27Q0WIImJYZ6a4AA7IiobRp6JaYR89`

| 폴더 / 파일 | Drive 폴더 ID | 링크 | 담긴 것 | 파일 수 | 용량 |
|---|---|---|---|---:|---:|
| `00_PROJECT_STATUS.md` (루트) | 파일 ID `1Vly7pExSsxt2iGKgyZE3N2ODd8c6VHAW` | https://drive.google.com/file/d/1Vly7pExSsxt2iGKgyZE3N2ODd8c6VHAW/view | 이 현황판 (Markdown 원문) | 1 | ~21 KB |
| `01_기획·시나리오/` | `1baI1T12reYr9Es7HzTmF2NYrMdWcJDTl` | https://drive.google.com/drive/folders/1baI1T12reYr9Es7HzTmF2NYrMdWcJDTl | `episode_and_evil_lore.md` · `claude_episode_evil_prompts.md` · `claude_motion_and_deck_plan.md` | 3 | 68.8 KB |
| `02_영웅·악신/` | `1hvMUsR4tTQmiMv1cSpUO8V8YZjPYrboZ` | https://drive.google.com/drive/folders/1hvMUsR4tTQmiMv1cSpUO8V8YZjPYrboZ | 영웅 시트(`heroes40_master_sheet.png`) · 시너지 문양(`synergy_icons_22_check.png`) · 평타 모션 시트 p1·p2 · 악신 컨셉 시트 · 악신 도트 v2 시트 · 니벨리스 비교 · 악신 도트 8장(`evil_*_512.png` 등) | 15 | 14.2 MiB |
| `03_에피소드_컨셉·맵/` | `13AQ7rodmIKs2MKhWPnXMwUkHiNemZJLB` | https://drive.google.com/drive/folders/13AQ7rodmIKs2MKhWPnXMwUkHiNemZJLB | 아래 두 하위 폴더의 부모 | — | — |
| └ `1장_아카데미/` | `1M85EFx7aWlgXwiUSn1-Aesb6Y0wrX8Gf` | https://drive.google.com/drive/folders/1M85EFx7aWlgXwiUSn1-Aesb6Y0wrX8Gf | `episode_01_academy_entrance.png` (1320×1173) | 1 | 2.8 MiB |
| └ `2장_남부전선/` | `1DJGKpijkjEEJ09Pvh1Vo34xy40y5GFX2` | https://drive.google.com/drive/folders/1DJGKpijkjEEJ09Pvh1Vo34xy40y5GFX2 | **8/8 완성**: 컨셉 4장(`ch2_1..4_*_concept.png`, 1536×1024) · 맵 4장(`ch2_1..4_*_map.png`, 1320×1173) · 최종 검수 시트 2장(`ch2_southern_front_overview.png` 8/8, `ch2_maps_grid_check.png`) · 좌표 가이드 마스크(`board_layout_mask.png`) | 11 | 29.5 MiB |
| `04_타이틀·UI/` | `1y66RSyQensurVED882xXdHFJuxnUEvko` | https://drive.google.com/drive/folders/1y66RSyQensurVED882xXdHFJuxnUEvko | 타이틀 완성 캡처 3종(`title_412x915.png` · `title_915x412.png` · `title_360x740.png`) · `title_mockup_concept.png` · `title_assets_check.png` · `korean_text_check.png` · `v27_notes.md` | 7 | 12.4 MiB |

- 합계: **38개 파일 / 약 58.9 MiB** (루트 현황판 포함). 공유 권한(`share`)은 건드리지 않음 — 사용자 본인 Drive 계정(`dmlfmdl1@gmail.com`) 소유, 각 AI에서 사용자가 직접 연결·참조.
- 큰 원본 PNG는 전부 Drive에 있고, GitHub에는 **경량 JPEG 검수 시트만** 미러링합니다.

### GitHub 미러 `docs/` (https://github.com/yoonzzi-hi/defense-academy/tree/main/docs)

| 경로 | 내용 |
|---|---|
| `docs/PROJECT_STATUS.md` | 이 현황판 (Drive `00_PROJECT_STATUS.md`와 같은 내용) |
| `docs/episode_and_evil_lore.md` | 에피소드·악신 기획안 (ChatGPT 원문 정리) |
| `docs/claude_episode_evil_prompts.md` | 에피소드 배경·악신 프롬프트 (Claude 원문) |
| `docs/claude_motion_and_deck_plan.md` | 16장 덱 편성 설계 · 평타 모션/VFX 규격 · 프롬프트 |
| `docs/sheets/` | 경량 JPEG(각 1 MB 이하) 검수 시트 24장: `heroes40_master_sheet.jpg` · `synergy_icons_22_check.jpg` · `all40_attack_motion_sheet_p1.jpg` · `all40_attack_motion_sheet_p2.jpg` · `evils_concepts_sheet.jpg` · `evils_sprites_sheet_v2.jpg` · `nibelis_v1_vs_v2_compare.jpg` · `episode_01_academy_entrance.jpg` · `ch2_southern_front_overview.jpg` · `ch2_maps_grid_check.jpg` · `title_live_412x915.jpg` · `title_live_915x412.jpg` · `title_mockup_concept.jpg` · `v31_story_storyboard_sheet.jpg` · `v31_tutorial_steps_sheet.jpg` · `v34_basic_units_sheet.jpg` · `v34_title_endless_sheet.jpg` · `v34_flow_and_unlock_sheet.jpg` · `v35_basic_units_16_sheet.jpg` · `v35_ui_before_after_sheet.jpg` · `v35_story_recruit_sheet.jpg` · `v38_basic_units_16_sw_ne.jpg` · `v38_basic_units_16_atk_ne.jpg` · `v38_stage_placement_sw_vs_ne.jpg` |

---

## 0-2. 사용 가이드 — 누가 무엇을 어디서 읽나

| AI | 주로 쓰는 곳 | 읽는 방법 |
|---|---|---|
| **제미나이 (Gemini)** | Drive 허브 (원본 PNG·최종 검수 시트) | Drive의 `디펜스 아카데미 허브` 폴더를 연결하고, 이미지 생성 시 참고 그림은 Drive의 원본 PNG를 직접 첨부 |
| **지피티 (ChatGPT)** | Drive 허브 + GitHub `docs/sheets/` | 컨셉·기획 자문은 `01_기획·시나리오/`, 이미지 참고는 Drive 원본, 빠른 확인은 `docs/sheets/` JPEG |
| **클로드 (Claude)** | GitHub 저장소 `docs/` | 코드 작업과 함께 `docs/PROJECT_STATUS.md`·`docs/*.md`·`docs/sheets/*.jpg`를 저장소에서 바로 읽음 |
| **피클 (총괄)** | 양쪽 모두 | 이 문서·검수 시트 관리, 각 AI에 작업 지시·취합·검증 |

- 새 작업 결과가 나오면: 원본 PNG는 `03_에피소드_컨셉·맵/2장_남부전선/`에, 검수 시트는 Drive + `docs/sheets/`(JPEG)에, 그리고 이 문서의 0·2-6·3·4절을 갱신한다.

### 복붙용 한 줄 명령 (각 AI 대화방에 그대로 붙여넣기)

- **제미나이**: `디펜스 아카데미 공용 허브입니다. Google Drive '디펜스 아카데미 허브' 폴더(https://drive.google.com/drive/folders/12_27Q0WIImJYZ6a4AA7IiobRp6JaYR89)에서 00_PROJECT_STATUS.md와 03_에피소드_컨셉·맵/2장_남부전선의 최종 검수 시트(ch2_southern_front_overview.png)를 먼저 읽고, 1절 '게임 핵심 규격'(7×10 전투 바닥 평행사변형·30.5° 평행 등각·게이트 형태/개수 강제 없음·학교 느낌 0%)을 지켜 다음 작업을 이어서 해줘.`
- **지피티**: `디펜스 아카데미 공용 허브입니다. Google Drive '디펜스 아카데미 허브' 폴더(https://drive.google.com/drive/folders/12_27Q0WIImJYZ6a4AA7IiobRp6JaYR89)에서 00_PROJECT_STATUS.md → 03_에피소드_컨셉·맵/2장_남부전선(8/8 완성) → 02_영웅·악신 순서로 읽고 현재 상태를 확인한 뒤 다음 작업을 도와줘. GitHub 미러: https://github.com/yoonzzi-hi/defense-academy/blob/main/docs/PROJECT_STATUS.md`
- **클로드**: `디펜스 아카데미 공용 허브입니다. https://github.com/yoonzzi-hi/defense-academy/blob/main/docs/PROJECT_STATUS.md 를 먼저 읽고(검수 시트는 같은 저장소 docs/sheets/, 대용량 원본은 Google Drive '디펜스 아카데미 허브' 폴더 https://drive.google.com/drive/folders/12_27Q0WIImJYZ6a4AA7IiobRp6JaYR89), 2장 8/8 완성 에셋 8장을 게임 스테이지에 연결하는 코드 통합을 진행해줘.`

---

## 1. 게임 핵심 규격 (절대 불변)

- **보드**: 7레인(열) × 10행 격자. 적은 상단 우측 엣지에서 진입, 아군은 하단 좌측 방어선.
- **전투 바닥 평행사변형** (게임 맵 캔버스 1320×1173 기준 좌표):
  - top **(762, 414)** · right **(1261, 709)** · bottom **(548, 1130)** · left **(49, 835)**
  - 7레인 중심 x (참고): 798, 869, 940, 1012, 1083, 1154, 1225
- **투영**: 30.5° 평행 등각(직각 축 그대로) — 벽·지붕·펜스·능선은 오른쪽으로 30.5° 상승 또는 30.5° 하강 두 방향만, 수직선은 완전 수직. 원근/소실점 없음.
- **전투 바닥**: 밝고 평탄한 중간 톤, 저채도, **완전히 비어 있음** (소품·계단·구멍·격자선·용암 금지). 위에 올라가는 작은 캐릭터가 잘 읽혀야 함.
- **금지 요소**: 글자·숫자·간판·로고·워터마크·UI·화살표·가이드선·사람·캐릭터·몬스터·시체·고어.
- **학교 느낌 0%**: 학교 건물·아카데미 현관·시계탑·교실·기숙사·현대식 유리창·운동장·문장(엠블럼) 금지. (1장만 예외적으로 아카데미 입학생 테마 유지)

### ⚠️ 규칙 변경 (2026-12-25, 사용자 확정) — 게이트(문) 형태 강제 해제
- 기존: 적 입구 **정확히 7개(아치/게이트 7개 정렬)**를 강제.
- **변경: 문 형태·개수는 이제 강제하지 않음. 게이트(문)가 없어도 OK.**
- **지켜야 할 것은 단 하나: 7×10 전투 바닥 평행사변형의 비율·모서리 좌표·30.5° 등각 투영, 그리고 "학교 느낌 0%" 규칙뿐.**
- 상단 우측 엣지는 여전히 "적이 등장하는 입구 쪽" 분위기면 충분(자연 지형 입구, 성벽 틈, 협곡 어귀, 용암 균열 등 자유).
- 이에 따라 **2-1 맵(`maps/ch2_1_border_outpost_map.png`)은 아치 6개 상태 그대로 확정** — 재생성 불필요.

---

## 2. 확보 완료 에셋 요약 (v27 + v22 8/8 기준)

### 2-1. 영웅 40명
- 40명(4기숙사: 불·물·땅·바람 각 10명) — **SW/NE 스프라이트** 및 마스터 시트:
  - `v11-v21-roster40-game/heroes40_game_atlas.webp` (SW/NE 게임 아틀라스)
  - `v19-all40-attack-motions/atlases/heroes40_game_atlas_v2.webp` + `heroes40_atlas_map_v2.json`
  - `v10-roster40-sprites/sprites/*` (개별 SW/NE 원본)
  - `v11-v21-roster40-game/heroes40_master_sheet.png` (40명 마스터 시트) → Drive `02_영웅·악신/`
- **40명 평타 모션 160컷** (NE 4프레임 × 40명, 1120×1792 아틀라스 112px 셀):
  - `v19-all40-attack-motions/atlases/atk_NE_atlas.webp` + `atk_NE_manifest.json`
  - 개별 원본 스트립 `v19-all40-attack-motions/strips/hero_<key>_atk_NE_4f_2048x512.png` (40장)
  - 재생 타이밍: 70/70/90/90ms, F3(140ms) 타격에 VFX 생성.
  - 검수 시트: `v19-all40-attack-motions/sheets/all40_attack_motion_sheet_p1.png`, `p2.png` → Drive `02_영웅·악신/`
- **4속성 VFX 아틀라스** (물리/마법·기술 2시트 × 4프레임 = 32셀, 가산 합성, 속성 틴트):
  - `v19-all40-attack-motions/atlases/vfx_atlas_AB.webp` (1024×2048, 256px 셀) + `vfx_manifest.json`
  - 틴트: 불 `#ff7a5c` · 물 `#6fb6ff` · 땅 `#a6d36a` · 바람 `#6ff0d8`
- **피코 v2**: `v20-v26-deck-motion-vfx/v26_pico_v2_full.png`
- 몬스터(미니언·골렘·보스)·시너지 아이콘: `v2-stage/`, `v8-v20-synergy-icons/` 등(게임 반영 완료). 시너지 문양 검수 `v11-v21-roster40-game/synergy_icons_22_check.png` → Drive `02_영웅·악신/`

### 2-2. 타이틀 화면 (v30 현행 = v28 제미나이 A안 배경/UI 분리 + 실시간 Canvas 라이브 타이틀 · v27 GPT 타이틀은 백업 보존)
- **v28 현행**: `v23-title-gemini-compare/gemini_title_A_dark_dusk.png`(1280×720) · `gemini_title_A_portrait.png`(756×1344) → WebP(q90) `v24-v28-prologue-demo/assets/title_v28/title_A_land.webp`(149,256B) · `title_A_port.webp`(173,762B). 게임 `assets/title_v28/`에 배포. 4버튼(`게임 시작`·`불러오기`·`옵션`·`종료`) 실측 픽셀 좌표 → `%` 히트박스(오차 ≤0.02px, 4뷰포트 검증).
- **v27 백업(미사용, 원본 보존)**: 원본 `v22-title-screen/raw/` · 분리 에셋 `v22-title-screen/assets/` (전부 WebP) — 게임 `assets/title/`에 그대로 남아 있음:
  - `title_bg_land.webp` (1536×1024) · `title_bg_port.webp` (1024×1536) — 낮/밤 시간대 옵션은 게임 옵션에서 적용
  - `title_logo.webp` (1171×523 RGBA, "디펜스 아카데미" + 영문)
  - `btn_start.webp` · `btn_load.webp` · `btn_options.webp` · `btn_exit.webp` (683×215 RGBA 4종)
- 검수: `title_assets_check.png`, `title_mockup_concept.png`, `verify/korean_text_check.png`, `after/live/live_*_title.png` → Drive `04_타이틀·UI/`
- 통합·검증 노트: `v22-title-screen/v27_notes.md` (61/61 + 98/98 + 47/47 + 23/23 PASS) → Drive `04_타이틀·UI/`

### 2-3. 1장 배경 (유지)
- `v21-episodes-and-evils/episodes/episode_01_academy_entrance.png` (1320×1173) — **그대로 유지, 건드리지 않음.** → Drive `03_에피소드_컨셉·맵/1장_아카데미/`

### 2-4. 에피소드 배경 8장 (v21) — 참고용
- `v21-episodes-and-evils/episodes/episode_01..08_*.png` (1320×1173 각 1장) — v1 세대 배경. 2장 `episode_02_southern_front.png`는 v21 배경(게이트 7개)이며, 이번 v22의 2장 스테이지 맵 4종과는 **별개 작업**.
- **v28부터 게임 2장은 v22 전용 맵 4종(`assets/ch2/ch2_1~4_map.webp`)으로 교체됨.** v21 `episode_02_southern_front.png`는 더 이상 사용하지 않음.

### 2-5. 악신 5종
- 컨셉 아트 5장: `v21-episodes-and-evils/evils/raw/evil_{vargas,morvein,nibelis,kaonis,arkeon}_concept.png`
- 인게임 투명 도트 v2 (512×512 RGBA): `v21-episodes-and-evils/evils/sprites/evil_*_front_512.png` → Drive `02_영웅·악신/`
  - 니벨리스 v2: 본체(`evil_nibelis_body_512.png`, 463px) + 시계 광배(`evil_nibelis_clock_halo.png`, 뒤 배경 레이어) 분리, 합성본 `evil_nibelis_composite_640.png`
  - 전원 마젠타 잔상 0px (역혼합 언믹싱 키잉)
- 검수 시트: `evils_concepts_sheet.png`, `evils_sprites_sheet.png`, `evils_sprites_sheet_v2.png`, `nibelis_v1_vs_v2_compare.png` → Drive `02_영웅·악신/` (+ GitHub `docs/sheets/` JPEG)
- 메타: `v21-episodes-and-evils/work/evils_manifest.json`

### 2-6. 2장 「타오르는 남부 전선」 (v22) — **8/8 완성 ✅ (v28에서 게임 반영 완료 · 아래 2-7)**
로컬 폴더: `/workspace/downloads/defense-academy/v22-ch2-southern-front/` · Drive: `03_에피소드_컨셉·맵/2장_남부전선/`

| 스테이지 | 컨셉 그림 `concepts/` (1536×1024) | 게임 맵 `maps/` (1320×1173) | 제작 |
|---|---|---|---|
| 2-1 남부 국경 초소 — 성벽과 사막 | ✅ `ch2_1_border_outpost_concept.png` | ✅ `ch2_1_border_outpost_map.png` — **확정** (아치 6개, ChatGPT · 원본 유지) | ChatGPT |
| 2-2 대장장이 마을 — 용암산 대장장이 마을 | ✅ `ch2_2_blacksmith_village_concept.png` | ✅ `ch2_2_blacksmith_village_map.png` (Gemini + 바닥 호모그래피 보정) | 컨셉 ChatGPT / 맵 Gemini |
| 2-3 연합 방어 작전 — 성벽과 용암 | ✅ `ch2_3_allied_defense_concept.png` | ✅ `ch2_3_allied_defense_map.png` (Gemini + 보정 + 바닥 밝기 ×1.3) | Gemini |
| 2-4 용암의 악신 — 화산 폭발 | ✅ `ch2_4_lava_evil_god_concept.png` | ✅ `ch2_4_lava_evil_god_map.png` (Gemini + 보정) | Gemini |

- 파일명 규칙(고정): 컨셉 `concepts/ch2_{1..4}_*_concept.png` · 맵 `maps/ch2_{1..4}_*_map.png` · 원본은 `raw/ch2_X_..._raw.png`, 그 밖의 작업물은 `work/`
- **최종 검수 시트 (8/8)**: `ch2_southern_front_overview.png` (3126×1584) · `ch2_maps_grid_check.png` (1638×1832) → Drive `03_에피소드_컨셉·맵/2장_남부전선/` (+ GitHub `docs/sheets/` JPEG)
- 좌표 가이드 마스크: `work/refs/board_layout_mask.png` (1320×1173) → Drive `03_에피소드_컨셉·맵/2장_남부전선/`
- 진행 메모: `v22-ch2-southern-front/progress.md` · 메타: `work/manifest.json` (28파일 · 크기 · md5)

### 2-7. v28 프롤로그 체험판 — 게임 반영·배포 완료 ✅ (2026-12-25 18:35, 커밋 `9f9b49f`)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=28 · 로컬: `downloads/defense-academy/v24-v28-prologue-demo/`
- **타이틀**: 제미나이 A안 원화 100% 고정 비율 래퍼(가로 16:9 / 세로 9:16 contain + 블러 배경) + 픽셀 실측 히트박스 4개(`.tsHit`, aria-label·호버/액티브/포커스 글로우), 기존 4버튼 기능 연결
- **프롤로그 9스테이지**: `1-1`~`1-5`(1장 아카데미, 기존 낮/밤 마당·1-5 중간 보스) → 1-5 클리어 시 2장 전환 스토리 카드 → `2-1`~`2-4`(남부 전선 전용 맵 4종, 스테이지별 인트로 카드) → `2-4` 바르가스 보스(`evil_vargas_front.webp` 512×512 도트, hp 3900@r8, h=118, 플래시·격파 연출) → 프롤로그 클리어 엔딩(남은 성문·9/9·시간·사용 덱·제3장 예고·타이틀로/다시 도전)
- **시작 지점**: 덱 편성 `CH.1 아카데미부터`(기본) / `CH.2 남부 전선 바로 체험`(2-1 시작, 골드 72·무료 리롤 5·buff cost+4/atk2/hp2/spd2/tank1/bow1/sci1/heal1). 선택 `da_ch_v28` 저장
- **스냅샷**: `da_save_v28`(v·deck·round·gate·gold·buff·shield·reroll·used·ch·time) + `da_save_v27` 호환 마이그레이션
- **에셋(`assets/`)**: `title_v28/title_A_land.webp` 149KB · `title_A_port.webp` 174KB · `ch2/ch2_1~4_map.webp` 214~296KB(1320×1173, q85) · `ch2/ch2_1~4_concept.webp` 82~140KB(960×640, q80) · `ch2/evil_vargas_front.webp` 44KB(512×512 RGBA q92) · `ch2/evil_vargas_concept.webp` 111KB(640×960 q80) · `og-preview.jpg` 126KB(1280×576) — 합계 약 1.8MB. HTML 1,508,791B(약 1.51MB)
- **검증**: `v24-v28-prologue-demo/work/verify_v28.py` → **144/144 PASS** (타이틀 히트박스 4뷰포트 최대 오차 0.02px, CH.2 봇 6회 중 4회 클리어, 콘솔 오류 0·404 0, 회귀 98+ 항목 유지) · 캡처 `v24-v28-prologue-demo/verify_shots/` (v28_title_*.png · v28_title_hitbox_debug.png · v28_deck_ch_select.png · v28_ch2_1_intro.png · v28_ch2_1_map_915x412.png · v28_ch2_4_vargas_boss.png · v28_prologue_clear.png · live 2장)
- **한계**: 안드로이드 실기기 미확인 · CH.1→CH.2 자연 진행 난이도는 봇/시드 검증만(사람 실플레이 튜닝 필요할 수 있음) · 3장 이후 미구현(Coming Soon)

### 2-8. v29 0장 프롤로그 「아리송한 기억」 컷신 — 게임 반영·배포 완료 ✅ (2026-12-25, 커밋 `1f65fa7`)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=29 · 로컬: `downloads/defense-academy/v25-v29-ch0-prologue/`
- **컷신 일러스트 3장** (제미나이 Nano Banana 3, 각 1회 생성 성공 · 검수 후 재생성 0): `raw/prologue_01_vessel_raw.png` · `02_seed_raw.png` · `03_awakening_raw.png`(2688×1512) → 우하단 Gemini 별 워터마크 `cv2.seamlessClone` 제거(shift −160,−40) → `prologue_0*_*.png`(1280×720) · 게임 `assets/ch0/prologue_01_vessel.webp` 21,892B · `prologue_02_seed.webp` 16,776B · `prologue_03_awakening.webp` 84,682B (q84, 합 123,350B ≈ 120KB) · 검수 시트 `ch0_storyboard_sheet.png`
  - 컷1 「기억의 조각 I」: 먹빛·암적색 안개 속 검은 그림자 손들이 무채색 그릇 실루엣을 빚음(악신 얼굴·뿔 없음) · 컷2 「기억의 조각 II」: 어둠 균열에서 내려온 백금빛 광선, 정체 없는 빛의 손끝이 가슴에 작은 빛의 씨앗을 심음 · 컷3 「CH.0 → CH.1」: 눈꺼풀 비네트의 흐릿한 1인칭 시야, 안개 낀 아카데미 석조 아치 회랑 + 4기숙사 깃발(붉은·푸른·황토·초록) · 세 장 모두 글자·로고 0
- **컷신 UX(`#ch0Cutscene`, z-index 65)**: 컷0 암전 `#070509`+재·먼지 캔버스 입자 / 컷1 Ken Burns + sway + 붉은 잔상 펄스 + 블러→선명→흐림 / 컷2 암전 플래시 + 금빛 보케 상승 / 컷3 눈꺼풀 오픈(2.3s) + grayscale .96→.12 + 아침 빛 먼지 / 탭·클릭·Space·Enter로 다음 컷, 각 컷 1초 페이드인, 자동 전환 없음, 우상단 `건너뛰기 ▶|`(Esc)
- **흐름**: 타이틀 `게임 시작` → (첫 방문) 컷신 → 컷3 `1장 시작하기` → `#ch0Card` 「제1장 — 색을 잃은 입학생」 1.5초 → 덱 편성(CH.1 자동 선택 · `#dkChTag` `1장: 색을 잃은 입학생` 배지 · 토스트) → `1-1`. 덱 화면 `#dkCh0Replay` `↻ 0장 프롤로그 다시 보기`(컷신 재생), `CH.1`/`CH.2` 버튼 유지
- **저장**: `da_ch0_seen_v29`(완료·건너뛰기 모두 `1`, 이미 본 방문은 `게임 시작`→바로 덱) · 옵션 `저장 데이터 초기화` 시 함께 삭제(& CH.1 복귀) · `da_save_v28`·`da_save_v27`·`da_deck_v26`·`da_opts_v27`·`da_ch_v28` 그대로 유지
- **사운드**: `da_opts_v27` 음소거·효과음 볼륨 존중, 컷마다 낮은 WebAudio 드론 + 여린 종소리
- **엔딩 수정**: 프롤로그 클리어 `제3장 예고` → `별빛 아래의 아카데미... Coming Soon` (기존 `침식되는 숲으로...` 오표기 정정; 4장이 생명을 삼키는 숲)
- **검증**: `v25-v29-ch0-prologue/work/verify_v29.py` → **71/71 PASS** (`verify_v29_results.json`). 4뷰포트(1280×720·915×412·412×915·360×740)에서 타이틀→컷0~3→`1장 시작하기`→타이틀 카드→덱(CH.1·배지)→1-1 통과, 타이틀 히트박스 최대 오차 0.02px, 건너뛰기·재방문·다시 보기·초기화 후 재재생·엔딩 문구·회귀(40명·22시너지·16장 덱·9스테이지·바르가스·`da_save_v28`) PASS, 콘솔 오류 0·404 0. HTML 1,530,040B(약 1.53MB)
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium 4뷰포트만) · 컷신 일러스트 속 인물은 정체 없는 실루엣(후속 7장 공개 전까지 의도적) · 3장 이후 미구현

### 2-9. v30 움직이는 메인화면(실시간 Canvas 라이브 타이틀) — 게임 반영·배포 완료 ✅ (2026-12-26, 커밋 `3d2a7c1`)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=30 · 로컬: `downloads/defense-academy/v27-v30-live-title/`
- 사용자 결정: 시안 B(실시간 HTML5 Canvas 오버레이) 채택 + "적이 더 많이 몰려오게 · 너무 빠르지 않게 · 루프 유지 · 공격 이펙트 때 몬스터가 죽거나 다리 아래로 떨어지는 모션" 요구 반영
- **세로 클린 배경 신규 제작**: `title_A_port_clean_bg.png` (756×1344) — `images` 편집 모드 1회 생성으로 로고·4버튼만 제거(글자·UI 잔존 0, 1회 성공·재생성 0). 중앙 성채·깃발·화산·다리 영역 원본 대비 diff mean 1.68(pct>20 = 0%)
- **배경/UI 분리 에셋 (`assets/title_v30/`, 기존 `assets/title_v28/`·`title/`·`ch0/`·`ch2/` 불변 보존)**:
  - `title_bg_land.webp` 1280×720 106,814B (q90) · `title_bg_port.webp` 756×1344 120,596B
  - `title_ui_land.webp` 1280×720 RGBA 76,188B · `title_ui_port.webp` 756×1344 RGBA 115,144B — |원화 − 클린 배경| 차이맵 알파 + 강마스크(d>15 close·hole-fill·소형 성분 제거) + 0.65px 페더. 클린 배경 위 재합성 오차 mean 0.18/p99 5.1(사실상 픽셀 동일)
  - 합계 **418,742B (409KB)** = v28(315KB) 대비 **+94KB**, 추가 영상 **0MB**
- **캔버스 레이어**: `배경 webp → <canvas class="tsFx" pointer-events:none> → .tsScrim(로고·버튼 뒤 다크 그라데이션) → UI webp → 투명 <button class="tsHit">×4`. 히트박스 `%` 좌표·동작 v28/v29와 완전 동일(4뷰포트 최대 오차 0.023px)
- **적 군세**: 가로 동시 활성 63~68(목표 56~72, 68 풀) · 세로 38~42(목표 32~48, 42 풀). 실루엣 5종(꼬마·후드 망령·중갑 덩치·돌격형·창/깃발병), 3~4열 법선 오프셋(다리 위 0.70×), 원근 크기(가로 24→14px·세로 25→15px), 보행 바운스, 횃불 38%
- **행군 속도**: 27~33 px/s(평균 30) — 실측 가로 27.6~28.4 · 세로 28.1 px/s. 가로 536.5px 경로 완주 **17.9초**(v26 88px/s·6초의 1/3), 세로 1171.7px 경로 39.1초
- **루프**: `dt=min(rawDt,0.05)` 고정 스텝 + 연속 스폰 풀(제거 시 0.15~0.85s 뒤 협곡 입구에서 충원) + **pre-warm**(가로 22초·세로 30초 시뮬레이션 후 첫 프레임 — t=0부터 군세·탄막 교전 진행 중). 구름 드리프트·화산 연기 퍼프·용암 8점 맥동·4기숙사 깃발 물결·횃불 8/10개 플리커·불티·재·안개·가는 가지형 번개(1.3px+분기 1.0px, 3.8~8.8초 간격)
- **전투 연출**: 성탑 5곳에서 4속성 탄막(불 `#ff7a5c` 포물선·물 `#6fb6ff` 냉기·땅 `#a6d36a` 초승달·바람 `#6ff0d8` 리본)이 살아 있는 적을 리드해 발사 → 코어 플래시 + 충격파 링 + 스파크 → 반경 내 1~3(세로 1~2)마리 히트 플래시·넉백 → **사망 소멸**(전환 기울기+스쿼시+재·연기·속성 불티, 0.65~1.05s) 또는 **추락**(가로: 아치 다리 index 6→10, 낙하 방향 다리 중앙 x=866 유도 / 세로: 협곡 절벽 계단 index 12→36 → 오른쪽 협곡) 62~66% 확률, 포물선+중력+회전+원근 축소(0.56)+안개 페이드 0.9~1.4s, 횃불병은 불티 궤적 동반
- **실측(검증 12초 창)**: 가로 탄막 14발·명중 14·사망 22·추락 8 / 세로 탄막 12~13발·사망 15·추락 5 (헤드리스 60fps)
- **접근성·안전**: `visibilitychange` 시 rAF 정지·복귀 재개, `hideTitle` 시 rAF 완전 정지(프레임 증가 0), `prefers-reduced-motion: reduce`면 캔버스 미생성(alpha 0)·정적 배경+UI만. 신규 옵션 없음(`da_opts_v27` 무충돌)
- **검증**: `v27-v30-live-title/work/verify_v30.py` → **85/85 PASS** (`verify_v30_results.json`) · 4뷰포트(1280×720·915×412·412×915·360×740) 라이브 타이틀→게임 시작→0장 컷신(엔진 정지)→건너뛰기→덱→1-1 · 옵션/불러오기/종료 · CH.2→2-4 바르가스→클리어 엔딩 · 덱→타이틀 재개 · visibilitychange · reduced-motion · `da_opts_v27` 초기화 · 콘솔 오류 0·404 0. HTML 1,584,241B
- **프리뷰 영상·시트**: `v30_live_title_land_10s.mp4` (1280×720·24fps·10.0s·H.264 faststart·1.52MB) · `v30_live_title_port_10s.mp4` (412×916·24fps·10.0s·0.71MB) · `v30_verify_sheet.png` (초기·명중+추락 확대·10초 뒤·세로 + 실측 수치) · 캡처 `verify_shots/v30_1280x720.png`·`v30_915x412.png`·`v30_412x915.png`·`v30_360x740.png`·`v30_reduced_motion_1280x720.png`
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium 4뷰포트만) — 실기기 프레임·발열 체감은 사용자 확인 필요 · 세로는 계단 지그재그가 길어 완주 39.1초(속도는 가로와 동일 27~33px/s) · 세로 추락 일부는 '게임 시작' 버튼 뒤로 지나가며 사라짐

### 2-10. v31 0장~1-1 스토리·실전 튜토리얼 연동 — 게임 반영·배포 완료 ✅ (2026-12-26, 커밋 `6cdb649`)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=31 · 로컬: `downloads/defense-academy/v28-v31-ch1-intro-tutorial/`
- 사용자 요청(`#18144`): "게임 시작을 누르면 프롤로그가 자동으로 플레이되고 프롤로그 이후 자동으로 스토리가 진행됐으면해(오른쪽 상단에 스킵버튼) 1장 스토리가 시작되면 기억을 잃은 플레이어를 주인공 일행 중 루크가 발견하고 학교로 데려오고 … 교직원 중 악신 추종자가 입학을 제안 … 속성석 판정에서 검정·흰색이 반복 반응하며 폭주 >> 튜토리얼 시작, 카드 구입·배치·미니언 출현·시너지 효과 설명 → 지휘관 클래스임이 밝혀짐"
- **일러스트 4장 (`images` CLI 1회 생성 성공 · 재생성 0 · 글자·워터마크 0)**: `raw/ch1_0{1..4}_raw.png`(1344×756) → `ch1_0*.png`(1280×720) → 게임 `assets/ch1_intro/` WebP q82 — `ch1_01_luke_finds.webp` 84,384B(새벽 안개 아카데미 앞, 루크가 쓰러진 주인공에게 손을 내밂 · 실제 게임 루크 외형 일치) · `ch1_02_faculty_proposal.webp` 111,326B(중앙 강당, 4기숙사 깃발·스테인드글라스, 온화한 미소의 안경 쓴 중년 로브 교직원 — 복선용 촛불·그림자) · `ch1_03_stone_berserk.webp` 148,966B(속성석이 4원소 색이 아닌 흑·백 에너지로 균열·폭주) · `ch1_04_commander_awakening.webp` 131,482B(방패·지휘봉·빛줄기 은빛 지휘관 문양 현현) — **합 476,158B ≈ 465KB** (q82 · 목표 30~90KB보다 큰 2장은 디테일이 많은 밝은 장면 탓)
- **교직원 가칭 '발터'** — 정식 이름·정체 미정(추후 변경 가능) · 코드 주석 `가칭(정식 이름·정체 미정, 추후 변경 가능)` · **스포일러 금지**: 악신 추종자임을 직접 말하지 않고 온화한 미소·"그릇은 스스로 빛을 택하는군" 복선 1줄로만 처리
- **자동 진행 컷신**: 0장 프롤로그(기존 4컷)에 글자 수 기반 자동 타이머(`ch0DurOf` 3.6~5.4초) + 하단 3px 진행 바(`#ch0AutoBar`) 추가 · 1-1 스토리 `#ch1Cut`(3장면 17줄 · 같은 자동 진행 `c1Dur` 3.2~5.2초 · 탭 즉시 넘김 · Space/Enter/Esc) · 화자별 대화창: 내레이션=중앙 하단 다크 자막 바(`#c1NarrBar`), 루크=`heroes40_game_atlas_v2.webp` SW(0,0) 도트 초상(`#c1Port`), 나=`?` 문양, 발터=안경 쓴 실루엣 SVG 배지 · 우상단 `건너뛰기 ▶|`
- **속성석 폭주 연출**: 1-1 3장면 3번째 줄부터 `#ch1Cut.berserk` — `#c1FlashW`(흰 섬광, 0.36s steps 0~49.9%)↔`#c1FlashB`(검은 섬광 50~100%) 번갈 반짝임 + `#c1Art` 화면 흔들림(c1Shake) + low sawtooth 사운드 · 마지막 줄 뒤 자동으로 실제 전투 화면(튜토리얼)으로 전환
- **흐름**: 타이틀 `게임 시작`(항상 0장부터) → 0장 자동 → (건너뛰어도) `#ch0Card` 제1장 타이틀 카드 → 1-1 스토리 → 실전 튜토리얼 → 지휘관 각성 → 덱 편성(`da_ch1_intro_seen_v31`=`1`, CH.1 · 토스트) → `이 덱으로 시작` → **`1-2`부터** (1-1은 튜토리얼로 대체 · `reset()`의 `round=1`). 건너뛰기 4곳: 0장 중→카드+1-1 스토리 / 1-1 중→튜토리얼 / 튜토리얼 중→지휘관 1줄 요약 카드(`#ch1Card`)→덱 / 각성 중→덱. 덱 `#dkCh0Replay` 문구 `↻ 0장~1-1 스토리 다시 보기`(재생은 전체 흐름)
- **실전 인터랙티브 튜토리얼 (`TUT`, `#tutLayer`)**: 실제 상점·보드·전투·시너지 UI 위에 스포트라이트 링(`#tutSpot` / 보관 카드 보조 링 `#tutSpot2`, 9999px 반지름 그림자로 주변 디밍) + 말풍선(`#tutBubble` STEP n/4 · 버튼 `#tutBtn`) · 시작 골드 20 · 고정 상점 `['루크','레온','이그젤','브란']`(불 기숙사) · `tutLayoutBubble`가 뷰포트·타깃·건너뛰기 버튼을 피해 후보 위치 자동 선택(가로=상점 아래 빈 공간/보드 아래, 세로=보드 상단 띠)
  - **Step 1 카드 구입**: 루크 카드 스포트라이트 → 실제 `buy()`로 골드 20→17 · 보관함 루크
  - **Step 2 전장 배치**: 타일(3,6) 스포트라이트 + 보관 루크 보조 링 → 선택 후 타일 탭 → 실제 `place()` · `team=[루크(3,6)]`
  - **Step 3 미니언 출현**: 속성석이 부른 흑백·혼돈 미니언(기존 `지각` 스프라이트에 `filter: grayscale(1) contrast(1.12) brightness(1.12)` + 흑/백 링 · 상단 출현 구역에 흑↔백 파동·균열 글로우 `TUT.drawBG` · 파도 시작 흑백 플래시 `TUT.drawFx`) 1파(3마리, 통로=루크 통로) 자동 교전 → 교문 10/10
  - **Step 4 시너지 효과**: 레온 영입(골드 18→14)·타일(2,6) 배치 → 실제 `SYN` 발동: **불 기숙사 2명 → 공격력 +15%**, **전사 2명 → 공격력 +10%** (`mod(luke).atk=0.25` · `atkVal 32→40`) — `#synbar`의 `불 2/3`·`전사 2/3` 배지 점등·펄스, 그 칩에 스포트라이트, 말풍선에 실제 효과 수치(`SYN`·`MN`에서 생성) + `전투 계속 ▶`(0.65초 아밍 가드·7초 자동) → 흑백 미니언 2파(낙서·지각 짝 8마리) 격퇴(교문 10/10) → 자동으로 각성 컷신
  - **소프트락 방지**: 골드 부족 시 자동 보충(`tutSafety`) · 지정 카드/단계만 구매·배치 허용(`allowBuy`/`allowPlace`) · 판매·리롤·속도·전투 시작·타이틀 복귀 차단 · 드래그 이동 차단 · 타임아웃 9999초
- **지휘관 각성 (`#ch1Cut[data-set=awaken]`)**: `CLASS AWAKENED · 지휘관 COMMANDER · 무채색 — 모든 원소를 이끄는 자` 배너 + `ch1_04` · 6줄 자동(루크 환영 · 발터의 의미심장한 1줄) → 덱
- **기타**: 1장 타이틀 카드 폰트 통일(`.ch0CardT`·`.ch0Line`에서 Georgia 제거, `Noto Serif CJK KR` 우선 — 숫자 `1`·한글 폰트 섞임 수정) · 옵션 초기화 시 `da_ch1_intro_seen_v31`도 삭제 · CH.2를 골라 둔 유저의 선택은 각성 완료 후에도 유지 · v30 타이틀 마크업·엔진 JS **바이트 단위 동일**(`S06`/`S07`), 기존 `assets/` 전부 불변
- **검증**: `v28-v31-ch1-intro-tutorial/work/verify_v31.py` → **90/90 PASS** (`verify_v31_results.json`) — 1280×720 **풀 오토**(탭 0회: 0장 4컷 3.86/5.49/5.71초 간격 자동 → 카드 → 1-1 17줄 자동 · 흑백 번갈 반짝임 표본 확인 → 튜토리얼 진입까지 100.7초) · 스킵 4종 + 다시 보기 · 실전 튜토리얼 실제 클릭/탭 완주(구매→배치→미니언→레온→시너지→격퇴→각성→덱→1-2) · 4뷰포트(412×915·915×412·1280×720·360×740) 말풍선·스포트라이트·건너뛰기 버튼 지오메트리(뷰포트 안·타깃/버튼과 비겹침·클리핑 0·오버플로 0) + 컷신 레이아웃 · v30 회귀(히트박스 0.016px·군세 63~68·탄막/사망/추락·reduced-motion·visibilitychange·옵션/종료/불러오기·CH.2→2-4 바르가스→9/9 엔딩) · 콘솔 0·404 0. HTML 1,632,203B
- **라이브 검증**: `live_check_v31.py` → **30/30 PASS** (`verify_v31_live_results.json`) — HTTP 200·로컬과 sha256 일치(`be016d48…`)·Pages build `built`(6cdb649)·에셋 20종 200·1280 라이브 풀 라우트(타이틀→0장→1-1→튜토리얼 실조작 완주→각성→덱→1-2)·412/915 모바일 뷰포트·콘솔 0·404 0
- **검수 시트·캡처**: `v31_story_storyboard_sheet.png`(1920×1496 — 0장→카드→1-1 3장면→각성 + 모바일 컷신) · `v31_tutorial_steps_sheet.png`(1920×1496 — 튜토리얼 4단계 1280 + 412·915) · `verify_shots/v31_*.png`(풀 오토 · 컷신 · 각 뷰포트 튜토리얼) · 라이브 `v31_live_*.png` → GitHub `docs/sheets/*.jpg` 미러
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium 4뷰포트만) — 실기기 터치 체감·스토리 17줄 자동 100초 템포·사운드 음색은 사용자 확인 필요 · 세로 모바일에서는 말풍선을 보드 상단 띠(출현 구역) 위에 띄움 · 교직원 이름 '발터'는 가칭(7장 공개 시 변경 가능) · 3장 이후 미구현

---

### 2-11. v33 영웅 스킬·방어력·상태이상·시너지 개편 — 게임 반영·배포 (2026-12-26, 커밋 `c75f5fe`)
- **새 데이터 파일 `data/hero_kits.js`** (index.html이 불러옴, 삭제 금지): 영웅 40명의 성장 타입·마나 총량·방어력·액티브 스킬, 적 방어력, 상태이상 적, 시너지 세부값. **성장 타입 배정과 GDD에 적힌 시너지 수치 외의 값은 전부 테스트용 임시값**
- **마나·스킬**: 1초에 8씩 충전, 가득 차면 자동 사용
- **방어력**: 받는 피해 = 공격 × 100/(100+방어력). 화상은 방어력 무시
- **상태이상 적(2장부터, 이름 임시)**: 불씨 낙서(화상) · 재 지각(공격 속도 감소) · 용암 골렘(기절)
- **시너지**: 22종을 GDD v0.4에 맞춤. 사용자 결정으로 GDD와 다른 것 — 용족(1명 공격력 증가, 3명 고룡 브레스), 학생회(2/4명, 주변 칸 아군 있으면 공격 속도 증가), 아웃사이더(혼자 모든 능력치 증가, 2명 모두 감소)
- **전용 그림 필요**: 고룡(지금은 코드로 그린 임시 그림), 상태이상 적 3종(기존 그림에 색만 입힘)
- **남은 버그**: 불러오기 시 배치 영웅·벤치 소실 · 바르가스가 교문을 통과해도 클리어 · 엔딩 `타이틀로` 버튼(`pcTitle` id 중복) · 타이틀을 열어도 전투 시간 진행

---

### 2-12. v34 v33+v32 병합 — 무한모드 · 일반 병종 4종 · 1-2 출격 스토리 직행 · 44장 순차 해금 (2026-12-26 18:00, 커밋 `421d6d0`)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=34 · 로컬 산출물: `downloads/defense-academy/v29-v32-endless-unlock-soldiers/` (`v34_notes.md` · `work/verify_v34.py` · `work/live_check_v34.py` · `verify_shots/v34_*.png`)
- **병합 경위**: v32 작업물(사용자 요청 `#18204`)은 v31 `index.html` 위에 만들어져 있었는데, 그 사이 저장소에는 클로드의 **v33(`c75f5fe`)**이 먼저 배포됨 → 사용자 확정에 따라 **v33 위에 v32 기능을 병합해 v34로 배포**(v33 기능 100% 보존, 사용자 지시).
- **v33 보존**: `data/hero_kits.js` **파일 불변**(sha256 `0de51016…`, 40명 키트) · 성장 유형 5종 · 40명 마나(초당 8)/액티브 스킬 · 방어력 `defMul`/`ENEMY_DEF` · 상태이상 적 3종(`STATUS_FOES`) · 시너지 22종(속성 4·직업 6·특성 12) GDD 개편 · v33의 루크/테오/잭/피코 등 공격 수식·`start()` 초기화(`mp`·`dev`·`ccT`)·`comboTick` 그대로 (병합 시 v33에서 바뀐 앵커 4곳만 재적응: trait 표·웨이브 클리어 블록·dmg 수식·`dcardEl`).
- **새 데이터 `data/basic_kits.js`** (hero_kits.js 다음에 로드, `Object.assign(KITS,…)`): 일반 병종 4종 키트 — `불검병`(일반형, 마나 70, def 10, 불꽃 검격: 앞 1명 200%+화상 2초) · `물창병`(70/12, 밀물 찌르기: 같은 열 뒤쪽 3타일 180%) · `땅방패병`(80/16, 철벽 방패: 본인 최대체력 15% 보호막 4초) · `바람궁병`(60/5, 연속 사격: 앞 1명 160% 2회). KITS 총 **44개**(영웅 40 + 일반병 4). 수치는 v33 임시값 규칙을 따름.
- **일반 병종 4종 (1코스트 · 속성별 기본 아카데미 병사 — 생성 출처: Gemini(Nano Banana 3) 브라우저 생성)**: `불검병`(불·전사·HP 180/ATK 18/SPD 1.0/RNG 1.2 · 불꽃 검격: 3타 125%+화상 2초 8%/초) · `물창병`(물·수호자·210/15/1.1/1.4 · 밀물 찌르기: 3타 시 사거리 안 다른 적 60%) · `땅방패병`(땅·수호자·260/10/1.2/1.1 · 철벽 방패: 피격 3회마다 2초 받는 피해 -15%, `tb(D,.15,2)`) · `바람궁병`(바람·사수·130/17/0.9/2.6 · 연속 사격: 4타 2연사 각 55%)
  - 아틀라스 `assets/units_basic/basic_units_atlas.webp`(448×224, 4열×2행 112px 셀 — 0행 SW 앞모습/카드, 1행 NE 뒷모습/전장, lossless 69,826B) · 512 원본 `basic_units/{bul,mul,ttang,baram}_{sw,ne}_512.png` · 원본 `basic_units/raw/*_sheet_raw.png`(2048×2048, 제미나이) → 마젠타 `#FF00FF` 역혼합 키잉(unmixing+despill, 잔상 **0px** 실측, 8셀 전부) · 우하단 ✦ 워터마크 제거 · 기존 `heroes40_game_atlas_v2.webp`·`atk_NE_atlas.webp`·`vfx_atlas_AB.webp` 불변 · `이미지 생성은 images CLI가 아니라 브라우저 Gemini(Nano Banana 3) 사용`(사용자 지시 `#18246`; 로컬 CLI 생성본은 `work/deprecated_local_gen/`에 격리, 미사용)
  - `일반병` 시너지: 2명 HP +15%·ATK +10% / 4명 HP +30%·ATK +25% (`SYN.trait.일반병`) — v33 속성/직업 시너지와 합산(예: 불검병 5인 편성 시 불 2 공격력 +15%·전사 2 관통 +10%·일반병 4 HP +30%·ATK +25% → `mod(불검병).atk=0.40, pierce=0.10, hp=0.30`). 시너지 아이콘은 CSS 배지(`.ic.ic-basic`) · 상점 카드(1코스트 표기·잘림 0)·구매·배치·합성(★→★★→★★★)·공격(기울기 모션 + 4속성 VFX: slash_arc/ground_shockwave/arrow_projectile) 전부 동작.
  - 코스트 1 가중치 상점 확률표(`WT`에 1코 추가) · 덱 편성 합계에 1코 표시(1코 x · 2코 x · 3코 x · 4코 x) · 44장(영웅 40 + 일반병 4) 로스터.
- **메인화면(타이틀) `무한모드` 버튼**: 기존 `title_ui_land/port.webp` 불변 + 별도 오버레이 레이어 `assets/title_v30/title_ui_endless_land.webp`(1280×720)·`title_ui_endless_port.webp`(756×1344) — 기존 '불러오기' 프레임(흑철 금속+금빛 모서리 리벳) 복제·'무한모드' 텍스트는 Noto Serif CJK KR 금빛 그라데이션. `게임 시작` 위 5버튼 스택(간격 10px), 기존 레이어와 알파 겹침 **0px** · 4뷰포트(1280×720·915×412·412×915·360×740) 비겹침·클리핑 0·히트박스 오차 ≤0.02px(`#tsEndless` data-box 512,390,767,436 / `#tsEndlessPort` 196,857,561,923, elementFromPoint 5/5) · v30 라이브 타이틀 엔진 100% 유지.
- **무한모드**: 타이틀 → 즉시 덱 편성(∞ 무한모드 배지 + 최고 기록 `da_endless_best_v32`) → **44장 전면 해금**(추천/커스텀 16덱, 일반병 4종 포함 가능) → 라운드 0부터, 10라운드 이후 절차 웨이브(HP×(1.5+0.3r)·D×(1+0.12r), 5라운드마다 보스/바르가스 교대), 교문 함락 시 종료 모달 + 최고 라운드 저장(`#endlessEnd`, 다시 도전/타이틀) · `MODE='story'|'endless'`로 스토리 해금·세이브(`da_save_v28`)와 완전 분리(무한모드에선 스냅샷 저장 안 함). `verify_v34` 실측: 10라운드 클리어 → 라운드 11 진입, 14라운드 보스·19라운드 바르가스, 12웨이브에서 교문 함락 → `da_endless_best_v32='12'` 신기록 배너.
- **튜토리얼 → 1-2 출격 스토리 → 1-2 전투 직행**: 타이틀[게임 시작] → 0장 자동 4컷 → 제1장 카드 → 1-1 스토리 자동 17줄 → 실전 튜토리얼(루크+레온) → 지휘관 각성 6줄 → **`#ch1PostCut` 1-2 출격 스토리**(5줄: 발터(교직원·가칭) → 루크 → 내레이션 → 안내 자막 "※ 스토리를 진행할수록 새로운 영웅 동료가 합류합니다. (우측 상단 편성으로 언제든 교체 가능)" · 자동 진행 또는 우상단 `건너뛰기 ▶|`) → **곧바로 1-2 전투 화면**(덱 화면 안 거침, 해금 10장 자동 풀·라운드 1 준비 상태) · 전투 중 언제든 상단 `편성` 버튼(`#rosterBtn`, 대기 중 활성)으로 동료 확인·교체.
  - 신규 일러스트 `assets/ch1_intro/ch1_05_first_mission.webp`(1280×720 q82 166,902B; 루트 PNG 1,594,971B) — **Gemini(Nano Banana 3) 16:9 생성**, 아카데미 훈련장 안뜰 아침, 루크·동기들(라비/모아/다몬/루안)+일반 병사 4종 정렬, 글자·워터마크 0(우하단 ✦은 `cv2.seamlessClone`로 제거, 잔여 밝은 별 픽셀 0).
- **스토리 순차 해금(44장, `da_unlock_v32`)**: 초기 10장(루크·라비·레온·모아·다몬·루안 + 불검병·물창병·땅방패병·바람궁병) → `1-2` +3(이그젤·포롱·모스=13) → `1-3` +3(브란·유나·엘라=16) → `1-4` +4(아일라·레인·루루·제트=20) → `1-5` +3(셀린·세아·리에=23) → `2-1` +3(잭·리아·시온=26) → `2-2` +3(피아·톨리·키오=29) → `2-3` +4(노아·니아·베른·카이=33) → `2-4` +4(루비·네리스·피코·아르=37) → 3~5장 예정 7명(니코·테오·미오 / 하린·미레아·세린 / 로웬)은 프롤로그 내 잠금 유지. 클리어 시 **🎉 새 동료 합류!** 모달(`#unlockModal`) · 잠금 카드는 어둡게+🔒+조건 배지(탭 시 조건 토스트만) · 상점 풀은 해금분만(해금 ≤15장이면 해금 전원 자동 편성, 16장 이상이면 자동 16덱/저장 덱, **미해금 노출 0건** — deal 150회 실측) · CH.2 바로 체험은 23장 해금 상태(1-2~1-5 클리어 반영) · 옵션 `저장 데이터 초기화` 시 `da_unlock_v32`·`da_endless_best_v32`도 삭제. 세이브 키 호환: `da_unlock_v32`, `da_endless_best_v32`, `da_ch1_intro_seen_v31`, `da_save_v28`, `da_ch0_seen_v29` 유지.
- **버전 라벨 v34**: `<title>디펜스 아카데미 (프로토타입 v34)</title>` · description/og/twitter 3곳 · `og-preview.jpg?v=34` · 덱 화면 `v34` · `data/hero_kits.js?v=34` + `data/basic_kits.js?v=34`.
- **검증**: `work/verify_v34.py` → **98/98 PASS** (`verify_v34_results.json`; 기존 v32 93항목 + v33 회귀 5항목 — KITS 44(40+4)·성장/방어/마나/스킬, 루크 액티브 발동(`casts=1`,`mp=0`)+방어력 피해식 `100×100/(100+22)`, 2장 웨이브5 '불씨 낙서' 스폰·상태이상·무오류, 일반병 방어력 `100×100/(100+16)`, 콘솔 0·404 0) · 4단계 실행(static,regress 25 · title,endless 46 · skips,unlock 46 · story 29).
- **라이브 검증**: `work/live_check_v34.py` → **26/26 PASS** (`live_check_v34_results.json`) — `?v=34` HTTP 200·로컬과 sha256 일치(`e161827e…`)·Pages build `built`(421d6d0)·에셋 24종 200 + `data/hero_kits.js`·`data/basic_kits.js` 200·sha 일치 · 라이브 타이틀 5버튼·KITS 44 · 무한모드 44장→라운드 10+→기록 12 · 스토리 스킵→1-2 출격 스토리→1-2 전투(10장 풀)→해금 배너(13장) · 412×915·360×740·915×412 타이틀+무한모드 탭 · 콘솔 0·404 0.
- **검수 시트**: `basic_units_sheet.png`(1920×1830 — 일반 병종 4종 SW/NE 512 확대·스탯·고유 능력·아틀라스 2×·전장/전투 캡처) · `v34_title_endless_sheet.png`(1920×1076 — 4뷰포트 타이틀+버튼 확대) · `v34_flow_and_unlock_sheet.png`(1920×1546 — 각성→1-2 출격 스토리→1-2 전투 직행·잠금/해금 동료·해금 배너·프롤로그 엔딩·무한모드) → GitHub `docs/sheets/v34_*.jpg` 미러(505KB·337KB·687KB) · `verify_shots/v34_*.png`(22장) · 라이브 `v34_live_*.png`(9장).
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium 4뷰포트) — 무한모드 버튼 터치 크기·1-2 출격 스토리 자동 템포·일반 병종 스프라이트 112px 가독성은 실기기 확인 필요 · 일반 병종 4종의 키트 수치(마나 60~80, def 5~16, 액티브)는 v33 임시값 규칙에 따른 초안 · 2-11에 적힌 v33의 남은 버그 4건은 이번 병합에서 손대지 않음 · 3장 이후 스토리·해금은 미구현(예정 7명 잠금 유지).

### 2-13. v35 UI UX Pro Max 감사(레트로 픽셀 RPG 통일) · 일반 병종 16종 · 스토리 진행도 기반 영웅 모집 (2026-12-26 19:45, 커밋 `4acf22d`)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=35 · 로컬 산출물: `downloads/defense-academy/v30-v35-ui-audit-16units-story-recruit/` (`ui_audit_v35.md` · `work/build_v35.py` · `work/verify_v35.py` → `verify_v35_results.json` · `work/live_check_v35.py` → `live_check_v35_results.json` · `work/process_basic_units_v35.py` → `basic_units_v35_process_report.json`)
- **사용자 요청(2026-12-26 18:12 `#18432`)**: ① "디펜스아카데미 전체적인 ui디자인 스킬사용해서 점검해주고" ② "현재 라운드 진행에 따른 영웅 추가말고 영웅들은 스토리진행도에 따라 모집되게 해줘 그 전까지는 주인공파티 4명에 속성별 검병, 방패병, 궁수, 사제(힐러) 이렇게 구성할수있게해줘" + 후속 지시(`#18511`) "메인화면 웅장한화면 말고 전처럼 픽셀그래픽으로 다시 수정해줘, ui 도 그에 맞게 바꿔줘" → 최초 브리프의 다크 판타지(`#0b0e14`) 통일은 **v27 레트로 픽셀 타이틀 복원 + 레트로 픽셀 RPG 테마**로 대체.
- **타이틀(v27 픽셀 복원 + 5번째 버튼)**: `assets/title/`(title_bg_land/port·title_logo·btn_start/load/options/exit 원화 그대로) 복원 + 신규 **∞ 무한모드** 버튼 `assets/title/btn_endless.webp`(683×215 — btn_load 프레임을 보라 계열로 색조 이동 + '∞ 무한모드' 라벨, v27 버튼 톤). v30 라이브 타이틀 `assets/title_v30/` 은 **파일 보존**(화면에서 내리고 `showTitle/hideTitle` 에서 엔진 호출 중지). 가로 2×2+중앙 1 / 세로 5단 — 4뷰포트(1280×720·915×412·412×915·360×740) 겹침·잘림 0·이미지 683px 로드·내부 버튼 전부 히트 확인. 옵션·불러오기(빈 상태 토스트)·종료 모달·게임 시작·무한모드 동작 유지.
- **UI UX Pro Max 감사**(`work/uiux/` 9건 조회 — style·color·ux 4종·typography·web·design-system → `ui_audit_v35.md` 전/후 표): 보이는 텍스트 <11px v34 40/19/22(1280 덱·커스텀·전투)~239건(360 커스텀) → **0건 전 뷰포트**(CSS 선언 56→0) · 카드 텍스트 잘림 0(v34 915×412 2건) · `#bar` 간격 6→**8px**·최소높이 36~40→**44px** · 보관 라벨 `보관 · 구매한 영웅` **1줄**(132px 네이비 슬롯 바 + 점선 `빈 슬롯`) · 토스트 4뷰포트 모두 컨트롤·보드 비가림 · `prefers-reduced-motion: reduce` 0→1블록 · `:focus-visible` 골드 아웃라인 · 중복 `id="pcTitle"` 2→1(`pcTitleBtn` 분리, 프롤로그 클리어 '타이틀로' 동작 실측) · `:root` 16토큰(양피지 `#f4ebd3`/`#eadcc0` · 네이비 `#1e2942`/`#2a3656` · 우드 `#3a281d` · 골드 베벨 `#c8922f`/`#f5d57a` · 하드 섀도 `0 3px 0 #1f1712`) · 버튼 4색(전투 시작 앰버·리롤 로열블루·판매 버건디·속도/편성/◀타이틀 다크브라운·슬레이트) · 카드 ATK `Math.round` 정수화(SPD 초 단위 1자리 유지·'s' 접미 제거) · 412 세로 `#dkChBar` 로 인한 뷰포트 확장(488px) 수정 → innerWidth 412.
- **일반 병종 16종 = 4직업(검병·방패병·궁수·사제/힐러) × 4속성(불·물·땅·바람)**, 전부 1코스트·`일반병`·`일반형`(`data/basic_kits.js`, `hero_kits.js` 다음 로드):
  - 검병(전사, def 9~11, 마나 70): 불검병(기존)·물검병·땅검병·바람검병 / 방패병(수호자, def 15~17, 마나 80): 불방패병·물방패병·땅방패병(기존)·바람방패병 / 궁수(사수, def 5~6, 마나 60): 불궁병·물궁병·땅궁병·바람궁병(기존) / **사제(지원가, def 8~10, 마나 70, `heal` 태그)**: 불사제(회복+공격력 버프)·물사제(대량 회복)·땅사제(회복+보호막)·바람사제(회복+공속 버프) — 평타 주기 회복 + 액티브 `heal low n1` + 속성 보조.
  - **신규 13종 = Gemini(Nano Banana 3) 브라우저 생성** 2×2 시트 7장(`basic_units/raw/sheet1..7_*_raw.png`, 2048×2048) → 마젠타 `#FF00FF` 역혼합 키잉 + 프린지 despill(512 원본 0/0px · 아틀라스 0/0px 실측) → ✦ 워터마크 제거 → 512 정규화(bbox 높이 470·발끝 494) → **아틀라스 `assets/units_basic/basic_units_atlas_v35.webp`(1792×224 · 16열×2행 112px lossless, 314,956B)**. 재활용 3종은 v29~v34 자산 그대로. `물창병` 은 4직업 체계 밖으로 **게임 풀·상점·덱·코드에서 제외(문자열 0건)** — 원본은 `work/backup_unused_units/`.
  - **로스터 56장 = 영웅 40 + 병종 16** (무한모드 56장 전면 개방). 사제 4종 실전 회복 실측(자동 회복 n3 8~10회·아군 HP 35%→100%).
- **스토리 진행도 기반 영웅 모집 `STORY_RECRUITS`** (`localStorage.da_story_recruits_v35`): v34의 라운드 클리어 자동 해금 폐지 — 전투 클리어만으로는 추가 영웅 0명(1-2·1-3·1-5·2-1·2-2·2-3·2-4 클리어 실측). 합류 컷신 `#recruitCut`(대사 → `✦ 새 동료 합류` 배지 → 합류 배너 `🎉 새 동료 합류!`).
  - 시작: **20장** = 주인공 파티 4(루크·불 전사 3코 · 모아·물 공학자 2코 · 다몬·땅 수호자 2코 · 루안·바람 사수 2코) + 병종 16. (라비·레온은 초기 잠금)
  - `1-2` 진입(무채색 판별식/학교 입학 안내): **이그젤·아일라** → 22 / `1-4` 클리어(네 가지 색, 하나의 팀): **브란·엘라·라비** → 25 / `2-1` 진입(남부 국경 초소): **잭·시온** → 27 / `2-2` 진입(대장장이 마을): **톨리·피아** → 29 / `2-3` 진입(연합 방어 작전): **레온·베른·네리스** → 32.
  - 나머지 24명 잠금 유지 — 배지: `1장 스토리 합류`·`2장 스토리 합류`·`3장 합류 예정`(유나·니코·테오·미오)·`4장 합류 예정`(하린·미레아·세린)·`추후 스토리 합류`(로웬·포롱·모스 등) — '1-2 클리어' 같은 라운드 문구 제거.
  - `CH.2 바로 체험`: 1장 합류 5명 포함 **25장**으로 시작 → 2-1 진입 스토리에서 잭·시온 합류(27). 무한모드: 56장 전면 개방, 스토리 잠금 영웅(레온·유나·하린·니코)도 덱 편성·상점 등장 실측. 옵션 `저장 데이터 초기화` → `da_story_recruits_v35` 삭제 → 20장 복귀.
- **튜토리얼**: `TUT_HAND=['루크','불검병','이그젤','브란']` — 루크+불검병(1코)으로 `불 2`·`전사 2` 시너지 발동(공격력 +15%·관통 +10%) 실측. 단계 `buy_soldier`/`place_soldier`, 안내 문구도 '불검병'으로 수정.
- **덱 편성**: 초기 20장 → 추천 덱 16장 자동 편성(`autoDeck16`: 해금 영웅 우선 → 병종 직업 캡 + 기숙사 균형 → 기숙사 ≥2 보정) = 불4·물4·땅4·바람4 / 전사4·수호자4·사수4·지원가3·공학자1·코스트 21 (검증 통과). 덱 문구 `스토리 합류 동료 x/56장`.
- **보존**: `data/hero_kits.js` 불변(sha256 `0de51016…`, 9,581B) · v29 0장 프롤로그 · v31 1-1 스토리·실전 튜토리얼 · v33 성장 유형 5종/마나/방어(`defMul`)/22시너지/상태이상 적 3 · v34 1-2 출격 스토리 직행·2-4 바르가스 엔딩·프롤로그 클리어·무한모드 — 회귀 검증 PASS.
- **검증**: `work/verify_v35.py` **126/126 PASS** (`verify_v35_results.json`: static,title,ui 72 · units,tutorial 14 · endless 7 · recruit,regress 33 — 헤드리스 Chromium 4뷰포트 1280×720·915×412·412×915·360×740) · `work/live_check_v35.py` **15/15 PASS** (`live_check_v35_results.json` — `?v=35` HTTP 200·로컬 sha256 `c7e84fc3…` 일치·Pages build `built`(4acf22d)·에셋 17종 200 크기 일치·data JS sha 일치·라이브 v27 타이틀 5버튼·무한모드 56장·스킵→1-2 합류 컷신→22장·412×915 innerWidth 412·콘솔 0·404 0).
- **검수 시트**: `basic_units_16_sheet.png`(3038×898 — 16종 × SW/NE 전수) · `v35_ui_before_after_sheet.png`(1344×3252 — v34 vs v35 타이틀·덱·전투 1280·412·915) · `v35_story_recruit_sheet.png`(1868×2528 — 합류 컷신·배너·잠금 배지) → GitHub `docs/sheets/v35_*.jpg`(417/772/754 KB).
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium 4뷰포트) — 픽셀 버튼 누름감·컷신 템포·112px 병종 스프라이트 가독성 체감은 사용자 확인 필요. 신규 병종 13종·사제 밸런스 수치는 초안. 색 대비는 팔레트 설계값(양피지 위 `#241b13` ≈ 13.9:1 등)·axe 자동 대비 검사 미실행. `SPD` 는 초 단위 1자리 소수 유지(반올림 시 0.9s/1.0s 구분 소실). 915×412 가로에서 상점 4열→2열(카드 190px)이라 스크롤 발생.

### 2-14. v36 저장하고 나가기·최종보스 패배 규칙·버그 정리 (2026-12-26, 피클 v35 `4acf22d` 위에 병합)
- **v35 기능·UI 그대로 보존**, 새 버튼·창도 레트로 픽셀 테마에 맞춤. `v35` 브랜치는 병합 전 작업본(v34 기준)이라 더 쓰지 않음
- **최종보스 규칙(사용자 확정)**: 스토리 2-4 바르가스를 제한 시간 안에 쓰러뜨리지 못하면 교문 체력과 상관없이 패배. 교문을 넘어도 패배(결계로 못 막음). 1-5 중간보스와 무한모드는 기존대로
- **저장하고 나가기**: 전장 우상단 `#pauseBtn`과 카드 선택 화면. 누르면 일시정지. 배치·보관·성급·상점·골드·적 편성·고르던 카드 저장. 전투 중에 나가면 전투 시작 직전부터 재개. 무한모드는 저장 없이 일시정지·나가기만. 상단 `◀ 타이틀`(`#toTitle`)은 이 버튼으로 대체(숨김)
- **저장 형식**: `da_save_v28` 유지, `team·bench·hand·slots·queue·pend·bg·sc` 추가. 영웅 정보가 없는 이전 저장은 골드 최소 `10+12×라운드 번호(0부터)` 보충(임시값). 저장이 있을 때 `게임 시작`은 확인 창(`#newModal`)을 먼저 띄움
- **수정한 버그**: 2-11의 4건 · 전투 중 `편성`을 마치면 진행이 초기화됨 · 무한모드 패배가 스토리 저장을 지움 · 빠진 병종이 든 예전 저장을 못 불러옴 · 합류 라운드 왕족 골드 누락 · 합류 컷신/카드 선택 중 종료하면 동료·진행 소실 · 전투 중 영웅 드래그 이동 · 튜토리얼 강조 표시가 불검병 대신 레온을 가리킴
- **검증**: 저장·보스·무한모드·합류 34항목, 스킬 56종, 시너지, 튜토리얼 완주, 화면 3종 통과, 콘솔 오류 0. 실기기 미확인

### 2-15. v37 총기 이펙트·대기석·카드 글씨 (2026-12-26, 라이브 배포 완료)
- **총기(공학자) 평타 이펙트**: 총구 화염 그림을 사거리만큼 늘려 그려 멀리 쏠수록 커지던 오류 수정. 화염은 총구에 30px 고정, 탄환(20px)이 따로 날아가 명중한다. 피해·판정 변화 없음. 크기는 임시값.
- **대기석**: `#mid`를 `#main` 안, 전장 바로 아래로 이동. 8칸 고정 표시(빈칸 포함), 세로 화면 4×2 / PC·가로 화면 8×1. 최대 8명 규칙은 그대로.
- **상점 카드 글씨**: 11px 하한(v35)을 상점 카드에서 해제하고 카드 폭(cqw)·글자 수에 비례. 폭 150px 이하 카드는 직업을 그림 아래 이름표로 옮기고 HP/ATK 글자를 생략(아이콘만).
- 세로 화면 상점은 4장 한 줄(5장 이상이면 3열, 아래로 스크롤). 유닛 상세 창 그림 축소.
- 검증: 56종 × 6개 화면 크기에서 이름·수치·고유능력 칸 이탈 0건, 구매→배치→회수→판매, 튜토리얼, 저장 34항목 통과.

### 2-16. v38 일반병 16종 v2 풀세트(SW·NE·공격모션) · 검병 휘두르기 · ?unitView=sw 전면부 전장 토글 (2026-12-27, 라이브 배포 완료)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=38 · 전면부 전장: `?v=38&unitView=sw` · 코드 커밋 `8a9619a` · 로컬 산출물: `downloads/defense-academy/v32-basic-units-v2-fullset/` (`work/build_v38_assets.py`→`work/build_v38_report.json` · `work/make_v38_sheets.py` · `work/compose_v38_stage_preview.py` · `work/verify_v38.py`→`verify_v38_results.json` · `work/live_check_v38.py`→`live_check_v38_results.json`)
- **사용자 요청(2026-12-27)**: ① "항상 그림체와 전면부, 후면부, 공격모션까지 셋트로 에셋을 만들어줘 / 이제 불 말고 다른 속성 일반병도 작업 실시해줘" → Claude 4~5차 지시문 원문(`prompts/claude_5th/*.txt`) 그대로 ChatGPT 생성 · ② "전면부 스테이지 배치했을 때 모습으로 둘 다 뽑아줘" · ③ 21:20 추가 "**검병 모션은 찌르는게 아니고 휘두르는 모션으로 해줘**".
- **에셋 생성(ChatGPT 6.2 Sol 높음)**:
  - Phase 1 — 일반병 v2 SW·NE: 2×2 마젠타 시트 8장(`raw/{sw|ne}_{fire|water|earth|wind}.png`, 1254×1254) → 512 정규화 32컷 `draft_512/{el}_{job}_{sw|ne}_512.png` (키 470px·발끝 494·마젠타 잔상 0/0, `work/metrics_v2.json`).
  - Phase 2 — NE 공격모션 4프레임: 16종 `atk/raw/{el}_{job}_atk_NE_2x2_raw.png` → `atk/strips/{el}_{job}_atk_NE_4f_2048x512.png` (16종×4=64프레임, `work/qa_atk_v32.json` — clip 0·magenta 0·발끝 494·높이 470±2). 방패병·궁병·사제 12종은 5차 지시문 결과 그대로 합격.
  - **검병 4종 휘두르기 교체**: 5차 검병 블록 결과가 '찌르기'로 읽혀 사용자 피드백 → **Claude 6차 답변**(`claude_swordsman_slash_prompt.md`, 완성 프롬프트 `prompts/claude_6th/atk_{fire|water|earth|wind}_swordsman_slash.txt`)으로 4장 재생성(불=불검사의 4단 베기·물=워터 검사 4컷 베기·땅=어스 검사의 대각선 베기·바람=바람 검사의 4프레임 검격) — F2 큰 백스윙(검 위로)·F3 대각선 내려베기(검끝이 손보다 아래, 전완과 꺾임)·F4 가드 복귀, `previews/check_atk_{el}_swordsman.png` 육안 검수. 구 찌르기 파일은 `atk/backup_thrust/`에 보관.
- **아틀라스**: `assets/units_basic/basic_units_atlas_v38.webp` **1792×224**(16열×2행 112px, lossless, 381,328B — row0=SW 전면 3/4, row1=NE 후면 3/4, col=BASIC_LIST 순서: 검병4·방패병4·궁병4·사제4 × 불·물·땅·바람) · `basic_atk_NE_atlas_v38.webp` **1792×448**(16열×4행 112px, lossless, 742,680B — slot→row=slot>>2, col=(slot%4)*4+f) · `basic_atk_NE_manifest_v38.json`(24,603B — slot_order=BASIC_LIST, cells 64). 정적·공격 모두 마젠타 잔상 0/0(공격은 정적과 같은 despill로 외곽선 와인 톤 통일, 소스 soft 315px→0). `basic_units_atlas_v35.webp`(314,956B) 보존.
- **index.html v38**: `BASIC_ATLAS`→v38 · `BATK` 아틀라스·manifest 프리로드 + JS 매핑 정합 검증(`window.__v38.manifestOk`) · `basicAtkFrame`(70/70/90/90ms=320ms, 기존 `fxShot`의 `min(320, 0.9×유효 간격)`·VFX 140ms 그대로 사용) · **기본은 v23.2 규칙대로 NE 뒷모습 유지** · `?unitView=sw` → 전장의 일반병·영웅이 SW(앞모습 row 0) 정적으로 표시, 공격모션 프레임은 NE에서만 재생(sw 모드에서는 정적 유지 + 시작 토스트 안내) · 일반병 VFX 스케일 0.6·불투명도 0.8(Claude 5차 지침, 영웅은 기존 그대로) · meta/title/og `?v=38`, data JS `?v=38`.
- **검증**: `work/verify_v38.py` **25/25 PASS**(`verify_v38_results.json` — 1280×720·412×915·915×412, 콘솔 0·404 0) — 일반병 16종 전수 단일 유닛 전투 4프레임(마스크 15) 16/16(B07) · 실전투 1-5(16종+영웅 4명) 4프레임 재생 및 VFX alpha 0.8 실사용(B02·B04) · `?unitView=sw` frMask 0·VFX spawn 137(C02) · NE vs SW 보드 픽셀 차이 63.65%(D01) · v36 저장(`da_save_v28` 20키)·v37 대기석 8칸·일시정지 회귀(B05)·타이틀 5버튼·무한모드 56장(G01) PASS. `work/live_check_v38.py` **13/13 PASS** — `?v=38` HTTP 200·sha256 `e1dc1eb2960c299a` 로컬 일치·Pages build `built`(8a9619a)·에셋 15종 200 크기 일치·data JS sha 일치·NE/SW 토글·412×915·콘솔 0·404 0.
- **검수 시트**: `previews/basic_units_16_v2_sw_ne_sheet.png`(1836×1810 — 16종 SW·NE 짝) · `previews/basic_units_16_atk_NE_sheet.png`(2662×1052 — 16종×4프레임) · `previews/stage_placement_sw_vs_ne_preview.png`(1408×1165 — 실전투 캡처 위 NE vs SW 비교+확대) → GitHub `docs/sheets/v38_*.jpg`(634/610/585 KB). 라이브 캡처: `previews/v38_live_battle_ne_1280x720.png` · `v38_live_battle_sw_1280x720.png` · `v38_live_battle_412x915.png` · `v38_live_shop_sw_1280x720.png`.
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium) — 112px에서 휘두르기 궤적 가독성·320ms 페이스·VFX 0.6 스케일 체감·철모 청보라/외곽선 톤 확인 필요. `?unitView=sw` 에서는 공격 프레임 미재생(정적 SW 유지).

### 2-17. v39 ?debug=1 FPS·전투 로그 디버그 패널 · WCAG 색 대비 자동검사·보정 (2026-12-27, 라이브 배포 완료)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=39 · 디버그: `?v=39&debug=1` · 디버그+전면부: `?v=39&debug=1&unitView=sw` · 코드 커밋 `a6caf60` (GitHub Pages built 확인) · 로컬 산출물: `downloads/defense-academy/v33-v39-debug-contrast/` (`work/contrast_audit_v39.py`→`contrast_audit_report.md`·`contrast_audit_raw.json`, `work/verify_v39.py`→`verify_v39_results.json`, `work/live_check_v39.py`→`live_check_v39_results.json`, `work/ch1_refs_report.md`, `work/make_contrast_before_after_v39.py`).
- Claude 7차 최우선 과제 중 **쿼터 0원·기존 화면 무영향** 준비 항목: ① `?debug=1` FPS 오버레이·전투 로그 JSON(과제 1·3 준비) ② 3뷰포트 WCAG 색 대비 자동검사·보정(과제 2) ③ `ch1_01~04` 참조 현황 확인(과제 2 정정). 이미지 생성 0회.
- **`?debug=1` 디버그 패널(일반 모드 영향 0)**: `DEBUG=(new URLSearchParams(location.search).get('debug')==='1')`일 때만 DOM 생성. 일반 `?v=39`에서는 `#dbgPanel` 0개·`window.__debug` 없음·로그 수집 0·주기 갱신 0(verify B01). 우하단 고정 272×177(≤520px: 248×177, bottom 56px로 모바일 하단 버튼줄 위), **접기/펼치기**·**로그 JSON 복사**·**로그 초기화** 버튼.
  - 표시: 실시간 FPS(최근 30프레임 이동평균 현재·평균·최저·최소순간·표본) · 해상도/DPR/뷰(NE·SW) · 활성 유닛(아군·적)/VFX 수 · 모드/스테이지/phase/골드/교문 · 누적 라운드 로그 요약.
  - 전투 로그 자동 수집(스키마 `defense-academy-debug-log-v1`, `window.__v39.log`): 라운드별 `stageId`·`result`(win/lose/aborted)·`cleared`·`runCleared`·시작/종료 `gold`·`hp`(교문)·`lineup`(영웅/일반병 수·코스트 합계·유닛 목록·성급)·`durationSec`·`counters`(`motionStarts`·`motionHeroStarts`·`motionBasicStarts`·`motionFrames`·`attackIntervalClamped`·`motionDurationClamped`·`swStaticAttacks`)·`vfxSpawned`·`loseReason`, `fps`, `env`, `totals`.
  - 후크(`if(DEBUG)` 가드): `start()`→`dbgRoundStart`, `step()` 승리/패배→`dbgRoundEnd('win'/'lose')`, `reset()`→`dbgAbort`('aborted'), `loop()`→`dbgFrame`, `fxShot()`→`dbgMotion`, `fxNoteAtk()`→`dbgMotionFrame`.
  - 복사: `navigator.clipboard.writeText` 성공 시 상태줄 `복사 완료 ✓` + 토스트(`전투 로그 JSON을 복사했어요 (N라운드)`), 실패(권한 거부·비보안 컨텍스트) 시 `#dbgFallback` 텍스트 모달(전체 선택·닫기)로 폴백.
  - `?debug=1&unitView=sw` 병행: 전면부 정적 전장에서도 패널·로그 수집(`swStaticAttacks`만 증가, `motionFrames` 0).
- **WCAG 2.1 색 대비 자동검사·보정**: 3뷰포트(1280×720·412×915·915×412) × 8화면(타이틀·덱 편성·1-2 상점·1-2 전투·1-5 전투·상세카드 일반병/영웅·일시정지·옵션 모달)의 실제 렌더링 DOM 텍스트를 같은 순간 스크린샷 픽셀 배경 샘플링으로 대비 계산(일반 4.5:1, 큰 글씨·아이콘 3.0:1; 비활성 disabled·가려짐/잘림·캔버스 텍스트 제외; text-shadow·반투명·배경 변동 큰 항목은 '수동확인' 분리).
  - **보정 전(v38 `8a9619a`)**: 노드 1,046 · 실패 **18**(확정 14 + 수동확인 4) → **보정 후(v39 `a6caf60`)**: 노드 1,042 · 실패 **0** · 최저 대비 **4.97:1**(`#re` 리롤 버튼).
  - 실제 확정 실패 → CSS 6곳만 미세 보정(레트로 픽셀 RPG 톤 유지):
    1. `.tier-1{--m:#d08a4e;--h:#f5c48f;--s:#b06a3a}` 추가 — 1코스트 카드에 `--m/--h/--s`가 없어 `#unitCard` 판매 버튼·비용 배지 배경이 사라진 상태(어두운 글자) → 판매 `1.10~1.71 → 6.90`, 비용 배지 `1.35 → 6.54`
    2. `.cb` 글자색 `#1d1209 → #120b05`
    3. `#unitCard .uc-sell` 글자색 `#1d1209 → #120b05`
    4. `.bench-card.tier-1 .cb` 그라디언트 `#f0b07a/#c8743a/#7d4420 → #f5c48f/#d08a4e/#b06a3a`
    5. `#re` 리롤 버튼 그라디언트 `#6b98ec/#3a6fd8/#274b9c → #4270c8/#2f5fc4/#1f4088` — 흰 글씨 `3.99~4.04 → 4.97~5.01`
    6. `.ic.ic-basic`의 `background-image:none!important`가 `background:linear-gradient(...)`를 지워 '일' 배지 배경이 투명(1.51~1.78:1)이던 것 → `background:linear-gradient(...)!important`로 복원 `7.29~7.60`
  - 오탐 구분: 타이틀은 글자가 이미지 버튼(webp)에 포함되어 DOM 검사 제외(수동), 캔버스 내부 텍스트(피해 숫자·`패배` 등)는 DOM 밖으로 제외, 비활성(disabled)·가려진 글씨·잘린 배지는 집계 제외. 최종 잔여 '수동확인' 0건.
  - 비교 이미지: `previews/contrast_before_after_v39.png` → GitHub `docs/sheets/v39_contrast_before_after.jpg`.
- **`ch1_01~04` 참조 현황(삭제 보류)**: Claude가 "참조 0건"으로 가정했으나 실제 `index.html`에 **12건 현역 참조**(CSS `#c1Back` L561–564 · HTML `#ch1Cut .c1Img` L1315–1318 · JS `CH1_STORY`/`CH1_AWAKEN` 장면 데이터 L2561/2568/2576/2586). v31 1-1 스토리·지휘관 각성 컷신에서 전체 화면 일러스트+블러 배경으로 실사용. 4장 합 476,158B, sha256 보존 — **삭제하지 않음**(상세 `work/ch1_refs_report.md`).
- **검증**: `work/verify_v39.py` **30/30 PASS**(`verify_v39_results.json`) — 일반 `?v=39` 패널 DOM 0(B01)·manifest/아틀라스/ch1 4장 로드(B02)·v36 저장·v37 대기석 8칸(B03)·NE 16종 4프레임 16/16(B04)·SW 16종 정적(C02)·`?debug=1` 패널·FPS 갱신(D01)·접기/펼치기(D02)·1-2 승리 로그(D03)·클립보드 복사(D04)·권한 거부 폴백 모달(D05)·로그 초기화(D06)·간격/길이 클램프 카운트·reset 중단 로그(D07)·1-5 패배 로그(D08)·`?debug=1&unitView=sw`(E01·E02)·412×915·915×412 패널 적합(F01·G01) — 콘솔 오류 0·404 0. `work/live_check_v39.py` **14/14 PASS** — `?v=39` HTTP 200 1,744,847B·sha256 `034b01017feff13b…`·Pages built `a6caf60`·에셋 15종 200·`?v=39&debug=1` 로그·JSON 복사·`?v=39&debug=1&unitView=sw`·412×915.
- **캡처**: `previews/debug_panel_1280x720.png` · `previews/debug_panel_412x915.png` · `previews/contrast_before_after_v39.png` → GitHub `docs/sheets/v39_debug_panel.jpg`·`v39_debug_panel_mobile.jpg`·`v39_contrast_before_after.jpg`.
- **한계**: 안드로이드 실기기 미확인(헤드리스 Chromium DPR 1/2) — 폰에서 `?debug=1`로 12유닛+VFX 시 50fps 이상인지, 320ms 공격모션·VFX 0.6 체감은 실기기 확인 몫. 1280×720에서는 패널이 우하단 하단 버튼줄 일부를 덮을 수 있어 접기로 피한다(모바일은 하단 버튼줄 위에 표시).

### 2-18. v40 가로 전용 전환 · 1장 스토리 정합 (2026-12-28, 라이브 배포 완료)
- 라이브: https://yoonzzi-hi.github.io/defense-academy/?v=40 · 디버그: `?v=40&debug=1` · 코드 커밋 `3d9eb63` (GitHub Pages built 확인) · 신규 이미지 에셋 **0장**(매니페스트 아이콘 2장은 기존 타이틀 아트 로컬 리사이즈)·로컬 산출물: `downloads/defense-academy/v40-work/` (`verify_v40.py` → `verify_v40_results.json` **27/27 PASS**, `live_check_v40.py` → `live_check_v40_results.json` **5/5 PASS**, 캡처 6장 `v40_title_1280x720.png`·`v40_portrait_overlay_412x915.png`·`v40_ch1_2_story_1280x720.png`·`v40_ch1_3_intro_1280x720.png`·`v40_ch1_4_boss_1280x720.png`·`v40_battle_915x412.png`).
- **가로 전용(Landscape-only)**:
  - CSS `@media (orientation:portrait)` 블록 15곳 전부 삭제(세로 전용 레이아웃·`--rows`/cqh 계산 포함) — `index.html`에 `portrait` 문자열 0건, `(orientation:landscape) and (max-height:520px)` 소형 가로 쿼리 16곳 유지. JS 세로 분기(`tutLayoutBubble` portrait 후보열) 삭제.
  - 세로 전용 에셋 5장(`assets/title/title_bg_port.webp`, `assets/title_v30/title_bg_port.webp`·`title_ui_port.webp`·`title_ui_endless_port.webp`, `assets/title_v28/title_A_port.webp`) `git mv` → `archive/title_v30_portrait/` 보존, 참조 0건(라이브 옛 경로 404 확인).
  - **회전 안내 오버레이 `#rot`**: `innerHeight>innerWidth && (pointer:coarse || innerWidth<900)`일 때만 표시(데스크톱 세로 창 1000×1200은 막지 않음). 문구 "가로 화면으로 돌려서 플레이해 주세요 / 회전이 안 되면 화면 자동 회전을 켜 주세요". 표시 중 `Loop.setPause('rot', true)`로 메인 루프·ch0/ch1/CP/튜토리얼 루프 정지(전투 `playTime`·`timer`·`left` 정지 검증), 가로 복귀 시 120ms+rAF 후 자동 해제 + `last = performance.now()`로 dt 폭주 방지. `visibilitychange`도 `Loop.setPause('hidden')`에 연동.
  - **타이틀 `⛶ 전체화면 · 가로 고정` 토글 `#tsFull`**: `requestFullscreen()` + `screen.orientation.lock('landscape')`를 try/catch·Promise 거부 무시로 호출(iOS 등 미지원 안전 폴백), 전체화면 해제 시 `orientation.unlock()`. 헤드리스 Chromium에서 켜기/끄기·라벨·`aria-pressed` 정상 확인.
  - `manifest.webmanifest` 추가(`display:"fullscreen"`, `orientation:"landscape"`, `start_url:"./?v=40"`, 192/512 아이콘 `assets/icons/icon-192.png`·`icon-512.png` — 기존 타이틀 아트 중앙 크롭+로고 합성 로컬 생성). `meta description` "모바일 가로 전용 오토 디펜스" 반영, `user-scalable=no` 미추가, `?debug=1` 패널 유지.
  - 5개 가로 뷰포트(1280×720·1920×1080·915×412·850×380·780×360) 타이틀·덱 편성·전투 세트 화면 넘침 0·콘솔 0·404 0. 412×915 터치 에뮬레이션 진입 시 `#rot` 전체화면 표시 → 915×412 전환 시 자동 해제 확인.
- **1장 스토리 정합 + `data/story_ch1.js` 분리**:
  - 1장 대본(`STORY_CH1`: `spk`·`story`(1-1)·`awaken`·`post`(1-2 상단 패널)·`intro`(1-2/1-3/1-4)·`briefs`(1-3/1-4 전투 전 컷신)·`recruits`(1-2/1-3/1-4))을 `data/story_ch1.js?v=40`로 분리 로드(대사 한 줄 최대 52자, 70자 이내 보장 · 자동 재생 3줄 오버플로 0 검증). 1장 스포일러 금지어(적대 세력 명칭·발터 정체) grep 0건.
  - 0장→1-1 유지 + `ch1_02` 끝에 발터 "빈 그릇일수록 많은 색을 담을 수 있단다…" 복선 1줄 보강(1-1 스토리 17→18줄). `CH1_POST` 교체본 "제1장 · 1-2 — 흑백의 교정"(9줄 — 같은 줄이 ch1_02에 있어 중복 제외) → `STORY_RECRUITS['1-2']` 교체본 "1-2 — 흑백의 교정"(10줄: 호루라기→이그젤·아일라 합류) 순서로 이어붙여 중복 대사 0건. 두 컷신 모두 제목 "1-2 — 흑백의 교정" 통일(옛 "무채색 판별식"·"첫 실전 임무" 제거). 기존 1-2 전투 유지.
  - `STAGES` 8스테이지 정합(1-5 삭제, 1-4에 보스 통합): 1-1 기억을 잃은 입학생 · 1-2 흑백의 교정 · 1-3 오작동하는 홀로그램 · 1-4 네 가지 색, 하나의 팀 · 2-1~2-4. `STAGES` 이름 복붙 제거, `intro`·`brief` 필드로 1장 인트로 카드 3장 연결.
  - **1-3**: 전투 전 브리핑 컷신(`ch1_3pre`, 아일라·모아·이그젤·다몬·루안·루크 — 영웅 초상은 heroes40 아틀라스 재사용) + 인트로 카드("1-3 오작동하는 홀로그램") → 1-3 전투(기존 낙서 8·지각 6 스탯/구성 유지, 5개 열 개방) → 클리어 후 엘라 합류(`STORY_RECRUITS['1-3']` 신설, 8줄).
  - **1-4**: 전투 전 2장면 브리핑(`ch1_4pre`: 장면1 임무 브리핑 — 기존 `ch1_05_first_mission` 배치 / 장면2 결성 8줄) + 인트로 카드(보스 「잿빛 문지기」) → 전투: `잿빛 낙서 12 · 잿빛 지각 8 · 잿빛 골렘 4`(기존 스프라이트 로컬 채도 제거 필터, 스탯 동일) + 보스 「잿빛 문지기」(`E['잿빛 문지기']` = 구 임시 1-5 '보스' HP 900, `MON` 스프라이트 별칭, 제한 45초로 구 1-5와 동일) → 클리어 후 브란·라비 합류 + 에필로그(발터의 색 빠진 속성석 복선, "— 제2장으로") 12줄.
  - **저장 호환 shim**: `saveSnap` `v:29`·`ch:round>=4?2:1`, `loadSnap` `migrateSnapV29` — 구 v28 저장은 `round>=4 → round-1` 후 v29 재저장(구 1-5 저장 round 4→3 1-4, 2-1 round 5→4, 2-4 round 8→7). v28 케이스 8종(0·2·3·4·5·6·7·8) 전부 정확 복원 검증. `applyCh2Start` round=4·`trialRecruitedV35` ['1-2','1-3','1-4']로 CH.2 바로 체험 25장(엘라 포함) 유지, 라운드 배너 `BN` 인덱스도 8스테이지 기준으로 정정.
  - **영웅 유실 0 마이그레이션**: 구 `da_story_recruits_v35` done에 `'1-4'`가 있고 `'1-3'`이 없으면 `'1-3'` 추가 후 재저장 → 기존 보유 영웅 12명(이그젤·아일라·브란·엘라·라비·잭·시온·톨리·피아·레온·베른·네리스) 전원 유지·해금 풀 32장(20+12) 검증. `HERO_PARTY`는 v43 예정대로 미변경.
  - 클리어 엔딩 표기 `STAGES.length` 동적 → `8 / 8 (1-1 ~ 2-4)`, 기본값 `0 / 8`. `dkTitle`·`?debug=1` 패널 표기 v40, `window.__v40`·`window.__rot`·`window.Loop` 검증 API 노출.
- **v38·v39 보존**: 일반병 아틀라스 v38(SW·NE 16종+NE 공격모션 4프레임)·`?unitView=sw`, `?debug=1` FPS·전투 로그 JSON(`appVersion:'v40'`), WCAG 색 대비 보정 6곳 그대로. 무한모드 56장·라운드 1 클리어 카드 정상, `?debug=1` 2-1 승리 로그 수집 확인.
- **미구현/한계(정직 표기)**: ① 1-3 5라운드·1-4 10라운드 다중 웨이브는 현행 단일 웨이브 엔진을 유지(스탯 총량은 클로드 턴 2 규격과 동일: 1-3 낙서 8·지각 6 / 1-4 구 1-5 구성+보스 HP 900·45초) — 다중 웨이브는 v43 과제. ② 홀로그램 전용 스프라이트·신규 컷 4장(`ch1_06~09`)은 신규 에셋 0장 원칙이라 기존 `ch1_01~05` 재사용(인트로·브리핑 배경). ③ 허브(`data/hub_data.js`·`da_hub_v40`·`sq_*`)·`HERO_PARTY` 축소는 v41a~v43 예정대로 미착수. ④ 안드로이드 실기기 회전 잠금·주소창 가림·터치 전체화면 토글은 실기기 확인 필요(헤드리스 Chromium 검증만 완료).

## 3. 2장 에셋 제작 완료 기록 — 제미나이(Gemini)가 마무리한 5장 (2026-12-25, 8/8 완성)

**순서: 2-2 맵 → 2-3 컨셉 → 2-3 맵 → 2-4 컨셉 → 2-4 맵** — 전부 완료 (Gemini Nano Banana 3, 1회씩 성공)

- Gemini 대화방: `https://gemini.google.com/app/6528939b013b51e9` (계정 윤찌 dmlfmdl1@gmail.com, 자동 모드 + '이미지 만들기' 도구)
- Gemini가 프롬프트의 비율(맵 1.1253:1 → 2112×1876, 컨셉 3:2 → 2496×1664)을 그대로 출력.
- Gemini 출력은 마스크보다 바닥을 안쪽에 그리는 경향 → 세 맵 모두 **바닥 4모서리 호모그래피 보정**(`work/process_map_2-{2,3,4}.py`) + 우하단 Gemini 별(✦) 워터마크 제거. 2-3 맵은 바닥 밝기 gain 1.3.
- 검증(`work/check_map_grid.py`, 문 개수 체크 없음): 4맵 모두 1320×1173 · 바닥 면적 27.2% · 휘도 mean/std = 2-1 175.6/15.3 · 2-2 151.4/9.0 · 2-3 136.9/19.7 · 2-4 129.6/27.3 · 가이드 구조색 잔존 0%(붉은 점·파랑·하늘·연회색).
- 검수 시트: `ch2_southern_front_overview.png` (8/8) · `ch2_maps_grid_check.png` — 최신본.
- 상세 기록: `v22-ch2-southern-front/progress.md`.

### 3-6. 다음 단계
- ~~이 8장을 게임 2장 스테이지에 연결하는 코드 통합~~ → **v28에서 완료** (위 2-7). 0장 프롤로그 컷신 → **v29에서 완료** (위 2-8). 다음은 3장 「별빛 아래의 아카데미」 제작·통합.

### (참고) 제작 당시 사용한 사양·레퍼런스

#### 3-1. 사용한 첨부 레퍼런스
- 맵 3장 모두: ① 해당 스테이지의 **컨셉 그림** (2-2는 `work/refs/concept_2-2_1024.jpg`; 2-3·2-4는 생성 후 1024px JPEG로 변환해 첨부) + ② **좌표 가이드 마스크** `work/refs/board_layout_mask_1024.jpg` (1024×910, 원본 1320×1173의 축소본)
- 컨셉 그림 2장(2-3, 2-4): **레퍼런스 없이 텍스트만** — 자유 영화적 구도, 3:2 가로.

#### 3-2. 사이즈·비율
- **컨셉 그림**: 가로 와이드 **3:2 → 1536×1024** (비율이 다르면 왜곡 없이 중앙 크롭/리사이즈)
- **게임 맵**: **1320×1173** (비율 **1.1253:1**, 정사각형보다 살짝 가로로 긴 9:8 정도). 다른 비율(1:1, 16:9 등)로 나오면 7×10 바닥 비율이 깨지므로 반드시 비율 확인·보정.
- 프롬프트에 `aspect ratio 1.125:1 (1320×1173, slightly wider than square)` 명시.

#### 3-3. 프롬프트 (`v22-ch2-southern-front/work/prompts/`)
- 컨셉: `concept_2-3.txt`, `concept_2-4.txt`
- 맵: `map_2-2.txt`, `map_2-3.txt`, `map_2-4.txt` — **게이트 7개 강제 문구를 완화한 버전으로 수정 후 사용**
  - 변경 요지: "EXACTLY 7 enemy entrances/arches/gates… centered where the 7 dots are" → **"적 입구 존(상단 우측 엣지)만 지키고 문/아치/게이트 형태와 개수는 자유(없어도 OK). 자연 지형 입구·성벽 틈·협곡 어귀 등 테마에 맞게."** / 좌표(모서리 4점)·평행사변형 비율·30.5° 등각·학교 느낌 0%·가이드 색/점/선 잔존 금지·바닥 비움은 그대로 유지.
- 마스크의 7개 붉은 점은 "적 입구 쪽 엣지 표시"일 뿐 → **점마다 문을 그릴 필요 없음**을 프롬프트에 명시.

#### 3-4. 스테이지별 테마 한 줄 요약
- **2-2 대장장이 마을 — 용암산 대장장이 마을**: 붉은 노을·화산재, 검은 현무암·녹슨 붉은빛, 용암 주황. 대장간 석조 가옥·거대한 용광로·굴뚝 연기, 벽면 뒤 용암산 사면과 가는 용암 줄기. 바닥은 따뜻한 회색 석판 광장에 화산재가 살짝(용암 금지).
- **2-3 연합 방어 작전 — 성벽과 용암**: 타오르는 짙은 붉은 황혼, 검은 철·현무암 거대 남부 성벽과 방어 탑·화로·연합 깃발(파랑/금/진홍/청록, 문양만·글자 없음), 성벽 너머 흐르는 용암 강과 검은 연기. 바닥은 회갈색 요새 석판.
- **2-4 용암의 악신 — 화산 폭발**: 화산 완전 분화 — 재 폭풍·화산 번개·마그마 기둥·화산탄. 흑요석·숯검정·강렬한 용암 금/주황, 대비되는 밝은 회색 현무암 바닥. 거대한 화구와 계단식 검은 현무암 절벽.

#### 3-5. 제작 후 검증 (v22 work 스크립트)
- `work/check_map_grid.py` (인자 없음) — 4맵 7×10 격자·바닥 외곽선 오버레이(`work/check_map_2-*.png`) + `ch2_maps_grid_check.png` 생성 (문 개수 체크 없음; **바닥 비율·평탄도·가이드 색 잔존 0%** 중심 판정)
- `work/make_sheets.py` — `ch2_southern_front_overview.png` (8/8) 생성
- `work/process_map_2-{2,3,4}.py` · `work/process_concept_2-{3,4}.py` — 리사이즈·호모그래피·워터마크 제거
- `work/manifest.json`·`progress.md`·이 문서 최신화

---

## 4. 진행 이력 (요약)

| 날짜(KST) | 버전/작업 | 내용 |
|---|---|---|
| 2026-12-24 | v25 | 하늘 전체 복원·드래그/낮밤 랜덤, 40명 덱·평타 모션·VFX |
| 2026-12-25 08:00~10:50 | v21 | 에피소드 배경 8장, 악신 5종 컨셉·도트(v2 니벨리스 비율 수정) |
| 2026-12-25 10:00~11:00 | v27 | 메인 타이틀 화면 (배경 2종·로고·버튼 4종) → 라이브 `b55dae9` |
| 2026-12-25 12:06~12:20 | v22 | 2장 컨셉/맵 착수: 2-1 컨셉·맵, 2-2 컨셉 확보 → 일시 중단 |
| 2026-12-25 12:29~13:10 | v22 | **제미나이로 남은 5장 완성 (8/8)** — 2-2 맵 · 2-3 컨셉/맵 · 2-4 컨셉/맵 · 검수 시트 갱신 |
| 2026-12-25 12:54~13:20 | 허브 | **3사 AI 공용 허브 세팅** — Drive `디펜스 아카데미 허브`(38파일·58.9 MiB) + GitHub `docs/` 미러(문서 4편·JPEG 검수 시트 13장) |
| 2026-12-25 13:10~13:27 | 타이틀 시안 | 제미나이 타이틀 A안(황혼)·B안(새벽) 가로/세로 4장 생성·워터마크 제거·한글 검수 → A안 채택 |
| 2026-12-25 14:00~18:35 | **v28** | **프롤로그 체험판 배포 (`9f9b49f`)** — 제미나이 A안 타이틀(픽셀 히트박스) · 1~2장 9스테이지 · 바르가스 보스 · 스토리 카드 · 클리어 엔딩 · CH.1/CH.2 시작 선택 · `assets/title_v28`·`assets/ch2` · 검증 144/144 PASS |
| 2026-12-25 20:00~20:45 | **v29** | **0장 프롤로그 컷신 배포 (`1f65fa7`)** — 「아리송한 기억」 4컷 컷신(제미나이 3장 `assets/ch0`) · 타이틀→컷신→제1장 카드→덱(CH.1)→1-1 · 건너뛰기/다시 보기 · `da_ch0_seen_v29` · 엔딩 제3장 예고 수정 · 검증 71/71 PASS |
| 2026-12-26 08:00~08:45 | **v30** | **움직이는 메인화면(라이브 타이틀) 배포 (`3d2a7c1`)** — 시안 B Canvas 오버레이 업그레이드 · 배경/UI 분리 `assets/title_v30`(가로·세로 클린 배경+투명 UI) · 군세 68/42 · 27~33px/s · pre-warm 연속 루프 · 4속성 탄막→사망 소멸/다리·절벽 추락 · 추가 영상 0MB · 검증 85/85 PASS · 10초 프리뷰 MP4·시트 |
| 2026-12-26 13:05~14:05 | **v31** | **0장~1-1 스토리·실전 튜토리얼 연동 배포 (`6cdb649`)** — 0장 자동 진행(진행 바) → 제1장 카드(폰트 통일) → 1-1 스토리(루크 발견·교직원 발터(가칭) 제안·속성석 흑↔백 폭주, `assets/ch1_intro` 4장, 17줄 자동) → 실제 UI 위 실전 튜토리얼 4단계(카드 구입→배치→흑백 미니언→불+전사 시너지 발동·격퇴) → 지휘관 각성 → 덱(1-2부터) · `da_ch1_intro_seen_v31` · 검증 90/90 + 라이브 30/30 PASS · v30 라이브 타이틀·v29·v28 회귀 100% |
| 2026-12-26 15:06 | **v33** | **영웅 스킬·방어력·상태이상·시너지 개편 배포 (`c75f5fe`)** — 상세 2-11 (v32는 미배포 작업본) |
| 2026-12-26 16:30~18:05 | **v34** | **v33+v32 병합 배포 (`421d6d0`)** — 무한모드 버튼·무한 웨이브(44장 전면 해금)·일반 병종 4종(제미나이 나노 바나나 3)·튜토리얼→각성→1-2 출격 스토리(`ch1_05_first_mission`)→1-2 전투 직행·44장 순차 해금 · 검증 98/98 · 라이브 26/26 — 상세 2-12 |
| 2026-12-26 18:12~19:55 | **v35** | **UI UX Pro Max 감사·v27 픽셀 타이틀 복원(+∞ 무한모드)·레트로 픽셀 RPG 통일 · 일반 병종 16종(4직업×4속성, 제미나이 나노 바나나 3 시트 7장) · 스토리 진행도 기반 영웅 모집(`STORY_RECRUITS`, 56장) 배포 (`4acf22d`)** · 검증 126/126 · 라이브 15/15 — 상세 2-13 |
| 2026-12-26 | **v36** | **저장하고 나가기·최종보스 패배 규칙·버그 정리** — 상세 2-14 |
| 2026-12-26 | **v37** | **총기 이펙트 크기 수정·전장 아래 대기석·카드 글씨 비율** — 상세 2-15 |
| 2026-12-27 | **v38** | **일반병 16종 v2 풀세트(SW·NE 32컷 + NE 공격모션 64프레임, 검병 4종 휘두르기 교체)·`?unitView=sw` 전면부 전장 토글** — 상세 2-16 |
| 2026-12-27 | **v39** | **`?debug=1` FPS·전투 로그 JSON 디버그 패널 + WCAG 색 대비 자동검사·보정(tier-1 변수·판매 버튼·리롤 버튼·일반병 아이콘) + `ch1_01~04` 12참조 확인(삭제 보류)** — 상세 2-17 |
| 2026-12-28 | **v40** | **가로 전용 전환(세로 CSS 15블록·분기·세로 에셋 5장 archive 제거, `#rot` 회전 오버레이+Loop 정지, `⛶ 전체화면 · 가로 고정`, manifest+아이콘 192/512) + 1장 스토리 정합(`data/story_ch1.js` 분리, 1-2 「흑백의 교정」, 1-3 오작동하는 홀로그램+엘라, 1-4 네 가지 색 하나의 팀+잿빛 문지기 HP 900+브란·라비+에필로그, 임시 1-5 통합+`loadSnap` v29 shim, 영웅 유실 0)** — 상세 2-18 |
| 2026-12-31 | **v44** | **C안 8F 지휘관·영웅 40명 리깅 + 새 광장·잔디·연못 지형 + 실월드 미니맵/확대지도 (`1d953da`)** — 상세는 상단 v44 절 (검증 37/37 · 라이브 11/11) |
| 2027-01-01 | **HD-2D 파일럿** | **`?world=hd2d` 광장 파일럿 배포 (`03937a4`)** — Three.js 0.188.0 트리셰이킹 번들(gzip 137.5KB) · 영웅 아틀라스 4032×2016 무손실 재배열 · 황혼/낮·해 그림자·등불 4개·커스텀 DOF/Bloom/안개·자동 품질·2D 폴백 · 새 그림 0장 · 기본 v45·`?world=v42` 그대로 — 상세는 상단 HD-2D 절 (로컬 22/22 · 라이브 7/7) |

---

## 5. AI별 역할 (지금 운영 방식)

- **피클(총괄)**: 이 문서·검수 시트 관리, 각 AI에 작업 지시·취합·검증, 공용 허브(Drive·GitHub docs) 동기화.
- **제미나이(Gemini)**: 이미지 생성 (v22 남은 5장 완료: 2-2 맵, 2-3 컨셉·맵, 2-4 컨셉·맵).
- **지피티(ChatGPT)**: 컨셉·이미지 생성·기획 자문.
- **클로드(Claude)**: 게임 코드 통합·검증·아티팩트 갱신 (v22 이미지 단계에서는 코드 건드리지 않음).

## 6. 절대 건드리지 말 것
- 기존 1장 (`v21-episodes-and-evils/episodes/episode_01_academy_entrance.png`) 및 `v21-episodes-and-evils/` 일체(원본)
- 기존 `assets/title/`(v27 GPT 타이틀 백업)과 `assets/title_v28/`·`assets/title_v30/`·`assets/ch2/`·`assets/ch0/`·`assets/ch1_intro/` 원본 파일 — 지우지 말 것 (v31도 이전 에셋을 대체하지 않고 나란히 보존)
- `v22-ch2-southern-front/concepts/ch2_1_*`, `maps/ch2_1_*`, `concepts/ch2_2_blacksmith_village_concept.png` (확정분 원본)
- 이전 버전 폴더 `v22-*`~`v27-v30-live-title/`·`v28-v31-ch1-intro-tutorial/` 백업 — 삭제·훼손 금지
- Drive 허브의 공유 권한(`share`) — 사용자 본인 Drive 소유 그대로 두고 건드리지 않음
