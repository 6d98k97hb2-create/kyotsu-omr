(function() {
  'use strict';
  const KT = window.KT = window.KT || {};

  // =========================================================
  // 1. Root App Renderer, Side Dock Class Control & Topbar
  // =========================================================
  function shouldShowSideDock() {
    const st = KT.state;
    if (st.view === 'exam' && st.session && st.session.isPaperMode && st.settings.useFixedKeyboard !== false) {
      return true;
    }
    if (st.view === 'review' && st.reviewTab === 'editor') {
      if (st.editorSubMode === 'points') return true;
      if (st.editorSubMode === 'answer' && st.settings.useFixedKeyboard !== false) return true;
    }
    return false;
  }

  KT.renderApp = function() {
    const root = document.getElementById('appRoot');
    if (!root) return;
    const st = KT.state;
    const hasDock = shouldShowSideDock();
    const collapsed = st.settings.sideDockOpen === false;

    document.body.classList.toggle('has-side-dock', hasDock);
    document.body.classList.toggle('side-dock-collapsed', hasDock && collapsed);

    let html = '';
    if (st.view === 'exam' && st.session) {
      html = KT.renderExamView();
      if (hasDock) html += renderPaperSideDock(st.session);
    } else {
      html += KT.renderTopbar();
      html += '<main class="container">';
      if (st.view === 'archive') html += KT.renderArchiveView();
      else if (st.view === 'review') html += (typeof KT.renderReviewView === 'function' ? KT.renderReviewView() : '');
      else if (st.view === 'analysis') html += (typeof KT.renderAnalysisView === 'function' ? KT.renderAnalysisView() : '');
      else html += KT.renderHomeView();
      html += '</main>';
      if (hasDock && typeof KT.renderReviewSideDock === 'function') {
        html += KT.renderReviewSideDock();
      }
    }

    root.innerHTML = html;
    if (st.view === 'exam' && st.session && !st.session.isPaperMode) {
      KT.updateTimerDOM();
    }
  };

  KT.renderTopbar = function() {
    const st = KT.state, I = KT.ICONS;
    const iconSvg = typeof KT.renderPwaIconSvg === 'function' ? KT.renderPwaIconSvg(24, 6) : I.grid(20);

    return (
      '<header class="topbar"><div class="topbar-inner">' +
        '<div class="brand" data-act="nav" data-view="home" style="cursor:pointer">' +
          iconSvg +
          '<strong>共テ OMR</strong>' +
          '<span class="badge tnum" style="font-size:10.5px">v2.3</span>' +
        '</div>' +

        '<nav class="nav-tabs">' +
          '<button type="button" class="nav-tab ' + (st.view === 'home' ? 'active' : '') + '" data-act="nav" data-view="home">' + I.play(15) + '<span>ホーム</span></button>' +
          '<button type="button" class="nav-tab ' + (st.view === 'archive' ? 'active' : '') + '" data-act="nav" data-view="archive">' + I.book(15) + '<span>過去問</span></button>' +
          '<button type="button" class="nav-tab ' + (st.view === 'review' ? 'active' : '') + '" data-act="nav" data-view="review">' + I.check(15) + '<span>採点・履歴</span></button>' +
          '<button type="button" class="nav-tab ' + (st.view === 'analysis' ? 'active' : '') + '" data-act="nav" data-view="analysis">' + I.chart(15) + '<span>分析</span></button>' +
        '</nav>' +

        '<div class="flex">' +
          '<span id="syncPill" class="sync-pill ' + KT.esc(st.syncStatus || 'local') + '">' +
            '<span class="sync-dot"></span><span class="sync-text">' + KT.esc(st.syncLabel || 'ローカル') + '</span>' +
          '</span>' +
          '<button type="button" class="btn btn-ghost btn-icon" data-act="toggle-theme" title="テーマ切替">' +
            (st.settings.theme === 'dark' ? I.sun(16) : I.moon(16)) +
          '</button>' +
          '<button type="button" class="btn btn-ghost btn-icon" data-act="open-settings" title="設定">' + I.settings(16) + '</button>' +
        '</div>' +
      '</div></header>'
    );
  };

  // =========================================================
  // 2. Home View (Drafts / Workbook & Paper Builder / Presets / Recent)
  // =========================================================
  KT.renderHomeView = function() {
    const st = KT.state, I = KT.ICONS;
    let html = '';

    // 2-1. Unfinished Drafts
    if (st.drafts && st.drafts.length > 0) {
      html += '<section class="card" style="border-color:var(--warn-border);background:var(--warn-bg)">' +
        '<div class="card-head"><h2 class="card-title" style="color:var(--warn)">' + I.clock(16) + ' 一時保存中の演習（' + st.drafts.length + '件）</h2></div>' +
        '<div style="display:flex;flex-direction:column;gap:8px">';
      st.drafts.forEach(d => {
        const modeBadge = d.isPaperMode
          ? '<span class="badge badge-accent">紙入力</span>'
          : (d.isExtended ? '<span class="badge badge-warn">延長中</span>' : '<span class="badge">残 ' + KT.formatSec(d.remainingSec) + '</span>');
        html += '<div class="flex-between" style="padding:10px 12px;border-radius:8px;background:var(--surface);border:1px solid var(--border);gap:10px;flex-wrap:wrap">' +
          '<div>' +
            '<div class="flex" style="gap:6px"><strong>' + KT.esc(d.title || d.subject) + '</strong> ' + modeBadge + '</div>' +
            '<div class="muted tnum" style="font-size:12px;margin-top:2px">' + KT.esc(KT.formatDateShort(d.updatedAt)) + ' ／ 回答 ' + (d.answeredMarks || 0) + ' / ' + (d.totalMarks || 0) + ' 欄</div>' +
          '</div>' +
          '<div class="flex">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="resume-draft" data-id="' + KT.esc(d.id) + '">' + I.play(13) + ' 再開</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="delete-draft" data-id="' + KT.esc(d.id) + '" title="削除">' + I.trash(14) + '</button>' +
          '</div>' +
        '</div>';
      });
      html += '</div></section>';
    }

    // 2-2. Workbook / Paper Builder
    html += renderWorkbookBuilder();

    // 2-3. My Presets
    const presets = Array.isArray(st.settings.userPresets) ? st.settings.userPresets : [];
    if (presets.length > 0) {
      html += '<section class="card"><div class="card-head"><h2 class="card-title">' + I.grid(16) + ' マイプリセット</h2></div><div class="grid-3">';
      presets.forEach(p => {
        html += '<div style="padding:12px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border);display:flex;flex-direction:column;justify-content:space-between;gap:10px">' +
          '<div>' +
            '<div class="flex-between" style="gap:6px"><strong>' + KT.esc(p.title || p.materialName || p.subjectName) + '</strong>' +
              '<button type="button" class="btn btn-ghost btn-xs" data-act="preset-delete" data-id="' + KT.esc(p.id) + '" title="削除">' + I.trash(13) + '</button></div>' +
            '<div class="muted tnum" style="font-size:12px;margin-top:3px">' + KT.esc(p.subjectName) + (p.examType ? '｜' + KT.esc(p.examType) : '') + (p.materialName ? '｜' + KT.esc(p.materialName) : '') + '</div>' +
            '<div class="sub tnum" style="font-size:11.5px;margin-top:2px">' + (p.timeLimitMin || 60) + '分 ／ ' + (p.maxScore || 100) + '点</div>' +
          '</div>' +
          '<div class="flex" style="gap:6px">' +
            '<button type="button" class="btn btn-primary btn-sm" style="flex:1" data-act="preset-start" data-id="' + KT.esc(p.id) + '">' + I.play(13) + ' 演習</button>' +
            '<button type="button" class="btn btn-sm" data-act="preset-paper" data-id="' + KT.esc(p.id) + '" title="紙媒体で解いた結果を記録">' + I.edit(13) + ' 紙記録</button>' +
          '</div>' +
        '</div>';
      });
      html += '</div></section>';
    }

    // 2-4. Recent Attempts
    html += '<section class="card"><div class="card-head"><h2 class="card-title">' + I.check(16) + ' 最近の演習（' + st.attempts.length + '件）</h2>' +
      (st.attempts.length ? '<button type="button" class="btn btn-sm" data-act="open-attempt-picker">' + I.search(13) + ' 全履歴を検索・一覧</button>' : '') +
    '</div>';

    if (!st.attempts.length) {
      html += '<p class="muted" style="margin:6px 0 0;font-size:13px">まだ履歴がありません。上のフォームまたは「過去問」から演習を開始するか、紙で解いた結果を記録してください。</p>';
    } else {
      html += '<div style="overflow-x:auto"><table class="data-table"><thead><tr>' +
        '<th>日時</th><th>タイトル・区分</th><th>得点</th><th>時間</th><th style="text-align:right">操作</th></tr></thead><tbody>';
      st.attempts.slice(0, 10).forEach(a => {
        const scText = a.keyedQuestions === 0
          ? (a.score > 0 ? ('<strong>' + a.score + '</strong>/' + a.maxScore) : '<span class="badge badge-warn">未採点</span>')
          : (a.isExtended
              ? (a.timedScore + '→<strong>' + a.score + '</strong>/' + a.maxScore)
              : ('<strong>' + a.score + '</strong>/' + a.maxScore));
        const pBadge = KT.formatPaperBadge(a.inputMode);
        html += '<tr>' +
          '<td class="tnum sub" style="white-space:nowrap">' + KT.esc(KT.formatDateShort(a.date)) + '</td>' +
          '<td><strong>' + KT.esc(KT.getAttemptDisplayTitle(a)) + '</strong>' +
            ' <span class="badge">' + KT.esc(a.subject) + '</span>' +
            (a.examType ? ' <span class="badge">' + KT.esc(KT.abbrExamType(a.year, a.examType)) + '</span>' : '') +
            (pBadge && !String(a.title || '').includes(pBadge) ? ' <span class="badge badge-accent">' + KT.esc(pBadge) + '</span>' : '') +
            (a.isExtended ? ' <span class="badge badge-warn">延長</span>' : '') +
          '</td>' +
          '<td class="tnum" style="white-space:nowrap">' + scText + '</td>' +
          '<td class="tnum sub" style="white-space:nowrap">' + KT.formatSec(a.elapsedSec) + (a.extendedSec ? ' (+' + KT.formatSec(a.extendedSec) + ')' : '') + '</td>' +
          '<td style="text-align:right;white-space:nowrap"><button type="button" class="btn btn-sm" data-act="open-review" data-id="' + KT.esc(a.id) + '">開く</button></td>' +
        '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</section>';

    return html;
  };

  function getWbAutoTitlePreview(inputMode) {
    const f = KT.state.wbForm;
    const sub = KT.getSubject(f.subjectId);
    const subName = sub.isCustom ? (String(f.customSubjectName || '').trim() || 'その他') : sub.name;
    return KT.buildWildcardTitle({
      date: new Date().toISOString(),
      year: new Date().getFullYear(),
      examType: f.examType || '市販問題集',
      materialName: f.materialName || '',
      round: f.roundNum || '',
      subject: subName,
      inputMode: inputMode
    });
  }

  function renderWorkbookBuilder() {
    const st = KT.state, f = st.wbForm, I = KT.ICONS;
    const sub = KT.getSubject(f.subjectId);
    const catSubjects = KT.SUBJECTS.filter(s => s.cat === f.cat);
    const matMeta = KT.getMaterialMeta(f.materialName);
    const suggestions = KT.getMaterialSuggestions(f.materialName);
    const formattedRound = KT.formatRound(f.materialName, f.roundNum);
    const autoPreviewOnline = getWbAutoTitlePreview('online');
    const autoPreviewPaper = getWbAutoTitlePreview('paper');

    let html = '<section class="card"><div class="card-head"><div>' +
      '<h2 class="card-title">' + I.fileText(16) + ' 問題集・講習・模試の演習 ／ 紙演習の記録</h2>' +
      '<p class="muted" style="font-size:12px;margin:3px 0 0">オンライン本番演習と、紙マークシートの一括入力（固定キーボード対応）を選べます。</p>' +
    '</div></div>';

    // Category chips
    html += '<div class="chip-row" style="margin-bottom:8px">' +
      KT.SUBJECT_CATEGORIES.map(c =>
        '<button type="button" class="chip ' + (f.cat === c.id ? 'on' : '') + '" data-act="wb-cat" data-cat="' + c.id + '">' + KT.esc(c.name) + '</button>'
      ).join('') +
    '</div>';

    // Subject chips
    html += '<div class="chip-row" style="margin-bottom:10px">' +
      catSubjects.map(s =>
        '<button type="button" class="chip ' + (f.subjectId === s.id ? 'on' : '') + '" data-act="wb-sub" data-id="' + s.id + '">' + KT.esc(s.name) + '</button>'
      ).join('') +
    '</div>';

    // Exam Type chips (including 講習 / 突破S)
    html += '<div class="chip-row" style="margin-bottom:14px"><span class="muted" style="font-size:11.5px;align-self:center;font-weight:700">区分:</span>' +
      KT.EXAM_TYPES.map(t =>
        '<button type="button" class="chip ' + ((f.examType || '市販問題集') === t ? 'on' : '') + '" data-act="wb-type" data-val="' + KT.esc(t) + '">' + KT.esc(t) + '</button>'
      ).join('') +
    '</div>';

    // Metadata inputs
    html += '<div class="grid-3">';
    if (sub.isCustom) {
      html += '<div><label class="field-label">自由科目名</label>' +
        '<input class="input" data-wb="customSubjectName" value="' + KT.esc(f.customSubjectName) + '" placeholder="例：大学別模試"></div>';
    }
    html += '<div><label class="field-label">問題集・教材名' + (matMeta.abbr ? ' <span class="badge badge-accent">略称: ' + KT.esc(matMeta.abbr) + '</span>' : '') + '</label>' +
      '<input class="input" data-wb="materialName" value="' + KT.esc(f.materialName) + '" placeholder="入力すると過去ログ候補を表示">' +
      '<div id="wbMatSuggest" class="suggest-bar">' +
        suggestions.map(it =>
          '<button type="button" class="suggest-chip ' + (f.materialName === it.name ? 'on' : '') + '" data-act="wb-mat-chip" data-val="' + KT.esc(it.name) + '">' +
            KT.esc(it.name) + (it.abbr && it.abbr !== it.name ? (' (' + KT.esc(it.abbr) + ')') : '') +
            ((it.unitPrefix || it.unitSuffix) ? (' [' + KT.esc(it.unitPrefix + 'n' + it.unitSuffix) + ']') : '') +
          '</button>'
        ).join('') +
      '</div></div>';

    const unitHint = (matMeta.unitPrefix || matMeta.unitSuffix)
      ? ('固定単位: ' + matMeta.unitPrefix + 'n' + matMeta.unitSuffix)
      : '数字または回次名（例: 3 / 本試）';
    html += '<div><label class="field-label">回次・講数（' + KT.esc(unitHint) + '）</label>' +
      '<input class="input tnum" data-wb="roundNum" value="' + KT.esc(f.roundNum || '') + '" placeholder="例：3">' +
      '<div id="wbRoundPreview" class="muted tnum" style="font-size:11.5px;margin-top:4px">' +
        (formattedRound ? ('適用結果: <strong>' + KT.esc(formattedRound) + '</strong>（数値: ' + KT.esc(KT.extractRoundNum(f.roundNum) || '—') + '）') : '※設定の教材辞書で教材ごとの単位を固定できます') +
      '</div></div>';

    html += '<div><label class="field-label">マーク列プリセット</label>' +
      '<select class="select" data-change="wb-cols">' +
      Object.values(KT.COL_PRESETS).map(p =>
        '<option value="' + p.key + '" ' + (f.colsKey === p.key ? 'selected' : '') + '>' + KT.esc(p.label) + '</option>'
      ).join('') + '</select></div>';
    html += '</div>';

    // Individual Title Override + Wildcard Auto Preview
    html += '<div class="mt-3">' +
      '<label class="field-label">演習名（空欄でワイルドカード自動生成・手入力で個別指定可）</label>' +
      '<input class="input" data-wb="title" value="' + KT.esc(f.title) + '" placeholder="' + KT.esc(autoPreviewOnline) + '">' +
      '<div id="wbTitlePreview" class="muted" style="font-size:11.5px;margin-top:4px">' +
        '自動命名プレビュー：オンライン <strong>' + KT.esc(autoPreviewOnline) + '</strong> ／ 紙記録 <strong>' + KT.esc(autoPreviewPaper) + '</strong>' +
      '</div></div>';

    // Structure & Time/MaxScore
    html += '<div class="grid-4 mt-3">';
    if (sub.numbering === 'katakana') {
      const parsedPat = KT.parseSectionPattern(f.secCountsText, sub.defaultSecPattern);
      const patPreview = parsedPat.map((n, i) => '第' + (i + 1) + '問:' + n + '欄(〜' + KT.kanaAt(n - 1) + ')').join(' / ');
      html += '<div style="grid-column:span 2"><label class="field-label">各大問のマーク数（数値 または 末尾カタカナで指定可）</label>' +
        '<input class="input tnum" data-wb="secCountsText" value="' + KT.esc(f.secCountsText) + '" placeholder="例：15,16,15,14 または ソ,タ,ソ,セ">' +
        '<div id="wbSecPatPreview" class="muted tnum" style="font-size:11.5px;margin-top:4px">' + KT.esc(patPreview) + '</div></div>';
    } else if (sub.numbering === 'dual_serial') {
      html += '<div><label class="field-label">第1科目名 / 欄数</label><div class="flex" style="gap:4px">' +
        '<input class="input" style="flex:1" data-wb="subAName" value="' + KT.esc(f.subAName) + '">' +
        '<input class="input tnum" style="width:68px" type="number" min="1" max="100" data-wb="marksA" value="' + KT.esc(f.marksA) + '"></div></div>';
      html += '<div><label class="field-label">第2科目名 / 欄数</label><div class="flex" style="gap:4px">' +
        '<input class="input" style="flex:1" data-wb="subBName" value="' + KT.esc(f.subBName) + '">' +
        '<input class="input tnum" style="width:68px" type="number" min="1" max="100" data-wb="marksB" value="' + KT.esc(f.marksB) + '"></div></div>';
    } else {
      html += '<div><label class="field-label">総マーク欄数（後から+5欄追加可）</label>' +
        '<input class="input tnum" type="number" min="1" max="120" data-wb="totalMarks" value="' + KT.esc(f.totalMarks) + '"></div>';
    }
    html += '<div><label class="field-label">制限時間（分）</label>' +
      '<input class="input tnum" type="number" min="5" max="240" data-wb="timeLimitMin" value="' + KT.esc(f.timeLimitMin) + '"></div>';
    html += '<div><label class="field-label">満点</label>' +
      '<input class="input tnum" type="number" min="10" max="500" data-wb="maxScore" value="' + KT.esc(f.maxScore) + '"></div>';
    html += '</div>';

    // Action Bar
    html += '<div class="flex-between mt-4" style="gap:10px;flex-wrap:wrap">' +
      '<div class="flex" style="gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-primary" data-act="wb-start">' + I.play(15) + ' オンライン演習開始</button>' +
        '<button type="button" class="btn" style="border-color:var(--accent);color:var(--accent-text);background:var(--accent-soft)" data-act="wb-start-paper">' + I.edit(15) + ' 紙演習を記録（マーク一括入力）</button>' +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="wb-save-preset">' + I.plus(14) + ' マイプリセット保存</button>' +
    '</div></section>';
    return html;
  }

  function buildExamFromWbForm(overrideForm, inputMode) {
    const f = overrideForm || KT.state.wbForm;
    const sub = KT.getSubject(f.subjectId);
    const subName = sub.isCustom ? (String(f.customSubjectName || '').trim() || 'その他') : sub.name;
    const cols = (KT.COL_PRESETS[f.colsKey] || KT.COL_PRESETS.gen10).cols.slice();
    const examType = f.examType || '市販問題集';
    const roundStr = KT.formatRound(f.materialName || '', f.roundNum || '');
    const manualTitle = String(f.title || '').trim();
    const title = manualTitle || KT.buildWildcardTitle({
      date: new Date().toISOString(),
      year: new Date().getFullYear(),
      examType: examType,
      materialName: f.materialName || '',
      round: f.roundNum || '',
      subject: subName,
      inputMode: inputMode || 'online'
    });

    let exam;
    if (sub.numbering === 'katakana') {
      const pattern = KT.parseSectionPattern(f.secCountsText, sub.defaultSecPattern);
      exam = KT.buildKatakanaExam({
        examType, materialName: f.materialName || '', session: roundStr, title,
        subjectId: sub.id, subjectName: subName,
        timeLimitMin: Number(f.timeLimitMin) || sub.defaultTime,
        maxScore: Number(f.maxScore) || sub.defaultMax,
        cols, secPattern: pattern,
        selectableFrom: sub.selectableFrom || 0, selectNeed: sub.selectNeed || 0
      });
    } else if (sub.numbering === 'dual_serial') {
      exam = KT.buildDualBasicExam({
        examType, materialName: f.materialName || '', session: roundStr, title,
        subAName: f.subAName || '物基', subBName: f.subBName || '化基',
        marksA: Number(f.marksA) || 16, marksB: Number(f.marksB) || 16,
        timeLimitMin: Number(f.timeLimitMin) || 60, maxScore: Number(f.maxScore) || 100, cols
      });
    } else {
      exam = KT.buildSerialExam({
        examType, materialName: f.materialName || '', session: roundStr, title,
        subjectId: sub.id, subjectName: subName,
        totalMarks: Number(f.totalMarks) || sub.defaultMarks,
        timeLimitMin: Number(f.timeLimitMin) || sub.defaultTime,
        maxScore: Number(f.maxScore) || sub.defaultMax, cols
      });
    }
    return KT.normalizeExam(exam);
  }

  // =========================================================
  // 3. Past Exam Archive View (2000-2026)
  // =========================================================
  KT.renderArchiveView = function() {
    const st = KT.state, I = KT.ICONS;
    const mySet = new Set(st.settings.mySubjects || []);
    const filterOn = Boolean(st.settings.filterByMySubjects);

    let html = '<section class="card"><div class="card-head"><div>' +
      '<h2 class="card-title">' + I.book(16) + ' 共通テスト・センター試験 過去問アーカイブ（2000〜2026）</h2>' +
      '<p class="muted" style="font-size:12px;margin:3px 0 0">年度別の公式マーク列・制限時間を自動適用します。紙で解いた過去問も「紙記録」から即入力できます。</p>' +
    '</div><div class="flex">' +
      '<a class="btn btn-xs" href="' + KT.DNC_URL + '" target="_blank" rel="noopener">' + I.external(12) + ' 大学入試センター</a>' +
      '<a class="btn btn-xs" href="' + KT.JENA_URL + '" target="_blank" rel="noopener">' + I.external(12) + ' 過去問PDF一覧</a>' +
    '</div></div>';

    html += '<div class="flex-between" style="gap:10px;flex-wrap:wrap">' +
      '<div class="flex" style="flex-wrap:wrap">' +
        '<select class="select tnum" style="width:130px" data-change="arch-year">' +
          KT.ARCHIVE_YEARS.map(y => '<option value="' + y + '" ' + (Number(st.archiveYear) === y ? 'selected' : '') + '>' + y + '年度（' + KT.abbrExamType(y) + '）</option>').join('') +
        '</select>' +
        '<div class="chip-row">' +
          '<button type="button" class="chip ' + (st.archiveSession === '本試験' ? 'on' : '') + '" data-act="arch-session" data-val="本試験">本試験</button>' +
          '<button type="button" class="chip ' + (st.archiveSession === '追試験' ? 'on' : '') + '" data-act="arch-session" data-val="追試験">追試験</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="chip ' + (filterOn ? 'on' : '') + '" data-act="toggle-my-filter">マイ科目のみ表示</button>' +
    '</div>';

    html += '<div class="chip-row mt-3">' +
      '<button type="button" class="chip ' + (st.archiveCat === 'all' ? 'on' : '') + '" data-act="arch-cat" data-cat="all">すべて</button>' +
      KT.SUBJECT_CATEGORIES.map(c =>
        '<button type="button" class="chip ' + (st.archiveCat === c.id ? 'on' : '') + '" data-act="arch-cat" data-cat="' + c.id + '">' + KT.esc(c.name) + '</button>'
      ).join('') +
    '</div></section>';

    const list = KT.SUBJECTS.filter(s => {
      if (s.isCustom) return false;
      if (st.archiveCat !== 'all' && s.cat !== st.archiveCat) return false;
      if (filterOn && mySet.size > 0 && !mySet.has(s.id)) return false;
      return true;
    });

    html += '<div class="grid-3">';
    list.forEach(s => {
      const spec = KT.getOfficialSpec(s.id, st.archiveYear);
      const id = 'dnc_' + st.archiveYear + '_' + (st.archiveSession === '本試験' ? 'main' : 'sub') + '_' + s.id;
      const hasSavedMaster = Boolean(st.customExams && st.customExams[id]);
      const hasDetailed = Boolean(KT.OFFICIAL_DETAILED[id]);

      html += '<section class="card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px">' +
        '<div>' +
          '<div class="flex-between" style="gap:6px"><strong>' + KT.esc(s.name) + '</strong>' +
            (hasSavedMaster ? '<span class="badge badge-ok">正答登録済</span>' : (hasDetailed ? '<span class="badge badge-accent">詳細枠</span>' : '<span class="badge">標準枠</span>')) +
          '</div>' +
          '<div class="muted tnum" style="font-size:12px;margin-top:4px">' + spec.time + '分 ／ ' + spec.maxScore + '点 ／ ' + spec.cols.length + '列</div>' +
          (spec.note ? '<div class="sub" style="font-size:11.5px;margin-top:2px">' + KT.esc(spec.note) + '</div>' : '') +
        '</div>' +
        '<div class="flex" style="gap:6px">' +
          '<button type="button" class="btn btn-primary btn-sm" style="flex:1" data-act="arch-start" data-sub="' + s.id + '">' + I.play(13) + ' 演習開始</button>' +
          '<button type="button" class="btn btn-sm" data-act="arch-paper" data-sub="' + s.id + '" title="紙で解いた結果をマーク入力">' + I.edit(13) + ' 紙記録</button>' +
        '</div>' +
      '</section>';
    });
    if (!list.length) {
      html += '<div class="card" style="grid-column:1/-1;text-align:center;padding:28px" class="muted">該当科目がありません。「マイ科目のみ表示」をOFFにするか設定で科目を追加してください。</div>';
    }
    html += '</div>';
    return html;
  };

  // =========================================================
  // 4. Live Exam & Paper Record View + Fixed Keyboard Side Dock
  // =========================================================
  KT.renderExamView = function() {
    const st = KT.state, ses = st.session, ex = ses.exam, I = KT.ICONS;
    const counts = KT.getExamCounts(ex, ses.selectedOptionalSecs);
    const ansCount = Object.keys(ses.answers || {}).length;
    const isPaper = Boolean(ses.isPaperMode);
    const isPartialEdit = Boolean(ses.editingAttemptId);

    let html = '<header class="exam-bar"><div class="flex-between" style="max-width:1160px;margin:0 auto;padding:8px 12px;gap:8px;flex-wrap:wrap">' +
      '<div class="flex" style="gap:8px;min-width:0">' +
        '<strong style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px">' + KT.esc(ex.title || ex.subject) + '</strong>' +
        (isPartialEdit ? '<span class="badge badge-warn">部分修正中</span>' : (isPaper ? '<span class="badge badge-accent">紙演習記録</span>' : '')) +
        '<span class="badge tnum">' + ansCount + ' / ' + counts.mCount + '</span>' +
      '</div>';

    if (isPaper) {
      html += '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-sm ' + (st.settings.useFixedKeyboard !== false ? 'btn-primary' : '') + '" data-act="toggle-fixed-kb">' + I.keyboard(14) + ' 固定KB</button>' +
        '<button type="button" class="btn btn-sm ' + (ses.toolDrawerOpen ? 'btn-primary' : '') + '" data-act="exam-toggle-drawer">' + I.sliders(14) + ' 調整</button>' +
        '<button type="button" class="btn btn-sm" data-act="exam-save-draft">' + (isPartialEdit ? I.x(14) + ' 戻る' : I.save(14) + ' 一時保存') + '</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="exam-finish-confirm">' + I.check(14) + (isPartialEdit ? ' 修正を保存・再採点' : ' 記録を保存・採点') + '</button>' +
      '</div>';
    } else {
      const mode = st.settings.timerDisplay || 'remain';
      let timerInner = '<span class="timer-text tnum">' + KT.formatSec(ses.remainingSec) + '</span>';
      if (mode === 'bar') timerInner = '<span class="timer-bar-mini"><i style="width:100%"></i></span>';
      html += '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
        '<div id="examTimerPill" class="timer-pill">' + I.clock(14) + ' ' + timerInner + '</div>' +
        '<button type="button" class="btn btn-sm" data-act="exam-pause">' + (ses.phase === 'paused' ? I.play(14) + ' 再開' : I.pause(14) + ' 停止') + '</button>' +
        '<button type="button" class="btn btn-sm ' + (ses.toolDrawerOpen ? 'btn-primary' : '') + '" data-act="exam-toggle-drawer">' + I.sliders(14) + ' ツール</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="exam-finish-confirm">' + I.check(14) + ' 採点へ</button>' +
      '</div>';
    }
    html += '</div></header>';

    html += '<main class="container" style="padding-top:12px">';

    if (isPaper) {
      html += '<section class="card" style="padding:12px 14px;border-color:' + (isPartialEdit ? 'var(--warn-border)' : 'var(--accent)') + ';background:' + (isPartialEdit ? 'var(--warn-bg)' : 'var(--accent-soft)') + '">' +
        '<div class="grid-3" style="gap:10px">' +
          '<div><label class="field-label">実施日時</label>' +
            '<input class="input tnum" type="datetime-local" data-paper="paperDate" value="' + KT.esc(ses.paperDate || KT.toDatetimeLocal(new Date())) + '"></div>' +
          '<div><label class="field-label">所要時間（分）</label>' +
            '<input class="input tnum" type="number" min="0" max="300" data-paper="paperElapsedMin" value="' + KT.esc(ses.paperElapsedMin != null ? ses.paperElapsedMin : ex.timeLimitMin) + '"></div>' +
          '<div><label class="field-label">延長時間（分・なしは0）</label>' +
            '<input class="input tnum" type="number" min="0" max="180" data-paper="paperExtendedMin" value="' + KT.esc(ses.paperExtendedMin || 0) + '"></div>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' +
          (isPartialEdit
            ? '修正したい欄だけタップまたは右の固定キーボードで打ち替えて「修正を保存・再採点」を押してください。'
            : '右の固定キーボードを使うと自動で次問へ進み、大問・中問(A/B)区切りや合同(Enter確定)も入力しながら組めます。') +
        '</div>' +
      '</section>';
    }

    if (ses.toolDrawerOpen) {
      html += '<section class="card exam-drawer" style="padding:12px 14px">' +
        '<div class="flex-between" style="gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
          '<div class="chip-row">' +
            '<span class="muted" style="font-size:12px;align-self:center">表示:</span>' +
            '<button type="button" class="chip ' + (ses.filterMode === 'all' ? 'on' : '') + '" data-act="exam-filter" data-val="all">すべて</button>' +
            '<button type="button" class="chip ' + (ses.filterMode === 'unanswered' ? 'on' : '') + '" data-act="exam-filter" data-val="unanswered">未回答のみ</button>' +
            '<button type="button" class="chip ' + (ses.filterMode === 'flagged' ? 'on' : '') + '" data-act="exam-filter" data-val="flagged">フラグ付き</button>' +
          '</div>' +
          '<div class="flex" style="gap:6px">' +
            '<button type="button" class="btn btn-xs" data-act="exam-add-marks" data-cnt="5">' + I.plus(12) + ' +5欄追加</button>' +
            '<button type="button" class="btn btn-xs" data-act="exam-save-draft">' + I.save(12) + (isPartialEdit ? ' キャンセル' : ' 一時保存') + '</button>' +
            '<button type="button" class="btn btn-danger btn-xs" data-act="exam-abandon">' + I.trash(12) + ' 破棄</button>' +
          '</div>' +
        '</div>' +
        '<div class="flex" style="gap:6px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border)">' +
          '<span class="muted" style="font-size:11.5px;font-weight:700">列カスタム:</span>' +
          ['-','±','0','1','2','3','4','5','6','7','8','9','a','b','c','d','e','f'].map(sym =>
            '<button type="button" class="chip tnum ' + (ex.sheetCols.includes(sym) ? 'on' : '') + '" data-act="exam-toggle-col" data-sym="' + KT.esc(sym) + '">' + KT.esc(sym) + '</button>'
          ).join('') +
        '</div>' +
      '</section>';
    }

    if (ex.selectableFrom && ex.selectNeed) {
      const optSecs = ex.sections.filter(s => s.required === false);
      if (optSecs.length) {
        html += '<div class="card" style="padding:10px 14px"><div class="flex" style="gap:8px;flex-wrap:wrap">' +
          '<span class="badge badge-accent">選択大問（' + ex.selectNeed + '問選択）</span>' +
          optSecs.map(s => {
            const on = ses.selectedOptionalSecs.includes(s.no);
            return '<button type="button" class="chip ' + (on ? 'on' : '') + '" data-act="exam-toggle-opt" data-no="' + s.no + '">' + KT.esc(s.title) + '</button>';
          }).join('') +
        '</div></div>';
      }
    }

    if (ex.sections.length > 1) {
      if (ses.activeSecIdx >= ex.sections.length) ses.activeSecIdx = 0;
      html += '<div class="sec-tabs">' + ex.sections.map((sec, idx) => {
        const isOptOff = sec.required === false && !ses.selectedOptionalSecs.includes(sec.no);
        let secAns = 0, secTot = 0;
        sec.questions.forEach(q => q.marks.forEach(m => { secTot++; if (ses.answers[m.id]) secAns++; }));
        return '<button type="button" class="sec-tab ' + (idx === ses.activeSecIdx ? 'active' : '') + '" style="' + (isOptOff ? 'opacity:0.45' : '') + '" data-act="exam-sec-tab" data-idx="' + idx + '">' +
          KT.esc(sec.title) + ' <span class="tnum" style="font-size:11px;opacity:0.75">' + secAns + '/' + secTot + '</span></button>';
      }).join('') + '</div>';
    } else {
      ses.activeSecIdx = 0;
    }

    const sec = ex.sections[ses.activeSecIdx] || ex.sections[0];
    if (sec) {
      html += '<div class="omr-wrap"><div class="omr-scroll"><table class="omr-table"><thead><tr>' +
        '<th class="col-qno">問</th>' +
        ex.sheetCols.map(c => '<th class="tnum">' + KT.esc(c) + '</th>').join('') +
        '<th class="col-flag">印</th><th class="col-spacer"></th>' +
      '</tr></thead><tbody>';

      let rowNum = 0, renderedRows = 0;
      sec.questions.forEach(q => q.marks.forEach((m, mIdx) => {
        rowNum++;
        const uVal = ses.answers[m.id] || '';
        const flg = Number(ses.flags[m.id] || 0);
        if (ses.filterMode === 'unanswered' && uVal) return;
        if (ses.filterMode === 'flagged' && !flg) return;
        renderedRows++;

        const inCompound = ses.compoundMode && (ses.compoundIds || []).includes(m.id);
        const rowCls = ['omr-row', rowNum % 5 === 0 ? 'anchor-5' : '', ses.lastMarkId === m.id ? 'active-row' : ''].filter(Boolean).join(' ');
        const flgBtn = flg === 1
          ? '<span style="color:var(--warn)" title="保留">' + I.flag(14) + '</span>'
          : (flg === 2 ? '<span style="color:var(--purple)" title="自信なし">' + I.help(14) + '</span>' : '<span class="muted" style="opacity:0.35">・</span>');

        html += '<tr class="' + rowCls + '" data-mark-row="' + KT.esc(m.id) + '" style="' + (inCompound ? 'background:var(--purple-soft)' : '') + '">' +
          '<td class="omr-qno tnum" data-act="omr-focus" data-mid="' + KT.esc(m.id) + '" style="cursor:pointer">' +
            KT.esc(m.label) + (q.marks.length > 1 && mIdx === 0 ? '<span style="font-size:9px;color:var(--accent)">●</span>' : '') +
          '</td>';
        ex.sheetCols.forEach(col => {
          const isMarked = uVal === col;
          html += '<td class="omr-cell tnum ' + (isMarked ? 'marked' : '') + '" data-act="omr-mark" data-mid="' + KT.esc(m.id) + '" data-val="' + KT.esc(col) + '">' + KT.esc(col) + '</td>';
        });
        html += '<td class="omr-flag" data-act="omr-flag" data-mid="' + KT.esc(m.id) + '">' + flgBtn + '</td>' +
          '<td class="omr-spacer"></td></tr>';
      }));

      if (renderedRows === 0) {
        html += '<tr><td colspan="' + (ex.sheetCols.length + 3) + '" style="text-align:center;padding:24px" class="muted">該当するマーク欄がありません</td></tr>';
      }
      html += '</tbody></table></div></div>';

      html += '<div class="flex-between mt-3" style="gap:8px;flex-wrap:wrap">' +
        '<div class="flex" style="gap:6px">' +
          (ses.activeSecIdx > 0 ? '<button type="button" class="btn btn-sm" data-act="exam-sec-tab" data-idx="' + (ses.activeSecIdx - 1) + '">' + I.chevronLeft(14) + ' 前の大問</button>' : '') +
          (ses.activeSecIdx < ex.sections.length - 1 ? '<button type="button" class="btn btn-sm" data-act="exam-sec-tab" data-idx="' + (ses.activeSecIdx + 1) + '">次の大問 ' + I.chevronRight(14) + '</button>' : '') +
        '</div>' +
        '<button type="button" class="btn btn-xs" data-act="exam-add-marks" data-cnt="5">' + I.plus(12) + ' この大問に5欄追加</button>' +
      '</div>';
    }

    html += '</main>';

    if (!isPaper && ses.phase === 'standby') html += renderStandbyOverlay(ses, counts);
    else if (!isPaper && ses.phase === 'countdown') {
      html += '<div class="modal-backdrop"><div class="modal-box" style="max-width:340px;text-align:center;padding:32px 20px">' +
        '<div class="muted" style="font-size:13px;font-weight:700">開始まで</div>' +
        '<div id="countdownNum" class="tnum" style="font-size:72px;font-weight:900;line-height:1.1;color:var(--accent);margin:8px 0">' + ses.countdownVal + '</div>' +
        '<div class="sub" style="font-size:12.5px">問題冊子を開く準備をしてください</div>' +
      '</div></div>';
    } else if (!isPaper && ses.phase === 'paused') {
      html += '<div class="modal-backdrop"><div class="modal-box" style="max-width:420px;text-align:center">' +
        '<div class="modal-head"><h3 class="card-title">' + I.pause(16) + ' 一時停止中</h3></div>' +
        '<div class="modal-body">' +
          '<div class="tnum" style="font-size:28px;font-weight:800;margin-bottom:6px">' + (ses.isExtended ? ('延長 +' + KT.formatSec(ses.extendedSec)) : ('残り ' + KT.formatSec(ses.remainingSec))) + '</div>' +
          '<p class="muted" style="font-size:13px;margin:0">タイマーは停止しています。続きから再開するか、一時保存してホームへ戻れます。</p>' +
        '</div>' +
        '<div class="modal-foot" style="justify-content:center">' +
          '<button type="button" class="btn" data-act="exam-save-draft">' + I.save(14) + ' 一時保存して戻る</button>' +
          '<button type="button" class="btn btn-primary" data-act="exam-pause">' + I.play(14) + ' 演習を再開</button>' +
        '</div>' +
      '</div></div>';
    } else if (!isPaper && ses.phase === 'timeup_prompt') {
      html += '<div class="modal-backdrop"><div class="modal-box" style="max-width:460px">' +
        '<div class="modal-head"><h3 class="card-title" style="color:var(--danger)">' + I.clock(18) + ' 試験時間が終了しました</h3></div>' +
        '<div class="modal-body">' +
          '<p style="margin:0 0 10px">この時点の解答は<strong>「定時解答」</strong>として自動保存されました。</p>' +
          '<p class="sub" style="font-size:13px;margin:0">延長モードで最後まで解き切ると、「定時得点 → 延長後得点」の伸びと変更内訳が自動分析されます。</p>' +
        '</div>' +
        '<div class="modal-foot">' +
          '<button type="button" class="btn" data-act="exam-enter-ext">延長して解き続ける</button>' +
          '<button type="button" class="btn btn-primary" data-act="exam-finish-now">' + I.check(14) + ' ここで採点する</button>' +
        '</div>' +
      '</div></div>';
    }

    return html;
  };

  function renderPaperSideDock(ses) {
    const st = KT.state, I = KT.ICONS, ex = ses.exam;
    const collapsed = st.settings.sideDockOpen === false;
    const sec = ex.sections[ses.activeSecIdx] || ex.sections[0];
    const allMarks = [];
    if (sec) sec.questions.forEach(q => q.marks.forEach(m => allMarks.push(m)));
    let curMark = allMarks.find(m => m.id === ses.lastMarkId) || allMarks[0];
    if (curMark) ses.lastMarkId = curMark.id;
    const curVal = curMark ? (ses.answers[curMark.id] || '') : '';
    const compCnt = (ses.compoundIds || []).length;

    return (
      '<aside class="kt-side-dock ' + (collapsed ? 'collapsed' : '') + '">' +
        '<div class="kt-side-dock-head">' +
          '<button type="button" class="btn btn-ghost btn-xs" data-act="dock-toggle" title="サイドバー開閉">' +
            (collapsed ? I.chevronLeft(15) : I.chevronRight(15)) +
          '</button>' +
          (!collapsed ? '<strong style="font-size:12.5px">紙入力キーボード</strong>' : '') +
          (!collapsed ? '<button type="button" class="btn btn-ghost btn-xs tnum" data-act="dock-resize" title="幅切替">幅:' + (st.sideDockWidth || 296) + '</button>' : '') +
        '</div>' +
        '<div class="kt-side-dock-body">' +
          '<div class="kt-dock-status flex-between">' +
            '<div><span class="muted">' + KT.esc(sec ? sec.title : '') + '</span> <strong class="tnum" style="font-size:15px">問' + KT.esc(curMark ? curMark.label : '—') + '</strong></div>' +
            '<span class="badge badge-accent tnum" style="font-size:14px">' + KT.esc(curVal || '未') + '</span>' +
          '</div>' +

          // Mark value keys (auto-advance + center scroll)
          '<div class="kt-kb-grid">' +
            ex.sheetCols.map(c =>
              '<button type="button" class="kt-kb-key tnum ' + (curVal === c ? 'active' : '') + '" data-act="paper-kb-val" data-val="' + KT.esc(c) + '">' + KT.esc(c) + '</button>'
            ).join('') +
          '</div>' +

          // Navigation & Clear / Flag
          '<div class="kt-kb-grid">' +
            '<button type="button" class="kt-kb-key accent-soft" data-act="paper-kb-prev">← 戻る</button>' +
            '<button type="button" class="kt-kb-key accent-soft" data-act="paper-kb-next">次へ →</button>' +
            '<button type="button" class="kt-kb-key" style="font-size:12.5px" data-act="paper-kb-flag">印フラグ</button>' +
            '<button type="button" class="kt-kb-key" style="font-size:12.5px" data-act="paper-kb-clear">消去</button>' +
          '</div>' +

          // Section Split Lane (大問区切り / 中問A/B区切り)
          '<div style="padding-top:6px;border-top:1px solid var(--border)">' +
            '<div class="muted" style="font-size:11px;margin-bottom:5px;font-weight:700">この位置からセクション区切り</div>' +
            '<div class="grid-2" style="gap:6px">' +
              '<button type="button" class="kt-kb-key warn-soft" data-act="paper-kb-split" data-mode="major">' + I.scissors(13) + ' 大問区切り</button>' +
              '<button type="button" class="kt-kb-key purple-soft" data-act="paper-kb-split" data-mode="sub">' + I.scissors(13) + ' 中問(A/B)</button>' +
            '</div>' +
          '</div>' +

          // Compound (Enter確定) Lane
          '<div style="padding-top:6px;border-top:1px solid var(--border)">' +
            '<div class="flex-between" style="margin-bottom:6px">' +
              '<span style="font-size:11.5px;font-weight:700">合同(完答) Enter確定</span>' +
              '<button type="button" class="chip ' + (ses.compoundMode ? 'on' : '') + '" data-act="paper-kb-compound-toggle">' + (ses.compoundMode ? 'ON' : 'OFF') + '</button>' +
            '</div>' +
            (ses.compoundMode
              ? '<button type="button" class="kt-kb-key primary" style="width:100%" data-act="paper-kb-compound-commit">Enter：ここまでの ' + compCnt + '欄を1問で確定</button>'
              : '<div class="muted" style="font-size:11px">ONにすると複数桁マークを1問（完答）としてEnterで区切れます</div>') +
          '</div>' +
        '</div>' +
      '</aside>'
    );
  }

  function renderStandbyOverlay(ses, counts) {
    const st = KT.state, ex = ses.exam, I = KT.ICONS;
    const soundOn = Boolean(st.settings.soundEnabled);
    return (
      '<div class="modal-backdrop"><div class="modal-box" style="max-width:480px">' +
        '<div class="modal-head"><h3 class="card-title">' + KT.esc(ex.title || ex.subject) + '</h3>' +
          '<button type="button" class="btn btn-ghost btn-icon" data-act="exam-cancel-standby">' + I.x(16) + '</button></div>' +
        '<div class="modal-body">' +
          '<div class="grid-3" style="text-align:center;margin-bottom:14px">' +
            '<div style="padding:10px;border-radius:8px;background:var(--surface-2)"><div class="muted" style="font-size:11px">制限時間</div><strong class="tnum" style="font-size:18px">' + KT.formatSec(ses.remainingSec) + '</strong></div>' +
            '<div style="padding:10px;border-radius:8px;background:var(--surface-2)"><div class="muted" style="font-size:11px">総マーク欄</div><strong class="tnum" style="font-size:18px">' + counts.mCount + '</strong></div>' +
            '<div style="padding:10px;border-radius:8px;background:var(--surface-2)"><div class="muted" style="font-size:11px">満点</div><strong class="tnum" style="font-size:18px">' + ex.maxScore + '</strong></div>' +
          '</div>' +
          (soundOn
            ? '<div style="padding:10px 12px;border-radius:8px;background:var(--danger-soft);border:1px solid var(--danger);color:var(--danger);font-size:12.5px;margin-bottom:10px">' +
                '<strong>' + I.volumeOn(14) + ' 通知音がONになっています</strong>（自習室・図書館の場合は無音開始を選んでください）</div>'
            : '<div class="muted" style="font-size:12.5px">' + I.volumeOff(14) + ' 無音モード（残り10分・5分・終了時は画面枠フラッシュで通知）</div>') +
        '</div>' +
        '<div class="modal-foot" style="flex-wrap:wrap">' +
          '<button type="button" class="btn" data-act="exam-cancel-standby">戻る</button>' +
          (soundOn ? '<button type="button" class="btn" data-act="exam-start-mute">無音に切り替えて開始</button>' : '') +
          '<button type="button" class="btn btn-primary" data-act="exam-start">' + I.play(14) + ' 演習を開始する</button>' +
        '</div>' +
      '</div></div>'
    );
  }

  // =========================================================
  // 5. Settings Modal (ISO Date / Wildcard / Material Registry / GAS API)
  // =========================================================
  KT.openSettingsModal = function() {
    const st = KT.state, s = st.settings, I = KT.ICONS;
    const mySet = new Set(s.mySubjects || []);
    const iconSvg = typeof KT.renderPwaIconSvg === 'function' ? KT.renderPwaIconSvg(44, 11) : I.grid(32);
    const nowIso = new Date().toISOString();
    const curDateFmt = s.dateFormat || 'YYYY/MM/DD';
    const curDtFmt = s.datetimeFormat || 'YYYY/MM/DD HH:mm';
    const datePreview = typeof KT.formatDateCustom === 'function' ? KT.formatDateCustom(nowIso, curDateFmt) : KT.formatDateOnly(nowIso);
    const dtPreview = typeof KT.formatDateCustom === 'function' ? KT.formatDateCustom(nowIso, curDtFmt) : KT.formatDateShort(nowIso);
    const sampleTitle = KT.buildWildcardTitle({
      date: nowIso, year: new Date().getFullYear(), examType: '突破S',
      materialName: '突破S', round: '3', subject: '数学ⅠA', inputMode: 'paper'
    });
    const reg = s.materialRegistry || {};
    const regNames = Object.keys(reg);

    const body = (
      '<div style="display:flex;flex-direction:column;gap:16px">' +
        '<div class="flex" style="gap:12px;padding:10px 12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)">' +
          iconSvg +
          '<div><strong>共テ OMR — 演習＆分析 v2.3</strong>' +
            '<div class="muted" style="font-size:12px">Gemini APIキー: ' + (st.hasGeminiKey ? '<span style="color:var(--ok);font-weight:700">設定済</span>' : '未設定（GASスクリプトプロパティ）') + '</div></div>' +
        '</div>' +

        // Appearance & Density
        '<div><div class="field-label">表示・OMRシート密度</div>' +
          '<div class="flex-between" style="gap:8px;flex-wrap:wrap">' +
            '<div class="chip-row">' +
              '<button type="button" class="chip ' + (s.theme === 'light' ? 'on' : '') + '" data-act="set-theme" data-val="light">ライト</button>' +
              '<button type="button" class="chip ' + (s.theme === 'dark' ? 'on' : '') + '" data-act="set-theme" data-val="dark">ダーク</button>' +
            '</div>' +
            '<div class="chip-row">' +
              '<button type="button" class="chip ' + (s.density === 'compact' ? 'on' : '') + '" data-act="set-density" data-val="compact">コンパクト</button>' +
              '<button type="button" class="chip ' + ((s.density || 'normal') === 'normal' ? 'on' : '') + '" data-act="set-density" data-val="normal">標準</button>' +
              '<button type="button" class="chip ' + (s.density === 'wide' ? 'on' : '') + '" data-act="set-density" data-val="wide">ゆったり</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        
        '<div class="flex-between" style="gap:8px;flex-wrap:wrap">' +
          '<span class="muted" style="font-size:12px;font-weight:700">上部バー表示</span>' +
          '<div class="chip-row">' +
            '<button type="button" class="chip ' + ((s.topbarMode || 'auto') === 'auto' ? 'on' : '') + '" data-act="set-topbar" data-val="auto">自動（狭幅でアイコン）</button>' +
            '<button type="button" class="chip ' + (s.topbarMode === 'icons' ? 'on' : '') + '" data-act="set-topbar" data-val="icons">常にアイコン</button>' +
            '<button type="button" class="chip ' + (s.topbarMode === 'full' ? 'on' : '') + '" data-act="set-topbar" data-val="full">常にテキスト</button>' +
          '</div>' +
        '</div>' +

        // Input UX Switches
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          '<div class="switch-row"><div class="switch-meta"><strong>マーク後に次行を画面中央へ自動スクロール</strong><span>OFFなら押下位置を厳密に維持（最上部に戻りません）</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="autoScroll" ' + (s.autoScroll ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>固定マークキーボード（独立伸縮サイドバー）</strong><span>正答入力・紙演習で自動次送り＋大問/中問区切りキーを表示</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="useFixedKeyboard" ' + (s.useFixedKeyboard !== false ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>配点テンキーを1桁で自動送り</strong><span>0〜9タップで即次問へ（Shift+Tab／戻るボタン対応）</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="oneDigitNumpad" ' + (s.oneDigitNumpad !== false ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>上書き保護</strong><span>オンライン演習中の誤タップ変更を防ぐ</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="overwriteGuard" ' + (s.overwriteGuard ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>開始前5秒カウントダウン / 画面スリープ防止</strong><span>演習体験の調整</span></div>' +
            '<div class="flex" style="gap:10px">' +
              '<label class="flex" style="font-size:12px;gap:4px"><input type="checkbox" data-setting="countdown5s" ' + (s.countdown5s ? 'checked' : '') + '> 5秒</label>' +
              '<label class="flex" style="font-size:12px;gap:4px"><input type="checkbox" data-setting="wakeLock" ' + (s.wakeLock ? 'checked' : '') + '> 常時点灯</label>' +
            '</div></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>通知音（原則無音）</strong><span>自習室等での誤鳴動防止のため通常OFF</span></div>' +
            '<button type="button" class="btn btn-xs ' + (s.soundEnabled ? 'btn-danger' : '') + '" data-act="toggle-sound">' + (s.soundEnabled ? I.volumeOn(13) + ' 音あり（OFFにする）' : I.volumeOff(13) + ' 無音（ONにする）') + '</button></div>' +
        '</div>' +

        // ISO Custom Date Format Settings
        '<div style="padding-top:10px;border-top:1px solid var(--border)">' +
          '<div class="field-label">日付・時刻フォーマット（ISO 8601準拠カスタム）</div>' +
          '<div class="grid-2" style="gap:8px">' +
            '<div><label class="muted" style="font-size:11px">日付形式（{date}）</label>' +
              '<input id="setDateFmt" class="input tnum" value="' + KT.esc(curDateFmt) + '" data-change="set-date-fmt" placeholder="YYYY-MM-DD / YYMMDD">' +
              '<div class="muted tnum" style="font-size:11.5px;margin-top:3px">例: <strong>' + KT.esc(datePreview) + '</strong></div></div>' +
            '<div><label class="muted" style="font-size:11px">日時形式（{datetime}・一覧表示）</label>' +
              '<input id="setDtFmt" class="input tnum" value="' + KT.esc(curDtFmt) + '" data-change="set-dt-fmt" placeholder="YYYY/MM/DD HH:mm">' +
              '<div class="muted tnum" style="font-size:11.5px;margin-top:3px">例: <strong>' + KT.esc(dtPreview) + '</strong></div></div>' +
          '</div>' +
          '<div class="chip-row mt-2">' +
            (KT.DATE_FORMAT_PRESETS || []).map(p =>
              '<button type="button" class="chip tnum" data-act="apply-date-preset" data-fmt="' + KT.esc(p.fmt) + '">' + KT.esc(p.label) + '</button>'
            ).join('') +
          '</div>' +
          '<details style="margin-top:8px;font-size:11.5px"><summary class="muted" style="cursor:pointer">書式トークン対応表を見る（YYYY / YY / MM / DD / HH / mm / ddd / Z 等）</summary>' +
            '<div style="margin-top:6px;padding:8px;border-radius:6px;background:var(--surface-2);line-height:1.65" class="tnum">' +
              '<code>YYYY</code>=4桁年, <code>YY</code>=2桁年, <code>MM</code>/<code>M</code>=月, <code>DD</code>/<code>D</code>=日, ' +
              '<code>HH</code>/<code>H</code>=時(24h), <code>mm</code>/<code>m</code>=分, <code>ss</code>=秒, ' +
              '<code>ddd</code>=曜(水), <code>EEE</code>=曜(Wed), <code>Z</code>=+09:00, <code>[文字]</code>=そのまま出力。<br>' +
              'ワイルドカード内で <code>{date:YYMMDD}</code> や <code>{date:YYYY.MM.DD}</code> のように個別書式も使えます。' +
            '</div>' +
          '</details>' +
        '</div>' +

        // Wildcard Title Template & Paper Badge Format
        '<div style="padding-top:10px;border-top:1px solid var(--border)">' +
          '<div class="field-label">演習名ワイルドカード ＆ 紙演習バッジ形式</div>' +
          '<input id="setTitleTpl" class="input tnum" value="' + KT.esc(s.titleTemplate || '{paper}{mat} {round} {subject}') + '" data-change="set-title-tpl">' +
          '<div class="muted" style="font-size:11.5px;margin-top:4px">プレビュー例: <strong>' + KT.esc(sampleTitle) + '</strong></div>' +
          '<div class="chip-row mt-2">' +
            ['{paper}','{date}','{date:YYMMDD}','{datetime}','{type}','{material}','{mat}','{round}','{roundNum}','{subject}','{year}'].map(tk =>
              '<button type="button" class="chip tnum" data-act="insert-tpl-token" data-tok="' + KT.esc(tk) + '">' + KT.esc(tk) + '</button>'
            ).join('') +
          '</div>' +
          '<div class="chip-row mt-2"><span class="muted" style="font-size:11px;align-self:center">テンプレ候補:</span>' +
            (KT.TITLE_TEMPLATE_PRESETS || []).map(p =>
              '<button type="button" class="btn btn-xs" data-act="apply-title-preset" data-tpl="' + KT.esc(p.tpl) + '">' + KT.esc(p.label) + '</button>'
            ).join('') +
          '</div>' +
          '<div class="grid-2 mt-2" style="gap:8px">' +
            '<div><label class="muted" style="font-size:11px">紙演習バッジ（{paper}）</label>' +
              '<select class="select" data-change="set-paper-badge-mode">' +
                '<option value="bracket" ' + ((s.paperBadgeMode || 'bracket') === 'bracket' ? 'selected' : '') + '>[紙]</option>' +
                '<option value="paren" ' + (s.paperBadgeMode === 'paren' ? 'selected' : '') + '>（紙）</option>' +
                '<option value="none" ' + (s.paperBadgeMode === 'none' ? 'selected' : '') + '>非表示</option>' +
                '<option value="custom" ' + (s.paperBadgeMode === 'custom' ? 'selected' : '') + '>カスタム文字</option>' +
              '</select></div>' +
            '<div><label class="muted" style="font-size:11px">カスタム文字（例: P: / 紙-）</label>' +
              '<input class="input" data-change="set-paper-badge-custom" value="' + KT.esc(s.paperBadgeCustom || '[紙]') + '"></div>' +
          '</div>' +
        '</div>' +

        // Material Registry (Formal / Abbr / Unit Prefix & Suffix)
        '<div style="padding-top:10px;border-top:1px solid var(--border)">' +
          '<div class="field-label">教材辞書（略称・固定回次単位：接頭辞／接尾辞）</div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;max-height:170px;overflow-y:auto">' +
            regNames.map(name => {
              const m = reg[name] || {};
              return '<div class="flex-between" style="padding:6px 8px;border-radius:6px;background:var(--surface-2);font-size:12px;gap:6px">' +
                '<div><strong>' + KT.esc(name) + '</strong>' +
                  (m.abbr ? ' <span class="badge badge-accent">略:' + KT.esc(m.abbr) + '</span>' : '') +
                  ((m.unitPrefix || m.unitSuffix) ? ' <span class="badge tnum">' + KT.esc((m.unitPrefix || '') + 'n' + (m.unitSuffix || '')) + '</span>' : '') +
                  (m.examType ? ' <span class="badge">' + KT.esc(m.examType) + '</span>' : '') +
                '</div>' +
                '<button type="button" class="btn btn-ghost btn-xs" data-act="mat-reg-del" data-name="' + KT.esc(name) + '">' + I.trash(12) + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div class="grid-4" style="gap:6px">' +
            '<input id="regMatName" class="input" placeholder="正式名 (例:突破S)" style="font-size:12px">' +
            '<input id="regMatAbbr" class="input" placeholder="略称 (空なら正式名)" style="font-size:12px">' +
            '<div class="flex" style="gap:4px"><input id="regMatPre" class="input" placeholder="接頭(第)" style="font-size:12px"><input id="regMatSuf" class="input" placeholder="接尾(講/回)" style="font-size:12px"></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="mat-reg-add">' + I.plus(13) + ' 登録/更新</button>' +
          '</div>' +
        '</div>' +

        // Timer display & Flag mode & iPad padding
        '<div class="grid-3" style="padding-top:10px;border-top:1px solid var(--border)">' +
          '<div><label class="field-label">タイマー表示</label><select class="select" data-change="set-timer-disp">' +
            '<option value="remain" ' + (s.timerDisplay === 'remain' ? 'selected' : '') + '>残り時間</option>' +
            '<option value="elapsed" ' + (s.timerDisplay === 'elapsed' ? 'selected' : '') + '>経過時間</option>' +
            '<option value="bar" ' + (s.timerDisplay === 'bar' ? 'selected' : '') + '>バーのみ</option>' +
            '<option value="hidden" ' + (s.timerDisplay === 'hidden' ? 'selected' : '') + '>非表示</option>' +
          '</select></div>' +
          '<div><label class="field-label">フラグ方式</label><select class="select" data-change="set-flag-mode">' +
            '<option value="2step" ' + (s.flagMode !== '1step' ? 'selected' : '') + '>2段階（保留→自信なし）</option>' +
            '<option value="1step" ' + (s.flagMode === '1step' ? 'selected' : '') + '>1段階（保留のみ）</option>' +
          '</select></div>' +
          '<div><label class="field-label">iPad上部余白 (px)</label>' +
            '<input class="input tnum" type="number" min="0" max="44" data-change="set-ipad-pad" value="' + KT.esc(s.ipadTbPad || 0) + '"></div>' +
        '</div>' +

        // My Subjects
        '<div><div class="field-label">マイ科目設定（過去問フィルタ対象）</div><div class="chip-row">' +
          KT.SUBJECTS.filter(x => !x.isCustom).map(x =>
            '<button type="button" class="chip ' + (mySet.has(x.id) ? 'on' : '') + '" data-act="toggle-my-sub" data-id="' + x.id + '">' + KT.esc(x.name) + '</button>'
          ).join('') +
        '</div></div>' +

        // GAS Cloud API Connection (GitHub Pages用)
        '<div style="padding-top:10px;border-top:1px solid var(--border)">' +
          '<div class="field-label">クラウド同期（GAS Web API接続）</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            '<input id="gasApiUrl" class="input" placeholder="https://script.google.com/macros/s/.../exec" value="' + KT.esc(KT.getGasApiConfig().url) + '">' +
            '<div class="flex" style="gap:8px">' +
              '<input id="gasApiToken" class="input" type="password" style="flex:1" placeholder="API_TOKEN（合言葉）" value="' + KT.esc(KT.getGasApiConfig().token) + '">' +
              '<button type="button" class="btn btn-primary btn-sm" data-act="save-gas-api">保存して再同期</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Data Management
        '<div style="padding-top:10px;border-top:1px solid var(--border)"><div class="field-label">データ管理・スプレッドシート</div>' +
          '<div class="flex" style="gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn btn-sm" data-act="export-csv">' + I.download(14) + ' CSV出力</button>' +
            '<button type="button" class="btn btn-sm" data-act="export-json">' + I.save(14) + ' JSONバックアップ</button>' +
            '<label class="btn btn-sm" style="cursor:pointer">' + I.database(14) + ' JSON復元<input type="file" accept=".json,application/json" data-change="import-json" style="display:none"></label>' +
            (st.spreadsheetUrl ? '<a class="btn btn-sm" href="' + KT.esc(st.spreadsheetUrl) + '" target="_blank" rel="noopener">' + I.external(14) + ' スプレッドシートを開く</a>' : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );

    KT.openModal(
      '<div class="modal-backdrop" data-act="close-modal-bg">' +
        '<div class="modal-box" style="max-width:660px">' +
          '<div class="modal-head"><h3 class="card-title">' + I.settings(16) + ' アプリ設定</h3>' +
            '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + I.x(16) + '</button></div>' +
          '<div class="modal-body">' + body + '</div>' +
          '<div class="modal-foot"><button type="button" class="btn btn-primary" data-act="close-modal">閉じる</button></div>' +
        '</div>' +
      '</div>'
    );
  };

  // =========================================================
  // 6. Global Event Delegation (Click / Change / Input)
  // =========================================================
  function updateWbLivePreviews() {
    const f = KT.state.wbForm;
    const prevEl = document.getElementById('wbTitlePreview');
    if (prevEl) {
      prevEl.innerHTML = '自動命名プレビュー：オンライン <strong>' + KT.esc(getWbAutoTitlePreview('online')) +
        '</strong> ／ 紙記録 <strong>' + KT.esc(getWbAutoTitlePreview('paper')) + '</strong>';
    }
    const rEl = document.getElementById('wbRoundPreview');
    if (rEl) {
      const fr = KT.formatRound(f.materialName, f.roundNum);
      rEl.innerHTML = fr
        ? ('適用結果: <strong>' + KT.esc(fr) + '</strong>（数値: ' + KT.esc(KT.extractRoundNum(f.roundNum) || '—') + '）')
        : '※設定の教材辞書で教材ごとの単位を固定できます';
    }
    const sugEl = document.getElementById('wbMatSuggest');
    if (sugEl) {
      const suggestions = KT.getMaterialSuggestions(f.materialName);
      sugEl.innerHTML = suggestions.map(it =>
        '<button type="button" class="suggest-chip ' + (f.materialName === it.name ? 'on' : '') + '" data-act="wb-mat-chip" data-val="' + KT.esc(it.name) + '">' +
          KT.esc(it.name) + (it.abbr && it.abbr !== it.name ? (' (' + KT.esc(it.abbr) + ')') : '') +
          ((it.unitPrefix || it.unitSuffix) ? (' [' + KT.esc(it.unitPrefix + 'n' + it.unitSuffix) + ']') : '') +
        '</button>'
      ).join('');
    }
    const patEl = document.getElementById('wbSecPatPreview');
    if (patEl) {
      const sub = KT.getSubject(f.subjectId);
      const pat = KT.parseSectionPattern(f.secCountsText, sub.defaultSecPattern);
      patEl.textContent = pat.map((n, i) => '第' + (i + 1) + '問:' + n + '欄(〜' + KT.kanaAt(n - 1) + ')').join(' / ');
    }
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const st = KT.state;

    if (act === 'close-modal-bg') { if (e.target === el) KT.closeModal(); return; }
    if (act === 'close-modal') { KT.closeModal(); return; }

    if (typeof KT.handleReviewAction === 'function' && KT.handleReviewAction(act, el)) return;

    switch (act) {
      case 'nav':
        st.view = el.dataset.view;
        KT.render({ resetScroll: true });
        return;

      case 'toggle-theme': KT.updateSettings({ theme: st.settings.theme === 'dark' ? 'light' : 'dark' }); return;
      case 'open-settings': KT.openSettingsModal(); return;
      case 'set-theme': KT.updateSettings({ theme: el.dataset.val }, true); KT.openSettingsModal(); return;
      case 'set-density': KT.updateSettings({ density: el.dataset.val }, true); KT.openSettingsModal(); return;
      case 'set-topbar': KT.updateSettings({ topbarMode: el.dataset.val }, true); KT.openSettingsModal(); return;

      case 'apply-date-preset':
        KT.updateSettings({ dateFormat: el.dataset.fmt }, true);
        KT.openSettingsModal();
        return;
      case 'apply-title-preset':
        KT.updateSettings({ titleTemplate: el.dataset.tpl }, true);
        KT.openSettingsModal();
        return;
      case 'insert-tpl-token': {
        const inp = document.getElementById('setTitleTpl');
        const next = ((inp ? inp.value : st.settings.titleTemplate) || '') + el.dataset.tok;
        KT.updateSettings({ titleTemplate: next }, true);
        KT.openSettingsModal();
        return;
      }
      case 'mat-reg-add': {
        const g = (id) => { const x = document.getElementById(id); return x ? x.value.trim() : ''; };
        const name = g('regMatName');
        if (!name) { KT.toast('教材の正式名を入力してください'); return; }
        KT.saveMaterialMeta(name, { abbr: g('regMatAbbr'), unitPrefix: g('regMatPre'), unitSuffix: g('regMatSuf') });
        KT.toast('教材辞書に登録しました');
        KT.openSettingsModal();
        return;
      }
      case 'mat-reg-del':
        KT.deleteMaterialMeta(el.dataset.name);
        KT.openSettingsModal();
        return;

      case 'save-gas-api': {
        const u = document.getElementById('gasApiUrl');
        const tk = document.getElementById('gasApiToken');
        KT.setGasApiConfig(u ? u.value : '', tk ? tk.value : '');
        KT.closeModal();
        KT.toast('GAS API接続を保存しました。同期中...');
        KT.boot();
        return;
      }

      case 'toggle-sound':
        if (st.settings.soundEnabled) {
          KT.updateSettings({ soundEnabled: false }, true);
          KT.toast('無音モードにしました');
          KT.openSettingsModal();
        } else KT.openSoundEnableWarning();
        return;
      case 'confirm-sound-on':
        KT.updateSettings({ soundEnabled: true }, true);
        KT.closeModal(); KT.toast('通知音をオンにしました'); KT.render();
        return;
      case 'toggle-my-sub': {
        const id = el.dataset.id;
        const list = (st.settings.mySubjects || []).slice();
        const idx = list.indexOf(id);
        if (idx >= 0) list.splice(idx, 1); else list.push(id);
        KT.updateSettings({ mySubjects: list }, true);
        KT.openSettingsModal();
        return;
      }
      case 'toggle-my-filter': KT.updateSettings({ filterByMySubjects: !st.settings.filterByMySubjects }); return;
      case 'export-csv': KT.exportSummaryCSV(); return;
      case 'export-json': KT.exportBackupJSON(); return;

      // Side Dock controls
      case 'dock-toggle':
        KT.updateSettings({ sideDockOpen: st.settings.sideDockOpen === false });
        return;
      case 'dock-resize': {
        const sizes = [260, 296, 360];
        const curIdx = sizes.indexOf(st.sideDockWidth || 296);
        st.sideDockWidth = sizes[(curIdx + 1) % sizes.length];
        KT.applyVisualSettings();
        KT.render();
        return;
      }
      case 'toggle-fixed-kb':
        KT.updateSettings({ useFixedKeyboard: st.settings.useFixedKeyboard === false });
        return;

      // Home: Drafts & Recent
      case 'resume-draft': {
        const d = st.drafts.find(x => x.id === el.dataset.id);
        if (d) KT.prepareExam(d.exam, d, { paperMode: Boolean(d.isPaperMode) });
        return;
      }
      case 'delete-draft':
        if (confirm('この一時保存データを削除しますか？')) KT.deleteDraft(el.dataset.id);
        return;
      case 'open-review':
        st.activeReviewId = el.dataset.id;
        st.reviewTab = 'summary';
        st.view = 'review';
        KT.render({ resetScroll: true });
        return;

      // Workbook Builder
      case 'wb-cat': {
        const cat = el.dataset.cat;
        const firstSub = KT.SUBJECTS.find(s => s.cat === cat);
        st.wbForm.cat = cat;
        if (firstSub) {
          st.wbForm.subjectId = firstSub.id;
          st.wbForm.timeLimitMin = firstSub.defaultTime;
          st.wbForm.maxScore = firstSub.defaultMax;
          st.wbForm.totalMarks = firstSub.defaultMarks;
          st.wbForm.colsKey = firstSub.defaultColsKey;
          if (firstSub.defaultSecPattern) st.wbForm.secCountsText = firstSub.defaultSecPattern.join(',');
        }
        KT.render();
        return;
      }
      case 'wb-sub': {
        const sub = KT.getSubject(el.dataset.id);
        st.wbForm.subjectId = sub.id;
        st.wbForm.timeLimitMin = sub.defaultTime;
        st.wbForm.maxScore = sub.defaultMax;
        st.wbForm.totalMarks = sub.defaultMarks;
        st.wbForm.colsKey = sub.defaultColsKey;
        if (sub.defaultSecPattern) st.wbForm.secCountsText = sub.defaultSecPattern.join(',');
        KT.render();
        return;
      }
      case 'wb-type':
        st.wbForm.examType = el.dataset.val;
        KT.render();
        return;
      case 'wb-mat-chip': {
        const val = el.dataset.val;
        st.wbForm.materialName = st.wbForm.materialName === val ? '' : val;
        const meta = KT.getMaterialMeta(st.wbForm.materialName);
        if (meta.examType) st.wbForm.examType = meta.examType;
        KT.render();
        return;
      }
      case 'wb-start':
        KT.prepareExam(buildExamFromWbForm(null, 'online'), null, { paperMode: false });
        return;
      case 'wb-start-paper':
        KT.prepareExam(buildExamFromWbForm(null, 'paper'), null, { paperMode: true });
        return;
      case 'wb-save-preset': {
        const f = KT.clone(st.wbForm);
        const sub = KT.getSubject(f.subjectId);
        const preset = Object.assign({
          id: KT.uid('pre'),
          subjectName: sub.isCustom ? (f.customSubjectName || 'その他') : sub.name
        }, f);
        const next = [preset].concat(st.settings.userPresets || []);
        KT.updateSettings({ userPresets: next });
        KT.toast('マイプリセットに保存しました');
        return;
      }
      case 'preset-start': {
        const p = (st.settings.userPresets || []).find(x => x.id === el.dataset.id);
        if (p) KT.prepareExam(buildExamFromWbForm(p, 'online'), null, { paperMode: false });
        return;
      }
      case 'preset-paper': {
        const p = (st.settings.userPresets || []).find(x => x.id === el.dataset.id);
        if (p) KT.prepareExam(buildExamFromWbForm(p, 'paper'), null, { paperMode: true });
        return;
      }
      case 'preset-delete': {
        const next = (st.settings.userPresets || []).filter(x => x.id !== el.dataset.id);
        KT.updateSettings({ userPresets: next });
        KT.toast('プリセットを削除しました');
        return;
      }

      // Archive
      case 'arch-session': st.archiveSession = el.dataset.val; KT.render(); return;
      case 'arch-cat': st.archiveCat = el.dataset.cat; KT.render(); return;
      case 'arch-start': {
        const ex = KT.getOrBuildArchiveExam(st.archiveYear, st.archiveSession, el.dataset.sub, st.customExams);
        KT.prepareExam(ex, null, { paperMode: false });
        return;
      }
      case 'arch-paper': {
        const ex = KT.getOrBuildArchiveExam(st.archiveYear, st.archiveSession, el.dataset.sub, st.customExams);
        KT.prepareExam(ex, null, { paperMode: true });
        return;
      }

      // Exam Session & Paper Fixed Keyboard
      case 'exam-cancel-standby':
        st.session = null; st.view = 'home'; document.body.classList.remove('in-exam', 'has-side-dock', 'side-dock-collapsed'); KT.render({ resetScroll: true });
        return;
      case 'exam-start': KT.startExamFromStandby({ forceMute: false }); return;
      case 'exam-start-mute': KT.startExamFromStandby({ forceMute: true }); return;
      case 'exam-pause': KT.togglePause(); return;
      case 'exam-enter-ext': KT.enterExtendedMode(); return;
      case 'exam-toggle-drawer': if (st.session) { st.session.toolDrawerOpen = !st.session.toolDrawerOpen; KT.render(); } return;
      case 'exam-filter': if (st.session) { st.session.filterMode = el.dataset.val; KT.render(); } return;
      case 'exam-sec-tab':
        if (st.session) {
          st.session.activeSecIdx = Number(el.dataset.idx);
          const s = st.session.exam.sections[st.session.activeSecIdx];
          const fm = s && s.questions[0] && s.questions[0].marks[0];
          if (fm) st.session.lastMarkId = fm.id;
          KT.render({ resetScroll: true });
        }
        return;
      case 'exam-toggle-opt':
        if (st.session) {
          const no = Number(el.dataset.no);
          const list = st.session.selectedOptionalSecs;
          const idx = list.indexOf(no);
          if (idx >= 0) list.splice(idx, 1); else list.push(no);
          if (!st.session.editingAttemptId) KT.autosaveDraftLocal();
          KT.render();
        }
        return;
      case 'exam-toggle-col':
        if (st.session) { KT.toggleExamColumn(st.session.exam, el.dataset.sym); if (!st.session.editingAttemptId) KT.autosaveDraftLocal(); KT.render(); }
        return;
      case 'exam-add-marks': KT.extendSerialMarks(Number(el.dataset.cnt) || 5); return;
      case 'exam-save-draft': KT.saveDraftAndExit(); return;
      case 'exam-abandon':
        if (confirm('変更を破棄して戻りますか？')) KT.abandonSession();
        return;
      case 'exam-finish-confirm': {
        const ses = st.session; if (!ses) return;
        const c = KT.getExamCounts(ses.exam, ses.selectedOptionalSecs);
        const answered = Object.keys(ses.answers || {}).length;
        const msg = ses.editingAttemptId
          ? ('解答マークの修正を保存して再採点しますか？（回答 ' + answered + ' / ' + c.mCount + ' 欄）')
          : (ses.isPaperMode
              ? ('入力済 ' + answered + ' / ' + c.mCount + ' 欄で紙演習の記録を保存しますか？')
              : ('回答済 ' + answered + ' / ' + c.mCount + ' 欄で演習を終了し、採点画面へ進みますか？'));
        if (confirm(msg)) KT.finishAndScoreExam();
        return;
      }
      case 'exam-finish-now': KT.finishAndScoreExam(); return;
      case 'omr-focus':
        if (st.session) {
          st.session.lastMarkId = el.dataset.mid;
          KT.render({ centerSelector: 'tr[data-mark-row="' + el.dataset.mid + '"]' });
        }
        return;
      case 'omr-mark': KT.toggleMark(el.dataset.mid, el.dataset.val); return;
      case 'omr-flag': KT.cycleFlag(el.dataset.mid); return;

      // Paper Fixed Keyboard actions
      case 'paper-kb-val':
        if (st.session && st.session.lastMarkId) {
          KT.toggleMark(st.session.lastMarkId, el.dataset.val, { advance: true, forceSet: true, fromKeyboard: true, forceCenter: true });
        }
        return;
      case 'paper-kb-clear':
        if (st.session && st.session.lastMarkId) {
          delete st.session.answers[st.session.lastMarkId];
          if (!st.session.editingAttemptId) KT.autosaveDraftLocal();
          KT.render();
        }
        return;
      case 'paper-kb-prev':
      case 'paper-kb-next':
        if (st.session && st.session.lastMarkId) {
          const delta = act === 'paper-kb-prev' ? -1 : 1;
          const nxt = KT.getAdjacentMarkId(st.session.lastMarkId, delta);
          if (nxt) {
            st.session.lastMarkId = nxt;
            KT.render({ centerSelector: 'tr[data-mark-row="' + nxt + '"]', forceCenter: true });
          }
        }
        return;
      case 'paper-kb-flag':
        if (st.session && st.session.lastMarkId) KT.cycleFlag(st.session.lastMarkId);
        return;
      case 'paper-kb-split':
        if (st.session && st.session.lastMarkId) {
          const mode = el.dataset.mode;
          const newIdx = KT.splitSectionAtMark(st.session.exam, st.session.lastMarkId, mode);
          if (newIdx >= 0) {
            st.session.activeSecIdx = newIdx;
            if (!st.session.editingAttemptId) KT.autosaveDraftLocal();
            KT.toast(mode === 'sub' ? 'この位置で中問(A/B)に区切りました' : 'この位置で大問を区切りました');
            KT.render({ centerSelector: 'tr[data-mark-row="' + st.session.lastMarkId + '"]', forceCenter: true });
          } else {
            KT.toast('先頭問のため区切れません（2問目以降で押してください）');
          }
        }
        return;
      case 'paper-kb-compound-toggle':
        if (st.session) {
          st.session.compoundMode = !st.session.compoundMode;
          st.session.compoundIds = [];
          KT.render();
        }
        return;
      case 'paper-kb-compound-commit':
        KT.commitPaperCompound();
        return;
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t) return;
    const st = KT.state;

    if (t.dataset.setting) {
      const p = {}; p[t.dataset.setting] = Boolean(t.checked);
      KT.updateSettings(p, false);
      return;
    }
    if (t.dataset.change === 'set-date-fmt') { KT.updateSettings({ dateFormat: t.value || 'YYYY/MM/DD' }, true); KT.openSettingsModal(); return; }
    if (t.dataset.change === 'set-dt-fmt') { KT.updateSettings({ datetimeFormat: t.value || 'YYYY/MM/DD HH:mm' }, true); KT.openSettingsModal(); return; }
    if (t.dataset.change === 'set-title-tpl') { KT.updateSettings({ titleTemplate: t.value }, true); KT.openSettingsModal(); return; }
    if (t.dataset.change === 'set-paper-badge-mode') { KT.updateSettings({ paperBadgeMode: t.value }, true); KT.openSettingsModal(); return; }
    if (t.dataset.change === 'set-paper-badge-custom') { KT.updateSettings({ paperBadgeCustom: t.value }, true); KT.openSettingsModal(); return; }
    if (t.dataset.change === 'set-timer-disp') { KT.updateSettings({ timerDisplay: t.value }, true); return; }
    if (t.dataset.change === 'set-flag-mode') { KT.updateSettings({ flagMode: t.value }, true); return; }
    if (t.dataset.change === 'set-ipad-pad') { KT.updateSettings({ ipadTbPad: Number(t.value) || 0 }, true); return; }
    if (t.dataset.change === 'import-json') { if (t.files && t.files[0]) KT.importBackupJSON(t.files[0]); t.value = ''; KT.closeModal(); return; }
    if (t.dataset.change === 'wb-cols') { st.wbForm.colsKey = t.value; return; }
    if (t.dataset.change === 'arch-year') { st.archiveYear = Number(t.value); KT.render(); return; }

    if (t.dataset.paper && st.session) {
      const key = t.dataset.paper;
      st.session[key] = key === 'paperDate' ? t.value : (Number(t.value) || 0);
      if (!st.session.editingAttemptId) KT.autosaveDraftLocal();
      return;
    }

    if (typeof KT.handleReviewChange === 'function') KT.handleReviewChange(t);
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t) return;
    const st = KT.state;

    if (t.dataset.wb) {
      const k = t.dataset.wb;
      st.wbForm[k] = (t.type === 'number') ? (Number(t.value) || 0) : t.value;
      updateWbLivePreviews();
      return;
    }
    if (t.dataset.paper && st.session) {
      const key = t.dataset.paper;
      st.session[key] = key === 'paperDate' ? t.value : (Number(t.value) || 0);
      return;
    }
    if (t.dataset.splitTitle != null || t.dataset.splitField != null || t.dataset.pickerSearch != null) {
      if (typeof KT.handleReviewChange === 'function') KT.handleReviewChange(t);
    }
  });
})();