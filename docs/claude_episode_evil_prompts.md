# 디펜스 아카데미 — 에피소드 배경·악신 프롬프트 (Claude 응답 원문)

- 출처: Claude 대화방 「게임판과 배경 각도」 `https://claude.ai/chat/cc0dad56-397c-3a2b-9f37-a7750f31d9be`
- 회수 시각: 2026-12-25 08:09 KST (Opus 5.6 중간)
- 요청 요지: v25/v26 맵 규격(1320×1173, BX=35, BY=-65, BW=440, BH=391, 30.5° 성벽 정합, 7×10, 상단 0행 게이트 7개) + ChatGPT 기획안(8장·악신 5종) → 지피티 이미지 생성용 영문 프롬프트.
- Claude 안내: "이미지 1장마다 **공통 블록 + 개별 블록**을 한 메시지로 붙여넣고, 다음 장은 새 메시지로 요청하세요." / "**배경은 v25 낮 배경을 레이아웃 참고용으로 꼭 함께 첨부하세요.**" / "악신 도트는 **컨셉 아트 1장 + 기존 영웅 도트 1장**을 함께 첨부하세요." / "외형은 모두 Claude 제안이며, 도트는 #FF00FF와 섞이지 않도록 몸 색에서 분홍·자주 계열을 뺐다."

---

## 1. 에피소드 배경

### 공통 블록 A (배경 8장 모두)

```
Generate exactly ONE image: a game battle-map background. Do not make a collage, variations or multiple panels.

REFERENCE: The attached image is the LAYOUT reference only. Match its camera, floor position, wall angles and framing exactly. Replace its theme, buildings, props, colors and lighting with the CHAPTER description below.

CANVAS: 1320 x 1173 px (aspect ratio 1.1253:1). If that exact size is unavailable, keep the same ratio. No borders, no letterboxing.

PROJECTION: True parallel isometric projection. No perspective, no vanishing point, no lens distortion. Every wall base, roofline, window row, light row and fence follows one of two directions only: 30.5 degrees rising to the right or 30.5 degrees falling to the right. All verticals are perfectly vertical.

BATTLE FLOOR (pixel coordinates on a 1320 x 1173 canvas, origin top-left):
- Top corner (762, 414), right corner (1261, 709), bottom corner (548, 1130), left corner (49, 835).
- This flat parallelogram holds a 7-lane x 10-row battlefield. Lanes run from the upper-right edge down to the lower-left edge.
- Keep it completely empty: no props, stairs, holes, cracks, puddles or debris. Do NOT draw grid lines or tiles for the game board; the game adds them later.
- Even, mid-tone, low-contrast, low-saturation surface with only subtle texture. Never dark, never glowing. Small, darkly outlined character sprites must stay clearly readable on it.

FIXED STRUCTURES:
- UPPER-RIGHT EDGE, from (762, 414) to (1261, 709): one continuous wall or barrier, parallel to the edge and just outside it, with EXACTLY 7 enemy entrances of identical size and even spacing, one per lane. Entrance centers are near x = 798, 869, 940, 1012, 1083, 1154, 1225. All 7 are fully visible and unobstructed.
- UPPER-LEFT EDGE, from (49, 835) to (762, 414): themed architecture or terrain parallel to the edge, with NO enemy entrances.
- LOWER-LEFT EDGE, from (49, 835) to (548, 1130): the defenders' low barricade, parallel to the edge and just outside it. It must not cover the floor.
- LOWER-RIGHT EDGE, from (548, 1130) to (1261, 709): only low props, outside the floor.

FRAMING: Show the full height of the scene: complete roof tips, spires and treetops, with open sky above them. Nothing tall is cropped at the top edge.

STYLE: Highly detailed 2.5D pixel art, crisp pixel clusters, clean dark outlines, rich materials, concept-art quality. Medieval fantasy mixed with a modern school.

FORBIDDEN: text, letters, numbers, readable signs, logos, watermarks, UI, arrows, guide lines, people, characters, monsters, animals, corpses, gore.

CHAPTER:
```

### 1장 「색을 잃은 입학생」 — 시간대: 봄날 아침 (Claude 제안)

```
File name: ep01_academy_entrance.png
Setting: the academy's outdoor training ground on entrance ceremony day.
Time and sky: bright spring morning, clear pale-blue sky, soft clouds, petals high in the air.
Palette: cream stone, slate-blue roofs, fresh green, soft gold. One deliberate accent: a few colorless white-grey banners among banners of red, blue, teal and amber.
Upper-left: grand academy facade with a clock tower (clock face without numerals), arched corridor, tall windows, ceremony garlands.
Entrances: 7 arched training gates in pale stone, each filled with a translucent blue simulation-magic barrier.
Defense line: polished wooden training fence with brass fittings and two crystal posts.
Lower-right props: practice dummies, weapon racks, flower beds, a small ceremony podium with a dim colorless crystal orb.
Floor: smooth warm-beige training-yard stone.
Mood: hopeful, slightly lonely, a new beginning.
```

