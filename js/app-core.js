(function() {
  'use strict';
  const KT = window.KT = window.KT || {};
  const LS_KEY = 'kt_omr_app_v21';

  // =========================================================
  // 1. Utility Helpers
  // =========================================================
  KT.esc = function(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  KT.clone = (obj) => JSON.parse(JSON.stringify(obj));

  KT.uid = (prefix) => (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);

  KT.formatSec = function(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  };

  KT.formatDateShort = function(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  };

  KT.toDatetimeLocal = function(iso) {
    const d = iso ? new Date(iso) : new Date();
    const dt = isNaN(d.getTime()) ? new Date() : d;
    const pad = (n) => String(n).padStart(2, '0');
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()) +
      'T' + pad(dt.getHours()) + ':' + pad(dt.getMinutes());
  };

  KT.toast = function(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2800);
  };

  KT.triggerEdgePulse = function(type) {
    const el = document.getElementById('edgePulse');
    if (!el) return;
    el.classList.remove('pulse-warn', 'pulse-danger');
    void el.offsetWidth;
    el.classList.add(type === 'danger' ? 'pulse-danger' : 'pulse-warn');
    setTimeout(() => el.classList.remove('pulse-warn', 'pulse-danger'), 900);
  };

  KT.playBeep = function(kind) {
    if (!KT.state || !KT.state.settings || !KT.state.settings.soundEnabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      const tone = (freq, start, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };
      if (kind === 'countdown') tone(660, now, 0.09);
      else if (kind === 'start') tone(880, now, 0.16);
      else if (kind === 'milestone') { tone(740, now, 0.12); tone(740, now + 0.18, 0.12); }
      else if (kind === 'timeup') { tone(520, now, 0.2); tone(440, now + 0.24, 0.35); }
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 1000);
    } catch (e) {}
  };

  // =========================================================
  // 2. Hybrid CloudBridge (GAS Native + GitHub Pages Fetch API)
  // =========================================================
  const API_CFG_KEY = 'kt_omr_gas_api_cfg';

  KT.getGasApiConfig = function() {
    try {
      const raw = localStorage.getItem(API_CFG_KEY);
      if (!raw) return { url: '', token: '' };
      const parsed = JSON.parse(raw);
      return { url: String(parsed.url || '').trim(), token: String(parsed.token || '').trim() };
    } catch (e) {
      return { url: '', token: '' };
    }
  };

  KT.setGasApiConfig = function(url, token) {
    const cfg = { url: String(url || '').trim(), token: String(token || '').trim() };
    try { localStorage.setItem(API_CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
    return cfg;
  };

  KT.CloudBridge = {
    isNativeGAS: () => typeof google !== 'undefined' && google.script && google.script.run,
    isGAS() {
      return this.isNativeGAS() || Boolean(KT.getGasApiConfig().url);
    },
    async call(fnName, ...args) {
      if (this.isNativeGAS()) {
        return new Promise((resolve, reject) => {
          google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[fnName](...args);
        });
      }
      const cfg = KT.getGasApiConfig();
      if (!cfg.url) throw new Error('GAS_API_URL_NOT_SET');

      // CORSプリフライト回避のため text/plain でJSON文字列をPOSTする
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ token: cfg.token, fn: fnName, args: args })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!json || !json.ok) throw new Error((json && json.error) || 'GAS_API_ERROR');
      return json.data;
    },
    async runSafe(fnName, ...args) {
      if (!this.isGAS()) return null;
      KT.setSyncStatus('busy', '同期中');
      try {
        const res = await this.call(fnName, ...args);
        KT.setSyncStatus('cloud', 'GAS同期済');
        return res;
      } catch (err) {
        console.error('[GAS Error]', fnName, err);
        KT.setSyncStatus('err', '同期エラー');
        KT.toast('同期失敗: ' + String(err && err.message || err).slice(0, 60));
        return null;
      }
    }
  };
  
  // =========================================================
  // 3. Backward-Compatible Schema Migration (v1/v2.0 -> v2.2)
  // =========================================================
  function parseSectionTitleMeta(title, fallbackNo) {
    const t = String(title || '').trim();
    const m = t.match(/第?\s*(\d+)\s*問?\s*[（(]?\s*([A-Za-zＡ-Ｚ])?\s*[）)]?/);
    if (m) {
      const pNo = Number(m[1]) || fallbackNo;
      const sub = m[2] ? m[2].replace(/[Ａ-Ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).toUpperCase() : '';
      return { parentNo: pNo, subLabel: sub };
    }
    return { parentNo: fallbackNo, subLabel: '' };
  }

  KT.normalizeExam = function(exam, fallbackMeta) {
    const meta = fallbackMeta || {};
    const ex = exam && typeof exam === 'object' ? Object.assign({}, exam) : {};
    ex.id = ex.id || meta.examId || KT.uid('ex');
    ex.examType = ex.examType || meta.examType || '市販問題集';
    ex.materialName = ex.materialName != null ? ex.materialName : (meta.materialName || '');
    ex.title = ex.title || meta.title || meta.subject || '演習';
    ex.year = ex.year || meta.year || new Date().getFullYear();
    ex.session = ex.session || meta.session || '問題集';
    ex.subjectId = ex.subjectId || meta.subjectId || 'custom';
    ex.subject = ex.subject || meta.subject || 'その他';
    ex.timeLimitMin = Number(ex.timeLimitMin) || Math.round((Number(meta.timeLimitSec) || 3600) / 60) || 60;
    ex.maxScore = Number(ex.maxScore) || Number(meta.maxScore) || 100;
    ex.sheetCols = Array.isArray(ex.sheetCols) && ex.sheetCols.length
      ? ex.sheetCols.slice()
      : ['1','2','3','4','5','6','7','8','9','0'];
    ex.numbering = ex.numbering || 'serial';

    if (!Array.isArray(ex.sections) || ex.sections.length === 0) {
      const ansObj = meta.answers && typeof meta.answers === 'object' ? meta.answers : {};
      const ansKeys = Object.keys(ansObj);
      const count = Math.max(ansKeys.length, Number(meta.totalMarks) || 1);
      const questions = [];
      for (let i = 0; i < count; i++) {
        const mid = ansKeys[i] || ('legacy_m_' + (i + 1));
        questions.push({
          id: 'legacy_q_' + (i + 1),
          points: 0,
          unordered: false,
          allCorrect: false,
          partialMap: null,
          matchTable: null,
          linkedRules: null,
          marks: [{ id: mid, label: String(i + 1), validCols: ex.sheetCols.slice(), answer: '' }]
        });
      }
      ex.sections = [{
        no: 1,
        parentNo: 1,
        subLabel: '',
        title: '旧形式データ（復元）',
        field: '',
        required: true,
        questions
      }];
      ex._migratedFromLegacy = true;
    } else {
      ex.sections = ex.sections.map((s, sIdx) => {
        const sec = Object.assign({}, s);
        sec.no = sIdx + 1;
        const parsed = parseSectionTitleMeta(sec.title, sec.no);
        sec.parentNo = Number(sec.parentNo) || parsed.parentNo || sec.no;
        sec.subLabel = sec.subLabel != null ? String(sec.subLabel) : parsed.subLabel;
        sec.title = sec.title || ('第' + sec.parentNo + '問' + (sec.subLabel ? ' ' + sec.subLabel : ''));
        sec.field = sec.field || '';
        sec.required = sec.required !== false;
        sec.questions = (Array.isArray(sec.questions) ? sec.questions : []).map((q, qIdx) => {
          const qq = Object.assign({}, q);
          qq.id = qq.id || ('s' + sec.no + '_q' + (qIdx + 1));
          qq.points = Number(qq.points) || 0;
          qq.unordered = Boolean(qq.unordered);
          qq.allCorrect = Boolean(qq.allCorrect);
          qq.marks = (Array.isArray(qq.marks) && qq.marks.length ? qq.marks : [{ id: qq.id + '_m1', label: String(qIdx + 1), answer: '' }]).map((m, mIdx) => {
            const mm = Object.assign({}, m);
            mm.id = mm.id || (qq.id + '_m' + (mIdx + 1));
            mm.label = mm.label != null ? String(mm.label) : String(qIdx + 1);
            mm.validCols = Array.isArray(mm.validCols) && mm.validCols.length ? mm.validCols.slice() : ex.sheetCols.slice();
            mm.answer = mm.answer != null ? String(mm.answer) : '';
            return mm;
          });
          return qq;
        });
        return sec;
      });
    }
    KT.ensureSheetColumns(ex);
    return ex;
  };

  KT.normalizeAttempt = function(att) {
    if (!att || typeof att !== 'object') return null;
    const a = Object.assign({}, att);
    a.id = a.id || KT.uid('att');
    a.date = a.date || new Date().toISOString();
    a.examType = a.examType || '市販問題集';
    a.materialName = a.materialName || '';
    a.subjectId = a.subjectId || 'custom';
    a.subject = a.subject || 'その他';
    a.title = a.title || a.subject || '演習記録';
    a.year = a.year || new Date(a.date).getFullYear();
    a.session = a.session || '問題集';
    a.inputMode = a.inputMode || 'online'; // 'online' | 'paper'
    a.answers = a.answers && typeof a.answers === 'object' ? a.answers : {};
    a.timedAnswers = a.timedAnswers && typeof a.timedAnswers === 'object' ? a.timedAnswers : null;
    a.flags = a.flags && typeof a.flags === 'object' ? a.flags : {};
    a.missTags = a.missTags && typeof a.missTags === 'object' ? a.missTags : {};
    a.sectionLaps = a.sectionLaps && typeof a.sectionLaps === 'object' ? a.sectionLaps : {};
    a.selectedOptionalSecs = Array.isArray(a.selectedOptionalSecs) ? a.selectedOptionalSecs : [];
    a.timeLimitSec = Number(a.timeLimitSec) || 3600;
    a.elapsedSec = Number(a.elapsedSec) || 0;
    a.extendedSec = Number(a.extendedSec) || 0;
    a.isExtended = Boolean(a.isExtended || a.extendedSec > 0);
    a.maxScore = Number(a.maxScore) || 100;
    a.score = Number(a.score) || 0;
    a.timedScore = a.timedScore != null ? Number(a.timedScore) : a.score;

    const hadValidSnap = a.examSnapshot && Array.isArray(a.examSnapshot.sections) && a.examSnapshot.sections.length > 0;
    a.examSnapshot = KT.normalizeExam(a.examSnapshot, a);
    if (!hadValidSnap) {
      a._isLegacyRecord = true;
      if (a.legacyScore == null && a.score > 0) a.legacyScore = a.score;
    }
    return a;
  };

  // =========================================================
  // 4. Global State & Persistence
  // =========================================================
  KT.state = {
    view: 'home',
    settings: KT.clone(KT.DEFAULT_SETTINGS),
    attempts: [],
    customExams: {},
    drafts: [],
    spreadsheetUrl: '',
    hasGeminiKey: false,
    syncStatus: 'local',
    syncLabel: 'ローカル',
    activeReviewId: null,
    reviewTab: 'summary',
    reviewFilter: 'all',
    session: null,
    archiveYear: 2026,
    archiveSession: '本試験',
    archiveCat: 'all',
    wbForm: {
      cat: 'eng', subjectId: 'eng_r', customSubjectName: '', materialName: '', title: '',
      totalMarks: 40, timeLimitMin: 80, maxScore: 100, colsKey: 'gen10', customCols: null,
      subAName: '物基', subBName: '化基', marksA: 16, marksB: 16, secCountsText: '15,16,15,14'
    },
    analysisSubject: 'all',
    analysisMetric: 'score',
    analysisShowExt: true,
    editorSubMode: 'answer',
    paintPoints: 3,
    numpadTarget: null,
    modalHtml: null
  };

  KT.saveLocal = function() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        settings: KT.state.settings,
        attempts: KT.state.attempts,
        customExams: KT.state.customExams,
        drafts: KT.state.drafts
      }));
    } catch (e) {}
  };

  KT.loadLocal = function() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.settings) KT.state.settings = Object.assign({}, KT.DEFAULT_SETTINGS, d.settings);
      if (Array.isArray(d.attempts)) KT.state.attempts = d.attempts.map(KT.normalizeAttempt).filter(Boolean);
      if (d.customExams && typeof d.customExams === 'object') {
        const normMap = {};
        Object.keys(d.customExams).forEach(k => { normMap[k] = KT.normalizeExam(d.customExams[k]); });
        KT.state.customExams = normMap;
      }
      if (Array.isArray(d.drafts)) {
        KT.state.drafts = d.drafts.map(dr => {
          if (dr && dr.exam) dr.exam = KT.normalizeExam(dr.exam, dr);
          return dr;
        }).filter(Boolean);
      }
    } catch (e) {}
  };

  KT.applyVisualSettings = function() {
    const s = KT.state.settings;
    const theme = s.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-density', s.density || 'normal');
    const pad = Math.max(0, Math.min(44, Number(s.ipadTbPad) || 0));
    document.documentElement.style.setProperty('--ipad-tb-pad', pad + 'px');

    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = theme === 'dark' ? '#131926' : '#ffffff';

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = function() {
        ctx.drawImage(img, 0, 0, 512, 512);
        const pngUrl = canvas.toDataURL('image/png');
        let iconLink = document.querySelector('link[rel="apple-touch-icon"]');
        if (!iconLink) {
          iconLink = document.createElement('link');
          iconLink.rel = 'apple-touch-icon';
          document.head.appendChild(iconLink);
        }
        iconLink.href = pngUrl;
      };
      img.src = KT.PWA_ICON_DATA_URL;
    } catch (e) {}
  };

  KT.updateSettings = function(partial, skipRender) {
    KT.state.settings = Object.assign({}, KT.state.settings, partial);
    KT.applyVisualSettings();
    KT.saveLocal();
    if (KT.CloudBridge.isGAS()) KT.CloudBridge.runSafe('saveSettings', KT.state.settings);
    if (!skipRender) KT.render();
  };

  // =========================================================
  // 5. Wake Lock & Accidental Leave Guard
  // =========================================================
  let wakeLockSentinel = null;
  KT.acquireWakeLock = async function() {
    if (!KT.state.settings.wakeLock || !('wakeLock' in navigator)) return;
    try {
      if (wakeLockSentinel) return;
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
    } catch (e) {}
  };
  KT.releaseWakeLock = async function() {
    if (!wakeLockSentinel) return;
    try { await wakeLockSentinel.release(); } catch (e) {}
    wakeLockSentinel = null;
  };
  document.addEventListener('visibilitychange', () => {
    const ses = KT.state.session;
    if (document.visibilityState === 'visible' && ses && (ses.phase === 'running' || ses.phase === 'extended')) {
      KT.acquireWakeLock();
    }
  });
  window.addEventListener('beforeunload', (e) => {
    const ses = KT.state.session;
    if (ses && (ses.phase === 'running' || ses.phase === 'extended' || ses.phase === 'paused' || ses.phase === 'paper')) {
      KT.autosaveDraftLocal();
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // =========================================================
  // 6. Exam Structure Utilities (Major/Sub Split, Group, Columns)
  // =========================================================
  KT.ensureSheetColumns = function(exam) {
    if (!exam) return;
    if (!Array.isArray(exam.sheetCols) || !exam.sheetCols.length) exam.sheetCols = KT.COL_PRESETS.gen10.cols.slice();
    const set = new Set(exam.sheetCols);
    (exam.sections || []).forEach(sec => (sec.questions || []).forEach(q => (q.marks || []).forEach(m => {
      (m.validCols || []).forEach(c => { if (c && !set.has(c)) { set.add(c); exam.sheetCols.push(c); } });
      if (m.answer) {
        String(m.answer).split('|').forEach(a => { const t = a.trim(); if (t && !set.has(t)) { set.add(t); exam.sheetCols.push(t); } });
      }
    })));
  };

  KT.toggleExamColumn = function(exam, sym) {
    if (!exam || !sym) return;
    const idx = exam.sheetCols.indexOf(sym);
    if (idx >= 0) { if (exam.sheetCols.length <= 2) return; exam.sheetCols.splice(idx, 1); }
    else exam.sheetCols.push(sym);
    exam.sections.forEach(sec => sec.questions.forEach(q => q.marks.forEach(m => {
      if (idx < 0 && !m.validCols.includes(sym)) m.validCols.push(sym);
    })));
  };

  KT.applyColPresetToExam = function(exam, presetKey) {
    const p = KT.COL_PRESETS[presetKey];
    if (!exam || !p) return;
    exam.sheetCols = p.cols.slice();
    exam.sections.forEach(sec => sec.questions.forEach(q => q.marks.forEach(m => { m.validCols = p.cols.slice(); })));
  };

  KT.getExamCounts = function(exam, selectedOptionalSecs) {
    if (!exam || !Array.isArray(exam.sections)) return { qCount: 0, mCount: 0, activeMax: 0 };
    const selSet = new Set(selectedOptionalSecs || []);
    let qCount = 0, mCount = 0, activeMax = 0;
    exam.sections.forEach(sec => {
      if (sec.required === false && selectedOptionalSecs && !selSet.has(sec.no)) return;
      (sec.questions || []).forEach(q => { qCount++; activeMax += Number(q.points) || 0; mCount += (q.marks || []).length; });
    });
    return { qCount, mCount, activeMax };
  };

  KT.getAllMarksFlat = function(exam) {
    const list = [];
    (exam.sections || []).forEach((sec, sIdx) => {
      (sec.questions || []).forEach((q, qIdx) => {
        (q.marks || []).forEach((m, mIdx) => {
          list.push({ id: m.id, label: m.label, secNo: sec.no, secTitle: sec.title, sIdx, qIdx, mIdx, answer: m.answer || '' });
        });
      });
    });
    return list;
  };

  /**
   * 大問分割 / 中問（第3問 A・B等）分割
   * mode: 'major' | 'sub'
   */
  KT.splitSectionAt = function(exam, secIdx, qIdx, mode) {
    const sec = exam.sections[secIdx];
    if (!sec || qIdx <= 0 || qIdx >= sec.questions.length) return false;
    const after = sec.questions.slice(qIdx);
    sec.questions = sec.questions.slice(0, qIdx);

    if (mode === 'sub') {
      const pNo = Number(sec.parentNo) || parseSectionTitleMeta(sec.title, secIdx + 1).parentNo || (secIdx + 1);
      sec.parentNo = pNo;
      if (!sec.subLabel) {
        sec.subLabel = 'A';
        sec.title = '第' + pNo + '問 A';
      }
      const nextCode = sec.subLabel.charCodeAt(0) + 1;
      const nextSub = (nextCode >= 65 && nextCode <= 90) ? String.fromCharCode(nextCode) : 'B';
      const newSec = {
        no: secIdx + 2,
        parentNo: pNo,
        subLabel: nextSub,
        title: '第' + pNo + '問 ' + nextSub,
        field: sec.field || '',
        required: sec.required !== false,
        questions: after
      };
      exam.sections.splice(secIdx + 1, 0, newSec);
    } else {
      if (sec.title === '全問（通し番号）' || sec.title === '旧形式データ（復元）') {
        sec.parentNo = 1;
        sec.subLabel = '';
        sec.title = '第1問';
      }
      const curParent = Number(sec.parentNo) || (secIdx + 1);
      const nextParent = curParent + 1;
      const newSec = {
        no: secIdx + 2,
        parentNo: nextParent,
        subLabel: '',
        title: '第' + nextParent + '問',
        field: '',
        required: true,
        questions: after
      };
      exam.sections.splice(secIdx + 1, 0, newSec);
    }

    exam.sections.forEach((s, i) => { s.no = i + 1; });
    exam.isFlatSerial = false;
    return true;
  };

  KT.mergeSectionWithPrev = function(exam, secIdx) {
    if (secIdx <= 0 || secIdx >= exam.sections.length) return false;
    const prev = exam.sections[secIdx - 1];
    const curr = exam.sections[secIdx];
    prev.questions = prev.questions.concat(curr.questions);
    exam.sections.splice(secIdx, 1);
    exam.sections.forEach((s, i) => { s.no = i + 1; });
    return true;
  };

  KT.groupQuestionWithPrev = function(exam, secIdx, qIdx) {
    const sec = exam.sections[secIdx];
    if (!sec || qIdx <= 0 || qIdx >= sec.questions.length) return false;
    const prev = sec.questions[qIdx - 1];
    const curr = sec.questions[qIdx];
    prev.marks = prev.marks.concat(curr.marks);
    sec.questions.splice(qIdx, 1);
    return true;
  };

  KT.ungroupQuestion = function(exam, secIdx, qIdx) {
    const sec = exam.sections[secIdx];
    if (!sec || qIdx < 0 || qIdx >= sec.questions.length) return false;
    const q = sec.questions[qIdx];
    if (!q.marks || q.marks.length <= 1) return false;
    const splitQs = q.marks.map((m, i) => ({
      id: q.id + '_u' + i, points: i === 0 ? q.points : 0, unordered: false, allCorrect: false, marks: [m]
    }));
    sec.questions.splice(qIdx, 1, ...splitQs);
    return true;
  };

  // =========================================================
  // 7. Unified Scoring Engine (All-Correct / Linked / Partial / Alt)
  // =========================================================
  function matchSingleMark(userVal, correctStr) {
    if (!correctStr) return null;
    const u = String(userVal || '').trim();
    if (!u) return false;
    const allowed = String(correctStr).split('|').map(x => x.trim()).filter(Boolean);
    return allowed.includes(u);
  }

  function resolveEffectiveAnswer(q, mark, ansMap) {
    if (Array.isArray(q.linkedRules) && q.linkedRules.length > 0) {
      for (const rule of q.linkedRules) {
        if (!rule || !rule.whenMarkId) continue;
        const refVal = String(ansMap[rule.whenMarkId] || '').trim();
        const condVals = String(rule.whenVal || '').split('|').map(x => x.trim()).filter(Boolean);
        if (refVal && condVals.includes(refVal)) {
          return { answer: String(rule.answer || '').trim(), ruleNote: '連動' };
        }
      }
    }
    return { answer: String(mark.answer || '').trim(), ruleNote: '' };
  }

  function evaluateQuestionAdvanced(q, ansMap) {
    const maxPt = Number(q.points) || 0;
    const marks = q.marks || [];

    if (q.allCorrect) {
      return {
        hasKey: true, earnedPoints: maxPt, status: 'all_correct', ruleNote: '全員正答',
        markResults: marks.map(m => ({ markId: m.id, ok: true, status: 'all_correct', note: '全員正答' }))
      };
    }

    const hasLinked = Array.isArray(q.linkedRules) && q.linkedRules.some(r => r && r.answer);
    const hasMatchTable = q.matchTable && typeof q.matchTable === 'object' && Object.keys(q.matchTable).length > 0;
    const hasPartialMap = q.partialMap && typeof q.partialMap === 'object' && Object.keys(q.partialMap).length > 0;
    const hasBaseKey = marks.some(m => String(m.answer || '').trim() !== '');

    if (!hasBaseKey && !hasLinked && !hasMatchTable && !hasPartialMap) {
      return {
        hasKey: false, earnedPoints: 0, status: 'unkeyed', ruleNote: '',
        markResults: marks.map(m => ({ markId: m.id, ok: false, status: 'unkeyed', note: '' }))
      };
    }

    if (q.unordered && marks.length > 1) {
      const targetVals = marks.map(m => String(resolveEffectiveAnswer(q, m, ansMap).answer || '').trim()).filter(Boolean);
      const userVals = marks.map(m => String(ansMap[m.id] || '').trim()).filter(Boolean);
      const pool = targetVals.slice();
      let matchCount = 0;
      userVals.forEach(uv => {
        const idx = pool.indexOf(uv);
        if (idx >= 0) { pool.splice(idx, 1); matchCount++; }
      });
      let earned = 0, status = 'wrong';
      const note = '順不同 ' + matchCount + '/' + marks.length + '一致';
      if (hasMatchTable && q.matchTable[String(matchCount)] != null) {
        earned = Number(q.matchTable[String(matchCount)]) || 0;
        status = earned >= maxPt && maxPt > 0 ? 'full' : (earned > 0 ? 'partial' : 'wrong');
      } else if (matchCount === marks.length && marks.length > 0) {
        earned = maxPt; status = 'full';
      }
      return { hasKey: true, earnedPoints: earned, status, ruleNote: note, markResults: marks.map(m => ({ markId: m.id, ok: status === 'full' || status === 'partial', status, note })) };
    }

    let allFull = true, anyPartial = false, earnedSum = 0, anyLinkedUsed = false;
    const markResults = marks.map((m, idx) => {
      const eff = resolveEffectiveAnswer(q, m, ansMap);
      if (eff.ruleNote) anyLinkedUsed = true;
      const u = String(ansMap[m.id] || '').trim();
      const ok = matchSingleMark(u, eff.answer) === true;
      let mPts = 0, mStatus = ok ? 'full' : 'wrong', mNote = eff.ruleNote;
      if (ok) { mPts = idx === 0 ? maxPt : 0; }
      else {
        allFull = false;
        if (hasPartialMap && u && q.partialMap[u] != null) {
          mPts = Number(q.partialMap[u]) || 0;
          if (mPts > 0) { anyPartial = true; mStatus = 'partial'; mNote = (mNote ? mNote + '・' : '') + '別解' + u + '(+' + mPts + ')'; }
        }
      }
      earnedSum += mPts;
      return { markId: m.id, ok, status: mStatus, note: mNote, effectiveAnswer: eff.answer };
    });

    if (allFull && marks.length > 0) return { hasKey: true, earnedPoints: maxPt, status: 'full', ruleNote: anyLinkedUsed ? '連動正答' : '', markResults };
    if (hasPartialMap && anyPartial) return { hasKey: true, earnedPoints: Math.min(maxPt, earnedSum), status: 'partial', ruleNote: '部分点', markResults };
    return { hasKey: true, earnedPoints: 0, status: 'wrong', ruleNote: anyLinkedUsed ? '連動条件' : '', markResults };
  }

  KT.evaluateExam = function(exam, answers, timedAnswers, flags, missTags, sectionLaps, selectedOptionalSecs) {
    const ans = answers || {}, tAns = timedAnswers || null, flg = flags || {}, mTags = missTags || {}, laps = sectionLaps || {};
    const selSet = new Set(selectedOptionalSecs || []);

    let score = 0, timedScore = 0, activeMax = 0;
    let totalQuestions = 0, correctQuestions = 0, partialQuestions = 0, keyedQuestions = 0;
    let totalMarks = 0, answeredMarks = 0, correctMarks = 0, unsureCorrectCount = 0;
    const extSummary = { addedCount: 0, changedCount: 0, helpedMarks: 0, hurtMarks: 0, gainedPoints: 0, lostPoints: 0 };
    const sectionStats = [], detailRows = [];

    (exam.sections || []).forEach(sec => {
      if (sec.required === false && selectedOptionalSecs && !selSet.has(sec.no)) return;
      let secScore = 0, secTimedScore = 0, secMax = 0, secMarks = 0, secCorrMarks = 0, secQs = 0, secCorrQs = 0;
      (sec.questions || []).forEach(q => {
        const pt = Number(q.points) || 0;
        totalQuestions++; secQs++; activeMax += pt; secMax += pt;
        const finEv = evaluateQuestionAdvanced(q, ans);
        const timEv = tAns ? evaluateQuestionAdvanced(q, tAns) : finEv;
        if (finEv.hasKey) keyedQuestions++;
        score += finEv.earnedPoints; secScore += finEv.earnedPoints;
        timedScore += timEv.earnedPoints; secTimedScore += timEv.earnedPoints;
        if (finEv.status === 'full' || finEv.status === 'all_correct') { correctQuestions++; secCorrQs++; }
        else if (finEv.status === 'partial') partialQuestions++;
        if (tAns && finEv.hasKey) {
          const delta = finEv.earnedPoints - timEv.earnedPoints;
          if (delta > 0) extSummary.gainedPoints += delta;
          if (delta < 0) extSummary.lostPoints += Math.abs(delta);
        }
        const qMarks = q.marks || [];
        qMarks.forEach((m, mIdx) => {
          totalMarks++; secMarks++;
          const u = String(ans[m.id] || '').trim(), t = tAns ? String(tAns[m.id] || '').trim() : u;
          const mr = finEv.markResults[mIdx] || { ok: false, status: 'wrong', note: '', effectiveAnswer: m.answer || '' };
          const tr = tAns && timEv.markResults[mIdx] ? timEv.markResults[mIdx] : mr;
          const c = String(mr.effectiveAnswer || m.answer || '').trim();
          if (u) answeredMarks++;
          const isMarkCorr = Boolean(mr.ok), isTimedMarkCorr = Boolean(tr.ok);
          if (isMarkCorr) { correctMarks++; secCorrMarks++; }
          const flagLv = Number(flg[m.id] || 0);
          if (flagLv === 2 && isMarkCorr) unsureCorrectCount++;
          let extStatus = '', extEffect = '';
          if (tAns && u !== t) {
            extStatus = t === '' ? 'added' : 'changed';
            if (extStatus === 'added') extSummary.addedCount++; else extSummary.changedCount++;
            if (finEv.hasKey) {
              if (!isTimedMarkCorr && isMarkCorr) { extEffect = 'helped'; extSummary.helpedMarks++; }
              else if (isTimedMarkCorr && !isMarkCorr) { extEffect = 'hurt'; extSummary.hurtMarks++; }
              else extEffect = 'neutral';
            }
          }
          detailRows.push({
            sectionNo: sec.no, parentNo: sec.parentNo || sec.no, subLabel: sec.subLabel || '',
            sectionTitle: sec.title, sectionField: sec.field || '',
            questionId: q.id, markId: m.id, markNo: m.label, isGroupHead: mIdx === 0, groupSize: qMarks.length,
            unordered: Boolean(q.unordered), allCorrect: Boolean(q.allCorrect),
            userAns: u, timedAns: t, correctAns: q.allCorrect ? '全員正答' : c,
            hasKey: finEv.hasKey, isCorrect: isMarkCorr, qStatus: finEv.status,
            qEarned: finEv.earnedPoints, qMax: pt, ruleNote: finEv.ruleNote || mr.note || '',
            points: mIdx === 0 ? pt : 0, flagLevel: flagLv, extStatus, extEffect, missTag: mTags[m.id] || ''
          });
        });
      });
      sectionStats.push({
        no: sec.no, parentNo: sec.parentNo || sec.no, subLabel: sec.subLabel || '',
        title: sec.title, field: sec.field || '',
        score: secScore, timedScore: secTimedScore, maxScore: secMax,
        qCount: secQs, correctQs: secCorrQs, markCount: secMarks, correctMarks: secCorrMarks,
        lapSec: Number(laps[sec.no] || 0)
      });
    });

    return { score, timedScore, maxScore: activeMax || Number(exam.maxScore) || 100, totalQuestions, correctQuestions, partialQuestions, keyedQuestions, totalMarks, answeredMarks, correctMarks, unsureCorrectCount, extSummary, sectionStats, detailRows };
  };

  // =========================================================
  // 8. Live Exam Session & Paper Exam Input Mode
  // =========================================================
  let timerHandle = null, countdownHandle = null;
  function clearAllTimers() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    if (countdownHandle) { clearInterval(countdownHandle); countdownHandle = null; }
  }

  KT.prepareExam = function(exam, draft, opts) {
    clearAllTimers();
    const isPaper = Boolean((opts && opts.paperMode) || (draft && draft.isPaperMode));
    const ex = KT.normalizeExam(KT.clone(draft ? draft.exam : exam));
    let selectedOptionalSecs = [];
    if (draft && Array.isArray(draft.selectedOptionalSecs)) selectedOptionalSecs = draft.selectedOptionalSecs.slice();
    else if (ex.selectableFrom && ex.selectNeed) {
      ex.sections.forEach(s => { if (s.required === false && selectedOptionalSecs.length < ex.selectNeed) selectedOptionalSecs.push(s.no); });
    }
    const totalLimitSec = (Number(ex.timeLimitMin) || 60) * 60;
    const firstMark = ex.sections[0] && ex.sections[0].questions[0] && ex.sections[0].questions[0].marks[0];
    KT.state.session = {
      draftId: draft ? draft.id : KT.uid('drf'),
      exam: ex,
      isPaperMode: isPaper,
      phase: isPaper ? 'paper' : 'standby',
      countdownVal: 5,
      timeLimitSec: draft ? Number(draft.timeLimitSec) : totalLimitSec,
      remainingSec: draft ? Number(draft.remainingSec) : totalLimitSec,
      elapsedSec: draft ? Number(draft.elapsedSec || 0) : 0,
      extendedSec: draft ? Number(draft.extendedSec || 0) : 0,
      isExtended: draft ? Boolean(draft.isExtended) : false,
      paperDate: (draft && draft.paperDate) || KT.toDatetimeLocal(new Date()),
      paperElapsedMin: (draft && draft.paperElapsedMin != null) ? Number(draft.paperElapsedMin) : (Number(ex.timeLimitMin) || 60),
      paperExtendedMin: (draft && draft.paperExtendedMin != null) ? Number(draft.paperExtendedMin) : 0,
      answers: draft && draft.answers ? KT.clone(draft.answers) : {},
      timedAnswers: draft && draft.timedAnswers ? KT.clone(draft.timedAnswers) : null,
      flags: draft && draft.flags ? KT.clone(draft.flags) : {},
      sectionLaps: draft && draft.sectionLaps ? KT.clone(draft.sectionLaps) : {},
      selectedOptionalSecs,
      activeSecIdx: draft ? Math.min(Number(draft.activeSecIdx || 0), ex.sections.length - 1) : 0,
      lastMarkId: (draft && draft.lastMarkId) || (firstMark ? firstMark.id : null),
      toolDrawerOpen: false,
      filterMode: 'all',
      warn10Done: draft ? Number(draft.remainingSec) <= 600 : false,
      warn5Done: draft ? Number(draft.remainingSec) <= 300 : false,
      startedAt: (draft && draft.startedAt) || new Date().toISOString()
    };
    KT.state.view = 'exam';
    document.body.classList.add('in-exam');
    KT.render();
  };

  KT.startExamFromStandby = function(opts) {
    const ses = KT.state.session; if (!ses) return;
    if (opts && opts.forceMute && KT.state.settings.soundEnabled) {
      KT.updateSettings({ soundEnabled: false }, true);
      KT.toast('無音モードに切り替えました');
    }
    const beginActual = () => {
      ses.phase = ses.isExtended ? 'extended' : 'running';
      KT.playBeep('start'); KT.acquireWakeLock(); startTickLoop(); KT.autosaveDraftLocal(); KT.render();
    };
    if (KT.state.settings.countdown5s) {
      ses.phase = 'countdown'; ses.countdownVal = 5;
      KT.playBeep('countdown'); KT.render(); clearAllTimers();
      countdownHandle = setInterval(() => {
        ses.countdownVal--;
        if (ses.countdownVal <= 0) { clearInterval(countdownHandle); countdownHandle = null; beginActual(); }
        else { KT.playBeep('countdown'); const el = document.getElementById('countdownNum'); if (el) el.textContent = String(ses.countdownVal); }
      }, 1000);
    } else beginActual();
  };

  function startTickLoop() {
    clearAllTimers();
    timerHandle = setInterval(() => {
      const ses = KT.state.session;
      if (!ses || (ses.phase !== 'running' && ses.phase !== 'extended')) return;
      const curSec = ses.exam.sections[ses.activeSecIdx];
      if (curSec) ses.sectionLaps[curSec.no] = (ses.sectionLaps[curSec.no] || 0) + 1;
      if (ses.phase === 'running') {
        ses.elapsedSec++; ses.remainingSec = Math.max(0, ses.remainingSec - 1);
        if (!ses.warn10Done && ses.remainingSec <= 600 && ses.remainingSec > 0) { ses.warn10Done = true; KT.triggerEdgePulse('warn'); KT.playBeep('milestone'); KT.toast('残り10分'); }
        if (!ses.warn5Done && ses.remainingSec <= 300 && ses.remainingSec > 0) { ses.warn5Done = true; KT.triggerEdgePulse('danger'); KT.playBeep('milestone'); KT.toast('残り5分'); }
        if (ses.remainingSec <= 0) {
          clearAllTimers(); ses.timedAnswers = KT.clone(ses.answers); ses.phase = 'timeup_prompt';
          KT.triggerEdgePulse('danger'); KT.playBeep('timeup'); KT.autosaveDraftLocal(); KT.render(); return;
        }
      } else ses.extendedSec++;
      KT.updateTimerDOM();
      if ((ses.elapsedSec + ses.extendedSec) % 20 === 0) KT.autosaveDraftLocal();
    }, 1000);
  }

  KT.updateTimerDOM = function() {
    const ses = KT.state.session, pill = document.getElementById('examTimerPill');
    if (!ses || !pill || ses.isPaperMode) return;
    const mode = KT.state.settings.timerDisplay || 'remain';
    if (mode === 'hidden') { pill.classList.add('hidden'); return; }
    pill.classList.remove('hidden', 'warn', 'danger', 'extended');
    if (ses.phase === 'extended' || ses.isExtended) {
      pill.classList.add('extended');
      const txt = pill.querySelector('.timer-text'); if (txt) txt.textContent = '延長 +' + KT.formatSec(ses.extendedSec);
      return;
    }
    if (ses.remainingSec <= 300) pill.classList.add('danger');
    else if (ses.remainingSec <= 600) pill.classList.add('warn');
    if (mode === 'bar') {
      const pct = ses.timeLimitSec ? Math.max(0, Math.min(100, (ses.remainingSec / ses.timeLimitSec) * 100)) : 0;
      const bar = pill.querySelector('.timer-bar-mini > i'); if (bar) bar.style.width = pct.toFixed(1) + '%';
    } else {
      const txt = pill.querySelector('.timer-text');
      if (txt) txt.textContent = mode === 'elapsed' ? KT.formatSec(ses.elapsedSec) : KT.formatSec(ses.remainingSec);
    }
  };

  KT.togglePause = function() {
    const ses = KT.state.session; if (!ses || ses.isPaperMode) return;
    if (ses.phase === 'running' || ses.phase === 'extended') {
      clearAllTimers(); ses._prevPhase = ses.phase; ses.phase = 'paused'; KT.releaseWakeLock(); KT.autosaveDraftLocal(); KT.render();
    } else if (ses.phase === 'paused') {
      ses.phase = ses._prevPhase || (ses.isExtended ? 'extended' : 'running'); KT.acquireWakeLock(); startTickLoop(); KT.render();
    }
  };

  KT.enterExtendedMode = function() {
    const ses = KT.state.session; if (!ses) return;
    if (!ses.timedAnswers) ses.timedAnswers = KT.clone(ses.answers);
    ses.isExtended = true; ses.phase = 'extended'; KT.acquireWakeLock(); startTickLoop(); KT.autosaveDraftLocal();
    KT.toast('延長モード開始'); KT.render();
  };

  KT.extendSerialMarks = function(addCount) {
    const ses = KT.state.session; if (!ses || !ses.exam) return;
    const count = Math.max(1, Number(addCount) || 5);
    const sec = ses.exam.sections[ses.activeSecIdx]; if (!sec) return;
    const cols = ses.exam.sheetCols.slice(), isKana = ses.exam.numbering === 'katakana';
    let maxSerial = 0;
    if (!isKana) ses.exam.sections.forEach(s => s.questions.forEach(q => q.marks.forEach(m => { const n = parseInt(m.label, 10); if (n > maxSerial) maxSerial = n; })));
    let curCount = 0; sec.questions.forEach(q => { curCount += q.marks.length; });
    for (let i = 0; i < count; i++) {
      const label = isKana ? KT.kanaAt(curCount + i) : String(maxSerial + i + 1);
      const idBase = 's' + sec.no + '_add_' + Date.now().toString(36) + '_' + i;
      sec.questions.push({ id: 'q_' + idBase, points: 2, unordered: false, allCorrect: false, marks: [{ id: 'm_' + idBase, label, validCols: cols.slice(), answer: '' }] });
    }
    KT.autosaveDraftLocal(); KT.toast(count + '欄追加'); KT.render();
  };

  // =========================================================
  // 9. Marking, Flags & Keyboard
  // =========================================================
  function isSessionInteractive(ses) {
    return ses && (ses.phase === 'running' || ses.phase === 'extended' || ses.phase === 'paper');
  }

  KT.toggleMark = function(markId, val) {
    const ses = KT.state.session;
    if (!isSessionInteractive(ses)) return;
    const cur = ses.answers[markId] || '';
    if (cur === val) delete ses.answers[markId];
    else {
      if (cur !== '' && KT.state.settings.overwriteGuard) { KT.toast('上書き保護ON：先に解除してください'); return; }
      ses.answers[markId] = val;
    }
    ses.lastMarkId = markId; KT.autosaveDraftLocal(); KT.render();
    if (KT.state.settings.autoScroll && ses.answers[markId]) {
      const nextId = KT.getAdjacentMarkId(markId, 1);
      if (nextId) { const row = document.querySelector('tr[data-mark-row="' + nextId + '"]'); if (row && row.scrollIntoView) row.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    }
  };

  KT.cycleFlag = function(markId) {
    const ses = KT.state.session;
    if (!isSessionInteractive(ses)) return;
    const cur = Number(ses.flags[markId] || 0);
    const maxLv = KT.state.settings.flagMode === '1step' ? 1 : 2;
    const next = (cur + 1) % (maxLv + 1);
    if (next === 0) delete ses.flags[markId]; else ses.flags[markId] = next;
    KT.autosaveDraftLocal(); KT.render();
  };

  KT.getVisibleMarkIds = function() {
    const ses = KT.state.session; if (!ses) return [];
    const sec = ses.exam.sections[ses.activeSecIdx]; if (!sec) return [];
    const ids = [];
    sec.questions.forEach(q => q.marks.forEach(m => {
      if (ses.filterMode === 'unanswered' && ses.answers[m.id]) return;
      if (ses.filterMode === 'flagged' && !ses.flags[m.id]) return;
      ids.push(m.id);
    }));
    return ids;
  };

  KT.getAdjacentMarkId = function(markId, delta) {
    const ids = KT.getVisibleMarkIds();
    const idx = ids.indexOf(markId);
    return idx < 0 ? (ids[0] || null) : (ids[idx + delta] || null);
  };

  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || KT.state.modalHtml) return;
    if (KT.state.view === 'exam' && KT.state.session) {
      const ses = KT.state.session;
      if (!isSessionInteractive(ses)) return;
      const ids = KT.getVisibleMarkIds(); if (!ids.length) return;
      if (!ses.lastMarkId || !ids.includes(ses.lastMarkId)) ses.lastMarkId = ids[0];
      if (e.key === 'ArrowDown') { e.preventDefault(); const n = KT.getAdjacentMarkId(ses.lastMarkId, 1); if (n) { ses.lastMarkId = n; KT.render(); } return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); const p = KT.getAdjacentMarkId(ses.lastMarkId, -1); if (p) { ses.lastMarkId = p; KT.render(); } return; }
      if (e.key === ' ') { e.preventDefault(); KT.cycleFlag(ses.lastMarkId); return; }
      let sym = e.key.toLowerCase(); if (sym === '+' || sym === 'p') sym = '±';
      if (ses.exam.sheetCols.includes(sym)) {
        e.preventDefault(); const cur = ses.lastMarkId; KT.toggleMark(cur, sym);
        const n = KT.getAdjacentMarkId(cur, 1); if (n && ses.answers[cur]) { ses.lastMarkId = n; KT.render(); }
      }
    }
  });

  // =========================================================
  // 10. Drafts, Finish, Meta Update, Recalculate & AI Structure Apply
  // =========================================================
  function buildDraftFromSession(ses) {
    const counts = KT.getExamCounts(ses.exam, ses.selectedOptionalSecs);
    return {
      id: ses.draftId, updatedAt: new Date().toISOString(), startedAt: ses.startedAt,
      exam: KT.clone(ses.exam), subject: ses.exam.subject, title: ses.exam.title,
      isPaperMode: Boolean(ses.isPaperMode),
      paperDate: ses.paperDate || '',
      paperElapsedMin: ses.paperElapsedMin,
      paperExtendedMin: ses.paperExtendedMin,
      timeLimitSec: ses.timeLimitSec, remainingSec: ses.remainingSec, elapsedSec: ses.elapsedSec,
      extendedSec: ses.extendedSec, isExtended: ses.isExtended,
      answers: KT.clone(ses.answers), timedAnswers: ses.timedAnswers ? KT.clone(ses.timedAnswers) : null,
      flags: KT.clone(ses.flags), sectionLaps: KT.clone(ses.sectionLaps),
      selectedOptionalSecs: ses.selectedOptionalSecs.slice(), activeSecIdx: ses.activeSecIdx,
      lastMarkId: ses.lastMarkId, answeredMarks: Object.keys(ses.answers).length, totalMarks: counts.mCount
    };
  }

  KT.autosaveDraftLocal = function() {
    const ses = KT.state.session; if (!ses) return null;
    const draft = buildDraftFromSession(ses);
    const idx = KT.state.drafts.findIndex(d => d.id === draft.id);
    if (idx >= 0) KT.state.drafts[idx] = draft; else KT.state.drafts.unshift(draft);
    KT.saveLocal(); return draft;
  };

  KT.saveDraftAndExit = async function() {
    const ses = KT.state.session; if (!ses) return;
    clearAllTimers(); KT.releaseWakeLock();
    const draft = KT.autosaveDraftLocal();
    KT.state.session = null; KT.state.view = 'home'; document.body.classList.remove('in-exam'); KT.render();
    KT.toast('一時保存しました');
    if (draft && KT.CloudBridge.isGAS()) await KT.CloudBridge.runSafe('saveDraft', draft);
  };

  KT.deleteDraft = async function(draftId) {
    KT.state.drafts = KT.state.drafts.filter(d => d.id !== draftId);
    KT.saveLocal(); KT.render();
    if (KT.CloudBridge.isGAS()) await KT.CloudBridge.runSafe('deleteDraft', draftId);
  };

  KT.abandonSession = function() {
    const ses = KT.state.session; if (!ses) return;
    clearAllTimers(); KT.releaseWakeLock();
    const dId = ses.draftId;
    KT.state.session = null; KT.state.view = 'home'; document.body.classList.remove('in-exam');
    KT.deleteDraft(dId); KT.toast('破棄しました');
  };

  KT.finishAndScoreExam = async function() {
    const ses = KT.state.session; if (!ses) return;
    clearAllTimers(); KT.releaseWakeLock();

    let attemptDate = new Date().toISOString();
    let elapsedSec = ses.elapsedSec;
    let extendedSec = ses.extendedSec;
    let isExtended = ses.isExtended;

    if (ses.isPaperMode) {
      if (ses.paperDate) {
        const dt = new Date(ses.paperDate);
        if (!isNaN(dt.getTime())) attemptDate = dt.toISOString();
      }
      elapsedSec = Math.max(0, Math.round((Number(ses.paperElapsedMin) || 0) * 60));
      extendedSec = Math.max(0, Math.round((Number(ses.paperExtendedMin) || 0) * 60));
      isExtended = extendedSec > 0;
    }

    const ev = KT.evaluateExam(ses.exam, ses.answers, ses.timedAnswers, ses.flags, {}, ses.sectionLaps, ses.selectedOptionalSecs);
    const attempt = KT.normalizeAttempt({
      id: KT.uid('att'),
      date: attemptDate,
      inputMode: ses.isPaperMode ? 'paper' : 'online',
      examId: ses.exam.id, examType: ses.exam.examType,
      materialName: ses.exam.materialName || '', title: ses.exam.title, year: ses.exam.year, session: ses.exam.session,
      subjectId: ses.exam.subjectId, subject: ses.exam.subject, timeLimitSec: ses.timeLimitSec,
      elapsedSec, extendedSec, isExtended,
      score: ev.score, timedScore: ev.timedScore, maxScore: ev.maxScore,
      totalQuestions: ev.totalQuestions, correctQuestions: ev.correctQuestions, partialQuestions: ev.partialQuestions,
      keyedQuestions: ev.keyedQuestions, totalMarks: ev.totalMarks, answeredMarks: ev.answeredMarks,
      correctMarks: ev.correctMarks, unsureCorrectCount: ev.unsureCorrectCount, extSummary: ev.extSummary,
      sectionStats: ev.sectionStats, sectionLaps: KT.clone(ses.sectionLaps),
      selectedOptionalSecs: ses.selectedOptionalSecs.slice(), answers: KT.clone(ses.answers),
      timedAnswers: ses.timedAnswers ? KT.clone(ses.timedAnswers) : null, flags: KT.clone(ses.flags),
      missTags: {}, examSnapshot: KT.clone(ses.exam)
    });

    const draftId = ses.draftId;
    KT.state.attempts.unshift(attempt);
    KT.state.attempts.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    KT.state.drafts = KT.state.drafts.filter(d => d.id !== draftId);
    KT.state.session = null; KT.state.activeReviewId = attempt.id;
    KT.state.reviewTab = ev.keyedQuestions === 0 ? 'editor' : 'summary';
    KT.state.reviewFilter = 'all'; KT.state.view = 'review';
    document.body.classList.remove('in-exam'); KT.saveLocal(); KT.render();
    if (KT.CloudBridge.isGAS()) {
      await KT.CloudBridge.runSafe('saveAttempt', { attempt, detailRows: ev.detailRows });
      await KT.CloudBridge.runSafe('deleteDraft', draftId);
    }
  };

  /**
   * 演習メタ情報の後付け編集（科目・タイトル・問題集名・年度・日時・所要時間等）
   */
  KT.updateAttemptMeta = async function(attemptId, meta) {
    const att = KT.state.attempts.find(a => a.id === attemptId);
    if (!att || !meta) return;
    if (meta.title != null) { att.title = String(meta.title).trim() || att.title; att.examSnapshot.title = att.title; }
    if (meta.subjectId != null) { att.subjectId = meta.subjectId; att.examSnapshot.subjectId = meta.subjectId; }
    if (meta.subject != null) { att.subject = String(meta.subject).trim() || att.subject; att.examSnapshot.subject = att.subject; }
    if (meta.materialName != null) { att.materialName = String(meta.materialName).trim(); att.examSnapshot.materialName = att.materialName; }
    if (meta.examType != null) { att.examType = String(meta.examType).trim() || att.examType; att.examSnapshot.examType = att.examType; }
    if (meta.year != null && meta.year !== '') { att.year = Number(meta.year) || att.year; att.examSnapshot.year = att.year; }
    if (meta.session != null) { att.session = String(meta.session).trim(); att.examSnapshot.session = att.session; }
    if (meta.inputMode != null) { att.inputMode = meta.inputMode; }
    if (meta.date) {
      const dt = new Date(meta.date);
      if (!isNaN(dt.getTime())) att.date = dt.toISOString();
    }
    if (meta.elapsedMin != null && meta.elapsedMin !== '') {
      att.elapsedSec = Math.max(0, Math.round(Number(meta.elapsedMin) * 60));
    }
    if (meta.extendedMin != null && meta.extendedMin !== '') {
      att.extendedSec = Math.max(0, Math.round(Number(meta.extendedMin) * 60));
      att.isExtended = att.extendedSec > 0;
    }
    if (meta.maxScore != null && Number(meta.maxScore) > 0) {
      att.maxScore = Number(meta.maxScore);
      att.examSnapshot.maxScore = att.maxScore;
    }
    KT.state.attempts.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    await KT.recalculateAttempt(att.id, false);
    KT.toast('演習情報を更新しました');
  };

  KT.recalculateAttempt = async function(attemptId, syncToMaster) {
    const att = KT.state.attempts.find(a => a.id === attemptId); if (!att) return;
    att.examSnapshot = KT.normalizeExam(att.examSnapshot, att);
    const ev = KT.evaluateExam(att.examSnapshot, att.answers, att.timedAnswers, att.flags, att.missTags, att.sectionLaps, att.selectedOptionalSecs);
    Object.assign(att, {
      score: ev.keyedQuestions === 0 && att._isLegacyRecord && att.legacyScore != null ? att.legacyScore : ev.score,
      timedScore: ev.keyedQuestions === 0 && att._isLegacyRecord && att.legacyScore != null ? att.legacyScore : ev.timedScore,
      maxScore: ev.maxScore || att.examSnapshot.maxScore || att.maxScore,
      totalQuestions: ev.totalQuestions, correctQuestions: ev.correctQuestions, partialQuestions: ev.partialQuestions,
      keyedQuestions: ev.keyedQuestions, totalMarks: ev.totalMarks, answeredMarks: ev.answeredMarks,
      correctMarks: ev.correctMarks, unsureCorrectCount: ev.unsureCorrectCount, extSummary: ev.extSummary,
      sectionStats: ev.sectionStats
    });
    if (ev.keyedQuestions > 0) delete att._isLegacyRecord;
    if (syncToMaster) KT.state.customExams[att.examSnapshot.id] = KT.clone(att.examSnapshot);
    KT.saveLocal(); KT.render();
    if (KT.CloudBridge.isGAS()) {
      await KT.CloudBridge.runSafe('updateAttempt', { attempt: att, detailRows: ev.detailRows });
      if (syncToMaster) await KT.CloudBridge.runSafe('saveCustomExam', att.examSnapshot);
    }
  };

  KT.deleteAttempt = async function(attemptId) {
    KT.state.attempts = KT.state.attempts.filter(a => a.id !== attemptId);
    if (KT.state.activeReviewId === attemptId) {
      KT.state.activeReviewId = KT.state.attempts[0] ? KT.state.attempts[0].id : null;
      if (!KT.state.activeReviewId) KT.state.view = 'home';
    }
    KT.saveLocal(); KT.render(); KT.toast('削除しました');
    if (KT.CloudBridge.isGAS()) await KT.CloudBridge.runSafe('deleteAttempt', attemptId);
  };

  // =========================================================
  // 11. Improved AI Scan Parser & Section/Sub-Section Applier
  // =========================================================
  function extractJsonString(rawText) {
    let s = String(rawText || '').trim();
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    const firstBrace = s.indexOf('{');
    const firstBracket = s.indexOf('[');
    let start = -1, end = -1;
    if (firstBrace >= 0 && (firstBracket < 0 || firstBrace < firstBracket)) {
      start = firstBrace; end = s.lastIndexOf('}');
    } else if (firstBracket >= 0) {
      start = firstBracket; end = s.lastIndexOf(']');
    }
    if (start >= 0 && end > start) return s.slice(start, end + 1);
    return s;
  }

  function normVal(v) {
    return String(v == null ? '' : v)
      .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[ａ-ｚＡ-Ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0).toLowerCase())
      .replace(/[－ー―]/g, '-')
      .trim();
  }

  KT.normalizeAiScanResult = function(rawText) {
    const jsonStr = extractJsonString(rawText);
    const parsed = JSON.parse(jsonStr);
    let rawSecs = [];

    if (Array.isArray(parsed)) {
      rawSecs = [{ title: '第1問', parentNo: 1, subLabel: '', field: '', questions: parsed }];
    } else if (parsed && Array.isArray(parsed.sections)) {
      rawSecs = parsed.sections;
    } else if (parsed && Array.isArray(parsed.items)) {
      rawSecs = [{ title: '第1問', parentNo: 1, subLabel: '', field: '', questions: parsed.items }];
    } else {
      throw new Error('JSONに sections 配列が見つかりません');
    }

    const sections = rawSecs.map((rs, idx) => {
      const meta = parseSectionTitleMeta(rs.title, idx + 1);
      const pNo = Number(rs.parentNo) || meta.parentNo || (idx + 1);
      const sub = rs.subLabel != null && rs.subLabel !== ''
        ? String(rs.subLabel).replace(/[Ａ-Ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).toUpperCase()
        : meta.subLabel;
      const title = rs.title ? String(rs.title).trim() : ('第' + pNo + '問' + (sub ? ' ' + sub : ''));

      const qs = (Array.isArray(rs.questions) ? rs.questions : []).map((rq) => {
        let marks = [];
        if (Array.isArray(rq.marks) && rq.marks.length) {
          marks = rq.marks.map(rm => ({
            label: normVal(rm.label).toUpperCase().replace(/[a-z]/g, c => c),
            answer: normVal(rm.answer)
          }));
        } else if (rq.label != null) {
          marks = [{
            label: normVal(rq.label),
            answer: normVal(rq.answer)
          }];
        }
        return {
          points: Number(rq.points) || 0,
          unordered: Boolean(rq.unordered),
          allCorrect: Boolean(rq.allCorrect),
          partialMap: rq.partialMap && typeof rq.partialMap === 'object' ? rq.partialMap : null,
          matchTable: rq.matchTable && typeof rq.matchTable === 'object' ? rq.matchTable : null,
          linked: Array.isArray(rq.linked) ? rq.linked : null,
          note: rq.note ? String(rq.note) : '',
          marks
        };
      }).filter(q => q.marks.length > 0);

      return { no: idx + 1, parentNo: pNo, subLabel: sub, title, field: rs.field ? String(rs.field) : '', questions: qs };
    }).filter(s => s.questions.length > 0);

    let totalMarks = 0, totalPoints = 0;
    sections.forEach(s => s.questions.forEach(q => { totalPoints += q.points; totalMarks += q.marks.length; }));
    return { sections, totalMarks, totalPoints };
  };

  /**
   * AI解析結果を既存の演習レコードへ安全反映（ユーザー解答・フラグを可能な限り完全保持）
   * mode: 'structure'（大問・中問ごと再構成・推奨） | 'answers_only'（既存枠に流し込み）
   */
  KT.applyAiScanResult = async function(attemptId, parsed, mode) {
    const att = KT.state.attempts.find(a => a.id === attemptId);
    if (!att || !parsed || !Array.isArray(parsed.sections)) return 0;
    const ex = att.examSnapshot;

    if (mode === 'structure') {
      // 既存の回答・フラグ・タグを退避（大問インデックス＋ラベル、全体ラベル、通し番号順の3段構え）
      const oldMarks = KT.getAllMarksFlat(ex);
      const isKana = ex.numbering === 'katakana';
      const bySecLabel = {};
      const byLabelFirst = {};
      oldMarks.forEach((om, flatIdx) => {
        const key = om.sIdx + '::' + om.label;
        bySecLabel[key] = om;
        if (!byLabelFirst[om.label]) byLabelFirst[om.label] = om;
        om._flatIdx = flatIdx;
      });

      const newAnswers = {};
      const newTimedAnswers = att.timedAnswers ? {} : null;
      const newFlags = {};
      const newMissTags = {};
      const usedOldIds = new Set();

      let flatCursor = 0;
      const newSections = parsed.sections.map((ps, sIdx) => {
        const sNo = sIdx + 1;
        const qs = ps.questions.map((pq, qIdx) => {
          const qId = 'ai_s' + sNo + '_q' + (qIdx + 1);
          const marks = pq.marks.map((pm, mIdx) => {
            const mId = 'ai_s' + sNo + '_m' + (qIdx + 1) + '_' + (mIdx + 1);
            let matchedOld = null;
            if (isKana) {
              const cand = bySecLabel[sIdx + '::' + pm.label];
              if (cand && !usedOldIds.has(cand.id)) matchedOld = cand;
            } else {
              const cand = byLabelFirst[pm.label];
              if (cand && !usedOldIds.has(cand.id)) matchedOld = cand;
            }
            if (!matchedOld && oldMarks[flatCursor] && !usedOldIds.has(oldMarks[flatCursor].id)) {
              matchedOld = oldMarks[flatCursor];
            }
            flatCursor++;
            if (matchedOld) {
              usedOldIds.add(matchedOld.id);
              if (att.answers[matchedOld.id] != null) newAnswers[mId] = att.answers[matchedOld.id];
              if (newTimedAnswers && att.timedAnswers[matchedOld.id] != null) newTimedAnswers[mId] = att.timedAnswers[matchedOld.id];
              if (att.flags[matchedOld.id] != null) newFlags[mId] = att.flags[matchedOld.id];
              if (att.missTags[matchedOld.id] != null) newMissTags[mId] = att.missTags[matchedOld.id];
            }
            return { id: mId, label: pm.label, validCols: ex.sheetCols.slice(), answer: pm.answer };
          });
          return {
            id: qId,
            points: pq.points > 0 ? pq.points : 2,
            unordered: pq.unordered,
            allCorrect: pq.allCorrect,
            partialMap: pq.partialMap,
            matchTable: pq.matchTable,
            linkedRules: null,
            _rawLinked: pq.linked,
            marks
          };
        });
        return {
          no: sNo, parentNo: ps.parentNo, subLabel: ps.subLabel,
          title: ps.title, field: ps.field || '', required: true, questions: qs
        };
      });

      // Resolve linked rules against new mark IDs
      const newFlat = [];
      newSections.forEach(s => s.questions.forEach(q => q.marks.forEach(m => newFlat.push({ sNo: s.no, label: m.label, id: m.id }))));
      newSections.forEach(s => s.questions.forEach(q => {
        if (Array.isArray(q._rawLinked) && q._rawLinked.length) {
          q.linkedRules = q._rawLinked.map(lr => {
            const lbl = normVal(lr.whenLabel);
            const found = newFlat.find(x => x.sNo === s.no && x.label === lbl) || newFlat.find(x => x.label === lbl);
            return { whenMarkId: found ? found.id : lbl, whenVal: normVal(lr.whenVal), answer: normVal(lr.answer) };
          });
        }
        delete q._rawLinked;
      }));

      ex.sections = newSections;
      ex.isFlatSerial = false;
      att.answers = newAnswers;
      if (newTimedAnswers) att.timedAnswers = newTimedAnswers;
      att.flags = newFlags;
      att.missTags = newMissTags;
      KT.ensureSheetColumns(ex);
      await KT.recalculateAttempt(att.id, true);
      return parsed.totalMarks;
    }

    // answers_only: セクション別照合（カタカナ重複対応）＋ラベル照合
    let hit = 0;
    const isKana = ex.numbering === 'katakana';
    const allNewItems = [];
    parsed.sections.forEach((ps, sIdx) => ps.questions.forEach(pq => pq.marks.forEach((pm, mIdx) => {
      allNewItems.push({ sIdx, parentNo: ps.parentNo, label: pm.label, answer: pm.answer, pq, isHead: mIdx === 0 });
    })));
    const usedAi = new Set();

    ex.sections.forEach((sec, sIdx) => {
      sec.questions.forEach(q => {
        q.marks.forEach((m, mIdx) => {
          const lbl = normVal(m.label);
          let matchIdx = -1;
          if (isKana) {
            matchIdx = allNewItems.findIndex((it, idx) => !usedAi.has(idx) && (it.sIdx === sIdx || it.parentNo === sec.parentNo) && it.label === lbl);
          } else {
            matchIdx = allNewItems.findIndex((it, idx) => !usedAi.has(idx) && it.label === lbl);
          }
          if (matchIdx >= 0) {
            usedAi.add(matchIdx);
            const it = allNewItems[matchIdx];
            if (it.answer !== '') m.answer = it.answer;
            if (mIdx === 0 && it.isHead) {
              if (it.pq.points > 0) q.points = it.pq.points;
              if (it.pq.unordered) q.unordered = true;
              if (it.pq.partialMap) q.partialMap = it.pq.partialMap;
              if (it.pq.matchTable) q.matchTable = it.pq.matchTable;
            }
            hit++;
          }
        });
      });
    });

    KT.ensureSheetColumns(ex);
    await KT.recalculateAttempt(att.id, true);
    return hit;
  };

  // =========================================================
  // 12. Modals, Exports & Boot
  // =========================================================
  KT.openModal = function(html) {
    KT.state.modalHtml = html;
    const host = document.getElementById('modalHost');
    if (host) host.innerHTML = html;
  };
  KT.closeModal = function() {
    KT.state.modalHtml = null;
    const host = document.getElementById('modalHost');
    if (host) host.innerHTML = '';
  };

  KT.openSoundEnableWarning = function() {
    KT.openModal(
      '<div class="modal-backdrop" data-act="close-modal-bg">' +
        '<div class="modal-box" style="max-width:460px">' +
          '<div class="modal-head"><h3 class="card-title" style="color:var(--danger)">' + KT.ICONS.alert(18) + ' 通知音をオンにしますか？</h3>' +
            '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + KT.ICONS.x(16) + '</button></div>' +
          '<div class="modal-body"><p style="margin:0 0 10px">自習室・図書館での誤鳴動を防ぐため<strong>原則無音</strong>です。</p>' +
            '<p class="sub" style="margin:0;font-size:13px">オンにすると5秒カウントダウン・残り10/5分・終了時に鳴り、継続中は毎回開始前に警告が出ます。</p></div>' +
          '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">無音のまま</button>' +
            '<button type="button" class="btn btn-danger" data-act="confirm-sound-on">理解して音ありにする</button></div>' +
        '</div>' +
      '</div>'
    );
  };

  KT.downloadCSV = function(filename, rows) {
    const csv = '\uFEFF' + rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
  };

  KT.exportSummaryCSV = function() {
    const head = ['attemptId','日時','入力方式','区分','年度','回','科目','タイトル','定時得点','最終得点','満点','得点率(%)','経過秒','延長秒','回答マーク数','総マーク数','自信なし正解数'];
    const rows = [head].concat(KT.state.attempts.map(a => [
      a.id, a.date, a.inputMode === 'paper' ? '紙演習' : 'オンライン', a.examType, a.year, a.session, a.subject, a.title,
      a.timedScore != null ? a.timedScore : a.score, a.score, a.maxScore,
      a.maxScore ? ((a.score / a.maxScore) * 100).toFixed(1) : '0.0',
      a.elapsedSec || 0, a.extendedSec || 0, a.answeredMarks || 0, a.totalMarks || 0, a.unsureCorrectCount || 0
    ]));
    KT.downloadCSV('kyotsu_summary_' + new Date().toISOString().slice(0,10) + '.csv', rows);
    KT.toast('CSV出力完了');
  };

  KT.exportBackupJSON = function() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), version: '2.2', settings: KT.state.settings, attempts: KT.state.attempts, customExams: KT.state.customExams, drafts: KT.state.drafts }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'kyotsu_backup_' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
    KT.toast('JSON保存完了');
  };

  KT.importBackupJSON = function(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(String(reader.result || '{}'));
        if (d.settings) KT.state.settings = Object.assign({}, KT.DEFAULT_SETTINGS, d.settings);
        if (Array.isArray(d.attempts)) KT.state.attempts = d.attempts.map(KT.normalizeAttempt).filter(Boolean);
        if (d.customExams) {
          const nm = {}; Object.keys(d.customExams).forEach(k => { nm[k] = KT.normalizeExam(d.customExams[k]); });
          KT.state.customExams = nm;
        }
        if (Array.isArray(d.drafts)) KT.state.drafts = d.drafts;
        KT.applyVisualSettings(); KT.saveLocal(); KT.render(); KT.toast('復元完了');
      } catch (e) { KT.toast('JSON読込失敗'); }
    };
    reader.readAsText(file);
  };

  KT.render = () => { if (typeof KT.renderApp === 'function') KT.renderApp(); };

  KT.boot = async function() {
    KT.loadLocal(); KT.applyVisualSettings(); KT.render();
    if (KT.CloudBridge.isGAS()) {
      const data = await KT.CloudBridge.runSafe('loadAllData');
      if (data) {
        KT.state.spreadsheetUrl = data.spreadsheetUrl || '';
        KT.state.hasGeminiKey = Boolean(data.hasGeminiKey);
        if (data.settings) { KT.state.settings = Object.assign({}, KT.DEFAULT_SETTINGS, data.settings); KT.applyVisualSettings(); }
        if (Array.isArray(data.attempts) && data.attempts.length) {
          KT.state.attempts = data.attempts
            .map(KT.normalizeAttempt)
            .filter(Boolean)
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        }
        if (data.customExams) {
          Object.keys(data.customExams).forEach(k => { KT.state.customExams[k] = KT.normalizeExam(data.customExams[k]); });
        }
        if (Array.isArray(data.drafts)) {
          KT.state.drafts = data.drafts.map(dr => { if (dr && dr.exam) dr.exam = KT.normalizeExam(dr.exam, dr); return dr; }).filter(Boolean);
        }
        KT.saveLocal(); KT.render();
      }
    } else KT.setSyncStatus('local', 'ローカル保存');
  };
})();
