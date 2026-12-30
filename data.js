/* 삼국지 군웅전 — 게임 데이터 (194년 군웅할거 · 역사·연의 기반, 자체 설계 수치)
   어떤 상용 게임의 이미지·문구·수치표도 사용하지 않습니다. */
(function (root) {
  "use strict";

  /* 194년 1월 군웅할거 — 9인의 군주.
     stars: 1 쉬움 · 2 보통 · 3 어려움 / mark: 초상화 배경에 새기는 세력 한자 */
  var LORDS = {
    cao: {
      id: "cao", name: "조조", hanja: "曹操", mark: "魏",
      color: "#2f5f8a", colorSoft: "#4b7fb0",
      title: "실리의 패자", traitName: "간웅",
      traitDesc: "내정 효과 +15% · 매달 명령 +1 · 상업 수입 +10%",
      stars: 2, start: "허창",
      gold: 1500, rice: 6000,
      style: "중원의 교차로 허창·진류 — 인재와 자금이 넉넉해 빠르게 성장합니다."
    },
    liu: {
      id: "liu", name: "유비", hanja: "劉備", mark: "蜀",
      color: "#3f7b4a", colorSoft: "#5c9d63",
      title: "인덕의 군주", traitName: "인덕",
      traitDesc: "등용 성공률 +18 · 포상 비용 30% 절감 · 징병 민심 타격 절반",
      stars: 3, start: "서주",
      gold: 800, rice: 4200,
      style: "관우·장비의 무력은 천하제일 — 사방이 강적이니 인덕으로 인재를 모으십시오."
    },
    sun: {
      id: "sun", name: "손책", hanja: "孫策", mark: "吳",
      color: "#a8322a", colorSoft: "#c95043",
      title: "강동의 소패왕", traitName: "수군",
      traitDesc: "강가 도시(건업·회계·시상·수춘·형주·장사·양양·영안) 전투 병력 +12% · 성방 개발 +15% · 훈련 효과 +20%",
      stars: 2, start: "건업",
      gold: 1200, rice: 5200,
      style: "젊은 영걸과 강동 수군 — 물길을 끼고 싸우면 아무도 이기지 못합니다."
    },
    won: {
      id: "won", name: "원소", hanja: "袁紹", mark: "袁",
      color: "#b08a2f", colorSoft: "#d0ad55",
      title: "하북의 패주", traitName: "명문",
      traitDesc: "징병 비용 20% 절감 · 등용 성공률 +10 · 시작 병력이 가장 두텁다",
      stars: 1, start: "업",
      gold: 1800, rice: 7000,
      style: "사세삼공의 명문 — 병력과 장수진이 두터워 하북을 호령할 기반이 갖춰졌습니다."
    },
    yeopo: {
      id: "yeopo", name: "여포", hanja: "呂布", mark: "呂",
      color: "#6a3d8a", colorSoft: "#8f5cae",
      title: "무쌍의 비장", traitName: "무신",
      traitDesc: "돌격 피해 +15% · 일기토에서 무력 보정 +8 · 내정 효과 −15%",
      stars: 3, start: "낙양",
      gold: 900, rice: 3800,
      style: "천하무쌍의 무력 — 그러나 사방이 강적이고 내정이 약해 빠르게 승부를 봐야 합니다."
    },
    pyo: {
      id: "pyo", name: "유표", hanja: "劉表", mark: "荊",
      color: "#3f7f8a", colorSoft: "#5fa3ad",
      title: "형주의 유종", traitName: "수성",
      traitDesc: "성방 개발 +25% · 수비 전투에서 받는 피해 −10%",
      stars: 2, start: "양양",
      gold: 1100, rice: 5600,
      style: "팔준의 명사 — 양양을 중심으로 중원과 형남을 노릴 수 있는 안정적인 자리입니다."
    },
    ma: {
      id: "ma", name: "마등", hanja: "馬騰", mark: "涼",
      color: "#a85a2c", colorSoft: "#c97c4a",
      title: "서량의 웅호", traitName: "기병",
      traitDesc: "돌격 피해 +12% · 출진 시 사기 보정 +4 · 징병 비용 10% 절감",
      stars: 2, start: "장안",
      gold: 950, rice: 4400,
      style: "서북의 기병 — 장안·서량의 관중과 양주를 거점 삼아 중원을 노립니다."
    },
    jang: {
      id: "jang", name: "유장", hanja: "劉璋", mark: "益",
      color: "#2f8a6f", colorSoft: "#4fb39a",
      title: "익주의 풍요", traitName: "풍요",
      traitDesc: "쌀 수입 +20% · 성방 개발 +15% · 포상 비용 20% 절감",
      stars: 1, start: "성도",
      gold: 1400, rice: 7200,
      style: "천부의 곡창 익주 — 한중과 형주로 뻗어 나가기 전에 내실을 다지십시오."
    },
    gong: {
      id: "gong", name: "공손찬", hanja: "公孫瓚", mark: "燕",
      color: "#6f7a8c", colorSoft: "#93a0b5",
      title: "백마의 장군", traitName: "백마의종",
      traitDesc: "돌격 피해 +12% · 훈련 효과 +20% · 성방 개발 +10%",
      stars: 3, start: "북평",
      gold: 800, rice: 4000,
      style: "변방의 백마 기병 — 북평에서 나가는 길은 계(薊) 하나뿐, 계를 넘어 원소를 꺾어야 천하가 열립니다."
    }
  };

  var LORD_ORDER = ["cao", "liu", "sun", "won", "yeopo", "pyo", "ma", "jang", "gong"];

  /* 좌표는 400×560 지도 기준. 인접은 양방향(연결 도로 = EDGES). 194년 1월 군웅할거 · 9군주 + 9개 공백지(재야 성).
     terrain: 전투 무대 배경(plain 평원 · river 강가 · mountain 산성 · fort 성벽 · snow 설원 · desert 황토) */
  var CITIES = {
    /* ── 하북·북방 ── */
    bukpyung: {
      id: "bukpyung", name: "북평", hanja: "北平", x: 346, y: 62, size: "중도시", region: "북방", terrain: "snow",
      adj: ["gye"], owner: "gong",
      pop: 18, agro: 52, trade: 44, order: 58, wall: 64, troops: 6500, morale: 78, train: 70
    },
    gye: {
      id: "gye", name: "계", hanja: "薊", x: 268, y: 50, size: "중도시", region: "유주", terrain: "snow",
      adj: ["bukpyung", "eop", "nampy"], owner: "neutral",
      pop: 15, agro: 50, trade: 42, order: 48, wall: 58, troops: 4200, morale: 60, train: 48
    },
    eop: {
      id: "eop", name: "업", hanja: "鄴", x: 258, y: 116, size: "대도시", region: "하북", terrain: "plain",
      adj: ["jinyang", "nampy", "bokyang", "gye", "nakyang"], owner: "won",
      pop: 28, agro: 74, trade: 66, order: 60, wall: 68, troops: 11000, morale: 72, train: 58
    },
    nampy: {
      id: "nampy", name: "남피", hanja: "南皮", x: 334, y: 130, size: "중도시", region: "하북", terrain: "plain",
      adj: ["eop", "bokyang", "gye"], owner: "won",
      pop: 20, agro: 64, trade: 56, order: 56, wall: 56, troops: 6500, morale: 70, train: 56
    },
    jinyang: {
      id: "jinyang", name: "진양", hanja: "晉陽", x: 198, y: 104, size: "중도시", region: "병주", terrain: "mountain",
      adj: ["eop", "nakyang", "seoryang"], owner: "neutral",
      pop: 16, agro: 50, trade: 46, order: 50, wall: 62, troops: 4800, morale: 60, train: 52
    },
    /* ── 서북·관중 ── */
    seoryang: {
      id: "seoryang", name: "서량", hanja: "西涼", x: 44, y: 104, size: "중도시", region: "양주", terrain: "desert",
      adj: ["jangan", "jinyang"], owner: "ma",
      pop: 14, agro: 42, trade: 50, order: 46, wall: 54, troops: 5200, morale: 66, train: 58
    },
    jangan: {
      id: "jangan", name: "장안", hanja: "長安", x: 104, y: 190, size: "대도시", region: "관중", terrain: "desert",
      adj: ["seoryang", "nakyang", "hanjung", "wan"], owner: "ma",
      pop: 22, agro: 54, trade: 60, order: 48, wall: 66, troops: 8000, morale: 74, train: 62
    },
    /* ── 중원 ── */
    nakyang: {
      id: "nakyang", name: "낙양", hanja: "洛陽", x: 184, y: 202, size: "대도시", region: "중원", terrain: "fort",
      adj: ["jinyang", "eop", "bokyang", "heochang", "jangan", "wan"], owner: "yeopo",
      pop: 20, agro: 48, trade: 66, order: 40, wall: 66, troops: 8500, morale: 68, train: 62
    },
    heochang: {
      id: "heochang", name: "허창", hanja: "許昌", x: 200, y: 268, size: "대도시", region: "중원", terrain: "fort",
      adj: ["nakyang", "jinryu", "wan", "yeonam", "yangyang"], owner: "cao",
      pop: 26, agro: 76, trade: 66, order: 62, wall: 60, troops: 8500, morale: 74, train: 62
    },
    jinryu: {
      id: "jinryu", name: "진류", hanja: "陳留", x: 258, y: 266, size: "중도시", region: "중원", terrain: "plain",
      adj: ["bokyang", "heochang", "seoju", "yeonam"], owner: "cao",
      pop: 22, agro: 66, trade: 60, order: 58, wall: 54, troops: 6000, morale: 70, train: 56
    },
    bokyang: {
      id: "bokyang", name: "복양", hanja: "濮陽", x: 292, y: 202, size: "중도시", region: "중원", terrain: "plain",
      adj: ["eop", "nampy", "nakyang", "jinryu", "seoju"], owner: "neutral",
      pop: 18, agro: 58, trade: 50, order: 50, wall: 56, troops: 5000, morale: 60, train: 50
    },
    seoju: {
      id: "seoju", name: "서주", hanja: "徐州", x: 334, y: 244, size: "중도시", region: "서주", terrain: "plain",
      adj: ["bokyang", "jinryu", "yeonam", "suchun"], owner: "liu",
      pop: 22, agro: 66, trade: 58, order: 58, wall: 55, troops: 7000, morale: 74, train: 56
    },
    yeonam: {
      id: "yeonam", name: "여남", hanja: "汝南", x: 272, y: 330, size: "중도시", region: "중원", terrain: "plain",
      adj: ["jinryu", "heochang", "seoju", "suchun"], owner: "neutral",
      pop: 20, agro: 66, trade: 52, order: 48, wall: 52, troops: 5200, morale: 60, train: 48
    },
    wan: {
      id: "wan", name: "완", hanja: "宛", x: 136, y: 306, size: "중도시", region: "형북", terrain: "plain",
      adj: ["jangan", "nakyang", "heochang", "yangyang", "hanjung"], owner: "neutral",
      pop: 19, agro: 62, trade: 54, order: 50, wall: 58, troops: 5400, morale: 60, train: 50
    },
    /* ── 파촉·한중 ── */
    hanjung: {
      id: "hanjung", name: "한중", hanja: "漢中", x: 84, y: 268, size: "중도시", region: "파촉", terrain: "mountain",
      adj: ["jangan", "seongdo", "wan"], owner: "neutral",
      pop: 16, agro: 60, trade: 42, order: 52, wall: 62, troops: 5000, morale: 60, train: 50
    },
    seongdo: {
      id: "seongdo", name: "성도", hanja: "成都", x: 52, y: 356, size: "대도시", region: "파촉", terrain: "mountain",
      adj: ["hanjung", "yeongan"], owner: "jang",
      pop: 26, agro: 84, trade: 64, order: 66, wall: 64, troops: 8500, morale: 70, train: 50
    },
    yeongan: {
      id: "yeongan", name: "영안", hanja: "永安", x: 124, y: 384, size: "중도시", region: "파촉", terrain: "mountain",
      adj: ["seongdo", "hyeongju"], owner: "jang",
      pop: 16, agro: 58, trade: 50, order: 56, wall: 62, troops: 5500, morale: 66, train: 50
    },
    /* ── 형주·강동 ── */
    yangyang: {
      id: "yangyang", name: "양양", hanja: "襄陽", x: 198, y: 338, size: "중도시", region: "형주", terrain: "river",
      adj: ["heochang", "wan", "hyeongju"], owner: "pyo",
      pop: 22, agro: 70, trade: 62, order: 62, wall: 66, troops: 7500, morale: 70, train: 54
    },
    hyeongju: {
      id: "hyeongju", name: "형주", hanja: "荊州", x: 180, y: 412, size: "중도시", region: "형주", terrain: "river",
      adj: ["yangyang", "yeongan", "jangsa", "sisang"], owner: "pyo",
      pop: 21, agro: 66, trade: 60, order: 54, wall: 58, troops: 6000, morale: 62, train: 52
    },
    jangsa: {
      id: "jangsa", name: "장사", hanja: "長沙", x: 190, y: 478, size: "중도시", region: "형남", terrain: "river",
      adj: ["hyeongju", "sisang"], owner: "neutral",
      pop: 17, agro: 64, trade: 48, order: 52, wall: 54, troops: 5500, morale: 62, train: 50
    },
    sisang: {
      id: "sisang", name: "시상", hanja: "柴桑", x: 268, y: 406, size: "중도시", region: "강동", terrain: "river",
      adj: ["suchun", "hyeongju", "jangsa", "geoneop"], owner: "neutral",
      pop: 15, agro: 52, trade: 46, order: 50, wall: 50, troops: 4600, morale: 60, train: 50
    },
    suchun: {
      id: "suchun", name: "수춘", hanja: "壽春", x: 328, y: 322, size: "중도시", region: "회남", terrain: "river",
      adj: ["seoju", "yeonam", "geoneop", "sisang"], owner: "neutral",
      pop: 22, agro: 66, trade: 60, order: 48, wall: 58, troops: 6000, morale: 62, train: 52
    },
    geoneop: {
      id: "geoneop", name: "건업", hanja: "建業", x: 354, y: 388, size: "대도시", region: "강동", terrain: "river",
      adj: ["suchun", "sisang", "hoegye"], owner: "sun",
      pop: 27, agro: 72, trade: 76, order: 60, wall: 64, troops: 8500, morale: 72, train: 60
    },
    hoegye: {
      id: "hoegye", name: "회계", hanja: "會稽", x: 330, y: 456, size: "중도시", region: "강동", terrain: "river",
      adj: ["geoneop"], owner: "sun",
      pop: 20, agro: 60, trade: 62, order: 54, wall: 52, troops: 6000, morale: 68, train: 56
    }
  };

  var CITY_ORDER = [
    "bukpyung", "gye", "eop", "nampy", "jinyang", "seoryang", "jangan", "nakyang",
    "heochang", "jinryu", "bokyang", "seoju", "hanjung", "wan", "yeonam", "suchun",
    "yangyang", "seongdo", "yeongan", "hyeongju", "sisang", "geoneop", "jangsa", "hoegye"
  ];

  /* 연결 도로(간선) 목록 — adj 양방향에서 한 번씩만 뽑는다 */
  var EDGES = [];
  (function () {
    CITY_ORDER.forEach(function (a, i) {
      CITIES[a].adj.forEach(function (b) {
        if (CITY_ORDER.indexOf(b) > i) EDGES.push([a, b]);
      });
    });
  })();

  /* 강가 도시: 손책 수군 특기 적용(장강·한수 연안) */
  var RIVER_CITIES = {
    geoneop: 1, hoegye: 1, sisang: 1, suchun: 1, hyeongju: 1, jangsa: 1, yangyang: 1, yeongan: 1
  };

  /* 장수 — lord: 소속 세력 id / "wild" 재야.
     194년 각 군주의 고유 장수진을 갖추고, 재야에는 제갈량·조운·마초급 인재를 배치. */
  var GENERALS = {
    /* 조조군 (허창) */
    cao:      { id: "cao", name: "조조", hanja: "曹操", w: 74, i: 92, p: 94, c: 88, trait: "간웅", lord: "cao", city: "heochang", loyalty: 100, lead: true },
    hahudon:  { id: "hahudon", name: "하후돈", hanja: "夏侯惇", w: 90, i: 58, p: 60, c: 78, trait: "맹장", lord: "cao", city: "heochang", loyalty: 96 },
    hahuyeon: { id: "hahuyeon", name: "하후연", hanja: "夏侯淵", w: 91, i: 62, p: 58, c: 70, trait: "신속", lord: "cao", city: "heochang", loyalty: 95 },
    join:     { id: "join", name: "조인", hanja: "曹仁", w: 83, i: 56, p: 60, c: 66, trait: "철벽", lord: "cao", city: "jinryu", loyalty: 94 },
    ijeon:    { id: "ijeon", name: "이전", hanja: "李典", w: 78, i: 72, p: 70, c: 70, trait: "유장", lord: "cao", city: "jinryu", loyalty: 90 },
    akjin:    { id: "akjin", name: "악진", hanja: "樂進", w: 84, i: 56, p: 58, c: 60, trait: "선봉", lord: "cao", city: "jinryu", loyalty: 90 },
    sunok:    { id: "sunok", name: "순욱", hanja: "荀彧", w: 28, i: 96, p: 97, c: 82, trait: "왕좌", lord: "cao", city: "heochang", loyalty: 90 },
    jeonguk:  { id: "jeonguk", name: "정욱", hanja: "程昱", w: 26, i: 90, p: 88, c: 72, trait: "모사", lord: "cao", city: "heochang", loyalty: 88 },
    jeonwi:   { id: "jeonwi", name: "전위", hanja: "典韋", w: 94, i: 30, p: 26, c: 46, trait: "호위", lord: "cao", city: "heochang", loyalty: 90 },

    /* 유비군 (서주) */
    yubi:     { id: "yubi", name: "유비", hanja: "劉備", w: 75, i: 72, p: 80, c: 99, trait: "인덕", lord: "liu", city: "seoju", loyalty: 100, lead: true },
    gwanu:    { id: "gwanu", name: "관우", hanja: "關羽", w: 97, i: 75, p: 62, c: 88, trait: "무신", lord: "liu", city: "seoju", loyalty: 98 },
    jangbi:   { id: "jangbi", name: "장비", hanja: "張飛", w: 96, i: 34, p: 26, c: 44, trait: "호걸", lord: "liu", city: "seoju", loyalty: 98 },
    michuk:   { id: "michuk", name: "미축", hanja: "糜竺", w: 30, i: 72, p: 86, c: 80, trait: "재물", lord: "liu", city: "seoju", loyalty: 88 },
    ganyong:  { id: "ganyong", name: "간옹", hanja: "簡雍", w: 38, i: 70, p: 74, c: 74, trait: "변설", lord: "liu", city: "seoju", loyalty: 84 },
    songeon:  { id: "songeon", name: "손건", hanja: "孫乾", w: 34, i: 64, p: 72, c: 70, trait: "사신", lord: "liu", city: "seoju", loyalty: 82 },

    /* 손책군 (건업) */
    sonchaek: { id: "sonchaek", name: "손책", hanja: "孫策", w: 92, i: 68, p: 72, c: 90, trait: "소패왕", lord: "sun", city: "geoneop", loyalty: 100, lead: true },
    juyu:     { id: "juyu", name: "주유", hanja: "周瑜", w: 56, i: 98, p: 90, c: 92, trait: "화계", lord: "sun", city: "geoneop", loyalty: 96 },
    taesaja:  { id: "taesaja", name: "태사자", hanja: "太史慈", w: 92, i: 58, p: 46, c: 62, trait: "신궁", lord: "sun", city: "geoneop", loyalty: 88 },
    jeongbo:  { id: "jeongbo", name: "정보", hanja: "程普", w: 72, i: 82, p: 80, c: 84, trait: "노장", lord: "sun", city: "geoneop", loyalty: 92 },
    hwanggae: { id: "hwanggae", name: "황개", hanja: "黃蓋", w: 79, i: 66, p: 58, c: 70, trait: "고육", lord: "sun", city: "geoneop", loyalty: 90 },
    handang:  { id: "handang", name: "한당", hanja: "韓當", w: 80, i: 58, p: 52, c: 66, trait: "궁병", lord: "sun", city: "hoegye", loyalty: 88 },

    /* 원소군 (업) */
    wonsso:   { id: "wonsso", name: "원소", hanja: "袁紹", w: 68, i: 76, p: 82, c: 86, trait: "명문", lord: "won", city: "eop", loyalty: 100, lead: true },
    anryang:  { id: "anryang", name: "안량", hanja: "顔良", w: 94, i: 30, p: 26, c: 42, trait: "맹장", lord: "won", city: "eop", loyalty: 90 },
    munchu:   { id: "munchu", name: "문추", hanja: "文醜", w: 93, i: 28, p: 24, c: 40, trait: "맹장", lord: "won", city: "eop", loyalty: 90 },
    janghap:  { id: "janghap", name: "장합", hanja: "張郃", w: 90, i: 72, p: 62, c: 70, trait: "명장", lord: "won", city: "nampy", loyalty: 86 },
    jeonpung: { id: "jeonpung", name: "전풍", hanja: "田豐", w: 30, i: 94, p: 86, c: 66, trait: "직간", lord: "won", city: "eop", loyalty: 82 },
    gwakdo:   { id: "gwakdo", name: "곽도", hanja: "郭圖", w: 32, i: 82, p: 76, c: 60, trait: "참언", lord: "won", city: "eop", loyalty: 80 },
    heoyu:    { id: "heoyu", name: "허유", hanja: "許攸", w: 28, i: 84, p: 78, c: 54, trait: "탐욕", lord: "won", city: "eop", loyalty: 62 },
    simbae:   { id: "simbae", name: "심배", hanja: "審配", w: 60, i: 78, p: 80, c: 70, trait: "충렬", lord: "won", city: "nampy", loyalty: 88 },

    /* 여포군 (낙양) */
    yeopo:    { id: "yeopo", name: "여포", hanja: "呂布", w: 100, i: 28, p: 18, c: 34, trait: "무신", lord: "yeopo", city: "nakyang", loyalty: 100, lead: true },
    jingung:  { id: "jingung", name: "진궁", hanja: "陳宮", w: 40, i: 92, p: 86, c: 74, trait: "기책", lord: "yeopo", city: "nakyang", loyalty: 86 },
    jangryo:  { id: "jangryo", name: "장료", hanja: "張遼", w: 92, i: 80, p: 62, c: 78, trait: "위진", lord: "yeopo", city: "nakyang", loyalty: 84 },
    gosun:    { id: "gosun", name: "고순", hanja: "高順", w: 88, i: 60, p: 52, c: 62, trait: "함진", lord: "yeopo", city: "nakyang", loyalty: 88 },
    wiseok:   { id: "wiseok", name: "위속", hanja: "魏續", w: 72, i: 40, p: 38, c: 44, trait: "반복", lord: "yeopo", city: "nakyang", loyalty: 58 },
    hoseong:  { id: "hoseong", name: "후성", hanja: "侯成", w: 70, i: 38, p: 40, c: 46, trait: "용장", lord: "yeopo", city: "nakyang", loyalty: 60 },

    /* 유표군 (양양) */
    yupyo:    { id: "yupyo", name: "유표", hanja: "劉表", w: 40, i: 78, p: 84, c: 88, trait: "수성", lord: "pyo", city: "yangyang", loyalty: 100, lead: true },
    munbing:  { id: "munbing", name: "문빙", hanja: "文聘", w: 82, i: 68, p: 60, c: 66, trait: "철벽", lord: "pyo", city: "hyeongju", loyalty: 90 },
    chaemo:   { id: "chaemo", name: "채모", hanja: "蔡瑁", w: 66, i: 62, p: 68, c: 60, trait: "수군", lord: "pyo", city: "yangyang", loyalty: 86 },
    goeryang: { id: "goeryang", name: "괴량", hanja: "蒯良", w: 30, i: 88, p: 84, c: 74, trait: "지략", lord: "pyo", city: "yangyang", loyalty: 88 },
    hwangjo:  { id: "hwangjo", name: "황조", hanja: "黃祖", w: 68, i: 52, p: 48, c: 50, trait: "노장", lord: "pyo", city: "yangyang", loyalty: 84 },
    hansung:  { id: "hansung", name: "한숭", hanja: "韓嵩", w: 36, i: 74, p: 72, c: 66, trait: "사신", lord: "pyo", city: "yangyang", loyalty: 78 },

    /* 마등군 (장안) */
    madeung:  { id: "madeung", name: "마등", hanja: "馬騰", w: 88, i: 54, p: 60, c: 78, trait: "기병", lord: "ma", city: "jangan", loyalty: 100, lead: true },
    macho:    { id: "macho", name: "마초", hanja: "馬超", w: 97, i: 46, p: 40, c: 72, trait: "서량", lord: "ma", city: "jangan", loyalty: 96 },
    bangdeok: { id: "bangdeok", name: "방덕", hanja: "龐德", w: 92, i: 62, p: 52, c: 64, trait: "충용", lord: "ma", city: "jangan", loyalty: 92 },
    mahyu:    { id: "mahyu", name: "마휴", hanja: "馬休", w: 76, i: 48, p: 50, c: 56, trait: "족장", lord: "ma", city: "seoryang", loyalty: 94 },
    yangheung:{ id: "yangheung", name: "양흥", hanja: "楊興", w: 74, i: 40, p: 42, c: 50, trait: "용장", lord: "ma", city: "jangan", loyalty: 84 },

    /* 유장군 (성도) */
    yujang:   { id: "yujang", name: "유장", hanja: "劉璋", w: 32, i: 58, p: 74, c: 72, trait: "풍요", lord: "jang", city: "seongdo", loyalty: 100, lead: true },
    jangim:   { id: "jangim", name: "장임", hanja: "張任", w: 86, i: 74, p: 60, c: 70, trait: "충렬", lord: "jang", city: "seongdo", loyalty: 94 },
    eoman:    { id: "eoman", name: "엄안", hanja: "嚴顔", w: 84, i: 60, p: 56, c: 66, trait: "노익장", lord: "jang", city: "yeongan", loyalty: 88 },
    oui:      { id: "oui", name: "오의", hanja: "吳懿", w: 78, i: 64, p: 64, c: 70, trait: "외척", lord: "jang", city: "seongdo", loyalty: 86 },
    naengpo:  { id: "naengpo", name: "냉포", hanja: "冷苞", w: 78, i: 46, p: 44, c: 50, trait: "용장", lord: "jang", city: "seongdo", loyalty: 80 },
    yugwe:    { id: "yugwe", name: "유괴", hanja: "劉璝", w: 76, i: 48, p: 46, c: 52, trait: "수비", lord: "jang", city: "seongdo", loyalty: 84 },

    /* 공손찬군 (북평) */
    gongsom:  { id: "gongsom", name: "공손찬", hanja: "公孫瓚", w: 86, i: 62, p: 58, c: 74, trait: "백마의종", lord: "gong", city: "bukpyung", loyalty: 100, lead: true },
    gongsowol:{ id: "gongsowol", name: "공손월", hanja: "公孫越", w: 78, i: 44, p: 46, c: 56, trait: "기병", lord: "gong", city: "bukpyung", loyalty: 96 },
    eomgang:  { id: "eomgang", name: "엄강", hanja: "嚴綱", w: 82, i: 48, p: 44, c: 54, trait: "돌격", lord: "gong", city: "bukpyung", loyalty: 88 },
    jeonhae:  { id: "jeonhae", name: "전해", hanja: "田楷", w: 74, i: 56, p: 58, c: 60, trait: "수비", lord: "gong", city: "bukpyung", loyalty: 86 },
    gwanjeong:{ id: "gwanjeong", name: "관정", hanja: "關靖", w: 66, i: 58, p: 52, c: 56, trait: "참모", lord: "gong", city: "bukpyung", loyalty: 84 },

    /* 재야 (탐색으로 만나는 무장) */
    joun:       { id: "joun", name: "조운", hanja: "趙雲", w: 95, i: 78, p: 62, c: 80, trait: "충용", lord: "wild", city: "seoju", loyalty: 0 },
    jegalryang: { id: "jegalryang", name: "제갈량", hanja: "諸葛亮", w: 28, i: 100, p: 96, c: 92, trait: "신기", lord: "wild", city: "yangyang", loyalty: 0 },
    bangtong:   { id: "bangtong", name: "방통", hanja: "龐統", w: 25, i: 96, p: 88, c: 70, trait: "기책", lord: "wild", city: "yangyang", loyalty: 0 },
    seoseo:     { id: "seoseo", name: "서서", hanja: "徐庶", w: 56, i: 88, p: 78, c: 72, trait: "효도", lord: "wild", city: "yangyang", loyalty: 0 },
    hwangchung: { id: "hwangchung", name: "황충", hanja: "黃忠", w: 93, i: 62, p: 55, c: 70, trait: "노익장", lord: "wild", city: "jangsa", loyalty: 0 },
    wiyeon:     { id: "wiyeon", name: "위연", hanja: "魏延", w: 90, i: 50, p: 45, c: 55, trait: "반골", lord: "wild", city: "jangsa", loyalty: 0 },
    gamnyeong:  { id: "gamnyeong", name: "감녕", hanja: "甘寧", w: 88, i: 56, p: 40, c: 62, trait: "수적", lord: "wild", city: "hyeongju", loyalty: 0 },
    yukson:     { id: "yukson", name: "육손", hanja: "陸遜", w: 62, i: 92, p: 84, c: 80, trait: "화공", lord: "wild", city: "geoneop", loyalty: 0 },
    noesok:     { id: "noesok", name: "노숙", hanja: "魯肅", w: 45, i: 88, p: 90, c: 86, trait: "대도", lord: "wild", city: "geoneop", loyalty: 0 },
    gangyu:     { id: "gangyu", name: "강유", hanja: "姜維", w: 88, i: 88, p: 78, c: 78, trait: "기재", lord: "wild", city: "seongdo", loyalty: 0 },
    baeksu:     { id: "baeksu", name: "법정", hanja: "法正", w: 40, i: 90, p: 82, c: 66, trait: "독단", lord: "wild", city: "seongdo", loyalty: 0 },
    samaui:     { id: "samaui", name: "사마의", hanja: "司馬懿", w: 40, i: 98, p: 94, c: 84, trait: "인내", lord: "wild", city: "heochang", loyalty: 0 },
    heojeo:     { id: "heojeo", name: "허저", hanja: "許褚", w: 95, i: 26, p: 30, c: 50, trait: "호위", lord: "wild", city: "heochang", loyalty: 0 },
    gahudo:     { id: "gahudo", name: "가후", hanja: "賈詡", w: 30, i: 96, p: 90, c: 70, trait: "독계", lord: "wild", city: "jangan", loyalty: 0 },
    jangro:     { id: "jangro", name: "장로", hanja: "張魯", w: 40, i: 70, p: 76, c: 68, trait: "도교", lord: "wild", city: "hanjung", loyalty: 0 },
    jangsu:     { id: "jangsu", name: "장수", hanja: "張繡", w: 89, i: 52, p: 56, c: 64, trait: "맹장", lord: "wild", city: "wan", loyalty: 0 },
    hansu:      { id: "hansu", name: "한수", hanja: "韓遂", w: 80, i: 72, p: 72, c: 74, trait: "서량", lord: "wild", city: "seoryang", loyalty: 0 },
    hwata:      { id: "hwata", name: "화타", hanja: "華佗", w: 10, i: 90, p: 78, c: 72, trait: "신의", lord: "wild", city: "seoju", loyalty: 0 },
    jindeung:   { id: "jindeung", name: "진등", hanja: "陳登", w: 42, i: 84, p: 88, c: 76, trait: "재주", lord: "wild", city: "seoju", loyalty: 0 },
    eombaekho:  { id: "eombaekho", name: "엄백호", hanja: "嚴白虎", w: 78, i: 42, p: 36, c: 46, trait: "호걸", lord: "wild", city: "hoegye", loyalty: 0 },
    wangnang:   { id: "wangnang", name: "왕랑", hanja: "王朗", w: 28, i: 78, p: 84, c: 78, trait: "학식", lord: "wild", city: "hoegye", loyalty: 0 },
    jeonye:     { id: "jeonye", name: "전예", hanja: "田豫", w: 78, i: 76, p: 80, c: 70, trait: "변방", lord: "wild", city: "gye", loyalty: 0 },
    yuyeop:     { id: "yuyeop", name: "유엽", hanja: "劉曄", w: 34, i: 88, p: 82, c: 70, trait: "지략", lord: "wild", city: "suchun", loyalty: 0 },
    juta:       { id: "juta", name: "주태", hanja: "周泰", w: 87, i: 48, p: 44, c: 64, trait: "호위", lord: "wild", city: "sisang", loyalty: 0 },
    gireung:    { id: "gireung", name: "기령", hanja: "紀靈", w: 82, i: 48, p: 50, c: 56, trait: "용장", lord: "wild", city: "suchun", loyalty: 0 },
    janggoeng:  { id: "janggoeng", name: "장굉", hanja: "張紘", w: 30, i: 82, p: 84, c: 74, trait: "문사", lord: "wild", city: "geoneop", loyalty: 0 }
  };

  var GENERAL_ORDER = [
    "cao", "hahudon", "hahuyeon", "join", "ijeon", "akjin", "sunok", "jeonguk", "jeonwi",
    "yubi", "gwanu", "jangbi", "michuk", "ganyong", "songeon",
    "sonchaek", "juyu", "taesaja", "jeongbo", "hwanggae", "handang",
    "wonsso", "anryang", "munchu", "janghap", "jeonpung", "gwakdo", "heoyu", "simbae",
    "yeopo", "jingung", "jangryo", "gosun", "wiseok", "hoseong",
    "yupyo", "munbing", "chaemo", "goeryang", "hwangjo", "hansung",
    "madeung", "macho", "bangdeok", "mahyu", "yangheung",
    "yujang", "jangim", "eoman", "oui", "naengpo", "yugwe",
    "gongsom", "gongsowol", "eomgang", "jeonhae", "gwanjeong",
    "joun", "jegalryang", "bangtong", "seoseo", "hwangchung", "wiyeon",
    "gamnyeong", "yukson", "noesok", "gangyu", "baeksu", "samaui", "heojeo", "gahudo", "jangro",
    "jangsu", "hansu", "hwata", "jindeung", "eombaekho", "wangnang", "jeonye", "yuyeop", "juta", "gireung", "janggoeng"
  ];

  /* 진형/전술 — v4: 일제사격 추가, 리스크·리턴 문구 강화 */
  var TACTICS = {
    charge: { id: "charge", name: "돌격", desc: "피해 ×1.45 · 받는 피해 ×1.20 · 일제사격에 강함", icon: "⚔" },
    volley: { id: "volley", name: "일제사격", desc: "피해 ×1.28 · 화계에 강함 · 궁병 부대 +15%", icon: "🏹" },
    fire:   { id: "fire", name: "화계", desc: "지력 비례 피해 · 적 사기 −9 · 지력 낮으면 역풍", icon: "🔥" },
    hold:   { id: "hold", name: "방어", desc: "피해 ×0.75 · 받는 피해 ×0.75 · 돌격에 강함", icon: "🛡" },
    duel:   { id: "duel", name: "일기토 도발", desc: "양군 1:1 대결 · 승리 시 적 사기 −22 / 패배 시 아군 −18", icon: "🐯" }
  };
  var TACTIC_ORDER = ["charge", "volley", "fire", "hold", "duel"];

  /* 일기토 3택 */
  var DUEL_MOVES = {
    strike: { id: "strike", name: "필살", beats: "feint" },
    guard:  { id: "guard", name: "방어", beats: "strike" },
    feint:  { id: "feint", name: "견제", beats: "guard" }
  };

  /* ---------- v4: 병종 상성 (보병 > 기병 > 궁병 > 보병) ----------
     보병(성채 방어↑) · 기병(평지 돌격↑) · 궁병(선제 사격/공성 보조) */
  var TROOP_TYPES = {
    inf: { id: "inf", name: "보병", hanja: "步", icon: "🛡", color: "#8b6f47",
      desc: "성채 방어 +8% · 방어 전술 +6% · 기병을 이긴다" },
    cav: { id: "cav", name: "기병", hanja: "騎", icon: "🐴", color: "#a84a2a",
      desc: "돌격 +12% · 평지 돌격 +20% · 궁병을 이긴다" },
    arc: { id: "arc", name: "궁병", hanja: "弓", icon: "🏹", color: "#3f7b4a",
      desc: "전투 시작 선제 사격 · 성벽 이점 절반 무시 · 보병을 이긴다" }
  };
  var TROOP_ORDER = ["inf", "cav", "arc"];
  /* 장수 특기 → 주력 병종 (기본값). 전투 전에 부대 편성으로 바꿀 수 있다. */
  var UNIT_TRAITS = {
    cav: ["기병", "서량", "백마의종", "돌격", "신속", "소패왕", "호걸", "맹장", "용장", "선봉", "족장", "무신", "호위", "반골", "수적", "변방"],
    arc: ["신궁", "궁병", "화계", "화공", "노장", "지략", "모사", "기책", "신기", "독계", "사신", "변설", "문사", "학식", "참모", "효도"],
    inf: ["철벽", "함진", "수비", "충용", "충렬", "고육", "위진", "명장", "노익장", "수성", "수군", "대도", "인내", "기재", "재주", "도교"]
  };

  /* ---------- v4: 전장 지형 보정 (수비 성의 terrain 기준) ----------
     att: 공격측 피해 배율(/수성 이점) · cav: 기병 돌격 배율 · arc: 궁병 선제 사격 배율 */
  var TERRAIN_BATTLE = {
    plain:    { id: "plain", name: "평지", att: 1.00, cav: 1.20, arc: 1.00, note: "기병 돌격 +20%" },
    mountain: { id: "mountain", name: "산악", att: 0.88, cav: 0.80, arc: 1.05, note: "공격 피해 −12% · 기병 돌격 −20%" },
    river:    { id: "river", name: "수변·도하", att: 0.92, cav: 0.88, arc: 1.15, note: "공격 피해 −8% · 궁병 선제 +15%" },
    fort:     { id: "fort", name: "성채", att: 0.85, cav: 0.92, arc: 1.00, note: "공격 피해 −15% (성문 수성 이점)" },
    snow:     { id: "snow", name: "설원", att: 0.96, cav: 0.90, arc: 0.95, note: "기병 돌격 −10% · 공격 피해 −4%" },
    desert:   { id: "desert", name: "황토", att: 1.00, cav: 1.12, arc: 0.95, note: "기병 돌격 +12%" }
  };

  /* ---------- v4: 계략 3종 (지력 기반 성공 확률 미리보기) ---------- */
  var SCHEMES = {
    fire:  { id: "fire", name: "화계", icon: "🔥", cost: 150, art: "schemeFire", desc: "적 성에 불을 질러 병력·사기·성벽·군량을 태운다" },
    alien: { id: "alien", name: "이간", icon: "🕊", cost: 120, art: "schemeAlien", desc: "적 장수의 충성도를 흔들어 이탈을 노린다" },
    rumor: { id: "rumor", name: "유언비어", icon: "🗣", cost: 100, art: "schemeRumor", desc: "적 성의 치안·사기·민심을 무너뜨린다" }
  };
  var SCHEME_ORDER = ["fire", "alien", "rumor"];

  /* 월간 이벤트 9종 — art: 전용 SVG 일러스트 키 */
  var EVENTS = [
    {
      id: "good_harvest", name: "풍년", icon: "🌾", art: "harvest",
      text: function (v) { return "들녘마다 곡식이 넘칩니다. 쌀 " + v + "섬을 거두었습니다."; },
      weight: 16, apply: function (g, rng) {
        var v = 900 + Math.floor(rng() * 900);
        g.rice += v;
        return { text: "들녘마다 곡식이 넘칩니다. 쌀 " + v + "섬을 거두었습니다.", tone: "good" };
      }
    },
    {
      id: "bad_harvest", name: "흉년", icon: "🥀", art: "blight",
      text: function () { return "가뭄과 메뚜기 떼가 곡식을 말렸습니다."; },
      weight: 12, apply: function (g, rng) {
        var v = 600 + Math.floor(rng() * 700);
        g.rice = Math.max(0, g.rice - v);
        return { text: "가뭄과 메뚜기 떼가 곡식을 말렸습니다. 쌀 " + v + "섬이 모자랍니다.", tone: "bad" };
      }
    },
    {
      id: "plague", name: "역병", icon: "🦠", art: "plague",
      text: function () { return "역병이 돌아 병사들이 쓰러졌습니다."; },
      weight: 11, apply: function (g, rng) {
        var ids = ownCityIds(g);
        if (!ids.length) return null;
        var c = g.cities[ids[Math.floor(rng() * ids.length)]];
        var loss = Math.max(80, Math.floor(c.troops * 0.07));
        c.troops -= loss; c.order = clamp(c.order - 6, 0, 100);
        return { text: c.name + "에 역병이 돌았습니다. 병력 " + loss + "명 감소, 치안 하락.", tone: "bad" };
      }
    },
    {
      id: "riot", name: "민심 소요", icon: "🔥", art: "riot",
      text: function () { return "치안이 흔들려 백성들이 들고 일어났습니다."; },
      weight: 10, apply: function (g, rng) {
        var ids = ownCityIds(g);
        if (!ids.length) return null;
        var low = ids.filter(function (id) { return g.cities[id].order < 50; });
        var id = (low.length ? low : ids)[Math.floor(rng() * (low.length || ids.length))];
        var c = g.cities[id];
        c.order = clamp(c.order - 9, 0, 100);
        if (c.order < 25) { c.troops = Math.max(200, c.troops - 400); }
        return { text: c.name + "의 민심이 흉흉합니다. 치안 −9.", tone: "bad" };
      }
    },
    {
      id: "merchant", name: "상인 방문", icon: "🐫", art: "merchant",
      text: function () { return "서역 상단이 금은을 두고 갔습니다."; },
      weight: 13, apply: function (g, rng) {
        var v = 280 + Math.floor(rng() * 420);
        g.gold += v;
        return { text: "서역 상단이 들러 금 " + v + "을 두고 갔습니다.", tone: "good" };
      }
    },
    {
      id: "scholar", name: "명사 방문", icon: "📜", art: "scholar",
      text: function () { return "이름난 선비가 세력을 찾아왔습니다."; },
      weight: 10, apply: function (g, rng) {
        var pool = generalIdsOf("wild");
        var avail = pool.filter(function (id) { return g.generals[id].city && g.cities[g.generals[id].city].owner === g.player; });
        if (!avail.length) {
          g.gold += 200;
          return { text: "선비가 도움을 약속하고 금 200을 두고 갔습니다.", tone: "good" };
        }
        var gid = avail[Math.floor(rng() * avail.length)];
        g.generals[gid].found = 1;
        return { text: g.cities[g.generals[gid].city].name + "에 " + g.generals[gid].name + " 선생이 나타났습니다. 인재 화면에서 등용해 보십시오.", tone: "good" };
      }
    },
    {
      id: "letter", name: "적의 유인", icon: "🕊", art: "letter",
      text: function () { return "적장이 장수를 꾀려는 서신을 보냈습니다."; },
      weight: 8, apply: function (g, rng) {
        var mine = generalIdsOf(g.player).filter(function (id) { return !g.generals[id].lead; });
        if (!mine.length) return null;
        var gid = mine[Math.floor(rng() * mine.length)];
        var lose = 2 + Math.floor(rng() * 3);
        g.generals[gid].loyalty = clamp(g.generals[gid].loyalty - lose, 20, 100);
        return { text: "적장의 서신이 " + g.generals[gid].name + "에게 닿았습니다. 충성도 −" + lose + ".", tone: "bad" };
      }
    },
    {
      id: "refugee", name: "난민 유입", icon: "🏚", art: "refugee",
      text: function () { return "전란을 피해 난민이 몰려왔습니다."; },
      weight: 9, apply: function (g, rng) {
        var ids = ownCityIds(g);
        if (!ids.length) return null;
        var c = g.cities[ids[Math.floor(rng() * ids.length)]];
        var up = 300 + Math.floor(rng() * 500);
        c.troops += up; c.order = clamp(c.order - 3, 0, 100);
        return { text: c.name + "에 난민이 몰려 병력이 " + up + "명 늘었으나 치안이 조금 흔들립니다.", tone: "good" };
      }
    },
    {
      id: "drill", name: "노병의 가르침", icon: "🥋", art: "drill",
      text: function () { return "늙은 병사가 진법을 전수했습니다."; },
      weight: 9, apply: function (g, rng) {
        var ids = ownCityIds(g);
        if (!ids.length) return null;
        var c = g.cities[ids[Math.floor(rng() * ids.length)]];
        c.train = clamp(c.train + 5, 0, 100);
        c.morale = clamp(c.morale + 4, 0, 100);
        return { text: c.name + "에서 진법을 익혀 훈련도 +5, 사기 +4.", tone: "good" };
      }
    }
  ];

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function ownCityIds(g) {
    return CITY_ORDER.filter(function (id) { return g.cities[id].owner === g.player; });
  }

  function generalIdsOf(lord) {
    return GENERAL_ORDER.filter(function (id) { return GENERALS[id].lord === lord; });
  }

  var DATA = {
    LORDS: LORDS, LORD_ORDER: LORD_ORDER,
    CITIES: CITIES, CITY_ORDER: CITY_ORDER, EDGES: EDGES, RIVER_CITIES: RIVER_CITIES,
    GENERALS: GENERALS, GENERAL_ORDER: GENERAL_ORDER,
    TACTICS: TACTICS, TACTIC_ORDER: TACTIC_ORDER, DUEL_MOVES: DUEL_MOVES, EVENTS: EVENTS,
    TROOP_TYPES: TROOP_TYPES, TROOP_ORDER: TROOP_ORDER, UNIT_TRAITS: UNIT_TRAITS,
    TERRAIN_BATTLE: TERRAIN_BATTLE, SCHEMES: SCHEMES, SCHEME_ORDER: SCHEME_ORDER,
    clamp: clamp, ownCityIds: ownCityIds, generalIdsOf: generalIdsOf
  };

  if (typeof module === "object" && module.exports) module.exports = DATA;
  root.SG_DATA = DATA;
})(typeof globalThis !== "undefined" ? globalThis : this);