### 2장 「타오르는 남부 전선」 — 시간대: 해 질 녘 (Claude 제안)

```
File name: ep02_southern_front.png
Setting: a blacksmith village on the southern border, turned into an emergency defense line beside a lava field.
Time and sky: burning sunset, orange-red sky, tall smoke columns, drifting embers, a volcano on the horizon.
Palette: charcoal, rust red, ember orange, iron grey, warm sandstone.
Upper-left: sturdy forge houses with chimneys, a large open smithy with a glowing furnace, scorched but standing roofs.
Entrances: 7 breaches framed by black basalt and bent iron, lava light glowing behind each one.
Defense line: improvised barricade of anvils, iron plates, sandbags, wagon wheels and spears.
Lower-right props: abandoned evacuation carts, water barrels, tool crates, narrow cooled-lava rocks with thin glowing seams.
Floor: ash-dusted warm-grey paving, clearly lighter than the surroundings, no lava on it.
Mood: urgent, heroic, a hometown worth protecting.
```

### 3장 「별빛 아래의 아카데미」 — 시간대: 맑은 밤, 별빛 축제 (Claude 제안)

```
File name: ep03_starlight_festival.png
Setting: the academy dormitory courtyard during the Starlight Festival.
Time and sky: clear night, dense stars, a soft milky way, a few shooting stars, no moon.
Palette: deep navy, violet-blue, warm lantern gold, small accents of red, blue, teal and amber for the four dormitories.
Upper-left: four connected dormitory facades, each with its own accent color and abstract emblem, lit windows, string lights between the roofs.
Entrances: 7 festival archways with star-shaped lanterns and dark violet curtains. One curtain has a subtle abstract ring symbol, a hidden cult clue.
Defense line: decorated festival fence with paper lanterns, ribbons and crystal lamps.
Lower-right props: food stalls, a small band stage with drums, guitar and speakers, star ornaments, flower pots.
Floor: evenly lit pale lavender-grey stone, bright enough for night combat.
Mood: warm, romantic, joyful, with a faint sense of being watched.
```

### 4장 「생명을 삼키는 숲」 — 시간대: 안개 낀 늦은 오후 (Claude 제안)

```
File name: ep04_devouring_forest.png
Setting: a priesthood sanctuary at the edge of a corrupted western forest.
Time and sky: late afternoon, sickly yellow-green overcast sky, pale light shafts through mist.
Palette: moss green, bone white, ochre, dark bark brown, toxic yellow-green accents.
Upper-left: white stone sanctuary with stained glass and a small bell tower, half untouched and half overgrown by blackened roots.
Entrances: 7 hollow openings between giant twisted tree trunks, equal in size, each filled with yellow-green toxic mist.
Defense line: white sacred stones, wooden stakes, prayer ribbons and holy lanterns with clean warm light.
Lower-right props: refugee tents, blankets, medicine crates, healthy herbs beside withered plants, small mushroom clusters.
Floor: pale weathered sanctuary stone with very light moss at the outer rim only.
Mood: sorrowful, eerie, fragile faith.
```

### 5장 「멈추어 버린 세계」 — 시간대: 해가 멈춘 창백한 낮 (Claude 제안)

```
File name: ep05_frozen_world.png
Setting: a mountain refuge road in the far north where time itself has frozen.
Time and sky: pale frozen daylight, a white sun with a perfect ice halo, motionless clouds, a faint aurora. Snowflakes hang still in the air.
Palette: ice blue, silver white, slate grey, muted steel, tiny warm lamp accents.
Upper-left: snow-covered waystation and watchtower, a frozen waterfall stopped mid-fall, perfectly aligned icicles.
Entrances: 7 flawless symmetrical ice arches, severe and orderly, each filled with still white-blue light.
Defense line: overturned sleds, supply crates, wooden palisade and warm braziers.
Lower-right props: abandoned travel bags, a frozen wagon, snow-covered signposts with blank boards, small pines.
Floor: matte packed snow over grey-blue stone, clearly darker than pure white, no reflections and no glare.
Mood: silent, beautiful, oppressive order.
```

### 6장 「혼돈의 저편」 — 시간대: 낮과 황혼이 뒤섞인 하늘 (Claude 제안)

