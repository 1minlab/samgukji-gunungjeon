/* 삼국지 군웅전 — 무대·이펙트·아이콘 그래픽 (인라인 SVG 직접 제작, 외부 리소스 0)
   전투 무대, 일기토 무기, 이벤트 9종 일러스트, 명령 피드백 아이콘, 계절 입자. */
(function (root) {
  "use strict";

  var D = root.SG_DATA;
  var uidN = 0;
  function uid() { uidN = (uidN + 1) % 100000; return uidN; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(n) { return Math.round(n).toLocaleString("ko-KR"); }

  function lordCol(lid) { return D.LORDS[lid] ? D.LORDS[lid].color : "#8a8377"; }
  function lordSoft(lid) { return D.LORDS[lid] ? D.LORDS[lid].colorSoft : "#a8a090"; }

  /* =========================================================
     전투 무대 (Battle Stage) — 360×190
     ========================================================= */
  var TERRAIN = {
    plain:   { ground: "#4d6a44", ground2: "#3c5637", hill: "#3f4a63", sky1: "#2a2c4a", sky2: "#8a5a5e", sky3: "#e0a066" },
    river:   { ground: "#3e5e56", ground2: "#33504a", hill: "#3a4e66", sky1: "#232f4c", sky2: "#4f6484", sky3: "#d0a070", water: "#3f7391" },
    mountain:{ ground: "#55564a", ground2: "#42443c", hill: "#33354a", sky1: "#262a44", sky2: "#5f5468", sky3: "#d09668" },
    fort:    { ground: "#6a5e4c", ground2: "#544a3c", hill: "#3c3c52", sky1: "#282a44", sky2: "#6a5060", sky3: "#d89a62" },
    snow:    { ground: "#c6d0da", ground2: "#a3b2c2", hill: "#5a6580", sky1: "#283250", sky2: "#6b7a98", sky3: "#dfc9a8" },
    desert:  { ground: "#c08a52", ground2: "#a06c3c", hill: "#7a5a4a", sky1: "#2e2a48", sky2: "#8a6058", sky3: "#e8b070" }
  };

  /* 작은 병사 실루엣 (깃발·창·방패·활) */
  function unitSprite(col, soft, variant, flip) {
    var s = "";
    s += '<ellipse cx="0" cy="3" rx="9" ry="2.4" fill="#000" opacity=".28"/>';
    /* 몸통 갑옷 */
    s += '<path d="M-4.5,2 L-4,-7 Q0,-10 4,-7 L4.5,2 Z" fill="' + col + '"/>';
    s += '<path d="M-4.5,-2 L4.5,-2" stroke="' + soft + '" stroke-width="1.2" opacity=".7"/>';
    /* 머리 + 투구 */
    s += '<circle cx="0" cy="-11.5" r="3.6" fill="#e8b98e"/>';
    s += '<path d="M-4.4,-11.5 Q0,-17.5 4.4,-11.5 Z" fill="' + soft + '"/>';
    s += '<rect x="-4.8" y="-12.4" width="9.6" height="1.8" rx=".9" fill="' + col + '"/>';
    if (variant === 1) {
      /* 방패 */
      s += '<ellipse cx="-6.5" cy="-4" rx="3.6" ry="6" fill="' + soft + '" stroke="#e8d8b0" stroke-width=".9"/>';
    } else if (variant === 2) {
      /* 활 */
      s += '<path d="M6,-16 Q11,-8 6,0" fill="none" stroke="#d8b87a" stroke-width="1.5"/>';
      s += '<path d="M6,-16 L6,0" stroke="#f0e6d2" stroke-width=".6"/>';
    } else {
      /* 창 + 작은 깃발 */
      s += '<line x1="6" y1="-21" x2="6" y2="2" stroke="#d6c6a4" stroke-width="1.4"/>';
      s += '<path d="M6,-23.5 L3.8,-19 L8.2,-19 Z" fill="#efe6d0"/>';
      s += '<path d="M6,-21 L13,-19 L6,-16.5 Z" fill="' + soft + '"/>';
    }
    var tr = 'translate(' + (flip ? -1 : 1) + ',1)';
    return '<g transform="' + tr + '">' + s + '</g>';
  }

  function castle(x, y, col, soft, terrain) {
    var stone = terrain === "desert" ? "#b89a70" : terrain === "snow" ? "#aab6c4" : "#8f8676";
    var stoneDark = terrain === "desert" ? "#967a52" : terrain === "snow" ? "#8794a4" : "#6b6356";
    var s = "";
    /* 성벽 본체 */
    s += '<rect x="' + (x + 14) + '" y="' + (y + 20) + '" width="104" height="60" fill="' + stone + '" stroke="#2a2420" stroke-width="1.4"/>';
    s += '<rect x="' + (x + 14) + '" y="' + (y + 66) + '" width="104" height="14" fill="' + stoneDark + '" opacity=".85"/>';
    /* 성벽 돌줄 */
    s += '<path d="M' + (x + 14) + ',' + (y + 40) + ' H' + (x + 118) + ' M' + (x + 14) + ',' + (y + 54) + ' H' + (x + 118) + '" stroke="' + stoneDark + '" stroke-width="1"/>';
    /* 여장(성가퀴) */
    for (var i = 0; i < 7; i++) {
      s += '<rect x="' + (x + 14 + i * 15.5) + '" y="' + (y + 13) + '" width="9" height="8" fill="' + stone + '" stroke="#2a2420" stroke-width="1"/>';
    }
    /* 성문 */
    s += '<path d="M' + (x + 52) + ',' + (y + 80) + ' V' + (y + 58) + ' Q' + (x + 66) + ',' + (y + 42) + ' ' + (x + 80) + ',' + (y + 58) + ' V' + (y + 80) + ' Z" fill="#3a2a20" stroke="#1c1512" stroke-width="1.4"/>';
    s += '<path d="M' + (x + 60) + ',' + (y + 80) + ' V' + (y + 58) + ' M' + (x + 66) + ',' + (y + 48) + ' V' + (y + 80) + ' M' + (x + 72) + ',' + (y + 58) + ' V' + (y + 80) + '" stroke="#5a4534" stroke-width="1.1"/>';
    /* 망루 */
    s += '<rect x="' + (x + 92) + '" y="' + (y - 8) + '" width="26" height="36" fill="' + stone + '" stroke="#2a2420" stroke-width="1.4"/>';
    s += '<path d="M' + (x + 86) + ',' + (y - 6) + ' L' + (x + 105) + ',' + (y - 24) + ' L' + (x + 124) + ',' + (y - 6) + ' Z" fill="' + soft + '" stroke="#2a2420" stroke-width="1.4"/>';
    /* 깃대 + 세력 깃발 */
    s += '<line x1="' + (x + 105) + '" y1="' + (y - 24) + '" x2="' + (x + 105) + '" y2="' + (y - 52) + '" stroke="#d6c6a4" stroke-width="1.8"/>';
    s += '<g class="flag-wave">' +
      '<path d="M' + (x + 105) + ',' + (y - 50) + ' L' + (x + 133) + ',' + (y - 45) + ' L' + (x + 124) + ',' + (y - 38) + ' L' + (x + 133) + ',' + (y - 31) + ' L' + (x + 105) + ',' + (y - 30) + ' Z" fill="' + col + '" stroke="#1c1512" stroke-width="1.1"/>' +
      '<circle cx="' + (x + 113) + '" cy="' + (y - 40.5) + '" r="3.2" fill="#fff" opacity=".8"/>' +
      '</g>';
    /* 성벽 그림자 */
    s += '<rect x="' + (x + 14) + '" y="' + (y + 80) + '" width="104" height="4" fill="#000" opacity=".25"/>';
    return s;
  }

  function battleStage(b, opts) {
    opts = opts || {};
    var toCity = D.CITIES[b.to];
    var terrain = (toCity && toCity.terrain) || "plain";
    var T = TERRAIN[terrain] || TERRAIN.plain;
    var gid = "bt" + uid();
    var playerAtt = opts.playerAtt !== false;
    var fxKind = opts.fx ? opts.fx.tactic : null;
    var meRight = !playerAtt;

    var aCol = lordCol(b.att.lord), aSoft = lordSoft(b.att.lord);
    var dCol = lordCol(b.def.lord), dSoft = lordSoft(b.def.lord);

    var cls = "battle-stage" + (meRight ? " me-right" : " me-left");
    if (fxKind) cls += " fx-" + fxKind;
    if (fxKind === "charge" || fxKind === "fire" || fxKind === "volley") cls += " is-shaking";
    if (fxKind === "charge") cls += " is-hitstop";

    var s = '<svg class="' + cls + '" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice" role="img" aria-label="전투 무대">';
    s += '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + T.sky1 + '"/><stop offset=".55" stop-color="' + T.sky2 + '"/><stop offset="1" stop-color="' + T.sky3 + '"/></linearGradient></defs>';
    /* 하늘 */
    s += '<rect width="360" height="190" fill="url(#' + gid + ')"/>';
    /* 해 */
    s += '<circle cx="70" cy="66" r="20" fill="#f6d58a" opacity=".85"/>';
    s += '<circle cx="70" cy="66" r="30" fill="#f6d58a" opacity=".18"/>';
    /* 구름 */
    s += '<g class="cloud-drift" opacity=".35" fill="#fff"><ellipse cx="150" cy="38" rx="34" ry="8"/><ellipse cx="176" cy="32" rx="22" ry="8"/><ellipse cx="240" cy="56" rx="28" ry="6"/></g>';
    /* 먼 산 */
    s += '<path d="M0,110 L40,74 L74,98 L112,62 L152,100 L196,78 L238,104 L280,84 L330,108 L360,92 L360,128 L0,128 Z" fill="' + T.hill + '" opacity=".85"/>';
    s += '<path d="M0,118 L58,92 L110,112 L170,88 L232,114 L300,98 L360,116 L360,132 L0,132 Z" fill="' + T.hill + '" opacity=".55"/>';
    /* 땅 */
    s += '<rect x="0" y="118" width="360" height="72" fill="' + T.ground + '"/>';
    s += '<path d="M0,118 Q90,108 180,118 T360,116 L360,128 L0,128 Z" fill="' + T.ground2 + '"/>';
    /* 지형별 디테일 */
    if (terrain === "river") {
      s += '<rect x="0" y="150" width="360" height="40" fill="' + T.water + '"/>';
      s += '<path class="river-line" d="M0,158 Q45,152 90,158 T180,158 T270,158 T360,158" fill="none" stroke="#cfe6f0" stroke-width="2" opacity=".55"/>';
      s += '<path class="river-line late" d="M0,170 Q60,176 120,170 T240,170 T360,170" fill="none" stroke="#e8f4f8" stroke-width="1.4" opacity=".45"/>';
      s += '<g stroke="#3f6a4a" stroke-width="1.6" fill="none"><path d="M24,150 q3,-12 1,-18"/><path d="M30,150 q-2,-10 2,-16"/><path d="M342,150 q3,-12 0,-18"/></g>';
    } else if (terrain === "mountain") {
      s += '<path d="M0,190 L40,132 L86,168 L132,124 L182,170 L240,140 L300,172 L360,150 L360,190 Z" fill="' + T.ground2 + '"/>';
      s += '<g fill="#8a8676" opacity=".55"><path d="M40,132 l10,16 -20,-2 z"/><path d="M132,124 l12,18 -24,-4 z"/><path d="M240,140 l10,14 -20,-2 z"/></g>';
    } else if (terrain === "snow") {
      s += '<g fill="#fff" opacity=".65"><circle cx="40" cy="138" r="2"/><circle cx="86" cy="150" r="1.6"/><circle cx="140" cy="136" r="2"/><circle cx="196" cy="152" r="1.5"/><circle cx="250" cy="170" r="1.8"/><circle cx="60" cy="172" r="1.4"/><circle cx="120" cy="168" r="1.7"/></g>';
      s += '<g class="snow-fall" fill="#fff" opacity=".85"><circle cx="30" cy="20" r="1.6"/><circle cx="110" cy="10" r="1.4"/><circle cx="190" cy="26" r="1.6"/><circle cx="270" cy="14" r="1.4"/><circle cx="330" cy="30" r="1.5"/></g>';
    } else if (terrain === "desert") {
      s += '<path d="M0,150 Q60,134 130,146 T260,144 T360,150 L360,190 L0,190 Z" fill="' + T.ground2 + '"/>';
      s += '<path d="M20,130 q10,-8 20,0 q10,-8 20,0" fill="none" stroke="' + T.ground2 + '" stroke-width="2" opacity=".7"/>';
    } else if (terrain === "fort") {
      s += '<g fill="' + T.ground2 + '"><rect x="20" y="150" width="26" height="4"/><rect x="90" y="162" width="34" height="4"/><rect x="150" y="144" width="22" height="4"/></g>';
    } else {
      /* 평원 풀숲 */
      s += '<g stroke="' + T.ground2 + '" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"><path d="M26,142 l3,-8 M32,142 l-2,-7 M112,160 l3,-8 M118,160 l-2,-7 M170,138 l3,-7 M60,176 l3,-8 M200,176 l-2,-7 M330,178 l3,-8"/></g>';
    }

    /* 아군/적군 지휘관 깃발 (병력 뒤) */
    /* 병사 배치: 병력 수에 비례 */
    var nA = clamp(Math.round(b.att.troops / 1500), 1, 6);
    var nD = clamp(Math.round(b.def.troops / 1500), 1, 6);
    var i, x, y;
    var units = "";
    for (i = 0; i < nA; i++) {
      x = 26 + i * 21 + (i % 2) * 4;
      y = 134 + (i % 3) * 8 + (i % 2) * 5;
      units += '<g transform="translate(' + x + ',' + y + ')"><g class="unit unit-a' + (playerAtt ? " is-me" : " is-foe") + '" style="animation-delay:' + (i * 0.17).toFixed(2) + 's">' +
        unitSprite(aCol, aSoft, i % 3, false) + '</g></g>';
    }
    for (i = 0; i < nD; i++) {
      x = 188 + i * 14 + (i % 2) * 5;
      y = 148 + (i % 2) * 6 - (i % 3) * 4;
      units += '<g transform="translate(' + x + ',' + y + ')"><g class="unit unit-d' + (!playerAtt ? " is-me" : " is-foe") + '" style="animation-delay:' + (0.3 + i * 0.17).toFixed(2) + 's">' +
        unitSprite(dCol, dSoft, (i + 1) % 3, true) + '</g></g>';
    }
    s += '<g class="units">' + units + '</g>';

    /* 성채 (수비측, 오른쪽) */
    s += '<g class="castle">' + castle(238, 76, dCol, dSoft, terrain) + '</g>';

    /* 전술 이펙트 레이어 */
    if (fxKind) {
      var meLeft = playerAtt;
      var foeX = meLeft ? 208 : 96;
      var meX = meLeft ? 86 : 218;
      s += '<g class="fx-layer">';
      if (fxKind === "charge") {
        /* 충돌 섬광 + 먼지 + 적 넉백 */
        s += '<g transform="translate(176,128)"><g class="fx-burst">' +
          '<path d="M0,-22 L5,-6 L21,-12 L8,2 L22,10 L5,10 L0,26 L-5,10 L-22,10 L-8,2 L-21,-12 L-5,-6 Z" fill="#ffe9a8"/>' +
          '<circle r="9" fill="#fff" opacity=".9"/></g></g>';
        s += '<g class="fx-dust" fill="#e8d8b8" opacity=".7"><circle cx="150" cy="152" r="7"/><circle cx="164" cy="160" r="9"/><circle cx="182" cy="152" r="6"/><circle cx="196" cy="162" r="8"/></g>';
      } else if (fxKind === "hold") {
        s += '<g transform="translate(' + meX + ',126)"><g class="fx-shield">' +
          '<path d="M0,-26 L20,-18 L18,8 Q0,26 -18,8 L-20,-18 Z" fill="none" stroke="#9fe0c0" stroke-width="3"/>' +
          '<path d="M0,-18 L13,-12 L12,5 Q0,17 -12,5 L-13,-12 Z" fill="#9fe0c0" opacity=".22"/>' +
          '<circle r="34" fill="none" stroke="#9fe0c0" stroke-width="2" opacity=".8"/></g></g>';
        s += '<g class="fx-ricochet" stroke="#ffe9a8" stroke-width="2" fill="none"><path d="M' + foeX + ',112 L' + (foeX + (meLeft ? -24 : 24)) + ',96"/><path d="M' + (foeX + 8) + ',120 L' + (foeX + (meLeft ? -14 : 14)) + ',100"/></g>';
      } else if (fxKind === "fire") {
        var dir = meLeft ? 1 : -1;
        s += '<g class="fx-arrows" stroke="#ffb347" stroke-width="2" fill="none">' +
          '<path class="arrow a1" d="M' + meX + ',104 Q' + ((meX + foeX) / 2) + ',46 ' + foeX + ',122"/>' +
          '<path class="arrow a2" d="M' + (meX + dir * 6) + ',108 Q' + ((meX + foeX) / 2 + dir * 8) + ',54 ' + (foeX + dir * 8) + ',126"/>' +
          '<path class="arrow a3" d="M' + (meX - dir * 4) + ',106 Q' + ((meX + foeX) / 2 - dir * 10) + ',58 ' + (foeX - dir * 8) + ',130"/></g>';
        s += '<g transform="translate(' + foeX + ',128)"><g class="fx-flame">' +
          '<path class="fl1" d="M0,-24 C8,-14 12,-8 9,2 C6,8 -6,8 -9,2 C-12,-6 -6,-12 0,-24 Z" fill="#ff8c3a"/>' +
          '<path class="fl2" d="M-14,-12 C-8,-6 -8,0 -11,4 C-14,8 -20,4 -19,-2 C-18,-6 -16,-8 -14,-12 Z" fill="#ffd166"/>' +
          '<path class="fl3" d="M14,-14 C20,-6 20,0 17,4 C14,8 8,4 9,-2 C10,-6 12,-10 14,-14 Z" fill="#ff6b3d"/></g></g>';
        s += '<g class="fx-smoke" fill="#7a7a7a" opacity=".55"><circle class="sm1" cx="' + foeX + '" cy="108" r="7"/><circle class="sm2" cx="' + (foeX + 12) + '" cy="100" r="9"/><circle class="sm3" cx="' + (foeX - 10) + '" cy="104" r="6"/></g>';
        s += '<rect class="fx-flash" width="360" height="190" fill="#ff5a2a" opacity="0"/>';
      } else if (fxKind === "volley") {
        /* v4: 궁병 일제사격 — 빗발치는 화살 + 착탄 먼지 */
        var dirV = meLeft ? 1 : -1;
        s += '<g class="fx-arrows fx-volley" stroke="#ffe08a" stroke-width="1.8" fill="none">';
        for (var ai = 0; ai < 5; ai++) {
          var sy = 96 + ai * 5, ey = 112 + (ai % 3) * 8;
          s += '<path class="arrow a' + (ai + 1) + '" style="animation-delay:' + (ai * 0.06).toFixed(2) + 's" d="M' + (meX + dirV * ai * 4) + ',' + sy + ' Q' + ((meX + foeX) / 2 + dirV * (ai - 2) * 6) + ',' + (40 + ai * 4) + ' ' + (foeX + dirV * (ai - 2) * 8) + ',' + ey + '"/>';
        }
        s += '</g>';
        s += '<g class="fx-dust" fill="#e8d8b8" opacity=".7"><circle cx="' + (foeX - 8) + '" cy="140" r="6"/><circle cx="' + (foeX + 8) + '" cy="146" r="8"/><circle cx="' + (foeX + 22) + '" cy="138" r="5"/><circle cx="' + (foeX - 20) + '" cy="148" r="6"/></g>';
        s += '<g transform="translate(' + foeX + ',128)"><g class="fx-burst"><circle r="10" fill="#ffe9a8" opacity=".85"/></g></g>';
      }
      s += '</g>';
    }
    s += '</svg>';
    return s;
  }

  /* =========================================================
     일기토 무기
     ========================================================= */
  var WEAPONS = {
    yeopo: "halberd", gwanu: "glaive", jangbi: "snake", joun: "spear", macho: "spear",
    hahudon: "sabre", hahuyeon: "sabre", join: "sabre", anryang: "sabre", munchu: "sabre",
    jangryo: "spear", gosun: "spear", taesaja: "spear", hwangchung: "sabre", wiyeon: "sabre",
    janghap: "spear", bangdeok: "sabre", eomgang: "spear", sonchaek: "spear",
    madeung: "spear", gongsom: "spear", dang_deung: "spear"
  };
  function weaponKind(gid, w) {
    if (WEAPONS[gid]) return WEAPONS[gid];
    if (w >= 88) return "spear";
    if (w >= 70) return "sabre";
    return "sword";
  }
  function weaponSvg(kind) {
    var s = '<svg class="weapon weapon-' + kind + '" viewBox="0 0 100 100" aria-hidden="true">';
    if (kind === "halberd") {
      /* 방천화극 */
      s += '<line x1="16" y1="92" x2="76" y2="14" stroke="#8a5a2c" stroke-width="4" stroke-linecap="round"/>';
      s += '<path d="M76,14 L88,2 L82,18 L92,16 L78,26 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<path d="M70,22 Q90,26 82,44 Q78,34 66,30 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<path d="M60,8 Q78,4 82,18 Q70,14 58,16 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<circle cx="70" cy="26" r="3" fill="#c0392b"/>';
    } else if (kind === "glaive") {
      /* 청룡언월도 */
      s += '<line x1="14" y1="94" x2="66" y2="28" stroke="#5a7a4a" stroke-width="4" stroke-linecap="round"/>';
      s += '<path d="M60,32 C70,12 88,4 96,6 C88,18 84,34 74,46 C72,38 66,34 60,32 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<circle cx="66" cy="32" r="3.4" fill="#d9b26a"/>';
    } else if (kind === "snake") {
      /* 장비의 사모 */
      s += '<line x1="14" y1="94" x2="70" y2="24" stroke="#2f2a26" stroke-width="4" stroke-linecap="round"/>';
      s += '<path d="M70,24 C76,14 84,10 90,12 C84,18 82,24 80,30 C76,26 72,26 70,24 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<path d="M76,18 Q86,20 92,26 Q82,26 76,24 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
    } else if (kind === "spear") {
      s += '<line x1="14" y1="94" x2="74" y2="22" stroke="#8a5a2c" stroke-width="3.6" stroke-linecap="round"/>';
      s += '<path d="M74,22 L90,4 L82,24 L86,30 L74,26 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      if (kind === "spear") s += '<path d="M70,28 Q76,34 68,38 Q72,30 68,24 Z" fill="#c0392b"/>';
    } else if (kind === "sabre") {
      s += '<line x1="24" y1="94" x2="44" y2="66" stroke="#6a4a2a" stroke-width="4.5" stroke-linecap="round"/>';
      s += '<path d="M42,68 C52,40 70,20 92,8 C80,30 70,52 52,74 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<rect x="38" y="62" width="16" height="5" rx="2" transform="rotate(-45 46 64)" fill="#d9b26a"/>';
    } else {
      /* 검 */
      s += '<line x1="26" y1="92" x2="38" y2="72" stroke="#6a4a2a" stroke-width="4.5" stroke-linecap="round"/>';
      s += '<path d="M38,74 L76,14 L84,6 L80,18 L48,80 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1"/>';
      s += '<rect x="30" y="66" width="18" height="5" rx="2" transform="rotate(-50 39 68)" fill="#d9b26a"/>';
    }
    s += '</svg>';
    return s;
  }

  /* 일기토 무대: 양쪽 초상화 + 무기 + 스파크 (UI 가 초상화를 넣어 조립) */
  function duelSpark() {
    return '<svg class="duel-spark" viewBox="0 0 120 120" aria-hidden="true">' +
      '<g fill="#ffe9a8"><path d="M60,8 L68,50 L110,42 L76,62 L104,92 L66,72 L60,114 L54,72 L16,92 L44,62 L10,42 L52,50 Z"/></g>' +
      '<circle cx="60" cy="60" r="18" fill="#fff" opacity=".9"/>' +
      '<g stroke="#ffb347" stroke-width="3" stroke-linecap="round"><path d="M60,60 L18,18"/><path d="M60,60 L102,20"/><path d="M60,60 L20,100"/><path d="M60,60 L100,98"/></g>' +
      '</svg>';
  }

  /* =========================================================
     계절 입자 (월 전환 오버레이)
     ========================================================= */
  function seasonParticles(month) {
    var kind = (month >= 3 && month <= 5) ? "petal" : (month >= 6 && month <= 8) ? "rain" : (month >= 9 && month <= 11) ? "leaf" : "snow";
    var s = "";
    for (var i = 0; i < 14; i++) {
      var left = (i * 7 + (i * i) % 5) % 100;
      var delay = ((i * 0.37) % 3).toFixed(2);
      var dur = (3.2 + (i % 4) * 0.9).toFixed(1);
      var size = (i % 3 === 0) ? "big" : "";
      s += '<i class="particle p-' + kind + ' ' + size + '" style="left:' + left + '%;animation-delay:' + delay + 's;animation-duration:' + dur + 's"></i>';
    }
    return s;
  }
  function seasonName(month) {
    return (month >= 3 && month <= 5) ? "봄" : (month >= 6 && month <= 8) ? "여름" : (month >= 9 && month <= 11) ? "가을" : "겨울";
  }

  /* =========================================================
     명령 피드백 아이콘 (100×100)
     ========================================================= */
  function fxIcon(kind) {
    var s = '<svg class="fx-art" viewBox="0 0 100 100" aria-hidden="true">';
    switch (kind) {
      case "agro": /* 황금 벼 */
        s += '<circle cx="50" cy="42" r="24" fill="#f6d58a" opacity=".28"/>';
        s += '<g stroke="#c9a13f" stroke-width="3" fill="none" stroke-linecap="round"><path d="M30,88 Q32,56 40,26"/><path d="M50,88 Q50,58 50,20"/><path d="M70,88 Q68,56 60,26"/></g>';
        s += '<g fill="#f2c94c" stroke="#a37c22" stroke-width="1"><ellipse cx="40" cy="28" rx="5" ry="9"/><ellipse cx="34" cy="44" rx="5" ry="8" transform="rotate(-22 34 44)"/><ellipse cx="46" cy="44" rx="5" ry="8" transform="rotate(22 46 44)"/>' +
          '<ellipse cx="50" cy="22" rx="5" ry="9"/><ellipse cx="44" cy="40" rx="5" ry="8" transform="rotate(-22 44 40)"/><ellipse cx="56" cy="40" rx="5" ry="8" transform="rotate(22 56 40)"/>' +
          '<ellipse cx="60" cy="28" rx="5" ry="9"/><ellipse cx="54" cy="44" rx="5" ry="8" transform="rotate(-22 54 44)"/><ellipse cx="66" cy="44" rx="5" ry="8" transform="rotate(22 66 44)"/></g>';
        s += '<g fill="#fff4c2"><path d="M16,20 l2,6 6,2 -6,2 -2,6 -2,-6 -6,-2 6,-2 z"/><path d="M82,30 l1.6,5 5,1.6 -5,1.6 -1.6,5 -1.6,-5 -5,-1.6 5,-1.6 z"/></g>';
        break;
      case "trade": /* 엽전 */
        s += '<circle cx="50" cy="52" r="30" fill="#d9b26a" stroke="#8a6a2c" stroke-width="3"/>';
        s += '<circle cx="50" cy="52" r="23" fill="none" stroke="#8a6a2c" stroke-width="1.5" opacity=".7"/>';
        s += '<rect x="40" y="42" width="20" height="20" fill="#2a211a" stroke="#8a6a2c" stroke-width="2"/>';
        s += '<circle cx="20" cy="26" r="11" fill="#e8c67c" stroke="#8a6a2c" stroke-width="2"/><rect x="16.5" y="22.5" width="7" height="7" fill="#2a211a"/>';
        s += '<circle cx="82" cy="78" r="10" fill="#e8c67c" stroke="#8a6a2c" stroke-width="2"/><rect x="79" y="75" width="6" height="6" fill="#2a211a"/>';
        s += '<g fill="#fff4c2"><path d="M80,14 l2,6 6,2 -6,2 -2,6 -2,-6 -6,-2 6,-2 z"/><path d="M14,68 l1.6,5 5,1.6 -5,1.6 -1.6,5 -1.6,-5 -5,-1.6 5,-1.6 z"/></g>';
        break;
      case "order": /* 등불 */
        s += '<line x1="50" y1="6" x2="50" y2="20" stroke="#8a6a2c" stroke-width="3"/>';
        s += '<rect x="34" y="20" width="32" height="7" rx="2" fill="#8a6a2c"/>';
        s += '<ellipse cx="50" cy="52" rx="22" ry="26" fill="#e2573a" stroke="#8a2f22" stroke-width="2.5"/>';
        s += '<ellipse cx="50" cy="52" rx="10" ry="18" fill="#ffd166" opacity=".85"/>';
        s += '<path d="M36,52 Q50,46 64,52 M36,44 Q50,38 64,44 M36,60 Q50,54 64,60" fill="none" stroke="#8a2f22" stroke-width="1.4" opacity=".7"/>';
        s += '<rect x="38" y="76" width="24" height="6" rx="2" fill="#8a6a2c"/>';
        s += '<path d="M50,82 L50,94 M46,94 L54,94" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>';
        break;
      case "wall": /* 벽돌 + 망치 */
        s += '<g stroke="#3a2e22" stroke-width="2"><rect x="14" y="56" width="72" height="15" fill="#b59a78"/><rect x="14" y="71" width="72" height="15" fill="#a08664"/><rect x="14" y="86" width="72" height="10" fill="#8a7254"/>' +
          '<path d="M38,56 V71 M62,56 V71 M27,71 V86 M50,71 V86 M73,71 V86"/></g>';
        s += '<g class="hammer" transform="rotate(-24 56 34)"><rect x="46" y="30" width="30" height="15" rx="3" fill="#7a808c" stroke="#3a3a44" stroke-width="2"/><rect x="74" y="10" width="6" height="58" fill="#8a5a2c"/></g>';
        s += '<g fill="#fff4c2"><path d="M18,26 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2 z"/></g>';
        break;
      case "search": /* 돋보기 + 두루마리 */
        s += '<rect x="10" y="40" width="70" height="34" rx="4" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<rect x="6" y="34" width="14" height="46" rx="5" fill="#d9c69c" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<path d="M30,48 H66 M30,56 H60 M30,64 H54" stroke="#8a6a2c" stroke-width="2" opacity=".6"/>';
        s += '<circle cx="60" cy="50" r="18" fill="#bfe0ea" opacity=".55" stroke="#3a4a55" stroke-width="4"/>';
        s += '<line x1="73" y1="63" x2="90" y2="82" stroke="#3a4a55" stroke-width="6" stroke-linecap="round"/>';
        break;
      case "recruitOk": /* 인장 쾅 + 반짝 */
        s += '<rect x="24" y="26" width="52" height="52" rx="6" fill="#b23a2c" stroke="#7a2018" stroke-width="2.5" transform="rotate(-8 50 52)"/>';
        s += '<rect x="32" y="34" width="36" height="36" rx="3" fill="none" stroke="#ffd9c8" stroke-width="2.4" transform="rotate(-8 50 52)"/>';
        s += '<path d="M38,50 H62 M38,58 H54 M50,42 V66" stroke="#ffd9c8" stroke-width="3" transform="rotate(-8 50 52)"/>';
        s += '<g fill="#fff4c2"><path d="M82,16 l2.4,7 7,2.4 -7,2.4 -2.4,7 -2.4,-7 -7,-2.4 7,-2.4 z"/><path d="M14,74 l2,6 6,2 -6,2 -2,6 -2,-6 -6,-2 6,-2 z"/></g>';
        break;
      case "recruitFail": /* 낙엽 */
        s += '<g fill="#c97c3a" stroke="#8a4a20" stroke-width="1.4"><path d="M30,18 Q50,10 62,28 Q42,34 30,18 Z"/><path d="M62,44 Q84,44 88,66 Q68,66 62,44 Z"/><path d="M22,58 Q42,54 50,74 Q30,76 22,58 Z"/></g>';
        s += '<g fill="none" stroke="#c97c3a" stroke-width="2" stroke-linecap="round"><path d="M30,18 L58,26"/><path d="M62,44 L84,64"/><path d="M22,58 L46,72"/></g>';
        s += '<path d="M58,76 Q66,86 78,86" fill="none" stroke="#9a8b76" stroke-width="2.4" stroke-dasharray="4 4"/>';
        break;
      case "reward": /* 금괴 + 동전 */
        s += '<path d="M24,62 Q24,44 38,42 L46,42 Q40,34 50,30 Q60,34 54,42 L62,42 Q76,44 76,62 Q76,70 50,70 Q24,70 24,62 Z" fill="#f2c94c" stroke="#a37c22" stroke-width="2.5"/>';
        s += '<ellipse cx="50" cy="54" rx="10" ry="5" fill="#fff0a8"/>';
        s += '<circle cx="22" cy="78" r="10" fill="#e8c67c" stroke="#8a6a2c" stroke-width="2"/><rect x="18.5" y="74.5" width="7" height="7" fill="#2a211a"/>';
        s += '<circle cx="80" cy="30" r="9" fill="#e8c67c" stroke="#8a6a2c" stroke-width="2"/>';
        s += '<g fill="#fff4c2"><path d="M84,58 l2,6 6,2 -6,2 -2,6 -2,-6 -6,-2 6,-2 z"/><path d="M14,26 l1.6,5 5,1.6 -5,1.6 -1.6,5 -1.6,-5 -5,-1.6 5,-1.6 z"/></g>';
        break;
      case "conscript": /* 깃발 + 병사 행렬 */
        s += '<line x1="24" y1="88" x2="24" y2="14" stroke="#8a5a2c" stroke-width="3.4"/>';
        s += '<path d="M24,16 L66,24 L24,42 Z" fill="#c4503c" stroke="#7a2018" stroke-width="1.6"/>';
        s += '<g fill="#3a3430"><circle cx="52" cy="58" r="6"/><path d="M44,86 Q44,66 52,64 Q60,66 60,86 Z"/><circle cx="72" cy="62" r="6"/><path d="M64,88 Q64,70 72,68 Q80,70 80,88 Z"/></g>';
        s += '<line x1="62" y1="64" x2="62" y2="34" stroke="#d6c6a4" stroke-width="2"/><path d="M62,32 L68,38 L62,42 Z" fill="#efe6d0"/>';
        break;
      case "train": /* 창·검 교차 */
        s += '<g transform="rotate(-40 50 52)"><line x1="50" y1="88" x2="50" y2="20" stroke="#8a5a2c" stroke-width="4"/><path d="M50,20 L44,34 L56,34 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1.4"/></g>';
        s += '<g transform="rotate(40 50 52)"><line x1="50" y1="88" x2="50" y2="34" stroke="#6a4a2a" stroke-width="4"/><path d="M50,14 L58,44 L50,38 L42,44 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1.4"/><rect x="42" y="46" width="16" height="4" fill="#d9b26a"/></g>';
        s += '<g fill="#fff4c2"><path d="M50,48 l2.4,6 6,2.4 -6,2.4 -2.4,6 -2.4,-6 -6,-2.4 6,-2.4 z"/><path d="M80,20 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2 z"/></g>';
        break;
      case "march": /* 뿔피리 + 진군 화살표 */
        s += '<path d="M12,52 Q30,40 66,30 L74,48 Q44,54 24,68 Z" fill="#d9b26a" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<ellipse cx="72" cy="39" rx="7" ry="11" fill="#b8934f" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<path d="M22,60 L14,78" stroke="#8a6a2c" stroke-width="4" stroke-linecap="round"/>';
        s += '<g fill="#c4503c"><path d="M58,72 L84,64 L84,72 L94,60 L84,48 L84,56 L58,64 Z"/></g>';
        break;
      case "ally": /* 두루마리 + 옥새 + 매듭 */
        s += '<rect x="18" y="24" width="58" height="52" rx="4" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<rect x="12" y="18" width="14" height="64" rx="5" fill="#d9c69c" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<rect x="68" y="18" width="14" height="64" rx="5" fill="#d9c69c" stroke="#8a6a2c" stroke-width="2.5"/>';
        s += '<path d="M32,38 H60 M32,48 H62 M32,58 H54" stroke="#8a6a2c" stroke-width="2.2" opacity=".6"/>';
        s += '<circle cx="78" cy="72" r="12" fill="#b23a2c" stroke="#7a2018" stroke-width="2"/><path d="M72,72 H84 M78,66 V78" stroke="#ffd9c8" stroke-width="2.4"/>';
        break;
      case "gift": /* 예물 상자 */
        s += '<rect x="20" y="40" width="60" height="44" rx="4" fill="#b5643a" stroke="#6a3418" stroke-width="2.5"/>';
        s += '<rect x="15" y="32" width="70" height="14" rx="3" fill="#d07a48" stroke="#6a3418" stroke-width="2.5"/>';
        s += '<rect x="45" y="32" width="10" height="52" fill="#e8c67c" stroke="#8a6a2c" stroke-width="1.5"/>';
        s += '<path d="M50,32 Q36,14 28,24 Q36,34 50,32 Q64,14 72,24 Q64,34 50,32 Z" fill="#e8c67c" stroke="#8a6a2c" stroke-width="1.8"/>';
        break;
      case "duel": /* 교차한 칼날 불꽃 */
        s += '<g transform="rotate(-42 50 52)"><line x1="50" y1="90" x2="50" y2="22" stroke="#8a5a2c" stroke-width="4"/><path d="M50,14 L58,36 L50,32 L42,36 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1.4"/></g>';
        s += '<g transform="rotate(42 50 52)"><line x1="50" y1="90" x2="50" y2="22" stroke="#8a5a2c" stroke-width="4"/><path d="M50,14 L58,36 L50,32 L42,36 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1.4"/></g>';
        s += '<path d="M50,42 l3,8 8,3 -8,3 -3,8 -3,-8 -8,-3 8,-3 z" fill="#ffe9a8"/>';
        break;
      case "schemeFire": /* 화계 — 성채에 내리꽂히는 불화살 */
        s += '<rect x="18" y="52" width="64" height="36" fill="#8f8676" stroke="#2a2420" stroke-width="2.4"/>';
        s += '<rect x="18" y="52" width="64" height="7" fill="#b59a78" stroke="#2a2420" stroke-width="2.4"/>';
        s += '<path d="M42,88 V70 Q50,60 58,70 V88 Z" fill="#3a2a20"/>';
        s += '<path d="M50,12 C60,26 70,36 64,52 C58,64 42,64 36,52 C30,36 40,28 50,12 Z" fill="#e2573a"/>';
        s += '<path d="M50,30 C55,38 60,44 57,52 C54,60 46,60 43,52 C40,44 46,38 50,30 Z" fill="#ffd166"/>';
        s += '<g fill="#ffb347"><path d="M22,24 l3,7 7,3 -7,3 -3,7 -3,-7 -7,-3 7,-3 z"/><path d="M82,18 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2 z"/></g>';
        break;
      case "schemeAlien": /* 이간 — 갈라진 서신과 두 화살 */
        s += '<rect x="14" y="30" width="72" height="48" rx="4" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M14,30 L50,54 L86,30" fill="none" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M50,38 L46,48 L54,50 L49,60 L53,68" fill="none" stroke="#7a2018" stroke-width="2.6" stroke-linejoin="round"/>';
        s += '<path d="M24,78 L76,78" stroke="#8a6a2c" stroke-width="2" stroke-dasharray="4 4"/>';
        s += '<circle cx="50" cy="22" r="9" fill="#b23a2c" stroke="#7a2018" stroke-width="2"/><path d="M46,22 H54 M50,18 V26" stroke="#ffd9c8" stroke-width="2"/>';
        break;
      case "schemeRumor": /* 유언비어 — 소문의 물결 */
        s += '<path d="M18,34 H70 Q78,34 78,42 Q78,50 70,50 H44 L32,60 L34,50 H18 Q12,50 12,42 Q12,34 18,34 Z" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M28,42 H62 M34,47 H54" stroke="#8a6a2c" stroke-width="2" opacity=".7"/>';
        s += '<g fill="none" stroke="#c4503c" stroke-width="2.6" stroke-linecap="round"><path d="M24,72 Q34,64 44,72 T64,72 T84,72"/><path d="M30,84 Q40,76 50,84 T70,84"/></g>';
        break;
      case "reinforce": /* 원군 — 동맹군 깃발이 달려온다 */
        s += '<line x1="26" y1="88" x2="26" y2="16" stroke="#8a5a2c" stroke-width="3.4"/>';
        s += '<path d="M26,18 L64,26 L26,42 Z" fill="#c4503c" stroke="#7a2018" stroke-width="1.6"/>';
        s += '<g fill="#3a3430"><circle cx="62" cy="60" r="6"/><path d="M54,88 Q54,68 62,66 Q70,68 70,88 Z"/><circle cx="80" cy="66" r="5"/><path d="M73,90 Q73,72 80,70 Q87,72 87,90 Z"/></g>';
        s += '<path d="M58,30 L86,24 L86,30 L96,20 L86,10 L86,16 L58,22 Z" fill="#f2c94c" stroke="#a37c22" stroke-width="1.4"/>';
        break;
      case "joint": /* 공동 공격 — 두 깃발이 한 성을 향한다 */
        s += '<line x1="18" y1="84" x2="18" y2="20" stroke="#8a5a2c" stroke-width="3"/>';
        s += '<path d="M18,22 L44,28 L18,40 Z" fill="#c4503c"/><line x1="82" y1="84" x2="82" y2="20" stroke="#8a5a2c" stroke-width="3"/>';
        s += '<path d="M82,22 L56,28 L82,40 Z" fill="#2f5f8a"/>';
        s += '<path d="M34,62 L50,56 L50,64 L62,54 L50,44 L50,52 L34,54 Z" fill="#d9b26a" stroke="#8a6a2c" stroke-width="1.2" transform="translate(0,6)"/>';
        s += '<rect x="42" y="74" width="16" height="14" fill="#8f8676" stroke="#2a2420" stroke-width="2"/>';
        break;
      case "breakAlly": /* 동맹 파기 — 찢어진 두루마리 */
        s += '<path d="M12,30 H44 L40,42 L46,54 L40,66 H12 Z" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M88,30 H56 L60,42 L54,54 L60,66 H88 Z" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M44,26 L48,38 L42,48 L50,58 L44,72" fill="none" stroke="#b23a2c" stroke-width="2.4"/>';
        s += '<path d="M56,26 L52,38 L58,48 L50,58 L56,72" fill="none" stroke="#b23a2c" stroke-width="2.4"/>';
        s += '<path d="M22,44 H36 M22,54 H34 M64,44 H78 M66,54 H78" stroke="#8a6a2c" stroke-width="2" opacity=".6"/>';
        break;
      default:
        s += '<circle cx="50" cy="50" r="30" fill="#d9b26a" opacity=".5"/>';
    }
    s += '</svg>';
    return s;
  }

  /* =========================================================
     이벤트 9종 일러스트 (100×100)
     ========================================================= */
  function eventArt(key) {
    var s = '<svg class="ev-art" viewBox="0 0 100 100" aria-hidden="true">';
    switch (key) {
      case "harvest": /* 황금 들녘 + 해 */
        s += '<circle cx="74" cy="22" r="13" fill="#f6d58a"/><circle cx="74" cy="22" r="19" fill="#f6d58a" opacity=".25"/>';
        s += '<path d="M0,78 Q26,62 50,72 T100,70 L100,100 L0,100 Z" fill="#c9a13f"/>';
        s += '<path d="M0,86 Q30,76 60,84 T100,82 L100,100 L0,100 Z" fill="#a37c22"/>';
        s += '<g stroke="#f2c94c" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M20,92 Q20,74 24,58"/><path d="M44,94 Q44,76 46,60"/><path d="M68,92 Q68,76 70,62"/></g>';
        s += '<g fill="#f7dc7a" stroke="#8a6a2c" stroke-width="1"><ellipse cx="24" cy="56" rx="3.6" ry="7"/><ellipse cx="46" cy="58" rx="3.6" ry="7"/><ellipse cx="70" cy="60" rx="3.6" ry="7"/></g>';
        break;
      case "blight": /* 시든 곡식 + 메뚜기 떼 */
        s += '<circle cx="72" cy="24" r="12" fill="#e2a66a" opacity=".8"/>';
        s += '<path d="M0,80 Q30,70 55,78 T100,74 L100,100 L0,100 Z" fill="#7a6a4a"/>';
        s += '<g stroke="#5a4a2c" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M24,92 Q28,74 22,58"/><path d="M50,92 Q46,70 54,52"/></g>';
        s += '<ellipse cx="22" cy="56" rx="4" ry="8" transform="rotate(-20 22 56)" fill="#8a7a52"/><ellipse cx="54" cy="50" rx="4" ry="8" transform="rotate(20 54 50)" fill="#8a7a52"/>';
        s += '<g fill="#3a3a2a"><path d="M64,40 l12,-6 -2,6 8,2 -8,2 2,6 z"/><path d="M78,58 l10,-5 -2,5 7,2 -7,2 2,5 z"/><path d="M58,66 l10,-5 -2,5 7,2 -7,2 2,5 z"/></g>';
        break;
      case "plague": /* 먹구름 + 해골 표식 */
        s += '<g fill="#4a4a5a"><ellipse cx="34" cy="34" rx="22" ry="12"/><ellipse cx="56" cy="28" rx="18" ry="12"/><ellipse cx="74" cy="36" rx="16" ry="10"/><rect x="24" y="36" width="56" height="12" rx="6"/></g>';
        s += '<path d="M44,58 Q42,48 50,48 Q58,48 56,58 L56,72 L44,72 Z" fill="#e8e2d2" stroke="#5a5448" stroke-width="2"/>';
        s += '<circle cx="47" cy="58" r="2.4" fill="#3a3430"/><circle cx="53" cy="58" r="2.4" fill="#3a3430"/>';
        s += '<path d="M46,72 V84 M50,72 V84 M54,72 V84" stroke="#e8e2d2" stroke-width="3" stroke-linecap="round"/>';
        s += '<path d="M50,48 V42 M44,44 L38,38" stroke="#8a8377" stroke-width="2"/>';
        break;
      case "riot": /* 불길 + 군중 */
        s += '<path d="M50,18 C62,34 72,44 66,62 C60,76 40,76 34,62 C28,44 40,36 50,18 Z" fill="#e2573a"/>';
        s += '<path d="M50,38 C56,48 60,52 57,62 C54,70 46,70 43,62 C40,52 46,48 50,38 Z" fill="#ffd166"/>';
        s += '<g fill="#2a2420"><circle cx="24" cy="70" r="7"/><path d="M14,96 Q14,80 24,78 Q34,80 34,96 Z"/><circle cx="76" cy="70" r="7"/><path d="M66,96 Q66,80 76,78 Q86,80 86,96 Z"/></g>';
        s += '<path d="M74,42 L88,22" stroke="#8a5a2c" stroke-width="3" stroke-linecap="round"/><path d="M10,44 L22,26" stroke="#8a5a2c" stroke-width="3" stroke-linecap="round"/>';
        break;
      case "merchant": /* 낙타 + 동전 */
        s += '<path d="M18,82 L24,62 Q28,52 36,56 Q44,46 52,56 Q60,52 64,62 L70,82 M30,82 V92 M58,82 V92 M22,60 Q12,62 14,48 Q22,50 24,60" fill="#c9a13f" stroke="#6a4a1c" stroke-width="2.4" stroke-linejoin="round"/>';
        s += '<circle cx="36" cy="66" r="3" fill="#2a211a"/><circle cx="72" cy="34" r="10" fill="#e8c67c" stroke="#8a6a2c" stroke-width="2"/><rect x="68.5" y="30.5" width="7" height="7" fill="#2a211a"/>';
        s += '<circle cx="20" cy="30" r="7" fill="#e8c67c" stroke="#8a6a2c" stroke-width="2"/>';
        break;
      case "scholar": /* 두루마리 + 붓 */
        s += '<rect x="16" y="34" width="56" height="36" rx="3" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<rect x="10" y="28" width="13" height="48" rx="5" fill="#d9c69c" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M30,44 H62 M30,52 H58 M30,60 H50" stroke="#8a6a2c" stroke-width="2" opacity=".6"/>';
        s += '<line x1="62" y1="86" x2="86" y2="24" stroke="#6a4a2a" stroke-width="4" stroke-linecap="round"/><path d="M86,24 L88,12 L80,20 Z" fill="#2a2420"/>';
        break;
      case "letter": /* 서신 + 날개 */
        s += '<rect x="18" y="38" width="60" height="42" rx="3" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<path d="M18,38 L48,60 L78,38" fill="none" stroke="#8a6a2c" stroke-width="2.4"/>';
        s += '<circle cx="48" cy="60" r="5" fill="#b23a2c"/>';
        s += '<path d="M62,18 Q78,10 92,18 Q80,22 74,30 Q72,22 62,18 Z" fill="#f2eee2" stroke="#9a9484" stroke-width="1.6"/>';
        break;
      case "refugee": /* 집 + 떠도는 사람들 */
        s += '<path d="M14,56 L34,38 L54,56 Z" fill="#8a5a2c"/><rect x="20" y="56" width="28" height="28" fill="#d9c69c" stroke="#6a4a2c" stroke-width="2"/><rect x="30" y="66" width="8" height="18" fill="#5a3a22"/>';
        s += '<g fill="#2a2420"><circle cx="66" cy="58" r="6"/><path d="M58,86 Q58,68 66,66 Q74,68 74,86 Z"/><circle cx="82" cy="64" r="5"/><path d="M75,88 Q75,72 82,70 Q89,72 89,88 Z"/></g>';
        s += '<path d="M64,40 Q50,44 42,40" fill="none" stroke="#b9a98d" stroke-width="2" stroke-dasharray="3 3"/>';
        break;
      case "drill": /* 창·방패 + 과녁 */
        s += '<circle cx="62" cy="42" r="22" fill="#efe2c3" stroke="#8a6a2c" stroke-width="2.4"/><circle cx="62" cy="42" r="14" fill="none" stroke="#b23a2c" stroke-width="2.4"/><circle cx="62" cy="42" r="6" fill="#b23a2c"/>';
        s += '<line x1="14" y1="90" x2="52" y2="34" stroke="#8a5a2c" stroke-width="3.6" stroke-linecap="round"/><path d="M52,34 L64,20 L58,34 L62,38 Z" fill="#dfe6ee" stroke="#5a6470" stroke-width="1.4"/>';
        s += '<path d="M14,70 Q14,58 26,56 Q38,58 38,70 Q38,84 26,88 Q14,84 14,70 Z" fill="#7a808c" stroke="#3a3a44" stroke-width="2.2"/>';
        break;
      default:
        s += '<circle cx="50" cy="50" r="30" fill="#d9b26a" opacity=".5"/>';
    }
    s += '</svg>';
    return s;
  }

  /* =========================================================
     지도 부가물
     ========================================================= */
  function mapFlag(color, x, y, soft) {
    /* 도시 성채 위 깃대 + 깃발 (지도 좌표계) */
    return '<g class="map-flag">' +
      '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - 13) + '" stroke="#4a3a26" stroke-width="1.3"/>' +
      '<g class="flag-cloth"><path d="M' + x + ',' + (y - 13) + ' L' + (x + 12) + ',' + (y - 11) + ' L' + (x + 9) + ',' + (y - 7.5) + ' L' + (x + 12) + ',' + (y - 4) + ' L' + x + ',' + (y - 4) + ' Z" fill="' + (soft || color) + '" stroke="#241c15" stroke-width=".8"/></g>' +
      '</g>';
  }

  /* 출진 경로 (지도 좌표계): 점선 + 이동하는 기병 아이콘 */
  function routeArrow(x1, y1, x2, y2, color) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    /* 시작/끝을 도시 아이콘 밖으로 살짝 뺀다 */
    var sx = x1 + ux * 26, sy = y1 + uy * 26;
    var ex = x2 - ux * 26, ey = y2 - uy * 26;
    var mx = (sx + ex) / 2, my = (sy + ey) / 2;
    var px = -uy, py = ux;
    var a1x = ex - ux * 12 + px * 5.5, a1y = ey - uy * 12 + py * 5.5;
    var a2x = ex - ux * 12 - px * 5.5, a2y = ey - uy * 12 - py * 5.5;
    return '<g class="route">' +
      '<line x1="' + sx + '" y1="' + sy + '" x2="' + ex + '" y2="' + ey + '" stroke="' + color + '" stroke-width="2.6" stroke-dasharray="7 6" stroke-linecap="round" class="route-line"/>' +
      '<polygon points="' + ex.toFixed(1) + ',' + ey.toFixed(1) + ' ' + a1x.toFixed(1) + ',' + a1y.toFixed(1) + ' ' + a2x.toFixed(1) + ',' + a2y.toFixed(1) + '" fill="' + color + '"/>' +
      '<g transform="translate(' + sx.toFixed(1) + ',' + sy.toFixed(1) + ')"><g class="route-rider" style="--dx:' + (ex - sx).toFixed(1) + 'px;--dy:' + (ey - sy).toFixed(1) + 'px">' +
      '<circle r="5.5" fill="' + color + '" stroke="#fff3d8" stroke-width="1.4"/>' +
      '<path d="M0,-3 L3,0 L0,3 L-3,0 Z" fill="#fff3d8"/>' +
      '</g></g></g>';
  }

  /* =========================================================
     지도 — 양피지 배경 · 강 · 성 사이 연결 도로(길)
     ========================================================= */
  var MAP_W = 400, MAP_H = 560;

  /* 강 중심선(지도 좌표). 도로가 강을 건너는 지점은 '도하' 표시를 그린다. */
  var RIVERS = [
    { id: "hwang", hanja: "河", pts: [[8,150],[44,156],[80,158],[120,156],[156,157],[184,159],[220,164],[252,168],[280,170],[300,172],[320,179],[352,190],[392,188]] },
    { id: "jang", hanja: "江", pts: [[6,414],[34,406],[58,404],[84,400],[106,390],[124,384],[146,392],[178,410],[210,412],[238,408],[266,406],[298,400],[330,392],[358,384],[394,366]] }
  ];

  /* 점 목록 → 부드러운 2차 베지어 경로 (중점 잇기) */
  function smoothPath(pts) {
    var d = "M" + pts[0][0] + "," + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += " Q" + pts[i][0] + "," + pts[i][1] + " " + mx.toFixed(1) + "," + my.toFixed(1);
    }
    var last = pts[pts.length - 1];
    d += " L" + last[0] + "," + last[1];
    return d;
  }

  /* smoothPath 와 같은 곡선을 일정 간격 표본으로 뽑는다 */
  function sampleSmooth(pts, step) {
    var out = [[pts[0][0], pts[0][1]]];
    var cur = [pts[0][0], pts[0][1]];
    var i, k, t, u, n, L;
    for (i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      L = Math.hypot(pts[i][0] - cur[0], pts[i][1] - cur[1]) + Math.hypot(mx - pts[i][0], my - pts[i][1]);
      n = Math.max(2, Math.ceil(L / step));
      for (k = 1; k <= n; k++) {
        t = k / n; u = 1 - t;
        out.push([u * u * cur[0] + 2 * u * t * pts[i][0] + t * t * mx, u * u * cur[1] + 2 * u * t * pts[i][1] + t * t * my]);
      }
      cur = [mx, my];
    }
    var last = pts[pts.length - 1];
    L = Math.hypot(last[0] - cur[0], last[1] - cur[1]); n = Math.max(1, Math.ceil(L / step));
    for (k = 1; k <= n; k++) out.push([cur[0] + (last[0] - cur[0]) * k / n, cur[1] + (last[1] - cur[1]) * k / n]);
    return out;
  }

  /* 지도 양피지 배경 (본토·바다·황하·장강·산맥·숲·표기) */
  function mapBackdrop() {
    var hwang = smoothPath(RIVERS[0].pts), jang = smoothPath(RIVERS[1].pts);
    var s = "";
    s += '<rect x="0" y="0" width="' + MAP_W + '" height="' + MAP_H + '" rx="12" fill="url(#pg)"/>';
    s += '<rect x="0" y="0" width="' + MAP_W + '" height="' + MAP_H + '" rx="12" fill="url(#grain)"/>';
    var land = "M26,66 C60,38 120,28 180,32 C232,36 272,24 312,32 C352,40 376,72 376,112 C378,150 380,190 372,230 C366,266 378,300 372,340 C368,384 378,426 364,462 C350,498 312,524 258,536 C208,546 158,534 122,514 C88,496 64,460 50,418 C38,380 32,342 28,302 C22,260 14,222 16,182 C18,142 18,100 26,66 Z";
    s += '<path d="' + land + '" fill="#efe2c3" stroke="#b79e6f" stroke-width="1.6"/>';
    s += '<path d="' + land + '" fill="none" stroke="#8f7448" stroke-width=".6" opacity=".7" transform="translate(1.5,2)"/>';
    /* 바다 (동해·남해) */
    s += '<path d="M376,112 C392,160 398,260 388,340 C382,420 368,508 328,542 C306,560 272,564 238,562 L400,562 L400,112 Z" fill="#9fb3a6" opacity=".5"/>';
    /* 황하 — 흐르는 물결 */
    s += '<path class="river-flow" d="' + hwang + '" fill="none" stroke="#6f95ad" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
    s += '<path class="river-glint" d="' + hwang + '" fill="none" stroke="#e6f4f8" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>';
    /* 장강 — 흐르는 물결 */
    s += '<path class="river-flow late" d="' + jang + '" fill="none" stroke="#6f95ad" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
    s += '<path class="river-glint late" d="' + jang + '" fill="none" stroke="#e6f4f8" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>';
    /* 산맥 */
    s += '<g fill="#9c8660" opacity=".55">' +
      '<path d="M40,238 l8,-13 8,13 z"/><path d="M58,247 l6,-10 6,10 z"/><path d="M74,234 l5,-8 5,8 z"/>' +
      '<path d="M66,326 l8,-13 8,13 z"/><path d="M84,325 l5,-8 5,8 z"/><path d="M102,322 l6,-10 6,10 z"/>' +
      '<path d="M122,236 l7,-11 7,11 z"/><path d="M140,244 l5,-8 5,8 z"/><path d="M156,233 l5,-8 5,8 z"/>' +
      '<path d="M146,362 l7,-11 7,11 z"/><path d="M162,371 l5,-8 5,8 z"/>' +
      '<path d="M232,458 l6,-10 6,10 z"/><path d="M248,468 l5,-8 5,8 z"/>' +
      '<path d="M300,48 l6,-10 6,10 z"/><path d="M316,44 l5,-8 5,8 z"/>' +
      "</g>";
    /* 숲 */
    s += '<g fill="#7f9a6a" opacity=".55">' +
      '<path d="M118,452 l6,-12 6,12 z"/><path d="M134,462 l5,-10 5,10 z"/><path d="M152,470 l4,-8 4,8 z"/>' +
      '<path d="M296,92 l5,-10 5,10 z"/><path d="M306,98 l4,-8 4,8 z"/>' +
      '<path d="M296,270 l5,-10 5,10 z"/><path d="M306,282 l4,-8 4,8 z"/>' +
      "</g>";
    /* 고전 표기 */
    s += '<text x="200" y="548" text-anchor="middle" font-size="9" fill="#8a7550" font-family="serif" letter-spacing="3">中 原 之 圖</text>';
    s += '<text x="382" y="170" text-anchor="middle" font-size="8" fill="#8a7550" font-family="serif">河</text>';
    s += '<text x="386" y="356" text-anchor="middle" font-size="8" fill="#5f8074" font-family="serif">江</text>';
    s += '<text x="34" y="538" text-anchor="middle" font-size="13" fill="#a63a2c" font-family="serif" opacity=".7" transform="rotate(-8 34 538)">群雄割據</text>';
    return s;
  }

  /* ---------- 성 사이 연결 도로 ---------- */
  var ROAD_BENDS = [0, 8, -8, 14, -14, 20, -20, 26, -26, 32, -32, 38, -38, 44, -44, 50, -50];

  function quadGeom(ax, ay, bx, by, bend) {
    var mx = (ax + bx) / 2, my = (ay + by) / 2;
    var dx = bx - ax, dy = by - ay, L = Math.sqrt(dx * dx + dy * dy) || 1;
    return { ax: ax, ay: ay, bx: bx, by: by, cx: mx + (-dy / L) * bend * 2, cy: my + (dx / L) * bend * 2 };
  }
  function quadPoint(g, t) {
    var u = 1 - t;
    return [u * u * g.ax + 2 * u * t * g.cx + t * t * g.bx, u * u * g.ay + 2 * u * t * g.cy + t * t * g.by];
  }
  function rectDist(px, py, x0, y0, x1, y1) {
    var dx = Math.max(x0 - px, 0, px - x1), dy = Math.max(y0 - py, 0, py - y1);
    return Math.sqrt(dx * dx + dy * dy);
  }
  /* 곡선 위 표본과 다른 성(아이콘·이름·병력 글자 상자)과의 최소 간격 */
  function roadClearance(g, a, b) {
    var worst = 1e9;
    for (var i = 0; i < D.CITY_ORDER.length; i++) {
      var id = D.CITY_ORDER[i];
      if (id === a || id === b) continue;
      var c = D.CITIES[id], d = 1e9;
      for (var k = 0; k <= 26; k++) {
        var p = quadPoint(g, k / 26);
        var dc = Math.sqrt((p[0] - c.x) * (p[0] - c.x) + (p[1] - c.y) * (p[1] - c.y));
        if (dc < d) d = dc;
        var di = rectDist(p[0], p[1], c.x - 18, c.y - 24, c.x + 18, c.y + 11);
        if (di < d) d = di;
        var dt = rectDist(p[0], p[1], c.x - 17, c.y + 13, c.x + 17, c.y + 39);
        if (dt < d) d = dt;
      }
      if (d < worst) worst = d;
    }
    return worst;
  }
  function segInt(p1, p2, q1, q2) {
    var x1 = p1[0], y1 = p1[1], x2 = p2[0], y2 = p2[1], x3 = q1[0], y3 = q1[1], x4 = q2[0], y4 = q2[1];
    var d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
    if (Math.abs(d) < 1e-9) return null;
    var t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
    var u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
  }

  var _roadCache = null;
  /* 모든 연결 도로: d(중심→중심 곡선) · hotD(도시 아이콘 밖으로 잘라낸 강조용 곡선) · fords(강 도하 지점) · pts(표본) */
  function roadList() {
    if (_roadCache) return _roadCache;
    var roads = [];
    var riverS = RIVERS.map(function (r) { return { id: r.id, pts: sampleSmooth(r.pts, 2.5) }; });
    var edges = D.EDGES || [];
    edges.forEach(function (pair) {
      var a = pair[0], b = pair[1], A = D.CITIES[a], B = D.CITIES[b];
      var best = null, i, k;
      for (i = 0; i < ROAD_BENDS.length; i++) {
        var g = quadGeom(A.x, A.y, B.x, B.y, ROAD_BENDS[i]);
        var ok = true;
        for (k = 0; k <= 26 && ok; k++) {
          var p = quadPoint(g, k / 26);
          if (p[0] < 10 || p[0] > MAP_W - 10 || p[1] < 10 || p[1] > MAP_H - 35) ok = false;
        }
        if (!ok) continue;
        var cl = roadClearance(g, a, b);
        if (!best || cl > best.cl) best = { g: g, cl: cl };
        if (cl >= 6) { best = { g: g, cl: cl }; break; }
      }
      var geom = best.g;
      var d = "M" + geom.ax + "," + geom.ay + " Q" + geom.cx.toFixed(1) + "," + geom.cy.toFixed(1) + " " + geom.bx + "," + geom.by;

      /* 강조용: 양끝 도시 아이콘 밖으로 잘라낸 부분 곡선 (도착지 화살촉이 아이콘 바깥에 놓이게) */
      var N = 60, pts = [], t0 = 0, t1 = 1;
      for (k = 0; k <= N; k++) pts.push(quadPoint(geom, k / N));
      for (k = 0; k <= N; k++) {
        if (Math.hypot(pts[k][0] - A.x, pts[k][1] - A.y) >= 22) { t0 = k / N; break; }
      }
      for (k = N; k >= 0; k--) {
        if (Math.hypot(pts[k][0] - B.x, pts[k][1] - B.y) >= 24) { t1 = k / N; break; }
      }
      if (t1 - t0 < 0.08) { t0 = 0.1; t1 = 0.9; }
      var P0 = quadPoint(geom, t0), P1 = quadPoint(geom, t1), Pm = quadPoint(geom, (t0 + t1) / 2);
      var hcx = 2 * Pm[0] - (P0[0] + P1[0]) / 2, hcy = 2 * Pm[1] - (P0[1] + P1[1]) / 2;
      var hotD = "M" + P0[0].toFixed(1) + "," + P0[1].toFixed(1) + " Q" + hcx.toFixed(1) + "," + hcy.toFixed(1) + " " + P1[0].toFixed(1) + "," + P1[1].toFixed(1);

      /* 도하 지점: 도로 곡선이 강 중심선을 지나고, 양끝 도시에서 16px 이상 떨어진 곳
         (강가 도시끼리 강을 따라 잇는 길은 수로 그 자체라 도하 표시를 두지 않는다) */
      var fords = [], fine = [];
      var alongRiver = !!(D.RIVER_CITIES && D.RIVER_CITIES[a] && D.RIVER_CITIES[b]);
      for (k = 0; k <= 44; k++) fine.push(quadPoint(geom, k / 44));
      if (!alongRiver) riverS.forEach(function (rv) {
        if (fords.length >= 2) return;
        for (var ii = 0; ii < fine.length - 1; ii++) {
          for (var jj = 0; jj < rv.pts.length - 1; jj++) {
            var it = segInt(fine[ii], fine[ii + 1], rv.pts[jj], rv.pts[jj + 1]);
            if (!it) continue;
            var da = Math.hypot(it[0] - A.x, it[1] - A.y), db = Math.hypot(it[0] - B.x, it[1] - B.y);
            if (da < 16 || db < 16) continue;
            var dup = false;
            for (var q = 0; q < fords.length; q++) { if (Math.hypot(fords[q].x - it[0], fords[q].y - it[1]) < 8) dup = true; }
            if (dup) continue;
            var k0 = Math.max(0, ii - 1), k1 = Math.min(fine.length - 1, ii + 2);
            fords.push({ river: rv.id, x: it[0], y: it[1], x1: fine[k0][0], y1: fine[k0][1], x2: fine[k1][0], y2: fine[k1][1] });
          }
        }
      });
      /* 같은 길 위에 도하 표시가 겹치면 하나만 남긴다 */
      if (fords.length > 1) {
        var kept = [];
        fords.forEach(function (f) {
          var near = false;
          kept.forEach(function (q) { if (Math.hypot(q.x - f.x, q.y - f.y) < 22) near = true; });
          if (!near) kept.push(f);
        });
        fords = kept;
      }

      roads.push({ a: a, b: b, d: d, hotD: hotD, pts: pts, fords: fords, clearance: best.cl });
    });
    _roadCache = roads;
    return roads;
  }

  /* 폭죽/금빛 입자 (엔딩) */
  function celebrate(kind) {
    var s = "";
    if (kind === "victory") {
      for (var i = 0; i < 10; i++) {
        var left = (i * 13 + 6) % 100;
        var delay = ((i * 0.43) % 2.4).toFixed(2);
        var col = ["#f2c94c", "#ff8c3a", "#ffd166", "#e2573a", "#9fe0c0"][i % 5];
        s += '<i class="particle p-firework" style="left:' + left + '%;top:' + (12 + (i * 7) % 40) + '%;animation-delay:' + delay + 's;color:' + col + '"></i>';
      }
      s += '<i class="particle p-gold" style="left:20%;animation-delay:.2s"></i><i class="particle p-gold" style="left:46%;animation-delay:.7s"></i><i class="particle p-gold" style="left:72%;animation-delay:1.1s"></i><i class="particle p-gold" style="left:88%;animation-delay:.5s"></i>';
    } else {
      s += seasonParticles(10);
      s += '<i class="particle p-rain" style="left:12%;animation-delay:.1s"></i><i class="particle p-rain" style="left:34%;animation-delay:.5s"></i><i class="particle p-rain" style="left:58%;animation-delay:.3s"></i><i class="particle p-rain" style="left:78%;animation-delay:.8s"></i><i class="particle p-rain" style="left:92%;animation-delay:.6s"></i>';
    }
    return s;
  }

  var ART = {
    uid: uid,
    battleStage: battleStage,
    unitSprite: unitSprite,
    weaponKind: weaponKind, weaponSvg: weaponSvg, duelSpark: duelSpark,
    fxIcon: fxIcon, eventArt: eventArt, seasonParticles: seasonParticles, seasonName: seasonName,
    mapFlag: mapFlag, routeArrow: routeArrow, celebrate: celebrate,
    lordCol: lordCol, lordSoft: lordSoft,
    MAP_W: MAP_W, MAP_H: MAP_H, RIVERS: RIVERS, mapBackdrop: mapBackdrop, roadList: roadList,
    smoothPath: smoothPath, sampleSmooth: sampleSmooth
  };
  if (typeof module === "object" && module.exports) module.exports = ART;
  root.SG_ART = ART;
})(typeof globalThis !== "undefined" ? globalThis : this);
