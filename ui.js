/* 삼국지 군웅전 — 화면과 조작 (ui.js)
   군웅할거 · 9인의 군주 선택 · 인라인 SVG 초상화 · 전투/일기토 무대 연출 · 화면별 그래픽 피드백 */
(function () {
  "use strict";
  var E = SG_ENGINE, D = SG_DATA, P = SG_PORTRAIT, A = SG_ART;
  var LS_SAVE = "samgukji3.v4.slot1";      /* v4 = 병종·지형·계략·동맹·Web Audio 업그레이드판: v3 세이브와 분리 */
  var LS_REC = "samgukji3.v4.records";
  var LS_SET = "samgukji3.settings";
  var LS_LEGACY = ["samgukji3.v3.slot1", "samgukji3.v3.records", "samgukji3.v2.slot1", "samgukji3.slot1"];

  var S = {
    game: null,
    tab: "map",
    selCity: null,
    schemeTarget: null,
    battle: false,
    battleFx: null,
    duel: null,
    march: null,
    route: null,
    capture: null,
    report: null,
    pickLord: null,
    fxModal: null,
    conquest: null,
    anim: false,
    sound: true
  };
  var fxToken = 0;
  var fxLayerKind = "";

  var $ = function (id) { return document.getElementById(id); };
  function fmt(n) { return Math.round(n).toLocaleString("ko-KR"); }
  function pct(v) { return Math.max(0, Math.min(100, Math.round(v))); }
  function lordName(id) { return D.LORDS[id] ? D.LORDS[id].name : (id === "neutral" ? "재야" : id); }
  function lordColor(id) { return D.LORDS[id] ? D.LORDS[id].color : "#8a8377"; }
  function lordSoft(id) { return D.LORDS[id] ? D.LORDS[id].colorSoft : "#a8a090"; }
  function G() { return S.game; }
  function stars(n) { var s = ""; for (var i = 0; i < 3; i++) s += i < n ? "★" : "☆"; return s; }
  function diffLabel(n) { return n === 1 ? "쉬움" : n === 2 ? "보통" : "어려움"; }
  function PT(gid, cls, flip) { return P.badge(gid, cls || "", flip); }

  /* ---------------- 저장 ---------------- */
  function save() {
    if (!S.game) return;
    try {
      localStorage.setItem(LS_SAVE, JSON.stringify({ at: Date.now(), state: E.serialize(S.game) }));
    } catch (e) {}
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(LS_SAVE);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.state) return null;
      var g = E.deserialize(o.state);
      if (!g) return null;
      return { game: g, at: o.at };
    } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(LS_SAVE); } catch (e) {} }
  function hasLegacy() {
    try { return LS_LEGACY.some(function (k) { return localStorage.getItem(k) !== null; }); } catch (e) { return false; }
  }
  function clearLegacy() {
    try { LS_LEGACY.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
  }
  function loadRecords() {
    try { return JSON.parse(localStorage.getItem(LS_REC) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeRecord(g) {
    try {
      var rec = loadRecords();
      var sc = E.score(g);
      var kind = g.flags.ending ? g.flags.ending.type : "mid";
      rec[kind] = rec[kind] || {};
      var order = ["S", "A", "B", "C", "D"];
      if (!rec[kind].grade || order.indexOf(sc.grade) < order.indexOf(rec[kind].grade)) {
        rec[kind] = { grade: sc.grade, turn: g.turn, date: E.dateLabel(g), at: Date.now(), lord: g.player };
      }
      localStorage.setItem(LS_REC, JSON.stringify(rec));
    } catch (e) {}
  }
  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(LS_SET) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveSettings() {
    try { localStorage.setItem(LS_SET, JSON.stringify({ sound: S.sound })); } catch (e) {}
  }

  /* ---------------- 소리 (v4: Web Audio API 합성 — 외부 오디오 파일 0건) ----------------
     첫 사용자 터치 이후에만 재생. 음소거 토글은 상단 버튼·localStorage(samgukji3.settings). */
  var SND = (function () {
    var ctx = null, unlocked = false, enabled = true;
    var KINDS = ["click", "stamp", "march", "clash", "arrow", "fire", "duel", "victory", "defeat", "coin", "drum", "fail"];
    function ensure() {
      if (ctx) return ctx;
      var AC = (typeof window !== "undefined") && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { ctx = null; }
      return ctx;
    }
    function tone(c, f, dur, type, vol, when, slideTo) {
      if (!c) return;
      var t = (when || 0);
      try {
        var o = c.createOscillator(), gn = c.createGain();
        o.type = type || "triangle";
        o.frequency.setValueAtTime(f, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
        gn.gain.setValueAtTime(0.0001, t);
        gn.gain.exponentialRampToValueAtTime(vol, t + 0.012);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(gn); gn.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.02);
      } catch (e) {}
    }
    function noise(c, dur, vol, when, freq) {
      if (!c) return;
      var t = (when || 0);
      try {
        var len = Math.max(1, Math.floor(c.sampleRate * dur));
        var buf = c.createBuffer(1, len, c.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        var src = c.createBufferSource(); src.buffer = buf;
        var flt = c.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.value = freq || 1200; flt.Q.value = 0.8;
        var gn = c.createGain(); gn.gain.setValueAtTime(vol, t);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(flt); flt.connect(gn); gn.connect(c.destination);
        src.start(t); src.stop(t + dur + 0.02);
      } catch (e) {}
    }
    var bank = {
      click: function (c, t) { tone(c, 640, 0.045, "square", 0.035, t, 820); },
      stamp: function (c, t) { noise(c, 0.09, 0.16, t, 700); tone(c, 130, 0.16, "sine", 0.22, t, 62); tone(c, 330, 0.06, "triangle", 0.07, t + 0.01); },
      drum: function (c, t) { tone(c, 92, 0.22, "sine", 0.26, t, 48); noise(c, 0.06, 0.12, t, 400); },
      march: function (c, t) { tone(c, 196, 0.12, "sawtooth", 0.06, t, 262); tone(c, 262, 0.12, "sawtooth", 0.06, t + 0.13, 330); tone(c, 392, 0.2, "triangle", 0.07, t + 0.26, 392); },
      clash: function (c, t) { noise(c, 0.14, 0.22, t, 1900); tone(c, 1480, 0.18, "square", 0.045, t, 900); tone(c, 990, 0.12, "triangle", 0.055, t + 0.02, 620); },
      arrow: function (c, t) { noise(c, 0.18, 0.13, t, 3200); tone(c, 820, 0.1, "triangle", 0.04, t, 420); },
      fire: function (c, t) { noise(c, 0.32, 0.17, t, 900); tone(c, 110, 0.3, "sawtooth", 0.06, t, 58); noise(c, 0.14, 0.1, t + 0.16, 1600); },
      duel: function (c, t) { noise(c, 0.1, 0.24, t, 2300); tone(c, 1320, 0.25, "square", 0.055, t, 660); noise(c, 0.1, 0.2, t + 0.16, 2300); tone(c, 880, 0.3, "triangle", 0.065, t + 0.16, 440); },
      victory: function (c, t) {
        [523, 659, 784, 1047].forEach(function (f, i) { tone(c, f, 0.22, "square", 0.06, t + i * 0.14, 0); });
        tone(c, 1047, 0.5, "triangle", 0.08, t + 0.56, 0);
        tone(c, 1319, 0.5, "triangle", 0.05, t + 0.56, 0);
      },
      defeat: function (c, t) { [392, 330, 262, 196].forEach(function (f, i) { tone(c, f, 0.3, "sawtooth", 0.055, t + i * 0.18, f * 0.92); }); },
      coin: function (c, t) { tone(c, 880, 0.07, "square", 0.045, t, 0); tone(c, 1320, 0.1, "square", 0.045, t + 0.07, 0); },
      fail: function (c, t) { tone(c, 200, 0.2, "sawtooth", 0.06, t, 110); noise(c, 0.08, 0.08, t, 500); }
    };
    function play(name) {
      if (!enabled || !unlocked) return;
      var c = ensure();
      if (!c || !bank[name]) return;
      try {
        if (c.state === "suspended" && c.resume) c.resume();
        bank[name](c, c.currentTime + 0.002);
      } catch (e) {}
    }
    function unlock() {
      if (unlocked) return;
      var c = ensure();
      if (!c) { unlocked = true; return; }
      try { if (c.state === "suspended" && c.resume) c.resume(); } catch (e) {}
      unlocked = true;
    }
    return {
      play: play, unlock: unlock,
      setEnabled: function (v) { enabled = !!v; },
      isEnabled: function () { return enabled; },
      isUnlocked: function () { return unlocked; },
      KINDS: KINDS
    };
  })();
  function blip(kind) {
    /* 기존 호출 호환: ok→stamp, win→stamp, bad→fail, hit→clash, march→march, fire→fire, victory/defeat→그대로 */
    var map = { ok: "stamp", win: "stamp", bad: "fail", hit: "clash" };
    SND.play(map[kind] || kind || "click");
  }

  /* ---------------- 병종 표기 도우미 ---------------- */
  function unitName(u) { return (D.TROOP_TYPES[u] || D.TROOP_TYPES.inf).name; }
  function unitIcon(u) { return (D.TROOP_TYPES[u] || D.TROOP_TYPES.inf).icon; }
  function unitBadge(u, extra) {
    var U = D.TROOP_TYPES[u] || D.TROOP_TYPES.inf;
    return '<span class="u-badge u-' + U.id + (extra ? " " + extra : "") + '">' + U.icon + " " + U.name + "</span>";
  }

  /* ---------------- 공통 조각 ---------------- */
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.hidden = true; }, 2200);
  }

  function setFxLayer(html, kind) {
    try {
      var el = $("fxLayer");
      if (el) el.innerHTML = html || "";
      fxLayerKind = html ? (kind || "") : "";
    } catch (e) {}
  }

  function openModal(html, opts) {
    opts = opts || {};
    var root = $("modalRoot");
    $("modalBody").innerHTML = html;
    root.hidden = false;
    root.dataset.dismiss = opts.dismiss === false ? "0" : "1";
  }
  function closeModal() {
    var root = $("modalRoot");
    root.hidden = true;
    $("modalBody").innerHTML = "";
    if (fxLayerKind === "modal") setFxLayer("", "");
  }
  function modalActions(buttons) {
    return '<div class="modal-actions">' + buttons.map(function (b) {
      return '<button type="button" class="btn ' + (b.kind || "") + '" data-act="' + b.act + '"' +
        (b.arg ? ' data-arg="' + b.arg + '"' : "") + '>' + b.label + "</button>";
    }).join("") + "</div>";
  }

  function bar(v, cls) {
    return '<div class="bar ' + (cls || "") + '"><span style="width:' + pct(v) + '%"></span></div>';
  }
  function barAnim(v, cls, prev) {
    if (prev === null || prev === undefined) return bar(v, cls);
    return '<div class="bar ' + (cls || "") + ' bar-anim"><span style="--w0:' + pct(prev) + '%;--w1:' + pct(v) + '%"></span></div>';
  }

  function generalChip(gg, extra) {
    return '<div class="gen">' + PT(gg.id, "pt-gen") + '<div class="grow">' +
      '<div class="name">' + gg.name + ' <span class="muted">' + gg.hanja + '</span>' + (gg.lead ? ' <span class="muted">· 군주</span>' : "") + "</div>" +
      '<div class="nums"><span>무 <b>' + gg.w + "</b></span><span>지 <b>" + gg.i + "</b></span><span>정 <b>" + gg.p + "</b></span><span>매 <b>" + gg.c + "</b></span></div>" +
      (extra ? '<div class="sub">' + extra + "</div>" : "") + "</div></div>";
  }

  function setScreen(html) {
    var sc = $("screen");
    /* 게임 화면 하단 카피라이트 (시작 화면은 자체 문구 사용) */
    if (S.game && html.indexOf('class="start"') < 0) html += '<div class="game-footer" aria-label="copyright">© 2027 1minlab · <a href="https://github.com/1minlab" target="_blank" rel="noopener">GitHub</a> · <a href="https://www.instagram.com/oneul1mineng/" target="_blank" rel="noopener">Instagram</a></div>';
    sc.innerHTML = html;
    if (S.anim) {
      try {
        sc.classList.remove("is-enter");
        if (typeof sc.offsetWidth === "number") { void sc.offsetWidth; }
        sc.classList.add("is-enter");
      } catch (e) {}
      S.anim = false;
    }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ---------------- 헤더/탭 ---------------- */
  function renderHeader() {
    var g = G();
    var bar = $("topbar"), tb = $("tabbar");
    if (!g) { bar.hidden = true; tb.hidden = true; return; }
    bar.hidden = false; tb.hidden = false;
    var lord = D.LORDS[g.player];
    $("lordName").textContent = lord.name + "군";
    $("lordTitle").textContent = lord.traitName + " · " + lord.title;
    var seal = $("seal");
    seal.innerHTML = P.svg(g.player);
    seal.style.background = "transparent";
    $("dateLabel").textContent = E.dateLabel(g);
    $("turnLabel").textContent = g.turn + "개월";
    $("resGold").textContent = fmt(g.gold);
    $("resRice").textContent = fmt(g.rice);
    $("resTroops").textContent = fmt(E.totalTroops(g, g.player));
    $("resCmd").textContent = g.cmd + "/" + g.cmdMax;
    var repEl = $("resRep");
    if (repEl) repEl.textContent = String(E.reputationOf ? E.reputationOf(g) : (g.reputation === undefined ? 50 : g.reputation));
    updateSoundButton();
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (b) {
      b.classList.toggle("is-on", b.dataset.tab === S.tab);
    });
  }
  function updateSoundButton() {
    var sb = $("btnSound");
    if (!sb) return;
    sb.innerHTML = S.sound ? "♪" : "✕";
    sb.classList.toggle("is-off", !S.sound);
    if (sb.setAttribute) sb.setAttribute("aria-pressed", S.sound ? "true" : "false");
    if (sb.setAttribute) sb.setAttribute("aria-label", S.sound ? "소리 끄기" : "소리 켜기");
  }

  /* ---------------- 군주 시작 정보 ---------------- */
  function lordStartInfo(id) {
    var cities = D.CITY_ORDER.filter(function (cid) { return D.CITIES[cid].owner === id; });
    var startName = D.LORDS[id].start;
    cities.sort(function (a, b) { return (D.CITIES[a].name === startName ? 0 : 1) - (D.CITIES[b].name === startName ? 0 : 1); });
    var troops = cities.reduce(function (s, cid) { return s + D.CITIES[cid].troops; }, 0);
    var gens = D.generalIdsOf(id).slice().sort(function (a, b) {
      var ga = D.GENERALS[a], gb = D.GENERALS[b];
      return (gb.w + gb.i + gb.p) - (ga.w + ga.i + ga.p);
    });
    return { cities: cities, troops: troops, gens: gens, gold: D.LORDS[id].gold, rice: D.LORDS[id].rice };
  }

  /* ---------------- 시작 화면 (군주 선택) ---------------- */
  function renderStart() {
    var saved = loadSave();
    var rec = loadRecords();
    if (!S.pickLord || !D.LORDS[S.pickLord]) S.pickLord = D.LORD_ORDER[0];
    var pick = D.LORDS[S.pickLord];
    var html = '<div class="start">';

    /* 움직이는 구름·안개·먼지 입자 */
    html += '<div class="start-sky" aria-hidden="true">' +
      '<i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i>' +
      '<i class="dust d1"></i><i class="dust d2"></i><i class="dust d3"></i><i class="dust d4"></i><i class="dust d5"></i>' +
      '<i class="start-flag sf1"></i><i class="start-flag sf2"></i><i class="start-flag sf3"></i>' +
      "</div>";

    html += '<div class="start-hero">' +
      '<div class="hero-emblem">' +
      '<img src="logo.png" alt="삼국지 군웅전 로고" class="game-logo" width="512" height="512">' +
      '<div class="stamp-hero" aria-hidden="true"><span>軍</span></div>' +
      "</div>" +
      '<div class="brand">삼국지 군웅전</div>' +
      '<div class="brand-era">群雄割據 — 9인의 군주</div>' +
      '<div class="sub">한말 군웅할거 — 9인의 군주 · ' + D.CITY_ORDER.length + '개 거점 · ' + D.EDGES.length + '개 연결 도로 · 병종 상성 · 계략 · 동맹</div>' +
      '<div class="rule"></div>' +
      '<p class="muted" style="max-width:440px;margin:0 auto;">군주를 골라 내정과 인재를 기르고, 군사를 일으켜 천하를 평정하십시오. 매달 네 번의 명령, 성벽을 넘는 공성전, 그리고 양군 장수가 맞서는 일기토.</p>' +
      "</div>";

    if (saved) {
      var sg = saved.game;
      html += '<div class="card save-card">' + PT(sg.player, "pt-save") +
        '<div class="grow"><div class="muted">이어할 기록</div>' +
        '<div class="save-title">' + D.LORDS[sg.player].name + "군 · " + E.dateLabel(sg) + " · 영지 " + E.ownCityIds(sg).length + "/" + D.CITY_ORDER.length + "</div>" +
        '<div class="btn-row" style="margin-top:8px;">' +
        '<button type="button" class="btn primary" data-act="continue">이어하기</button>' +
        '<button type="button" class="btn ghost" data-act="newGameAsk">새 군주 선택</button></div></div></div>';
    }
    if (hasLegacy()) {
      html += '<div class="card legacy-card">' +
        '<div class="grow"><div class="muted">이전 버전(v3) 기록</div>' +
        '<div class="legacy-text">v4 업그레이드로 저장 키가 바뀌어 기존 v3 기록은 이어할 수 없습니다. 새 기록으로 깨끗하게 출진합니다.</div>' +
        '<button type="button" class="btn small ghost" style="margin-top:8px;" data-act="clearLegacy">이전 기록 지우기</button></div></div>';
    }

    html += '<div class="section-title start-title"><h2>群雄割據 — 군주 선택</h2><span class="hint">9인 · 탭해서 선택</span></div>';
    html += '<div class="lord-grid">';
    D.LORD_ORDER.forEach(function (id, idx) {
      var L = D.LORDS[id];
      var info = lordStartInfo(id);
      var on = id === S.pickLord;
      html += '<button type="button" class="lord-card' + (on ? " is-on" : "") + '" data-act="selectLord" data-arg="' + id + '" style="--lc:' + L.color + ';--lcs:' + L.colorSoft + ';animation-delay:' + (idx * 0.04).toFixed(2) + 's">' +
        '<span class="lc-pt">' + PT(id, "pt-lord") + "</span>" +
        '<span class="lc-info">' +
        '<span class="lc-name">' + L.name + ' <span class="muted">' + L.hanja + "</span></span>" +
        '<span class="trait">' + L.traitName + " · " + L.title + "</span>" +
        '<span class="stars">' + stars(L.stars) + " <em>" + diffLabel(L.stars) + "</em></span>" +
        '<span class="lc-meta">' + info.cities.map(function (cid) { return D.CITIES[cid].name; }).join("·") + " · 병 " + fmt(info.troops) + " · 장수 " + info.gens.length + "</span>" +
        "</span></button>";
    });
    html += "</div>";

    /* 선택 상세 패널 */
    var info2 = lordStartInfo(S.pickLord);
    var cityNames = info2.cities.map(function (cid) { return D.CITIES[cid].name; }).join(" · ");
    html += '<div class="lord-detail" id="lordDetail" style="--lc:' + pick.color + ';--lcs:' + pick.colorSoft + '">' +
      '<div class="ld-head">' +
      '<div class="ld-pt">' + PT(S.pickLord, "pt-hero pt-breathe") + "</div>" +
      '<div class="ld-title">' +
      '<div class="ld-name">' + pick.name + " <span>" + pick.hanja + '</span> <span class="ld-mark">' + pick.mark + "</span></div>" +
      '<div class="ld-sub">' + pick.title + ' · 난이도 <b class="stars">' + stars(pick.stars) + "</b> " + diffLabel(pick.stars) + "</div>" +
      '<div class="ld-trait"><b>' + pick.traitName + "</b> · " + pick.traitDesc + "</div>" +
      "</div></div>" +
      '<p class="ld-style">' + pick.style + "</p>" +
      '<div class="ld-grid">' +
      '<div><span class="k">시작 영지</span><b>' + cityNames + "</b></div>" +
      '<div><span class="k">초기 병력</span><b>' + fmt(info2.troops) + "명</b></div>" +
      '<div><span class="k">시작 장수</span><b>' + info2.gens.length + "명</b></div>" +
      '<div><span class="k">초기 자원</span><b>금 ' + fmt(info2.gold) + " · 쌀 " + fmt(info2.rice) + "</b></div>" +
      "</div>" +
      '<div class="ld-gens-label muted">대표 장수</div>' +
      '<div class="ld-gen-row">' + info2.gens.slice(0, 3).map(function (gid) {
        var gg = D.GENERALS[gid];
        return '<div class="ld-gen">' + PT(gid, "pt-gen-sm") + '<div><b>' + gg.name + '</b><span>무 ' + gg.w + " · 지 " + gg.i + " · 정 " + gg.p + "</span></div></div>";
      }).join("") + "</div>" +
      '<button type="button" class="btn primary wide ld-go" data-act="chooseLord" data-arg="' + S.pickLord + '">이 군주로 출진 ▸</button>' +
      "</div>";

    if (rec.victory) {
      html += '<p class="muted" style="text-align:center;margin-top:14px;">최고 통일 기록 · ' + rec.victory.grade + "등급 · " + rec.victory.turn + "개월 · " + rec.victory.date + "</p>";
    }
    html += '<p class="muted" style="text-align:center;margin-top:16px;font-size:11px;">삼국지 군웅전 — 역사·『삼국지연의』 인물과 지명을 사용한 독자 제작 게임입니다. 어떤 상용 게임의 그림·글·음악도 쓰지 않았고, 초상화·지도·전투 그래픽은 직접 그린 인라인 SVG이며 타이틀 로고는 별도로 제작한 이미지입니다.</p>';
    html += '<p class="game-copyright" aria-label="copyright">© 2027 1minlab · <a href="https://github.com/1minlab" target="_blank" rel="noopener">GitHub</a> · <a href="https://www.instagram.com/oneul1mineng/" target="_blank" rel="noopener">Instagram</a></p>';
    html += "</div>";
    setScreen(html);
  }

  /* ---------------- 지도 ---------------- */
  function cityNode(id) {
    var g = G(), c = g.cities[id], base = D.CITIES[id];
    var col = lordColor(c.owner), soft = lordSoft(c.owner);
    var mine = c.owner === g.player;
    var sel = S.selCity === id;
    var conquered = S.conquest === id;
    var label = base.name;
    var adjRel = null;
    if (S.selCity && !sel && base.adj.indexOf(S.selCity) >= 0) {
      adjRel = c.owner === g.player ? "own" : (c.owner === "neutral" ? "neutral" : "enemy");
    }
    var s = '<g class="city-node' + (mine ? " is-mine" : "") + (sel ? " is-sel" : "") + (adjRel ? " is-adj adj-" + adjRel : "") + (conquered ? " is-conquest" : "") + '" data-act="city" data-arg="' + id + '" transform="translate(' + base.x + "," + base.y + ')">';
    /* 터치 히트 영역: r=27 (지도 400폭 → 360px 화면에서 지름 54단위 ≈ 45px) */
    s += '<circle class="hit" r="27" fill="transparent"></circle>';
    if (sel) s += '<circle class="sel-halo" r="23" fill="none" stroke="#ffe6a8" stroke-width="5" opacity=".5"/>';
    if (adjRel) s += '<circle class="adj-ring adj-' + adjRel + '" r="22" fill="none" stroke-width="2.4" stroke-dasharray="4 3"/>';
    if (sel) s += '<circle class="sel-ring" r="19" fill="none" stroke="#d9b26a" stroke-width="2.6"/>';
    if (conquered) {
      s += '<g class="conquest-fx"><circle class="cq-smoke" cx="-4" cy="-14" r="7" fill="#8a8377" opacity=".6"/><circle class="cq-smoke late" cx="6" cy="-18" r="9" fill="#6f6a60" opacity=".5"/><path class="cq-flame" d="M-9,2 C-6,-6 0,-8 0,-14 C2,-8 6,-6 8,2 Z" fill="#ff8c3a"/></g>';
    }
    /* 깃대 + 세력 깃발 */
    s += A.mapFlag(col, 0, -10, soft);
    /* 성채 */
    s += '<g class="castle-ico">' +
      '<rect x="-11" y="-5" width="22" height="13" rx="1.5" fill="' + col + '" stroke="#241c15" stroke-width="1.2"></rect>' +
      '<rect x="-11" y="-9" width="4.5" height="5" fill="' + col + '" stroke="#241c15" stroke-width=".8"></rect>' +
      '<rect x="-2.2" y="-9" width="4.5" height="5" fill="' + col + '" stroke="#241c15" stroke-width=".8"></rect>' +
      '<rect x="6.6" y="-9" width="4.5" height="5" fill="' + col + '" stroke="#241c15" stroke-width=".8"></rect>' +
      '<rect x="-3" y="0" width="6" height="8" fill="#241c15" opacity=".55"></rect>' +
      '<rect x="-14" y="8" width="28" height="1.4" fill="#241c15" opacity=".45"></rect>' +
      "</g>";
    s += '<text class="label" x="0" y="24" text-anchor="middle">' + label + "</text>";
    s += '<text class="troops" x="0" y="35.5" text-anchor="middle" font-size="9.5" fill="#4a3a28" font-family="monospace" font-weight="700">' + fmt(c.troops) + "</text>";
    s += "</g>";
    return s;
  }

  var ARROW_COLORS = { own: "#1f8a6a", neutral: "#b9831a", enemy: "#c0392b" };

  /* 연결 도로: 모든 인접 성 사이의 길은 상시, 고른 성에서 뻗는 길은 도착 성에 따라 색으로 강조 */
  function roadsSvg() {
    var g = G();
    var sel = S.selCity;
    var roads = A.roadList();
    var baseRoads = "", baseFords = "", hotRoads = "", hotFords = "";
    roads.forEach(function (r) {
      var other = "", rel = "";
      if (sel && (r.a === sel || r.b === sel)) {
        other = r.a === sel ? r.b : r.a;
        var oc = g.cities[other];
        rel = oc.owner === g.player ? "own" : (oc.owner === "neutral" ? "neutral" : "enemy");
      }
      if (other) {
        hotRoads += '<path class="road-halo hot-' + rel + '" d="' + r.hotD + '"/>' +
          '<path class="road road-hot hot-' + rel + '" d="' + r.hotD + '" marker-end="url(#arw-' + rel + ')"/>';
      } else {
        baseRoads += '<path class="road-base" d="' + r.d + '"/>';
      }
      r.fords.forEach(function (f) {
        var ln = '<line class="ford" x1="' + f.x1.toFixed(1) + '" y1="' + f.y1.toFixed(1) + '" x2="' + f.x2.toFixed(1) + '" y2="' + f.y2.toFixed(1) + '"/>';
        if (other) hotFords += ln; else baseFords += ln;
      });
    });
    return '<g class="roads-base">' + baseRoads + baseFords + "</g>" +
      (hotRoads ? '<g class="roads-hot">' + hotRoads + hotFords + "</g>" : "");
  }

  function mapSvg() {
    var g = G();
    var nodes = D.CITY_ORDER.map(cityNode).join("");
    var route = "";
    if (S.route && D.CITIES[S.route.from] && D.CITIES[S.route.to]) {
      var f = D.CITIES[S.route.from], t = D.CITIES[S.route.to];
      route = A.routeArrow(f.x, f.y, t.x, t.y, lordColor(S.route.lord || g.player));
    }
    var arrows = "";
    ["own", "neutral", "enemy"].forEach(function (k) {
      arrows += '<marker id="arw-' + k + '" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="6.5" refY="4.5" orient="auto">' +
        '<path d="M0,0 L9,4.5 L0,9 Z" fill="' + ARROW_COLORS[k] + '"/></marker>';
    });
    return '<svg class="map-svg" viewBox="0 0 ' + A.MAP_W + " " + A.MAP_H + '" role="img" aria-label="중원 지도 — 성 ' + D.CITY_ORDER.length + '곳과 연결 도로">' +
      "<defs>" +
      '<linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1e4c6"/><stop offset="0.55" stop-color="#e7d8b6"/><stop offset="1" stop-color="#d6c199"/></linearGradient>' +
      '<pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r="0.5" fill="#b9a077" opacity="0.35"/><circle cx="4" cy="5" r="0.4" fill="#b9a077" opacity="0.25"/></pattern>' +
      arrows +
      "</defs>" +
      A.mapBackdrop() +
      roadsSvg() +
      route + nodes +
      "</svg>";
  }

  function renderMap() {
    var g = G();
    var html = '<div class="map-layout"><div>';
    html += mapSvg();
    html += '<div class="map-legend">' +
      D.LORD_ORDER.map(function (id) {
        return '<span><i class="legend-dot" style="background:' + D.LORDS[id].color + '"></i>' + D.LORDS[id].name + (id === g.player ? "(나)" : "") + "</span>";
      }).join("") +
      '<span><i class="legend-dot" style="background:#8a8377"></i>재야</span></div>';
    html += '<div class="map-legend road-legend">' +
      '<span><i class="lg-line lg-hot-own"></i>이동 가능 — 아군 성</span>' +
      '<span><i class="lg-line lg-hot-neutral"></i>출진 가능 — 재야 성</span>' +
      '<span><i class="lg-line lg-hot-enemy"></i>출진 가능 — 적 성</span>' +
      '<span><i class="lg-line lg-road"></i>연결된 길</span>' +
      '<span><i class="lg-line lg-ford"></i>도하(강 건너는 길)</span></div>';
    html += '<div class="action-dock">' +
      '<button type="button" class="btn primary dock-turn" data-act="nextMonth">다음 달 ▸</button>' +
      '<button type="button" class="btn dock-btn" data-act="saveGame">저장</button>' +
      '<button type="button" class="btn ghost dock-btn" data-act="newGameAsk">초기화</button></div>';
    html += "</div>";

    html += "<div>";
    if (S.selCity && g.cities[S.selCity]) {
      html += citySheet(S.selCity);
    } else {
      html += '<div class="card"><div class="muted">지도의 성채를 누르면 그 도시의 형세와 할 수 있는 일이 나옵니다.</div>' +
        '<div class="btn-row" style="margin-top:10px;">' +
        '<button class="btn primary" data-act="nextMonth">다음 달로 ▸</button>' +
        '<button class="btn" data-act="tab" data-arg="domestic">내정</button>' +
        '<button class="btn" data-act="tab" data-arg="army">군사</button></div></div>';
    }
    html += '<div class="section-title"><h2>근래의 소식</h2><span class="hint">' + g.log.length + "건</span></div>";
    html += '<div class="list">' + g.log.slice(0, 8).map(function (l) {
      return '<div class="row"><div class="grow"><div class="sub">' + l.t + "</div><div>" + l.text + "</div></div></div>";
    }).join("") + "</div>";
    html += "</div></div>";
    setScreen(html);
  }

    function citySheet(id) {
    var g = G(), c = g.cities[id], base = D.CITIES[id];
    var mine = c.owner === g.player;
    var gens = E.cityGenerals(g, id, c.owner);
    var html = '<div class="sheet">';
    html += '<div class="sheet-head">' + (ownerPortrait(id)) + "<div><h3>" + base.name + ' <span class="hanja">' + base.hanja + "</span></h3>" +
      '<div class="muted">' + base.size + " · " + base.region + " · 인구 " + c.pop + "만</div></div>" +
      '<span class="owner-chip" style="color:#fff;background:' + lordColor(c.owner) + '">' + lordName(c.owner) + "</span></div>";
    html += '<div style="margin-top:10px;">' +
      '<div class="stat"><span class="lab">병력</span>' + bar(c.troops / E.troopCap(g, id) * 100, "seal") + '<span class="val">' + fmt(c.troops) + "</span></div>" +
      '<div class="stat"><span class="lab">농업</span>' + bar(c.agro, "jade") + '<span class="val">' + c.agro + "</span></div>" +
      '<div class="stat"><span class="lab">상업</span>' + bar(c.trade) + '<span class="val">' + c.trade + "</span></div>" +
      '<div class="stat"><span class="lab">치안</span>' + bar(c.order, "azure") + '<span class="val">' + c.order + "</span></div>" +
      '<div class="stat"><span class="lab">성방</span>' + bar(c.wall) + '<span class="val">' + c.wall + "</span></div>" +
      '<div class="stat"><span class="lab">사기</span>' + bar(c.morale, "seal") + '<span class="val">' + c.morale + "</span></div>" +
      '<div class="stat"><span class="lab">훈련</span>' + bar(c.train, "azure") + '<span class="val">' + c.train + "</span></div>" +
      "</div>";
    html += '<div class="sheet-gens">' + (gens.length ? gens.slice(0, 4).map(function (gid) {
      return PT(gid, "pt-mini");
    }).join("") : "") + '<span class="muted">수비 장수 ' + (gens.length ? gens.map(function (gid) { return g.generals[gid].name; }).join(" · ") : "없음(수비대장)") + "</span></div>";
    var T = E.terrainInfo(id);
    var uu = E.cityUnit(g, id);
    html += '<div class="sheet-terr"><span class="terr-chip">지형 ' + T.name + " · " + T.note + '</span>' + unitBadge(uu, "수비 병종") + '</div>';
    var nb = base.adj.map(function (tid) {
      var t = g.cities[tid];
      var rel = t.owner === g.player ? "own" : (t.owner === "neutral" ? "neutral" : "enemy");
      var tag = rel === "own" ? "이동 가능" : "출진 가능";
      return '<button type="button" class="chip adj-chip adj-' + rel + '" data-act="adjPick" data-arg="' + id + "|" + tid + '">' +
        '<i class="adj-dot" style="background:' + lordColor(t.owner) + '"></i>' + D.CITIES[tid].name +
        " <b>" + fmt(t.troops) + "</b> <em>" + tag + "</em></button>";
    }).join("");
    html += '<div class="muted" style="margin-top:10px;">이동 가능 — 도로로 이어진 성</div><div class="chip-row adj-row" style="margin-top:4px;">' + nb + "</div>";
    if (mine && base.adj.length) html += '<div class="muted" style="font-size:11px;margin-top:4px;">아군 칩 = 장수 이동 · 재야·적 칩 = 그 성으로 출진</div>';
    if (mine) {
      html += '<div class="btn-row" style="margin-top:12px;">' +
        '<button class="btn small" data-act="devOpen" data-arg="' + id + '|agro">농업</button>' +
        '<button class="btn small" data-act="devOpen" data-arg="' + id + '|trade">상업</button>' +
        '<button class="btn small" data-act="devOpen" data-arg="' + id + '|order">치안</button>' +
        '<button class="btn small" data-act="devOpen" data-arg="' + id + '|wall">성방</button>' +
        "</div>";
      html += '<div class="btn-row" style="margin-top:8px;">' +
        '<button class="btn primary small" data-act="marchOpen" data-arg="' + id + '">출진</button>' +
        '<button class="btn small" data-act="conscriptOpen" data-arg="' + id + '">징병</button>' +
        '<button class="btn small" data-act="train" data-arg="' + id + '">훈련</button>' +
        "</div>";
    }
    html += "</div>";
    return html;
  }
  function ownerPortrait(id) {
    var g = G(), c = g.cities[id];
    if (D.LORDS[c.owner]) return PT(c.owner, "pt-owner");
    return '<span class="pt pt-owner pt-empty">野</span>';
  }

  /* ---------------- 내정 ---------------- */
  function renderDomestic() {
    var g = G();
    var cities = E.ownCityIds(g);
    if (!cities.length) { setScreen('<p class="muted">영지가 없습니다.</p>'); return; }
    if (!S.selCity || g.cities[S.selCity].owner !== g.player) S.selCity = cities[0];
    var cid = S.selCity;
    var html = '<div class="section-title"><h2>내정</h2><span class="hint">명령 ' + g.cmd + "/" + g.cmdMax + " · 금 " + fmt(g.gold) + "</span></div>";
    html += '<div class="chip-row" style="overflow-x:auto;padding-bottom:2px;flex-wrap:nowrap;">' + cities.map(function (id) {
      return '<button class="chip ' + (id === cid ? "is-on" : "") + '" data-act="pickCity" data-arg="' + id + '">' + D.CITIES[id].name + "</button>";
    }).join("") + "</div>";

    var c = g.cities[cid];
    html += '<div class="section-title"><h2>' + D.CITIES[cid].name + ' 다스리기</h2><span class="hint">정치가 높은 장수가 효과적</span></div>';
    var devs = [
      { k: "agro", name: "농업", desc: "쌀 수입이 늘어난다", v: c.agro, cost: 80 },
      { k: "trade", name: "상업", desc: "금 수입이 늘어난다", v: c.trade, cost: 90 },
      { k: "order", name: "치안", desc: "민심·수입이 안정된다", v: c.order, cost: 70 },
      { k: "wall", name: "성방", desc: "성벽이 두꺼워진다", v: c.wall, cost: 110 }
    ];
    html += '<div class="list">';
    devs.forEach(function (d) {
      html += '<div class="row"><div class="grow">' +
        '<div class="name">' + d.name + ' <span class="muted">' + d.desc + "</span></div>" +
        '<div style="margin-top:6px;">' + bar(d.v) + "</div>" +
        '<div class="sub">현재 ' + d.v + " / 100 · 비용 금 " + d.cost + "</div></div>" +
        '<button class="btn small" data-act="devOpen" data-arg="' + cid + "|" + d.k + '"' + (g.cmd < 1 || g.gold < d.cost || d.v >= 100 ? " disabled" : "") + ">맡기기</button></div>";
    });
    html += "</div>";

    var gens = E.cityGenerals(g, cid, g.player);
    html += '<div class="section-title"><h2>이 도시의 장수</h2><span class="hint">' + gens.length + "명</span></div>";
    html += '<div class="list">' + (gens.length ? gens.map(function (gid) {
      var gg = g.generals[gid];
      return '<div class="row"><div class="grow">' + generalChip(gg, "충성 " + gg.loyalty + (gg.wounded ? " · 부상" : "")) + "</div>" +
        '<button class="btn small" data-act="reward" data-arg="' + gid + '"' + (gg.loyalty >= 100 ? " disabled" : "") + ">포상</button></div>";
    }).join("") : '<div class="row"><div class="grow muted">장수가 없어 명령을 맡길 수 없습니다. 인재에서 등용하십시오.</div></div>') + "</div>";
    setScreen(html);
  }

  /* 장수 선택 모달 (내정) */
  function openDevPicker(arg) {
    var g = G();
    var p = arg.split("|");
    var cid = p[0], kind = p[1];
    var dev = E.DEV[kind];
    if (!dev) return;
    var c = g.cities[cid];
    if (!c || c.owner !== g.player) { toast("내 영지가 아닙니다."); return; }
    var gens = E.cityGenerals(g, cid, g.player);
    if (!gens.length) { toast("이 도시에 명령을 맡길 장수가 없습니다."); return; }
    var bestId = E.bestGeneral(g, gens, kind === "wall" ? "i" : "p");
    var cost = dev.cost;
    var html = "<h3>" + D.CITIES[cid].name + " " + dev.name + ' <span class=\"muted\" style=\"font-family:var(--font-text);font-size:11px;\">비용 금 ' + cost + "</span></h3>";
    html += '<div class="modal-body">';
    html += '<p class="muted">현재 ' + dev.name + ' <b style="color:var(--gold)">' + c[kind] + "</b> / 100 · 명령 1 · 금 " + fmt(g.gold) + " 보유</p>";
    html += "</div>";
    html += '<div class="list">' + gens.map(function (gid) {
      var gg = g.generals[gid];
      var stat = kind === "wall" ? Math.round(gg.i * 0.6 + gg.p * 0.4) : gg.p;
      var dis = (g.cmd < 1 || g.gold < cost || c[kind] >= dev.cap) ? " disabled" : "";
      return '<div class="row pick-row' + (gid === bestId ? " is-best" : "") + '">' +
        '<div class="grow">' + generalChip(gg, "적성 " + stat + (gid === bestId ? " · 추천" : "")) + "</div>" +
        '<button class="btn small primary" data-act="dev" data-arg="' + cid + "|" + kind + "|" + gid + '"' + dis + ">맡기기</button></div>";
    }).join("") + "</div>";
    html += modalActions([{ act: "closeModal", label: "닫기" }]);
    openModal(html);
  }

  /* ---------------- 인재 ---------------- */
  function renderTalent() {
    var g = G();
    var cities = E.ownCityIds(g);
    var html = '<div class="section-title"><h2>인재</h2><span class="hint">명령 ' + g.cmd + "/" + g.cmdMax + " · 금 " + fmt(g.gold) + "</span></div>";

    html += '<div class="list">' + cities.map(function (cid) {
      var wilds = E.wildInCity(g, cid).filter(function (id) { return g.generals[id].found; });
      var names = wilds.map(function (id) { return g.generals[id].name; });
      return '<div class="row"><div class="grow"><div class="name">' + D.CITIES[cid].name + "</div>" +
        '<div class="sub">' + (names.length ? "만난 재야: " + names.join(", ") : "아직 만난 인재가 없습니다") + "</div></div>" +
        '<button class="btn small" data-act="search" data-arg="' + cid + '"' + (g.cmd < 1 || g.gold < 200 ? " disabled" : "") + ">탐색 (200)</button></div>";
    }).join("") + "</div>";

    var found = D.GENERAL_ORDER.filter(function (id) {
      var gg = g.generals[id];
      return gg.lord === "wild" && gg.found && cities.indexOf(gg.city) >= 0;
    });
    html += '<div class="section-title"><h2>만난 재야 무장</h2><span class="hint">등용은 명령 1</span></div>';
    html += '<div class="list">' + (found.length ? found.map(function (id) {
      var gg = g.generals[id];
      var p = E.recruitChance(g, id, gg.city);
      return '<div class="row parch-row"><div class="grow">' + generalChip(gg, D.CITIES[gg.city].name + " · 특기 " + gg.trait + " · 등용 성공률 약 " + p + "%") + "</div>" +
        '<button class="btn small primary" data-act="recruit" data-arg="' + id + '"' + (g.cmd < 1 ? " disabled" : "") + ">등용</button></div>";
    }).join("") : '<div class="row"><div class="grow muted">아직 만난 인재가 없습니다. 영지에서 탐색해 보십시오.</div></div>') + "</div>";

    var mine = E.generalsOf(g, g.player);
    html += '<div class="section-title"><h2>우리 장수</h2><span class="hint">' + mine.length + "명</span></div>";
    html += '<div class="list">' + mine.map(function (id) {
      var gg = g.generals[id];
      return '<div class="row"><div class="grow">' + generalChip(gg, D.CITIES[gg.city] ? D.CITIES[gg.city].name : "-") + "</div>" +
        '<div class="tick">충성 ' + gg.loyalty + "</div></div>";
    }).join("") + "</div>";
    setScreen(html);
  }

  /* ---------------- 군사 ---------------- */
  function renderArmy() {
    var g = G();
    var cities = E.ownCityIds(g);
    if (!cities.length) { setScreen('<p class="muted">영지가 없습니다.</p>'); return; }
    if (!S.selCity || g.cities[S.selCity].owner !== g.player) S.selCity = cities[0];
    var cid = S.selCity;
    var c = g.cities[cid];
    var cap = E.troopCap(g, cid);
    var html = '<div class="section-title"><h2>군사</h2><span class="hint">명령 ' + g.cmd + "/" + g.cmdMax + "</span></div>";
    html += '<div class="chip-row" style="overflow-x:auto;flex-wrap:nowrap;padding-bottom:2px;">' + cities.map(function (id) {
      return '<button class="chip ' + (id === cid ? "is-on" : "") + '" data-act="pickCity" data-arg="' + id + '">' + D.CITIES[id].name + " " + fmt(g.cities[id].troops) + "</button>";
    }).join("") + "</div>";

    html += '<div class="card" style="margin-top:10px;">';
    html += '<div class="name" style="font-family:var(--font-pixel);color:var(--gold);font-size:15px;">' + D.CITIES[cid].name + " 주둔군</div>";
    html += '<div class="stat" style="margin-top:8px;"><span class="lab">병력</span>' + bar(c.troops / cap * 100, "seal") + '<span class="val">' + fmt(c.troops) + "</span></div>";
    html += '<div class="muted">한계 ' + fmt(cap) + " · 사기 " + c.morale + " · 훈련 " + c.train + " · 성벽 " + c.wall + "</div>";
    html += '<div class="btn-row" style="margin-top:12px;">' +
      '<button class="btn small" data-act="conscriptOpen" data-arg="' + cid + '"' + (g.cmd < 1 || c.troops >= cap ? " disabled" : "") + ">징병</button>" +
      '<button class="btn small" data-act="train" data-arg="' + cid + '"' + (g.cmd < 1 ? " disabled" : "") + ">훈련</button>" +
      '<button class="btn small" data-act="marchOpen" data-arg="' + cid + '"' + (g.cmd < 1 || c.troops < 1500 ? " disabled" : "") + ">출진</button>" +
      "</div></div>";

    var gens = E.cityGenerals(g, cid, g.player);
    html += '<div class="section-title"><h2>주둔 장수</h2><span class="hint">이동은 인접 도시로</span></div>';
    html += '<div class="list">' + (gens.length ? gens.map(function (gid) {
      var gg = g.generals[gid];
      var others = E.ownCityIds(g).filter(function (x) { return x !== cid && D.CITIES[cid].adj.indexOf(x) >= 0; });
      return '<div class="row"><div class="grow">' + generalChip(gg) + "</div>" +
        (others.length ? '<button class="btn small" data-act="transferOpen" data-arg="' + gid + '"' + (g.cmd < 1 ? " disabled" : "") + ">이동</button>" : "") +
        "</div>";
    }).join("") : '<div class="row"><div class="grow muted">이 도시에 장수가 없습니다.</div></div>') + "</div>";

    html += '<div class="section-title"><h2>세력 현황</h2></div>';
    html += '<div class="list">';
    D.LORD_ORDER.forEach(function (lid) {
      var n = E.lordCityIds(g, lid).length;
      var alive = n > 0;
      html += '<div class="row power-row' + (alive ? "" : " is-dead") + '">' + PT(lid, "pt-gen") +
        '<div class="grow"><div class="name">' + D.LORDS[lid].name + (lid === g.player ? " (나)" : "") + "</div>" +
        '<div class="sub">영지 ' + n + " · 병력 " + fmt(E.totalTroops(g, lid)) + " · 장수 " + E.generalsOf(g, lid).length + "명</div></div></div>";
    });
    html += "</div>";
    setScreen(html);
  }

  /* ---------------- 외교 ---------------- */
  function renderDiplo() {
    var g = G();
    var rep = E.reputationOf(g);
    var html = '<div class="section-title"><h2>외교</h2><span class="hint">명령 ' + g.cmd + "/" + g.cmdMax + " · 금 " + fmt(g.gold) + "</span></div>";
    html += '<div class="card rep-card"><div class="rep-row"><span class="rep-lab">평판</span>' + bar(rep, "jade") +
      '<b class="rep-val">' + rep + '</b></div>' +
      '<div class="muted" style="margin-top:4px;">평판이 높을수록 동맹·원군·공동 공격이 쉽게 성사됩니다. 동맹을 파기하면 평판 −15.</div></div>';
    var others = D.LORD_ORDER.filter(function (id) { return id !== g.player; });
    html += '<div class="list diplo-list">' + others.map(function (id) {
      var L = g.lords[id];
      var alive = L && E.lordCityIds(g, id).length > 0;
      var ally = alive && L.allyUntil > g.turn;
      var btns = '';
      if (alive && !ally) {
        btns += '<button class="btn small primary" data-act="ally" data-arg="' + id + '"' + (g.cmd < 1 || g.gold < 800 ? " disabled" : "") + ">동맹 (800)</button>";
      }
      btns += '<button class="btn small" data-act="gift" data-arg="' + id + '"' + (!alive || g.cmd < 1 || g.gold < 300 ? " disabled" : "") + ">사신 (300)</button>";
      if (ally) {
        btns += '<button class="btn small" data-act="reinforceOpen" data-arg="' + id + '"' + (g.cmd < 1 || g.gold < 400 ? " disabled" : "") + ">원군 요청 (400)</button>";
        btns += '<button class="btn small" data-act="jointOpen" data-arg="' + id + '"' + (g.cmd < 1 || g.gold < 300 ? " disabled" : "") + ">공동 공격 (300)</button>";
        btns += '<button class="btn small ghost danger" data-act="breakAllyAsk" data-arg="' + id + '">동맹 파기</button>';
      }
      return '<div class="card diplo-card' + (alive ? "" : " is-dead") + (ally ? " is-ally" : "") + '" style="--lc:' + D.LORDS[id].color + '">' +
        '<div class="diplo-head">' + PT(id, "pt-diplo") +
        '<div class="grow"><div class="name" style="font-family:var(--font-pixel);color:' + D.LORDS[id].colorSoft + ';font-size:15px;">' + D.LORDS[id].name + ' <span class="muted">' + D.LORDS[id].hanja + '</span> <span class="muted" style="font-family:var(--font-text);font-size:11px;">' + D.LORDS[id].traitName + "</span></div>" +
        (alive ? '<div class="sub muted" style="margin-top:4px;">영지 ' + E.lordCityIds(g, id).length + " · 병력 " + fmt(E.totalTroops(g, id)) +
          " · 관계 " + (L ? L.relation : 0) + (ally ? ' · <b style="color:var(--good)">동맹 ' + (L.allyUntil - g.turn) + "개월</b>" : "") + "</div>" : '<div class="sub muted">이미 멸망한 세력입니다.</div>') +
        "</div></div>" +
        '<div class="btn-row diplo-btns" style="margin-top:10px;">' + btns + "</div></div>";
    }).join("") + "</div>";
    html += '<div class="card"><div class="muted">동맹을 맺은 세력은 약속 기간 동안 우리 영지를 공격하지 않습니다. 동맹국에는 <b>원군 요청</b>(병력 합류)과 <b>공동 공격</b>(동맹군이 다음 달 목표 성을 공격)을 제안할 수 있습니다.</div></div>';
    setScreen(html);
  }

  function openReinforceModal(lordId) {
    var g = G();
    var cities = E.ownCityIds(g);
    var ch = E.reinforceChance(g, lordId);
    var html = '<h3>원군 요청 — ' + D.LORDS[lordId].name + ' <span class="muted" style="font-family:var(--font-text);font-size:11px;">성공률 ' + ch + '% · 비용 금 400</span></h3>';
    html += '<div class="modal-body"><div class="ally-pair">' + PT(g.player, "pt-ally") + '<div class="ally-link">援</div>' + PT(lordId, "pt-ally") + '</div>' +
      '<p class="muted">동맹군이 병력을 보내 합류할 성을 고르십시오. (최대 3,000명)</p></div>';
    html += '<div class="list">' + cities.map(function (cid) {
      var c = g.cities[cid];
      var room = E.troopCap(g, cid) - c.troops;
      return '<div class="row"><div class="grow"><div class="name">' + D.CITIES[cid].name + '</div><div class="sub">병력 ' + fmt(c.troops) + " / " + fmt(E.troopCap(g, cid)) + "</div></div>" +
        '<button class="btn small primary" data-act="reinforceGo" data-arg="' + lordId + "|" + cid + '"' + (room <= 0 ? " disabled" : "") + ">요청</button></div>";
    }).join("") + "</div>";
    html += modalActions([{ act: "closeModal", label: "닫기" }]);
    openModal(html);
  }

  function openJointModal(lordId) {
    var g = G();
    var targets = E.jointTargets(g, lordId);
    var ch = E.jointChance(g, lordId);
    var html = '<h3>공동 공격 제안 — ' + D.LORDS[lordId].name + ' <span class="muted" style="font-family:var(--font-text);font-size:11px;">성공률 ' + ch + '% · 비용 금 300</span></h3>';
    html += '<div class="modal-body"><p class="muted">동맹군이 다음 달에 공격할 적·재야 성을 고르십시오. 동맹군과 도로로 이어진 성만 제안할 수 있습니다.</p></div>';
    if (!targets.length) {
      html += '<div class="row"><div class="grow muted">지금은 동맹군이 공격할 수 있는 인접 성이 없습니다.</div></div>';
    } else {
      html += '<div class="chip-row" style="margin-top:6px;">' + targets.map(function (tid) {
        var t = g.cities[tid];
        return '<button class="chip" data-act="jointGo" data-arg="' + lordId + "|" + tid + '">' + D.CITIES[tid].name + " · " + lordName(t.owner) + " " + fmt(t.troops) + "</button>";
      }).join("") + "</div>";
    }
    html += modalActions([{ act: "closeModal", label: "닫기" }]);
    openModal(html);
  }

  function openBreakAllyAsk(lordId) {
    var g = G();
    var html = '<h3>동맹 파기 — ' + D.LORDS[lordId].name + '</h3><div class="modal-body">' +
      '<p>동맹을 파기하면 <b>평판 −15</b>와 다른 군주들의 관계 −10이 따릅니다. ' + D.LORDS[lordId].name + '과(와)의 관계도 −30으로 떨어집니다.</p>' +
      '<p class="muted">지금 평판 ' + E.reputationOf(g) + ' → ' + Math.max(0, E.reputationOf(g) - 15) + '</p></div>';
    html += modalActions([{ act: "breakAllyGo", label: "동맹 파기", arg: lordId, kind: "primary" }, { act: "closeModal", label: "취소" }]);
    openModal(html);
  }

  /* ---------------- 계략 ---------------- */
  function renderScheme() {
    var g = G();
    var targets = E.schemeTargets(g);
    if (!S.schemeTarget || targets.indexOf(S.schemeTarget) < 0) S.schemeTarget = targets[0] || null;
    var html = '<div class="section-title"><h2>계략</h2><span class="hint">명령 ' + g.cmd + "/" + g.cmdMax + " · 금 " + fmt(g.gold) + "</span></div>";
    html += '<div class="card"><div class="muted">도로로 이어진 적·재야 성에 <b>화계 · 이간 · 유언비어</b>를 펼칩니다. 성공 확률은 보낼 장수의 <b>지력</b>(유언비어는 지력+매력)과 적 수비대의 지력으로 정해집니다.</div></div>';
    if (!targets.length) {
      html += '<div class="card" style="margin-top:10px;"><div class="muted">지금은 계략을 펼칠 수 있는 인접 성이 없습니다.</div></div>';
      setScreen(html); return;
    }
    html += '<div class="section-title"><h2>표적 성</h2><span class="hint">도로로 이어짐</span></div>';
    html += '<div class="chip-row" style="overflow-x:auto;flex-wrap:nowrap;padding-bottom:2px;">' + targets.map(function (tid) {
      var t = g.cities[tid];
      return '<button class="chip ' + (tid === S.schemeTarget ? "is-on" : "") + '" data-act="schemePick" data-arg="' + tid + '">' + D.CITIES[tid].name + " · " + lordName(t.owner) + " " + fmt(t.troops) + "</button>";
    }).join("") + "</div>";
    var cid = S.schemeTarget;
    var c = g.cities[cid];
    var gens = E.schemeGenerals(g, cid);
    var defGens = E.cityGenerals(g, cid, c.owner);
    var defI = 45;
    defGens.forEach(function (id) { if (g.generals[id].i > defI) defI = g.generals[id].i; });
    html += '<div class="card scheme-target" style="margin-top:10px;"><div class="st-head"><b>' + D.CITIES[cid].name + '</b> <span class="muted">' + D.CITIES[cid].hanja + " · " + lordName(c.owner) + '</span><span class="owner-chip" style="margin-left:auto;background:' + lordColor(c.owner) + ';color:#fff">' + lordName(c.owner) + "</span></div>" +
      '<div class="st-stats"><span>병력 <b>' + fmt(c.troops) + '</b></span><span>치안 <b>' + c.order + '</b></span><span>사기 <b>' + c.morale + '</b></span><span>성벽 <b>' + c.wall + '</b></span><span>적 지력 <b>' + defI + '</b></span></div></div>';
    if (!gens.length) {
      html += '<div class="card" style="margin-top:10px;"><div class="muted">이 성과 도로로 이어진 우리 성에 장수가 없습니다. 장수를 보내거나 먼저 인접 성을 차지하십시오.</div></div>';
      setScreen(html); return;
    }
    html += '<div class="section-title"><h2>계략을 펼칠 장수</h2><span class="hint">버튼의 % = 성공 확률</span></div>';
    html += '<div class="list">' + gens.map(function (gid) {
      var gg = g.generals[gid];
      var btns = D.SCHEME_ORDER.map(function (kind) {
        var S2 = D.SCHEMES[kind];
        var ch = E.schemeChance(g, kind, cid, gid);
        var dis = (g.cmd < 1 || g.gold < S2.cost) ? " disabled" : "";
        return '<button class="btn small scheme-btn scheme-' + kind + '" data-act="schemeDo" data-arg="' + kind + "|" + cid + "|" + gid + '"' + dis + '>' + S2.icon + " " + S2.name + " <b>" + ch + "%</b></button>";
      }).join("");
      return '<div class="row scheme-row"><div class="grow">' + generalChip(gg, D.CITIES[gg.city].name + " · 지력 " + gg.i + " · 매력 " + gg.c + "") + '</div><div class="scheme-btns">' + btns + "</div></div>";
    }).join("") + "</div>";
    html += '<div class="card" style="margin-top:10px;"><div class="muted">비용 — ' + D.SCHEME_ORDER.map(function (k) { return D.SCHEMES[k].icon + " " + D.SCHEMES[k].name + " 금 " + D.SCHEMES[k].cost; }).join(" · ") + " · 모두 명령 1</div></div>";
    setScreen(html);
  }

  /* ---------------- 전투 ---------------- */
  function cmdCard(side, name, a, isAtt, last) {
    var g = G();
    var ratio = a.startTroops ? a.troops / a.startTroops * 100 : 0;
    var prevRatio = null;
    if (last) {
      var before = side === "att" ? last.attBefore : last.defBefore;
      prevRatio = a.startTroops ? before / a.startTroops * 100 : 0;
    }
    var genId = a.generals.length ? E.bestGeneral(g, a.generals, "w") : null;
    var pt = genId ? PT(genId, "pt-cmd", !isAtt) : '<span class="pt pt-cmd pt-empty">兵</span>';
    var gen = a.generals.length ? a.generals.map(function (id) { return g.generals[id].name; }).slice(0, 3).join("·") : "수비대장";
    return '<div class="side ' + side + (isAtt ? "" : " r") + '">' + pt +
      '<div class="side-info">' +
      '<div class="who">' + name + "</div>" +
      '<div class="gen-name">' + gen + '</div>' +
      '<div class="side-unit">' + unitBadge(a.unit || "inf") + '</div>' +
      '<div class="troops">' + fmt(a.troops) + "</div>" +
      '<div style="margin:4px 0;">' + barAnim(ratio, isAtt ? "jade" : "seal", prevRatio) + "</div>" +
      '<div class="meta">사기 ' + Math.round(a.morale) + " · 훈련 " + Math.round(a.train) + (isAtt ? "" : " · 성벽 " + Math.round(a.wall)) + "</div>" +
      "</div></div>";
  }

  function renderBattle() {
    var g = G(), b = g.battle;
    if (!b) { S.battle = null; render(); return; }
    var playerAtt = b.att.lord === g.player;
    var attName = (playerAtt ? "아군" : lordName(b.att.lord)) + " · " + D.CITIES[b.from].name;
    var defName = (playerAtt ? lordName(b.def.lord) : "아군") + " · " + D.CITIES[b.to].name;
    var fx = S.battleFx;
    var last = fx ? fx.last : null;
    var T = E.terrainInfo(b.to);
    var au = b.att.unit || "inf", du = b.def.unit || "inf";
    var edge = E.unitEdge(au, du); /* 공격측 기준: +1 기병→궁병 등 상성 우위 */
    var myEdge = playerAtt ? edge : -edge;
    var html = '<div class="battle">';
    html += '<div class="section-title"><h2>' + (b.defense ? "수비전" : "공성전") + '</h2><span class="hint">' + b.round + " / " + b.maxRound + "합</span></div>";
    html += '<div class="cmd-banners">' + cmdCard("att", attName, b.att, playerAtt, last) +
      '<div class="vs-badge">對</div>' + cmdCard("def", defName, b.def, !playerAtt, last) + "</div>";

    /* v4: 지형·병종 상성 배지 */
    html += '<div class="terr-badges">' +
      '<span class="terr-badge terr-' + T.id + '">' + T.name + ' · ' + T.note + '</span>' +
      '<span class="terr-badge wall-badge">성벽 ' + Math.round(b.def.wall) + ' · 수성 이점</span>' +
      '<span class="terr-badge matchup ' + (myEdge > 0 ? "good" : myEdge < 0 ? "bad" : "even") + '">' +
      (myEdge > 0 ? "병종 상성 우위 (" + unitName(playerAtt ? au : du) + " → " + unitName(playerAtt ? du : au) + ")" : myEdge < 0 ? "병종 상성 열세 (" + unitName(playerAtt ? au : du) + " ← " + unitName(playerAtt ? du : au) + ")" : "병종 상성 호각") + '</span>' +
      '</div>';

    /* 전투 무대 */
    html += '<div class="stage-wrap">' + A.battleStage(b, { playerAtt: playerAtt, fx: fx });
    if (fx && last) {
      var meLeft = playerAtt;
      var foePos = meLeft ? 70 : 22, mePos = meLeft ? 22 : 70;
      var dmgOnFoe = playerAtt ? last.dmgAtt : last.dmgDef;
      var dmgOnMe = playerAtt ? last.dmgDef : last.dmgAtt;
      var critOnFoe = playerAtt ? last.critA : last.critD;
      var critOnMe = playerAtt ? last.critD : last.critA;
      html += '<div class="stage-pop pop-foe' + (critOnFoe ? " crit" : "") + '" style="left:' + foePos + '%">−' + fmt(dmgOnFoe) + (critOnFoe ? " 회심!" : "") + "</div>";
      html += '<div class="stage-pop pop-me' + (critOnMe ? " crit" : "") + '" style="left:' + mePos + '%">−' + fmt(dmgOnMe) + (critOnMe ? " 회심!" : "") + "</div>";
      var edge2 = playerAtt ? (last.beatA ? "good" : last.beatD ? "bad" : "") : (last.beatD ? "good" : last.beatA ? "bad" : "");
      if (edge2) html += '<div class="stage-banner ' + edge2 + '">' + (edge2 === "good" ? "우세!" : "불리!") + "</div>";
      if (last.fireFail === "att" || last.fireFail === "def") {
        var mineFire = (last.fireFail === "att") === playerAtt;
        html += '<div class="stage-banner ' + (mineFire ? "bad" : "good") + ' fire-fail">' + (mineFire ? "화계 역풍!" : "적 화계 실패!") + "</div>";
      }
      var tname = D.TACTICS[fx.tactic] ? D.TACTICS[fx.tactic].name : "";
      html += '<div class="stage-tag">' + tname + " — " + b.round + "합 · " + T.name + "</div>";
    }
    html += "</div>";

    html += '<div class="logbox" id="logbox">' + b.log.slice(-8).map(function (l) { return "<p>" + l + "</p>"; }).join("") + "</div>";
    var disabled = b.status !== "fighting" ? " disabled" : "";
    html += '<div class="tactics">';
    (D.TACTIC_ORDER || ["charge", "volley", "fire", "hold", "duel"]).forEach(function (t) {
      var TT = D.TACTICS[t];
      if (t === "duel" && !(b.att.generals.length && b.def.generals.length)) return;
      html += '<button class="tactic tactic-' + t + '" data-act="tactic" data-arg="' + t + '"' + disabled + '><b>' + TT.icon + " " + TT.name + "</b><span>" + TT.desc + "</span></button>";
    });
    html += "</div>";
    if (b.status !== "fighting") {
      html += '<div class="btn-row" style="margin-top:12px;"><button class="btn primary wide" data-act="finishBattle">전투 정산</button></div>';
    }
    html += "</div>";
    setScreen(html);
    var lb = $("logbox"); if (lb && lb.scrollHeight !== undefined) lb.scrollTop = lb.scrollHeight;
  }

  /* ---------------- 일기토 ---------------- */
  var MOVE_NAME = { strike: "필살", guard: "방어", feint: "견제" };
  function openDuel(duel, animate) {
    S.duel = duel;
    var g = G();
    var me = g.generals[duel.myGen], foe = g.generals[duel.foeGen];
    var last = duel.history.length ? duel.history[duel.history.length - 1] : null;
    var anim = !!animate && !!last;
    var res = anim && last ? last.res : null;
    var myW = duel.myWins, foeW = duel.foeWins;
    var prevMy = myW - (res === "win" ? 1 : 0), prevFoe = foeW - (res === "lose" ? 1 : 0);
    var myMeter = Math.max(0, (2 - foeW) / 2 * 100), foeMeter = Math.max(0, (2 - myW) / 2 * 100);
    var prevMyMeter = Math.max(0, (2 - prevFoe) / 2 * 100), prevFoeMeter = Math.max(0, (2 - prevMy) / 2 * 100);
    var impact = "";
    if (anim && last) {
      impact = last.res === "win" ? (MOVE_NAME[last.meMove] + "!") : last.res === "lose" ? "간파!" : "충돌!";
    }

    var html = '<h3>일기토 <span class="muted" style="font-family:var(--font-text);font-size:11px;">' + duel.round + "합 · " + me.name + " vs " + foe.name + "</span></h3>";
    html += '<div class="duel-card' + (anim ? " is-attack res-" + res : "") + (duel.status !== "fighting" ? " is-over res-" + duel.status : "") + '">';
    if (duel.status !== "fighting") html += '<div class="duel-flash ' + duel.status + '"></div>';
    html += '<div class="duel-fighter me">' + PT(duel.myGen, "pt-duel") +
      '<div class="duel-weapon">' + A.weaponSvg(A.weaponKind(duel.myGen, me.w)) + "</div>" +
      '<div class="duel-nm">' + me.name + '</div><div class="duel-stat">무력 ' + me.w + "</div>" +
      '<div class="duel-bar">' + barAnim(myMeter, "jade", anim ? prevMyMeter : null) + "</div>" +
      '<div class="duel-pips">' + pips(myW) + "</div></div>";
    html += '<div class="duel-mid">' +
      '<div class="duel-vs">對</div>' +
      (anim ? A.duelSpark() : "") +
      (impact ? '<div class="duel-impact">' + impact + "</div>" : "") +
      "</div>";
    html += '<div class="duel-fighter foe">' + PT(duel.foeGen, "pt-duel", true) +
      '<div class="duel-weapon flip">' + A.weaponSvg(A.weaponKind(duel.foeGen, foe.w)) + "</div>" +
      '<div class="duel-nm">' + foe.name + '</div><div class="duel-stat">무력 ' + foe.w + "</div>" +
      '<div class="duel-bar">' + barAnim(foeMeter, "seal", anim ? prevFoeMeter : null) + "</div>" +
      '<div class="duel-pips">' + pips(foeW) + "</div></div>";
    html += "</div>";

    if (duel.status === "fighting") {
      html += '<div class="duel-moves">' +
        '<button class="btn" data-act="duelMove" data-arg="strike">필살<small>견제를 이긴다</small></button>' +
        '<button class="btn" data-act="duelMove" data-arg="guard">방어<small>필살을 이긴다</small></button>' +
        '<button class="btn" data-act="duelMove" data-arg="feint">견제<small>방어를 이긴다</small></button>' +
        "</div>";
    } else {
      var verdict = duel.status === "win" ? "승리! " + me.name + "의 기세가 하늘을 찌릅니다. 적 사기 −22" : duel.status === "lose" ? "패배… " + foe.name + "에게 밀려 아군 사기 −18" : "무승부 — 양군이 숨을 고릅니다. 사기 −6";
      html += '<div class="duel-verdict ' + duel.status + '">' + verdict + "</div>";
    }
    html += '<div class="duel-log" id="duelLog">' + (duel.history.length ? duel.history.map(function (h) { return "<div>" + h.text + "</div>"; }).join("") : "세 합 안에 두 번 이기면 승리. 상대의 손을 읽으십시오.") + "</div>";
    if (duel.status !== "fighting") {
      html += '<div class="modal-actions"><button class="btn primary" data-act="duelEnd">전투로 돌아가기</button></div>';
    }
    openModal(html, { dismiss: false });
    if (anim) {
      var tok = ++fxToken;
      setTimeout(function () {
        if (tok === fxToken && S.duel && G() && G().battle && G().battle.duel && G().battle.duel.status === "fighting") {
          openDuel(G().battle.duel, false);
        }
      }, 850);
    }
  }
  function pips(w) {
    var s = "";
    for (var i = 0; i < 2; i++) s += '<i class="' + (i < w ? "on" : "") + '"></i>';
    return s;
  }

  /* ---------------- 성적표 ---------------- */
  function renderReport(kind) {
    var g = G();
    var sc = E.score(g);
    var lord = D.LORDS[g.player];
    var title = kind === "victory" ? "천하통일" : kind === "defeat" ? "세력의 종언" : "전적";
    var sub = kind === "victory" ? E.dateLabel(g) + " · 천하가 한 사람의 깃 아래 모였습니다."
      : kind === "defeat" ? E.dateLabel(g) + " · 깃발이 땅에 떨어졌습니다."
        : E.dateLabel(g) + " · 지금까지의 기록";
    var html = '<div class="report ' + (kind || "mid") + '">';
    html += '<div class="report-head">' +
      '<div class="report-lord">' + PT(g.player, "pt-report pt-breathe") +
      '<div class="report-lord-info"><b>' + lord.name + " <span>" + lord.hanja + "</span></b><em>" + lord.traitName + " · " + lord.title + "</em></div></div>" +
      '<div class="grade-wrap"><div class="grade">' + sc.grade + "</div>" + (kind === "victory" ? '<span class="grade-seal">天</span>' : "") + "</div>" +
      "<h2>" + title + '</h2><div class="sub">' + sub + "</div></div>";
    if (kind === "victory") html += '<div class="victory-banner">군웅을 평정하고 천하를 통일했습니다!</div>';
    if (kind === "defeat") html += '<div class="defeat-banner">군웅의 무대에서 깃발이 쓰러졌습니다.</div>';

    html += '<div class="card"><dl class="kv">' +
      "<dt>군주</dt><dd>" + lord.name + " (" + lord.hanja + ")</dd>" +
      "<dt>영지</dt><dd>" + sc.cities + " / " + sc.totalCities + "</dd>" +
      "<dt>경과</dt><dd>" + sc.turns + "개월 (" + sc.years + "년 " + sc.months + "개월)</dd>" +
      "<dt>병력</dt><dd>" + fmt(sc.troops) + "</dd>" +
      "<dt>장수</dt><dd>" + sc.generals + "명</dd>" +
      "<dt>전투</dt><dd>" + sc.battlesWon + "승 " + sc.battlesLost + "패</dd>" +
      "<dt>일기토 승</dt><dd>" + sc.duelsWon + "</dd>" +
      "<dt>등용</dt><dd>" + sc.recruited + "명</dd>" +
      "<dt>최고 무장</dt><dd>" + (sc.best ? sc.best.name + " (무 " + sc.best.w + ")" : "-") + "</dd>" +
      "<dt>총점</dt><dd>" + fmt(sc.total) + "</dd>" +
      "</dl>";
    if (sc.best) {
      html += '<div class="best-gen">' + PT(sc.best.id, "pt-best") + '<div><div class="muted">최고의 장수</div><b>' + sc.best.name + " " + sc.best.hanja + '</b><span>무 ' + sc.best.w + " · 지 " + sc.best.i + " · 정 " + sc.best.p + "</span></div></div>";
    }
    html += '<div class="rep-bars">' + repBars(sc) + "</div></div>";

    html += '<div class="section-title"><h2>전적 공유</h2><span class="hint">문구를 길게 눌러 복사</span></div>';
    var shareText = E.shareText(g, kind || "mid");
    html += '<textarea class="share-box" id="shareBox" readonly>' + shareText + "</textarea>";
    html += '<div class="btn-row" style="margin-top:10px;">' +
      '<button class="btn primary" data-act="copyShare">문구 복사</button>' +
      '<button class="btn" data-act="backToGame">지도로</button></div>';
    html += '<div class="btn-row" style="margin-top:8px;">' +
      '<button class="btn ghost small wide" data-act="toggleSound">소리 ' + (S.sound ? "끄기" : "켜기") + "</button></div>";
    if (kind === "victory" || kind === "defeat") {
      html += '<div class="btn-row" style="margin-top:8px;"><button class="btn ghost wide" data-act="newGameAsk">새 군주로 출진</button></div>';
    }
    html += "</div>";
    setScreen(html);
    var sb = $("shareBox");
    if (sb) sb.value = shareText;   // 브라우저·미니앱 모두 확실히 채운다
  }
  function repBars(sc) {
    var rows = [
      ["영지", sc.cities + " / " + sc.totalCities, sc.cities / sc.totalCities * 100],
      ["장수", sc.generals + "명", Math.min(100, sc.generals / 15 * 100)],
      ["전투 승리", sc.battlesWon + "승 " + sc.battlesLost + "패", (sc.battlesWon + sc.battlesLost) ? sc.battlesWon / (sc.battlesWon + sc.battlesLost) * 100 : 0],
      ["총점", fmt(sc.total), Math.min(100, sc.total / 30000 * 100)]
    ];
    return rows.map(function (r, i) {
      return '<div class="rep-bar-row" style="animation-delay:' + (0.15 + i * 0.12).toFixed(2) + 's"><span class="k">' + r[0] + '</span><div class="bar"><span style="width:' + pct(r[2]) + '%"></span></div><span class="v">' + r[1] + "</span></div>";
    }).join("");
  }

  /* ---------------- 렌더 분기 ---------------- */
  function render() {
    var g = G();
    renderHeader();
    if (!g) { renderStart(); return; }
    if (S.report) { renderReport(S.report); return; }
    if (g.battle) { renderBattle(); return; }
    if (S.tab === "domestic") renderDomestic();
    else if (S.tab === "talent") renderTalent();
    else if (S.tab === "army") renderArmy();
    else if (S.tab === "diplo") renderDiplo();
    else if (S.tab === "scheme") renderScheme();
    else renderMap();
  }

  /* ---------------- 턴 ---------------- */
  function nextMonth() {
    var g = G();
    if (!g || g.battle) return;
    var r = E.advanceMonth(g);
    if (!r.ok) { toast(r.msg); return; }
    blip("ok");
    if (r.report.upcoming && r.report.upcoming.length) {
      var u = r.report.upcoming[0];
      S.route = { from: u.fromId, to: u.toId, lord: u.lordId };
    }
    save();
    showMonthSummary(r.report);
  }

  function showMonthSummary(rep) {
    var g = G();
    var month = g.month, season = A.seasonName(month);
    var seasonCls = (month >= 3 && month <= 5) ? "spring" : (month >= 6 && month <= 8) ? "summer" : (month >= 9 && month <= 11) ? "autumn" : "winter";
    setFxLayer(A.seasonParticles(month), "modal");
    var html = '<div class="month-banner ' + seasonCls + '"><span class="mb-season">' + season + '</span><span class="mb-date">' + E.dateLabel(g) + '</span></div>';
    html += '<div class="modal-body">';
    html += '<p class="muted">' + rep.lines.join("<br>") + "</p>";
    if (rep.events.length) {
      rep.events.forEach(function (e) {
        html += '<div class="evt-card ' + (e.tone === "bad" ? "bad" : "good") + '">' +
          '<div class="evt-art">' + A.eventArt(e.id === "good_harvest" ? "harvest" : e.id === "bad_harvest" ? "blight" : e.id === "plague" ? "plague" : e.id === "riot" ? "riot" : e.id === "merchant" ? "merchant" : e.id === "scholar" ? "scholar" : e.id === "letter" ? "letter" : e.id === "refugee" ? "refugee" : "drill") + "</div>" +
          "<div><b>" + e.name + "</b><br>" + e.text + "</div></div>";
      });
    }
    if (rep.ai.length) {
      html += '<div class="ai-news"><div class="muted" style="margin-bottom:4px;">군웅의 동향</div>' + rep.ai.map(function (t) { return "<p>" + t + "</p>"; }).join("") + "</div>";
    }
    if (rep.upcoming && rep.upcoming.length) {
      html += '<div class="evt-card bad incoming"><div class="evt-art">' + A.fxIcon("march") + '</div><div><b>적의 침공</b><br>' +
        rep.upcoming.map(function (u) { return u.lord + "군이 「" + u.to + "」으로 향합니다. (병력 " + fmt(u.troops) + ")"; }).join("<br>") + "</div></div>";
    }
    html += "</div>";
    html += modalActions([{ act: rep.upcoming && rep.upcoming.length ? "resolveAttacks" : "closeModal", label: rep.upcoming && rep.upcoming.length ? "맞아 싸운다" : "계속", kind: "primary" }]);
    openModal(html);
    try {
      var md = document.querySelector ? document.querySelector(".modal") : null;
      if (md) md.classList.add("month-in");
    } catch (e) {}
  }

  function resolveAttacks() {
    var g = G();
    closeModal();
    S.route = null;
    var r = E.nextAttack(g);
    if (!r.ok) { toast(r.msg); return; }
    if (r.battle) {
      S.battle = true;
      S.battleFx = null;
      save();
      render();
      return;
    }
    save();
    if (r.results && r.results.length) {
      openModal("<h3>적의 움직임</h3><div class=\"modal-body\">" + r.results.map(function (t) { return "<p>" + t + "</p>"; }).join("") + "</div>" +
        modalActions([{ act: "afterAttacks", label: "확인", kind: "primary" }]));
    } else {
      afterAttacks();
    }
  }

  function afterAttacks() {
    var g = G();
    closeModal();
    if (g.flags.ending) { finishGame(); return; }
    render();
  }

  function finishGame() {
    var g = G();
    S.report = g.flags.ending.type;
    writeRecord(g);
    clearSave();
    blip(g.flags.ending.type === "victory" ? "victory" : "defeat");
    setFxLayer(A.celebrate(g.flags.ending.type), "ending");
    S.anim = true;
    render();
  }

  /* ---------------- 명령 피드백 카드 ---------------- */
  function showFx(kind, opts) {
    opts = opts || {};
    var kindCls = opts.tone || "good";
    var html = '<div class="fx-card ' + kindCls + '">' +
      '<div class="fx-icon-wrap">' + A.fxIcon(kind) + "</div>" +
      (opts.title ? "<h3>" + opts.title + "</h3>" : "") +
      (opts.num !== undefined && opts.num !== null ? '<div class="fx-big" id="fxNum">' + (opts.prefix || "+") + fmt(opts.num) + "</div>" : "") +
      (opts.portrait ? '<div class="fx-portrait">' + PT(opts.portrait, "pt-fx") + "</div>" : "") +
      (opts.text ? '<div class="modal-body"><p>' + opts.text + "</p></div>" : "") +
      "</div>";
    html += modalActions([{ act: "closeAndRender", label: "확인", kind: "primary" }]);
    openModal(html);
    var el = $("fxNum");
    if (el && typeof el.textContent === "string" && opts.num !== undefined && opts.num !== null) {
      try { el.textContent = (opts.prefix || "+") + fmt(opts.num); } catch (e) {}
    }
    if (opts.stamp) blip("win");
  }

  function openAllyResult(targetId, r) {
    var g = G();
    var html = '<div class="fx-card ' + (r.allied ? "good" : "bad") + '">' +
      '<div class="ally-pair">' + PT(g.player, "pt-ally") + '<div class="ally-link">' + (r.allied ? "盟" : "交") + "</div>" + PT(targetId, "pt-ally") + "</div>" +
      '<div class="fx-icon-wrap small">' + A.fxIcon(r.allied ? "ally" : "gift") + "</div>" +
      "<h3>" + (r.allied ? "동맹 체결!" : "사신이 돌아왔습니다") + "</h3>" +
      '<div class="modal-body"><p>' + r.msg + "</p></div></div>";
    html += modalActions([{ act: "closeAndRender", label: "확인", kind: "primary" }]);
    openModal(html);
  }

  function openLordInfo() {
    var g = G();
    if (!g) return;
    var lord = D.LORDS[g.player];
    var gens = E.generalsOf(g, g.player);
    var cities = E.ownCityIds(g);
    var html = '<div class="lord-info">' +
      '<div class="li-head">' + PT(g.player, "pt-hero") +
      '<div><div class="ld-name">' + lord.name + " <span>" + lord.hanja + '</span></div><div class="ld-sub">' + lord.title + ' · 난이도 <b class="stars">' + stars(lord.stars) + "</b></div>" +
      '<div class="ld-trait"><b>' + lord.traitName + "</b> · " + lord.traitDesc + "</div></div></div>" +
      '<div class="li-sum">영지 ' + cities.length + " · 병력 " + fmt(E.totalTroops(g, g.player)) + " · 장수 " + gens.length + "명 · 금 " + fmt(g.gold) + " · 쌀 " + fmt(g.rice) + " · " + E.dateLabel(g) + "</div>" +
      '<div class="section-title"><h2>우리 장수</h2></div>' +
      '<div class="list">' + gens.map(function (id) { return '<div class="row"><div class="grow">' + generalChip(g.generals[id], "충성 " + g.generals[id].loyalty + " · " + unitIcon(g.generals[id].unit) + " " + unitName(g.generals[id].unit)) + "</div></div>"; }).join("") + "</div>" +
      "</div>";
    html += modalActions([{ act: "saveGame", label: "저장" }, { act: "newGameAsk", label: "초기화" }, { act: "closeModal", label: "닫기", kind: "primary" }]);
    openModal(html);
  }

  /* ---------------- 계략 · 동맹 실행 결과 ---------------- */
  function doScheme(arg) {
    var p = String(arg).split("|");
    var kind = p[0], cityId = p[1], gid = p[2];
    var g = G();
    var S2 = D.SCHEMES[kind];
    var r = E.doScheme(g, kind, cityId, gid);
    if (!r.ok) { toast(r.msg); blip("bad"); return; }
    save();
    SND.play(kind === "fire" ? "fire" : "stamp");
    if (r.success) blip("ok"); else blip("bad");
    showFx(S2.art, { title: S2.name + (r.success ? " 성공!" : " 실패"), text: r.msg, portrait: gid, tone: r.success ? "good" : "bad", stamp: r.success });
  }
  function doReinforce(arg) {
    var p = String(arg).split("|");
    var g = G();
    var lordId = p[0], cityId = p[1];
    var r = E.doRequestReinforce(g, lordId, cityId);
    if (!r.ok) { toast(r.msg); blip("bad"); return; }
    closeModal(); save();
    SND.play(r.success ? "drum" : "click");
    showFx("reinforce", {
      title: r.success ? "원군 도착!" : "원군 요청 실패",
      num: r.success ? r.sent : null, prefix: "+",
      text: r.msg, portrait: lordId, tone: r.success ? "good" : "bad", stamp: r.success
    });
  }
  function doJoint(arg) {
    var p = String(arg).split("|");
    var g = G();
    var lordId = p[0], toId = p[1];
    var r = E.doJointAttack(g, lordId, toId);
    if (!r.ok) { toast(r.msg); blip("bad"); return; }
    closeModal(); save();
    SND.play(r.accepted ? "march" : "click");
    showFx("joint", { title: r.accepted ? "공동 공격 성사!" : "제안 거절", text: r.msg, portrait: lordId, tone: r.accepted ? "good" : "bad", stamp: r.accepted });
  }
  function doBreakAlly(arg) {
    var g = G();
    var r = E.doBreakAlly(g, arg);
    closeModal();
    if (!r.ok) { toast(r.msg); blip("bad"); return; }
    save(); blip("bad");
    showFx("breakAlly", { title: "동맹 파기", text: r.msg, portrait: arg, tone: "bad", num: r.repLoss, prefix: "−" });
  }

  /* ---------------- 행동 처리 ---------------- */
  function act(name, arg) {
    var g = G();
    SND.unlock();
    var quiet = { tactic: 1, duelMove: 1, duelEnd: 1, finishBattle: 1, nextMonth: 1, marchGo: 1, ally: 1, gift: 1, reinforceGo: 1, jointGo: 1, breakAllyGo: 1, schemeDo: 1, train: 1, dev: 1, search: 1, recruit: 1, reward: 1, conscriptDo: 1, saveGame: 1, toggleSound: 1, resolveAttacks: 1, afterBattle: 1, afterAttacks: 1 };
    if (!quiet[name]) SND.play("click");
    if (name === "selectLord") {
      S.pickLord = arg;
      render();
      try { var d = document.getElementById("lordDetail"); if (d && d.scrollIntoView) d.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
      return;
    }
    if (name === "chooseLord") {
      S.pickLord = arg || S.pickLord;
      var savedNow = loadSave();
      if (savedNow) {
        openModal("<h3>새 출진</h3><div class=\"modal-body\"><p>이어둔 기록이 있습니다. <b>" + D.LORDS[S.pickLord].name + "군</b>으로 새로 출진하면 이어둔 기록을 덮어씁니다. 계속할까요?</p></div>" +
          modalActions([{ act: "chooseLordGo", label: "출진", kind: "primary" }, { act: "closeModal", label: "취소" }]));
        return;
      }
      startNew(S.pickLord);
      return;
    }
    if (name === "chooseLordGo") { closeModal(); startNew(S.pickLord); return; }
    if (name === "continue") {
      var s = loadSave();
      if (!s) { toast("저장된 기록을 읽을 수 없습니다."); return; }
      S.game = s.game; S.tab = "map"; S.selCity = defaultSelCity(s.game);
      S.report = s.game.flags.ending ? s.game.flags.ending.type : null;
      S.battle = !!s.game.battle;
      S.route = null; S.conquest = null; S.battleFx = null; S.anim = true;
      if (s.game.battle) toast("치르던 전투를 이어갑니다.");
      render(); return;
    }
    if (name === "newGameAsk") {
      openModal("<h3>새 출진</h3><div class=\"modal-body\"><p>194년 1월 군웅할거로 돌아가 다른 군주를 고릅니다. 지금 진행 중인 기록은 저장본에서 밀려납니다. 계속할까요?</p></div>" +
        modalActions([{ act: "backToStart", label: "군주 선택으로" }, { act: "closeModal", label: "취소", kind: "primary" }]));
      return;
    }
    if (name === "backToStart") { closeModal(); S.game = null; S.report = null; S.battle = null; S.battleFx = null; S.route = null; S.conquest = null; S.anim = true; setFxLayer("", ""); render(); return; }
    if (name === "closeModal") { closeModal(); if (g && !g.battle && !S.report) render(); return; }
    if (name === "closeAndRender") { closeModal(); render(); return; }
    if (name === "tab") { S.tab = arg; S.anim = true; if (g && S.selCity === null) S.selCity = defaultSelCity(g); render(); return; }
    if (name === "lordInfo") { openLordInfo(); return; }
    if (name === "clearLegacy") { clearLegacy(); toast("이전 기록을 정리했습니다."); render(); return; }
    if (name === "toggleSound") {
      S.sound = !S.sound;
      SND.setEnabled(S.sound);
      saveSettings();
      if (S.sound) { SND.unlock(); SND.play("click"); }
      toast(S.sound ? "소리 켬" : "소리 끔");
      renderHeader();
      if (!g || !g.battle) render();
      return;
    }
    if (!g) return;

    if (name === "city") {
      S.selCity = arg;
      if (g.cities[arg].owner === g.player) S.tab = "map";
      render(); return;
    }
    if (name === "nextMonth") { SND.play("drum"); nextMonth(); return; }
    if (name === "pickCity") { S.selCity = arg; render(); return; }
    if (name === "adjPick") { adjPick(arg); return; }
    if (name === "saveGame") { save(); SND.play("stamp"); toast("저장했습니다."); return; }
    if (name === "schemePick") { S.schemeTarget = arg; render(); return; }
    if (name === "schemeDo") { doScheme(arg); return; }
    if (name === "reinforceOpen") { openReinforceModal(arg); return; }
    if (name === "reinforceGo") { doReinforce(arg); return; }
    if (name === "jointOpen") { openJointModal(arg); return; }
    if (name === "jointGo") { doJoint(arg); return; }
    if (name === "breakAllyAsk") { openBreakAllyAsk(arg); return; }
    if (name === "breakAllyGo") { doBreakAlly(arg); return; }

    if (name === "devOpen") { openDevPicker(arg); return; }
    if (name === "dev" || name === "devQuick") {
      var parts = arg.split("|");
      var kind = parts[1], gid = parts[2] || null;
      var r = E.doDevelop(g, parts[0], kind, gid);
      if (!r.ok) { toast(r.msg); blip("bad"); return; }
      blip("ok"); save();
      var nm = { agro: "농업", trade: "상업", order: "치안", wall: "성방" }[kind] || "";
      showFx(kind, { title: nm + " 개발 완료", num: r.gain, text: r.msg, portrait: r.general, stamp: true });
      return;
    }
    if (name === "train") {
      var rt = E.doTrain(g, arg);
      if (!rt.ok) { toast(rt.msg); blip("bad"); return; }
      blip("ok"); save();
      showFx("train", { title: "군사 훈련 완료", num: rt.tUp, text: rt.msg, stamp: true });
      return;
    }
    if (name === "search") {
      var rs = E.doSearch(g, arg);
      if (!rs.ok) { toast(rs.msg); blip("bad"); return; }
      blip(rs.found ? "win" : "ok"); save();
      if (rs.found) {
        var fg = g.generals[rs.found];
        showFx("search", { title: "인재 발견!", text: rs.msg, portrait: rs.found, tone: "good", stamp: true });
      } else {
        showFx("search", { title: "탐색 완료", text: rs.msg, tone: "plain" });
      }
      return;
    }
    if (name === "recruit") {
      var rr = E.doRecruit(g, arg, g.generals[arg].city);
      if (!rr.ok) { toast(rr.msg); blip("bad"); return; }
      save(); blip(rr.joined ? "win" : "bad");
      showFx(rr.joined ? "recruitOk" : "recruitFail", { title: rr.joined ? "등용 성공!" : "등용 실패", text: rr.msg, portrait: arg, tone: rr.joined ? "good" : "bad", stamp: rr.joined });
      return;
    }
    if (name === "reward") {
      var rw = E.doReward(g, arg);
      if (!rw.ok) { toast(rw.msg); blip("bad"); return; }
      save(); blip("ok");
      showFx("reward", { title: "포상 하사", num: rw.up, text: rw.msg, portrait: arg });
      return;
    }
    if (name === "conscriptOpen") { openConscript(arg); return; }
    if (name === "conscriptDo") { doConscript(arg); return; }
    if (name === "marchOpen") { openMarch(arg); return; }
    if (name === "marchPick") { pickTarget(arg); return; }
    if (name === "marchGen") { toggleMarchGen(arg); return; }
    if (name === "marchUnit") { if (S.march) { S.march.unit = arg; openMarchModal(); } return; }
    if (name === "marchGo") { goMarch(); return; }
    if (name === "transferOpen") { openTransfer(arg); return; }
    if (name === "transferTo") { doTransfer(arg); return; }
    if (name === "ally") {
      var ra = E.doAlly(g, arg);
      if (!ra.ok) { toast(ra.msg); blip("bad"); return; }
      save(); blip(ra.allied ? "win" : "bad");
      openAllyResult(arg, ra);
      return;
    }
    if (name === "gift") {
      var rgd = E.doGift(g, arg);
      if (!rgd.ok) { toast(rgd.msg); blip("bad"); return; }
      save(); blip("ok");
      showFx("gift", { title: "사신 파견", num: rgd.up, text: rgd.msg, portrait: arg });
      return;
    }
    if (name === "tactic") { doTactic(arg); return; }
    if (name === "finishBattle") { doFinishBattle(); return; }
    if (name === "duelMove") { doDuelMove(arg); return; }
    if (name === "duelEnd") { endDuel(); return; }
    if (name === "captive") { doCaptive(arg); return; }
    if (name === "resolveAttacks") { resolveAttacks(); return; }
    if (name === "afterAttacks") { afterAttacks(); return; }
    if (name === "afterBattle") { afterBattle(); return; }
    if (name === "report") { S.report = "mid"; S.anim = true; writeRecord(g); render(); return; }
    if (name === "backToGame") { S.report = null; S.anim = true; setFxLayer("", ""); render(); return; }
    if (name === "copyShare") { copyShare(); return; }
  }

  /* ---------------- 징병 ---------------- */
  function openConscript(cityId) {
    var g = G(), c = g.cities[cityId];
    var cap = E.troopCap(g, cityId);
    var room = cap - c.troops;
    var maxAffordable = Math.floor(g.gold / 100) * 1000;
    var html = "<h3>징병 — " + D.CITIES[cityId].name + '</h3><div class="modal-body">';
    html += '<div class="fx-icon-wrap small">' + A.fxIcon("conscript") + "</div>";
    html += '<p class="muted">병력 ' + fmt(c.troops) + " / " + fmt(cap) + " · 금 " + fmt(g.gold) + " (1,000명당 금 100, 치안 −2)</p>";
    html += '<div class="chip-row" style="margin-top:10px;">';
    [1000, 3000, 5000].forEach(function (n) {
      var ok = n <= room && n <= maxAffordable;
      html += '<button class="btn small ' + (n === 3000 ? "primary" : "") + '" data-act="conscriptDo" data-arg="' + cityId + "|" + n + '"' + (ok ? "" : " disabled") + ">" + fmt(n) + "명</button>";
    });
    html += "</div>";
    html += '<p class="muted" style="margin-top:10px;">병력이 늘면 사기(−3)와 치안이 조금 떨어집니다. 훈련으로 되돌릴 수 있습니다.</p></div>';
    html += modalActions([{ act: "closeModal", label: "닫기" }]);
    openModal(html);
  }
  function doConscript(arg) {
    var p = arg.split("|");
    var r = E.doConscript(G(), p[0], parseInt(p[1], 10));
    if (!r.ok) { toast(r.msg); blip("bad"); return; }
    blip("ok"); save();
    showFx("conscript", { title: "징병 완료", num: r.amount, text: r.msg, stamp: true });
  }

  /* ---------------- 출진 ---------------- */
  function openMarch(cityId, presetTo) {
    var g = G(), c = g.cities[cityId];
    var targets = D.CITIES[cityId].adj.filter(function (tid) { return g.cities[tid].owner !== g.player; });
    if (!targets.length) { toast("인접한 적 도시가 없습니다."); return; }
    var gens = E.cityGenerals(g, cityId, g.player);
    if (!gens.length) { toast("출진할 장수가 이 도시에 없습니다."); return; }
    var to = (presetTo && targets.indexOf(presetTo) >= 0) ? presetTo : targets[0];
    var sorted = gens.slice().sort(function (a, b) { return g.generals[b].w - g.generals[a].w; });
    var lead = g.generals[sorted[0]];
    S.march = {
      from: cityId, to: to, gens: sorted.slice(0, 2),
      troops: Math.max(1000, Math.floor((c.troops - 500) * 0.7)),
      unit: lead.unit || E.unitOfGeneral(lead)
    };
    openMarchModal();
  }

  function marchMiniSvg(fromId, toId) {
    var f = D.CITIES[fromId], t = D.CITIES[toId];
    var xs = [f.x, t.x], ys = [f.y, t.y];
    var minX = Math.min(xs[0], xs[1]) - 60, maxX = Math.max(xs[0], xs[1]) + 60;
    var minY = Math.min(ys[0], ys[1]) - 60, maxY = Math.max(ys[0], ys[1]) + 60;
    var w = maxX - minX, h = maxY - minY;
    var fx2 = f.x - minX, fy = f.y - minY, tx = t.x - minX, ty = t.y - minY;
    var dx = tx - fx2, dy = ty - fy;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    var col = lordSoft(G().player);
    var s = '<svg class="march-mini" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
    s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="10" fill="#e7d8b6" opacity=".12"/>';
    s += '<line x1="' + fx2 + '" y1="' + fy + '" x2="' + tx + '" y2="' + ty + '" stroke="' + col + '" stroke-width="2.4" stroke-dasharray="6 5" class="route-line"/>';
    s += '<circle cx="' + fx2 + '" cy="' + fy + '" r="7" fill="' + lordColor(G().player) + '" stroke="#f2e4c3" stroke-width="1.4"/>';
    s += '<text x="' + fx2 + '" y="' + (fy + 3) + '" text-anchor="middle" font-size="7" fill="#f2e4c3" font-family="sans-serif">我</text>';
    s += '<circle cx="' + tx + '" cy="' + ty + '" r="7" fill="' + lordColor(G().cities[toId].owner) + '" stroke="#f2e4c3" stroke-width="1.4"/>';
    s += '<g class="route-rider" style="--dx:' + dx.toFixed(1) + 'px;--dy:' + dy.toFixed(1) + 'px" transform="translate(' + fx2 + ',' + fy + ')"><circle r="5" fill="#d9b26a" stroke="#fff3d8" stroke-width="1.2"/><path d="M0,-3 L3,0 L0,3 L-3,0 Z" fill="#241c15"/></g>';
    s += "</svg>";
    return s;
  }

  function openMarchModal() {
    var g = G(), m = S.march, c = g.cities[m.from];
    var targets = D.CITIES[m.from].adj.filter(function (tid) { return g.cities[tid].owner !== g.player; });
    var gens = E.cityGenerals(g, m.from, g.player);
    var maxT = Math.max(0, c.troops - 500);
    var html = "<h3>출진 — " + D.CITIES[m.from].name + '</h3><div class="modal-body">';
    html += marchMiniSvg(m.from, m.to);
    html += '<div class="muted" style="margin-top:8px;">공격할 도시</div><div class="chip-row" style="margin-top:6px;">' + targets.map(function (tid) {
      var t = g.cities[tid];
      return '<button class="chip ' + (m.to === tid ? "is-on" : "") + '" data-act="marchPick" data-arg="' + tid + '">' + D.CITIES[tid].name + " · " + lordName(t.owner) + " " + fmt(t.troops) + "</button>";
    }).join("") + "</div>";
    html += '<div class="muted" style="margin-top:12px;">데려갈 장수 (최대 3)</div><div class="gen-pick-row" style="margin-top:6px;">' + gens.map(function (gid) {
      var gg = g.generals[gid];
      var on = m.gens.indexOf(gid) >= 0;
      return '<button class="gen-pick' + (on ? " is-on" : "") + '" data-act="marchGen" data-arg="' + gid + '">' + PT(gid, "pt-pick") +
        '<span class="gp-name">' + gg.name + "</span><span class=\"gp-stat\">무" + gg.w + " " + unitIcon(gg.unit || E.unitOfGeneral(gg)) + "</span></button>";
    }).join("") + "</div>";
    /* v4: 부대 편성(주력 병종) + 지형·상성 미리보기 */
    var T = E.terrainInfo(m.to);
    var du = E.cityUnit(g, m.to);
    var ue = E.unitEdge(m.unit, du);
    html += '<div class="terr-badges march-preview" style="margin-top:12px;">' +
      '<span class="terr-badge terr-' + T.id + '">' + T.name + ' · ' + T.note + '</span>' +
      '<span class="terr-badge matchup ' + (ue > 0 ? "good" : ue < 0 ? "bad" : "even") + '">' +
      (ue > 0 ? "상성 우위" : ue < 0 ? "상성 열세" : "상성 호각") + ' · 수비 병종 ' + unitName(du) + '</span></div>';
    html += '<div class="muted" style="margin-top:12px;">부대 편성 — 주력 병종 <span class="muted">(장수 특기로 기본값이 정해집니다)</span></div>';
    html += '<div class="chip-row unit-pick" style="margin-top:6px;">' + D.TROOP_ORDER.map(function (u) {
      var U = D.TROOP_TYPES[u];
      return '<button class="chip unit-chip u-' + u + (m.unit === u ? " is-on" : "") + '" data-act="marchUnit" data-arg="' + u + '">' + U.icon + " " + U.name + "</button>";
    }).join("") + "</div>";
    html += '<div class="muted" style="margin-top:4px;">' + (D.TROOP_TYPES[m.unit] || D.TROOP_TYPES.inf).desc + "</div>";
    html += '<div class="muted" style="margin-top:12px;">병력 <b style="color:var(--gold)" id="marchTroops">' + fmt(m.troops) + "</b> / 보낼 수 있는 최대 " + fmt(maxT) + "</div>";
    html += '<input id="marchRange" type="range" min="1000" max="' + Math.max(1000, maxT) + '" step="100" value="' + Math.min(m.troops, maxT) + '" style="width:100%;margin-top:8px;accent-color:#d9b26a">';
    html += '<p class="muted" style="margin-top:10px;">수비 병력보다 1.3배 이상이면 승산이 높습니다. 성벽이 두꺼우면 더 필요합니다.</p></div>';
    html += modalActions([{ act: "marchGo", label: "출진!", kind: "primary" }, { act: "closeModal", label: "취소" }]);
    openModal(html);
    var range = $("marchRange");
    if (range && range.addEventListener) {
      range.addEventListener("input", function () {
        S.march.troops = parseInt(range.value, 10);
        var el = $("marchTroops");
        if (el) el.textContent = fmt(S.march.troops);
      });
    }
  }

  function pickTarget(tid) {
    if (!S.march) return;
    S.march.to = tid;
    openMarchModal();
  }
  /* 인접 성 칩 탭: 내 성 → 같은 편이면 장수 이동 선택·다른 편이면 그 성으로 출진 / 남의 성 → 포커스 */
  function adjPick(arg) {
    var p = String(arg).split("|");
    var from = p[0], to = p[1];
    var g = G();
    if (!g) return;
    var fc = g.cities[from], tc = g.cities[to];
    if (!fc || !tc) return;
    if (fc.owner === g.player) {
      if (tc.owner === g.player) {
        var ownGens = E.cityGenerals(g, from, g.player);
        if (ownGens.length && g.cmd > 0) { openTransferTo(from, to); return; }
        S.selCity = to; render(); return;
      }
      if (g.cmd < 1) { toast("이번 달 명령을 모두 썼습니다."); return; }
      if (fc.troops < 1500) { toast("출진할 병력이 부족합니다. (최소 1,500)"); S.selCity = to; render(); return; }
      if (!E.cityGenerals(g, from, g.player).length) { toast("출진할 장수가 이 도시에 없습니다."); S.selCity = to; render(); return; }
      openMarch(from, to);
      return;
    }
    S.selCity = to;
    render();
  }

  function openTransferTo(from, to) {
    var g = G();
    var gens = E.cityGenerals(g, from, g.player);
    if (!gens.length) { S.selCity = to; render(); return; }
    var html = "<h3>장수 이동 — " + D.CITIES[from].name + " → " + D.CITIES[to].name + '</h3><div class="modal-body">' +
      '<p class="muted">도로로 이어진 우리 성입니다. 옮길 장수를 고르십시오. (명령 1)</p></div>';
    html += '<div class="list">' + gens.map(function (gid) {
      var gg = g.generals[gid];
      return '<div class="row"><div class="grow">' + generalChip(gg) + '</div>' +
        '<button class="btn small primary" data-act="transferTo" data-arg="' + gid + "|" + to + '">이동</button></div>';
    }).join("") + "</div>";
    html += modalActions([{ act: "closeModal", label: "닫기" }]);
    openModal(html);
  }

  function toggleMarchGen(gid) {
    if (!S.march) return;
    var idx = S.march.gens.indexOf(gid);
    if (idx >= 0) S.march.gens.splice(idx, 1);
    else if (S.march.gens.length < 3) S.march.gens.push(gid);
    openMarchModal();
  }
  function goMarch() {
    var g = G(), m = S.march;
    if (!m) { closeModal(); return; }
    var r = E.doMarch(g, m.from, m.to, m.gens, m.troops, m.unit);
    if (!r.ok) { toast(r.msg); return; }
    closeModal();
    S.battle = true;
    S.battleFx = null;
    S.route = { from: m.from, to: m.to, lord: g.player };
    blip("march");
    save();
    render();
  }

  /* ---------------- 장수 이동 ---------------- */
  function openTransfer(gid) {
    var g = G(), gg = g.generals[gid];
    var dests = E.ownCityIds(g).filter(function (id) { return id !== gg.city && D.CITIES[gg.city].adj.indexOf(id) >= 0; });
    if (!dests.length) { toast("인접한 우리 도시가 없습니다."); return; }
    var html = "<h3>장수 이동 — " + gg.name + '</h3><div class="modal-body"><div class="gen">' + PT(gid, "pt-gen") + '<div class="grow"><div class="name">' + gg.name + " " + gg.hanja + '</div><div class="sub">' + D.CITIES[gg.city].name + "에서 인접한 우리 도시로 옮깁니다. (명령 1)</div></div></div></div>";
    html += '<div class="chip-row">' + dests.map(function (id) {
      return '<button class="chip" data-act="transferTo" data-arg="' + gid + "|" + id + '">' + D.CITIES[id].name + "</button>";
    }).join("") + "</div>";
    openModal(html);
  }
  function doTransfer(arg) {
    var p = arg.split("|");
    var r = E.doTransfer(G(), p[0], p[1]);
    closeModal();
    toast(r.msg); save(); render();
  }

  /* ---------------- 전투 진행 ---------------- */
  function scheduleBattleFxClear(tok) {
    setTimeout(function () {
      if (tok === fxToken && S.battleFx && S.battleFx.token === tok) {
        S.battleFx = null;
        if (G() && G().battle) render();
      }
    }, 950);
  }

  function doTactic(tactic) {
    var g = G();
    var r = E.battleRound(g, tactic);
    if (!r.ok) { toast(r.msg); return; }
    blip(tactic === "volley" ? "arrow" : tactic === "fire" ? "fire" : "clash");
    if (r.duel) { S.battleFx = null; openDuel(r.duel, false); return; }
    var tok = ++fxToken;
    S.battleFx = { tactic: tactic, last: r.last, token: tok };
    save();
    render();
    scheduleBattleFxClear(tok);
  }

  function doDuelMove(move) {
    var g = G();
    if (!g.battle || !g.battle.duel || g.battle.duel.status !== "fighting") return;
    var r = E.duelExchange(g, move);
    if (!r.ok) { toast(r.msg); return; }
    blip(r.res === "win" ? "duel" : "clash");
    save();
    openDuel(g.battle.duel, true);
  }
  function endDuel() {
    var g = G();
    var r = E.applyDuelResult(g);
    closeModal();
    if (!r.ok) { toast(r.msg); return; }
    save();
    render();
  }
  function doFinishBattle() {
    var g = G();
    var wasDefense = g.battle && g.battle.defense;
    var toId = g.battle && g.battle.to;
    var r = E.finishBattle(g);
    if (!r.ok) { toast(r.msg); return; }
    S.battle = null;
    S.battleFx = null;
    S.route = null;
    if (r.result && r.result.captured && r.result.winner === g.player && toId) {
      S.conquest = toId;
      clearConquestLater(toId);
    }
    save();
    var caps = r.result.captives || [];
    if (caps.length) {
      S.capture = caps;
      showCapture();
    } else {
      showBattleResult(r.result, wasDefense);
    }
  }
  function clearConquestLater(id) {
    setTimeout(function () {
      if (S.conquest === id) { S.conquest = null; if (G() && !G().battle && !S.report) render(); }
    }, 2000);
  }

  function showCapture() {
    var g = G();
    var id = S.capture[0];
    var gg = g.generals[id];
    var html = '<div class="fx-card good capture">' +
      '<div class="fx-portrait">' + PT(id, "pt-fx") + "</div>" +
      "<h3>포로 — " + gg.name + " <span class=\"muted\" style=\"font-family:var(--font-text);font-size:11px;\">" + gg.hanja + "</span></h3>" +
      '<div class="modal-body">' +
      '<p>' + gg.name + "이(가) 사로잡혔습니다. <b>무력 " + gg.w + " · 지력 " + gg.i + " · 정치 " + gg.p + "</b> · 특기 " + gg.trait + "</p>" +
      '<p class="muted">항복시키면 우리 장수가 됩니다. 놓아주면 재야로 돌아갑니다.</p></div>' +
      '<div class="modal-actions">' +
      '<button class="btn primary" data-act="captive" data-arg="' + id + '|join">등용</button>' +
      '<button class="btn" data-act="captive" data-arg="' + id + '|free">놓아주기</button></div></div>';
    openModal(html, { dismiss: false });
  }
  function doCaptive(arg) {
    if (!S.capture || !S.capture.length) { closeModal(); render(); return; }
    var p = arg.split("|");
    var r = E.handleCaptive(G(), p[0], p[1]);
    S.capture.shift();
    save();
    if (S.capture.length) { showCapture(); return; }
    closeModal();
    showBattleResult(G().flags.lastBattle || { lines: [r.msg] }, false);
  }

  function showBattleResult(result, wasDefense) {
    var g = G();
    var won = result && result.winner === g.player;
    var html = '<div class="fx-card ' + (won ? "good" : "bad") + '">' +
      '<div class="fx-icon-wrap">' + A.fxIcon("duel") + "</div>" +
      "<h3>전투 결과 — " + (result && result.captured ? "함락!" : (won ? "승리" : "패퇴")) + '</h3><div class="modal-body">';
    (result.lines || []).forEach(function (l) { html += "<p>" + l + "</p>"; });
    if (g.flags.ending) html += '<p style="color:var(--gold)">' + g.flags.ending.title + "</p>";
    html += "</div>" + modalActions([{ act: "afterBattle", label: "확인", kind: "primary" }]) + "</div>";
    openModal(html, { dismiss: false });
  }

  function afterBattle() {
    var g = G();
    closeModal();
    if (g.flags.ending) { finishGame(); return; }
    if (g.flags.monthPending) { resolveAttacks(); return; }
    S.tab = "map";
    render();
  }

  /* ---------------- 공유 ---------------- */
  function copyShare() {
    var el = $("shareBox");
    if (!el) return;
    var text = el.value;
    var done = function () { toast("전적 문구를 복사했습니다."); };
    var fallback = function () {
      try {
        el.focus(); el.select();
        var ok = document.execCommand && document.execCommand("copy");
        if (ok) { done(); return; }
      } catch (e) {}
      try {
        if (navigator.share) { navigator.share({ text: text }); return; }
      } catch (e) {}
      toast("길게 눌러 복사해 주세요.");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  /* ---------------- 시작 ---------------- */
  function defaultSelCity(g) {
    var startName = D.LORDS[g.player].start;
    var startId = D.CITY_ORDER.filter(function (cid) { return D.CITIES[cid].name === startName; })[0];
    if (startId && g.cities[startId].owner === g.player) return startId;
    return E.ownCityIds(g)[0] || null;
  }
  function startNew(lordId) {
    S.game = E.createGame(lordId, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
    S.tab = "map";
    S.selCity = defaultSelCity(S.game);
    S.schemeTarget = null;
    S.report = null; S.battle = null; S.battleFx = null; S.route = null; S.conquest = null; S.capture = null;
    S.anim = true;
    setFxLayer("", "");
    clearLegacy();
    save();
    blip("win");
    render();
  }

  /* ---------------- 이벤트 연결 ---------------- */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("[data-act]") : null;
    if (t) {
      if (t.hasAttribute("data-act") && t.dataset.act) {
        if (t.disabled) return;
        act(t.dataset.act, t.dataset.arg || "");
        return;
      }
    }
    var closer = ev.target.closest ? ev.target.closest("[data-close]") : null;
    if (closer) {
      var root = $("modalRoot");
      if (root.dataset.dismiss !== "0") { closeModal(); if (G() && !G().battle && !S.report) render(); }
      return;
    }
    var tab = ev.target.closest ? ev.target.closest("[data-tab]") : null;
    if (tab && !tab.disabled) {
      SND.unlock(); SND.play("click");
      S.tab = tab.dataset.tab;
      S.report = null;
      S.anim = true;
      if (G() && !S.selCity) S.selCity = defaultSelCity(G());
      if (G()) render();
    }
  });

  $("btnReport").addEventListener("click", function () {
    if (!G()) return;
    SND.unlock(); SND.play("click");
    S.report = "mid";
    S.anim = true;
    render();
  });
  $("btnTurn").addEventListener("click", function () {
    if (!G() || G().battle) return;
    SND.unlock();
    if (S.report) { S.report = null; SND.play("click"); render(); return; }
    SND.play("drum");
    nextMonth();
  });

  /* 디버그·검증용 연결 (게임 상태 확인) */
  try { window.SG_UI = { state: S, render: render, act: act, snd: SND }; } catch (e) {}

  /* 시작 */
  (function boot() {
    var st = loadSettings();
    S.sound = st.sound !== false;
    SND.setEnabled(S.sound);
    /* 첫 사용자 터치 이후에만 소리 재생 */
    try {
      document.addEventListener("pointerdown", function () { SND.unlock(); }, { passive: true });
      document.addEventListener("touchstart", function () { SND.unlock(); }, { passive: true });
      document.addEventListener("keydown", function () { SND.unlock(); });
    } catch (e) {}
    render();
  })();
})();
