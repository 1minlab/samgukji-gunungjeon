/* 삼국지 군웅전 — 게임 엔진 (DOM 없이 동작, quickjs/node 로 검증 가능) */
(function (root) {
  "use strict";

  var D = (typeof module === "object" && module.exports) ? require("./data.js") : root.SG_DATA;
  var CITIES = D.CITIES, CITY_ORDER = D.CITY_ORDER, GENERALS = D.GENERALS, GENERAL_ORDER = D.GENERAL_ORDER;
  var LORDS = D.LORDS, LORD_ORDER = D.LORD_ORDER, RIVER_CITIES = D.RIVER_CITIES, EVENTS = D.EVENTS;
  var TROOP_TYPES = D.TROOP_TYPES, TROOP_ORDER = D.TROOP_ORDER, UNIT_TRAITS = D.UNIT_TRAITS;
  var TERRAIN_BATTLE = D.TERRAIN_BATTLE, SCHEMES = D.SCHEMES, SCHEME_ORDER = D.SCHEME_ORDER;
  var clamp = D.clamp;

  var VERSION = 6;   /* v6 = v4 업그레이드판(병종·지형·계략·동맹 확장) — v5(24거점 v3) 세이브는 불러오지 않음 */
  var START_YEAR = 194;
  var START_MONTH = 1;

  /* ---------- 기본 도구 ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function nextRandom(g) {
    g.rngState = (Math.imul(g.rngState, 1664525) + 1013904223) >>> 0;
    return g.rngState / 4294967296;
  }
  function randInt(g, lo, hi) { return lo + Math.floor(nextRandom(g) * (hi - lo + 1)); }

  function ownCityIds(g) {
    return CITY_ORDER.filter(function (id) { return g.cities[id].owner === g.player; });
  }
  function lordCityIds(g, lord) {
    return CITY_ORDER.filter(function (id) { return g.cities[id].owner === lord; });
  }
  function cityGenerals(g, cityId, lord) {
    return GENERAL_ORDER.filter(function (id) {
      var gg = g.generals[id];
      return gg.city === cityId && (!lord || gg.lord === lord) && gg.lord !== "wild";
    });
  }
  function generalsOf(g, lord) {
    return GENERAL_ORDER.filter(function (id) { return g.generals[id].lord === lord; });
  }
  function leadGeneral(g, lord) {
    return generalsOf(g, lord).filter(function (id) { return g.generals[id].lead; })[0] || null;
  }
  function bestGeneral(g, ids, stat) {
    var best = null, bv = -1;
    ids.forEach(function (id) {
      var gg = g.generals[id];
      if (!gg || gg.lord === "wild") return;
      var v = stat ? (stat === "w" ? gg.w : stat === "i" ? gg.i : gg.p) : (gg.w + gg.i + gg.p);
      if (v > bv) { bv = v; best = id; }
    });
    return best;
  }
  function totalTroops(g, lord) {
    return lordCityIds(g, lord).reduce(function (s, id) { return s + g.cities[id].troops; }, 0);
  }
  function totalGenerals(g, lord) {
    return generalsOf(g, lord).length;
  }

  /* ---------- v4: 병종 (보병 inf · 기병 cav · 궁병 arc) ---------- */
  function unitOfGeneral(gg) {
    if (!gg) return "inf";
    var tr = gg.trait || "";
    if (UNIT_TRAITS.cav.indexOf(tr) >= 0) return "cav";
    if (UNIT_TRAITS.arc.indexOf(tr) >= 0) return "arc";
    if (UNIT_TRAITS.inf.indexOf(tr) >= 0) return "inf";
    if (gg.i >= 80) return "arc";
    if (gg.w >= 85) return "cav";
    return "inf";
  }
  function validUnit(u) { return u === "inf" || u === "cav" || u === "arc"; }
  function unitEdge(aUnit, dUnit) {
    /* 보병 > 기병 > 궁병 > 보병 */
    if (!aUnit || !dUnit) return 0;
    if (aUnit === "inf" && dUnit === "cav") return 1;
    if (aUnit === "cav" && dUnit === "arc") return 1;
    if (aUnit === "arc" && dUnit === "inf") return 1;
    if (dUnit === "inf" && aUnit === "cav") return -1;
    if (dUnit === "cav" && aUnit === "arc") return -1;
    if (dUnit === "arc" && aUnit === "inf") return -1;
    return 0;
  }
  function terrainInfo(cityId) {
    var c = D.CITIES[cityId];
    var t = c && D.CITIES[cityId].terrain;
    return TERRAIN_BATTLE[t] || TERRAIN_BATTLE.plain;
  }
  /* 도시 수비측 주력 병종 (수비 최고 무장의 병종, 없으면 보병) */
  function cityUnit(g, cityId) {
    var c = g.cities[cityId];
    if (!c) return "inf";
    var gens = cityGenerals(g, cityId, c.owner);
    var best = bestGeneral(g, gens, "w");
    return best ? (g.generals[best].unit || unitOfGeneral(g.generals[best])) : "inf";
  }

  /* ---------- 수입/소비 ---------- */
  function monthlyIncome(g, lord) {
    var gold = 0, rice = 0;
    lordCityIds(g, lord).forEach(function (id) {
      var c = g.cities[id];
      var orderF = 0.65 + c.order / 200;             // 치안 60 → 0.95
      gold += c.pop * c.trade * 0.26 * orderF;
      rice += c.pop * c.agro * 0.55 * orderF;
    });
    if (lord === "cao") gold *= 1.10;
    if (lord === "jang") rice *= 1.20;
    return { gold: Math.round(gold), rice: Math.round(rice) };
  }
  function monthlyUpkeep(g, lord) {
    return Math.round(totalTroops(g, lord) * 0.03);
  }
  function troopCap(g, cityId) {
    return Math.round(g.cities[cityId].pop * 1400);
  }

  /* ---------- 게임 생성 ---------- */
  function createGame(lordId, seed) {
    var s = (seed === undefined || seed === null) ? Math.floor(Math.random() * 1e9) : (seed >>> 0);
    var g = {
      version: VERSION,
      seed: s,
      rngState: (s || 1) >>> 0,
      player: lordId,
      year: START_YEAR,
      month: START_MONTH,
      turn: 0,
      gold: LORDS[lordId].gold,
      rice: LORDS[lordId].rice,
      cmd: 4,
      cmdMax: 4,
      reputation: 50,
      cities: {},
      generals: {},
      lords: {},
      log: [],
      stats: { battlesWon: 0, battlesLost: 0, citiesTaken: 0, recruited: 0, duelsWon: 0, months: 0 },
      flags: {},
      battle: null
    };
    CITY_ORDER.forEach(function (id) {
      var c = clone(CITIES[id]);
      if (CITIES[id].owner === "neutral") c.troops = Math.round(c.troops * 0.78);
      delete c.owner;
      c.owner = CITIES[id].owner === lordId ? lordId
        : (CITIES[id].owner === "neutral" ? "neutral" : CITIES[id].owner);
      c.found = {};
      c.garrison = c.troops;
      c.maxTroops = Math.round(c.pop * 1400);
      g.cities[id] = c;
    });
    GENERAL_ORDER.forEach(function (id) {
      var base = GENERALS[id];
      g.generals[id] = {
        id: id, name: base.name, hanja: base.hanja,
        w: base.w, i: base.i, p: base.p, c: base.c, trait: base.trait,
        lord: base.lord, city: base.city, loyalty: base.loyalty,
        lead: !!base.lead, found: 0, wounded: 0
      };
    });
    LORD_ORDER.forEach(function (lid) {
      if (lid === lordId) return;
      g.lords[lid] = {
        id: lid, gold: LORDS[lid].gold, rice: LORDS[lid].rice,
        relation: 40, allyUntil: -1, alive: lordCityIds(g, lid).length > 0, acted: ""
      };
    });
    // 시작 장수 배치 정리: 자기 세력 도시에만
    GENERAL_ORDER.forEach(function (id) {
      var gg = g.generals[id];
      if (gg.lord === "wild") return;
      if (g.cities[gg.city].owner !== gg.lord) {
        var mine = lordCityIds(g, gg.lord);
        if (mine.length) gg.city = mine[0];
      }
    });
    // v4: 병종 기본값을 장수 기록에 함께 저장 (특기 변경 없이 조회할 수 있게)
    GENERAL_ORDER.forEach(function (id) { g.generals[id].unit = unitOfGeneral(g.generals[id]); });
    g.cmdMax = 4 + lordBonusCmd(g);
    g.cmd = g.cmdMax;
    pushLog(g, "194년 1월 — 군웅할거! " + LORDS[lordId].name + " 세력이 깃발을 세웠다.");
    return g;
  }

  function lordBonusCmd(g) {
    var extra = g.player === "cao" ? 1 : 0;
    if (ownCityIds(g).length >= 8) extra += 1;   /* 24거점 중 3분의 1 이상 */
    return extra;
  }

  /* ---------- 기록 ---------- */
  function pushLog(g, text, tone) {
    g.log.unshift({ t: g.year + "년 " + g.month + "월", text: text, tone: tone || "plain" });
    if (g.log.length > 60) g.log.length = 60;
  }

  /* ---------- 커맨드 공통 ---------- */
  function spendCmd(g, n) {
    n = n || 1;
    if (g.cmd < n) return false;
    g.cmd -= n;
    return true;
  }
  function fail(msg) { return { ok: false, msg: msg }; }
  function done(msg, extra) {
    var r = { ok: true, msg: msg };
    if (extra) for (var k in extra) r[k] = extra[k];
    return r;
  }

  /* ---------- 내정 ---------- */
  var DEV = {
    agro: { name: "농업", cost: 80, key: "agro", cap: 100, label: "농업" },
    trade: { name: "상업", cost: 90, key: "trade", cap: 100, label: "상업" },
    order: { name: "치안", cost: 70, key: "order", cap: 100, label: "치안" },
    wall: { name: "성방", cost: 110, key: "wall", cap: 100, label: "성방" }
  };

  function doDevelop(g, cityId, kind, generalId) {
    var c = g.cities[cityId], dev = DEV[kind];
    if (!c || !dev) return fail("알 수 없는 명령입니다.");
    if (c.owner !== g.player) return fail("내 영지가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < dev.cost) return fail("금이 모자랍니다. (필요 " + dev.cost + ")");
    if (c[kind] >= dev.cap) return fail(dev.name + "이(가) 이미 최대입니다.");
    var gens = cityGenerals(g, cityId, g.player);
    if (!gens.length) return fail("이 도시에 명령을 맡길 장수가 없습니다.");
    var gid = (generalId && gens.indexOf(generalId) >= 0) ? generalId : bestGeneral(g, gens, "p");
    var gg = g.generals[gid];
    var stat = kind === "wall" ? (gg.i * 0.6 + gg.p * 0.4) : gg.p;
    var gain = (2.6 + stat / 22) * (0.85 + nextRandom(g) * 0.45);
    if (g.player === "cao") gain *= 1.15;
    if (g.player === "yeopo") gain *= 0.85;
    if (kind === "wall") {
      if (g.player === "pyo") gain *= 1.25;
      else if (g.player === "jang" || g.player === "sun") gain *= 1.15;
      else if (g.player === "gong") gain *= 1.10;
    }
    if (gg.trait === "왕좌" && kind === "order") gain *= 1.25;
    if (gg.trait === "철벽" && kind === "wall") gain *= 1.3;
    gain = Math.max(1, Math.round(gain));
    var before = c[kind];
    c[kind] = clamp(c[kind] + gain, 0, dev.cap);
    gain = c[kind] - before;
    g.gold -= dev.cost;
    spendCmd(g, 1);
    var msg = gg.name + "이(가) " + c.name + " " + dev.name + "에 힘썼습니다. " + dev.name + " +" + gain + " (" + c[kind] + ")";
    pushLog(g, msg, "good");
    return done(msg, { gain: gain, general: gid, value: c[kind] });
  }

  /* ---------- 인재 ---------- */
  function wildInCity(g, cityId) {
    return GENERAL_ORDER.filter(function (id) {
      var gg = g.generals[id];
      return gg.lord === "wild" && gg.city === cityId;
    });
  }
  function reviveWild(g, pct) {
    // 해방된 장수가 다시 재야로 돌아올 확률
    GENERAL_ORDER.forEach(function (id) {
      var gg = g.generals[id];
      if (gg.lord === "free" && nextRandom(g) < (pct || 0.12)) {
        gg.lord = "wild"; gg.found = 0; gg.loyalty = 0;
        gg.city = CITY_ORDER[Math.floor(nextRandom(g) * CITY_ORDER.length)];
      }
    });
  }

  function doSearch(g, cityId) {
    var c = g.cities[cityId];
    if (!c || c.owner !== g.player) return fail("내 영지가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < 200) return fail("금이 모자랍니다. (필요 200)");
    var gens = cityGenerals(g, cityId, g.player);
    if (!gens.length) return fail("이 도시에 나설 장수가 없습니다.");
    var gid = bestGeneral(g, gens, "c");
    var gg = g.generals[gid];
    g.gold -= 200;
    spendCmd(g, 1);
    var pool = wildInCity(g, cityId).filter(function (id) { return !g.generals[id].found; });
    if (!pool.length) {
      var tip = randInt(g, 60, 160);
      g.gold += tip;
      var m0 = gg.name + "이(가) " + c.name + "을 뒤졌지만 새 인재는 없었습니다. (금 " + tip + " 회수)";
      pushLog(g, m0, "plain");
      return done(m0);
    }
    var found = pool[Math.floor(nextRandom(g) * pool.length)];
    g.generals[found].found = 1;
    var m = gg.name + "의 눈에 " + g.generals[found].name + "(" + g.generals[found].hanja + ")이(가) 띄었습니다! 무력 " + g.generals[found].w + " · 지력 " + g.generals[found].i + " · 정치 " + g.generals[found].p;
    pushLog(g, m, "good");
    return done(m, { found: found });
  }

  function recruitChance(g, gid, cityId) {
    var gg = g.generals[gid], c = g.cities[cityId];
    var leaderId = leadGeneral(g, g.player);
    var charm = leaderId ? g.generals[leaderId].c : 70;
    var orderF = (c.order - 50) * 0.25;
    var fame = (c.order - 60) * 0.15;
    var base = 34 + (charm - 60) * 0.75 + orderF + fame;
    if (g.player === "liu") base += 18;
    if (g.player === "won") base += 10;
    if (gg.trait === "반골") base -= 6;
    if (gg.trait === "독단") base -= 4;
    if (gg.trait === "충용") base += 4;
    var lowLoyal = gg.w >= 94 ? -8 : 0;   // 최상급 무장은 쉽게 굽히지 않음
    return clamp(Math.round(base + lowLoyal), 10, 92);
  }

  function doRecruit(g, gid, cityId) {
    var gg = g.generals[gid];
    if (!gg || gg.lord !== "wild") return fail("등용할 수 있는 재야 장수가 아닙니다.");
    if (gg.city !== cityId) return fail("그 장수는 이 도시에 없습니다.");
    if (!gg.found) return fail("먼저 인재를 탐색해 만나야 합니다.");
    if (g.cities[cityId].owner !== g.player) return fail("내 영지가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    spendCmd(g, 1);
    var p = recruitChance(g, gid, cityId);
    var roll = Math.floor(nextRandom(g) * 100) + 1;
    if (roll <= p) {
      gg.lord = g.player;
      gg.city = cityId;
      gg.loyalty = clamp(52 + Math.floor(nextRandom(g) * 22) + (g.player === "liu" ? 10 : 0), 40, 100);
      g.stats.recruited++;
      var m = gg.name + "이(가) " + LORDS[g.player].name + "의 뜻을 받들었습니다! (충성도 " + gg.loyalty + ")";
      pushLog(g, m, "good");
      return done(m, { joined: true });
    }
    gg.found = 1;
    var m2 = gg.name + "이(가) 고개를 저었습니다. \"" + refusal(gg) + "\" (성공률 " + p + "%)";
    pushLog(g, m2, "bad");
    return done(m2, { joined: false });
  }

  function refusal(gg) {
    var lines = [
      "아직 때가 아닙니다.",
      "명공의 뜻은 알겠으나, 이 몸은 들에 묻히겠습니다.",
      "다른 이를 찾아보시오.",
      "천하가 아직 누구의 것인지 알 수 없구려."
    ];
    return lines[gg.name.length % lines.length];
  }

  function doReward(g, gid) {
    var gg = g.generals[gid];
    if (!gg || gg.lord !== g.player) return fail("내 장수가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    var cost = g.player === "liu" ? 70 : g.player === "jang" ? 80 : 100;
    if (g.gold < cost) return fail("금이 모자랍니다. (필요 " + cost + ")");
    if (gg.loyalty >= 100) return fail(gg.name + "의 충성도가 이미 100입니다.");
    g.gold -= cost;
    spendCmd(g, 1);
    var up = 6 + Math.floor(nextRandom(g) * 6) + (g.player === "liu" ? 3 : 0);
    gg.loyalty = clamp(gg.loyalty + up, 0, 100);
    var m = gg.name + "에게 금 " + cost + "을 하사했습니다. 충성도 +" + up + " (" + gg.loyalty + ")";
    pushLog(g, m, "good");
    return done(m, { up: up });
  }

  /* ---------- 군사 ---------- */
  function conscriptFactor(g) {
    return g.player === "won" ? 0.8 : g.player === "ma" ? 0.9 : 1.0;
  }
  function doConscript(g, cityId, amount) {
    var c = g.cities[cityId];
    if (!c || c.owner !== g.player) return fail("내 영지가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    amount = Math.round((amount || 1000) / 100) * 100;
    if (amount < 500) return fail("500명 이상 징병할 수 있습니다.");
    var cap = troopCap(g, cityId);
    if (c.troops >= cap) return fail("이 도시의 병력이 한계입니다. (" + cap + "명)");
    amount = Math.min(amount, cap - c.troops);
    var perK = 100 * conscriptFactor(g);
    var cost = Math.round(amount / 1000 * perK);
    if (g.gold < cost) {
      var afford = Math.floor(g.gold / perK / 100) * 1000;
      if (afford < 500) return fail("금이 모자랍니다. (필요 " + cost + ")");
      amount = Math.min(amount, afford);
      cost = Math.round(amount / 1000 * perK);
    }
    g.gold -= cost;
    spendCmd(g, 1);
    var orderLoss = (g.player === "liu" ? 1 : 2) + (c.order < 40 ? 1 : 0);
    c.order = clamp(c.order - orderLoss, 0, 100);
    c.troops += amount;
    c.morale = clamp(c.morale - 3, 45, 100);
    var m = c.name + "에서 " + amount + "명을 징병했습니다. (금 " + cost + ", 치안 −" + orderLoss + ", 사기 −3)";
    pushLog(g, m, "plain");
    return done(m, { amount: amount, cost: cost });
  }

  function doTrain(g, cityId) {
    var c = g.cities[cityId];
    if (!c || c.owner !== g.player) return fail("내 영지가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    var gens = cityGenerals(g, cityId, g.player);
    if (!gens.length) return fail("훈련을 이끌 장수가 없습니다.");
    var gid = bestGeneral(g, gens, "w");
    var gg = g.generals[gid];
    spendCmd(g, 1);
    var tUp = 4 + Math.round(gg.w / 25);
    var mUp = 3 + Math.round(gg.w / 30);
    if (gg.trait === "노장" || gg.trait === "위진") tUp += 1;
    if (g.player === "sun" || g.player === "gong") { tUp += 1; mUp += 1; }
    c.train = clamp(c.train + tUp, 0, 100);
    c.morale = clamp(c.morale + mUp, 0, 100);
    var m = gg.name + "이(가) " + c.name + "에서 군사를 조련했습니다. 훈련도 +" + tUp + ", 사기 +" + mUp;
    pushLog(g, m, "good");
    return done(m, { tUp: tUp, mUp: mUp });
  }

  /* ---------- 장수 이동 ---------- */
  function doTransfer(g, gid, toCityId) {
    var gg = g.generals[gid];
    if (!gg || gg.lord !== g.player) return fail("내 장수가 아닙니다.");
    if (!g.cities[toCityId] || g.cities[toCityId].owner !== g.player) return fail("내 영지가 아닙니다.");
    if (gg.city === toCityId) return fail("이미 그 도시에 있습니다.");
    if (g.cities[gg.city].adj.indexOf(toCityId) < 0) return fail("인접한 도시로만 이동할 수 있습니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    spendCmd(g, 1);
    var from = g.cities[gg.city];
    gg.city = toCityId;
    var m = gg.name + "이(가) 「" + from.name + "」에서 「" + g.cities[toCityId].name + "」으로 이동했습니다.";
    pushLog(g, m, "plain");
    return done(m);
  }

  /* ---------- 전투 준비 ---------- */
  function armyFromCity(g, cityId, lord, genIds, troops, unit) {
    var c = g.cities[cityId];
    var bestW = 0, bestI = 0, bestWG = null;
    genIds.forEach(function (id) {
      var gg = g.generals[id];
      if (gg.w > bestW) { bestW = gg.w; bestWG = gg; }
      if (gg.i > bestI) bestI = gg.i;
    });
    var extra = Math.max(0, genIds.length - 1) * 0.06;
    var u = validUnit(unit) ? unit : unitOfGeneral(bestWG);
    return {
      lord: lord,
      cityId: cityId,
      troops: troops,
      startTroops: troops,
      morale: c.morale,
      train: c.train,
      wall: 0,
      generals: genIds.slice(),
      bestW: bestW,
      bestI: bestI,
      extra: extra,
      unit: u,
      losses: 0,
      tactic: null
    };
  }

  function doMarch(g, fromId, toId, genIds, troops, unit) {
    var from = g.cities[fromId], to = g.cities[toId];
    if (!from || !to) return fail("도시를 찾을 수 없습니다.");
    if (from.owner !== g.player) return fail("출진할 도시가 내 영지가 아닙니다.");
    if (from.adj.indexOf(toId) < 0) return fail("인접한 도시로만 출진할 수 있습니다.");
    if (to.owner === g.player) return fail("이미 우리 도시입니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    genIds = (genIds || []).filter(function (id) {
      return g.generals[id] && g.generals[id].lord === g.player && g.generals[id].city === fromId;
    });
    if (!genIds.length) return fail("출진할 장수를 고르십시오.");
    if (unit !== undefined && unit !== null && !validUnit(unit)) return fail("알 수 없는 병종입니다.");
    troops = Math.round(troops || 0);
    if (troops > from.troops - 500) troops = from.troops - 500;
    if (troops < 1000) return fail("병력이 부족합니다. (최소 1000, 수비 500은 남겨야 합니다)");
    if (to.owner !== "neutral" && g.lords[to.owner] && g.lords[to.owner].allyUntil > g.turn) {
      return fail(LORDS[to.owner].name + "과(와) 동맹 중입니다. (약속이 끝난 뒤 공격할 수 있습니다)");
    }
    spendCmd(g, 1);
    from.troops -= troops;

    var defGen = cityGenerals(g, toId, to.owner).map(function (id) { return id; });
    var defBestW = 0, defBestI = 0;
    var defBestGen = bestGeneral(g, defGen, "w");
    defGen.forEach(function (id) {
      if (g.generals[id].w > defBestW) defBestW = g.generals[id].w;
      if (g.generals[id].i > defBestI) defBestI = g.generals[id].i;
    });
    if (!defGen.length) { defBestW = 58; defBestI = 45; }   // 수비대장
    var att = armyFromCity(g, fromId, g.player, genIds, troops, unit);
    if (g.player === "ma") att.morale = clamp(att.morale + 4, 10, 100);
    var defTroops = to.troops;
    if (to.owner === "sun" && RIVER_CITIES[toId]) defTroops = Math.round(defTroops * 1.12);
    if (g.player === "sun" && RIVER_CITIES[fromId]) att.troops = Math.round(att.troops * 1.12), att.startTroops = att.troops;
    var def = {
      lord: to.owner, cityId: toId, troops: defTroops, startTroops: defTroops,
      morale: to.morale, train: to.train, wall: to.wall,
      generals: defGen, bestW: defBestW, bestI: defBestI,
      extra: Math.max(0, defGen.length - 1) * 0.06,
      unit: defBestGen ? (g.generals[defBestGen].unit || unitOfGeneral(g.generals[defBestGen])) : "inf",
      losses: 0, tactic: null
    };
    var battle = {
      from: fromId, to: toId,
      att: att, def: def,
      terrain: (D.CITIES[toId] && D.CITIES[toId].terrain) || "plain",
      round: 0, maxRound: 7,
      log: [],
      status: "fighting",
      duelUsed: 0,
      duelCooldown: 0,
      grid: { a: 0, d: 4 },
      aiTacticHistory: []
    };
    var T = TERRAIN_BATTLE[battle.terrain] || TERRAIN_BATTLE.plain;
    blog(g, battle, "「" + from.name + "」에서 " + troops + "명(" + TROOP_TYPES[att.unit].name + ")이 「" + to.name + "」으로 진군합니다.");
    if (defGen.length) {
      var dlead = bestGeneral(g, defGen, "w");
      blog(g, battle, "수비는 " + (dlead ? g.generals[dlead].name : "수비대") + "이(가) 지휘합니다. 성벽 " + to.wall + ", 병력 " + defTroops + " · " + TROOP_TYPES[def.unit].name + " · 지형 " + T.name + ".");
    } else {
      blog(g, battle, "수비대 " + defTroops + "명이 성벽에 올랐습니다. (성벽 " + to.wall + " · " + T.name + ")");
    }
    g.battle = battle;
    applyOpeningVolley(g, battle);
    return done("출진!", { battle: battle });
  }

  /* ---------- v4: 궁병 선제 사격 (전투 시작 전 1회) ---------- */
  function applyOpeningVolley(g, b) {
    var T = TERRAIN_BATTLE[b.terrain] || TERRAIN_BATTLE.plain;
    var opening = { byAtt: 0, byDef: 0 };
    var list = [
      { side: b.def, foe: b.att, key: "byDef", who: "성벽 위 궁병" },
      { side: b.att, foe: b.def, key: "byAtt", who: (b.att.lord === g.player ? "아군" : LORDS[b.att.lord].name + "군") + " 궁병" }
    ];
    list.forEach(function (s) {
      if ((s.side.unit || "inf") !== "arc") return;
      if (s.foe.troops <= 0) return;
      var dmg = Math.round(s.side.troops * 0.035 * (1 + s.side.bestI / 300) * T.arc * (0.85 + nextRandom(g) * 0.3));
      dmg = Math.max(10, dmg);
      s.foe.troops = Math.max(0, s.foe.troops - dmg);
      s.foe.losses += dmg;
      s.foe.morale = clamp(s.foe.morale - 3, 10, 100);
      opening[s.key] = dmg;
      blog(g, b, s.who + " 선제 사격! " + dmg + "명이 쓰러집니다. (지형 " + T.name + " ×" + T.arc + ")");
    });
    if (opening.byAtt || opening.byDef) {
      b.opening = opening;
      checkBattleEnd(g, b);
    }
    return opening;
  }

  function blog(g, b, text) {
    b.log.push(text);
    if (b.log.length > 40) b.log.shift();
  }

  /* ---------- 전술 상성 (v4: 돌격→일제사격→화계→방어→돌격) ---------- */
  var BEATS = { charge: "volley", volley: "fire", fire: "hold", hold: "charge" };
  var TACTIC_MOD = {
    charge: { out: 1.45, inc: 1.20 },
    volley: { out: 1.28, inc: 1.10 },
    fire: { out: 1.00, inc: 0.95 },
    hold: { out: 0.75, inc: 0.75 },
    duel: { out: 0.90, inc: 0.95 }
  };
  var TACTIC_NAME = { charge: "돌격", volley: "일제사격", fire: "화계", hold: "방어", duel: "일기토" };

  function pickAiTactic(g, side, b) {
    var own = side, foe = side === b.att ? b.def : b.att;
    var ratio = own.startTroops ? own.troops / own.startTroops : 1;
    var r = nextRandom(g);
    var arc = (own.unit || "inf") === "arc";
    if (arc && r < 0.30) return "volley";
    if (own.bestI >= 80 && r < 0.34) return "fire";
    if (ratio < 0.55 && r < 0.55) return "hold";
    if (foe.tactic === "hold" && r < 0.6) return "fire";
    if (foe.tactic === "volley" && r < 0.6) return "charge";
    if (foe.tactic === "charge" && r < 0.6) return "hold";
    if (foe.tactic === "fire" && r < 0.6) return arc ? "volley" : "charge";
    if (r < 0.52) return "charge";
    return arc ? "volley" : "hold";
  }

  function damage(g, a, d, aTactic, dTactic, isDefender, terrainId) {
    var m = TACTIC_MOD[aTactic] || TACTIC_MOD.charge;
    var dm = TACTIC_MOD[dTactic] || TACTIC_MOD.charge;
    var T = TERRAIN_BATTLE[terrainId] || TERRAIN_BATTLE.plain;
    var aUnit = a.unit || "inf", dUnit = d.unit || "inf";
    var power = a.troops * 0.11
      * (a.morale / 100)
      * (0.70 + a.train / 200)
      * (1 + (a.bestW - 70) / 260)
      * (1 + a.extra)
      * m.out
      * (0.86 + nextRandom(g) * 0.28);
    if (isDefender) power *= 1.00;                       // 수비 측은 성과 진지에 의지한다
    else power *= 0.94;                                  // 원정군은 보급이 길다
    if (aTactic === "fire") {
      power *= 0.85;
      power += a.troops * 0.012 * (a.bestI / 100);
    }
    /* 전술 상성 */
    power *= (1 + (BEATS[aTactic] === dTactic ? 0.16 : 0) - (BEATS[dTactic] === aTactic ? 0.10 : 0));
    power *= dm.inc;
    /* 병종 상성: 보병 > 기병 > 궁병 > 보병 */
    var ue = unitEdge(aUnit, dUnit);
    if (ue > 0) power *= 1.12;
    else if (ue < 0) power *= 0.90;
    /* 병종 특성 */
    if (aUnit === "inf") {
      if (isDefender) power *= 1.08;                     // 보병: 성채 방어↑
      if (aTactic === "hold") power *= 1.06;
    } else if (aUnit === "cav") {
      if (aTactic === "charge") power *= 1.12 * T.cav;  // 기병: 평지 돌격↑
      if (aTactic === "volley") power *= 0.78;          // 기병은 활을 다루지 못한다
    } else if (aUnit === "arc") {
      if (aTactic === "volley") power *= 1.15;
      if (aTactic === "charge") power *= 0.88;
    }
    /* 지형 보정: 공격측은 수비 성의 지형만큼 불리 */
    if (!isDefender) power *= T.att;
    if (aTactic === "charge") {
      if (a.lord === "yeopo") power *= 1.15;
      else if (a.lord === "ma" || a.lord === "gong") power *= 1.12;
    }
    if (isDefender && a.lord === "pyo") power *= 0.90;       // 유표 수성
    if (d.wall && !isDefender) {
      var wallF = 1 - d.wall / 600;                          // 성벽·성문 이점
      if (aUnit === "arc") wallF = 1 - d.wall / 1200;       // 궁병: 공성 보조(성벽 이점 절반 무시)
      power *= Math.max(0.5, wallF);
    }
    return Math.max(20, Math.round(power));
  }

  function battleRound(g, playerTactic) {
    var b = g.battle;
    if (!b || b.status !== "fighting") return fail("진행 중인 전투가 없습니다.");
    var playerIsAtt = b.att.lord === g.player;
    if (playerTactic === "duel") {
      if (b.duelCooldown > 0) return fail("일기토를 다시 벌이려면 한 합을 더 지나야 합니다.");
      if (!b.att.generals.length || !b.def.generals.length) return fail("일기토를 벌일 장수가 없습니다.");
      var mySide = playerIsAtt ? b.att : b.def;
      var foeSide = playerIsAtt ? b.def : b.att;
      var duel = startDuel(g, mySide, foeSide);
      b.duel = duel;
      return done("일기토!", { duel: duel });
    }
    if (!TACTIC_MOD[playerTactic]) return fail("알 수 없는 전술입니다.");
    var attTactic, defTactic;
    if (playerIsAtt) { attTactic = playerTactic; defTactic = b.def.tactic || pickAiTactic(g, b.def, b); }
    else { defTactic = playerTactic; attTactic = b.att.tactic || pickAiTactic(g, b.att, b); }
    b.att.tactic = attTactic; b.def.tactic = defTactic;
    applyExchange(g, b, attTactic, defTactic);
    return done("교전", { battle: b, last: b.last });
  }

  function applyExchange(g, b, attTactic, defTactic, moraleHit) {
    b.round++;
    var attBefore = b.att.troops, defBefore = b.def.troops;
    var terrain = b.terrain || (D.CITIES[b.to] && D.CITIES[b.to].terrain) || "plain";
    /* 화계는 지력이 낮으면 역풍(실패) 위험 — 리스크/리턴 */
    var fireFail = null;
    if (attTactic === "fire" && b.att.bestI < 60 && nextRandom(g) < (60 - b.att.bestI) / 150) fireFail = "att";
    if (defTactic === "fire" && b.def.bestI < 60 && nextRandom(g) < (60 - b.def.bestI) / 150) fireFail = fireFail === "att" ? "both" : "def";
    var dmgAtt = damage(g, b.att, b.def, attTactic, defTactic, false, terrain);
    var dmgDef = damage(g, b.def, b.att, defTactic, attTactic, true, terrain);
    if (fireFail === "att" || fireFail === "both") dmgAtt = Math.round(dmgAtt * 0.55);
    if (fireFail === "def" || fireFail === "both") dmgDef = Math.round(dmgDef * 0.55);
    /* 회심의 일격: 돌격·일제사격은 낮은 확률로 ×1.45 */
    var critA = false, critD = false;
    if (attTactic === "charge" || attTactic === "volley") { if (nextRandom(g) < 0.09) { critA = true; dmgAtt = Math.round(dmgAtt * 1.45); } }
    if (defTactic === "charge" || defTactic === "volley") { if (nextRandom(g) < 0.09) { critD = true; dmgDef = Math.round(dmgDef * 1.45); } }
    b.att.troops = Math.max(0, b.att.troops - dmgDef);
    b.def.troops = Math.max(0, b.def.troops - dmgAtt);
    b.att.losses += dmgDef; b.def.losses += dmgAtt;
    var beatA = BEATS[attTactic] === defTactic, beatD = BEATS[defTactic] === attTactic;

    if (attTactic === "fire" && b.att.bestI >= 55 && fireFail !== "att" && fireFail !== "both") b.def.morale = clamp(b.def.morale - 9, 10, 100);
    if (defTactic === "fire" && b.def.bestI >= 55 && fireFail !== "def" && fireFail !== "both") b.att.morale = clamp(b.att.morale - 9, 10, 100);
    if (fireFail === "att" || fireFail === "both") b.att.morale = clamp(b.att.morale - 6, 10, 100);
    if (fireFail === "def" || fireFail === "both") b.def.morale = clamp(b.def.morale - 6, 10, 100);
    if (beatA) b.def.morale = clamp(b.def.morale - 4, 10, 100);
    if (beatD) b.att.morale = clamp(b.att.morale - 4, 10, 100);
    if (moraleHit) {
      if (moraleHit.side === "att") b.att.morale = clamp(b.att.morale + moraleHit.delta, 10, 100);
      else b.def.morale = clamp(b.def.morale + moraleHit.delta, 10, 100);
    }
    b.last = {
      round: b.round, attTactic: attTactic, defTactic: defTactic,
      dmgAtt: dmgAtt, dmgDef: dmgDef, beatA: beatA, beatD: beatD,
      critA: critA, critD: critD, fireFail: fireFail,
      terrain: terrain, attUnit: b.att.unit || "inf", defUnit: b.def.unit || "inf",
      attBefore: attBefore, attAfter: b.att.troops, defBefore: defBefore, defAfter: b.def.troops,
      attMorale: b.att.morale, defMorale: b.def.morale
    };
    if (b.duelCooldown > 0) b.duelCooldown--;
    b.grid.a = Math.min(2, b.grid.a + 1);
    b.grid.d = Math.max(2, b.grid.d - 1);
    var line = b.round + "합 — 아군 " + TACTIC_NAME[attTactic] + " / 적 " + TACTIC_NAME[defTactic] +
      " → 적 " + dmgAtt + "명, 아군 " + dmgDef + "명 손실";
    if (critA) line += " · 적 회심의 일격!";
    if (critD) line += " · 아군 회심!";
    if (fireFail === "att" || fireFail === "both") line += " · 아군 화계가 역풍을 맞았습니다.";
    if (fireFail === "def" || fireFail === "both") line += " · 적 화계가 실패했습니다.";
    blog(g, b, line);
    b.att.tactic = attTactic; b.def.tactic = defTactic;
    checkBattleEnd(g, b);
    return b;
  }

  function checkBattleEnd(g, b) {
    var attRatio = b.att.troops / b.att.startTroops;
    var defRatio = b.def.troops / b.def.startTroops;
    if (defRatio <= 0.36 || b.def.troops <= 300) {
      b.status = "attackerWin";
      blog(g, b, "성문이 무너졌습니다. 「" + g.cities[b.to].name + "」 함락!");
    } else if (attRatio <= 0.30 || b.att.troops <= 300) {
      b.status = "defenderWin";
      blog(g, b, "공세가 꺾였습니다. 아군이 퇴각합니다.");
    } else if (b.round >= b.maxRound) {
      b.status = (attRatio > defRatio + 0.10) ? "attackerWin" : "defenderWin";
      blog(g, b, b.status === "attackerWin" ? "해가 질 무렵 성벽이 열렸습니다." : "밤이 와서 군을 물렸습니다.");
    }
  }

  /* ---------- 일기토 ---------- */
  function startDuel(g, mySide, foeSide) {
    var myGen = bestGeneral(g, mySide.generals, "w") || mySide.generals[0];
    var foeGen = bestGeneral(g, foeSide.generals, "w") || foeSide.generals[0];
    g.battle.duelCooldown = 2;
    g.battle.duelUsed++;
    return {
      myGen: myGen, foeGen: foeGen,
      mySide: mySide === g.battle.att ? "att" : "def",
      foeSide: mySide === g.battle.att ? "def" : "att",
      round: 0, myWins: 0, foeWins: 0, history: [], status: "fighting"
    };
  }

  function duelExchange(g, move) {
    var b = g.battle;
    if (!b || !b.duel) return fail("일기토가 없습니다.");
    var d = b.duel;
    var foeMove = aiDuelMove(g, d);
    var me = g.generals[d.myGen], foe = g.generals[d.foeGen];
    var res;
    if (move === foeMove) res = "draw";
    else if (D.DUEL_MOVES[move].beats === foeMove) res = "win";
    else res = "lose";
    if (res === "draw") {
      var myEdge = me.w + (me.lord === "yeopo" ? 8 : 0) - foe.w;
      if (myEdge >= 12 && nextRandom(g) < 0.5) res = "win";
      else if (myEdge <= -12 && nextRandom(g) < 0.5) res = "lose";
    }
    d.round++;
    if (res === "win") d.myWins++; else if (res === "lose") d.foeWins++;
    var mv = { strike: "필살", guard: "방어", feint: "견제" };
    var text = res === "win" ? me.name + "의 일격이 " + foe.name + "을(를) 밀어냈습니다!"
      : res === "lose" ? foe.name + "의 기세에 " + me.name + "이(가) 물러섰습니다."
        : me.name + "과 " + foe.name + "의 병기가 부딪혀 불꽃이 튀었습니다.";
    text = "[" + mv[move] + " vs " + mv[foeMove] + "] " + text;
    d.history.push({ text: text, res: res, me: mv[move], foe: mv[foeMove], meMove: move, foeMove: foeMove });
    if (d.myWins >= 2 || d.foeWins >= 2 || d.round >= 3) {
      d.status = d.myWins > d.foeWins ? "win" : (d.foeWins > d.myWins ? "lose" : "draw");
    }
    return done(text, { duel: d, res: res });
  }

  function aiDuelMove(g, d) {
    var me = g.generals[d.foeGen];
    var r = nextRandom(g);
    if (d.round === 0) return r < 0.45 ? "strike" : (r < 0.75 ? "guard" : "feint");
    var last = d.history.length ? d.history[d.history.length - 1].me : null;
    if (r < 0.4) return "strike";
    if (r < 0.75) return "guard";
    return "feint";
  }

  function applyDuelResult(g) {
    var b = g.battle, d = b.duel;
    if (!d || d.status === "fighting") return fail("아직 일기토가 끝나지 않았습니다.");
    var mySide = d.mySide === "att" ? b.att : b.def;
    var foeSide = d.mySide === "att" ? b.def : b.att;
    var delta = 0;
    if (d.status === "win") {
      delta = 22;
      g.generals[d.foeGen].wounded = 2;
      if (mySide.lord === g.player) g.stats.duelsWon++;
      blog(g, b, "일기토 승리! " + g.generals[d.myGen].name + "의 이름이 전장에 울립니다. 적 사기 −22");
    } else if (d.status === "lose") {
      delta = -18;
      g.generals[d.myGen].wounded = 2;
      blog(g, b, "일기토 패배… " + g.generals[d.foeGen].name + "의 기세에 아군 사기가 흔들립니다. 사기 −18");
    } else {
      delta = -6;
      blog(g, b, "일기토는 무승부. 양군이 숨을 고릅니다. 사기 −6");
    }
    if (d.status === "win") foeSide.morale = clamp(foeSide.morale - delta, 10, 100), mySide.morale = clamp(mySide.morale + 8, 10, 100);
    else mySide.morale = clamp(mySide.morale + delta, 10, 100);
    b.round++;
    if (b.duelCooldown > 0) b.duelCooldown--;
    var keep = d;
    b.duel = null;
    checkBattleEnd(g, b);
    return done("일기토 종료", { duelResult: keep, battle: b });
  }

  /* ---------- 전투 정산 ---------- */
  function finishBattle(g) {
    var b = g.battle;
    if (!b) return fail("전투가 없습니다.");
    if (b.status === "fighting") return fail("전투가 아직 끝나지 않았습니다.");
    var to = g.cities[b.to], from = g.cities[b.from];
    var playerAtt = b.att.lord === g.player;
    var result = { winner: b.status === "attackerWin" ? b.att.lord : b.def.lord, captured: false, captives: [], lines: [] };

    b.att.generals.forEach(function (id) { if (g.generals[id]) g.generals[id].city = b.from; });

    if (b.status === "attackerWin") {
      var oldOwner = to.owner;
      var defGens = cityGenerals(g, b.to, oldOwner);
      to.owner = b.att.lord;
      to.troops = Math.max(400, b.att.troops);
      to.morale = clamp(b.att.morale - 5, 20, 100);
      to.train = clamp(b.att.train, 0, 100);
      to.order = clamp(to.order - 12, 0, 100);
      to.wall = clamp(to.wall - 18, 0, 100);
      to.found = {};
      b.att.generals.forEach(function (id) { g.generals[id].city = b.to; });
      var plunderGold = Math.round(to.pop * 6 + nextRandom(g) * 200);
      var plunderRice = Math.round(to.agro * 8 + nextRandom(g) * 300);
      if (b.att.lord === g.player) {
        g.gold += plunderGold; g.rice += plunderRice;
        g.stats.citiesTaken++; g.stats.battlesWon++;
        result.lines.push("금 " + plunderGold + " · 쌀 " + plunderRice + "을 거두었습니다.");
      } else if (oldOwner === g.player) {
        g.stats.battlesLost++;
      } else if (b.att.lord === g.player) {
        g.stats.battlesWon++;
      }
      result.captured = true;
      result.lines.push("「" + to.name + "」이(가) " + LORDS[b.att.lord].name + "의 손에 들어갔습니다.");
      // 포로
      defGens.forEach(function (id) {
        var gg = g.generals[id];
        var other = lordCityIds(g, oldOwner).filter(function (cid) { return cid !== b.to; });
        var escapeChance = gg.lead ? 1 : 0.72;
        if (other.length && nextRandom(g) < escapeChance) {
          gg.city = other[Math.floor(nextRandom(g) * other.length)];
          result.lines.push(gg.name + "은(는) 「" + g.cities[gg.city].name + "」으로 달아났습니다.");
        } else {
          result.captives.push(id);
        }
      });
      pushLog(g, LORDS[b.att.lord].name + "이(가) 「" + to.name + "」을 점령했습니다.", b.att.lord === g.player ? "good" : "bad");
    } else {
      // 공격 실패
      from.troops += Math.max(0, b.att.troops);
      to.troops = Math.max(200, b.def.troops);
      to.morale = clamp(b.def.morale, 20, 100);
      b.att.generals.forEach(function (id) { g.generals[id].city = b.from; });
      if (b.att.lord === g.player) g.stats.battlesLost++;
      result.lines.push("공격이 실패했습니다. 남은 병력 " + Math.max(0, b.att.troops) + "명이 「" + from.name + "」으로 돌아왔습니다.");
      pushLog(g, LORDS[b.att.lord].name + "의 「" + to.name + "」 공격이 실패했습니다.", b.att.lord === g.player ? "bad" : "good");
    }
    // 장수 부상 회복 카운트
    GENERAL_ORDER.forEach(function (id) { var gg = g.generals[id]; if (gg.wounded > 0) gg.wounded--; });

    if (b.att.lord !== g.player) {
      // AI가 이긴 전투: 포로는 그 자리에서 정리한다 (플레이어 장수 포함)
      result.captives = result.captives.filter(function (id) { return g.generals[id]; });
      result.captives.forEach(function (id) {
        var gg = g.generals[id];
        if (gg.lord === "wild") return;
        if (nextRandom(g) < 0.45) {
          gg.lord = b.att.lord; gg.loyalty = 55; gg.city = b.to;
          result.lines.push(gg.name + "이(가) " + LORDS[b.att.lord].name + "에게 항복했습니다.");
        } else {
          gg.lord = "free"; gg.city = "";
          result.lines.push(gg.name + "은(는) 홀로 길을 떠났습니다.");
        }
      });
      result.captives = [];
    }
    g.battle = null;
    g.flags.lastBattle = result;
    reviveWild(g, 0.14);
    checkLordsAlive(g);
    g.flags.ending = checkEnding(g);
    return done("전투 정산", { result: result });
  }

  function handleCaptive(g, gid, choice) {
    var gg = g.generals[gid];
    if (!gg) return fail("장수가 없습니다.");
    if (choice === "join") {
      gg.lord = g.player;
      gg.loyalty = clamp(42 + Math.floor(nextRandom(g) * 20) + (g.player === "liu" ? 8 : 0), 30, 100);
      if (ownCityIds(g).indexOf(gg.city) < 0) gg.city = ownCityIds(g)[0] || CITY_ORDER[0];
      g.stats.recruited++;
      pushLog(g, "포로 " + gg.name + "이(가) 항복해 우리 군에 들었습니다.", "good");
      return done(gg.name + "이(가) 항복했습니다. (충성도 " + gg.loyalty + ")");
    }
    gg.lord = "free"; gg.city = "";
    pushLog(g, "포로 " + gg.name + "을(를) 놓아주었습니다.", "plain");
    return done(gg.name + "을(를) 놓아주었습니다.");
  }

  function checkLordsAlive(g) {
    LORD_ORDER.forEach(function (lid) {
      if (lid === g.player) return;
      if (!g.lords[lid]) return;
      g.lords[lid].alive = lordCityIds(g, lid).length > 0;
    });
  }

  /* ---------- 예약된 침공 처리 ---------- */
  function nextAttack(g) {
    var results = g.flags.attackResults || [];
    g.flags.attackResults = results;
    var guard = 0;
    while (guard++ < 8) {
      var list = g.pendingAttacks || [];
      if (!list.length) {
        g.flags.monthPending = false;
        g.flags.attackResults = [];
        g.flags.ending = checkEnding(g);
        return done("이번 달 적의 움직임이 끝났습니다.", { done: true, results: results });
      }
      var a = list.shift();
      g.pendingAttacks = list;
      var to = g.cities[a.to], from = g.cities[a.from];
      if (from.owner !== a.lord || to.owner === a.lord) continue;      // 이미 상황이 바뀐 계획
      if (!cityGenerals(g, a.from, a.lord).length) continue;
      if (to.owner === g.player) {
        var made = startDefenseBattle(g, a);
        if (made.ok) return done("적의 침공!", { battle: made.battle, defense: true });
        continue;
      }
      var r = autoBattle(g, a.lord, a.from, a.to, a.generals, a.troops);
      var line = LORDS[a.lord].name + "군 " + a.troops + "명이 「" + to.name + "」" +
        (r.ok && r.result && r.result.captured ? "을 함락했습니다." : "을 공격했으나 막혔습니다.");
      results.push(line);
      pushLog(g, line, "plain");
    }
    g.flags.monthPending = false;
    return done("적의 움직임이 끝났습니다.", { done: true, results: results });
  }

  function startDefenseBattle(g, a) {
    var to = g.cities[a.to], from = g.cities[a.from];
    if (to.owner !== g.player) return fail("이미 우리 도시가 아닙니다.");
    var troops = Math.min(a.troops, Math.max(0, from.troops - 200));
    if (troops < 500) return fail("적이 군을 물렸습니다.");
    from.troops -= troops;
    var genIds = a.generals.filter(function (id) {
      return g.generals[id] && g.generals[id].lord === a.lord && g.generals[id].city === a.from;
    });
    var attLead = bestGeneral(g, genIds, "w");
    var att = {
      lord: a.lord, cityId: a.from, troops: troops, startTroops: troops,
      morale: from.morale, train: from.train, wall: 0, generals: genIds,
      bestW: bestStat(g, genIds, "w"), bestI: bestStat(g, genIds, "i"),
      extra: Math.max(0, genIds.length - 1) * 0.06,
      unit: attLead ? (g.generals[attLead].unit || unitOfGeneral(g.generals[attLead])) : "inf",
      losses: 0, tactic: null
    };
    var defGens = cityGenerals(g, a.to, g.player);
    var defLead = bestGeneral(g, defGens, "w");
    var defTroops = to.troops;
    if (g.player === "sun" && RIVER_CITIES[a.to]) defTroops = Math.round(defTroops * 1.12);
    var def = {
      lord: g.player, cityId: a.to, troops: defTroops, startTroops: defTroops,
      morale: to.morale, train: to.train, wall: to.wall, generals: defGens,
      bestW: defGens.length ? bestStat(g, defGens, "w") : 58,
      bestI: defGens.length ? bestStat(g, defGens, "i") : 45,
      extra: Math.max(0, defGens.length - 1) * 0.06,
      unit: defLead ? (g.generals[defLead].unit || unitOfGeneral(g.generals[defLead])) : "inf",
      losses: 0, tactic: null
    };
    var battle = {
      from: a.from, to: a.to, att: att, def: def,
      terrain: (D.CITIES[a.to] && D.CITIES[a.to].terrain) || "plain",
      round: 0, maxRound: 7, log: [], status: "fighting",
      duelUsed: 0, duelCooldown: 0, grid: { a: 0, d: 4 }, defense: true
    };
    blog(g, battle, "적장 " + LORDS[a.lord].name + "군 " + troops + "명(" + TROOP_TYPES[att.unit].name + ")이 「" + to.name + "」 성 아래에 당도했습니다!");
    blog(g, battle, "성벽 " + to.wall + " · 수비 " + defTroops + "명(" + TROOP_TYPES[def.unit].name + ") · 지형 " + (TERRAIN_BATTLE[battle.terrain] || TERRAIN_BATTLE.plain).name + ". 막아내십시오.");
    g.battle = battle;
    applyOpeningVolley(g, battle);
    return done("수비 전투", { battle: battle });
  }

  /* ---------- AI 전투 (자동) ---------- */
  function autoBattle(g, attLord, fromId, toId, genIds, troops) {
    var from = g.cities[fromId], to = g.cities[toId];
    from.troops -= troops;
    var attLead = bestGeneral(g, genIds, "w");
    var att = {
      lord: attLord, cityId: fromId, troops: troops, startTroops: troops,
      morale: from.morale, train: from.train, wall: 0, generals: genIds,
      bestW: bestStat(g, genIds, "w"), bestI: bestStat(g, genIds, "i"),
      extra: Math.max(0, genIds.length - 1) * 0.06,
      unit: attLead ? (g.generals[attLead].unit || unitOfGeneral(g.generals[attLead])) : "inf",
      losses: 0, tactic: null
    };
    var defGens = cityGenerals(g, toId, to.owner);
    var defLead = bestGeneral(g, defGens, "w");
    var defTroops = to.troops;
    if (to.owner === "sun" && RIVER_CITIES[toId]) defTroops = Math.round(defTroops * 1.12);
    var def = {
      lord: to.owner, cityId: toId, troops: defTroops, startTroops: defTroops,
      morale: to.morale, train: to.train, wall: to.wall, generals: defGens,
      bestW: defGens.length ? bestStat(g, defGens, "w") : 58,
      bestI: defGens.length ? bestStat(g, defGens, "i") : 45,
      extra: Math.max(0, defGens.length - 1) * 0.06,
      unit: defLead ? (g.generals[defLead].unit || unitOfGeneral(g.generals[defLead])) : "inf",
      losses: 0, tactic: null
    };
    var b = {
      from: fromId, to: toId, att: att, def: def,
      terrain: (D.CITIES[toId] && D.CITIES[toId].terrain) || "plain",
      round: 0, maxRound: 7,
      log: [], status: "fighting", duelUsed: 0, duelCooldown: 0, grid: { a: 0, d: 4 }, ai: true
    };
    applyOpeningVolley(g, b);
    var guard = 0;
    while (b.status === "fighting" && guard++ < 20) {
      var at = pickAiTactic(g, b.att, b);
      var dt = pickAiTactic(g, b.def, b);
      applyExchange(g, b, at, dt);
    }
    var prev = g.battle;
    g.battle = b;
    var r = finishBattle(g);
    g.battle = prev;
    return r;
  }

  function bestStat(g, ids, stat) {
    var v = 0;
    (ids || []).forEach(function (id) { if (g.generals[id] && g.generals[id][stat] > v) v = g.generals[id][stat]; });
    return v;
  }

  /* ---------- 외교 ---------- */
  function reputationOf(g) { return g.reputation === undefined ? 50 : g.reputation; }

  function doAlly(g, lordId) {
    var L = g.lords[lordId];
    if (!L || !L.alive) return fail("그 세력은 이미 사라졌습니다.");
    if (L.allyUntil > g.turn) return fail("이미 동맹 중입니다. (" + (L.allyUntil - g.turn) + "개월 남음)");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < 800) return fail("금이 모자랍니다. (필요 800)");
    g.gold -= 800;
    spendCmd(g, 1);
    var lid0 = leadGeneral(g, g.player);
    var p = 30 + L.relation * 0.45 + (lid0 ? g.generals[lid0].c * 0.15 : 0) + (reputationOf(g) - 50) * 0.30;
    var roll = nextRandom(g) * 100;
    if (roll < p) {
      L.allyUntil = g.turn + 12;
      L.relation = clamp(L.relation + 12, 0, 100);
      var m = LORDS[lordId].name + "과(와) 12개월 동맹을 맺었습니다.";
      pushLog(g, m, "good");
      return done(m, { allied: true });
    }
    L.relation = clamp(L.relation + 4, 0, 100);
    var m2 = LORDS[lordId].name + "이(가) 사신을 돌려보냈습니다. (관계 +4)";
    pushLog(g, m2, "bad");
    return done(m2, { allied: false });
  }

  function doGift(g, lordId) {
    var L = g.lords[lordId];
    if (!L || !L.alive) return fail("그 세력은 이미 사라졌습니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < 300) return fail("금이 모자랍니다. (필요 300)");
    g.gold -= 300;
    spendCmd(g, 1);
    var up = 8 + Math.floor(nextRandom(g) * 8);
    L.relation = clamp(L.relation + up, 0, 100);
    if (L.allyUntil > g.turn) L.allyUntil += 1;
    var m = LORDS[lordId].name + "에게 사신과 예물을 보냈습니다. 관계 +" + up + " (" + L.relation + ")";
    pushLog(g, m, "good");
    return done(m, { up: up });
  }

  /* ---------- v4: 동맹 파기 (평판 페널티) ---------- */
  function doBreakAlly(g, lordId) {
    var L = g.lords[lordId];
    if (!L || !L.alive) return fail("그 세력은 이미 사라졌습니다.");
    if (!(L.allyUntil > g.turn)) return fail("동맹 중인 세력이 아닙니다.");
    L.allyUntil = -1;
    L.relation = clamp(L.relation - 30, 0, 100);
    var repLoss = 15;
    g.reputation = clamp(reputationOf(g) - repLoss, 0, 100);
    LORD_ORDER.forEach(function (oid) {
      if (oid === g.player || oid === lordId) return;
      var O = g.lords[oid];
      if (O && O.alive) O.relation = clamp(O.relation - 10, 0, 100);
    });
    var msg = LORDS[lordId].name + "과(와)의 동맹을 파기했습니다. 평판 −" + repLoss + " (평판 " + g.reputation + ") · 다른 군주들의 관계도 흔들립니다.";
    pushLog(g, msg, "bad");
    return done(msg, { reputation: g.reputation, repLoss: repLoss });
  }

  /* ---------- v4: 동맹국 원군 요청 ---------- */
  function reinforceChance(g, lordId) {
    var L = g.lords[lordId];
    if (!L) return 0;
    return clamp(Math.round(45 + L.relation * 0.4 + (reputationOf(g) - 50) * 0.3), 15, 95);
  }
  function doRequestReinforce(g, lordId, cityId) {
    var L = g.lords[lordId], c = g.cities[cityId];
    if (!L || !L.alive) return fail("그 세력은 이미 사라졌습니다.");
    if (!(L.allyUntil > g.turn)) return fail("동맹 중인 세력에게만 원군을 요청할 수 있습니다.");
    if (!c || c.owner !== g.player) return fail("내 영지가 아닙니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < 400) return fail("금이 모자랍니다. (필요 400)");
    var allyCities = lordCityIds(g, lordId).filter(function (id) { return g.cities[id].troops > 800; });
    if (!allyCities.length) return fail("동맹군이 보낼 병력이 없습니다.");
    g.gold -= 400;
    spendCmd(g, 1);
    var chance = reinforceChance(g, lordId);
    if (nextRandom(g) * 100 < chance) {
      allyCities.sort(function (a, b) { return g.cities[b].troops - g.cities[a].troops; });
      var src = allyCities[0];
      var send = Math.min(3000, Math.floor((g.cities[src].troops - 500) * 0.3));
      if (send < 300) send = Math.min(300, g.cities[src].troops);
      g.cities[src].troops -= send;
      var room = Math.max(0, troopCap(g, cityId) - c.troops);
      send = Math.min(send, room);
      c.troops += send;
      var msg = "원군 도착! " + LORDS[lordId].name + "군 " + send + "명이 「" + c.name + "」에 합류했습니다. (성공률 " + chance + "%)";
      pushLog(g, msg, "good");
      return done(msg, { success: true, sent: send, from: src, chance: chance });
    }
    var fm = LORDS[lordId].name + "이(가) \"군세가 여의치 않다\"며 원군을 보내지 못했습니다. (성공률 " + chance + "%)";
    pushLog(g, fm, "bad");
    return done(fm, { success: false, sent: 0, chance: chance });
  }

  /* ---------- v4: 공동 공격 제안 ---------- */
  function jointChance(g, lordId) {
    var L = g.lords[lordId];
    if (!L) return 0;
    return clamp(Math.round(40 + L.relation * 0.5 + (reputationOf(g) - 50) * 0.2), 15, 95);
  }
  function jointTargets(g, lordId) {
    var L = g.lords[lordId];
    if (!L || !L.alive) return [];
    var out = [];
    lordCityIds(g, lordId).forEach(function (cid) {
      if (g.cities[cid].troops < 1500) return;
      D.CITIES[cid].adj.forEach(function (tid) {
        var t = g.cities[tid];
        if (t.owner === lordId || t.owner === g.player) return;
        if (t.owner !== "neutral" && g.lords[t.owner] && g.lords[t.owner].allyUntil > g.turn) return;
        if (out.indexOf(tid) < 0) out.push(tid);
      });
    });
    return out;
  }
  function doJointAttack(g, lordId, toCityId) {
    var L = g.lords[lordId], to = g.cities[toCityId];
    if (!L || !L.alive) return fail("그 세력은 이미 사라졌습니다.");
    if (!(L.allyUntil > g.turn)) return fail("동맹 중인 세력에게만 공동 공격을 제안할 수 있습니다.");
    if (!to) return fail("도시를 찾을 수 없습니다.");
    if (to.owner === g.player) return fail("우리 영지입니다.");
    if (to.owner === lordId) return fail("이미 동맹군의 영지입니다.");
    if (to.owner !== "neutral" && g.lords[to.owner] && g.lords[to.owner].allyUntil > g.turn) return fail("동맹군과 이미 동맹인 세력입니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < 300) return fail("금이 모자랍니다. (필요 300)");
    var cands = lordCityIds(g, lordId).filter(function (cid) { return D.CITIES[cid].adj.indexOf(toCityId) >= 0 && g.cities[cid].troops >= 1200; })
      .sort(function (a, b) { return g.cities[b].troops - g.cities[a].troops; });
    if (!cands.length) return fail("동맹군이 「" + to.name + "」과(와) 도로로 이어져 있지 않거나 병력이 부족합니다.");
    g.gold -= 300;
    spendCmd(g, 1);
    var chance = jointChance(g, lordId);
    if (nextRandom(g) * 100 < chance) {
      var from = cands[0];
      var troops = Math.floor((g.cities[from].troops - 400) * 0.55);
      var genIds = cityGenerals(g, from, lordId).slice(0, 3);
      g.pendingAttacks = g.pendingAttacks || [];
      g.pendingAttacks.push({ lord: lordId, from: from, to: toCityId, troops: troops, generals: genIds, joint: true });
      g.flags.monthPending = true;
      var msg = "공동 공격 성사! " + LORDS[lordId].name + "군이 「" + to.name + "」으로 출진할 준비를 마쳤습니다. (다음 달에 공격)";
      pushLog(g, msg, "good");
      return done(msg, { accepted: true, from: from, troops: troops, chance: chance });
    }
    var fm = LORDS[lordId].name + "이(가) 공동 공격 제안을 거절했습니다. (성공률 " + chance + "%)";
    pushLog(g, fm, "bad");
    return done(fm, { accepted: false, chance: chance });
  }

  /* ---------- v4: 계략 (화계 · 이간 · 유언비어) ---------- */
  function schemeTargets(g) {
    var out = [];
    ownCityIds(g).forEach(function (cid) {
      D.CITIES[cid].adj.forEach(function (tid) {
        var c = g.cities[tid];
        if (c.owner === g.player) return;
        if (out.indexOf(tid) < 0) out.push(tid);
      });
    });
    return out;
  }
  /* 대상 성과 도로로 이어진 우리 도시에 있는 장수들 */
  function schemeGenerals(g, cityId) {
    var out = [];
    ownCityIds(g).forEach(function (cid) {
      if (D.CITIES[cid].adj.indexOf(cityId) < 0) return;
      cityGenerals(g, cid, g.player).forEach(function (gid) { if (out.indexOf(gid) < 0) out.push(gid); });
    });
    return out;
  }
  function schemeChance(g, kind, cityId, gid) {
    var S = SCHEMES[kind], gg = g.generals[gid], c = g.cities[cityId];
    if (!S || !gg || !c) return 0;
    var stat = kind === "rumor" ? (gg.i * 0.6 + gg.c * 0.4) : gg.i;
    var defGens = cityGenerals(g, cityId, c.owner);
    var defI = 45;
    defGens.forEach(function (id) { if (g.generals[id].i > defI) defI = g.generals[id].i; });
    var base = 30 + (stat - 55) * 0.95 - (defI - 50) * 0.35 + (c.owner === "neutral" ? 8 : 0);
    if ((gg.trait === "화계" || gg.trait === "화공") && kind === "fire") base += 10;
    if ((gg.trait === "기책" || gg.trait === "독계" || gg.trait === "신기" || gg.trait === "모사") && kind !== "fire") base += 6;
    if ((gg.trait === "변설" || gg.trait === "사신") && kind === "rumor") base += 8;
    return clamp(Math.round(base), 10, 93);
  }
  function doScheme(g, kind, cityId, gid) {
    var S = SCHEMES[kind], c = g.cities[cityId], gg = g.generals[gid];
    if (!S) return fail("알 수 없는 계략입니다.");
    if (!c) return fail("도시를 찾을 수 없습니다.");
    if (c.owner === g.player) return fail("내 영지에는 계략을 쓸 수 없습니다.");
    if (!gg || gg.lord !== g.player) return fail("내 장수가 아닙니다.");
    if (D.CITIES[gg.city].adj.indexOf(cityId) < 0) return fail("계략은 도로로 이어진 적 성에만 쓸 수 있습니다.");
    if (g.cmd < 1) return fail("이번 달 명령을 모두 썼습니다.");
    if (g.gold < S.cost) return fail("금이 모자랍니다. (필요 " + S.cost + ")");
    var chance = schemeChance(g, kind, cityId, gid);
    g.gold -= S.cost;
    spendCmd(g, 1);
    var roll = Math.floor(nextRandom(g) * 100) + 1;
    var ok = roll <= chance;
    var eff = { kind: kind, city: cityId, success: ok, chance: chance };
    if (!ok) {
      c.order = clamp(c.order + 1, 0, 100);
      var fm = gg.name + "의 " + S.name + "이(가) 적에게 발각되었습니다. (성공률 " + chance + "%, 금 " + S.cost + " 손실)";
      pushLog(g, fm, "bad");
      return done(fm, { success: false, chance: chance, effects: eff });
    }
    var msg = "";
    if (kind === "fire") {
      var loss = Math.round(120 + gg.i * 2.2 + nextRandom(g) * 120);
      loss = Math.min(loss, Math.max(0, c.troops - 200));
      var wallLoss = Math.round(4 + gg.i * 0.08);
      c.troops -= loss;
      c.morale = clamp(c.morale - 12, 10, 100);
      c.order = clamp(c.order - 5, 0, 100);
      c.wall = clamp(c.wall - wallLoss, 0, 100);
      var riceLoss = 0;
      if (g.lords[c.owner]) { riceLoss = Math.min(g.lords[c.owner].rice, Math.round(300 + gg.i * 3)); g.lords[c.owner].rice -= riceLoss; }
      eff.troops = loss; eff.wall = wallLoss; eff.rice = riceLoss;
      msg = gg.name + "의 화계 성공! 「" + c.name + "」에 불길이 번졌습니다. 적 병력 −" + loss + " · 사기 −12 · 성벽 −" + wallLoss + (riceLoss ? " · 군량 −" + riceLoss : "");
    } else if (kind === "alien") {
      var gens = cityGenerals(g, cityId, c.owner).filter(function (id) { return !g.generals[id].lead; });
      gens.sort(function (a, b2) { return g.generals[a].loyalty - g.generals[b2].loyalty; });
      var targets = gens.slice(0, 2);
      var drop = 0, defected = null;
      targets.forEach(function (id) {
        var e = g.generals[id];
        var d = Math.round(8 + gg.i * 0.14 + nextRandom(g) * 6);
        e.loyalty = clamp(e.loyalty - d, 5, 100);
        if (d > drop) drop = d;
        if (e.loyalty <= 25 && !defected && nextRandom(g) < 0.5) defected = id;
      });
      if (c.owner !== "neutral") c.order = clamp(c.order - 6, 0, 100);
      if (defected) {
        var dgg = g.generals[defected];
        dgg.lord = "free"; dgg.city = ""; dgg.loyalty = 0;
        eff.defected = defected;
        msg = gg.name + "의 이간 성공! 「" + c.name + "」의 " + dgg.name + "이(가) 충성도가 바닥나 군을 등졌습니다.";
      } else if (targets.length) {
        msg = gg.name + "의 이간 성공! 「" + c.name + "」의 " + g.generals[targets[0]].name + " 등 충성도가 흔들립니다. (충성 −" + drop + ")";
      } else {
        c.order = clamp(c.order - 8, 0, 100);
        msg = gg.name + "의 이간 성공! 「" + c.name + "」 수비대의 사기가 흔들립니다. 치안 −8";
      }
      eff.loyalty = drop;
    } else if (kind === "rumor") {
      var oLoss = Math.round(10 + gg.i * 0.06 + nextRandom(g) * 5);
      var mLoss = Math.round(8 + gg.c * 0.08 + nextRandom(g) * 4);
      c.order = clamp(c.order - oLoss, 0, 100);
      c.morale = clamp(c.morale - mLoss, 10, 100);
      var deserters = 0;
      if (c.order < 25) { deserters = Math.round(c.troops * 0.05); c.troops = Math.max(200, c.troops - deserters); }
      eff.order = oLoss; eff.morale = mLoss; eff.deserters = deserters;
      msg = gg.name + "의 유언비어 성공! 「" + c.name + "」의 민심이 흉흉해졌습니다. 치안 −" + oLoss + " · 사기 −" + mLoss + (deserters ? " · 탈영 " + deserters + "명" : "");
    }
    pushLog(g, msg, "good");
    return done(msg, { success: true, chance: chance, effects: eff });
  }

  /* ---------- 월간 처리 ---------- */
  function advanceMonth(g) {
    if (g.battle) return fail("전투가 끝나지 않았습니다.");
    g.turn++;
    g.stats.months++;
    g.month++;
    if (g.month > 12) { g.month = 1; g.year++; }

    var report = { income: null, upkeep: 0, events: [], ai: [], lines: [] };

    // 수입
    var inc = monthlyIncome(g, g.player);
    g.gold += inc.gold;
    g.rice += inc.rice;
    var upkeep = monthlyUpkeep(g, g.player);
    g.rice -= upkeep;
    report.income = inc; report.upkeep = upkeep;
    report.lines.push("금 +" + inc.gold + " · 쌀 +" + inc.rice + " (군량 −" + upkeep + ")");
    if (g.rice < 0) {
      g.rice = 0;
      var starve = Math.round(totalTroops(g, g.player) * 0.08);
      ownCityIds(g).forEach(function (id) {
        var c = g.cities[id];
        c.troops = Math.max(200, c.troops - Math.round(starve / ownCityIds(g).length));
        c.morale = clamp(c.morale - 6, 10, 100);
      });
      report.lines.push("군량이 바닥나 병력 " + starve + "명이 탈영했습니다.");
      pushLog(g, "군량 부족! 병사들이 탈영했습니다.", "bad");
    }
    // 치안·사기 자연 회복
    ownCityIds(g).forEach(function (id) {
      var c = g.cities[id];
      c.order = clamp(c.order + (c.order < 50 ? 2 : 1), 0, 100);
      if (c.morale < 78) c.morale = clamp(c.morale + 4, 0, 100);
    });

    // AI 세력 성장
    LORD_ORDER.forEach(function (lid) {
      if (lid === g.player) return;
      var L = g.lords[lid];
      if (!L || !L.alive) return;
      var aiInc = monthlyIncome(g, lid);
      L.gold += aiInc.gold;
      L.rice += aiInc.rice - monthlyUpkeep(g, lid);
      if (L.rice < 0) {
        L.rice = 0;
        lordCityIds(g, lid).forEach(function (id) {
          var c = g.cities[id];
          c.troops = Math.max(300, Math.round(c.troops * 0.94));
        });
      }
      var act = aiAct(g, lid, L);
      if (act) report.ai.push(act);
    });

    // 이벤트
    var ev = rollEvent(g);
    if (ev) { report.events.push(ev); }

    // 명령 회복
    g.cmdMax = 4 + lordBonusCmd(g);
    g.cmd = g.cmdMax;

    // 예약된 적의 침공
    var pending = g.pendingAttacks || [];
    report.upcoming = pending.filter(function (a) { return g.cities[a.to].owner === g.player; })
      .map(function (a) {
        return { from: g.cities[a.from].name, to: g.cities[a.to].name, fromId: a.from, toId: a.to, lordId: a.lord, lord: LORDS[a.lord].name, troops: a.troops };
      });
    g.flags.monthPending = pending.length > 0;

    // 상태 정리
    checkLordsAlive(g);
    g.flags.ending = checkEnding(g);
    pushLog(g, g.year + "년 " + g.month + "월 — 새 달이 밝았습니다.", "plain");
    return done("달이 바뀌었습니다.", { report: report });
  }

  function aiAct(g, lid, L) {
    if (L.allyUntil > g.turn) { aiDevelop(g, lid); return null; }
    var myCities = lordCityIds(g, lid);
    if (!myCities.length) return null;
    var best = null;
    myCities.forEach(function (cid) {
      var c = g.cities[cid];
      c.adj.forEach(function (tid) {
        var t = g.cities[tid];
        if (t.owner === lid) return;
        if (t.owner === g.player && L.allyUntil > g.turn) return;          // 동맹 기간에는 우리 영지를 노리지 않는다
        if (t.owner !== "neutral" && t.owner !== g.player && g.lords[t.owner] && g.lords[t.owner].allyUntil > g.turn) return;
        var commit = Math.round((c.troops - 600) * 0.50);
        if (commit < 1500) return;
        var myPower = commit * (0.8 + c.train / 260) * (1 + bestStat(g, cityGenerals(g, cid, lid), "w") / 400);
        var defPower = t.troops * (0.95 + t.wall / 300) * (t.owner === "neutral" ? 0.92 : 1);
        var score = myPower / defPower;
        if (t.owner === "neutral") score *= 1.18;
        if (!best || score > best.score) best = { score: score, from: cid, to: tid, commit: commit };
      });
    });
    if (best && best.score > 1.42 && g.gold > 150 && (L.lastAttack === undefined || g.turn - L.lastAttack >= 2)) {
      var genIds = cityGenerals(g, best.from, lid).slice(0, 3);
      if (genIds.length) {
        L.lastAttack = g.turn;
        g.pendingAttacks = g.pendingAttacks || [];
        g.pendingAttacks.push({ lord: lid, from: best.from, to: best.to, troops: best.commit, generals: genIds });
        return LORDS[lid].name + "군이 「" + CITIES[best.from].name + "」에서 군을 일으켰습니다.";
      }
    }
    // 재야 등용 시도
    var wilds = GENERAL_ORDER.filter(function (id) {
      var gg = g.generals[id];
      return gg.lord === "wild" && lordCityIds(g, lid).indexOf(gg.city) >= 0;
    });
    if (wilds.length && nextRandom(g) < 0.45) {
      var wid = wilds[Math.floor(nextRandom(g) * wilds.length)];
      var chance = 28 + (g.generals[wid].w >= 94 ? -6 : 0);
      if (nextRandom(g) * 100 < chance) {
        var w = g.generals[wid];
        w.lord = lid; w.loyalty = 60 + Math.floor(nextRandom(g) * 20);
        return LORDS[lid].name + "이(가) " + w.name + "을(를) 등용했습니다.";
      }
      g.generals[wid].found = 1;
    }
    aiDevelop(g, lid);
    return null;
  }

  function aiDevelop(g, lid) {
    var cities = lordCityIds(g, lid);
    if (!cities.length) return;
    var c = g.cities[cities[Math.floor(nextRandom(g) * cities.length)]];
    var keys = ["agro", "trade", "order", "wall"];
    var k = keys[Math.floor(nextRandom(g) * keys.length)];
    var gain = 1 + Math.floor(nextRandom(g) * 4) + (lid === "cao" ? 1 : 0);
    c[k] = clamp(c[k] + gain, 0, 100);
    if (c.troops < c.maxTroops && g.lords[lid] && g.lords[lid].gold > 400 && nextRandom(g) < 0.55) {
      var add = Math.min(600, Math.round(c.maxTroops * 0.45) - c.troops);
      if (add > 0) {
        c.troops += add;
        g.lords[lid].gold -= Math.round(add / 1000 * 100);
      }
    }
  }

  function rollEvent(g) {
    var pool = [];
    EVENTS.forEach(function (e) { for (var i = 0; i < e.weight; i++) pool.push(e); });
    if (nextRandom(g) < 0.38) return null;
    var pick = pool[Math.floor(nextRandom(g) * pool.length)];
    var r = pick.apply(g, function () { return nextRandom(g); });
    if (!r) return null;
    pushLog(g, r.text, r.tone);
    return { id: pick.id, name: pick.name, icon: pick.icon, text: r.text, tone: r.tone };
  }

  /* ---------- 종료/성적 ---------- */
  function checkEnding(g) {
    var mine = ownCityIds(g).length;
    if (mine === 0) return { type: "defeat", title: "세력 멸망" };
    if (mine === CITY_ORDER.length) return { type: "victory", title: "천하통일" };
    var ai = LORD_ORDER.filter(function (lid) { return lid !== g.player && g.lords[lid] && g.lords[lid].alive && lordCityIds(g, lid).length === CITY_ORDER.length; });
    if (ai.length) return { type: "defeat", title: "천하를 내주었다" };
    return null;
  }

  function score(g) {
    var gens = generalsOf(g, g.player);
    var best = null, bestV = -1;
    gens.forEach(function (id) {
      var gg = g.generals[id];
      if (gg.w > bestV) { bestV = gg.w; best = gg; }
    });
    var cities = ownCityIds(g).length;
    var total = cities * 1000 + g.stats.battlesWon * 120 + g.stats.citiesTaken * 200 + gens.length * 150 + (best ? bestV * 2 : 0);
    var grade = total >= 30000 ? "S" : total >= 22000 ? "A" : total >= 14000 ? "B" : total >= 8000 ? "C" : "D";
    return {
      cities: cities, totalCities: CITY_ORDER.length,
      generals: gens.length, best: best,
      years: Math.floor(g.stats.months / 12), months: g.stats.months % 12,
      turns: g.turn,
      battlesWon: g.stats.battlesWon, battlesLost: g.stats.battlesLost,
      duelsWon: g.stats.duelsWon, recruited: g.stats.recruited,
      troops: totalTroops(g, g.player),
      gold: g.gold, rice: g.rice,
      total: total, grade: grade
    };
  }

  function dateLabel(g) { return g.year + "년 " + g.month + "월"; }

  function shareText(g, kind) {
    var s = score(g);
    var lord = LORDS[g.player];
    var head = kind === "victory" ? "🎉 " + dateLabel(g) + " 천하통일!"
      : kind === "defeat" ? "⚔ " + dateLabel(g) + " " + lord.name + " 세력의 기록"
        : "⚔ " + dateLabel(g) + " " + lord.name + " 세력 전적";
    var lines = [
      "【삼국지 군웅전】",
      head,
      "군주 " + lord.name + "(" + lord.hanja + ") · 등급 " + s.grade,
      "영지 " + s.cities + "/" + s.totalCities + " · 병력 " + s.troops.toLocaleString("ko-KR") + " · 장수 " + s.generals + "명",
      "전투 " + s.battlesWon + "승 " + s.battlesLost + "패 · 일기토 승 " + s.duelsWon + " · 등용 " + s.recruited + "명",
      "최고 무장 " + (s.best ? s.best.name + "(" + s.best.w + ")" : "-") + " · " + s.turns + "개월"
    ];
    return lines.join("\n");
  }

  /* ---------- 저장 ---------- */
  function serialize(g) {
    return JSON.stringify(clone(g));
  }
  function deserialize(str) {
    try {
      var g = JSON.parse(str);
      if (!g || g.version !== VERSION || !g.cities || !LORDS[g.player]) return null;
      var allCities = true;
      for (var ci = 0; ci < CITY_ORDER.length; ci++) { if (!g.cities[CITY_ORDER[ci]]) { allCities = false; break; } }
      if (!allCities) return null;
      if (g.reputation === undefined) g.reputation = 50;
      if (g.battle && (!g.battle.att || !g.battle.def || !g.battle.status)) g.battle = null;
      if (!g.pendingAttacks) g.pendingAttacks = [];
      /* v4 필드 보정 */
      GENERAL_ORDER.forEach(function (id) {
        var gg = g.generals[id];
        if (gg && !validUnit(gg.unit)) gg.unit = unitOfGeneral(gg);
      });
      if (g.battle) {
        var b = g.battle;
        if (!b.terrain) b.terrain = (D.CITIES[b.to] && D.CITIES[b.to].terrain) || "plain";
        if (!validUnit(b.att.unit)) b.att.unit = b.att.generals && b.att.generals.length ? (g.generals[b.att.generals[0]].unit || "inf") : "inf";
        if (!validUnit(b.def.unit)) b.def.unit = b.def.generals && b.def.generals.length ? (g.generals[b.def.generals[0]].unit || "inf") : "inf";
      }
      return g;
    } catch (e) { return null; }
  }

  var ENGINE = {
    VERSION: VERSION,
    START_YEAR: START_YEAR, START_MONTH: START_MONTH,
    createGame: createGame,
    doDevelop: doDevelop, doSearch: doSearch, doRecruit: doRecruit, doReward: doReward,
    doConscript: doConscript, doTrain: doTrain, doMarch: doMarch, doTransfer: doTransfer,
    doAlly: doAlly, doGift: doGift,
    doBreakAlly: doBreakAlly, doRequestReinforce: doRequestReinforce, doJointAttack: doJointAttack,
    reinforceChance: reinforceChance, jointChance: jointChance, jointTargets: jointTargets,
    schemeChance: schemeChance, doScheme: doScheme, schemeTargets: schemeTargets, schemeGenerals: schemeGenerals,
    battleRound: battleRound, duelExchange: duelExchange, applyDuelResult: applyDuelResult,
    finishBattle: finishBattle, handleCaptive: handleCaptive,
    advanceMonth: advanceMonth, nextAttack: nextAttack, score: score, shareText: shareText, checkEnding: checkEnding,
    serialize: serialize, deserialize: deserialize,
    ownCityIds: ownCityIds, lordCityIds: lordCityIds, cityGenerals: cityGenerals,
    generalsOf: generalsOf, totalTroops: totalTroops, troopCap: troopCap,
    monthlyIncome: monthlyIncome, monthlyUpkeep: monthlyUpkeep,
    dateLabel: dateLabel, leadGeneral: leadGeneral, bestGeneral: bestGeneral,
    recruitChance: recruitChance, wildInCity: wildInCity, DEV: DEV, randInt: randInt,
    unitOfGeneral: unitOfGeneral, unitEdge: unitEdge, terrainInfo: terrainInfo, cityUnit: cityUnit,
    TROOP_TYPES: TROOP_TYPES, TACTIC_MOD: TACTIC_MOD, BEATS: BEATS, TERRAIN_BATTLE: TERRAIN_BATTLE, SCHEMES: SCHEMES,
    reputationOf: reputationOf
  };

  if (typeof module === "object" && module.exports) module.exports = ENGINE;
  root.SG_ENGINE = ENGINE;
})(typeof globalThis !== "undefined" ? globalThis : this);
