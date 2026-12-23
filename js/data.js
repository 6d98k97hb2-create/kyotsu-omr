(function() {
  'use strict';
  const KT = window.KT = window.KT || {};

  // =========================================================
  // 0. Selected PWA Icon 03 (Portrait Oval OMR + Pencil)
  // =========================================================
  KT.PWA_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' +
    '<rect width="512" height="512" rx="112" fill="#11161f"/>' +
    '<g transform="translate(0,18)" fill="none" stroke-width="18">' +
      '<rect x="-24" y="210" width="76" height="132" rx="38" stroke="#06b6d4"/>' +
      '<rect x="76" y="210" width="76" height="132" rx="38" stroke="#f8fafc"/>' +
      '<rect x="176" y="210" width="76" height="132" rx="38" fill="#06b6d4" stroke="#06b6d4"/>' +
      '<rect x="276" y="210" width="76" height="132" rx="38" stroke="#f8fafc"/>' +
      '<rect x="376" y="210" width="76" height="132" rx="38" stroke="#06b6d4"/>' +
      '<rect x="476" y="210" width="76" height="132" rx="38" stroke="#06b6d4"/>' +
    '</g>' +
    '<g transform="translate(342,96) rotate(45)">' +
      '<rect x="0" y="0" width="54" height="168" rx="8" fill="#f8fafc"/>' +
      '<rect x="0" y="0" width="54" height="28" rx="6" fill="#cbd5e1"/>' +
      '<polygon points="0,168 54,168 27,228" fill="#f8fafc"/>' +
      '<polygon points="18,208 36,208 27,228" fill="#06b6d4"/>' +
    '</g>' +
  '</svg>';
  KT.PWA_ICON_DATA_URL = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(KT.PWA_ICON_SVG);

  KT.renderPwaIconSvg = function(size, radius) {
    const s = size || 24;
    const r = radius != null ? radius : 6;
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="' + s + '" height="' + s + '" ' +
      'style="border-radius:' + r + 'px;display:block;flex-shrink:0" aria-hidden="true">' +
        '<rect width="512" height="512" rx="112" fill="#11161f"/>' +
        '<g transform="translate(0,18)" fill="none" stroke-width="18">' +
          '<rect x="-24" y="210" width="76" height="132" rx="38" stroke="#06b6d4"/>' +
          '<rect x="76" y="210" width="76" height="132" rx="38" stroke="#f8fafc"/>' +
          '<rect x="176" y="210" width="76" height="132" rx="38" fill="#06b6d4" stroke="#06b6d4"/>' +
          '<rect x="276" y="210" width="76" height="132" rx="38" stroke="#f8fafc"/>' +
          '<rect x="376" y="210" width="76" height="132" rx="38" stroke="#06b6d4"/>' +
          '<rect x="476" y="210" width="76" height="132" rx="38" stroke="#06b6d4"/>' +
        '</g>' +
        '<g transform="translate(342,96) rotate(45)">' +
          '<rect x="0" y="0" width="54" height="168" rx="8" fill="#f8fafc"/>' +
          '<rect x="0" y="0" width="54" height="28" rx="6" fill="#cbd5e1"/>' +
          '<polygon points="0,168 54,168 27,228" fill="#f8fafc"/>' +
          '<polygon points="18,208 36,208 27,228" fill="#06b6d4"/>' +
        '</g>' +
      '</svg>'
    );
  };

  // =========================================================
  // 1. Sharp Inline SVG Icon Library (Zero Emoji)
  // =========================================================
  function svg(paths, size) {
    const s = size || 16;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  KT.ICONS = {
    grid: (s) => svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>', s),
    play: (s) => svg('<polygon points="6 4 20 12 6 20 6 4"/>', s),
    pause: (s) => svg('<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>', s),
    clock: (s) => svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', s),
    check: (s) => svg('<polyline points="20 6 9 17 4 12"/>', s),
    x: (s) => svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', s),
    flag: (s) => svg('<path d="M5 21V4"/><path d="M5 4h12l-2.5 5L17 14H5"/>', s),
    help: (s) => svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4"/><line x1="12" y1="17.5" x2="12.01" y2="17.5"/>', s),
    sliders: (s) => svg('<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="11" cy="18" r="2"/>', s),
    settings: (s) => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', s),
    chart: (s) => svg('<line x1="4" y1="20" x2="20" y2="20"/><polyline points="5 15 10 10 14 13 19 6"/>', s),
    book: (s) => svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', s),
    database: (s) => svg('<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>', s),
    moon: (s) => svg('<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>', s),
    sun: (s) => svg('<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.9" y1="4.9" x2="6.3" y2="6.3"/><line x1="17.7" y1="17.7" x2="19.1" y2="19.1"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.9" y1="19.1" x2="6.3" y2="17.7"/><line x1="17.7" y1="6.3" x2="19.1" y2="4.9"/>', s),
    save: (s) => svg('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>', s),
    trash: (s) => svg('<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>', s),
    plus: (s) => svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', s),
    link: (s) => svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', s),
    scissors: (s) => svg('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>', s),
    alert: (s) => svg('<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>', s),
    volumeOn: (s) => svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>', s),
    volumeOff: (s) => svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>', s),
    camera: (s) => svg('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', s),
    download: (s) => svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', s),
    chevronLeft: (s) => svg('<polyline points="15 18 9 12 15 6"/>', s),
    chevronRight: (s) => svg('<polyline points="9 18 15 12 9 6"/>', s),
    edit: (s) => svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>', s),
    fileText: (s) => svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>', s),
    external: (s) => svg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>', s),
    search: (s) => svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', s),
    keyboard: (s) => svg('<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="6" y1="9" x2="6.01" y2="9"/><line x1="10" y1="9" x2="10.01" y2="9"/><line x1="14" y1="9" x2="14.01" y2="9"/><line x1="18" y1="9" x2="18.01" y2="9"/><line x1="7" y1="15" x2="17" y2="15"/>', s)
  };

  // =========================================================
  // 2. Exam Types & Unified Abbreviations
  // =========================================================
  KT.EXAM_TYPES = ['市販問題集', '模試', '講習', '突破S', '共テ', 'セ試', 'その他'];

  KT.abbrExamType = function(year, examType) {
    if (examType === '市販問題集') return '問題集';
    if (examType && examType !== '') return examType;
    const y = Number(year) || 2026;
    return y >= 2021 ? '共テ' : 'セ試';
  };

  KT.abbrSession = function(session) {
    if (session === '本試験' || session === '本') return '本';
    if (session === '追試験' || session === '追') return '追';
    return session || '';
  };

  // =========================================================
  // 3. Column Presets & Official DNC Spec Matrix
  // =========================================================
  KT.COL_PRESETS = {
    gen10:  { key: 'gen10',  label: '一般10列 (1-0)',            cols: ['1','2','3','4','5','6','7','8','9','0'] },
    gen09:  { key: 'gen09',  label: '0始まり10列 (0-9)',         cols: ['0','1','2','3','4','5','6','7','8','9'] },
    math11: { key: 'math11', label: '数学 新11列 (-,0-9)',       cols: ['-','0','1','2','3','4','5','6','7','8','9'] },
    math12: { key: 'math12', label: '数学ⅠA旧12列 (-,±,0-9)',   cols: ['-','±','0','1','2','3','4','5','6','7','8','9'] },
    math15: { key: 'math15', label: '数学ⅡB旧15列 (-,0-9,a-d)', cols: ['-','0','1','2','3','4','5','6','7','8','9','a','b','c','d'] },
    info14: { key: 'info14', label: '情報 2025版14列 (0-9,a-d)', cols: ['0','1','2','3','4','5','6','7','8','9','a','b','c','d'] },
    info16: { key: 'info16', label: '情報 2026〜16列 (0-9,a-f)', cols: ['0','1','2','3','4','5','6','7','8','9','a','b','c','d','e','f'] }
  };

  KT.OFFICIAL_SPEC_TABLE = [
    { group: '情報',              years: '2026〜',    cols: '0〜9, a〜f (16列)',  numbering: '大問別カタカナ', time: '60分 / 100点', note: '令和8年度から e, f 追加' },
    { group: '情報',              years: '2025',      cols: '0〜9, a〜d (14列)',  numbering: '大問別カタカナ', time: '60分 / 100点', note: '初年度は d まで' },
    { group: '数学ⅠA',           years: '2025〜',    cols: '-, 0〜9 (11列)',     numbering: '大問別カタカナ', time: '70分 / 100点', note: '± 廃止・全問必答' },
    { group: '数学ⅠA',           years: '2021〜2024', cols: '-, ±, 0〜9 (12列)', numbering: '大問別カタカナ', time: '70分 / 100点', note: '± あり・選択2問' },
    { group: '数学ⅠA (セ試)',    years: '〜2020',    cols: '-, ±, 0〜9 (12列)', numbering: '大問別カタカナ', time: '60分 / 100点', note: 'セ試60分' },
    { group: '数学ⅡBC',          years: '2025〜',    cols: '-, 0〜9 (11列)',     numbering: '大問別カタカナ', time: '70分 / 100点', note: 'a〜d 廃止・選択3問・70分' },
    { group: '旧数学ⅡB',         years: '〜2024',    cols: '-, 0〜9, a〜d (15列)', numbering: '大問別カタカナ', time: '60分 / 100点', note: 'a〜d あり・60分' },
    { group: '現・古・漢',        years: '2025〜',    cols: '1〜9, 0 (10列)',     numbering: '通し番号',       time: '90分 / 200点', note: '実用文追加で90分' },
    { group: '英R / 英L',         years: '2021〜',    cols: '1〜9, 0 (10列)',     numbering: '通し番号',       time: 'R:80 / L:60分', note: '各100点（セ試はR200/L50）' },
    { group: '物基・地基・生基・化基', years: '全年度', cols: '1〜9, 0 (10列)',   numbering: '通し番号',       time: '60分/2科目',   note: '各50点' },
    { group: '地総地探・歴総日探・歴総世探・政経・公共倫理・公共政経', years: '2025〜', cols: '1〜9, 0 (10列)', numbering: '通し番号', time: '60分 / 100点', note: '新課程再編' }
  ];

  // =========================================================
  // 4. Full Subject Master (数学は中黒なし)
  // =========================================================
  KT.SUBJECT_CATEGORIES = [
    { id: 'eng',   name: '英語' },
    { id: 'math',  name: '数学' },
    { id: 'jpn',   name: '国語' },
    { id: 'scib',  name: '理科基礎' },
    { id: 'sci',   name: '理科' },
    { id: 'geo',   name: '地歴' },
    { id: 'civ',   name: '公民' },
    { id: 'info',  name: '情報・他' }
  ];

  KT.SUBJECTS = [
    { id: 'eng_r', name: '英R', short: '英R', fullName: '英語リーディング', cat: 'eng', defaultTime: 80, defaultMax: 100, numbering: 'serial', defaultMarks: 40, defaultColsKey: 'gen10' },
    { id: 'eng_l', name: '英L', short: '英L', fullName: '英語リスニング',   cat: 'eng', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 37, defaultColsKey: 'gen10' },

    { id: 'math_1a',     name: '数学ⅠA',    short: '数学ⅠA',    fullName: '数学ⅠA',    cat: 'math', defaultTime: 70, defaultMax: 100, numbering: 'katakana', defaultMarks: 60, defaultColsKey: 'math11', defaultSecPattern: [15, 16, 15, 14] },
    { id: 'math_2bc',    name: '数学ⅡBC',   short: '数学ⅡBC',   fullName: '数学ⅡBC',   cat: 'math', defaultTime: 70, defaultMax: 100, numbering: 'katakana', defaultMarks: 72, defaultColsKey: 'math11', defaultSecPattern: [12, 12, 12, 12, 12, 12], selectableFrom: 4, selectNeed: 3 },
    { id: 'math_1',      name: '数学Ⅰ',     short: '数学Ⅰ',     fullName: '数学Ⅰ',     cat: 'math', defaultTime: 70, defaultMax: 100, numbering: 'katakana', defaultMarks: 52, defaultColsKey: 'math11', defaultSecPattern: [13, 13, 13, 13] },
    { id: 'math_1a_old', name: '旧数学ⅠA',  short: '旧数学ⅠA',  fullName: '旧数学ⅠA',  cat: 'math', defaultTime: 70, defaultMax: 100, numbering: 'katakana', defaultMarks: 60, defaultColsKey: 'math12', defaultSecPattern: [15, 15, 10, 10, 10], selectableFrom: 3, selectNeed: 2, isOld: true },
    { id: 'math_2b_old', name: '旧数学ⅡB',  short: '旧数学ⅡB',  fullName: '旧数学ⅡB',  cat: 'math', defaultTime: 60, defaultMax: 100, numbering: 'katakana', defaultMarks: 62, defaultColsKey: 'math15', defaultSecPattern: [16, 16, 10, 10, 10], selectableFrom: 3, selectNeed: 2, isOld: true },
    { id: 'math_2_old',  name: '旧数学Ⅱ',   short: '旧数学Ⅱ',   fullName: '旧数学Ⅱ',   cat: 'math', defaultTime: 60, defaultMax: 100, numbering: 'katakana', defaultMarks: 52, defaultColsKey: 'math15', defaultSecPattern: [13, 13, 13, 13], isOld: true },

    { id: 'jpn',     name: '国語', short: '国語', fullName: '国語（現・古・漢）', cat: 'jpn', defaultTime: 90, defaultMax: 200, numbering: 'serial', defaultMarks: 36, defaultColsKey: 'gen10' },
    { id: 'jpn_mod', name: '現',   short: '現',   fullName: '現代文演習',         cat: 'jpn', defaultTime: 45, defaultMax: 100, numbering: 'serial', defaultMarks: 18, defaultColsKey: 'gen10' },
    { id: 'jpn_kob', name: '古',   short: '古',   fullName: '古文演習',           cat: 'jpn', defaultTime: 25, defaultMax: 50,  numbering: 'serial', defaultMarks: 9,  defaultColsKey: 'gen10' },
    { id: 'jpn_kan', name: '漢',   short: '漢',   fullName: '漢文演習',           cat: 'jpn', defaultTime: 20, defaultMax: 50,  numbering: 'serial', defaultMarks: 9,  defaultColsKey: 'gen10' },

    { id: 'sci_basic_set', name: '理基2科目', short: '理基2科目', fullName: '理科基礎 2科目セット', cat: 'scib', defaultTime: 60, defaultMax: 100, numbering: 'dual_serial', defaultMarks: 32, defaultColsKey: 'gen10', isBasic: true },
    { id: 'phy_b', name: '物基', short: '物基', fullName: '物理基礎', cat: 'scib', defaultTime: 30, defaultMax: 50, numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },
    { id: 'che_b', name: '化基', short: '化基', fullName: '化学基礎', cat: 'scib', defaultTime: 30, defaultMax: 50, numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },
    { id: 'bio_b', name: '生基', short: '生基', fullName: '生物基礎', cat: 'scib', defaultTime: 30, defaultMax: 50, numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },
    { id: 'ear_b', name: '地基', short: '地基', fullName: '地学基礎', cat: 'scib', defaultTime: 30, defaultMax: 50, numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },

    { id: 'phy', name: '物理', short: '物理', fullName: '物理', cat: 'sci', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 25, defaultColsKey: 'gen10' },
    { id: 'che', name: '化学', short: '化学', fullName: '化学', cat: 'sci', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 34, defaultColsKey: 'gen10' },
    { id: 'bio', name: '生物', short: '生物', fullName: '生物', cat: 'sci', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 32, defaultColsKey: 'gen10' },
    { id: 'ear', name: '地学', short: '地学', fullName: '地学', cat: 'sci', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 30, defaultColsKey: 'gen10' },

    { id: 'wh_new',  name: '歴総世探', short: '歴総世探', fullName: '歴史総合・世界史探究', cat: 'geo', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 32, defaultColsKey: 'gen10' },
    { id: 'jh_new',  name: '歴総日探', short: '歴総日探', fullName: '歴史総合・日本史探究', cat: 'geo', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 32, defaultColsKey: 'gen10' },
    { id: 'geo_new', name: '地総地探', short: '地総地探', fullName: '地理総合・地理探究',   cat: 'geo', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 30, defaultColsKey: 'gen10' },
    { id: 'hist_b',  name: '歴総',     short: '歴総',     fullName: '歴史総合',             cat: 'geo', defaultTime: 30, defaultMax: 50,  numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },
    { id: 'geo_b',   name: '地総',     short: '地総',     fullName: '地理総合',             cat: 'geo', defaultTime: 30, defaultMax: 50,  numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },
    { id: 'wh_b',    name: '世B',      short: '世B',      fullName: '世界史B（旧）',        cat: 'geo', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 34, defaultColsKey: 'gen10', isOld: true },
    { id: 'jh_b',    name: '日B',      short: '日B',      fullName: '日本史B（旧）',        cat: 'geo', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 34, defaultColsKey: 'gen10', isOld: true },
    { id: 'geo_old', name: '地B',      short: '地B',      fullName: '地理B（旧）',          cat: 'geo', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 30, defaultColsKey: 'gen10', isOld: true },

    { id: 'pub_eth', name: '公共倫理', short: '公共倫理', fullName: '公共・倫理',         cat: 'civ', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 32, defaultColsKey: 'gen10' },
    { id: 'pub_pe',  name: '公共政経', short: '公共政経', fullName: '公共・政治・経済',   cat: 'civ', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 32, defaultColsKey: 'gen10' },
    { id: 'pub_b',   name: '公共',     short: '公共',     fullName: '公共',               cat: 'civ', defaultTime: 30, defaultMax: 50,  numbering: 'serial', defaultMarks: 16, defaultColsKey: 'gen10', isBasic: true },
    { id: 'eth_pe',  name: '倫政',     short: '倫政',     fullName: '倫理・政治・経済（旧）', cat: 'civ', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 36, defaultColsKey: 'gen10', isOld: true },
    { id: 'eth_old', name: '倫理',     short: '倫理',     fullName: '倫理（旧）',         cat: 'civ', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 34, defaultColsKey: 'gen10', isOld: true },
    { id: 'pe_old',  name: '政経',     short: '政経',     fullName: '政治・経済（旧）',   cat: 'civ', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 34, defaultColsKey: 'gen10', isOld: true },
    { id: 'ms_old',  name: '現社',     short: '現社',     fullName: '現代社会（旧）',     cat: 'civ', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 34, defaultColsKey: 'gen10', isOld: true },

    { id: 'info_1',   name: '情報',     short: '情報',     fullName: '情報Ⅰ',             cat: 'info', defaultTime: 60, defaultMax: 100, numbering: 'katakana', defaultMarks: 60, defaultColsKey: 'info16', defaultSecPattern: [15, 17, 15, 13] },
    { id: 'info_old', name: '旧情報',   short: '旧情報',   fullName: '情報関係基礎（旧）', cat: 'info', defaultTime: 60, defaultMax: 100, numbering: 'katakana', defaultMarks: 50, defaultColsKey: 'info14', defaultSecPattern: [12, 13, 13, 12], isOld: true },
    { id: 'custom',   name: '自由入力', short: 'その他',   fullName: '自由入力（その他科目）', cat: 'info', defaultTime: 60, defaultMax: 100, numbering: 'serial', defaultMarks: 30, defaultColsKey: 'gen10', isCustom: true }
  ];

  KT.SUBJECT_MAP = {};
  KT.SUBJECTS.forEach(s => { KT.SUBJECT_MAP[s.id] = s; });
  KT.getSubject = (id) => KT.SUBJECT_MAP[id] || KT.SUBJECT_MAP.custom;

  // =========================================================
  // 5. Official Spec Resolver (2000-2026)
  // =========================================================
  KT.getOfficialSpec = function(subjectId, year) {
    const y = Number(year) || 2026;
    const sub = KT.getSubject(subjectId);
    let time = sub.defaultTime, maxScore = sub.defaultMax, colsKey = sub.defaultColsKey, note = '';

    if (subjectId === 'info_1') {
      colsKey = y >= 2026 ? 'info16' : 'info14';
      note = y >= 2026 ? '共テ 16列 (0-9,a-f)' : '共テ 2025版 14列';
    } else if (subjectId === 'math_1a' || subjectId === 'math_1' || subjectId === 'math_1a_old') {
      if (y >= 2025 && subjectId !== 'math_1a_old') { colsKey = 'math11'; time = 70; note = '共テ新 11列'; }
      else if (y >= 2021) { colsKey = 'math12'; time = 70; note = '共テ旧 12列'; }
      else { colsKey = 'math12'; time = 60; note = 'セ試 60分・12列'; }
    } else if (subjectId === 'math_2bc' || subjectId === 'math_2b_old' || subjectId === 'math_2_old') {
      if (y >= 2025 && subjectId === 'math_2bc') { colsKey = 'math11'; time = 70; note = '共テ新 70分・11列'; }
      else { colsKey = 'math15'; time = 60; note = '15列 (a-dあり)'; }
    } else if (subjectId === 'jpn') {
      time = y >= 2025 ? 90 : 80; maxScore = 200;
      note = y >= 2025 ? '共テ新 90分' : '80分・200点';
    } else if (subjectId === 'eng_r') {
      time = 80; maxScore = y >= 2021 ? 100 : 200;
    } else if (subjectId === 'eng_l') {
      time = y >= 2021 ? 60 : 30; maxScore = y >= 2021 ? 100 : 50;
    }

    return { time, maxScore, colsKey, cols: KT.COL_PRESETS[colsKey].cols.slice(), numbering: sub.numbering, note };
  };

  KT.MISS_TAGS = [
    { id: 'knowledge', label: '知識不足' },
    { id: 'calc',      label: '計算ミス' },
    { id: 'reading',   label: '読解ミス' },
    { id: 'time',      label: '時間不足' },
    { id: 'mark',      label: 'マークミス' }
  ];

  // =========================================================
  // 6. Default Settings (Wildcard Naming, Material Registry, Side Dock)
  // =========================================================
  KT.TITLE_TEMPLATE_PRESETS = [
    { label: '標準（[紙]略称 回次 科目）', tpl: '{paper}{mat} {round} {subject}' },
    { label: '日付付き（日付 略称 回次 科目）', tpl: '{date} {mat} {round} {subject} {paper}' },
    { label: '区分＋教材（[区分] 略称 回次 科目）', tpl: '[{type}] {mat} {round} {subject} {paper}' },
    { label: '正式名フル（年度 正式名 回次 科目）', tpl: '{year} {material} {round} {subject}' }
  ];

  KT.DEFAULT_SETTINGS = {
    theme: 'light',
    mySubjects: ['eng_r', 'eng_l', 'math_1a', 'math_2bc', 'jpn', 'phy', 'che', 'geo_new', 'info_1'],
    filterByMySubjects: true,
    materialChips: ['共テ 黒本', '共テ 青本', '共テ 緑本', 'セ試 赤本', '実戦パック', '突破S'],
    materialRegistry: {
      '共テ 黒本':  { abbr: '黒本',  unitPrefix: '第', unitSuffix: '回', examType: '市販問題集' },
      '共テ 青本':  { abbr: '青本',  unitPrefix: '第', unitSuffix: '回', examType: '市販問題集' },
      '共テ 緑本':  { abbr: '緑本',  unitPrefix: '第', unitSuffix: '回', examType: '市販問題集' },
      'セ試 赤本':  { abbr: '赤本',  unitPrefix: '',   unitSuffix: '年', examType: '市販問題集' },
      '実戦パック': { abbr: 'パック', unitPrefix: '',   unitSuffix: '回', examType: '模試' },
      '突破S':      { abbr: '突破S', unitPrefix: '第', unitSuffix: '講', examType: '突破S' }
    },
    titleTemplate: '{paper}{mat} {round} {subject}',
    paperBadgeMode: 'bracket', // 'bracket' | 'paren' | 'none' | 'custom'
    paperBadgeCustom: '[紙]',
    density: 'normal',
    autoScroll: true,
    overwriteGuard: false,
    countdown5s: true,
    timerDisplay: 'remain',
    wakeLock: true,
    soundEnabled: false,
    flagMode: '2step',
    guideMode: true,
    ipadTbPad: 0,
    sideDockOpen: true,
    useFixedKeyboard: true,
    oneDigitNumpad: true,
    userPresets: []
  };

  // =========================================================
  // 7. Katakana Utilities (Index <-> Char & Tail Kana Parser)
  // =========================================================
  const KANA_BASE = [
    'ア','イ','ウ','エ','オ','カ','キ','ク','ケ','コ',
    'サ','シ','ス','セ','ソ','タ','チ','ツ','テ','ト',
    'ナ','ニ','ヌ','ネ','ノ','ハ','ヒ','フ','ヘ','ホ',
    'マ','ミ','ム','メ','モ','ヤ','ユ','ヨ','ラ','リ',
    'ル','レ','ロ','ワ','ヲ','ン'
  ];

  KT.kanaAt = (index) => {
    if (index < KANA_BASE.length) return KANA_BASE[index];
    const hi = Math.floor((index - KANA_BASE.length) / KANA_BASE.length);
    const lo = (index - KANA_BASE.length) % KANA_BASE.length;
    return (KANA_BASE[hi] || 'ア') + (KANA_BASE[lo] || 'ア');
  };

  function hiraToKata(str) {
    return String(str || '').replace(/[\u3041-\u3096]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60));
  }

  /**
   * 数値または末尾カタカナ（ひらがな可）をマーク個数(1始まり)へ変換
   * 例: "15" -> 15, "ソ" -> 15, "そ" -> 15, "アア" -> 47
   */
  KT.kanaToCount = function(token) {
    const s = hiraToKata(String(token || '').trim())
      .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
    if (!s) return 0;
    if (/^\d+$/.test(s)) return Math.min(80, Math.max(1, parseInt(s, 10)));
    if (s.length === 1) {
      const idx = KANA_BASE.indexOf(s);
      return idx >= 0 ? (idx + 1) : 0;
    }
    if (s.length === 2) {
      const hi = KANA_BASE.indexOf(s[0]);
      const lo = KANA_BASE.indexOf(s[1]);
      if (hi >= 0 && lo >= 0) return Math.min(80, KANA_BASE.length + hi * KANA_BASE.length + lo + 1);
    }
    return 0;
  };

  /**
   * カンマ/読点/空白区切りの「数値 or 末尾カタカナ」を配列化
   * 例: "ソ,タ,ソ,セ" -> [15, 16, 15, 14]
   */
  KT.parseSectionPattern = function(text, fallback) {
    const arr = String(text || '')
      .split(/[,、\s/／]+/)
      .map(t => KT.kanaToCount(t))
      .filter(n => n > 0);
    return arr.length ? arr : (Array.isArray(fallback) && fallback.length ? fallback.slice() : [15, 15, 15, 15]);
  };

  // =========================================================
  // 8. Exam Structure Builders & Archive Catalog (2000-2026)
  // =========================================================
  KT.formatSectionTitle = function(sec) {
    if (!sec) return '';
    if (sec.title) return sec.title;
    const base = '第' + (sec.parentNo || sec.no || 1) + '問';
    return sec.subLabel ? (base + ' ' + sec.subLabel) : base;
  };

  KT.buildSerialExam = function(opts) {
    const count = Math.max(1, Number(opts.totalMarks) || 30);
    const cols = (opts.cols || KT.COL_PRESETS.gen10.cols).slice();
    const basePt = opts.basePoints || Math.max(1, Math.round((opts.maxScore || 100) / count));
    const questions = [];
    for (let i = 1; i <= count; i++) {
      questions.push({
        id: 'q' + i,
        points: basePt,
        unordered: false,
        allCorrect: false,
        partialMap: null,
        matchTable: null,
        linkedRules: null,
        ruleLabel: '',
        marks: [{ id: 'm' + i, label: String(i), validCols: cols.slice(), answer: '' }]
      });
    }
    return {
      id: opts.id || ('wb_' + Date.now()),
      examType: opts.examType || '市販問題集',
      materialName: opts.materialName || '',
      title: opts.title || (opts.subjectName + ' 演習'),
      year: opts.year || new Date().getFullYear(),
      session: opts.session || '',
      subjectId: opts.subjectId || 'custom',
      subject: opts.subjectName || KT.getSubject(opts.subjectId).name,
      timeLimitMin: Number(opts.timeLimitMin) || 60,
      maxScore: Number(opts.maxScore) || 100,
      sheetCols: cols,
      numbering: 'serial',
      isFlatSerial: true,
      hasOfficialAnswers: false,
      sections: [{ no: 1, parentNo: 1, subLabel: '', title: opts.sectionTitle || '全問（通し番号）', field: '', required: true, questions }]
    };
  };

  KT.buildDualBasicExam = function(opts) {
    const subA = opts.subAName || '物基';
    const subB = opts.subBName || '化基';
    const cA = Math.max(1, Number(opts.marksA) || 16);
    const cB = Math.max(1, Number(opts.marksB) || 16);
    const cols = (opts.cols || KT.COL_PRESETS.gen10.cols).slice();
    const mkSec = (no, title, count, prefix) => {
      const qs = [];
      for (let i = 1; i <= count; i++) {
        qs.push({
          id: prefix + '_q' + i, points: 3, unordered: false, allCorrect: false,
          marks: [{ id: prefix + '_m' + i, label: String(i), validCols: cols.slice(), answer: '' }]
        });
      }
      return { no, parentNo: no, subLabel: '', title, field: title, required: true, questions: qs };
    };
    return {
      id: opts.id || ('wb_dual_' + Date.now()),
      examType: opts.examType || '市販問題集',
      materialName: opts.materialName || '',
      title: opts.title || (subA + '・' + subB),
      year: opts.year || new Date().getFullYear(),
      session: opts.session || '',
      subjectId: 'sci_basic_set',
      subject: subA + '・' + subB,
      timeLimitMin: Number(opts.timeLimitMin) || 60,
      maxScore: Number(opts.maxScore) || 100,
      sheetCols: cols,
      numbering: 'dual_serial',
      isFlatSerial: false,
      hasOfficialAnswers: false,
      sections: [mkSec(1, subA, cA, 's1'), mkSec(2, subB, cB, 's2')]
    };
  };

  KT.buildKatakanaExam = function(opts) {
    const pattern = Array.isArray(opts.secPattern) && opts.secPattern.length ? opts.secPattern : [15, 15, 15, 15];
    const cols = (opts.cols || KT.COL_PRESETS.math11.cols).slice();
    const selectableFrom = opts.selectableFrom || 0;
    const selectNeed = opts.selectNeed || 0;
    const sections = pattern.map((mCount, idx) => {
      const sNo = idx + 1;
      const qs = [];
      for (let i = 0; i < mCount; i++) {
        qs.push({
          id: 's' + sNo + '_q' + (i + 1), points: 2, unordered: false, allCorrect: false,
          marks: [{ id: 's' + sNo + '_m' + (i + 1), label: KT.kanaAt(i), validCols: cols.slice(), answer: '' }]
        });
      }
      return {
        no: sNo,
        parentNo: sNo,
        subLabel: '',
        title: (opts.secTitles && opts.secTitles[idx]) || ('第' + sNo + '問'),
        field: '',
        required: !(selectableFrom && sNo >= selectableFrom),
        questions: qs
      };
    });
    return {
      id: opts.id || ('wb_k_' + Date.now()),
      examType: opts.examType || '市販問題集',
      materialName: opts.materialName || '',
      title: opts.title || (opts.subjectName + ' 演習'),
      year: opts.year || new Date().getFullYear(),
      session: opts.session || '',
      subjectId: opts.subjectId || 'math_1a',
      subject: opts.subjectName || KT.getSubject(opts.subjectId).name,
      timeLimitMin: Number(opts.timeLimitMin) || 70,
      maxScore: Number(opts.maxScore) || 100,
      sheetCols: cols,
      numbering: 'katakana',
      selectableFrom, selectNeed,
      isFlatSerial: false,
      hasOfficialAnswers: false,
      sections
    };
  };

  function buildOfficialDetailedMap() {
    const map = {};
    const addDetailed = (year, session, subjectId, secSpecs, extra) => {
      const spec = KT.getOfficialSpec(subjectId, year);
      const sub = KT.getSubject(subjectId);
      const id = 'dnc_' + year + '_' + (session === '本試験' ? 'main' : 'sub') + '_' + subjectId;
      const abbr = KT.abbrExamType(year) + ' ' + year + ' ' + KT.abbrSession(session) + ' ' + sub.name;
      let exam;
      if (spec.numbering === 'katakana') {
        exam = KT.buildKatakanaExam({
          id, examType: KT.abbrExamType(year), title: abbr, year, session,
          subjectId, subjectName: sub.name, timeLimitMin: spec.time, maxScore: spec.maxScore,
          cols: spec.cols, secPattern: secSpecs.map(s => s.marks), secTitles: secSpecs.map(s => s.title),
          selectableFrom: (extra && extra.selectableFrom) || 0, selectNeed: (extra && extra.selectNeed) || 0
        });
      } else {
        let running = 1;
        const sections = secSpecs.map((s, idx) => {
          const qs = [];
          for (let i = 0; i < s.marks; i++) {
            const num = running++;
            qs.push({ id: 's' + (idx + 1) + '_q' + num, points: s.pt || 3, unordered: false, allCorrect: false, marks: [{ id: 'm' + num, label: String(num), validCols: spec.cols.slice(), answer: '' }] });
          }
          return { no: idx + 1, parentNo: s.parentNo || (idx + 1), subLabel: s.subLabel || '', title: s.title, field: s.field || '', required: true, questions: qs };
        });
        exam = {
          id, examType: KT.abbrExamType(year), title: abbr, year, session,
          subjectId, subject: sub.name, timeLimitMin: spec.time, maxScore: spec.maxScore,
          sheetCols: spec.cols, numbering: 'serial', isFlatSerial: false, hasOfficialAnswers: false, sections
        };
      }
      exam.isDetailedPreset = true;
      exam.specNote = spec.note;
      map[id] = exam;
    };

    [2026, 2025].forEach(y => {
      ['本試験', '追試験'].forEach(ses => {
        addDetailed(y, ses, 'info_1', [
          { title: '第1問', marks: y === 2026 ? 15 : 11 },
          { title: '第2問', marks: y === 2026 ? 17 : 16 },
          { title: '第3問', marks: y === 2026 ? 15 : 12 },
          { title: '第4問', marks: y === 2026 ? 13 : 12 }
        ]);
        addDetailed(y, ses, 'eng_r', [
          { title: '第1問', marks: 3, pt: 2 }, { title: '第2問', marks: 5, pt: 2 },
          { title: '第3問', marks: 4, pt: 2 }, { title: '第4問', marks: 4, pt: 3 },
          { title: '第5問', marks: 6, pt: 3 }, { title: '第6問', marks: 6, pt: 3 },
          { title: '第7問', marks: 6, pt: 3 }, { title: '第8問', marks: 6, pt: 3 }
        ]);
        addDetailed(y, ses, 'eng_l', [
          { title: '第1問 A', parentNo: 1, subLabel: 'A', marks: 4, pt: 4 },
          { title: '第1問 B', parentNo: 1, subLabel: 'B', marks: 3, pt: 3 },
          { title: '第2問',   parentNo: 2, subLabel: '',  marks: 4, pt: 4 },
          { title: '第3問',   parentNo: 3, subLabel: '',  marks: 6, pt: 3 },
          { title: '第4問 A', parentNo: 4, subLabel: 'A', marks: 4, pt: 2 },
          { title: '第4問 B', parentNo: 4, subLabel: 'B', marks: 4, pt: 2 },
          { title: '第5問',   parentNo: 5, subLabel: '',  marks: 7, pt: 3 },
          { title: '第6問 A', parentNo: 6, subLabel: 'A', marks: 2, pt: 3 },
          { title: '第6問 B', parentNo: 6, subLabel: 'B', marks: 3, pt: 3 }
        ]);
        addDetailed(y, ses, 'jpn', [
          { title: '第1問（現1）', marks: 7, pt: 6 }, { title: '第2問（現2）', marks: 7, pt: 6 },
          { title: '第3問（現3）', marks: 5, pt: 4 }, { title: '第4問（古）', marks: 8, pt: 6 }, { title: '第5問（漢）', marks: 8, pt: 6 }
        ]);
        addDetailed(y, ses, 'math_1a', [
          { title: '第1問', marks: 18 }, { title: '第2問', marks: 18 }, { title: '第3問', marks: 14 }, { title: '第4問', marks: 14 }
        ]);
        addDetailed(y, ses, 'math_2bc', [
          { title: '第1問', marks: 14 }, { title: '第2問', marks: 14 }, { title: '第3問', marks: 14 },
          { title: '第4問', marks: 12 }, { title: '第5問', marks: 12 }, { title: '第6問', marks: 12 }, { title: '第7問', marks: 12 }
        ], { selectableFrom: 4, selectNeed: 3 });
      });
    });
    return map;
  }

  KT.OFFICIAL_DETAILED = buildOfficialDetailedMap();

  KT.getOrBuildArchiveExam = function(year, session, subjectId, customExams) {
    const y = Number(year);
    const id = 'dnc_' + y + '_' + (session === '本試験' ? 'main' : 'sub') + '_' + subjectId;
    if (customExams && customExams[id]) return JSON.parse(JSON.stringify(customExams[id]));
    if (KT.OFFICIAL_DETAILED[id]) return JSON.parse(JSON.stringify(KT.OFFICIAL_DETAILED[id]));

    const sub = KT.getSubject(subjectId);
    const spec = KT.getOfficialSpec(subjectId, y);
    const examType = KT.abbrExamType(y);
    const title = examType + ' ' + y + ' ' + KT.abbrSession(session) + ' ' + sub.name;

    let exam;
    if (spec.numbering === 'katakana') {
      exam = KT.buildKatakanaExam({
        id, examType, title, year: y, session, subjectId, subjectName: sub.name,
        timeLimitMin: spec.time, maxScore: spec.maxScore, cols: spec.cols,
        secPattern: sub.defaultSecPattern, selectableFrom: sub.selectableFrom || 0, selectNeed: sub.selectNeed || 0
      });
    } else if (spec.numbering === 'dual_serial') {
      exam = KT.buildDualBasicExam({
        id, examType, title, year: y, session, timeLimitMin: spec.time, maxScore: spec.maxScore, cols: spec.cols
      });
    } else {
      exam = KT.buildSerialExam({
        id, examType, title, year: y, session, subjectId, subjectName: sub.name,
        timeLimitMin: spec.time, maxScore: spec.maxScore, totalMarks: sub.defaultMarks, cols: spec.cols
      });
    }
    exam.specNote = spec.note;
    return exam;
  };

  KT.ARCHIVE_YEARS = [];
  for (let y = 2026; y >= 2000; y--) KT.ARCHIVE_YEARS.push(y);
  KT.DNC_URL = 'https://www.dnc.ac.jp/kyotsu/kako_shiken_jouhou/';
  KT.JENA_URL = 'https://jena-academy.com/kyotsu-kakomon/';
})();