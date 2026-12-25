# 디펜스 아카데미 — 16장 덱 편성 설계 · 평타 모션/VFX 규격 · ChatGPT 프롬프트 (Claude 답변 전문)

- 대화방: `https://claude.ai/chat/aecf0bbe-2d04-3aaa-a3b2-452996840dc5` ("클로드로 유니티 게임 개발하기")
- 질문 보냄: 2026-12-24 18:59 KST / 답변 완료: 20:00 KST 무렵 (약 4분)
- 사용자 요청 원문:
  > "지금까지 구현현황 나에게 설명해줘 / 게임은 총 40개 +a 의 영웅 카드 중 내가 선택한 16개 카드로 덱을 짜서 플레이를 할꺼야 / 그래서 게임 라운드 돌입 전에 덱을 짜는 시간이 먼저 들어가야할 것 같아 / 첫 덱(추천덱)으로는 기숙사별로 4명씩 고른 밸런스로 너가 짜주고 / 두번째 덱을 선택해서 내가 원하는 영웅 카드들을 고를수 있게 해줘 / 그리고 각 케릭터별 평타 모션과 이펙트를 넣어야 좀 더 박진감 넘칠 것 같은데 클로드에게 물어보고 지시 받아서 지피티로 그림 작업 실시해줘 케릭터 시트처럼 모션 시트 만들어주면 내가 보고 수정할 부분 체크해줄께"
  > 추가 지시: "추천덱 구성은 밸런스있게 클로드와 피클이 잘 잡아줘 다양한 특성 활용할수있게"
- 참고: Claude는 이 세션의 v23.2 아티팩트 데이터(로스터 40명)를 기준으로 답했고, 아티팩트·코드는 수정하지 않았다.
- 아래 본문은 Claude 응답을 그대로 옮긴 것이다(표는 마크다운으로 정리).