```
File name: ep06_beyond_chaos.png
Setting: a ruined eastern front fortress torn apart by dimensional rifts.
Time and sky: a fractured sky where shards of noon, dusk and starry night meet along jagged cracks.
Palette: storm teal, silver grey, muted indigo, pale yellow lightning accents.
Upper-left: broken fortress walls and towers, some blocks floating and displaced, with every displaced piece still in the same isometric directions.
Entrances: 7 equal jagged rift portals inside a line of broken stone frames, swirling teal and white inside.
Defense line: battered military barricade of shields, chains, spears and stabilizing magic pylons.
Lower-right props: torn blank war banners, floating rubble, scattered supplies, a broken compass-like device without markings.
Floor: solid, flat, undistorted blue-grey fortress stone. All spatial distortion stays outside it.
Mood: unstable, suspicious, windswept, truth hidden behind the cracks.
```

### 7장 「모든 것은 하나로」 — 시간대: 개기일식 (Claude 제안)

```
File name: ep07_all_becomes_one.png
Setting: the academy's grand central hall, turned into a cult ritual site while the school collapses. The roof is torn open and the sky is fully visible.
Time and sky: total solar eclipse, black sun with a thin pale-gold corona, dark crimson-violet clouds spiraling around it.
Palette: black, deep crimson, tarnished gold, cold ash grey.
Upper-left: ruined hall wall with tall broken stained-glass windows, collapsing balconies, torn dormitory banners in four faded colors.
Entrances: 7 dark ritual archways with tarnished gold rings above them, black-crimson energy inside.
Defense line: students' desperate barricade of desks, chairs, lockers, bookshelves and magic lanterns.
Lower-right props: fallen chandelier, scattered books with blank pages, ritual candles, broken columns, a small abandoned school bag.
Floor: intact neutral warm-grey marble, evenly lit and brighter than the walls. No ritual circle on it.
Mood: betrayal, dread, a sacred place defiled.
```

### 8장 「우리가 선택한 미래」 — 시간대: 새벽에서 아침으로 (기획안 반영)

```
File name: ep08_chosen_future.png
Setting: the academy's final defense line at its damaged front grounds, the school still standing.
Time and sky: daybreak. The upper-right sky is retreating black storm cloud, the left sky is rose, peach and gold sunrise with the last morning stars.
Palette: dawn gold, rose, soft blue, cream stone, with the last traces of black at the entrances.
Upper-left: scarred academy facade under repair with scaffolding, patched roofs, relit windows, ivy and new blossoms.
Entrances: 7 broken gates filled with fading black energy, thin golden light leaking through.
Defense line: the strongest barricade, built together from academy fence, forge iron, sanctuary stones, northern sled wood and four-colored blank banners.
Lower-right props: rebuilding tools, stacked stone, lumber, potted saplings, flowers, warm lanterns.
Floor: clean cream-grey stone in soft morning light, a few repairs at the outer rim only.
Mood: hope, friendship, free will, the last stand before a new day.
```

---

## 2. 악신 5종 (외형은 모두 Claude 제안)

### 공통 블록 B (컨셉 아트)

```
Generate exactly ONE image: a full-body character concept illustration of a single original fantasy evil god. No turnaround, no extra poses, no panels.
Format: vertical 2:3. Entire body, weapon and silhouette fully inside the frame.
View: front three-quarter, slightly low angle, imposing.
Style: polished, highly detailed anime-influenced fantasy game concept art, strong readable silhouette, clear materials, dramatic rim light.
Background: simple dark-to-mid neutral gradient with faint themed atmosphere, no scenery.
Original design only; do not resemble any existing game, film or comic character.
Forbidden: text, logo, watermark, UI, other characters, gore, nudity.

CHARACTER:
```

### 공통 블록 C (인게임 도트)

```
Generate exactly ONE image: one in-game boss sprite. No sprite sheet, no extra poses, no panels.
References: use the attached concept art for the design, and the attached hero sprite ONLY for pixel size, outline thickness and shading style. Do not copy the hero.
Canvas: 512 x 512 px, square.
View: front boss view, standing and facing the viewer. Full body visible, idle battle stance, horizontally centered, lowest point about 20 px above the bottom edge.
Scale: large and heavy. The boss fills about 90% of the canvas height and has a clearly broader, bulkier silhouette than a normal hero.
Style: chunky retro SD pixel art, about 3 heads tall, big readable shapes, thick dark outline, limited palette, 2-3 step cel shading, hard square pixels. No anti-aliasing, blur, gradients or painterly detail.
Background: one flat solid #FF00FF from edge to edge. No shadow, floor, glow, particles or texture.
Do not use magenta, pink or bright purple on the character. All effects must be opaque, hard-edged pixel shapes attached to the body.
Forbidden: text, watermark, UI, border, other characters.

CHARACTER:
```

