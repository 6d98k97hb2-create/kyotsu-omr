(function() {
  'use strict';
  const KT = window.KT = window.KT || {};

  // =========================================================
  // 1. Root App Renderer & Topbar
  // =========================================================
  KT.renderApp = function() {
    const root = document.getElementById('appRoot');
    if (!root) return;
    const st = KT.state;
    let html = '';

    if (st.view === 'exam' && st.session) {
      html = KT.renderExamView();
    } else {
      html += KT.renderTopbar();
      html += '<main class="container">';
      if (st.view === 'archive') html += KT.renderArchiveView();
      else if (st.view === 'review') html += (typeof KT.renderReviewView === 'function' ? KT.renderReviewView() : '');
      else if (st.view === 'analysis') html += (typeof KT.renderAnalysisView === 'function' ? KT.renderAnalysisView() : '');
      else html += KT.renderHomeView();
      html += '</main>';
    }

    root.innerHTML = html;
    if (st.view === 'exam' && st.session && !st.session.isPaperMode) {
      KT.updateTimerDOM();
    }
  };

  KT.renderTopbar = function() {
    const st = KT.state, I = KT.ICONS;
    const iconSvg = typeof KT.renderPwaIconSvg === 'function'
      ? KT.renderPwaIconSvg(24, 6)
      : I.grid(20);

    return (
      '<header class="topbar"><div class="topbar-inner">' +
        '<div class="brand" data-act="nav" data-view="home" style="cursor:pointer">' +
          iconSvg +
          '<strong>共テ OMR</strong>' +
          '<span class="badge tnum" style="font-size:10.5px">v2.2</span>' +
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
        const modeBadge = d.isPaperMode ? '<span class="badge badge-accent">紙入力</span>' : (d.isExtended ? '<span class="badge badge-warn">延長中</span>' : '<span class="badge">残 ' + KT.formatSec(d.remainingSec) + '</span>');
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

    // 2-2. Workbook / Quick Start / Paper Record Builder
    html += renderWorkbookBuilder();

    // 2-3. My Presets
    const presets = Array.isArray(st.settings.userPresets) ? st.settings.userPresets : [];
    if (presets.length > 0) {
      html += '<section class="card"><div class="card-head"><h2 class="card-title">' + I.grid(16) + ' マイプリセット</h2></div><div class="grid-3">';
      presets.forEach(p => {
        html += '<div style="padding:12px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border);display:flex;flex-direction:column;justify-content:space-between;gap:10px">' +
          '<div>' +
            '<div class="flex-between" style="gap:6px"><strong>' + KT.esc(p.title || p.subjectName) + '</strong>' +
              '<button type="button" class="btn btn-ghost btn-xs" data-act="preset-delete" data-id="' + KT.esc(p.id) + '" title="削除">' + I.trash(13) + '</button></div>' +
            '<div class="muted tnum" style="font-size:12px;margin-top:3px">' + KT.esc(p.subjectName) + (p.materialName ? '｜' + KT.esc(p.materialName) : '') + '</div>' +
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
      (st.attempts.length ? '<button type="button" class="btn btn-sm" data-act="nav" data-view="review">履歴一覧を開く</button>' : '') +
    '</div>';

    if (!st.attempts.length) {
      html += '<p class="muted" style="margin:6px 0 0;font-size:13px">まだ履歴がありません。上のフォームまたは「過去問」から演習を開始するか、紙で解いた結果を記録してください。</p>';
    } else {
      html += '<div style="overflow-x:auto"><table class="data-table"><thead><tr>' +
        '<th>日時</th><th>科目・タイトル</th><th>得点</th><th>時間</th><th style="text-align:right">操作</th></tr></thead><tbody>';
      st.attempts.slice(0, 10).forEach(a => {
        const scText = a.keyedQuestions === 0
          ? (a.score > 0 ? ('<strong>' + a.score + '</strong>/' + a.maxScore) : '<span class="badge badge-warn">未採点</span>')
          : (a.isExtended
              ? (a.timedScore + '→<strong>' + a.score + '</strong>/' + a.maxScore)
              : ('<strong>' + a.score + '</strong>/' + a.maxScore));
        html += '<tr>' +
          '<td class="tnum sub" style="white-space:nowrap">' + KT.esc(KT.formatDateShort(a.date)) + '</td>' +
          '<td><strong>' + KT.esc(a.title || a.subject) + '</strong>' +
            ' <span class="badge">' + KT.esc(a.subject) + '</span>' +
            (a.materialName ? ' <span class="badge">' + KT.esc(a.materialName) + '</span>' : '') +
            (a.inputMode === 'paper' ? ' <span class="badge badge-accent">紙</span>' : '') +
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

  function renderWorkbookBuilder() {
    const st = KT.state, f = st.wbForm, I = KT.ICONS;
    const sub = KT.getSubject(f.subjectId);
    const catSubjects = KT.SUBJECTS.filter(s => s.cat === f.cat);

    let html = '<section class="card"><div class="card-head"><div>' +
      '<h2 class="card-title">' + I.fileText(16) + ' 問題集・模試の演習 ／ 紙演習の記録</h2>' +
      '<p class="muted" style="font-size:12px;margin:3px 0 0">オンライン本番演習と、紙のマークシートで解いた結果の後入力のどちらも選べます。</p>' +
    '</div></div>';

    // Category chips
    html += '<div class="chip-row" style="margin-bottom:10px">' +
      KT.SUBJECT_CATEGORIES.map(c =>
        '<button type="button" class="chip ' + (f.cat === c.id ? 'on' : '') + '" data-act="wb-cat" data-cat="' + c.id + '">' + KT.esc(c.name) + '</button>'
      ).join('') +
    '</div>';

    // Subject chips
    html += '<div class="chip-row" style="margin-bottom:14px">' +
      catSubjects.map(s =>
        '<button type="button" class="chip ' + (f.subjectId === s.id ? 'on' : '') + '" data-act="wb-sub" data-id="' + s.id + '">' + KT.esc(s.name) + '</button>'
      ).join('') +
    '</div>';

    // Metadata inputs
    html += '<div class="grid-3">';
    if (sub.isCustom) {
      html += '<div><label class="field-label">自由科目名</label>' +
        '<input class="input" data-wb="customSubjectName" value="' + KT.esc(f.customSubjectName) + '" placeholder="例：英語外部試験・大学別模試"></div>';
    }
    html += '<div><label class="field-label">問題集・模試名（任意）</label>' +
      '<input class="input" data-wb="materialName" value="' + KT.esc(f.materialName) + '" placeholder="例：共テ 黒本 / 全統プレ"></div>';
    html += '<div><label class="field-label">演習タイトル（空欄で自動命名）</label>' +
      '<input class="input" data-wb="title" value="' + KT.esc(f.title) + '" placeholder="例：第1回 / 2025本試"></div>';
    html += '<div><label class="field-label">マーク列プリセット</label>' +
      '<select class="select" data-change="wb-cols">' +
      Object.values(KT.COL_PRESETS).map(p =>
        '<option value="' + p.key + '" ' + (f.colsKey === p.key ? 'selected' : '') + '>' + KT.esc(p.label) + '</option>'
      ).join('') + '</select></div>';
    html += '</div>';

    // Material quick chips
    if (Array.isArray(st.settings.materialChips) && st.settings.materialChips.length) {
      html += '<div class="chip-row mt-2"><span class="muted" style="font-size:11.5px;align-self:center">教材候補:</span>' +
        st.settings.materialChips.map(mc =>
          '<button type="button" class="chip ' + (f.materialName === mc ? 'on' : '') + '" data-act="wb-mat-chip" data-val="' + KT.esc(mc) + '">' + KT.esc(mc) + '</button>'
        ).join('') + '</div>';
    }

    // Structure & Time/MaxScore
    html += '<div class="grid-4 mt-3">';
    if (sub.numbering === 'katakana') {
      html += '<div style="grid-column:span 2"><label class="field-label">各大問のマーク数（カンマ区切り・カタカナ自動採番）</label>' +
        '<input class="input tnum" data-wb="secCountsText" value="' + KT.esc(f.secCountsText) + '" placeholder="例：15,16,15,14"></div>';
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

  function buildExamFromWbForm(overrideForm) {
    const f = overrideForm || KT.state.wbForm;
    const sub = KT.getSubject(f.subjectId);
    const subName = sub.isCustom ? (String(f.customSubjectName || '').trim() || 'その他') : sub.name;
    const cols = (KT.COL_PRESETS[f.colsKey] || KT.COL_PRESETS.gen10).cols.slice();
    const title = String(f.title || '').trim() || (f.materialName ? (f.materialName + ' ' + subName) : (subName + ' 演習'));

    let exam;
    if (sub.numbering === 'katakana') {
      const pattern = String(f.secCountsText || '15,15,15,15')
        .split(/[,、\s]+/).map(x => parseInt(x, 10)).filter(n => n > 0 && n <= 60);
      exam = KT.buildKatakanaExam({
        examType: '市販問題集', materialName: f.materialName || '', title,
        subjectId: sub.id, subjectName: subName,
        timeLimitMin: Number(f.timeLimitMin) || sub.defaultTime,
        maxScore: Number(f.maxScore) || sub.defaultMax,
        cols, secPattern: pattern.length ? pattern : sub.defaultSecPattern,
        selectableFrom: sub.selectableFrom || 0, selectNeed: sub.selectNeed || 0
      });
    } else if (sub.numbering === 'dual_serial') {
      exam = KT.buildDualBasicExam({
        examType: '市販問題集', materialName: f.materialName || '', title,
        subAName: f.subAName || '物基', subBName: f.subBName || '化基',
        marksA: Number(f.marksA) || 16, marksB: Number(f.marksB) || 16,
        timeLimitMin: Number(f.timeLimitMin) || 60, maxScore: Number(f.maxScore) || 100, cols
      });
    } else {
      exam = KT.buildSerialExam({
        examType: '市販問題集', materialName: f.materialName || '', title,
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
  // 4. Live Exam & Paper Record View
  // =========================================================
  KT.renderExamView = function() {
    const st = KT.state, ses = st.session, ex = ses.exam, I = KT.ICONS;
    const counts = KT.getExamCounts(ex, ses.selectedOptionalSecs);
    const ansCount = Object.keys(ses.answers || {}).length;
    const isPaper = Boolean(ses.isPaperMode);

    // Top Exam Bar
    let html = '<header class="exam-bar"><div class="flex-between" style="max-width:1160px;margin:0 auto;padding:8px 12px;gap:8px;flex-wrap:wrap">' +
      '<div class="flex" style="gap:8px;min-width:0">' +
        '<strong style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px">' + KT.esc(ex.title || ex.subject) + '</strong>' +
        (isPaper ? '<span class="badge badge-accent">紙演習記録</span>' : '') +
        '<span class="badge tnum">' + ansCount + ' / ' + counts.mCount + '</span>' +
      '</div>';

    if (isPaper) {
      html += '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-sm ' + (ses.toolDrawerOpen ? 'btn-primary' : '') + '" data-act="exam-toggle-drawer">' + I.sliders(14) + ' 調整</button>' +
        '<button type="button" class="btn btn-sm" data-act="exam-save-draft">' + I.save(14) + ' 一時保存</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="exam-finish-confirm">' + I.check(14) + ' 記録を保存・採点</button>' +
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

    // Paper Mode Meta Input Bar
    if (isPaper) {
      html += '<section class="card" style="padding:12px 14px;border-color:var(--accent);background:var(--accent-soft)">' +
        '<div class="grid-3" style="gap:10px">' +
          '<div><label class="field-label">実施日時</label>' +
            '<input class="input tnum" type="datetime-local" data-paper="paperDate" value="' + KT.esc(ses.paperDate || KT.toDatetimeLocal(new Date())) + '"></div>' +
          '<div><label class="field-label">所要時間（分）</label>' +
            '<input class="input tnum" type="number" min="0" max="300" data-paper="paperElapsedMin" value="' + KT.esc(ses.paperElapsedMin != null ? ses.paperElapsedMin : ex.timeLimitMin) + '"></div>' +
          '<div><label class="field-label">延長時間（分・なしは0）</label>' +
            '<input class="input tnum" type="number" min="0" max="180" data-paper="paperExtendedMin" value="' + KT.esc(ses.paperExtendedMin || 0) + '"></div>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">紙の解答用紙を見ながらマークを入力してください（PCキーボード入力・保留/自信なしフラグ・+5欄追加も使えます）。</div>' +
      '</section>';
    }

    // Tool Drawer (Filter / Add Marks / Columns / Optional Sections / Draft / Abandon)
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
            '<button type="button" class="btn btn-xs" data-act="exam-save-draft">' + I.save(12) + ' 一時保存</button>' +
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

    // Optional Section Selector (Math 2BC etc.)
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

    // Section Tabs (supports Major & Sub-sections like 第3問 A / B)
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

    // OMR Sheet Table
    const sec = ex.sections[ses.activeSecIdx] || ex.sections[0];
    if (sec) {
      html += '<div class="omr-wrap"><div class="omr-scroll"><table class="omr-table"><thead><tr>' +
        '<th class="col-qno">問</th>' +
        ex.sheetCols.map(c => '<th class="tnum">' + KT.esc(c) + '</th>').join('') +
        '<th class="col-flag">印</th><th class="col-spacer"></th>' +
      '</tr></thead><tbody>';

      let rowNum = 0, renderedRows = 0;
      sec.questions.forEach(q => q.marks.forEach(m => {
        rowNum++;
        const uVal = ses.answers[m.id] || '';
        const flg = Number(ses.flags[m.id] || 0);
        if (ses.filterMode === 'unanswered' && uVal) return;
        if (ses.filterMode === 'flagged' && !flg) return;
        renderedRows++;

        const rowCls = ['omr-row', rowNum % 5 === 0 ? 'anchor-5' : '', ses.lastMarkId === m.id ? 'active-row' : ''].filter(Boolean).join(' ');
        const flgBtn = flg === 1
          ? '<span style="color:var(--warn)" title="保留">' + I.flag(14) + '</span>'
          : (flg === 2 ? '<span style="color:var(--purple)" title="自信なし">' + I.help(14) + '</span>' : '<span class="muted" style="opacity:0.35">・</span>');

        html += '<tr class="' + rowCls + '" data-mark-row="' + KT.esc(m.id) + '">' +
          '<td class="omr-qno tnum">' + KT.esc(m.label) + '</td>';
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

      // Bottom quick controls (Prev/Next Section + Add 5 Marks)
      html += '<div class="flex-between mt-3" style="gap:8px;flex-wrap:wrap">' +
        '<div class="flex" style="gap:6px">' +
          (ses.activeSecIdx > 0 ? '<button type="button" class="btn btn-sm" data-act="exam-sec-tab" data-idx="' + (ses.activeSecIdx - 1) + '">' + I.chevronLeft(14) + ' 前の大問</button>' : '') +
          (ses.activeSecIdx < ex.sections.length - 1 ? '<button type="button" class="btn btn-sm" data-act="exam-sec-tab" data-idx="' + (ses.activeSecIdx + 1) + '">次の大問 ' + I.chevronRight(14) + '</button>' : '') +
        '</div>' +
        '<button type="button" class="btn btn-xs" data-act="exam-add-marks" data-cnt="5">' + I.plus(12) + ' この大問に5欄追加</button>' +
      '</div>';
    }

    html += '</main>';

    // Phase Overlays (Online Exam Only)
    if (!isPaper && ses.phase === 'standby') {
      html += renderStandbyOverlay(ses, counts);
    } else if (!isPaper && ses.phase === 'countdown') {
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
  // 5. Settings Modal (Inline SVG Icon 03 + Safe Delegation)
  // =========================================================
  KT.openSettingsModal = function() {
    const st = KT.state, s = st.settings, I = KT.ICONS;
    const mySet = new Set(s.mySubjects || []);
    const iconSvg = typeof KT.renderPwaIconSvg === 'function' ? KT.renderPwaIconSvg(44, 11) : I.grid(32);

    const body = (
      '<div style="display:flex;flex-direction:column;gap:16px">' +
        '<div class="flex" style="gap:12px;padding:10px 12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)">' +
          iconSvg +
          '<div><strong>共テ OMR — 演習＆分析 v2.2</strong>' +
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

        // Exam Behavior Switches
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          '<div class="switch-row"><div class="switch-meta"><strong>マーク後に次行へ自動スクロール</strong><span>連続マークを快適にする</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="autoScroll" ' + (s.autoScroll ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>上書き保護</strong><span>既存マークの誤タップ変更を防ぐ</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="overwriteGuard" ' + (s.overwriteGuard ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>開始前5秒カウントダウン</strong><span>問題冊子を開く猶予を作る</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="countdown5s" ' + (s.countdown5s ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>演習中の画面スリープ防止</strong><span>Wake Lock対応ブラウザで常時点灯</span></div>' +
            '<label class="sw"><input type="checkbox" data-setting="wakeLock" ' + (s.wakeLock ? 'checked' : '') + '><span class="sw-track"></span></label></div>' +
          '<div class="switch-row"><div class="switch-meta"><strong>通知音（原則無音）</strong><span>自習室等での誤鳴動防止のため通常OFF</span></div>' +
            '<button type="button" class="btn btn-xs ' + (s.soundEnabled ? 'btn-danger' : '') + '" data-act="toggle-sound">' + (s.soundEnabled ? I.volumeOn(13) + ' 音あり（OFFにする）' : I.volumeOff(13) + ' 無音（ONにする）') + '</button></div>' +
        '</div>' +

        // Timer display & Flag mode & iPad padding
        '<div class="grid-3">' +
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
        '<div class="modal-box" style="max-width:620px">' +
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
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const st = KT.state;

    // Modal backdrop close (only when clicking the backdrop itself)
    if (act === 'close-modal-bg') {
      if (e.target === el) KT.closeModal();
      return;
    }
    if (act === 'close-modal') { KT.closeModal(); return; }

    // Delegate to Review / Analysis handlers first
    if (typeof KT.handleReviewAction === 'function' && KT.handleReviewAction(act, el)) return;

    switch (act) {
      case 'nav':
        st.view = el.dataset.view;
        KT.render();
        return;

      case 'toggle-theme':
        KT.updateSettings({ theme: st.settings.theme === 'dark' ? 'light' : 'dark' });
        return;

      case 'open-settings':
        KT.openSettingsModal();
        return;

      case 'set-theme':
        KT.updateSettings({ theme: el.dataset.val }, true);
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
        
      case 'set-density':
        KT.updateSettings({ density: el.dataset.val }, true);
        KT.openSettingsModal();
        return;

      case 'toggle-sound':
        if (st.settings.soundEnabled) {
          KT.updateSettings({ soundEnabled: false }, true);
          KT.toast('無音モードにしました');
          KT.openSettingsModal();
        } else {
          KT.openSoundEnableWarning();
        }
        return;

      case 'confirm-sound-on':
        KT.updateSettings({ soundEnabled: true }, true);
        KT.closeModal();
        KT.toast('通知音をオンにしました');
        KT.render();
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

      case 'toggle-my-filter':
        KT.updateSettings({ filterByMySubjects: !st.settings.filterByMySubjects });
        return;

      case 'export-csv': KT.exportSummaryCSV(); return;
      case 'export-json': KT.exportBackupJSON(); return;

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
        KT.render();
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
      case 'wb-mat-chip':
        st.wbForm.materialName = st.wbForm.materialName === el.dataset.val ? '' : el.dataset.val;
        KT.render();
        return;
      case 'wb-start':
        KT.prepareExam(buildExamFromWbForm(), null, { paperMode: false });
        return;
      case 'wb-start-paper':
        KT.prepareExam(buildExamFromWbForm(), null, { paperMode: true });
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
        if (p) KT.prepareExam(buildExamFromWbForm(p), null, { paperMode: false });
        return;
      }
      case 'preset-paper': {
        const p = (st.settings.userPresets || []).find(x => x.id === el.dataset.id);
        if (p) KT.prepareExam(buildExamFromWbForm(p), null, { paperMode: true });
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

      // Exam Session & Paper Input
      case 'exam-cancel-standby':
        st.session = null; st.view = 'home'; document.body.classList.remove('in-exam'); KT.render();
        return;
      case 'exam-start': KT.startExamFromStandby({ forceMute: false }); return;
      case 'exam-start-mute': KT.startExamFromStandby({ forceMute: true }); return;
      case 'exam-pause': KT.togglePause(); return;
      case 'exam-enter-ext': KT.enterExtendedMode(); return;
      case 'exam-toggle-drawer':
        if (st.session) { st.session.toolDrawerOpen = !st.session.toolDrawerOpen; KT.render(); }
        return;
      case 'exam-filter':
        if (st.session) { st.session.filterMode = el.dataset.val; KT.render(); }
        return;
      case 'exam-sec-tab':
        if (st.session) { st.session.activeSecIdx = Number(el.dataset.idx); KT.render(); }
        return;
      case 'exam-toggle-opt':
        if (st.session) {
          const no = Number(el.dataset.no);
          const list = st.session.selectedOptionalSecs;
          const idx = list.indexOf(no);
          if (idx >= 0) list.splice(idx, 1); else list.push(no);
          KT.autosaveDraftLocal(); KT.render();
        }
        return;
      case 'exam-toggle-col':
        if (st.session) { KT.toggleExamColumn(st.session.exam, el.dataset.sym); KT.autosaveDraftLocal(); KT.render(); }
        return;
      case 'exam-add-marks':
        KT.extendSerialMarks(Number(el.dataset.cnt) || 5);
        return;
      case 'exam-save-draft':
        KT.saveDraftAndExit();
        return;
      case 'exam-abandon':
        if (confirm('この演習記録を破棄してホームへ戻りますか？')) KT.abandonSession();
        return;
      case 'exam-finish-confirm': {
        const ses = st.session; if (!ses) return;
        const c = KT.getExamCounts(ses.exam, ses.selectedOptionalSecs);
        const answered = Object.keys(ses.answers || {}).length;
        const msg = ses.isPaperMode
          ? ('入力済 ' + answered + ' / ' + c.mCount + ' 欄で紙演習の記録を保存しますか？')
          : ('回答済 ' + answered + ' / ' + c.mCount + ' 欄で演習を終了し、採点画面へ進みますか？');
        if (confirm(msg)) KT.finishAndScoreExam();
        return;
      }
      case 'exam-finish-now':
        KT.finishAndScoreExam();
        return;
      case 'omr-mark':
        KT.toggleMark(el.dataset.mid, el.dataset.val);
        return;
      case 'omr-flag':
        KT.cycleFlag(el.dataset.mid);
        return;
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t) return;
    const st = KT.state;

    if (t.dataset.setting) {
      const p = {}; p[t.dataset.setting] = Boolean(t.checked);
      KT.updateSettings(p, true);
      return;
    }
    if (t.dataset.change === 'set-timer-disp') { KT.updateSettings({ timerDisplay: t.value }, true); return; }
    if (t.dataset.change === 'set-flag-mode') { KT.updateSettings({ flagMode: t.value }, true); return; }
    if (t.dataset.change === 'set-ipad-pad') { KT.updateSettings({ ipadTbPad: Number(t.value) || 0 }, true); return; }
    if (t.dataset.change === 'import-json') { if (t.files && t.files[0]) KT.importBackupJSON(t.files[0]); t.value = ''; KT.closeModal(); return; }
    if (t.dataset.change === 'wb-cols') { st.wbForm.colsKey = t.value; return; }
    if (t.dataset.change === 'arch-year') { st.archiveYear = Number(t.value); KT.render(); return; }

    if (t.dataset.paper && st.session) {
      const key = t.dataset.paper;
      st.session[key] = key === 'paperDate' ? t.value : (Number(t.value) || 0);
      KT.autosaveDraftLocal();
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
      return;
    }
    if (t.dataset.paper && st.session) {
      const key = t.dataset.paper;
      st.session[key] = key === 'paperDate' ? t.value : (Number(t.value) || 0);
      return;
    }
    if (t.dataset.splitTitle != null || t.dataset.splitField != null) {
      if (typeof KT.handleReviewChange === 'function') KT.handleReviewChange(t);
    }
  });
})();