> **⚠ 최종 확정 (사용자 결정 #16680, 2026-12-24 19:2x):** 추천 1번 덱은 **초안 16장으로 확정**한다 — "아냐 빠져도 돼 초안으로 진행하자 추천덱은 기본만 해야할 것 같아". 누락 특성(기계·사제단·왕족·선도부·아웃사이더)은 2번 커스텀 덱에서 사용자가 직접 조합하는 재미로 남긴다. 따라서 아래 "요청 1-b"의 Claude 11특성 추천 덱은 **참고 후보(미채택)**이며, #16659의 특성 다양화 요청은 취소됨.
>
> **최종 확정 추천 1번 덱 (초안 16장)**
> - 불 4: 라비(사수·2·야생), 루크(전사·3·기사단), 브란(수호자·3·밴드부), 루비(마법사·4·용족)
> - 물 4: 모아(공학자·2·학생회), 유나(지원가·3·밴드부), 셀린(전사·3·야생), 네리스(수호자·4·용족)
> - 땅 4: 모스(지원가·2·정령), 다몬(수호자·2·기사단), 세아(사수·3·밴드부), 피코(마법사·4·승부사)
> - 바람 4: 루안(사수·2·학생회), 엘라(공학자·3·기사단), 리에(마법사·3·정령), 아르(전사·4·용족)
>
> 분포: 속성 4·4·4·4 / 직업 전사3·수호자3·사수3·마법사3·지원가2·공학자2 / 코스트 2코5·3코7·4코4 (합 47) / 특성 7종(기사단3·밴드부3·용족3·야생2·학생회2·정령2·승부사1), 죽은 특성 0 (2인 문턱 특성은 기사단 3뿐이며 만족).

---

## 요청 1. 16장 덱 편성 화면 설계

### 1) 흐름과 UI

**진입 시점**
- 판 시작 전에 한 번 나옵니다: 최초 로드 → 덱 화면 → R1, 게임 종료/클리어 → "다시 하기" → 덱 화면.
- 라운드 도중에는 덱을 바꿀 수 없고, 덱은 한 판 동안 고정입니다.
- 지난 판의 덱은 `localStorage`에 try/catch로 저장해 기본 선택값으로 씁니다. 읽기에 실패하면 추천 덱으로 대체합니다.

**화면 구성**
- 상단 탭 두 개: ① 추천 덱 ② 커스텀 덱. 기본은 ①이고, ① 상태에서 [이 덱으로 시작] 한 번이면 시작됩니다.
- ① 추천 덱 탭
  - 16장을 4×4 카드(상점 카드 축소판)로 보여주고, 아래에 분포 요약(속성·직업·코스트)과 시너지 미리보기를 둡니다.
  - [커스텀으로 편집] 버튼은 추천 덱을 그대로 복사해 ②로 넘어갑니다.
- ② 커스텀 덱 탭
  - 40명 카드 그리드에서 탭하면 선택/해제됩니다. 선택된 카드는 금색 `.on` 글로우이고, 16장이 차면 나머지는 dim 처리합니다.
  - 필터 칩: 전체/불/물/땅/바람(기숙사 문양 `.ic` 사용), 정렬은 코스트·직업·특성입니다.
  - 카드에는 코스트 방패, 이름, 직업·특성 한 줄을 표시하고, 길게 누르면 UNQ 설명 팝업이 뜹니다.
- 공통 영역
  - 카운터 `12/16`, 코스트 합(`47/50`), 기숙사 분포 `3·4·2·3`.
  - 시너지 미리보기: 기존 칩 바(`renderBar`)를 "덱 전원이 전장에 있다고 가정한 인원/문턱"으로 계산해 재사용합니다.
  - 문턱 미달 특성은 `⚠ 죽은 특성(기계 1/2)` 경고를 띄웁니다. 경고는 막지 않고 알려주기만 합니다.
  - 버튼: [초기화] [추천덱 불러오기] [확정 · 시작](16/16일 때만 활성) [뒤로].
  - [뒤로]는 커스텀 → 추천 탭으로 돌아가고, 추천 탭에서는 첫 판이면 비활성입니다. 재시작 후에는 이전 화면으로 돌아갑니다.

**레이아웃**
- 가로(915×412 등): 왼쪽 약 60%는 필터 칩과 카드 그리드(6열, 내부 스크롤)입니다. 오른쪽은 16슬롯 트레이(4×4 미니 머리 아이콘), 시너지 미리보기, 확정 버튼입니다.
- 세로(412×915): 위에서부터 탭, 필터, 그리드(4열, 스크롤), 하단 고정 바입니다. 하단 바는 16슬롯 트레이(8×2 미니 아이콘) 한 줄과 [확정]으로 구성하고, 시너지 미리보기는 접이식 패널로 둡니다.
- 카드 그리드는 보관 미니 카드(`.bench-card`, 픽셀 베벨)를 그대로 재사용하면 에셋이 늘지 않습니다.

### 2) 커스텀 덱 제약과 추천 규칙

| 구분 | 규칙 |
|---|---|
| 하드(확정 불가) | 정확히 16장 / 중복 금지 / 기숙사별 최소 2·최대 6 / 코스트 합 ≤ 50 |
| 소프트(경고만) | 직업별 2명 미만 / 문턱 미달 특성(죽은 특성) / 4코 7장 이상(초반 약함) / 수호자+전사 4명 미만(탱 부족) / 지원가 0 |

- 기숙사 2~6은 한 속성 몰빵으로 상점 풀이 단조로워지는 것을 막기 위한 값입니다.
- 코스트 합 50은 로스터 평균(약 2.9)×16≈46.5에 여유를 둔 값입니다. 4코가 7명뿐이라 이론상 최대는 55이고, 50이면 4코 6장+3코 위주 같은 극단 덱만 막습니다. 추천 덱은 47입니다.
- 직업 문턱 5(2/3/5)는 한 직업이 5명 이상이어야 도달합니다. 균형 덱에서는 닿지 않고, 한 직업에 올인하는 커스텀 덱의 보상이 됩니다.

**추천 규칙**
- 기숙사 4·4·4·4
- 6직업 모두 2명 이상
- 포함한 특성은 모두 문턱을 만족(죽은 특성 0)
- 특성 종류 최대화
- 코스트 5/7/4(2코/3코/4코)
- 탱(수호자+전사) 5, 딜 6~8, 지원가 2

### 3) 덱이 상점·밸런스에 미치는 영향 (권고)

**풀은 16장 덱에서만 나오게 하는 것을 권합니다.** 40명 풀을 유지하면 덱을 짜는 의미가 없어집니다. `deal()`이 쓰는 풀만 `U.filter(덱)`으로 바꾸면 됩니다.

| 항목 | 권고 |
|---|---|
| 손패 중복 | 지금처럼 중복 금지(16장이면 4~6장 뽑기에 충분) |
| 코스트 가중치 `WT(r)` | 유지하되 덱에 없는 코스트 층은 제외하고 정규화 |
| 합성 속도 | 풀이 40→16으로 줄면 특정 영웅이 한 손패에 나올 확률이 약 10%→25%로 오릅니다. ★★(3장)가 2.5배쯤 빨라질 수 있어 가장 큰 변수입니다. |
| 리롤 비용 | 처음엔 2골드 유지 후 플레이테스트합니다. ★★ 평균 도달이 R3 이전이면 3골드로 올립니다. 목표는 ★★ 평균 R4~5, ★★★ R8 이후, 각성은 드물게입니다. |
| 4코 후반 점유율 | 덱에 4코가 4장뿐이면 장당 노출이 높아집니다. 문제가 되면 18%→15%로 낮춥니다. |
| 덱에 없는 시너지 | 영웅이 풀에 없으므로 자연히 발동 불가입니다. 별도 로직은 필요 없고, 시너지 바와 팝업에서 덱 외 항목을 회색 "이 덱엔 없음"으로 표시하면 충분합니다. |
| 보스 전설·효과 카드 | 영웅을 주는 카드가 있다면 덱 안에서만 나오게 맞춥니다. |

### 4) 구현 단계(변경 범위가 작은 순서)

| 단계 | 내용 | 검증 |
|---|---|---|
| S1 | `DEFAULT_DECK` 상수 하나와 `deal()`의 풀 한 줄 변경(UI 없음) | 만 번 `deal()`해도 덱 밖 영웅 0, 손패 중복 0 |
| S2 | 봇으로 합성 속도 계측(40 풀 대비) 후 리롤·가중치 조정 | ★★/★★★ 도달 라운드 분포 |
| S3 | 덱 화면 오버레이 + 추천 덱 탭만(확정으로 시작) | 5개 뷰포트 넘침 0, 시작·재시작 흐름 |
| S4 | 커스텀 그리드, 필터, 하드 제약 검증, 카운터 | 15/17장 확정 불가, 기숙사 1·7 불가, 코스트 51 불가 |
| S5 | 시너지 미리보기, 죽은 특성 경고, 시너지 바 dim | 경고 표시가 문턱표와 일치 |
| S6 | `localStorage` 저장, 재시작 시 덱 화면 | 저장 실패에도 정상 동작(try/catch) |
| S7 | 레이아웃 마감 | 모바일 5뷰포트, 콘솔 0, 10라운드 완주, base64 증가 0 |

---

## 요청 1-b. 최종 추천 1번 덱(16장)

초안은 7종 특성이어서 기계, 사제단, 왕족, 선도부, 아웃사이더가 빠졌습니다. 조건(속성 4·4·4·4, 직업 각 2명 이상, 죽은 특성 0, 특성 종류 최대, 코스트 5/7/4, 탱·딜·힐 균형)을 점수화해 랜덤 재시작 탐색을 돌렸습니다. **12종 특성은 이 탐색에서 나오지 않았고 최대는 11종**이었습니다. 상위 해 중에서 4코 탱과 초반 라인이 가장 매끄러운 덱을 골랐습니다.

| 기숙사 | 영웅 (코스트·직업·특성) |
|---|---|
| 불 | 라비(2·사수·야생), 브란(3·수호자·밴드부), 노아(3·공학자·아웃사이더), 레온(4·전사·왕족) |
| 물 | 포롱(2·지원가·정령), 니아(3·수호자·기계), 리아(3·사수·왕족), 미레아(4·마법사·사제단) |
| 땅 | 다몬(2·수호자·기사단), 미오(2·지원가·아웃사이더), 톨리(3·공학자·기계), 피코(4·마법사·승부사) |
| 바람 | 루안(2·사수·학생회), 엘라(3·공학자·기사단), 리에(3·마법사·정령), 아르(4·전사·용족) |

**분포표**

| 구분 | 분포 |
|---|---|
| 속성 | 불 4 · 물 4 · 땅 4 · 바람 4 |
| 직업 | 사수 3 · 수호자 3 · 마법사 3 · 공학자 3 · 전사 2 · 지원가 2 |
| 코스트 | 2코 5 · 3코 7 · 4코 4 (합 47) |
| 특성(11종) | 정령 2 · 기사단 2 · 기계 2 · 왕족 2 · 아웃사이더 2 · 야생 1 · 용족 1 · 학생회 1 · 승부사 1 · 밴드부 1 · 사제단 1 |

- 문턱을 맞추는 방법: 왕족(레온+리아), 아웃사이더(노아+미오), 기계(니아+톨리), 기사단(다몬+엘라), 정령(포롱+리에)은 모두 2명씩 넣어 문턱 2를 충족합니다. 1인 문턱 특성 6종(야생, 용족, 학생회, 승부사, 밴드부, 사제단)은 1명씩입니다. **12종 중 빠진 것은 선도부(문턱 2)뿐입니다.**
- 직업 문턱: 직업 4종이 3명씩이라 2단계(3명)까지 도달합니다. 전사와 지원가는 1단계(2명)입니다.
- 역할: 탱 5(브란, 니아, 다몬, 레온, 아르), 딜 9(사수 3 + 마법사 3 + 공학자 3), 힐 2(포롱, 미오)입니다. 지원가 2코가 힐러의 전부여서 후반 힐은 포롱/미오 ★ 합성이 핵심입니다.

**뽑은 이유**
- 4코 4장을 전사(레온, 아르)와 마법사(미레아, 피코)로 나눠 후반 화력과 탱을 모두 확보했습니다.
- 왕족은 레온(4코)과 리아(3코)라 중반에 리아를 깔고 레온을 기다리는 구조입니다.
- 불필요한 중복 특성 없이 시너지가 다양하게 켜집니다.

**운영법**
- 초반(R1~4, 2코 위주): 2코 5장은 수호자 1, 사수 2, 지원가 2입니다. 다몬(탱, 기사단)을 앞에 세우고 라비·루안을 뒤에 두며 포롱 또는 미오로 힐을 붙입니다. 3코가 나오면 브란이나 니아가 전열을 맡습니다.
- 중반(R5~7, 3코): 니아와 톨리로 기계 2, 다몬과 엘라로 기사단 2, 리에와 포롱으로 정령 2를 켭니다. 리아를 깔아 왕족을 준비하고, 노아는 미오와 떨어뜨려 배치합니다(아웃사이더는 단독일 때 공격이 올라갑니다).
- 후반(R8~10, 4코): 레온을 올려 왕족을 켜고(방어막과 공격력 상승), 아르는 후열 보호용 전사 겸 용족입니다. 미레아와 피코로 마법 화력을 완성합니다. 직업 문턱 5는 이 덱에서 불가능하니 시너지 폭으로 이기는 덱입니다.

---

## 요청 2. 평타 모션 시트 규격

### 프레임·격자·캔버스
- 모션 4컷(F1 대기/준비 → F2 당김 → F3 타격/발사 → F4 복귀)을 ChatGPT 한 번 생성으로 뽑기 위해 **2×2 격자, 1024×1024**로 만듭니다. 한 칸이 512×512라 기존 캐릭터 시트 스펙(512, 키 약 470, 발끝 y≈494)과 그대로 호환됩니다.
- 읽는 순서는 좌→우, 위→아래(F1, F2 / F3, F4)입니다.
- 로컬 후처리: 마젠타 제거 → 4칸 분리 → 발끝 기준선·중심 정렬 → 1×4 스트립 2048×512로 합본 → 게임용 112 셀로 축소 → 필요하면 WebP 한 장으로 묶습니다.

### 고정 규칙(모든 프레임 공통)
- 배경은 `#FF00FF` 단색입니다. 캐릭터에 마젠타·진한 분홍·보라 계열을 쓰지 않습니다. 분홍 계열 소품은 채도를 낮춰 구분합니다. 흰색은 이전처럼 `#F4F1E6`(오프화이트)을 씁니다.
- 방향은 **NE 뒷모습**(등이 카메라 쪽, 몸은 오른쪽 위를 향함)입니다. 공격 방향도 오른쪽 위입니다. 반대편 타깃은 게임에서 좌우 반전으로 처리하면 아트가 절반으로 줄어듭니다.
- 모든 프레임에서 키 약 470px, 가로 중심 x=256, 발끝 y≈494가 같아야 합니다. 발은 움직이지 않고 상체·팔·무기만 변합니다. 몸 기울임은 최대 ±12° 정도로 제한합니다.
- 시트에 넣지 않는 것: 이펙트(베기 궤적, 투사체, 빛, 불꽃), 그림자, 바닥, 글자, 격자선. 이펙트는 요청 3의 별도 시트가 담당합니다.
- F1은 기존 NE 대기 스프라이트와 같은 포즈로 맞춥니다. 그래야 대기와 공격 사이가 자연스럽게 이어집니다.

### 프레임별 변화 요약

| 프레임 | 무기·팔 | 몸 |
|---|---|---|
| F1 준비 | 평소 대기 자세 | 평상 |
| F2 당김 | 무기를 뒤로 젖히거나 활을 당김 | 몸을 살짝 비틀고 무게 뒤로 |
| F3 타격·발사 | 팔 완전 신장, 무기 최대 전개 | 앞으로 쏠림(발은 고정) |
| F4 복귀 | 무기를 내리며 F1로 | 반동 후 안정 |

### 게임 적용 타이밍
- 4프레임 합계는 320ms로, 프레임당 70/70/90/90ms입니다(약 12.5fps).
- 이펙트와 투사체는 F3 시작(140ms 지점)에 생성합니다. 데미지 로직은 지금처럼 공격 틱에 두고, 연출만 140ms 뒤에 붙이는 것이 1단계 권고입니다(전투 로직을 건드리지 않습니다).
- 공격 속도가 빠른 영웅(루안 0.7s, 루루 0.75s)은 `min(320, 유효공격간격×0.9)ms`로 재생 시간을 줄입니다.
- 공격 사이에는 기존 NE 대기 프레임으로 돌아갑니다.

### 파일명 규칙
영문 id 기준입니다: `luke`, `bran`, `rabi`, `yuna`, `pico`, `ella`.
- 원본(생성): `hero_<id>_atk_NE_2x2_raw.png` (1024×1024)
- 후처리 1×4: `hero_<id>_atk_NE_4f_2048x512.png`
- 게임용: `hero_<id>_atk_NE_4f_448x112.webp`
- 40명 확장 시 `atk_NE_atlas.webp` 한 장(448×4480)으로 묶는 방안을 권합니다. 7번 행 증가분은 WebP로 약 0.6~0.8MB로 예상됩니다. 단일 HTML에 base64로 넣으면 커지니 GitHub Pages 배포판은 외부 파일로 분리하는 것이 낫습니다.

### 직업별 평타 동작 예시
- 근접 검(전사): 어깨 뒤로 젖힌 뒤 대각선으로 한 번에 베는 동작입니다.
- 큰 북+말렛(수호자): 양손 말렛을 머리 위로 들었다가 앞으로 내리찍고 몸을 낮춥니다.
- 활(사수): 시위를 당겨 오른쪽 위로 겨눈 뒤 놓습니다.
- 지팡이·주사위(마법사): 시전은 팔을 앞으로 뻗어 던지거나 지팡이를 앞으로 내미는 동작입니다.
- 마이크(지원가): 마이크를 입 높이로 들고 반대 손을 뻗어 노래합니다.
- 석궁 포탑·드론(공학자): 겨누고 발사 반동을 주고 장전 레버를 돌립니다.

**양손·소품 캐릭터 주의점**
- 브란: 등의 북은 위치와 크기가 프레임마다 거의 변하지 않게 합니다. 말렛 두 개의 길이가 흔들리지 않아야 합니다. 북이 몸에 가려지는 정도도 일정하게 합니다.
- 유나: 마이크 케이블이나 소품을 늘리지 말고, 반대 손 동작으로 리듬을 줍니다.
- 라비: 꼬리와 귀는 프레임마다 소폭 움직여도 되지만 길이와 위치를 유지합니다.
- 피코와 엘라: 투사체(주사위, 볼트)와 포탑 본체는 시트에 그리지 않습니다(이펙트로 분리).

---

## 요청 3. 평타 이펙트(VFX) 시트 규격

**권장: 캐릭터와 분리한 별도 시트**를 씁니다. 40명 전용 이펙트를 만들 필요 없이 직업별 6종만 만들고 속성색은 게임에서 입힙니다.

### 배경과 색
- 이펙트는 빛나는 효과가 많아 마젠타 키잉이 어렵습니다. **검은 배경(`#000000`)으로 생성**하고 게임에서 `globalCompositeOperation='lighter'`(가산 합성)로 그리는 것을 권합니다.
- 이펙트는 흰색~밝은 회색 단색 톤으로 생성하고, 속성색은 게임에서 입힙니다(불 `#ff7a5c`, 물 `#6fb6ff`, 땅 `#a6d36a`, 바람 `#6ff0d8`). 4색 각각 오프스크린 캔버스에 한 번만 틴트해 캐시하면 부담이 없습니다.
- 마젠타 배경을 꼭 쓰고 싶으면 반투명 빛번짐을 포기하고 단단한 가장자리만 써야 합니다.

### 시트 분할: 1024×1024 2장, 4×4 격자, 셀 256×256
행 = 이펙트 종류, 열 = 4프레임입니다. 한 번에 한 장씩 생성합니다.

| 시트 | 행1 | 행2 | 행3 | 행4 |
|---|---|---|---|---|
| A 물리 | 근접 베기 궤적(전사) | 충격파 링(수호자) | 화살·탄환 이동(사수) | 화살 피격 스파크(사수) |
| B 마법·기계 | 마법 폭발(마법사) | 마법 구체 이동(마법사) | 치유 음표·빛(지원가) | 광선·총구 섬광(공학자) |

### 프레임 규칙
- 프레임 1은 작게 시작하고 프레임 4는 사라지는 단계입니다(페이드아웃).
- 이펙트의 기준점은 셀 중앙입니다.
- 베기 궤적은 오른쪽 위를 향한 호입니다. 충격파는 2:1로 눌린 타원 링(아이소 지면)입니다. 투사체는 오른쪽을 향한 모양으로 그리고 게임에서 회전시킵니다. 피격 스파크와 폭발은 전방향입니다.

### 게임 재생 방식
- 그리기 순서: 충격파는 지면 레이어(영웅보다 먼저)에 그립니다. 베기, 피격, 마법, 치유는 영웅 앞(영웅 이후)에 그립니다. 가산 합성을 씁니다.
- 타이밍: 이펙트 프레임당 70ms(4프레임 280ms)이고, F3 시작 140ms 시점에 생성합니다. 투사체는 시작점에서 목표까지 120~250ms로 이동하고, 이동 프레임 2장을 루프시킨 뒤 도착 시 피격 스파크를 재생합니다.
- 크기는 타일 크기에 맞춰 0.6~1.0배로 씁니다.

---

## 요청 4. ChatGPT 이미지 생성용 영문 프롬프트

사용 방법: 모든 프롬프트는 한 번에 한 장만 생성합니다. 대화마다 기존 NE 뒷모습 스프라이트(512 시트의 NE 한 칸)를 첨부하세요. 크기와 여백 보정은 로컬 후처리에서 합니다.

### 1) 루크 (전사·불·검)

```
Create ONE image only: a 2x2 grid animation frame sheet (4 frames, reading order left-to-right then top-to-bottom) showing the attached pixel-art character performing a basic sword attack. Canvas 1024x1024, each quadrant exactly 512x512, no gaps, no borders, no grid lines, no text, no labels. Solid flat pure magenta #FF00FF background in every quadrant. Use the attached image as the strict reference: same character design, colors, outfit, proportions, chunky retro pixel-art style with dark outlines, and the same NE back view (we see his back, body facing up-right away from the camera). In every frame: same scale (about 470px tall in the 512 cell), same horizontal center, feet planted on the same baseline near y=494, feet never move, only the upper body and sword change. No slash trails, no effects, no glow, no sparks, no shadow, no ground. Do not use magenta or purple on the character.
Frame 1: ready stance, sword held low at his right side, knees slightly bent (matches the reference pose).
Frame 2: wind-up, sword raised back over the right shoulder, torso twisted away, weight shifted back.
Frame 3: strike, full diagonal slash toward the upper-right, arm fully extended, body leaning forward, blade at maximum reach.
Frame 4: recovery, sword lowered after follow-through at his side, returning toward the ready stance.
```

### 2) 브란 (수호자·불·등에 큰 북+말렛)

```
Create ONE image only: a 2x2 grid animation frame sheet (4 frames, reading order left-to-right then top-to-bottom) showing the attached pixel-art character performing a basic mallet-and-drum attack. Canvas 1024x1024, each quadrant exactly 512x512, no gaps, no borders, no grid lines, no text, no labels. Solid flat pure magenta #FF00FF background in every quadrant. Use the attached image as the strict reference: same character design, colors, outfit, proportions, chunky retro pixel-art style with dark outlines, and the same NE back view (we see his back, body facing up-right away from the camera). The large round drum on his back must stay the same size, shape and position in every frame; the two mallets keep the same length. In every frame: same scale (about 470px tall in the 512 cell), same horizontal center, feet planted on the same baseline near y=494, feet never move. No shockwave, no effects, no glow, no sparks, no shadow, no ground. Do not use magenta or purple on the character.
Frame 1: ready stance, a mallet in each hand held at hip height (matches the reference pose).
Frame 2: wind-up, both mallets raised high above the head, shoulders pulled back, chest open.
Frame 3: strike, both mallets slammed forward and down toward the upper-right in front of him, body crouched and leaning into the blow.
Frame 4: recovery, mallets lowered and pulled back to hip height, body straightening up.
```

### 3) 라비 (사수·불·여우불 활)

```
Create ONE image only: a 2x2 grid animation frame sheet (4 frames, reading order left-to-right then top-to-bottom) showing the attached pixel-art character performing a basic bow attack. Canvas 1024x1024, each quadrant exactly 512x512, no gaps, no borders, no grid lines, no text, no labels. Solid flat pure magenta #FF00FF background in every quadrant. Use the attached image as the strict reference: same character design, colors, outfit, fox ears and fox tail, proportions, chunky retro pixel-art style with dark outlines, and the same NE back view (we see her back, body facing up-right away from the camera). In every frame: same scale (about 470px tall in the 512 cell), same horizontal center, feet planted on the same baseline near y=494, feet never move. The bow keeps the same size and shape. No arrows in flight, no fire, no glow, no effects, no shadow, no ground. Do not use magenta or purple on the character.
Frame 1: ready stance, bow held low in the left hand, arrow nocked loosely (matches the reference pose).
Frame 2: draw, bow raised toward the upper-right, string pulled back to the cheek, fox tail swaying slightly.
Frame 3: release, bow arm fully extended toward the upper-right, string just released and vibrating, drawing hand open and snapped back, no arrow visible.
Frame 4: recovery, bow lowering, drawing hand returning to the string, body relaxing.
```

### 4) 유나 (지원가·물·마이크)

```
Create ONE image only: a 2x2 grid animation frame sheet (4 frames, reading order left-to-right then top-to-bottom) showing the attached pixel-art character performing a basic singing attack with a microphone. Canvas 1024x1024, each quadrant exactly 512x512, no gaps, no borders, no grid lines, no text, no labels. Solid flat pure magenta #FF00FF background in every quadrant. Use the attached image as the strict reference: same character design, colors, outfit, proportions, chunky retro pixel-art style with dark outlines, and the same NE back view (we see her back, body facing up-right away from the camera). In every frame: same scale (about 470px tall in the 512 cell), same horizontal center, feet planted on the same baseline near y=494, feet never move. The microphone keeps the same size and shape with no cable. No music notes, no sound waves, no sparkles, no glow, no effects, no shadow, no ground. Do not use magenta or purple on the character; keep any pink on her design low-saturation so it does not resemble the background.
Frame 1: ready stance, microphone held at chest height in one hand (matches the reference pose).
Frame 2: inhale, microphone lifted to mouth height, chin tilted up, the free hand raised, shoulders back.
Frame 3: sing, microphone extended toward the upper-right with the free arm spread wide, head tilted up, chest open.
Frame 4: recovery, microphone lowered to chest height, body swaying back to the ready stance.
```

### 5) 피코 (마법사·땅·승부사, 주사위) — 추천

```
Create ONE image only: a 2x2 grid animation frame sheet (4 frames, reading order left-to-right then top-to-bottom) showing the attached pixel-art character performing a basic dice-throwing magic attack. Canvas 1024x1024, each quadrant exactly 512x512, no gaps, no borders, no grid lines, no text, no labels. Solid flat pure magenta #FF00FF background in every quadrant. Use the attached image as the strict reference: same character design, colors, outfit, proportions, chunky retro pixel-art style with dark outlines, and the same NE back view (we see his back, body facing up-right away from the camera). In every frame: same scale (about 470px tall in the 512 cell), same horizontal center, feet planted on the same baseline near y=494, feet never move. No flying dice, no magic circle, no glow, no sparks, no effects, no shadow, no ground. Do not use magenta or purple on the character.
Frame 1: ready stance, a dice held in the right hand at waist height (matches the reference pose).
Frame 2: wind-up, throwing arm pulled back behind the shoulder with the dice cocked, torso twisted.
Frame 3: throw, arm swung forward and up toward the upper-right, fingers spread open and the hand empty, body leaning forward.
Frame 4: recovery, arm follow-through coming back down, a new dice back in hand near the waist.
```

### 6) 엘라 (공학자·바람·석궁 포탑) — 추천

```
Create ONE image only: a 2x2 grid animation frame sheet (4 frames, reading order left-to-right then top-to-bottom) showing the attached pixel-art character performing a basic crossbow attack. Canvas 1024x1024, each quadrant exactly 512x512, no gaps, no borders, no grid lines, no text, no labels. Solid flat pure magenta #FF00FF background in every quadrant. Use the attached image as the strict reference: same character design, colors, outfit, proportions, chunky retro pixel-art style with dark outlines, and the same NE back view (we see her back, body facing up-right away from the camera). In every frame: same scale (about 470px tall in the 512 cell), same horizontal center, feet planted on the same baseline near y=494, feet never move. The crossbow keeps the same size and shape. No bolt in flight, no turret, no muzzle flash, no glow, no effects, no shadow, no ground. Do not use magenta or purple on the character.
Frame 1: ready stance, crossbow held low across the body (matches the reference pose).
Frame 2: aim, crouching slightly, crossbow raised toward the upper-right with the stock pulled to the shoulder.
Frame 3: fire, trigger pulled, crossbow kicks upward from recoil, torso rocks back slightly, arms tense.
Frame 4: reload, crossbow lowered, the free hand cranking the lever, body straightening up.
```

### 이펙트 시트 A (물리계열)

```
Create ONE image only: a 4x4 grid sprite sheet of white pixel-art combat visual effects on a pure black #000000 background. Canvas 1024x1024, each cell exactly 256x256, no gaps, no borders, no grid lines, no text, no labels, no characters. Style: chunky retro pixel-art, all effects drawn in white to light gray with a brighter white core and darker gray soft edges, designed to be tinted with a color later. Each row is one effect with 4 animation frames left to right, starting small and bright at frame 1 and fading out by frame 4, centered in its cell.
Row 1: sword slash arc, a crescent sweeping toward the upper-right, growing then thinning out.
Row 2: shockwave ring on the ground, a flat 2:1 oval ellipse seen from an isometric angle, expanding outward and fading.
Row 3: arrow and bullet in flight, pointing right, a fast streak with a short tail, 4 slightly varying frames suitable for looping.
Row 4: small hit spark burst, radial, shards flying outward and fading.
```

### 이펙트 시트 B (마법·기계)

```
Create ONE image only: a 4x4 grid sprite sheet of white pixel-art combat visual effects on a pure black #000000 background. Canvas 1024x1024, each cell exactly 256x256, no gaps, no borders, no grid lines, no text, no labels, no characters. Style: chunky retro pixel-art, all effects drawn in white to light gray with a brighter white core and darker gray soft edges, designed to be tinted with a color later. Each row is one effect with 4 animation frames left to right, starting small and bright at frame 1 and fading out by frame 4, centered in its cell.
Row 1: magic burst explosion, a round blast with radial flares, expanding then dissipating.
Row 2: magic orb in flight, pointing right, a glowing orb with a short comet tail, 4 slightly varying frames suitable for looping.
Row 3: healing effect, floating music notes and soft sparkles rising upward with a gentle light, fading out.
Row 4: beam and muzzle flash, a short energy beam pointing right with a flash at its origin, brightening then fading.
```

### 마법사·공학자 추천
- **마법사: 피코(추천).** 주사위를 던지는 동작이 "던지기→빈손"이라 4컷이 가장 읽기 쉽습니다. 루비의 용염(지팡이 시전)은 지팡이를 앞으로 내미는 동작이라 차이가 작아서 다른 파일럿(루크 등)과 비교하기 어렵습니다. 피코는 추천 덱에도 들어 있고 승부사 연출 방향도 눈에 띕니다.
- **공학자: 엘라(추천).** 석궁은 "겨누기→반동→장전"이 분명한 실루엣이라 4프레임 유지가 쉽습니다. 모아의 드론은 프레임마다 형태·위치가 어긋나기 쉽고, 포탑 본체를 시트에서 빼는 연출도 필요합니다. 엘라도 추천 덱에 들어 있습니다.

### 참고
- 파일럿 6명 중 추천 덱에 들어가는 영웅은 브란이 아닌 라비, 피코, 엘라입니다(루크, 유나, 브란은 제외). 파일럿은 직업 대표성이 목적이라 그대로 진행해도 됩니다.
- 이 답변은 v23.2 아티팩트를 기준으로 만들었고, 요청하신 대로 아티팩트와 코드는 수정하지 않았습니다. GitHub의 v25와는 로스터·스탯이 같다고 가정했습니다. 특성 문턱이 v25 기준 말씀과 다르면 추천 덱 검증을 다시 돌려 드리겠습니다.

---

## 피클 로컬 교차 검증 (v25 `artifact_v25_export.html`의 `U`/`SYN` 실데이터 기준)

- Claude 추천 덱 16장: 중복 0, 속성 불4·물4·땅4·바람4, 직업 사수3·수호자3·공학자3·마법사3·전사2·지원가2(전 직업 문턱 2 이상), 코스트 2코5·3코7·4코4(합 47), 특성 11종 28포인트(정령2·기사단2·기계2·왕족2·아웃사이더2 + 야생·용족·학생회·승부사·밴드부·사제단 각1), **죽은 특성 0** — v25 SYN.trait 문턱과 일치 확인.
- 총 HP 2,960 / 총 ATK 337 / 추정 초당 피해 313.6 / 탱커(수호자+전사) HP 1,830 (초안: HP 3,030 / ATK 347 / DPS 321.6 / 탱 HP 2,010 — 초안 대비 특성 7→11종, 스탯 합계는 약 3% 낮지만 시너지 폭이 4종 늘어남).
- 12종 전부는 16장으로 불가능(2인 문턱 특성 5종×2=10 + 1인 문턱 7종=17장 필요). 최대 11종.
- 빠진 특성은 선도부 1종(2인 문턱, 후보 3명: 이그젤·레인·제트).