### 바르가스 (불·용암·파괴) — 핵심: 가슴에 용광로를 품은 파괴의 대장장이

**(a) 컨셉 아트: 블록 B +**

```
File name: evil_vargas_concept.png
Vargas, evil god of fire, lava and destruction. A towering, massively broad tyrant with an inverted-triangle torso, huge forearms and short heavy legs. Skin of cracked black basalt with molten orange seams. His chest is an open iron furnace with a white-hot core behind broken bars. Face: a heavy iron jaw guard, burning amber eyes, a deep scar of lava across the brow. Two thick swept-back horns, the left one snapped off. Hair and beard of dense ember flame. Scorched dark-iron shoulder plates and a tattered rust-red war skirt. Weapon: a colossal hammer made from a village anvil, wrapped in broken chains. Colors: charcoal black, ember orange, rust red, dark iron. Expression: furious, contemptuous, enjoying the ruin.
```

**(b) 도트: 블록 C +**

```
File name: evil_vargas_front_512.png
Vargas, giant lava blacksmith god. Very broad torso, huge forearms, short legs. Black basalt body with a few thick orange cracks, glowing furnace chest with iron bars, iron jaw, amber eyes, one full horn and one broken horn (the broken horn is his left one), blocky flame hair and beard, dark-iron shoulder plates, rust-red war skirt. Holds an oversized anvil hammer resting on the ground beside him. Palette: charcoal, orange, yellow, rust red, iron grey.
```

### 모르베인 (땅·독·침식) — 핵심: 자비로운 사제처럼 보이며 생명을 빼앗는 존재

**(a) 컨셉 아트: 블록 B +**

```
File name: evil_morvein_concept.png
Morvein, evil god of earth, poison and erosion who devours life. A very tall, gaunt, hunched figure with long thin arms, dressed like a false saint. The body is woven from dead roots and grey bark. Face: a smooth pale wooden mask with no mouth and three narrow vertical eye slits glowing yellow-green. A wide mantle of layered mushroom caps and rotting leaves covers the shoulders, and a veil of fine hanging roots falls behind the head like a priest's hood. Dried flowers bloom and wither across the chest. Long root fingers. Weapon: a crooked staff ending in a sickle-shaped branch, with a cage lantern holding stolen green life-light. Lower robe dissolves into crawling roots. Colors: bone white, moss green, bark brown, ochre, toxic yellow-green. Expression: calm, gentle, deeply wrong.
```

**(b) 도트: 블록 C +**

```
File name: evil_morvein_front_512.png
Morvein, tall hunched false-saint god of decay. Pale wooden mask with three vertical yellow-green eye slits and no mouth, hood of hanging roots, very wide mushroom-cap mantle, bark body, long root fingers, mossy robe ending in thick roots on the ground. Holds a crooked sickle-branch staff with a small cage lantern of green light. The wide mantle makes the silhouette boss-sized. Palette: bone white, moss green, bark brown, ochre, yellow-green.
```

### 니벨리스 (물·얼음·정체) — 핵심: 완벽한 대칭, 멈춘 시계, 감정 없는 심판자

**(a) 컨셉 아트: 블록 B +**

```
File name: evil_nivelis_concept.png
Nivelis, evil god of water, ice and stasis who enforces absolute order. A tall, slender, androgynous sovereign in perfectly symmetrical armor, standing with rigid ceremonial posture. Face: flawless white porcelain with closed eyes and one thin vertical crack, showing no emotion. Long straight silver hair, frozen in place. Behind the head floats a large ice halo shaped like a stopped clock, with two hands and no numerals. Layered knightly plate of clear blue ice and silver, a high collar, and a long floor-length mantle that falls like a frozen waterfall. A small dark seal over the heart shows loyalty to a greater master. Weapon: a long, perfectly straight ice scepter-sword held point-down with both hands. Colors: ice blue, silver, white, deep navy. Expression: serene, merciless, obedient.
```

**(b) 도트: 블록 C +**

```
File name: evil_nivelis_front_512.png
Nivelis, symmetrical ice sovereign. White porcelain face with closed eyes and one vertical crack, straight silver hair, large solid ice clock-halo behind the head with two hands and no numbers, wide angular ice-and-silver shoulder armor, high collar, long frozen-waterfall mantle spreading at the base. Both hands hold a straight ice scepter-sword point-down in the center. Perfect left-right symmetry. Palette: white, silver, ice blue, deep navy.
```

