/* 삼국지 군웅전 — 인물 초상화 (인라인 SVG 직접 제작)
   · 외부 이미지·CDN·AI 이미지 없음. 모든 초상화는 아래 파츠 조합으로 코드가 직접 그립니다.
   · 주요 군주 9인 + 대표 장수 40여 명은 개별 스펙(SPECS), 나머지 장수는 능력치 계열별 자동 생성. */
(function (root) {
  "use strict";

  var D = root.SG_DATA;

  /* ---------- 색 도우미 ---------- */
  function hexToRgb(h) {
    h = h.replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function shade(hex, f) {
    var c = hexToRgb(hex);
    var t = f < 0 ? 0 : 255, p = Math.abs(f);
    var o = c.map(function (v) { return Math.round((t - v) * p + v); });
    return "#" + o.map(function (v) { var s = Math.max(0, Math.min(255, v)).toString(16); return s.length < 2 ? "0" + s : s; }).join("");
  }

  var SKINS = {
    pale:  { base: "#f4d8bb", shade: "#d6ad8a", line: "#8c5b40" },
    fair:  { base: "#eec49c", shade: "#c99a72", line: "#7d4f36" },
    light: { base: "#f0c9a0", shade: "#cda07a", line: "#80543a" },
    medium:{ base: "#dba67a", shade: "#b57e52", line: "#6d4128" },
    tan:   { base: "#c78a58", shade: "#9c6438", line: "#5a331c" },
    dark:  { base: "#a86e44", shade: "#7f4d2a", line: "#4a2814" },
    red:   { base: "#d98a68", shade: "#b0603f", line: "#6f3320" }
  };
  var HAIRS = { black: "#261e19", grey: "#837c72", white: "#dfdacd", brown: "#4a3222" };

  /* ---------- 개별 스펙 ---------- */
  var SPECS = {
    /* ── 군주 9인 ── */
    cao: {
      face: "square", skin: "fair", hair: "black", brow: "sharp", eyes: "sly", mouth: "smirk",
      beard: "short", hat: "guan", hatCol: "#2c4d73", armor: true
    },
    yubi: {
      face: "long", skin: "light", hair: "black", brow: "calm", eyes: "calm", mouth: "smile",
      beard: "short", hat: "guan", hatCol: "#3f7b4a", armor: false, ear: "long"
    },
    sonchaek: {
      face: "oval", skin: "light", hair: "black", brow: "sharp", eyes: "young", mouth: "smile",
      beard: "none", hat: "band", hatCol: "#b83a2e", armor: true
    },
    wonsso: {
      face: "oval", skin: "fair", hair: "black", brow: "arch", eyes: "keen", mouth: "stern",
      beard: "long", hat: "crown", hatCol: "#c9a13f", armor: false
    },
    yeopo: {
      face: "sharp", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern",
      beard: "goatee", hat: "chimiguan", hatCol: "#3a2f46", plume: "#c0392b", armor: true
    },
    yupyo: {
      face: "oval", skin: "fair", hair: "grey", brow: "arch", eyes: "keen", mouth: "calm",
      beard: "long", hat: "scholar", hatCol: "#d8d0bc", armor: false
    },
    madeung: {
      face: "square", skin: "tan", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern",
      beard: "full", hat: "furhelm", hatCol: "#7a5a3c", plume: "#e8e2d4", armor: true
    },
    yujang: {
      face: "round", skin: "fair", hair: "black", brow: "calm", eyes: "round", mouth: "smile",
      beard: "mustache", hat: "roundcap", hatCol: "#2b2a33", trim: "#4fb39a", armor: false
    },
    gongsom: {
      face: "sharp", skin: "medium", hair: "black", brow: "sharp", eyes: "keen", mouth: "stern",
      beard: "short", hat: "helm", hatCol: "#a3b0c2", plume: "#f2eee2", armor: true
    },

    /* ── 조조군 ── */
    hahudon:  { face: "sharp", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#33557d", plume: "#4b7fb0", armor: true },
    hahuyeon: { face: "sharp", skin: "medium", hair: "black", brow: "sharp", eyes: "keen", mouth: "stern", beard: "short", hat: "helm", hatCol: "#3a4e6b", plume: "#7fb0d8", armor: true },
    join:     { face: "square", skin: "light", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#3d5a7a", plume: "#c95043", armor: true },
    sunok:    { face: "oval", skin: "pale", hair: "black", brow: "calm", eyes: "keen", mouth: "calm", beard: "goatee", hat: "guan", hatCol: "#253c58", armor: false },
    jeonguk:  { face: "long", skin: "fair", hair: "grey", brow: "arch", eyes: "keen", mouth: "stern", beard: "long", hat: "guan", hatCol: "#2f3a4a", armor: false },
    jeonwi:   { face: "square", skin: "dark", hair: "black", brow: "bushy", eyes: "fierce", mouth: "stern", beard: "full", hat: "band", hatCol: "#4a2e22", armor: true },

    /* ── 유비군 ── */
    gwanu:    { face: "long", skin: "red", hair: "black", brow: "sharp", eyes: "keen", mouth: "stern", beard: "long", hat: "band", hatCol: "#3f7b4a", armor: true },
    jangbi:   { face: "square", skin: "tan", hair: "black", brow: "bushy", eyes: "fierce", mouth: "shout", beard: "full", hat: "band", hatCol: "#2f2a26", armor: true },
    michuk:   { face: "round", skin: "fair", hair: "black", brow: "calm", eyes: "calm", mouth: "smile", beard: "mustache", hat: "roundcap", hatCol: "#5a4030", trim: "#d9b26a", armor: false },
    ganyong:  { face: "long", skin: "fair", hair: "black", brow: "thin", eyes: "calm", mouth: "smile", beard: "goatee", hat: "scholar", hatCol: "#e2dcc8", armor: false },
    songeon:  { face: "oval", skin: "fair", hair: "black", brow: "calm", eyes: "calm", mouth: "calm", beard: "mustache", hat: "guan", hatCol: "#40543f", armor: false },

    /* ── 손책군 ── */
    juyu:     { face: "oval", skin: "pale", hair: "black", brow: "arch", eyes: "young", mouth: "smirk", beard: "none", hat: "guan", hatCol: "#3b3550", trim: "#d9b26a", armor: false },
    taesaja:  { face: "square", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#8a3a2e", plume: "#e0b76a", armor: true, extra: "bow" },
    jeongbo:  { face: "square", skin: "tan", hair: "grey", brow: "arch", eyes: "old", mouth: "stern", beard: "long", hat: "helm", hatCol: "#7a3a30", plume: "#d8d0bc", armor: true },
    hwanggae: { face: "square", skin: "tan", hair: "white", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#7a2f28", plume: "#f0e4c8", armor: true },
    handang:  { face: "square", skin: "medium", hair: "black", brow: "thick", eyes: "keen", mouth: "stern", beard: "short", hat: "helm", hatCol: "#9a3a2e", plume: "#e8c98a", armor: true },

    /* ── 원소군 ── */
    anryang:  { face: "square", skin: "tan", hair: "black", brow: "bushy", eyes: "fierce", mouth: "shout", beard: "short", hat: "helm", hatCol: "#b08a2f", plume: "#c0392b", armor: true },
    munchu:   { face: "sharp", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#a37f2a", plume: "#e8e2d4", armor: true },
    janghap:  { face: "oval", skin: "light", hair: "black", brow: "sharp", eyes: "keen", mouth: "calm", beard: "goatee", hat: "helm", hatCol: "#b08a2f", plume: "#4b7fb0", armor: true },
    jeonpung: { face: "long", skin: "fair", hair: "black", brow: "arch", eyes: "keen", mouth: "stern", beard: "long", hat: "guan", hatCol: "#4a3a5e", armor: false },
    gwakdo:   { face: "oval", skin: "fair", hair: "black", brow: "thin", eyes: "sly", mouth: "smirk", beard: "goatee", hat: "roundcap", hatCol: "#3a2f2a", armor: false },
    heoyu:    { face: "long", skin: "fair", hair: "black", brow: "arch", eyes: "sly", mouth: "smirk", beard: "mustache", hat: "scholar", hatCol: "#cfc6ae", armor: false },

    /* ── 여포군 ── */
    jingung:  { face: "oval", skin: "fair", hair: "black", brow: "arch", eyes: "keen", mouth: "stern", beard: "goatee", hat: "scholar", hatCol: "#d8d0bc", armor: false },
    jangryo:  { face: "square", skin: "medium", hair: "black", brow: "sharp", eyes: "keen", mouth: "stern", beard: "short", hat: "helm", hatCol: "#6a3d8a", plume: "#d9b26a", armor: true },
    gosun:    { face: "sharp", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#4a3060", plume: "#8f5cae", armor: true },
    wiseok:   { face: "oval", skin: "light", hair: "black", brow: "thin", eyes: "sly", mouth: "smirk", beard: "mustache", hat: "helm", hatCol: "#5a3a78", armor: true },
    hoseong:  { face: "square", skin: "medium", hair: "brown", brow: "thick", eyes: "keen", mouth: "stern", beard: "short", hat: "helm", hatCol: "#5a3a78", armor: true },

    /* ── 유표군 ── */
    munbing:  { face: "square", skin: "light", hair: "black", brow: "sharp", eyes: "keen", mouth: "stern", beard: "short", hat: "helm", hatCol: "#3f7f8a", plume: "#e8e2d4", armor: true },
    chaemo:   { face: "oval", skin: "fair", hair: "black", brow: "sharp", eyes: "sly", mouth: "smirk", beard: "goatee", hat: "helm", hatCol: "#346a74", plume: "#9fd0d8", armor: true },
    goeryang: { face: "long", skin: "fair", hair: "grey", brow: "arch", eyes: "keen", mouth: "calm", beard: "long", hat: "scholar", hatCol: "#d0c8b4", armor: false },
    hwangjo:  { face: "square", skin: "tan", hair: "grey", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#4a6b70", armor: true },
    hansung:  { face: "oval", skin: "fair", hair: "black", brow: "calm", eyes: "calm", mouth: "calm", beard: "mustache", hat: "guan", hatCol: "#3f6a70", armor: false },

    /* ── 마등군 ── */
    macho:    { face: "oval", skin: "light", hair: "black", brow: "sharp", eyes: "young", mouth: "stern", beard: "none", hat: "helm", hatCol: "#c8d0da", plume: "#f2eee2", armor: true, trim: "#d9b26a" },
    bangdeok: { face: "square", skin: "tan", hair: "black", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "furhelm", hatCol: "#8a6238", plume: "#d8d0bc", armor: true },
    mahyu:    { face: "oval", skin: "medium", hair: "black", brow: "sharp", eyes: "keen", mouth: "calm", beard: "none", hat: "furhelm", hatCol: "#8a6238", armor: true },
    yangheung:{ face: "square", skin: "tan", hair: "brown", brow: "thick", eyes: "fierce", mouth: "stern", beard: "short", hat: "band", hatCol: "#7a4a2a", armor: true },

    /* ── 유장군 ── */
    jangim:   { face: "sharp", skin: "medium", hair: "black", brow: "sharp", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#2f8a6f", plume: "#d9b26a", armor: true, extra: "bow" },
    eoman:    { face: "square", skin: "tan", hair: "white", brow: "arch", eyes: "old", mouth: "stern", beard: "long", hat: "helm", hatCol: "#2a6f5a", plume: "#e8e2d4", armor: true },
    oui:      { face: "round", skin: "fair", hair: "black", brow: "calm", eyes: "calm", mouth: "calm", beard: "mustache", hat: "guan", hatCol: "#2f7a64", armor: true },
    naengpo:  { face: "square", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "shout", beard: "short", hat: "helm", hatCol: "#2f8a6f", plume: "#4fb39a", armor: true },
    yugwe:    { face: "oval", skin: "medium", hair: "black", brow: "calm", eyes: "keen", mouth: "stern", beard: "short", hat: "helm", hatCol: "#28705c", armor: true },

    /* ── 공손찬군 ── */
    gongsowol:{ face: "oval", skin: "light", hair: "black", brow: "sharp", eyes: "young", mouth: "smile", beard: "none", hat: "helm", hatCol: "#9aa7b8", plume: "#e8e2d4", armor: true },
    eomgang:  { face: "square", skin: "medium", hair: "black", brow: "thick", eyes: "fierce", mouth: "shout", beard: "short", hat: "helm", hatCol: "#8f9cb0", plume: "#c0392b", armor: true },
    jeonhae:  { face: "oval", skin: "fair", hair: "black", brow: "calm", eyes: "keen", mouth: "calm", beard: "goatee", hat: "helm", hatCol: "#7f8da3", armor: true },
    gwanjeong:{ face: "long", skin: "fair", hair: "black", brow: "arch", eyes: "sly", mouth: "stern", beard: "goatee", hat: "scholar", hatCol: "#c8c4b4", armor: false },

    /* ── 재야 주요 인재 ── */
    joun:       { face: "oval", skin: "light", hair: "black", brow: "sharp", eyes: "young", mouth: "calm", beard: "none", hat: "helm", hatCol: "#cdd5df", plume: "#f2eee2", armor: true },
    jegalryang: { face: "oval", skin: "pale", hair: "black", brow: "calm", eyes: "keen", mouth: "calm", beard: "goatee", hat: "daoist", hatCol: "#e6e1d2", trim: "#4b7fb0", armor: false, extra: "fan" },
    bangtong:   { face: "long", skin: "medium", hair: "black", brow: "arch", eyes: "sly", mouth: "smirk", beard: "short", hat: "scholar", hatCol: "#4a4038", armor: false },
    seoseo:     { face: "oval", skin: "light", hair: "black", brow: "calm", eyes: "keen", mouth: "calm", beard: "goatee", hat: "scholar", hatCol: "#5a6a7a", armor: false },
    hwangchung: { face: "oval", skin: "tan", hair: "white", brow: "arch", eyes: "old", mouth: "stern", beard: "long", hat: "helm", hatCol: "#9a7a2f", plume: "#c0392b", armor: true, extra: "bow" },
    wiyeon:     { face: "sharp", skin: "medium", hair: "black", brow: "sharp", eyes: "fierce", mouth: "stern", beard: "short", hat: "helm", hatCol: "#4a6b4a", plume: "#79c08a", armor: true },
    gamnyeong:  { face: "sharp", skin: "tan", hair: "black", brow: "sharp", eyes: "fierce", mouth: "smirk", beard: "short", hat: "band", hatCol: "#8a2f28", armor: true, extra: "feather" },
    yukson:     { face: "oval", skin: "fair", hair: "black", brow: "calm", eyes: "young", mouth: "calm", beard: "none", hat: "guan", hatCol: "#3a3a55", trim: "#c95043", armor: true },
    noesok:     { face: "round", skin: "fair", hair: "black", brow: "calm", eyes: "calm", mouth: "smile", beard: "goatee", hat: "roundcap", hatCol: "#3a3550", trim: "#d9b26a", armor: false },
    gangyu:     { face: "oval", skin: "light", hair: "black", brow: "sharp", eyes: "young", mouth: "stern", beard: "none", hat: "helm", hatCol: "#2f8a6f", plume: "#e8e2d4", armor: true },
    baeksu:     { face: "long", skin: "medium", hair: "black", brow: "sharp", eyes: "sly", mouth: "smirk", beard: "goatee", hat: "scholar", hatCol: "#5a4038", armor: false },
    samaui:     { face: "long", skin: "pale", hair: "black", brow: "sharp", eyes: "sly", mouth: "stern", beard: "long", hat: "guan", hatCol: "#2a2f3f", armor: false },
    heojeo:     { face: "square", skin: "tan", hair: "black", brow: "bushy", eyes: "fierce", mouth: "stern", beard: "full", hat: "band", hatCol: "#3a2f2a", armor: true },
    gahudo:     { face: "oval", skin: "medium", hair: "grey", brow: "arch", eyes: "sly", mouth: "smirk", beard: "goatee", hat: "roundcap", hatCol: "#3a3038", armor: false },
    jangro:     { face: "oval", skin: "fair", hair: "black", brow: "calm", eyes: "calm", mouth: "calm", beard: "long", hat: "daoist", hatCol: "#c9a13f", trim: "#b08a2f", armor: false }
  };

  /* ---------- 파츠 드로잉 ---------- */
  function brows(type, col) {
    var l, r, w;
    switch (type) {
      case "sharp": l = "M38,43.4 L47.6,39.2"; r = "M62,43.4 L52.4,39.2"; w = 2.7; break;
      case "thick": l = "M37.8,42 L48,42"; r = "M62.2,42 L52,42"; w = 3.6; break;
      case "bushy": l = "M36.2,43.2 Q41.6,37.2 48,41.4"; r = "M63.8,43.2 Q58.4,37.2 52,41.4"; w = 4.4; break;
      case "arch": l = "M38,42.2 Q43,37.4 48,41"; r = "M62,42.2 Q57,37.4 52,41"; w = 2.3; break;
      case "thin": l = "M39,41.6 Q44,39.4 48,41"; r = "M61,41.6 Q56,39.4 52,41"; w = 1.8; break;
      default: l = "M39,41.6 Q44,39.2 48,41.2"; r = "M61,41.6 Q56,39.2 52,41.2"; w = 2.4;
    }
    return '<path d="' + l + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>' +
      '<path d="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  }

  function eyePair(type) {
    function one(x, side) {
      var s = "";
      switch (type) {
        case "sharp":
          return '<path d="M' + (x - 3.4) + ',46.8 Q' + x + ',43.6 ' + (x + 3.4) + ',46.2 Q' + x + ',49.2 ' + (x - 3.4) + ',46.8 Z" fill="#1e1613"/>' +
            '<circle cx="' + (x + side * 0.9) + '" cy="45.9" r="0.7" fill="#fff" opacity=".85"/>';
        case "fierce":
          return '<ellipse cx="' + x + '" cy="47" rx="3" ry="2.5" fill="#1e1613"/>' +
            '<circle cx="' + (x + side * 1) + '" cy="46" r="0.8" fill="#fff" opacity=".85"/>';
        case "young":
          return '<ellipse cx="' + x + '" cy="46.8" rx="2.9" ry="2.8" fill="#1e1613"/>' +
            '<circle cx="' + (x + side * 1) + '" cy="45.7" r="0.9" fill="#fff"/>' +
            '<circle cx="' + (x - side * 0.9) + '" cy="47.7" r="0.45" fill="#fff" opacity=".6"/>';
        case "keen":
          return '<path d="M' + (x - 3.2) + ',47 Q' + x + ',44.4 ' + (x + 3.2) + ',46.4 Q' + x + ',48.4 ' + (x - 3.2) + ',47 Z" fill="#1e1613"/>' +
            '<path d="M' + (x - 3.4) + ',45.6 L' + (x + 3.2) + ',44.8" fill="none" stroke="#1e1613" stroke-width="1.1" opacity=".65"/>';
        case "sly":
          return '<path d="M' + (x - 3.2) + ',47.4 Q' + x + ',44.4 ' + (x + 3.2) + ',46.8 Q' + x + ',49.2 ' + (x - 3.2) + ',47.4 Z" fill="#1e1613"/>' +
            '<path d="M' + (x - 3.6) + ',45.2 L' + (x + 3.2) + ',44.2" fill="none" stroke="#1e1613" stroke-width="1.5" stroke-linecap="round"/>';
        case "old":
          return '<ellipse cx="' + x + '" cy="47" rx="2.4" ry="1.9" fill="#1e1613"/>' +
            '<path d="M' + (x + side * -4.2) + ',50 L' + (x + side * -5.6) + ',51.4" fill="none" stroke="' + "#8a6a52" + '" stroke-width="0.9"/>' +
            '<path d="M' + (x + side * -3.8) + ',46.4 L' + (x + side * -5.2) + ',45.4" fill="none" stroke="#8a6a52" stroke-width="0.8"/>';
        case "round":
          return '<circle cx="' + x + '" cy="47" r="2.7" fill="#1e1613"/>' +
            '<circle cx="' + (x + side * 0.9) + '" cy="46" r="0.8" fill="#fff" opacity=".85"/>';
        default: // calm
          return '<ellipse cx="' + x + '" cy="47" rx="2.6" ry="2.2" fill="#1e1613"/>' +
            '<circle cx="' + (x + side * 0.8) + '" cy="46.1" r="0.7" fill="#fff" opacity=".85"/>';
      }
    }
    return one(42.5, 1) + one(57.5, -1);
  }

  function mouthShape(type, col) {
    switch (type) {
      case "smile": return '<path d="M45,57.6 Q50,61.6 55,57.6" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/>';
      case "smirk": return '<path d="M45,58.8 Q50.5,60.8 56,57.2" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/>';
      case "shout": return '<ellipse cx="50" cy="58.8" rx="3.2" ry="2.5" fill="#4f241d"/>';
      case "calm": return '<path d="M46,58.6 L54,58.6" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linecap="round"/>';
      default: return '<path d="M45,58.6 L55,58.6" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/>';
    }
  }

  function beardShape(type, col) {
    switch (type) {
      case "mustache":
        return '<path d="M50,54.2 Q45.4,53.8 42.2,57" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path d="M50,54.2 Q54.6,53.8 57.8,57" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round"/>';
      case "goatee":
        return '<path d="M50,54.2 Q45.4,53.8 42.2,57" fill="none" stroke="' + col + '" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M50,54.2 Q54.6,53.8 57.8,57" fill="none" stroke="' + col + '" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M46.8,61.5 Q50,71.5 53.2,61.5 Z" fill="' + col + '"/>';
      case "short":
        return '<path d="M50,54.4 Q45.4,54 42.2,57.2" fill="none" stroke="' + col + '" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M50,54.4 Q54.6,54 57.8,57.2" fill="none" stroke="' + col + '" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M40.5,58 Q50,69.5 59.5,58 Q50,63.4 40.5,58 Z" fill="' + col + '"/>';
      case "full":
        return '<path d="M33.5,48 C33,63 40,74 50,76 C60,74 67,63 66.5,48 C63,58 58,61.5 50,61.5 C42,61.5 37,58 33.5,48 Z" fill="' + col + '"/>' +
          '<path d="M50,54.2 Q45.4,53.8 42.2,57" fill="none" stroke="' + shade(col === HAIRS.white ? "#ffffff" : col, 0.18) + '" stroke-width="2" stroke-linecap="round"/>' +
          '<path d="M50,54.2 Q54.6,53.8 57.8,57" fill="none" stroke="' + shade(col === HAIRS.white ? "#ffffff" : col, 0.18) + '" stroke-width="2" stroke-linecap="round"/>';
      case "long":
        return '<path d="M37,56 C36.5,70 42,83 50,90 C58,83 63.5,70 63,56 C59,62 54,64.5 50,64.5 C46,64.5 41,62 37,56 Z" fill="' + col + '"/>' +
          '<path d="M50,54.2 Q45.4,53.8 42.2,57" fill="none" stroke="' + shade(col === HAIRS.white ? "#ffffff" : col, 0.16) + '" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M50,54.2 Q54.6,53.8 57.8,57" fill="none" stroke="' + shade(col === HAIRS.white ? "#ffffff" : col, 0.16) + '" stroke-width="2.1" stroke-linecap="round"/>';
      case "split":
        return '<path d="M40,56 C37.5,66 38,76 41.5,84 C42.5,74 44,66 47,61 Z" fill="' + col + '"/>' +
          '<path d="M60,56 C62.5,66 62,76 58.5,84 C57.5,74 56,66 53,61 Z" fill="' + col + '"/>' +
          '<path d="M50,54.2 Q45.4,53.8 42.2,57" fill="none" stroke="' + col + '" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M50,54.2 Q54.6,53.8 57.8,57" fill="none" stroke="' + col + '" stroke-width="2.1" stroke-linecap="round"/>';
      default: return "";
    }
  }

  function headShape(face, skin, skinShade) {
    switch (face) {
      case "round": return '<ellipse cx="50" cy="47" rx="19" ry="18" fill="' + skin + '"/>';
      case "square": return '<rect x="33" y="27" width="34" height="38" rx="11" fill="' + skin + '"/>';
      case "long": return '<ellipse cx="50" cy="46" rx="14.5" ry="20.5" fill="' + skin + '"/>';
      case "sharp": return '<path d="M50,26 L63,31 L66,45 L59,61 L50,66.5 L41,61 L34,45 L37,31 Z" fill="' + skin + '" stroke="' + skin + '" stroke-width="2.4" stroke-linejoin="round"/>';
      default: return '<ellipse cx="50" cy="45" rx="16" ry="19" fill="' + skin + '"/>';
    }
  }

  function hatShape(kind, hatCol, hatDark, trim, plume) {
    var s = "";
    switch (kind) {
      case "guan":
        s += '<path d="M34,33 C34,21 41,15 50,15 C59,15 66,21 66,33 Z" fill="' + hatCol + '"/>' +
          '<rect x="46" y="8" width="8" height="10" rx="2" fill="' + hatCol + '"/>' +
          '<rect x="42.5" y="17" width="15" height="3" rx="1.5" fill="' + trim + '"/>' +
          '<circle cx="50" cy="11.5" r="1.8" fill="' + trim + '"/>' +
          '<rect x="31.5" y="28.5" width="37" height="6.5" rx="2.5" fill="' + hatDark + '"/>';
        break;
      case "scholar":
        s += '<path d="M43,15 L39,8 L50,12 L61,8 L57,15 Z" fill="' + hatDark + '"/>' +
          '<path d="M34,33 C34,21 41,14 50,14 C59,14 66,21 66,33 Z" fill="' + hatCol + '"/>' +
          '<rect x="32" y="28.5" width="36" height="5.5" rx="2" fill="' + hatDark + '"/>' +
          '<path d="M36,31 C32,37 30,42 30,47" fill="none" stroke="' + hatCol + '" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M64,31 C68,37 70,42 70,47" fill="none" stroke="' + hatCol + '" stroke-width="2.4" stroke-linecap="round"/>';
        break;
      case "roundcap":
        s += '<ellipse cx="50" cy="24.5" rx="17.5" ry="12" fill="' + hatCol + '"/>' +
          '<rect x="32" y="28" width="36" height="5.5" rx="2" fill="' + hatDark + '"/>' +
          '<circle cx="50" cy="12.5" r="2.8" fill="' + trim + '"/>';
        break;
      case "crown":
        s += '<path d="M35,31 L37,14 L44.5,20 L50,7 L55.5,20 L63,14 L65,31 Z" fill="' + hatCol + '"/>' +
          '<rect x="33" y="27" width="34" height="6" rx="2" fill="' + hatDark + '"/>' +
          '<circle cx="50" cy="15.5" r="2.2" fill="#c0392b"/>' +
          '<circle cx="42" cy="22.5" r="1.6" fill="#4b7fb0"/>' +
          '<circle cx="58" cy="22.5" r="1.6" fill="#4b7fb0"/>';
        break;
      case "helm":
        s += '<path d="M31,35 C31,19 40,12 50,12 C60,12 69,19 69,35 Z" fill="' + hatCol + '"/>' +
          '<rect x="28.5" y="30.5" width="43" height="5.5" rx="2.5" fill="' + hatDark + '"/>' +
          '<rect x="48.5" y="6" width="3" height="9" rx="1" fill="' + trim + '"/>' +
          '<path d="M30,36 L30,48 L35,48 L35,36 Z" fill="' + hatDark + '"/>' +
          '<path d="M70,36 L70,48 L65,48 L65,36 Z" fill="' + hatDark + '"/>';
        if (plume) s += '<path d="M50,7 C43,1 33,1 27,7 C35,6 42,8 46,12 Z" fill="' + plume + '"/>';
        break;
      case "furhelm":
        s += '<path d="M31,35 C31,19 40,12 50,12 C60,12 69,19 69,35 Z" fill="' + hatCol + '"/>' +
          '<path d="M27,33 Q32,26 38,31 Q44,25 50,30 Q56,25 62,31 Q68,26 73,33" fill="none" stroke="' + shade(hatCol, -0.25) + '" stroke-width="5.2" stroke-linecap="round"/>' +
          '<rect x="48.5" y="6" width="3" height="8" rx="1" fill="' + trim + '"/>' +
          '<path d="M30,36 L30,46 L35,46 L35,36 Z" fill="' + hatDark + '"/>' +
          '<path d="M70,36 L70,46 L65,46 L65,36 Z" fill="' + hatDark + '"/>';
        if (plume) s += '<path d="M50,7 C43,1 33,1 27,7 C35,6 42,8 46,12 Z" fill="' + plume + '"/>';
        break;
      case "chimiguan":
        if (plume) {
          s += '<path d="M44,19 C32,5 16,2 3,14" fill="none" stroke="' + plume + '" stroke-width="3.8" stroke-linecap="round"/>' +
            '<path d="M44,19 C33,11 19,10 9,20" fill="none" stroke="' + plume + '" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
            '<path d="M56,19 C68,5 84,2 97,14" fill="none" stroke="' + plume + '" stroke-width="3.8" stroke-linecap="round"/>' +
            '<path d="M56,19 C67,11 81,10 91,20" fill="none" stroke="' + plume + '" stroke-width="2" stroke-linecap="round" opacity=".8"/>';
        }
        s += '<path d="M35,32 C35,22 41,17 50,17 C59,17 65,22 65,32 Z" fill="' + hatCol + '"/>' +
          '<rect x="46.5" y="9" width="7" height="10" rx="2" fill="' + trim + '"/>' +
          '<circle cx="50" cy="13" r="2" fill="#c0392b"/>' +
          '<rect x="32.5" y="28" width="35" height="5.5" rx="2" fill="' + hatDark + '"/>';
        break;
      case "daoist":
        s += '<rect x="44" y="5" width="12" height="10" rx="2.5" fill="' + hatCol + '"/>' +
          '<path d="M44,10 L56,10" fill="none" stroke="' + hatDark + '" stroke-width="1.6"/>' +
          '<path d="M34,33 C34,21 41,14 50,14 C59,14 66,21 66,33 Z" fill="' + hatCol + '"/>' +
          '<rect x="32" y="28.5" width="36" height="5.5" rx="2" fill="' + hatDark + '"/>';
        break;
      case "band":
        s += '<rect x="32.5" y="28" width="35" height="5.5" rx="2.5" fill="' + hatCol + '"/>' +
          '<path d="M50,31 L57,26.5 L58.5,32.5 Z" fill="' + trim + '"/>' +
          '<path d="M66,31 L76,35 L73,41 L65,35 Z" fill="' + hatCol + '"/>' +
          '<path d="M66,33 L74,43 L69,45 L64,36 Z" fill="' + hatDark + '"/>';
        break;
      default:
        break;
    }
    return s;
  }

  /* ---------- 자동 스펙 (능력치 계열 + 이름 해시) ---------- */
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngFrom(seed) {
    var st = (seed || 1) >>> 0;
    return function () { st = (Math.imul(st, 1664525) + 1013904223) >>> 0; return st / 4294967296; };
  }

  function autoSpec(gid) {
    var gn = D.GENERALS[gid];
    var r = rngFrom(hashStr(gid) ^ 0x9e3779b9);
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    var arche = gn.w >= 85 ? "warrior" : gn.i >= 82 ? "strategist" : gn.p >= 76 ? "civil" : "officer";
    var sp = { skin: pick(["fair", "light", "medium", "tan"]), hair: pick(["black", "black", "black", "brown", "grey"]), trim: "#d9b26a" };
    if (arche === "warrior") {
      sp.face = pick(["square", "sharp", "oval"]); sp.brow = pick(["thick", "sharp", "bushy"]);
      sp.eyes = pick(["fierce", "keen", "sharp"]); sp.beard = pick(["short", "full", "goatee", "none"]);
      sp.hat = pick(["helm", "helm", "band"]); sp.armor = true;
      sp.hatCol = sp.hat === "band" ? pick(["#4a3a30", "#6a2f28", "#3a4a3a"]) : pick(["#4a5a6e", "#6a4a3a", "#3a4a5a", "#5a4a68"]);
      sp.plume = pick(["#c0392b", "#d9b26a", "#e8e2d4", "#4b7fb0"]);
      sp.mouth = pick(["stern", "stern", "shout"]);
    } else if (arche === "strategist") {
      sp.face = pick(["oval", "long"]); sp.brow = pick(["calm", "arch", "thin"]);
      sp.eyes = pick(["keen", "calm", "sly"]); sp.beard = pick(["goatee", "long", "mustache", "none"]);
      sp.hat = pick(["scholar", "guan", "daoist"]); sp.armor = false;
      sp.hatCol = sp.hat === "scholar" ? pick(["#d8d0bc", "#c8c4b4", "#5a6a7a"]) : pick(["#2f3a4a", "#3a3550", "#40543f"]);
      sp.mouth = pick(["calm", "stern", "smirk"]);
    } else if (arche === "civil") {
      sp.face = pick(["oval", "round", "long"]); sp.brow = pick(["calm", "thin", "arch"]);
      sp.eyes = pick(["calm", "keen", "round"]); sp.beard = pick(["mustache", "goatee", "long"]);
      sp.hat = pick(["guan", "roundcap", "scholar"]); sp.armor = false;
      sp.hatCol = sp.hat === "scholar" ? "#d0c8b4" : pick(["#2b2a33", "#3a3038", "#2f3a4a"]);
      sp.mouth = pick(["calm", "smile"]);
    } else {
      sp.face = pick(["oval", "square", "round"]); sp.brow = pick(["calm", "thick", "sharp"]);
      sp.eyes = pick(["calm", "keen", "young"]); sp.beard = pick(["none", "short", "mustache", "goatee"]);
      sp.hat = pick(["band", "helm", "roundcap"]); sp.armor = r() < 0.5;
      sp.hatCol = pick(["#4a3a30", "#3a4a5a", "#5a4a3a", "#2b2a33"]);
      sp.plume = pick(["#c0392b", "#d9b26a", "#e8e2d4"]);
      sp.mouth = pick(["calm", "stern"]);
    }
    return sp;
  }

  /* 군주 id → 그 군주의 대표 장수(lead) id 로도 초상화를 찾을 수 있게 */
  function resolveId(gid) {
    if (D.GENERALS[gid]) return gid;
    if (D.LORDS && D.LORDS[gid]) {
      var lead = D.generalIdsOf(gid).filter(function (id) { return D.GENERALS[id].lead; })[0];
      if (lead) return lead;
    }
    return gid;
  }

  function specOf(rawId) {
    var gid = resolveId(rawId);
    var gn = D.GENERALS[gid];
    if (!gn) return null;
    var sp = SPECS[gid] || autoSpec(gid);
    var lord = gn.lord !== "wild" && D.LORDS[gn.lord] ? D.LORDS[gn.lord] : null;
    var baseCol = lord ? lord.color : "#6a6258";
    var out = {
      face: sp.face || "oval", skin: sp.skin || "fair", hair: sp.hair || "black",
      brow: sp.brow || "calm", eyes: sp.eyes || "calm", mouth: sp.mouth || "calm",
      beard: sp.beard || "none", hat: sp.hat || "guan",
      hatCol: sp.hatCol || "#3a3430", trim: sp.trim || "#d9b26a", plume: sp.plume || null,
      armor: !!sp.armor, ear: sp.ear || "normal", extra: sp.extra || null,
      mark: sp.mark !== undefined ? sp.mark : (lord ? lord.mark : ""),
      bg: sp.bg || baseCol, isLord: !!gn.lead, wild: gn.lord === "wild"
    };
    out.hatDark = shade(out.hatCol, -0.3);
    return out;
  }

  /* ---------- SVG 조립 ---------- */
  function svg(gid, opts) {
    var sp = specOf(gid);
    if (!sp) return "";
    opts = opts || {};
    var sk = SKINS[sp.skin] || SKINS.fair;
    var hairCol = HAIRS[sp.hair] || HAIRS.black;
    var bg = sp.wild ? "#5b544a" : sp.bg;
    var bgDark = shade(bg, -0.46);
    var cloth = shade(bg, 0.06);
    var clothDark = shade(bg, -0.3);
    var isBearded = sp.beard !== "none";
    var beardCol = hairCol;

    var s = "";
    /* 배경 */
    s += '<rect width="100" height="100" fill="' + bgDark + '"/>';
    s += '<circle cx="76" cy="20" r="36" fill="' + shade(bg, 0.3) + '" opacity=".35"/>';
    if (sp.mark) {
      s += '<text x="83" y="37" text-anchor="middle" font-size="31" font-weight="700" font-family="serif" fill="#ffffff" opacity=".15">' + sp.mark + '</text>';
    }
    s += '<path d="M0,84 Q30,76 58,82 T100,78 L100,100 L0,100 Z" fill="#000" opacity=".18"/>';

    /* 무기/소품 (몸 뒤) */
    if (sp.extra === "bow") {
      s += '<path d="M16,100 C4,82 5,62 16,50" fill="none" stroke="#9a6a34" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M16,50 L21,100" fill="none" stroke="#e8dcc0" stroke-width="1"/>';
    }

    /* 몸 */
    if (sp.armor) {
      s += '<path d="M10,100 C12,86 26,79 42,77 L58,77 C74,79 88,86 90,100 Z" fill="' + cloth + '"/>' +
        '<path d="M10,100 C11,88 20,81 33,80 L33,100 Z" fill="' + clothDark + '"/>' +
        '<path d="M90,100 C89,88 80,81 67,80 L67,100 Z" fill="' + clothDark + '"/>' +
        '<path d="M42,77 L50,90 L58,77" fill="none" stroke="' + sp.trim + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="37" cy="88" r="1.7" fill="' + sp.trim + '"/><circle cx="63" cy="88" r="1.7" fill="' + sp.trim + '"/>' +
        '<circle cx="37" cy="95" r="1.7" fill="' + sp.trim + '"/><circle cx="63" cy="95" r="1.7" fill="' + sp.trim + '"/>';
    } else {
      s += '<path d="M12,100 C14,85 28,79 42,77 L58,77 C72,79 86,85 88,100 Z" fill="' + cloth + '"/>' +
        '<path d="M42,77 L50,92 L58,77 Z" fill="#e9dec6"/>' +
        '<path d="M42,77 L50,92 L58,77" fill="none" stroke="' + shade(cloth, -0.35) + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M24,100 C26,90 32,84 38,81" fill="none" stroke="' + sp.trim + '" stroke-width="1.6" opacity=".65"/>' +
        '<path d="M76,100 C74,90 68,84 62,81" fill="none" stroke="' + sp.trim + '" stroke-width="1.6" opacity=".65"/>';
    }

    /* 목 */
    s += '<rect x="43" y="64" width="14" height="16" rx="4" fill="' + sk.shade + '"/>';

    /* 귀 */
    if (sp.ear === "long") {
      s += '<ellipse cx="31.5" cy="51" rx="4.2" ry="11" fill="' + sk.base + '"/>' +
        '<ellipse cx="68.5" cy="51" rx="4.2" ry="11" fill="' + sk.base + '"/>' +
        '<path d="M31.5,46 C29.5,51 30,56 32,59" fill="none" stroke="' + sk.line + '" stroke-width="1.2" opacity=".6"/>' +
        '<path d="M68.5,46 C70.5,51 70,56 68,59" fill="none" stroke="' + sk.line + '" stroke-width="1.2" opacity=".6"/>';
    } else {
      s += '<ellipse cx="33.2" cy="48" rx="3.6" ry="6.6" fill="' + sk.base + '"/>' +
        '<ellipse cx="66.8" cy="48" rx="3.6" ry="6.6" fill="' + sk.base + '"/>';
    }

    /* 얼굴 */
    s += headShape(sp.face, sk.base, sk.shade);

    /* 머리카락 (관 아래로 보이는 부분) */
    if (sp.hat === "band" || sp.hat === "guan" || sp.hat === "helm" || sp.hat === "furhelm" || sp.hat === "chimiguan") {
      s += '<path d="M34,42 C34,29 41,22 50,22 C59,22 66,29 66,42 C63,33 58,30 50,30 C42,30 37,33 34,42 Z" fill="' + hairCol + '"/>';
    }
    if (sp.hat !== "helm" && sp.hat !== "furhelm" && sp.hat !== "chimiguan" && sp.hat !== "band" && sp.hat !== "roundcap") {
      /* 관모 위로 자연스럽게 이어지는 머리 */
      s += '<path d="M33.5,42 C33,28 40,21 50,21 C60,21 67,28 66.5,42 C64,33 59,29 50,29 C41,29 36,33 33.5,42 Z" fill="' + hairCol + '"/>';
    }
    /* 구레나룻 */
    s += '<rect x="33.6" y="38" width="3" height="11" rx="1.5" fill="' + hairCol + '"/>' +
      '<rect x="63.4" y="38" width="3" height="11" rx="1.5" fill="' + hairCol + '"/>';

    /* 이목구비 */
    s += brows(sp.brow, hairCol);
    s += eyePair(sp.eyes);
    s += '<path d="M50,47 L48.9,53.2 L51.8,53.8" fill="none" stroke="' + sk.shade + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
    if (isBearded) s += beardShape(sp.beard, beardCol);
    var mouthCol = (sp.beard === "full") ? "#7a4034" : "#6b3a2c";
    s += mouthShape(sp.mouth, mouthCol);

    /* 관·투구 */
    s += hatShape(sp.hat, sp.hatCol, sp.hatDark, sp.trim, sp.plume);

    /* 소품 (앞) */
    if (sp.extra === "fan") {
      s += '<path d="M13,100 C10,87 15,77 26,73 C25,84 23,93 24,100 Z" fill="#f6f1e4" stroke="#c9b995" stroke-width="1"/>' +
        '<path d="M21,100 L15,80 M22,100 L19,78 M23,100 L23,77" fill="none" stroke="#c9b995" stroke-width="0.8"/>';
    }
    if (sp.extra === "feather") {
      s += '<path d="M63,30 C70,22 80,18 90,20 C82,24 76,30 68,34 Z" fill="#e8e2d4" stroke="#b8ae98" stroke-width=".8"/>';
    }

    return '<svg class="pt-svg' + (opts.cls ? " " + opts.cls : "") + '" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"' +
      (opts.style ? ' style="' + opts.style + '"' : "") + '>' +
      (opts.flip ? '<g transform="translate(100,0) scale(-1,1)">' + s + '</g>' : s) + '</svg>';
  }

  /* 원형/사각 프레임을 씌운 초상화 조각 */
  function badge(gid, cls, flip) {
    return '<span class="pt ' + (cls || "") + '">' + svg(gid, { flip: !!flip }) + '</span>';
  }

  var API = {
    svg: svg, badge: badge, spec: specOf, resolve: resolveId,
    hasSpec: function (id) { return !!SPECS[resolveId(id)]; },
    specCount: Object.keys(SPECS).length, shade: shade
  };
  if (typeof module === "object" && module.exports) module.exports = API;
  root.SG_PORTRAIT = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