### 카오니스 (바람·혼돈·공간 왜곡) — 핵심: 끊어진 사슬과 어긋난 몸, 도망친 악신

**(a) 컨셉 아트: 블록 B +**

```
File name: evil_kaonis_concept.png
Kaonis, evil god of wind, chaos and warped space who discovered his master's plan and fled. A tall, lean, wiry figure with a strongly asymmetrical silhouette, leaning as if about to vanish. The body is split into several cleanly displaced slices, slightly offset, with pale starry void between them. Face: a silver mask split diagonally, one half grinning, the other half blank, with one sharp yellow eye visible. Wild windswept teal-white hair. A torn half-cloak blows sideways on one side only, while the other shoulder carries jagged silver armor. A broken black collar and snapped chains hang from the neck and wrist, proof of his escape. Weapon: a curved blade made of a shard of broken sky, held in reverse grip. Colors: storm teal, silver, dark slate, sharp yellow accents. Expression: mocking on the surface, wary and afraid underneath.
```

**(b) 도트: 블록 C +**

```
File name: evil_kaonis_front_512.png
Kaonis, asymmetrical trickster god of warped space. Silver mask split diagonally into a grin and a blank half, one yellow eye, wild teal-white hair, huge torn half-cloak blowing to one side, jagged silver armor on the other shoulder, broken black collar and snapped chains. Torso and one arm are cut into 3-4 chunky offset slices that stay connected by dark slate pixels, with no background showing through. Holds a curved sky-shard blade in reverse grip. The wide cloak makes the silhouette boss-sized. Palette: teal, silver, dark slate, white, yellow.
```

### 아르케온 (가칭, 어둠·혼돈·지배·파괴) — 핵심: 네 악신의 색이 박힌 왕관, 아직 완성되지 못한 몸

**(a) 컨셉 아트: 블록 B +**

```
File name: evil_arkeon_concept.png
Arkeon, the primordial evil god and final boss, shown in an INCOMPLETE descent. A colossal regal figure whose body is only partly formed. The upper body is majestic: black armor like polished void, edged in tarnished pale gold. The right arm is complete and armored; the left arm is unfinished, only a framework of black shards and gold lines. Below the waist the body breaks into massive black crystal fragments instead of legs. Face: a smooth featureless black mask with one vertical slit of cold white light. Above the head floats a broken crown of four large shards: ember orange, moss green, ice blue and storm teal, the four evil gods born from him. The chest has a hollow circular opening containing a small eclipse with a pale-gold rim. A vast cape of solid darkness frames the body. Weapon: an unfinished greatsword, half forged blade and half floating fragments. Colors: black, deep midnight blue, pale gold, cold white, with the four crown accents. Expression: absolute, silent dominion.
```

**(b) 도트: 블록 C +**

```
File name: evil_arkeon_front_512.png
Arkeon, colossal unfinished final boss, the largest and heaviest silhouette of all five evil gods, filling about 95% of the canvas height. Smooth black mask with one vertical white light slit, floating four-shard crown (orange, moss green, ice blue, teal) placed close above the head, black armor with pale-gold edges, hollow round chest opening showing a solid black eclipse with a gold rim, complete armored right arm, left arm made of chunky black shards joined by gold pixels, lower body made of large black crystal fragments reaching the ground instead of legs, wide solid cape. Holds a half-finished greatsword in the right hand. Use midnight-blue highlights so the black shapes stay readable. Palette: black, midnight blue, pale gold, white, four small crown accents.
```

---

## 3. Claude 확인할 점 (원문 요약)

- **바닥 타일**: 배경에는 격자를 그리지 말라고 했어요. v25처럼 게임판 타일은 나중에 합성해야 판 위치가 유지돼요.
- **출현문**: 결과가 나오면 문이 정확히 7개인지 먼저 세어보세요. 개수가 틀리면 보정이 안 되니 다시 뽑아야 해요. 각도가 조금 틀어진 건 제가 맞출 수 있어요.
- **1장부터 테스트**: 8장을 한꺼번에 뽑기 전에 1장으로 각도와 크기를 확인하는 게 좋아요.
- **보스 방향**: 적은 화면 오른쪽 위에서 왼쪽 아래로 내려와요. 정면 도트가 전투에서 어색하면, 같은 디자인으로 왼쪽 아래를 보는 버전을 추가하면 돼요.
- "1장 배경이 나오면 올려주세요. 게임판을 겹쳐서 각도와 출현문 위치를 확인해 드릴게요."
