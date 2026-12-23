(function() {
  'use strict';
  const KT = window.KT = window.KT || {};

  KT.editorUI = {
    pointMode: 'numpad', // 'numpad' | 'paint'
    multiAns: false,
    activeMarkId: null,
    activeSecIdx: 0,
    splitMode: 'major',  // 'major' | 'sub'
    compoundMode: false, // 合同(完答) Enter確定モード
    compoundIds: [],
    ruleTarget: null,
    aiPreview: null
  };

  KT.pickerUI = {
    query: '',
    subject: 'all',
    examType: 'all',
    inputMode: 'all',
    sort: 'date_desc'
  };

  // =========================================================
  // 0. Live Attempt Getter & Helpers
  // =========================================================
  function getActiveAttempt() {
    const st = KT.state;
    if (!Array.isArray(st.attempts) || !st.attempts.length) return null;
    let idx = st.attempts.findIndex(a => a.id === st.activeReviewId);
    if (idx < 0) idx = 0;
    const raw = st.attempts[idx];
    if (!raw || !raw.examSnapshot || !Array.isArray(raw.examSnapshot.sections) || !raw.examSnapshot.sections.length) {
      st.attempts[idx] = KT.normalizeAttempt(raw);
    }
    const att = st.attempts[idx];
    if (!att) return null;
    st.activeReviewId = att.id;
    return att;
  }

  function resetEditorToFirstQuestion(att) {
    KT.editorUI.activeSecIdx = 0;
    KT.editorUI.compoundIds = [];
    const ex = att && att.examSnapshot;
    const firstMark = ex && ex.sections[0] && ex.sections[0].questions[0] && ex.sections[0].questions[0].marks[0];
    KT.editorUI.activeMarkId = firstMark ? firstMark.id : null;
    KT.state.numpadTarget = (ex && ex.sections[0] && ex.sections[0].questions.length)
      ? { secIdx: 0, qIdx: 0, buf: '' }
      : null;
  }

  function hasSpecialRule(q) {
    if (!q) return false;
    if (q.allCorrect || q.unordered) return true;
    if (Array.isArray(q.linkedRules) && q.linkedRules.length > 0) return true;
    if (q.matchTable && Object.keys(q.matchTable).length > 0) return true;
    if (q.partialMap && Object.keys(q.partialMap).length > 0) return true;
    return false;
  }

  function getFlatMarksInSection(sec) {
    const flat = [];
    if (!sec) return flat;
    sec.questions.forEach((q, qIdx) => {
      q.marks.forEach((m, mIdx) => flat.push({ qIdx, mIdx, q, m }));
    });
    return flat;
  }

  function ensureValidNumpadTarget(att) {
    const st = KT.state;
    const ex = att && att.examSnapshot;
    if (!ex || !ex.sections.length) return null;
    const sIdx = Math.min(KT.editorUI.activeSecIdx, ex.sections.length - 1);
    const sec = ex.sections[sIdx];
    if (!sec || !sec.questions.length) return null;
    if (!st.numpadTarget || st.numpadTarget.secIdx !== sIdx || st.numpadTarget.qIdx >= sec.questions.length) {
      st.numpadTarget = { secIdx: sIdx, qIdx: 0, buf: '' };
    }
    return st.numpadTarget;
  }

  function stepNumpadTarget(att, delta) {
    const st = KT.state, ex = att.examSnapshot;
    const nt = ensureValidNumpadTarget(att);
    if (!nt) return null;
    let sIdx = nt.secIdx;
    let qIdx = nt.qIdx + delta;

    if (qIdx >= ex.sections[sIdx].questions.length) {
      if (sIdx + 1 < ex.sections.length) {
        sIdx++;
        qIdx = 0;
        KT.editorUI.activeSecIdx = sIdx;
      } else {
        qIdx = ex.sections[sIdx].questions.length - 1;
      }
    } else if (qIdx < 0) {
      if (sIdx > 0) {
        sIdx--;
        qIdx = Math.max(0, ex.sections[sIdx].questions.length - 1);
        KT.editorUI.activeSecIdx = sIdx;
      } else {
        qIdx = 0;
      }
    }
    st.numpadTarget = { secIdx: sIdx, qIdx: qIdx, buf: '' };
    return st.numpadTarget;
  }

  // =========================================================
  // 1. Review View Root (Prev/Next + Table-Format Attempt Selector)
  // =========================================================
  KT.renderReviewView = function() {
    try {
      const st = KT.state, I = KT.ICONS, att = getActiveAttempt();
      if (!att) {
        return '<div class="card" style="text-align:center;padding:36px">' +
          '<p class="muted" style="margin:0 0 12px">まだ演習履歴がありません。</p>' +
          '<button type="button" class="btn btn-primary" data-act="nav" data-view="home">' + I.play(15) + ' 演習を始める</button>' +
        '</div>';
      }

      const ev = KT.evaluateExam(
        att.examSnapshot, att.answers, att.timedAnswers,
        att.flags, att.missTags, att.sectionLaps, att.selectedOptionalSecs
      );

      const curPos = st.attempts.findIndex(a => a.id === att.id);
      const hasPrev = curPos > 0;
      const hasNext = curPos >= 0 && curPos < st.attempts.length - 1;
      const scBadge = att.keyedQuestions === 0
        ? (att.score > 0 ? (att.score + '/' + att.maxScore) : '未採点')
        : (att.isExtended ? (att.timedScore + '→' + att.score + '/' + att.maxScore) : (att.score + '/' + att.maxScore));

      let html = '<section class="card" style="padding:10px 14px"><div class="flex-between" style="gap:8px;flex-wrap:wrap">';

      // Compact Prev / Search-Table Picker / Next selector
      html += '<div class="flex" style="flex:1;min-width:220px;gap:6px">' +
        '<button type="button" class="btn btn-sm btn-icon" data-act="review-step" data-delta="-1" ' + (!hasPrev ? 'disabled' : '') + ' title="新しい履歴へ">' + I.chevronLeft(15) + '</button>' +
        '<button type="button" class="btn btn-sm" style="flex:1;justify-content:space-between;max-width:440px;overflow:hidden;gap:8px" data-act="open-attempt-picker">' +
          '<span class="flex" style="min-width:0;overflow:hidden;gap:6px">' +
            I.search(14) +
            '<strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + KT.esc(KT.getAttemptDisplayTitle(att)) + '</strong>' +
          '</span>' +
          '<span class="badge tnum" style="flex-shrink:0">' + KT.esc(scBadge) + '</span>' +
        '</button>' +
        '<button type="button" class="btn btn-sm btn-icon" data-act="review-step" data-delta="1" ' + (!hasNext ? 'disabled' : '') + ' title="古い履歴へ">' + I.chevronRight(15) + '</button>' +
        '<span class="muted tnum" style="font-size:11.5px;white-space:nowrap">' + (curPos + 1) + '/' + st.attempts.length + '</span>' +
      '</div>';

      html += '<div class="flex" style="flex-wrap:wrap;gap:6px">' +
        '<button type="button" class="btn btn-sm ' + (st.reviewTab === 'summary' ? 'btn-primary' : '') + '" data-act="review-tab" data-tab="summary">' + I.check(14) + ' 採点・振り返り</button>' +
        '<button type="button" class="btn btn-sm ' + (st.reviewTab === 'editor' ? 'btn-primary' : '') + '" data-act="review-tab" data-tab="editor">' + I.edit(14) + ' 正答・配点・AI</button>' +
        '<button type="button" class="btn btn-sm ' + (st.reviewTab === 'split' ? 'btn-primary' : '') + '" data-act="review-tab" data-tab="split">' + I.scissors(14) + ' 大問・中問分割</button>' +
        '<button type="button" class="btn btn-sm" data-act="open-meta-modal" title="科目・教材・日時・時間を編集">' + I.fileText(14) + ' 情報編集</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="delete-attempt" data-id="' + KT.esc(att.id) + '" title="この履歴を削除">' + I.trash(14) + '</button>' +
      '</div></div></section>';

      if (att._isLegacyRecord && ev.keyedQuestions === 0 && st.reviewTab === 'summary') {
        html += '<div class="card" style="border-color:var(--accent);background:var(--accent-soft)">' +
          '<strong>旧形式レコードを互換表示中</strong>' +
          '<div class="sub" style="font-size:12.5px;margin-top:4px">保存されていた得点・時間・解答枠を復元しました。「正答・配点・AI」または「情報編集」から補完できます。</div>' +
        '</div>';
      }

      if (st.reviewTab === 'editor') html += KT.renderFastEditor(att, ev);
      else if (st.reviewTab === 'split') html += KT.renderSplitEditor(att);
      else html += KT.renderReviewSummary(att, ev);
      return html;
    } catch (err) {
      return '<div class="card" style="padding:20px;border-color:var(--danger);color:var(--danger)">' +
        '<strong>採点・履歴画面の表示エラー</strong>' +
        '<div style="font-size:12px;margin-top:6px">' + KT.esc(err && err.message || String(err)) + '</div>' +
      '</div>';
    }
  };

  // =========================================================
  // 1.5. Table-Format Attempt Picker Modal (Search / Filter / Sort)
  // =========================================================
  function buildAttemptPickerRowsHtml() {
    const st = KT.state, p = KT.pickerUI;
    const q = String(p.query || '').trim().toLowerCase();

    const list = st.attempts.filter(a => {
      if (p.subject !== 'all' && a.subject !== p.subject) return false;
      if (p.examType !== 'all' && a.examType !== p.examType) return false;
      if (p.inputMode !== 'all' && (a.inputMode || 'online') !== p.inputMode) return false;
      if (q) {
        const hay = [a.title, a.subject, a.materialName, a.session, a.examType, String(a.year || '')].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).slice();

    const rateOf = (a) => (a.keyedQuestions > 0 && a.maxScore) ? (a.score / a.maxScore) : -1;
    list.sort((a, b) => {
      if (p.sort === 'date_asc') return String(a.date || '').localeCompare(String(b.date || ''));
      if (p.sort === 'rate_desc') return rateOf(b) - rateOf(a);
      if (p.sort === 'rate_asc') return rateOf(a) - rateOf(b);
      return String(b.date || '').localeCompare(String(a.date || ''));
    });

    if (!list.length) {
      return '<tr><td colspan="6" style="text-align:center;padding:24px" class="muted">条件に一致する履歴がありません</td></tr>';
    }

    return list.map(a => {
      const sel = a.id === st.activeReviewId;
      const hasRate = a.keyedQuestions > 0 && a.maxScore > 0;
      const pct = hasRate ? Math.round((a.score / a.maxScore) * 100) + '%' : '未採点';
      const sc = a.keyedQuestions === 0
        ? (a.score > 0 ? (a.score + '/' + a.maxScore) : '—')
        : (a.isExtended ? (a.timedScore + '→' + a.score + '/' + a.maxScore) : (a.score + '/' + a.maxScore));
      const pBadge = KT.formatPaperBadge(a.inputMode);

      return '<tr class="att-picker-row ' + (sel ? 'selected' : '') + '" data-act="pick-attempt" data-id="' + KT.esc(a.id) + '">' +
        '<td class="tnum sub" style="white-space:nowrap;font-size:12px">' + KT.esc(KT.formatDateShort(a.date)) + '</td>' +
        '<td><strong>' + KT.esc(KT.getAttemptDisplayTitle(a)) + '</strong>' +
          (pBadge && !String(a.title || '').includes(pBadge) ? ' <span class="badge badge-accent">' + KT.esc(pBadge) + '</span>' : '') +
        '</td>' +
        '<td style="white-space:nowrap"><span class="badge">' + KT.esc(a.subject) + '</span></td>' +
        '<td style="white-space:nowrap"><span class="badge">' + KT.esc(KT.abbrExamType(a.year, a.examType)) + '</span></td>' +
        '<td class="tnum" style="white-space:nowrap"><strong>' + KT.esc(sc) + '</strong> <span class="muted" style="font-size:11.5px">(' + pct + ')</span></td>' +
        '<td class="tnum sub" style="white-space:nowrap;font-size:12px">' + KT.formatSec(a.elapsedSec) + '</td>' +
      '</tr>';
    }).join('');
  }

  KT.openAttemptPickerModal = function() {
    const st = KT.state, p = KT.pickerUI, I = KT.ICONS;
    const subjects = Array.from(new Set(st.attempts.map(a => a.subject).filter(Boolean)));

    const body = (
      '<div style="display:flex;flex-direction:column;gap:10px">' +
        '<div class="grid-4" style="gap:8px">' +
          '<input id="pickerSearch" class="input" style="grid-column:span 2" data-picker-search="1" value="' + KT.esc(p.query) + '" placeholder="キーワード検索（タイトル・教材名・回次）">' +
          '<select class="select" data-change="picker-subject"><option value="all">全科目</option>' +
            subjects.map(s => '<option value="' + KT.esc(s) + '" ' + (p.subject === s ? 'selected' : '') + '>' + KT.esc(s) + '</option>').join('') +
          '</select>' +
          '<select class="select" data-change="picker-type"><option value="all">全区分</option>' +
            KT.EXAM_TYPES.map(t => '<option value="' + KT.esc(t) + '" ' + (p.examType === t ? 'selected' : '') + '>' + KT.esc(t) + '</option>').join('') +
          '</select>' +
        '</div>' +
        '<div class="flex-between" style="gap:8px;flex-wrap:wrap">' +
          '<div class="chip-row">' +
            '<button type="button" class="chip ' + (p.inputMode === 'all' ? 'on' : '') + '" data-act="picker-mode" data-val="all">すべて</button>' +
            '<button type="button" class="chip ' + (p.inputMode === 'online' ? 'on' : '') + '" data-act="picker-mode" data-val="online">オンライン</button>' +
            '<button type="button" class="chip ' + (p.inputMode === 'paper' ? 'on' : '') + '" data-act="picker-mode" data-val="paper">紙演習</button>' +
          '</div>' +
          '<select class="select" style="width:160px" data-change="picker-sort">' +
            '<option value="date_desc" ' + (p.sort === 'date_desc' ? 'selected' : '') + '>新しい順</option>' +
            '<option value="date_asc" ' + (p.sort === 'date_asc' ? 'selected' : '') + '>古い順</option>' +
            '<option value="rate_desc" ' + (p.sort === 'rate_desc' ? 'selected' : '') + '>得点率 高い順</option>' +
            '<option value="rate_asc" ' + (p.sort === 'rate_asc' ? 'selected' : '') + '>得点率 低い順</option>' +
          '</select>' +
        '</div>' +
        '<div style="max-height:54vh;overflow:auto;border:1px solid var(--border);border-radius:8px">' +
          '<table class="data-table"><thead><tr>' +
            '<th>日時</th><th>演習名</th><th>科目</th><th>区分</th><th>得点</th><th>時間</th>' +
          '</tr></thead><tbody id="pickerTbody">' + buildAttemptPickerRowsHtml() + '</tbody></table>' +
        '</div>' +
      '</div>'
    );

    KT.openModal(
      '<div class="modal-backdrop" data-act="close-modal-bg"><div class="modal-box" style="max-width:780px">' +
        '<div class="modal-head"><h3 class="card-title">' + I.search(16) + ' 演習履歴セレクタ（全 ' + st.attempts.length + '件）</h3>' +
          '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + I.x(16) + '</button></div>' +
        '<div class="modal-body">' + body + '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">閉じる</button></div>' +
      '</div></div>'
    );
  };

  // =========================================================
  // 2. Review Summary (with Paper Partial-Edit button)
  // =========================================================
  KT.renderReviewSummary = function(att, ev) {
    const st = KT.state, I = KT.ICONS;
    let html = '';

    if (ev.keyedQuestions === 0) {
      html += '<div class="card" style="border-color:var(--warn-border);background:var(--warn-bg)">' +
        '<div class="flex-between" style="gap:10px;flex-wrap:wrap">' +
          '<div class="flex" style="color:var(--warn)">' + I.alert(18) + '<strong>正答データが未登録です。正答・配点を入力（またはAI画像読取）すると即時採点されます。</strong></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="review-tab" data-tab="editor">' + I.edit(14) + ' 正答・配点を入力する</button>' +
        '</div></div>';
    }

    const dispScore = (ev.keyedQuestions === 0 && att._isLegacyRecord && att.score > 0) ? att.score : ev.score;
    const dispTimed = (ev.keyedQuestions === 0 && att._isLegacyRecord && att.timedScore > 0) ? att.timedScore : ev.timedScore;
    const dispMax = ev.maxScore || att.maxScore || 100;
    const rate = dispMax ? ((dispScore / dispMax) * 100).toFixed(1) : '0.0';
    const timedRate = dispMax ? ((dispTimed / dispMax) * 100).toFixed(1) : '0.0';
    const qRate = ev.totalQuestions ? ((ev.correctQuestions / ev.totalQuestions) * 100).toFixed(1) : '0.0';
    const mRate = ev.totalMarks ? ((ev.correctMarks / ev.totalMarks) * 100).toFixed(1) : '0.0';
    const diffPt = dispScore - dispTimed;

    html += '<section class="card"><div class="card-head" style="gap:10px;flex-wrap:wrap"><div>' +
      '<h2 class="card-title">' + KT.esc(KT.getAttemptDisplayTitle(att)) +
        ' <span class="badge">' + KT.esc(att.subject) + '</span>' +
        (att.examType ? ' <span class="badge">' + KT.esc(KT.abbrExamType(att.year, att.examType)) + '</span>' : '') +
        (att.materialName ? ' <span class="badge">' + KT.esc(att.materialName) + '</span>' : '') +
        (att.isExtended ? ' <span class="badge badge-warn">延長あり</span>' : '') +
      '</h2>' +
      '<div class="muted tnum" style="font-size:12px;margin-top:3px">' +
        KT.esc(KT.formatDateShort(att.date)) +
        (att.session ? (' ／ ' + KT.esc(att.session)) : '') +
        ' ／ 所要 ' + KT.formatSec(att.elapsedSec) +
        (att.isExtended ? ('（＋延長 ' + KT.formatSec(att.extendedSec) + '）') : (' ／ 制限 ' + KT.formatSec(att.timeLimitSec))) +
      '</div></div>' +
      '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-sm" style="border-color:var(--accent);color:var(--accent-text);background:var(--accent-soft)" data-act="edit-paper-partial" data-id="' + KT.esc(att.id) + '">' + I.edit(13) + ' 解答マークを部分修正</button>' +
        '<button type="button" class="btn btn-sm" data-act="open-meta-modal">' + I.fileText(13) + ' 情報編集</button>' +
        '<button type="button" class="btn btn-sm" data-act="retry-attempt" data-id="' + KT.esc(att.id) + '">' + I.play(13) + ' もう一度</button>' +
        '<button type="button" class="btn btn-sm" data-act="retry-paper" data-id="' + KT.esc(att.id) + '">新規紙記録</button>' +
      '</div>' +
    '</div>';

    html += '<div class="grid-4">';
    if (att.isExtended) {
      html += '<div style="padding:12px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border)">' +
        '<div class="muted" style="font-size:11.5px;font-weight:700">定時得点（時間内実力）</div>' +
        '<div class="tnum" style="font-size:26px;font-weight:800;margin-top:2px">' + dispTimed + '<span class="muted" style="font-size:14px"> / ' + dispMax + '</span></div>' +
        '<div class="sub tnum" style="font-size:12px">得点率 ' + timedRate + '%</div></div>';
      html += '<div style="padding:12px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent)">' +
        '<div style="font-size:11.5px;font-weight:700;color:var(--accent-text)">延長後得点（最終）</div>' +
        '<div class="tnum" style="font-size:26px;font-weight:800;margin-top:2px;color:var(--accent-text)">' + dispScore + '<span style="font-size:14px;opacity:0.75"> / ' + dispMax + '</span></div>' +
        '<div class="tnum" style="font-size:12px;font-weight:700;color:' + (diffPt >= 0 ? 'var(--ok)' : 'var(--danger)') + '">' + (diffPt >= 0 ? '+' : '') + diffPt + '点（延長 +' + KT.formatSec(att.extendedSec) + '）</div></div>';
    } else {
      html += '<div style="padding:12px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent)">' +
        '<div style="font-size:11.5px;font-weight:700;color:var(--accent-text)">総得点</div>' +
        '<div class="tnum" style="font-size:28px;font-weight:800;margin-top:2px;color:var(--accent-text)">' + dispScore + '<span style="font-size:14px;opacity:0.75"> / ' + dispMax + '</span></div>' +
        '<div class="tnum" style="font-size:12px;color:var(--accent-text)">得点率 ' + rate + '%</div></div>';
      html += '<div style="padding:12px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border)">' +
        '<div class="muted" style="font-size:11.5px;font-weight:700">設問正答（採点単位）</div>' +
        '<div class="tnum" style="font-size:24px;font-weight:800;margin-top:2px">' + ev.correctQuestions + '<span class="muted" style="font-size:14px"> / ' + ev.totalQuestions + '</span></div>' +
        '<div class="sub tnum" style="font-size:12px">正答率 ' + qRate + '%' + (ev.partialQuestions ? '（部分点 ' + ev.partialQuestions + '問）' : '') + '</div></div>';
    }

    html += '<div style="padding:12px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border)">' +
      '<div class="muted" style="font-size:11.5px;font-weight:700">マーク正答（全欄）</div>' +
      '<div class="tnum" style="font-size:24px;font-weight:800;margin-top:2px">' + ev.correctMarks + '<span class="muted" style="font-size:14px"> / ' + ev.totalMarks + '</span></div>' +
      '<div class="sub tnum" style="font-size:12px">マーク正答率 ' + mRate + '%</div></div>';

    if (att.isExtended && att.timedAnswers) {
      const es = ev.extSummary;
      html += '<div style="padding:12px;border-radius:8px;background:var(--warn-bg);border:1px solid var(--warn-border)">' +
        '<div style="font-size:11.5px;font-weight:700;color:var(--warn)">延長での変更内訳</div>' +
        '<div class="tnum" style="font-size:13.5px;font-weight:700;margin-top:4px">追加 ' + es.addedCount + ' ／ 変更 ' + es.changedCount + ' 欄</div>' +
        '<div class="tnum" style="font-size:12px;margin-top:2px"><span style="color:var(--ok)">改善 +' + es.gainedPoints + '点</span> ／ <span style="color:var(--danger)">裏目 -' + es.lostPoints + '点</span></div></div>';
    } else {
      html += '<div style="padding:12px;border-radius:8px;background:var(--purple-soft);border:1px solid rgba(124,58,237,0.3)">' +
        '<div style="font-size:11.5px;font-weight:700;color:var(--purple)">まぐれ正解（自信なし）</div>' +
        '<div class="tnum" style="font-size:24px;font-weight:800;margin-top:2px;color:var(--purple)">' + ev.unsureCorrectCount + '<span style="font-size:13px;opacity:0.8"> 欄</span></div>' +
        '<div class="sub" style="font-size:11.5px">要復習チェック対象</div></div>';
    }
    html += '</div>';

    html += '<div class="mt-4" style="overflow-x:auto"><table class="data-table"><thead><tr>' +
      '<th>大問・中問・分野</th>' + (att.isExtended && att.timedAnswers ? '<th>定時→最終</th>' : '<th>得点 / 配点</th>') +
      '<th>得点率</th><th>設問</th><th>マーク</th><th>ラップ時間</th></tr></thead><tbody>';
    ev.sectionStats.forEach(s => {
      const sRate = s.maxScore ? Math.round((s.score / s.maxScore) * 100) : 0;
      const barCol = sRate >= 80 ? 'var(--ok)' : (sRate >= 60 ? 'var(--accent)' : 'var(--danger)');
      html += '<tr>' +
        '<td><strong>' + KT.esc(s.title) + '</strong>' + (s.field ? ' <span class="badge">' + KT.esc(s.field) + '</span>' : '') + '</td>' +
        '<td class="tnum">' + (att.isExtended && att.timedAnswers ? (s.timedScore + ' → <strong>' + s.score + '</strong> / ' + s.maxScore) : ('<strong>' + s.score + '</strong> / ' + s.maxScore)) + '</td>' +
        '<td class="tnum" style="min-width:120px"><div class="flex"><div style="flex:1;height:6px;background:var(--surface-3);border-radius:99px;overflow:hidden"><div style="width:' + sRate + '%;height:100%;background:' + barCol + '"></div></div><span style="width:36px;text-align:right;font-weight:700">' + sRate + '%</span></div></td>' +
        '<td class="tnum">' + s.correctQs + '/' + s.qCount + '</td>' +
        '<td class="tnum">' + s.correctMarks + '/' + s.markCount + '</td>' +
        '<td class="tnum sub">' + (s.lapSec ? KT.formatSec(s.lapSec) : '—') + '</td>' +
      '</tr>';
    });
    html += '</tbody></table></div></section>';

    html += '<section class="card"><div class="card-head"><h3 class="card-title">設問別詳細・誤答原因タグ</h3><div class="chip-row">' +
      '<button type="button" class="chip ' + (st.reviewFilter === 'all' ? 'on' : '') + '" data-act="rev-filter" data-val="all">すべて</button>' +
      '<button type="button" class="chip ' + (st.reviewFilter === 'wrong' ? 'on' : '') + '" data-act="rev-filter" data-val="wrong">誤答・部分点</button>' +
      (att.isExtended && att.timedAnswers ? '<button type="button" class="chip ' + (st.reviewFilter === 'ext' ? 'on' : '') + '" data-act="rev-filter" data-val="ext">延長変更分</button>' : '') +
      '<button type="button" class="chip ' + (st.reviewFilter === 'unsure' ? 'on' : '') + '" data-act="rev-filter" data-val="unsure">自信なし正解</button>' +
      '<button type="button" class="chip ' + (st.reviewFilter === 'flagged' ? 'on' : '') + '" data-act="rev-filter" data-val="flagged">フラグ付き</button>' +
    '</div></div>';

    const filtered = ev.detailRows.filter(r => {
      if (st.reviewFilter === 'wrong') return r.hasKey && (r.qStatus === 'wrong' || r.qStatus === 'partial');
      if (st.reviewFilter === 'ext') return Boolean(r.extStatus);
      if (st.reviewFilter === 'unsure') return r.flagLevel === 2 && r.isCorrect;
      if (st.reviewFilter === 'flagged') return r.flagLevel > 0;
      return true;
    });

    html += '<div style="overflow-x:auto"><table class="data-table"><thead><tr>' +
      '<th>大問・中問</th><th>問番</th><th>解答</th><th>正答</th><th>判定</th><th>得点/配点</th><th>備考・延長</th><th>誤答原因タグ</th></tr></thead><tbody>';

    filtered.forEach(r => {
      let judge = '<span class="badge">未設定</span>';
      if (r.qStatus === 'all_correct') judge = '<span class="badge badge-ok">全員正答</span>';
      else if (r.qStatus === 'full' || (r.hasKey && r.isCorrect)) judge = '<span class="badge badge-ok">正答</span>';
      else if (r.qStatus === 'partial') judge = '<span class="badge badge-warn">部分点</span>';
      else if (r.hasKey) judge = '<span class="badge badge-danger">誤答</span>';

      let ansCell = '<strong class="tnum">' + KT.esc(r.userAns || '—') + '</strong>';
      if (att.isExtended && att.timedAnswers && r.extStatus) ansCell = '<span class="muted tnum">' + KT.esc(r.timedAns || '—') + '</span> → <strong class="tnum">' + KT.esc(r.userAns || '—') + '</strong>';

      let meta = '';
      if (r.ruleNote) meta += '<span class="badge badge-accent">' + KT.esc(r.ruleNote) + '</span> ';
      if (r.flagLevel === 1) meta += '<span class="badge badge-warn">保留</span> ';
      if (r.flagLevel === 2) meta += '<span class="badge badge-purple">自信なし</span> ';
      if (r.extStatus === 'added') meta += '<span class="badge badge-accent">延長追加</span> ';
      if (r.extStatus === 'changed') meta += '<span class="badge badge-warn">延長変更</span> ';
      if (r.extEffect === 'helped') meta += '<span class="badge badge-ok">改善</span>';
      if (r.extEffect === 'hurt') meta += '<span class="badge badge-danger">裏目</span>';

      let tagsHtml = '<span class="muted" style="font-size:11.5px">—</span>';
      if (!r.isCorrect || r.qStatus === 'partial' || r.flagLevel === 2 || r.missTag) {
        tagsHtml = '<div class="chip-row" style="gap:4px">' + KT.MISS_TAGS.map(t =>
          '<button type="button" class="miss-tag-btn ' + (r.missTag === t.id ? 'on' : '') + '" data-act="toggle-miss-tag" data-mid="' + KT.esc(r.markId) + '" data-tag="' + t.id + '">' + KT.esc(t.label) + '</button>'
        ).join('') + '</div>';
      }

      html += '<tr>' +
        '<td class="sub" style="white-space:nowrap">' + KT.esc(r.sectionTitle) + '</td>' +
        '<td class="tnum"><strong>' + KT.esc(r.markNo) + '</strong>' + (r.groupSize > 1 && r.isGroupHead ? ' <span class="badge">完答' + r.groupSize + '</span>' : '') + '</td>' +
        '<td>' + ansCell + '</td>' +
        '<td class="tnum"><strong>' + KT.esc(r.correctAns || '—') + '</strong></td>' +
        '<td>' + judge + '</td>' +
        '<td class="tnum">' + (r.isGroupHead ? ('<strong>' + r.qEarned + '</strong>/' + r.qMax) : '<span class="muted">〃</span>') + '</td>' +
        '<td>' + (meta || '<span class="muted">—</span>') + '</td>' +
        '<td>' + tagsHtml + '</td>' +
      '</tr>';
    });

    if (filtered.length === 0) html += '<tr><td colspan="8" style="text-align:center;padding:24px" class="muted">該当する設問はありません</td></tr>';
    html += '</tbody></table></div></section>';
    return html;
  };

  // =========================================================
  // 3. Fast OMR Answer & Adjacent Points Editor + Side Dock Renderer
  // =========================================================
  KT.renderFastEditor = function(att) {
    const st = KT.state, I = KT.ICONS, ex = att.examSnapshot;
    KT.ensureSheetColumns(ex);

    let currentSum = 0, missingAnsCount = 0;
    ex.sections.forEach(sec => {
      if (sec.required === false && att.selectedOptionalSecs && !att.selectedOptionalSecs.includes(sec.no)) return;
      sec.questions.forEach(q => {
        currentSum += Number(q.points) || 0;
        if (!q.allCorrect) q.marks.forEach(m => { if (!String(m.answer || '').trim()) missingAnsCount++; });
      });
    });
    const targetMax = Number(ex.maxScore) || 100;
    const diffMax = currentSum - targetMax;
    const checkerCls = diffMax === 0 ? 'exact' : 'diff';
    const checkerNote = diffMax === 0 ? '満点一致' : ((diffMax > 0 ? '+' : '') + diffMax + '点');

    let html = '<div class="paint-bar"><div class="flex-between" style="gap:8px;flex-wrap:wrap"><div class="flex" style="flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm ' + (st.editorSubMode === 'answer' ? 'btn-primary' : '') + '" data-act="ed-submode" data-mode="answer">' + I.grid(14) + ' 正答入力</button>' +
      '<button type="button" class="btn btn-sm ' + (st.editorSubMode === 'points' ? 'btn-primary' : '') + '" data-act="ed-submode" data-mode="points">' + I.sliders(14) + ' 配点・完答・ルール</button>' +
      '<span class="score-checker tnum ' + checkerCls + '">合計 ' + currentSum + ' / ' + targetMax + '点（' + checkerNote + '）</span>' +
      (missingAnsCount > 0 ? '<button type="button" class="btn btn-warn btn-xs tnum" data-act="ed-jump-missing">未入力 ' + missingAnsCount + '欄へ</button>' : '<span class="badge badge-ok">全正答入力済</span>') +
    '</div><div class="flex" style="flex-wrap:wrap">' +
      (st.editorSubMode === 'answer'
        ? '<button type="button" class="btn btn-sm ' + (st.settings.useFixedKeyboard !== false ? 'btn-primary' : '') + '" data-act="toggle-fixed-kb">' + I.keyboard(14) + ' 固定KB</button>'
        : '') +
      '<label class="btn btn-sm" style="cursor:pointer;border-color:var(--accent);color:var(--accent-text);background:var(--accent-soft)" title="複数ページ選択可・大問/中問(A/B)ごと自動抽出">' +
        I.camera(14) + ' AI画像読取<input type="file" accept="image/*" multiple data-change="ai-scan-answers" style="display:none"></label>' +
      '<button type="button" class="btn btn-primary btn-sm" data-act="ed-save-recalc">' + I.save(14) + ' 採点反映＆保存</button>' +
    '</div></div>';

    if (st.editorSubMode === 'answer') {
      html += '<div class="flex-between" style="padding-top:6px;border-top:1px solid var(--border);gap:8px;flex-wrap:wrap">' +
        '<div class="flex" style="flex-wrap:wrap">' +
          '<button type="button" class="chip ' + (KT.editorUI.multiAns ? 'on' : '') + '" data-act="ed-toggle-multi">複数正解（1|3等）</button>' +
          '<button type="button" class="chip ' + (KT.editorUI.compoundMode ? 'on' : '') + '" data-act="ed-kb-compound-toggle">合同(Enter確定)</button>' +
          '<span class="muted" style="font-size:11.5px">PCキー（0-9,-,a-f,↑↓,Enter）＆右サイド固定KB対応</span>' +
        '</div>' +
        '<div class="flex" style="flex-wrap:wrap"><span class="muted" style="font-size:11.5px;font-weight:700">列:</span>' +
        ['gen10', 'math11', 'math12', 'math15', 'info14', 'info16'].map(k =>
          '<button type="button" class="btn btn-xs" data-act="ed-col-preset" data-key="' + k + '">' + KT.esc(KT.COL_PRESETS[k].label.split(' ')[0]) + '</button>'
        ).join('') + '</div></div>';
    } else {
      const pMode = KT.editorUI.pointMode;
      html += '<div class="flex-between" style="padding-top:6px;border-top:1px solid var(--border);gap:8px;flex-wrap:wrap">' +
        '<div class="flex" style="flex-wrap:wrap"><span class="muted" style="font-size:12px;font-weight:700">一括基礎点:</span>' +
        [1, 2, 3, 4, 5, 6].map(n => '<button type="button" class="btn btn-xs tnum" data-act="ed-bulk-pt" data-pt="' + n + '">全問' + n + '点</button>').join('') + '</div>' +
        '<div class="flex" style="flex-wrap:wrap">' +
          '<button type="button" class="chip ' + (pMode === 'numpad' ? 'on' : '') + '" data-act="ed-pt-mode" data-mode="numpad">サイドテンキー入力</button>' +
          '<button type="button" class="chip ' + (pMode === 'paint' ? 'on' : '') + '" data-act="ed-pt-mode" data-mode="paint">ペイント塗り替え</button>' +
          (pMode === 'paint' ? '<span class="muted" style="font-size:12px;margin-left:4px">塗る点数:</span>' + [1,2,3,4,5,6,7,8,10].map(n => '<button type="button" class="chip tnum ' + (st.paintPoints === n ? 'on' : '') + '" data-act="ed-paint-val" data-pt="' + n + '">' + n + '</button>').join('') : '') +
        '</div></div>';
    }
    html += '</div>';

    if (ex.sections.length > 1) {
      if (KT.editorUI.activeSecIdx >= ex.sections.length) KT.editorUI.activeSecIdx = 0;
      html += '<div class="sec-tabs">' + ex.sections.map((sec, idx) =>
        '<button type="button" class="sec-tab ' + (idx === KT.editorUI.activeSecIdx ? 'active' : '') + '" data-act="ed-sec-tab" data-idx="' + idx + '">' + KT.esc(sec.title) + '</button>'
      ).join('') + '</div>';
    } else KT.editorUI.activeSecIdx = 0;

    const sec = ex.sections[KT.editorUI.activeSecIdx] || ex.sections[0];
    if (!sec) return html;

    if (st.editorSubMode === 'answer') {
      const flat = getFlatMarksInSection(sec);
      if (flat.length && !flat.some(x => x.m.id === KT.editorUI.activeMarkId)) {
        KT.editorUI.activeMarkId = flat[0].m.id;
      }

      html += '<div class="omr-wrap"><div class="omr-scroll"><table class="omr-table"><thead><tr><th class="col-qno">問</th>' +
        ex.sheetCols.map(c => '<th class="tnum">' + KT.esc(c) + '</th>').join('') +
        '<th style="width:76px;min-width:76px">あなたの答</th><th style="width:74px;min-width:74px">ルール</th><th class="col-spacer"></th></tr></thead><tbody>';

      let rowNum = 0;
      sec.questions.forEach((q, qIdx) => q.marks.forEach((m, mIdx) => {
        rowNum++;
        const ansList = String(m.answer || '').split('|').map(x => x.trim()).filter(Boolean);
        const uVal = att.answers[m.id] || '';
        const isMissing = !q.allCorrect && ansList.length === 0;
        const inComp = KT.editorUI.compoundMode && (KT.editorUI.compoundIds || []).includes(m.id);
        const cls = ['omr-row', rowNum % 5 === 0 ? 'anchor-5' : '', KT.editorUI.activeMarkId === m.id ? 'active-row' : ''].filter(Boolean).join(' ');

        html += '<tr class="' + cls + '" data-ed-row="' + KT.esc(m.id) + '" style="' + (inComp ? 'background:var(--purple-soft)' : '') + '">' +
          '<td class="omr-qno tnum" data-act="ed-focus-mark" data-mid="' + KT.esc(m.id) + '" style="cursor:pointer;' + (isMissing ? 'color:var(--danger)' : '') + '">' +
            KT.esc(m.label) + (q.marks.length > 1 && mIdx === 0 ? '<span style="font-size:9px;color:var(--accent)">●</span>' : '') + (isMissing ? '•' : '') +
          '</td>';
        ex.sheetCols.forEach(col => {
          html += '<td class="omr-cell tnum ' + (ansList.includes(col) ? 'marked' : '') + '" data-act="ed-ans-cell" data-sidx="' + KT.editorUI.activeSecIdx + '" data-qidx="' + qIdx + '" data-midx="' + mIdx + '" data-mid="' + KT.esc(m.id) + '" data-val="' + KT.esc(col) + '">' + KT.esc(col) + '</td>';
        });
        html += '<td class="tnum sub" style="font-size:12px;background:var(--surface-2)">' + KT.esc(uVal || '—') + '</td>' +
          '<td style="background:var(--surface-2)">' + (mIdx === 0 ? '<button type="button" class="btn btn-xs ' + (hasSpecialRule(q) ? 'btn-warn' : '') + '" data-act="open-rule-modal" data-sidx="' + KT.editorUI.activeSecIdx + '" data-qidx="' + qIdx + '">' + (q.allCorrect ? '全員正答' : (hasSpecialRule(q) ? '詳細済' : '詳細')) + '</button>' : '') + '</td>' +
          '<td class="omr-spacer"></td></tr>';
      }));
      html += '</tbody></table></div></div>';
    } else {
      // Points Mode: 問番と配点ボタンを隣接配置（入力間違い防止）
      const nt = ensureValidNumpadTarget(att);
      html += '<div class="card" style="padding:0;overflow:hidden"><div style="overflow-x:auto"><table class="data-table"><thead><tr>' +
        '<th style="width:110px">問番</th><th style="width:96px">配点</th><th style="width:100px">正答</th><th>完答連結・詳細ルール</th></tr></thead><tbody>';

      sec.questions.forEach((q, qIdx) => {
        const labels = q.marks.map(m => m.label).join('・');
        const answers = q.allCorrect ? '全員正答' : q.marks.map(m => m.answer || '—').join(' ');
        const isSel = nt && nt.secIdx === KT.editorUI.activeSecIdx && nt.qIdx === qIdx;

        html += '<tr data-pt-row="' + KT.editorUI.activeSecIdx + '_' + qIdx + '" style="' + (isSel ? 'background:var(--accent-soft)' : '') + '">' +
          '<td class="tnum" style="white-space:nowrap"><strong>' + KT.esc(labels) + '</strong>' + (q.marks.length > 1 ? ' <span class="badge badge-accent">完' + q.marks.length + '</span>' : '') + '</td>' +
          '<td><button type="button" class="pt-cell-btn tnum ' + (isSel ? 'active' : '') + '" data-act="ed-pt-tap" data-sidx="' + KT.editorUI.activeSecIdx + '" data-qidx="' + qIdx + '">' + (Number(q.points) || 0) + '点</button></td>' +
          '<td class="tnum sub">' + KT.esc(answers) + '</td>' +
          '<td><div class="flex" style="flex-wrap:wrap;gap:5px">' +
            (qIdx > 0 ? '<button type="button" class="btn btn-xs" data-act="ed-group-prev" data-sidx="' + KT.editorUI.activeSecIdx + '" data-qidx="' + qIdx + '">' + I.link(12) + ' 上と連結</button>' : '') +
            (q.marks.length > 1 ? '<button type="button" class="btn btn-xs" data-act="ed-ungroup" data-sidx="' + KT.editorUI.activeSecIdx + '" data-qidx="' + qIdx + '">解除</button>' : '') +
            '<button type="button" class="btn btn-xs ' + (hasSpecialRule(q) ? 'btn-warn' : '') + '" data-act="open-rule-modal" data-sidx="' + KT.editorUI.activeSecIdx + '" data-qidx="' + qIdx + '">詳細ルール' + (q.allCorrect ? '（全員正答）' : '') + '</button>' +
          '</div></td></tr>';
      });
      html += '</tbody></table></div></div>';
    }
    return html;
  };

  /**
   * 独立伸縮サイドバー（正答入力用 固定マークKB / 配点入力用 1桁自動送りテンキー）
   */
  KT.renderReviewSideDock = function() {
    const st = KT.state, I = KT.ICONS, att = getActiveAttempt();
    if (!att || st.view !== 'review' || st.reviewTab !== 'editor') return '';
    const ex = att.examSnapshot;
    const collapsed = st.settings.sideDockOpen === false;
    const sec = ex.sections[KT.editorUI.activeSecIdx] || ex.sections[0];

    if (st.editorSubMode === 'points') {
      const nt = ensureValidNumpadTarget(att);
      const tq = nt && ex.sections[nt.secIdx] && ex.sections[nt.secIdx].questions[nt.qIdx];
      const tLabel = tq ? tq.marks.map(m => m.label).join('・') : '—';
      const oneDigit = st.settings.oneDigitNumpad !== false;

      return (
        '<aside class="kt-side-dock ' + (collapsed ? 'collapsed' : '') + '">' +
          '<div class="kt-side-dock-head">' +
            '<button type="button" class="btn btn-ghost btn-xs" data-act="dock-toggle" title="サイドバー開閉">' +
              (collapsed ? I.chevronLeft(15) : I.chevronRight(15)) +
            '</button>' +
            (!collapsed ? '<strong style="font-size:12.5px">配点テンキー</strong>' : '') +
            (!collapsed ? '<button type="button" class="btn btn-ghost btn-xs tnum" data-act="dock-resize" title="幅切替">幅:' + (st.sideDockWidth || 296) + '</button>' : '') +
          '</div>' +
          '<div class="kt-side-dock-body">' +
            '<div class="kt-dock-status flex-between">' +
              '<div><span class="muted">' + KT.esc(sec ? sec.title : '') + '</span> <strong class="tnum" style="font-size:15px">問' + KT.esc(tLabel) + '</strong></div>' +
              '<span class="badge badge-accent tnum" style="font-size:15px;padding:3px 9px">' + KT.esc(nt && nt.buf !== '' ? nt.buf : String(tq ? tq.points : 0)) + ' 点</span>' +
            '</div>' +

            '<div class="flex-between" style="font-size:11.5px">' +
              '<span class="muted">1桁タップで自動次送り</span>' +
              '<button type="button" class="chip ' + (oneDigit ? 'on' : '') + '" data-act="toggle-one-digit">' + (oneDigit ? '1桁自動ON' : '2桁モード') + '</button>' +
            '</div>' +

            '<div class="kt-kb-grid cols-3">' +
              ['7','8','9','4','5','6','1','2','3'].map(k =>
                '<button type="button" class="kt-kb-key tnum" data-act="numpad-key" data-k="' + k + '">' + k + '</button>'
              ).join('') +
              '<button type="button" class="kt-kb-key tnum" data-act="numpad-key" data-k="0">0</button>' +
              '<button type="button" class="kt-kb-key" style="font-size:13px" data-act="numpad-key" data-k="C">0点</button>' +
              '<button type="button" class="kt-kb-key" style="font-size:13px" data-act="numpad-key" data-k="←">←消</button>' +
            '</div>' +

            '<div class="grid-2" style="gap:6px">' +
              '<button type="button" class="kt-kb-key accent-soft" data-act="numpad-prev" title="Shift+Tabでも戻れます">← 1つ戻る</button>' +
              '<button type="button" class="kt-kb-key primary" data-act="numpad-next">次へ →</button>' +
            '</div>' +
            '<div class="muted" style="font-size:11px;line-height:1.45">PCでは <code>0-9</code> で入力、<code>Shift+Tab</code> / <code>↑</code> で1つ戻ります。10点以上を入れる時は「2桁モード」へ切替えてください。</div>' +
          '</div>' +
        '</aside>'
      );
    }

    // Answer Mode: Fixed Mark Keyboard + Section Split Lane + Compound Enter
    const flat = getFlatMarksInSection(sec);
    const curItem = flat.find(x => x.m.id === KT.editorUI.activeMarkId) || flat[0];
    if (curItem) KT.editorUI.activeMarkId = curItem.m.id;
    const curAns = curItem ? String(curItem.m.answer || '') : '';
    const ansList = curAns.split('|').map(x => x.trim()).filter(Boolean);
    const compCnt = (KT.editorUI.compoundIds || []).length;

    return (
      '<aside class="kt-side-dock ' + (collapsed ? 'collapsed' : '') + '">' +
        '<div class="kt-side-dock-head">' +
          '<button type="button" class="btn btn-ghost btn-xs" data-act="dock-toggle" title="サイドバー開閉">' +
            (collapsed ? I.chevronLeft(15) : I.chevronRight(15)) +
          '</button>' +
          (!collapsed ? '<strong style="font-size:12.5px">正答 固定キーボード</strong>' : '') +
          (!collapsed ? '<button type="button" class="btn btn-ghost btn-xs tnum" data-act="dock-resize" title="幅切替">幅:' + (st.sideDockWidth || 296) + '</button>' : '') +
        '</div>' +
        '<div class="kt-side-dock-body">' +
          '<div class="kt-dock-status flex-between">' +
            '<div><span class="muted">' + KT.esc(sec ? sec.title : '') + '</span> <strong class="tnum" style="font-size:15px">問' + KT.esc(curItem ? curItem.m.label : '—') + '</strong></div>' +
            '<span class="badge badge-accent tnum" style="font-size:14px">' + KT.esc(curAns || '未') + '</span>' +
          '</div>' +

          '<div class="kt-kb-grid">' +
            ex.sheetCols.map(c =>
              '<button type="button" class="kt-kb-key tnum ' + (ansList.includes(c) ? 'active' : '') + '" data-act="ed-kb-val" data-val="' + KT.esc(c) + '">' + KT.esc(c) + '</button>'
            ).join('') +
          '</div>' +

          '<div class="kt-kb-grid">' +
            '<button type="button" class="kt-kb-key accent-soft" data-act="ed-kb-prev">← 戻る</button>' +
            '<button type="button" class="kt-kb-key accent-soft" data-act="ed-kb-next">次へ →</button>' +
            '<button type="button" class="kt-kb-key ' + (KT.editorUI.multiAns ? 'active' : '') + '" style="font-size:11.5px" data-act="ed-toggle-multi">複数解</button>' +
            '<button type="button" class="kt-kb-key" style="font-size:12px" data-act="ed-kb-clear">消去</button>' +
          '</div>' +

          // Fixed Section Split Lane
          '<div style="padding-top:6px;border-top:1px solid var(--border)">' +
            '<div class="muted" style="font-size:11px;margin-bottom:5px;font-weight:700">この位置からセクション区切り</div>' +
            '<div class="grid-2" style="gap:6px">' +
              '<button type="button" class="kt-kb-key warn-soft" data-act="ed-kb-split" data-mode="major">' + I.scissors(13) + ' 大問区切り</button>' +
              '<button type="button" class="kt-kb-key purple-soft" data-act="ed-kb-split" data-mode="sub">' + I.scissors(13) + ' 中問(A/B)</button>' +
            '</div>' +
          '</div>' +

          // Compound (合同・完答) Enter Commit Lane
          '<div style="padding-top:6px;border-top:1px solid var(--border)">' +
            '<div class="flex-between" style="margin-bottom:6px">' +
              '<span style="font-size:11.5px;font-weight:700">合同(完答) Enter確定</span>' +
              '<button type="button" class="chip ' + (KT.editorUI.compoundMode ? 'on' : '') + '" data-act="ed-kb-compound-toggle">' + (KT.editorUI.compoundMode ? 'ON' : 'OFF') + '</button>' +
            '</div>' +
            (KT.editorUI.compoundMode
              ? '<button type="button" class="kt-kb-key primary" style="width:100%" data-act="ed-kb-compound-commit">Enter：ここまでの ' + compCnt + '欄を1問で確定</button>'
              : '<div class="muted" style="font-size:11px">数学などの複数桁マークを1問（完答）としてEnterで区切れます</div>') +
          '</div>' +
        '</div>' +
      '</aside>'
    );
  };

  // =========================================================
  // 4. Attempt Metadata Edit Modal (with 講習 / 突破S / Suggestions / Wildcard)
  // =========================================================
  KT.openMetaEditModal = function() {
    const att = getActiveAttempt(); if (!att) return;
    const I = KT.ICONS;
    const elapsedMin = Math.round((Number(att.elapsedSec) || 0) / 60);
    const extendedMin = Math.round((Number(att.extendedSec) || 0) / 60);
    const knownSub = KT.SUBJECTS.some(s => s.id === att.subjectId);
    const suggestions = KT.getMaterialSuggestions(att.materialName);

    const body = (
      '<div style="display:flex;flex-direction:column;gap:12px">' +
        '<div class="grid-2">' +
          '<div><label class="field-label">科目（マスタ選択）</label>' +
            '<select id="metaSubSelect" class="select" data-change="meta-sub-select">' +
              KT.SUBJECTS.map(s => '<option value="' + s.id + '" ' + ((knownSub ? att.subjectId : 'custom') === s.id ? 'selected' : '') + '>' + KT.esc(s.name) + '</option>').join('') +
            '</select></div>' +
          '<div><label class="field-label">表示科目名（自由修正可）</label>' +
            '<input id="metaSubject" class="input" value="' + KT.esc(att.subject || '') + '" placeholder="例：数学ⅠA / 英R"></div>' +
        '</div>' +

        '<div><label class="field-label">問題集・教材名（過去ログ候補から選択可）</label>' +
          '<input id="metaMaterial" class="input" value="' + KT.esc(att.materialName || '') + '" placeholder="例：共テ 黒本 / 突破S">' +
          '<div class="suggest-bar">' +
            suggestions.map(it =>
              '<button type="button" class="suggest-chip" data-act="meta-mat-chip" data-val="' + KT.esc(it.name) + '">' + KT.esc(it.name) + '</button>'
            ).join('') +
          '</div></div>' +

        '<div><div class="flex-between"><label class="field-label">演習タイトル（空欄またはボタンでワイルドカード自動生成）</label>' +
          '<button type="button" class="btn btn-xs" data-act="meta-regen-title">ワイルドカード再生成</button></div>' +
          '<input id="metaTitle" class="input" value="' + KT.esc(att.title || '') + '" placeholder="空欄ならワイルドカードで自動命名"></div>' +

        '<div class="grid-4">' +
          '<div><label class="field-label">区分</label>' +
            '<select id="metaExamType" class="select">' +
              KT.EXAM_TYPES.map(v => '<option value="' + KT.esc(v) + '" ' + (att.examType === v ? 'selected' : '') + '>' + KT.esc(v) + '</option>').join('') +
            '</select></div>' +
          '<div><label class="field-label">年度</label>' +
            '<input id="metaYear" class="input tnum" type="number" min="1990" max="2040" value="' + KT.esc(att.year || new Date().getFullYear()) + '"></div>' +
          '<div><label class="field-label">回次・講数</label>' +
            '<input id="metaSession" class="input" value="' + KT.esc(att.session || '') + '" placeholder="数字で固定単位自動付与"></div>' +
          '<div><label class="field-label">入力方式</label>' +
            '<select id="metaInputMode" class="select">' +
              '<option value="online" ' + (att.inputMode !== 'paper' ? 'selected' : '') + '>オンライン</option>' +
              '<option value="paper" ' + (att.inputMode === 'paper' ? 'selected' : '') + '>紙演習</option>' +
            '</select></div>' +
        '</div>' +

        '<div class="grid-4">' +
          '<div style="grid-column:span 2"><label class="field-label">実施日時</label>' +
            '<input id="metaDate" class="input tnum" type="datetime-local" value="' + KT.esc(KT.toDatetimeLocal(att.date)) + '"></div>' +
          '<div><label class="field-label">所要時間（分）</label>' +
            '<input id="metaElapsedMin" class="input tnum" type="number" min="0" max="300" value="' + elapsedMin + '"></div>' +
          '<div><label class="field-label">延長（分）</label>' +
            '<input id="metaExtendedMin" class="input tnum" type="number" min="0" max="180" value="' + extendedMin + '"></div>' +
        '</div>' +

        '<div><label class="field-label">満点（基準点）</label>' +
          '<input id="metaMaxScore" class="input tnum" style="max-width:160px" type="number" min="10" max="500" value="' + KT.esc(att.maxScore || 100) + '"></div>' +
      '</div>'
    );

    KT.openModal(
      '<div class="modal-backdrop" data-act="close-modal-bg">' +
        '<div class="modal-box" style="max-width:620px">' +
          '<div class="modal-head"><h3 class="card-title">' + I.fileText(16) + ' 演習情報の編集</h3>' +
            '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + I.x(16) + '</button></div>' +
          '<div class="modal-body">' + body + '</div>' +
          '<div class="modal-foot">' +
            '<button type="button" class="btn" data-act="close-modal">キャンセル</button>' +
            '<button type="button" class="btn btn-primary" data-act="save-meta-modal">' + I.save(14) + ' 変更を保存</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  };

  // =========================================================
  // 5. Special Scoring Rule Modal
  // =========================================================
  KT.openRuleModal = function(secIdx, qIdx) {
    const att = getActiveAttempt(); if (!att) return;
    const ex = att.examSnapshot;
    const q = ex.sections[secIdx] && ex.sections[secIdx].questions[qIdx]; if (!q) return;
    KT.editorUI.ruleTarget = { secIdx, qIdx };

    const allMarks = KT.getAllMarksFlat(ex);
    const labelStr = q.marks.map(m => m.label).join('・');
    const linkedStr = (q.linkedRules || []).map(r => {
      const ref = allMarks.find(x => x.id === r.whenMarkId);
      return (ref ? ref.label : r.whenMarkId) + ':' + r.whenVal + '=' + r.answer;
    }).join(', ');
    const matchStr = q.matchTable ? Object.entries(q.matchTable).map(([k, v]) => k + '=' + v).join(', ') : '';
    const partialStr = q.partialMap ? Object.entries(q.partialMap).map(([k, v]) => k + '=' + v).join(', ') : '';

    const body = (
      '<div style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="switch-row" style="padding:10px 12px;border-radius:8px;background:var(--ok-soft);border:1px solid var(--border)">' +
          '<div class="switch-meta"><strong>全員正答（解答不能・出題ミス等）</strong><span>ONにすると解答内容に関係なく満点扱い</span></div>' +
          '<label class="sw"><input id="ruleAllCorrect" type="checkbox" ' + (q.allCorrect ? 'checked' : '') + '><span class="sw-track"></span></label>' +
        '</div>' +
        '<div class="switch-row">' +
          '<div class="switch-meta"><strong>順不同（複数マーク問）</strong><span>' + q.marks.length + 'マークの順序を問わず正誤判定</span></div>' +
          '<label class="sw"><input id="ruleUnordered" type="checkbox" ' + (q.unordered ? 'checked' : '') + '><span class="sw-track"></span></label>' +
        '</div>' +
        '<div><label class="field-label">順不同・一致数別の部分点テーブル（任意）</label>' +
          '<input id="ruleMatchTable" class="input tnum" value="' + KT.esc(matchStr) + '" placeholder="例：2=4, 1=2">' +
          '<span class="muted" style="font-size:11.5px">※同じ選択肢の重複マークは1個一致として水増し防止されます</span></div>' +
        '<div><label class="field-label">条件付き連動正答</label>' +
          '<input id="ruleLinked" class="input tnum" value="' + KT.esc(linkedStr) + '" placeholder="例：1:3=4, 1:5=3">' +
          '<span class="muted" style="font-size:11.5px">書式：<code>参照問番:選択値=正答</code> をカンマ区切り</span></div>' +
        '<div><label class="field-label">別解・準正答の部分点マップ（任意）</label>' +
          '<input id="rulePartialMap" class="input tnum" value="' + KT.esc(partialStr) + '" placeholder="例：4=2, 7=1"></div>' +
      '</div>'
    );

    KT.openModal(
      '<div class="modal-backdrop" data-act="close-modal-bg"><div class="modal-box" style="max-width:560px">' +
        '<div class="modal-head"><h3 class="card-title">問 ' + KT.esc(labelStr) + ' の詳細採点ルール（配点 ' + q.points + '点）</h3>' +
          '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + KT.ICONS.x(16) + '</button></div>' +
        '<div class="modal-body">' + body + '</div>' +
        '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">キャンセル</button>' +
          '<button type="button" class="btn btn-primary" data-act="save-rule-modal">ルールを適用</button></div>' +
      '</div></div>'
    );
  };

  function parseKVMap(str) {
    const out = {};
    String(str || '').split(/[,、\s]+/).forEach(tok => {
      const m = tok.match(/^([^=:]+)[=:](-?\d+(?:\.\d+)?)$/);
      if (m) out[m[1].trim()] = Number(m[2]);
    });
    return Object.keys(out).length ? out : null;
  }

  function parseLinkedRules(str, allMarks) {
    const byLabel = {};
    allMarks.forEach(m => { byLabel[String(m.label).trim()] = m.id; });
    const out = [];
    String(str || '').split(/[,、]+/).forEach(tok => {
      const m = tok.trim().match(/^([^:]+):([^=]+)=(.+)$/);
      if (m) {
        const refLbl = m[1].trim();
        out.push({ whenMarkId: byLabel[refLbl] || refLbl, whenVal: m[2].trim(), answer: m[3].trim() });
      }
    });
    return out.length ? out : null;
  }

  // =========================================================
  // 6. Post-Exam Major & Sub-Section (A/B) Split Editor
  // =========================================================
  KT.renderSplitEditor = function(att) {
    const I = KT.ICONS, ex = att.examSnapshot;
    const isSub = KT.editorUI.splitMode === 'sub';

    let html = '<section class="card"><div class="card-head" style="gap:10px;flex-wrap:wrap"><div>' +
      '<h3 class="card-title">' + I.scissors(16) + ' 大問・中問（第3問 A / B など）の後付け分割</h3>' +
      '<p class="muted" style="font-size:12px;margin:3px 0 0">モードを選んで問番の間のハサミを押すと大問または中問（A/B）で分割できます。</p></div>' +
      '<button type="button" class="btn btn-primary btn-sm" data-act="ed-save-recalc">' + I.save(14) + ' 構成を保存して再集計</button></div>';

    html += '<div class="flex" style="gap:8px;margin-bottom:14px;flex-wrap:wrap">' +
      '<span class="muted" style="font-size:12px;font-weight:700">分割モード:</span>' +
      '<button type="button" class="chip ' + (!isSub ? 'on' : '') + '" data-act="split-mode" data-mode="major">' + I.scissors(12) + ' 大問で分割（第1問→第2問）</button>' +
      '<button type="button" class="chip ' + (isSub ? 'on' : '') + '" data-act="split-mode" data-mode="sub">' + I.scissors(12) + ' 中問で分割（第3問 A→B）</button>' +
    '</div>';

    ex.sections.forEach((sec, sIdx) => {
      const secBadge = '第' + (sec.parentNo || (sIdx + 1)) + '問' + (sec.subLabel ? ' ' + sec.subLabel : '');
      html += '<div style="border:1px solid var(--border);border-radius:8px;margin-bottom:12px;overflow:hidden">' +
        '<div class="flex-between" style="padding:10px 12px;background:var(--surface-2);border-bottom:1px solid var(--border);gap:8px;flex-wrap:wrap">' +
          '<div class="flex" style="flex:1;flex-wrap:wrap">' +
            '<span class="badge ' + (sec.subLabel ? 'badge-purple' : 'badge-accent') + '">' + KT.esc(secBadge) + '</span>' +
            '<input class="input" style="max-width:210px;padding:5px 8px;font-size:13px" data-split-title="' + sIdx + '" value="' + KT.esc(sec.title) + '" placeholder="例：第3問 A">' +
            '<input class="input" style="max-width:200px;padding:5px 8px;font-size:13px" data-split-field="' + sIdx + '" value="' + KT.esc(sec.field || '') + '" placeholder="分野（例：現・古・力学）">' +
          '</div>' +
          (sIdx > 0 ? '<button type="button" class="btn btn-xs" data-act="split-merge-prev" data-sidx="' + sIdx + '">上と結合</button>' : '') +
        '</div><div style="padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">';
      sec.questions.forEach((q, qIdx) => {
        const lbl = q.marks.map(m => m.label).join('・');
        if (qIdx > 0) {
          html += '<button type="button" class="btn btn-ghost btn-xs" style="padding:2px 6px;color:' + (isSub ? 'var(--purple)' : 'var(--accent)') + '" ' +
            'data-act="split-here" data-sidx="' + sIdx + '" data-qidx="' + qIdx + '" title="問' + KT.esc(lbl) + 'から' + (isSub ? '中問(A/B)' : '大問') + '分割">' +
            I.scissors(12) + (isSub ? '<span style="font-size:10px">A/B</span>' : '') + '</button>';
        }
        html += '<span class="badge tnum">問' + KT.esc(lbl) + '</span>';
      });
      html += '</div></div>';
    });
    return html + '</section>';
  };

  // =========================================================
  // 7. Analysis View (Native SVG + Sub-Section Heatmap)
  // =========================================================
  KT.renderAnalysisView = function() {
    const st = KT.state, I = KT.ICONS;
    const all = st.attempts.filter(a => a.keyedQuestions > 0);
    if (!all.length) {
      return '<div class="card" style="text-align:center;padding:36px"><p class="muted" style="margin:0 0 12px">採点済みデータが溜まると推移グラフ・ヒートマップ・誤答分析が表示されます。</p><button type="button" class="btn btn-primary" data-act="nav" data-view="home">' + I.play(15) + ' 演習を始める</button></div>';
    }
    const subjects = Array.from(new Set(all.map(a => a.subject)));
    const filtered = (st.analysisSubject === 'all' ? all : all.filter(a => a.subject === st.analysisSubject)).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));

    let html = '<section class="card" style="padding:12px 16px"><div class="flex-between" style="gap:8px;flex-wrap:wrap"><div class="flex" style="flex-wrap:wrap">' +
      '<select class="select" style="width:200px" data-change="an-subject"><option value="all" ' + (st.analysisSubject === 'all' ? 'selected' : '') + '>全科目横断（' + all.length + '回）</option>' +
      subjects.map(s => '<option value="' + KT.esc(s) + '" ' + (st.analysisSubject === s ? 'selected' : '') + '>' + KT.esc(s) + '</option>').join('') + '</select>' +
      '<div class="chip-row"><button type="button" class="chip ' + (st.analysisMetric === 'score' ? 'on' : '') + '" data-act="an-metric" data-val="score">得点率(%)</button>' +
      '<button type="button" class="chip ' + (st.analysisMetric === 'marks' ? 'on' : '') + '" data-act="an-metric" data-val="marks">マーク率(%)</button></div></div>' +
      '<button type="button" class="chip ' + (st.analysisShowExt ? 'on' : '') + '" data-act="an-toggle-ext">定時 vs 延長</button></div></section>';

    html += '<section class="card"><div class="card-head"><h3 class="card-title">' + I.chart(16) + ' 得点率推移（実線：最終 ／ 破線：定時）</h3></div>' + renderTrendSVG(filtered, st.analysisMetric, st.analysisShowExt) + '</section>';
    html += '<section class="card"><div class="card-head"><h3 class="card-title">' + I.grid(16) + ' 大問・中問・分野別ヒートマップ</h3></div>' + renderHeatmapHTML(filtered) + '</section>';
    html += '<div class="grid-2 mt-3">' + renderMissTagSummaryCard(filtered) + renderExtAndUnsureCard(filtered) + '</div>';
    return html;
  };

  function renderTrendSVG(list, metric, showExt) {
    if (!list.length) return '<div class="muted" style="padding:16px">データなし</div>';
    const W = 720, H = 220, padL = 42, padR = 24, padT = 20, padB = 34, plotW = W - padL - padR, plotH = H - padT - padB;
    const getVal = (a, useTimed) => metric === 'marks' ? (a.totalMarks ? Math.round((a.correctMarks / a.totalMarks) * 100) : 0) : (a.maxScore ? Math.round((((useTimed && a.timedScore != null ? a.timedScore : a.score) / a.maxScore) * 100)) : 0);
    const xAt = (i) => list.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (list.length - 1);
    const yAt = (v) => padT + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;
    let grid = '';
    [0, 25, 50, 75, 100].forEach(g => {
      const y = yAt(g);
      grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--border)" stroke-width="1"/><text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="var(--text-muted)">' + g + '%</text>';
    });
    const ptsF = list.map((a, i) => xAt(i) + ',' + yAt(getVal(a, false))).join(' ');
    const ptsT = list.map((a, i) => xAt(i) + ',' + yAt(getVal(a, true))).join(' ');
    let dots = '';
    list.forEach((a, i) => {
      const x = xAt(i), vf = getVal(a, false), yf = yAt(vf);
      const lbl = (a.year ? String(a.year).slice(-2) + ' ' : '') + (KT.abbrSession(a.session) || a.subject);
      dots += '<circle cx="' + x + '" cy="' + yf + '" r="4.5" fill="var(--accent)"/><text x="' + x + '" y="' + (yf - 8) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">' + vf + '%</text>';
      if (showExt && a.isExtended && metric === 'score') dots += '<circle cx="' + x + '" cy="' + yAt(getVal(a, true)) + '" r="3.5" fill="var(--surface)" stroke="var(--warn-border)" stroke-width="2"/>';
      dots += '<text x="' + x + '" y="' + (H - 10) + '" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">' + KT.esc(lbl) + '</text>';
    });
    return '<div style="overflow-x:auto"><svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;min-width:460px;height:auto;display:block">' + grid + (showExt && metric === 'score' ? '<polyline fill="none" stroke="var(--warn-border)" stroke-width="2" stroke-dasharray="5,4" points="' + ptsT + '"/>' : '') + '<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="' + ptsF + '"/>' + dots + '</svg></div>';
  }

  function renderHeatmapHTML(list) {
    const recent = list.slice(-10), secKeys = [], keySet = new Set();
    const secKeyOf = (s) => {
      const base = s.title || ('第' + (s.parentNo || s.no) + '問' + (s.subLabel ? ' ' + s.subLabel : ''));
      return s.field ? (base + ' (' + s.field + ')') : base;
    };
    recent.forEach(a => (a.sectionStats || []).forEach(s => {
      const k = secKeyOf(s);
      if (!keySet.has(k)) { keySet.add(k); secKeys.push(k); }
    }));
    let html = '<div style="overflow-x:auto"><table class="data-table"><thead><tr><th>大問・中問・分野</th>' +
      recent.map(a => '<th class="tnum" style="text-align:center">' + KT.esc((a.year || '') + ' ' + (KT.abbrSession(a.session) || (a.title || '').slice(0, 6))) + '</th>').join('') + '<th style="text-align:center">平均</th></tr></thead><tbody>';
    secKeys.forEach(k => {
      let sum = 0, cnt = 0, cells = '';
      recent.forEach(a => {
        const s = (a.sectionStats || []).find(x => secKeyOf(x) === k);
        if (!s || !s.maxScore) cells += '<td style="text-align:center" class="muted">—</td>';
        else {
          const r = Math.round((s.score / s.maxScore) * 100); sum += r; cnt++;
          const bg = r >= 80 ? 'var(--ok-soft)' : (r >= 60 ? 'var(--accent-soft)' : 'var(--danger-soft)');
          const fg = r >= 80 ? 'var(--ok)' : (r >= 60 ? 'var(--accent-text)' : 'var(--danger)');
          cells += '<td class="tnum" style="text-align:center;font-weight:700;background:' + bg + ';color:' + fg + '">' + r + '%</td>';
        }
      });
      html += '<tr><td><strong>' + KT.esc(k) + '</strong></td>' + cells + '<td class="tnum" style="text-align:center;font-weight:800">' + (cnt ? Math.round(sum / cnt) + '%' : '—') + '</td></tr>';
    });
    return html + '</tbody></table></div>';
  }

  function renderMissTagSummaryCard(list) {
    const counts = {}, lostPts = {};
    KT.MISS_TAGS.forEach(t => { counts[t.id] = 0; lostPts[t.id] = 0; });
    list.forEach(a => {
      const ev = KT.evaluateExam(a.examSnapshot, a.answers, a.timedAnswers, a.flags, a.missTags, a.sectionLaps, a.selectedOptionalSecs);
      ev.detailRows.forEach(r => { if (r.missTag && counts[r.missTag] != null) { counts[r.missTag]++; if (!r.isCorrect) lostPts[r.missTag] += (Number(r.points) || 0); } });
    });
    const maxCnt = Math.max(1, ...Object.values(counts));
    return '<section class="card"><h3 class="card-title" style="margin-bottom:12px">誤答原因タグ集計</h3>' +
      KT.MISS_TAGS.map(t => '<div style="margin-bottom:8px"><div class="flex-between" style="font-size:12.5px"><strong>' + KT.esc(t.label) + '</strong><span class="tnum sub">' + counts[t.id] + '回（失点 ' + lostPts[t.id] + '点）</span></div><div style="height:7px;background:var(--surface-3);border-radius:99px;margin-top:3px;overflow:hidden"><div style="width:' + Math.round((counts[t.id] / maxCnt) * 100) + '%;height:100%;background:var(--danger)"></div></div></div>').join('') +
    '</section>';
  }

  function renderExtAndUnsureCard(list) {
    let extCnt = 0, gainSum = 0, hurtSum = 0, unsureTotal = 0;
    list.forEach(a => {
      unsureTotal += Number(a.unsureCorrectCount || 0);
      if (a.isExtended) { extCnt++; gainSum += Number((a.extSummary && a.extSummary.gainedPoints) || 0); hurtSum += Number((a.extSummary && a.extSummary.lostPoints) || 0); }
    });
    return '<section class="card"><h3 class="card-title" style="margin-bottom:12px">延長効果 ＆ まぐれ正解</h3><div class="grid-2">' +
      '<div style="padding:12px;border-radius:8px;background:var(--warn-bg);border:1px solid var(--warn-border)"><div style="font-size:11.5px;font-weight:700;color:var(--warn)">延長演習（' + extCnt + '回）</div><div class="tnum" style="font-size:20px;font-weight:800;margin-top:4px">平均 +' + (extCnt ? (gainSum / extCnt).toFixed(1) : '0.0') + '点</div><div class="sub tnum" style="font-size:12px">裏目計 -' + hurtSum + '点</div></div>' +
      '<div style="padding:12px;border-radius:8px;background:var(--purple-soft);border:1px solid rgba(124,58,237,0.3)"><div style="font-size:11.5px;font-weight:700;color:var(--purple)">自信なし正解</div><div class="tnum" style="font-size:20px;font-weight:800;margin-top:4px;color:var(--purple)">' + unsureTotal + ' 欄</div><div class="sub" style="font-size:12px">優先復習対象</div></div>' +
    '</div></section>';
  }

  // =========================================================
  // 8. Improved Gemini AI Scan (Auto-Compress + Multi-Page + Sub-Sections)
  // =========================================================
  function compressImageForAi(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const img = new Image();
        img.onerror = () => resolve({ base64: dataUrl.split(',')[1] || '', mimeType: file.type || 'image/jpeg' });
        img.onload = () => {
          const maxSide = 1800;
          let w = img.naturalWidth || img.width || 1200;
          let h = img.naturalHeight || img.height || 1200;
          if (w > maxSide || h > maxSide) {
            const ratio = Math.min(maxSide / w, maxSide / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const outUrl = canvas.toDataURL('image/jpeg', 0.86);
          resolve({ base64: outUrl.split(',')[1] || '', mimeType: 'image/jpeg' });
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function showAiErrorModal(title, detail) {
    KT.openModal(
      '<div class="modal-backdrop" data-act="close-modal-bg"><div class="modal-box" style="max-width:500px">' +
        '<div class="modal-head"><h3 class="card-title" style="color:var(--danger)">' + KT.ICONS.alert(18) + ' ' + KT.esc(title) + '</h3>' +
          '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + KT.ICONS.x(16) + '</button></div>' +
        '<div class="modal-body">' +
          '<div style="padding:10px 12px;border-radius:8px;background:var(--danger-soft);font-size:12.5px;word-break:break-word">' + KT.esc(detail) + '</div>' +
          '<p class="muted" style="font-size:12px;margin:10px 0 0">ヒント：表全体が明るく写るように撮影し、2ページにわたる場合は複数枚同時に選択してください。</p>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn btn-primary" data-act="close-modal">閉じる</button></div>' +
      '</div></div>'
    );
  }

  async function scanAnswerImages(fileList) {
    const att = getActiveAttempt();
    const files = Array.from(fileList || []).filter(Boolean);
    if (!att || !files.length) return;
    if (!KT.CloudBridge.isGAS()) { KT.toast('画像AI読取はGAS接続環境で利用できます'); return; }

    KT.toast('画像 ' + files.length + '枚を最適化してAI解析中...');
    let encodedImages = [];
    try {
      for (const f of files.slice(0, 4)) encodedImages.push(await compressImageForAi(f));
    } catch (err) {
      showAiErrorModal('画像の前処理エラー', String(err && err.message || err));
      return;
    }

    const ex = att.examSnapshot;
    const prompt =
      'あなたは日本の大学入学共通テスト・センター試験・市販マーク式問題集の「正解・配点表」を正確に構造化するOCRエンジンです。\n' +
      '対象科目ヒント: ' + (att.subject || '') + '（番号方式: ' + (ex.numbering === 'katakana' ? '大問別カタカナ ア,イ,ウ...' : '通し番号 1,2,3...') + '）\n\n' +
      '【厳守ルール】\n' +
      '1. 必ず次のJSONオブジェクト形式のみで出力すること（説明文やMarkdownは不要）。\n' +
      '{"sections":[{"title":"第1問","parentNo":1,"subLabel":"","field":"","questions":[{"points":3,"unordered":false,"partialMap":null,"matchTable":null,"linked":null,"note":"","marks":[{"label":"1","answer":"3"}]}]}]}\n' +
      '2. 大問の中に中問（例：第1問 A / 第1問 B、第3問 A / 第3問 B など）がある場合は、必ず中問ごとに別々の section オブジェクトに分けること。\n' +
      '3. 複数のマーク欄で1つの配点になっている「完答」問題は、1つの question 内の marks 配列にまとめて入れること。\n' +
      '4. answer は半角文字に統一（0-9, -, ±, a-f）。複数正解は "1|3" のようにパイプ区切り。\n' +
      '5. 順不同なら unordered:true、一致数別部分点は matchTable:{"2":4,"1":2}、別解部分点は partialMap:{"4":2}、連動正答は linked:[{"whenLabel":"1","whenVal":"3","answer":"4"}]。\n' +
      '6. 複数画像がある場合はページ順に統合し、重複行は1つにまとめること。';

    const res = await KT.CloudBridge.runSafe('analyzeAnswerSheetWithGemini', encodedImages, prompt);
    if (!res) { showAiErrorModal('AI読取の通信に失敗しました', 'GASバックエンドから応答が得られませんでした。'); return; }

    let rawText = '';
    if (typeof res === 'object') {
      if (!res.ok) { showAiErrorModal('Gemini AI読取エラー', res.error || '不明なエラー'); return; }
      rawText = res.text || '';
    } else rawText = String(res);

    try {
      const normalized = KT.normalizeAiScanResult(rawText);
      KT.editorUI.aiPreview = normalized;

      let rowsHtml = '';
      normalized.sections.forEach(sec => {
        rowsHtml += '<tr style="background:var(--surface-2)"><td colspan="4"><strong>' + KT.esc(sec.title) + '</strong>' +
          (sec.subLabel ? ' <span class="badge badge-purple">中問 ' + KT.esc(sec.subLabel) + '</span>' : '') +
          ' <span class="muted tnum" style="font-size:11.5px">（' + sec.questions.length + '問）</span></td></tr>';
        sec.questions.forEach(q => {
          const labels = q.marks.map(m => m.label).join('・');
          const answers = q.marks.map(m => m.answer || '—').join(' ');
          let badges = '';
          if (q.marks.length > 1) badges += '<span class="badge badge-accent">完答' + q.marks.length + '</span> ';
          if (q.unordered) badges += '<span class="badge badge-accent">順不同</span> ';
          if (q.linked) badges += '<span class="badge badge-warn">連動</span> ';
          if (q.partialMap || q.matchTable) badges += '<span class="badge badge-purple">部分点</span> ';
          if (q.note) badges += '<span class="muted" style="font-size:11.5px">' + KT.esc(q.note) + '</span>';
          rowsHtml += '<tr><td class="tnum"><strong>' + KT.esc(labels) + '</strong></td><td class="tnum">' + KT.esc(answers) + '</td><td class="tnum">' + (q.points > 0 ? (q.points + '点') : '—') + '</td><td>' + (badges || '<span class="muted">—</span>') + '</td></tr>';
        });
      });

      KT.openModal(
        '<div class="modal-backdrop" data-act="close-modal-bg"><div class="modal-box" style="max-width:680px">' +
          '<div class="modal-head"><div><h3 class="card-title">AI読取プレビュー（' + normalized.sections.length + 'セクション ／ ' + normalized.totalMarks + '欄 ／ 計 ' + normalized.totalPoints + '点）</h3>' +
            '<div class="muted" style="font-size:11.5px;margin-top:2px">あなたの解答マークは維持されます。</div></div>' +
            '<button type="button" class="btn btn-ghost btn-icon" data-act="close-modal">' + KT.ICONS.x(16) + '</button></div>' +
          '<div class="modal-body" style="padding:0;max-height:58vh;overflow-y:auto">' +
            '<table class="data-table"><thead><tr><th>問番</th><th>正答</th><th>配点</th><th>検出ルール・備考</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
          '<div class="modal-foot" style="flex-wrap:wrap;gap:8px">' +
            '<button type="button" class="btn" data-act="close-modal">破棄</button>' +
            '<button type="button" class="btn" data-act="apply-ai-answers">今の枠に正答・配点のみ反映</button>' +
            '<button type="button" class="btn btn-primary" data-act="apply-ai-structure">大問・中問構造ごと反映（推奨）</button>' +
          '</div>' +
        '</div></div>'
      );
    } catch (err) {
      showAiErrorModal('AI解析結果のJSON変換に失敗', String(err && err.message || err));
    }
  }

  // =========================================================
  // 9. Editor Input Helpers (Auto-Advance + Center + Compound Enter + 1-Digit Numpad)
  // =========================================================
  function applyEditorAnswerCell(att, sIdx, qIdx, mIdx, val, opts) {
    const o = opts || {};
    const sec = att.examSnapshot.sections[sIdx];
    const q = sec && sec.questions[qIdx];
    const m = q && q.marks[mIdx]; if (!m) return;

    if (KT.editorUI.multiAns) {
      const list = String(m.answer || '').split('|').map(x => x.trim()).filter(Boolean);
      const pos = list.indexOf(val); if (pos >= 0) list.splice(pos, 1); else list.push(val);
      m.answer = list.join('|');
    } else {
      m.answer = (!o.forceSet && m.answer === val) ? '' : val;
    }

    if (KT.editorUI.compoundMode && m.answer) {
      KT.editorUI.compoundIds = KT.editorUI.compoundIds || [];
      if (!KT.editorUI.compoundIds.includes(m.id)) KT.editorUI.compoundIds.push(m.id);
    }

    let nextMarkId = m.id;
    let nextSecIdx = sIdx;
    if (o.advance && !KT.editorUI.multiAns && m.answer) {
      const flat = getFlatMarksInSection(sec);
      const curPos = flat.findIndex(x => x.m.id === m.id);
      if (curPos >= 0 && curPos + 1 < flat.length) {
        nextMarkId = flat[curPos + 1].m.id;
      } else if (sIdx + 1 < att.examSnapshot.sections.length) {
        nextSecIdx = sIdx + 1;
        const nextFlat = getFlatMarksInSection(att.examSnapshot.sections[nextSecIdx]);
        if (nextFlat.length) nextMarkId = nextFlat[0].m.id;
      }
    }

    KT.editorUI.activeSecIdx = nextSecIdx;
    KT.editorUI.activeMarkId = nextMarkId;
    KT.saveLocal();
    KT.render({
      centerSelector: (o.forceCenter || KT.state.settings.autoScroll) ? ('tr[data-ed-row="' + nextMarkId + '"]') : null,
      forceCenter: Boolean(o.forceCenter)
    });
  }

  function commitEditorCompound(att) {
    if (!att) return;
    const ids = KT.editorUI.compoundIds || [];
    if (ids.length >= 2) {
      if (KT.groupMarksInSection(att.examSnapshot, KT.editorUI.activeSecIdx, ids)) {
        KT.toast(ids.length + '欄を1問（完答）として確定しました');
      }
    }
    KT.editorUI.compoundIds = [];
    KT.saveLocal();
    KT.render();
  }

  function applyNumpadKey(att, k) {
    const st = KT.state;
    const nt = ensureValidNumpadTarget(att);
    if (!nt) return;
    const q = att.examSnapshot.sections[nt.secIdx].questions[nt.qIdx];
    const oneDigit = st.settings.oneDigitNumpad !== false;

    if (k === 'C') {
      nt.buf = '';
      if (q) q.points = 0;
      KT.saveLocal();
      KT.render({ centerSelector: 'tr[data-pt-row="' + nt.secIdx + '_' + nt.qIdx + '"]', forceCenter: true });
      return;
    }
    if (k === '←') {
      nt.buf = nt.buf.slice(0, -1);
      if (q) q.points = nt.buf === '' ? 0 : parseInt(nt.buf, 10);
      KT.saveLocal();
      KT.render();
      return;
    }

    if (oneDigit) {
      if (q) q.points = parseInt(k, 10) || 0;
      KT.saveLocal();
      const moved = stepNumpadTarget(att, 1);
      KT.render({
        centerSelector: moved ? ('tr[data-pt-row="' + moved.secIdx + '_' + moved.qIdx + '"]') : null,
        forceCenter: true
      });
    } else {
      nt.buf = (nt.buf === '0' ? '' : nt.buf) + k;
      if (q && nt.buf !== '') q.points = Math.min(200, parseInt(nt.buf, 10) || 0);
      KT.saveLocal();
      KT.render({ centerSelector: 'tr[data-pt-row="' + nt.secIdx + '_' + nt.qIdx + '"]', forceCenter: true });
    }
  }

  // =========================================================
  // 10. Event Handlers
  // =========================================================
  KT.handleReviewAction = function(act, el) {
    const st = KT.state, att = getActiveAttempt();
    switch (act) {
      case 'open-attempt-picker': KT.openAttemptPickerModal(); return true;
      case 'pick-attempt':
        st.activeReviewId = el.dataset.id;
        st.view = 'review';
        KT.closeModal();
        if (st.reviewTab === 'editor') resetEditorToFirstQuestion(getActiveAttempt());
        KT.render({ resetScroll: true });
        return true;
      case 'picker-mode':
        KT.pickerUI.inputMode = el.dataset.val;
        KT.openAttemptPickerModal();
        return true;
      case 'review-step': {
        const cur = st.attempts.findIndex(a => a.id === st.activeReviewId);
        const nxt = cur + Number(el.dataset.delta || 0);
        if (nxt >= 0 && nxt < st.attempts.length) {
          st.activeReviewId = st.attempts[nxt].id;
          if (st.reviewTab === 'editor') resetEditorToFirstQuestion(getActiveAttempt());
          KT.render({ resetScroll: true });
        }
        return true;
      }
      case 'review-tab':
        st.reviewTab = el.dataset.tab;
        if (st.reviewTab === 'editor' && att) resetEditorToFirstQuestion(att);
        KT.render({ resetScroll: true });
        return true;
      case 'rev-filter': st.reviewFilter = el.dataset.val; KT.render(); return true;
      case 'delete-attempt': if (confirm('この演習履歴を削除しますか？')) KT.deleteAttempt(el.dataset.id); return true;
      case 'edit-paper-partial': KT.editAttemptInPaperMode(el.dataset.id || (att && att.id)); return true;
      case 'retry-attempt': if (att) KT.prepareExam(KT.clone(att.examSnapshot), null, { paperMode: false }); return true;
      case 'retry-paper': if (att) KT.prepareExam(KT.clone(att.examSnapshot), null, { paperMode: true }); return true;

      // Meta edit modal
      case 'open-meta-modal': KT.openMetaEditModal(); return true;
      case 'meta-mat-chip': {
        const inp = document.getElementById('metaMaterial');
        if (inp) inp.value = el.dataset.val;
        const meta = KT.getMaterialMeta(el.dataset.val);
        const typeSel = document.getElementById('metaExamType');
        if (typeSel && meta.examType) typeSel.value = meta.examType;
        return true;
      }
      case 'meta-regen-title': {
        const g = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
        const tInp = document.getElementById('metaTitle');
        if (tInp) {
          tInp.value = KT.buildWildcardTitle({
            date: g('metaDate') ? new Date(g('metaDate')).toISOString() : new Date().toISOString(),
            year: g('metaYear'), examType: g('metaExamType'),
            materialName: g('metaMaterial'), round: g('metaSession'),
            subject: g('metaSubject'), inputMode: g('metaInputMode')
          });
        }
        return true;
      }
      case 'save-meta-modal': {
        if (!att) { KT.closeModal(); return true; }
        const g = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
        KT.updateAttemptMeta(att.id, {
          subjectId: g('metaSubSelect'), subject: g('metaSubject'), title: g('metaTitle'),
          materialName: g('metaMaterial'), examType: g('metaExamType'), year: g('metaYear'),
          session: g('metaSession'), inputMode: g('metaInputMode'), date: g('metaDate'),
          elapsedMin: g('metaElapsedMin'), extendedMin: g('metaExtendedMin'), maxScore: g('metaMaxScore')
        });
        KT.closeModal();
        return true;
      }

      case 'toggle-miss-tag':
        if (!att) return true;
        att.missTags = att.missTags || {};
        if (att.missTags[el.dataset.mid] === el.dataset.tag) delete att.missTags[el.dataset.mid];
        else att.missTags[el.dataset.mid] = el.dataset.tag;
        KT.recalculateAttempt(att.id, false); return true;

      // Editor submode & navigation (always starts at Q1 of section 1 when switching)
      case 'ed-submode':
        st.editorSubMode = el.dataset.mode;
        if (att) resetEditorToFirstQuestion(att);
        KT.render({ resetScroll: true });
        return true;
      case 'ed-sec-tab': {
        KT.editorUI.activeSecIdx = Number(el.dataset.idx);
        KT.editorUI.compoundIds = [];
        if (att) {
          const s = att.examSnapshot.sections[KT.editorUI.activeSecIdx];
          const fm = s && s.questions[0] && s.questions[0].marks[0];
          KT.editorUI.activeMarkId = fm ? fm.id : null;
          st.numpadTarget = { secIdx: KT.editorUI.activeSecIdx, qIdx: 0, buf: '' };
        }
        KT.render({ resetScroll: true });
        return true;
      }
      case 'ed-focus-mark':
        KT.editorUI.activeMarkId = el.dataset.mid;
        KT.render({ centerSelector: 'tr[data-ed-row="' + el.dataset.mid + '"]' });
        return true;
      case 'ed-toggle-multi': KT.editorUI.multiAns = !KT.editorUI.multiAns; KT.render(); return true;
      case 'ed-col-preset': if (att) { KT.applyColPresetToExam(att.examSnapshot, el.dataset.key); KT.saveLocal(); KT.render(); } return true;
      case 'ed-ans-cell':
        if (att) applyEditorAnswerCell(att, Number(el.dataset.sidx), Number(el.dataset.qidx), Number(el.dataset.midx), el.dataset.val, { advance: false });
        return true;

      // Fixed Keyboard (Answer Mode)
      case 'ed-kb-val': {
        if (!att) return true;
        const sec = att.examSnapshot.sections[KT.editorUI.activeSecIdx];
        const flat = getFlatMarksInSection(sec);
        const cur = flat.find(x => x.m.id === KT.editorUI.activeMarkId) || flat[0];
        if (cur) applyEditorAnswerCell(att, KT.editorUI.activeSecIdx, cur.qIdx, cur.mIdx, el.dataset.val, { advance: true, forceSet: !KT.editorUI.multiAns, forceCenter: true });
        return true;
      }
      case 'ed-kb-clear': {
        if (!att) return true;
        const sec = att.examSnapshot.sections[KT.editorUI.activeSecIdx];
        const flat = getFlatMarksInSection(sec);
        const cur = flat.find(x => x.m.id === KT.editorUI.activeMarkId);
        if (cur) { cur.m.answer = ''; KT.saveLocal(); KT.render(); }
        return true;
      }
      case 'ed-kb-prev':
      case 'ed-kb-next': {
        if (!att) return true;
        const delta = act === 'ed-kb-prev' ? -1 : 1;
        const ex = att.examSnapshot;
        const flat = getFlatMarksInSection(ex.sections[KT.editorUI.activeSecIdx]);
        const pos = flat.findIndex(x => x.m.id === KT.editorUI.activeMarkId);
        let nxtId = KT.editorUI.activeMarkId;
        if (pos + delta >= 0 && pos + delta < flat.length) {
          nxtId = flat[pos + delta].m.id;
        } else if (delta > 0 && KT.editorUI.activeSecIdx + 1 < ex.sections.length) {
          KT.editorUI.activeSecIdx++;
          const nf = getFlatMarksInSection(ex.sections[KT.editorUI.activeSecIdx]);
          if (nf.length) nxtId = nf[0].m.id;
        } else if (delta < 0 && KT.editorUI.activeSecIdx > 0) {
          KT.editorUI.activeSecIdx--;
          const pf = getFlatMarksInSection(ex.sections[KT.editorUI.activeSecIdx]);
          if (pf.length) nxtId = pf[pf.length - 1].m.id;
        }
        KT.editorUI.activeMarkId = nxtId;
        KT.render({ centerSelector: 'tr[data-ed-row="' + nxtId + '"]', forceCenter: true });
        return true;
      }
      case 'ed-kb-split': {
        if (!att || !KT.editorUI.activeMarkId) return true;
        const mode = el.dataset.mode;
        const newIdx = KT.splitSectionAtMark(att.examSnapshot, KT.editorUI.activeMarkId, mode);
        if (newIdx >= 0) {
          KT.editorUI.activeSecIdx = newIdx;
          KT.editorUI.compoundIds = [];
          KT.saveLocal();
          KT.toast(mode === 'sub' ? 'この位置で中問(A/B)に区切りました' : 'この位置で大問を区切りました');
          KT.render({ centerSelector: 'tr[data-ed-row="' + KT.editorUI.activeMarkId + '"]', forceCenter: true });
        } else {
          KT.toast('先頭問のため区切れません（2問目以降で押してください）');
        }
        return true;
      }
      case 'ed-kb-compound-toggle':
        KT.editorUI.compoundMode = !KT.editorUI.compoundMode;
        KT.editorUI.compoundIds = [];
        KT.render();
        return true;
      case 'ed-kb-compound-commit':
        commitEditorCompound(att);
        return true;

      // Points Numpad (Side Dock)
      case 'toggle-one-digit':
        KT.updateSettings({ oneDigitNumpad: st.settings.oneDigitNumpad === false });
        return true;
      case 'ed-bulk-pt': if (att) { const pt = Number(el.dataset.pt) || 2; att.examSnapshot.sections.forEach(s => s.questions.forEach(q => { q.points = pt; })); KT.saveLocal(); KT.render(); KT.toast('全問 ' + pt + '点に設定'); } return true;
      case 'ed-pt-mode': KT.editorUI.pointMode = el.dataset.mode; KT.render(); return true;
      case 'ed-paint-val': st.paintPoints = Number(el.dataset.pt) || 3; KT.render(); return true;
      case 'ed-pt-tap': {
        if (!att) return true;
        const sIdx = Number(el.dataset.sidx), qIdx = Number(el.dataset.qidx);
        if (KT.editorUI.pointMode === 'paint') {
          att.examSnapshot.sections[sIdx].questions[qIdx].points = st.paintPoints;
          KT.saveLocal(); KT.render();
        } else {
          st.numpadTarget = { secIdx: sIdx, qIdx, buf: '' };
          KT.render({ centerSelector: 'tr[data-pt-row="' + sIdx + '_' + qIdx + '"]' });
        }
        return true;
      }
      case 'numpad-key': if (att) applyNumpadKey(att, el.dataset.k); return true;
      case 'numpad-prev': {
        if (!att) return true;
        const moved = stepNumpadTarget(att, -1);
        KT.render({ centerSelector: moved ? ('tr[data-pt-row="' + moved.secIdx + '_' + moved.qIdx + '"]') : null, forceCenter: true });
        return true;
      }
      case 'numpad-next': {
        if (!att) return true;
        const moved = stepNumpadTarget(att, 1);
        KT.render({ centerSelector: moved ? ('tr[data-pt-row="' + moved.secIdx + '_' + moved.qIdx + '"]') : null, forceCenter: true });
        return true;
      }

      // Rules / AI / Group / Split
      case 'open-rule-modal': KT.openRuleModal(Number(el.dataset.sidx), Number(el.dataset.qidx)); return true;
      case 'save-rule-modal': {
        if (!att || !KT.editorUI.ruleTarget) return true;
        const { secIdx, qIdx } = KT.editorUI.ruleTarget;
        const q = att.examSnapshot.sections[secIdx].questions[qIdx];
        if (q) {
          q.allCorrect = Boolean(document.getElementById('ruleAllCorrect').checked);
          q.unordered = Boolean(document.getElementById('ruleUnordered').checked);
          q.matchTable = parseKVMap(document.getElementById('ruleMatchTable').value);
          q.partialMap = parseKVMap(document.getElementById('rulePartialMap').value);
          q.linkedRules = parseLinkedRules(document.getElementById('ruleLinked').value, KT.getAllMarksFlat(att.examSnapshot));
          KT.saveLocal();
        }
        KT.closeModal(); KT.render(); KT.toast('詳細ルールを保存しました'); return true;
      }
      case 'apply-ai-structure': {
        const prev = KT.editorUI.aiPreview; if (!att || !prev) { KT.closeModal(); return true; }
        KT.editorUI.aiPreview = null; KT.closeModal();
        KT.applyAiScanResult(att.id, prev, 'structure').then(cnt => {
          resetEditorToFirstQuestion(att);
          KT.toast('大問・中問構造ごと ' + cnt + '欄を反映しました');
        });
        return true;
      }
      case 'apply-ai-answers': {
        const prev = KT.editorUI.aiPreview; if (!att || !prev) { KT.closeModal(); return true; }
        KT.editorUI.aiPreview = null; KT.closeModal();
        KT.applyAiScanResult(att.id, prev, 'answers_only').then(cnt => { KT.toast('現在の枠へ ' + cnt + '欄を反映しました'); });
        return true;
      }
      case 'ed-jump-missing':
        if (!att) return true;
        for (let s = 0; s < att.examSnapshot.sections.length; s++) {
          for (const q of att.examSnapshot.sections[s].questions) {
            if (q.allCorrect) continue;
            for (const m of q.marks) {
              if (!String(m.answer || '').trim()) {
                KT.editorUI.activeSecIdx = s; KT.editorUI.activeMarkId = m.id; st.editorSubMode = 'answer';
                KT.render({ centerSelector: 'tr[data-ed-row="' + m.id + '"]', forceCenter: true });
                return true;
              }
            }
          }
        }
        return true;
      case 'ed-group-prev': if (att && KT.groupQuestionWithPrev(att.examSnapshot, Number(el.dataset.sidx), Number(el.dataset.qidx))) { KT.saveLocal(); KT.render(); } return true;
      case 'ed-ungroup': if (att && KT.ungroupQuestion(att.examSnapshot, Number(el.dataset.sidx), Number(el.dataset.qidx))) { KT.saveLocal(); KT.render(); } return true;
      case 'ed-save-recalc':
        if (att) {
          if (KT.editorUI.compoundMode && (KT.editorUI.compoundIds || []).length >= 2) {
            KT.groupMarksInSection(att.examSnapshot, KT.editorUI.activeSecIdx, KT.editorUI.compoundIds);
            KT.editorUI.compoundIds = [];
          }
          st.reviewTab = 'summary';
          KT.recalculateAttempt(att.id, true);
          KT.toast('採点を再計算して保存しました');
        }
        return true;
      case 'split-mode': KT.editorUI.splitMode = el.dataset.mode; KT.render(); return true;
      case 'split-here':
        if (att && KT.splitSectionAt(att.examSnapshot, Number(el.dataset.sidx), Number(el.dataset.qidx), KT.editorUI.splitMode)) {
          KT.saveLocal(); KT.render();
          KT.toast(KT.editorUI.splitMode === 'sub' ? '中問（A/B）に分割しました' : '大問を分割しました');
        }
        return true;
      case 'split-merge-prev': if (att && KT.mergeSectionWithPrev(att.examSnapshot, Number(el.dataset.sidx))) { KT.saveLocal(); KT.render(); KT.toast('上と結合しました'); } return true;
      case 'an-metric': st.analysisMetric = el.dataset.val; KT.render(); return true;
      case 'an-toggle-ext': st.analysisShowExt = !st.analysisShowExt; KT.render(); return true;
    }
    return false;
  };

  KT.handleReviewChange = function(t) {
    const st = KT.state, att = getActiveAttempt();
    if (t.dataset.pickerSearch != null) {
      KT.pickerUI.query = t.value;
      const tbody = document.getElementById('pickerTbody');
      if (tbody) tbody.innerHTML = buildAttemptPickerRowsHtml();
      return;
    }
    if (t.dataset.change === 'picker-subject') { KT.pickerUI.subject = t.value; KT.openAttemptPickerModal(); return; }
    if (t.dataset.change === 'picker-type') { KT.pickerUI.examType = t.value; KT.openAttemptPickerModal(); return; }
    if (t.dataset.change === 'picker-sort') { KT.pickerUI.sort = t.value; KT.openAttemptPickerModal(); return; }
    if (t.dataset.change === 'an-subject') { st.analysisSubject = t.value; KT.render(); return; }
    if (t.dataset.change === 'ai-scan-answers') { if (t.files && t.files.length) scanAnswerImages(t.files); t.value = ''; return; }
    if (t.dataset.change === 'meta-sub-select') {
      const sub = KT.getSubject(t.value);
      const inp = document.getElementById('metaSubject');
      if (inp && sub && !sub.isCustom) inp.value = sub.name;
      return;
    }
    if (att && t.dataset.splitTitle != null) {
      const s = att.examSnapshot.sections[Number(t.dataset.splitTitle)];
      if (s) {
        s.title = t.value;
        const m = String(t.value || '').match(/第?\s*(\d+)\s*問?\s*[（(]?\s*([A-Za-zＡ-Ｚ])?\s*[）)]?/);
        if (m) {
          s.parentNo = Number(m[1]) || s.parentNo;
          s.subLabel = m[2] ? m[2].replace(/[Ａ-Ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).toUpperCase() : '';
        }
        KT.saveLocal();
      }
      return;
    }
    if (att && t.dataset.splitField != null) {
      const s = att.examSnapshot.sections[Number(t.dataset.splitField)];
      if (s) { s.field = t.value; KT.saveLocal(); }
      return;
    }
  };

  // =========================================================
  // 11. Keyboard Shortcuts (Answer Mode + Points Mode Shift+Tab)
  // =========================================================
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || KT.state.modalHtml) return;
    if (KT.state.view !== 'review' || KT.state.reviewTab !== 'editor') return;
    const att = getActiveAttempt(); if (!att) return;

    // Points Mode shortcuts (0-9 auto-advance, Shift+Tab / Up to go back)
    if (KT.state.editorSubMode === 'points') {
      if (e.key === 'Tab') {
        e.preventDefault();
        const moved = stepNumpadTarget(att, e.shiftKey ? -1 : 1);
        KT.render({ centerSelector: moved ? ('tr[data-pt-row="' + moved.secIdx + '_' + moved.qIdx + '"]') : null, forceCenter: true });
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const moved = stepNumpadTarget(att, e.key === 'ArrowUp' ? -1 : 1);
        KT.render({ centerSelector: moved ? ('tr[data-pt-row="' + moved.secIdx + '_' + moved.qIdx + '"]') : null, forceCenter: true });
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const moved = stepNumpadTarget(att, 1);
        KT.render({ centerSelector: moved ? ('tr[data-pt-row="' + moved.secIdx + '_' + moved.qIdx + '"]') : null, forceCenter: true });
        return;
      }
      if (e.key === 'Backspace') { e.preventDefault(); applyNumpadKey(att, '←'); return; }
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); applyNumpadKey(att, e.key); return; }
      return;
    }

    // Answer Mode shortcuts
    const sec = att.examSnapshot.sections[KT.editorUI.activeSecIdx]; if (!sec) return;
    const flat = getFlatMarksInSection(sec); if (!flat.length) return;
    let curIdx = flat.findIndex(x => x.m.id === KT.editorUI.activeMarkId); if (curIdx < 0) curIdx = 0;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nid = flat[Math.min(flat.length - 1, curIdx + 1)].m.id;
      KT.editorUI.activeMarkId = nid;
      KT.render({ centerSelector: 'tr[data-ed-row="' + nid + '"]', forceCenter: true });
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const pid = flat[Math.max(0, curIdx - 1)].m.id;
      KT.editorUI.activeMarkId = pid;
      KT.render({ centerSelector: 'tr[data-ed-row="' + pid + '"]', forceCenter: true });
      return;
    }
    if (e.key === 'Enter' && KT.editorUI.compoundMode) {
      e.preventDefault();
      commitEditorCompound(att);
      return;
    }
    let sym = e.key.toLowerCase(); if (sym === '+' || sym === 'p') sym = '±';
    if (att.examSnapshot.sheetCols.includes(sym)) {
      e.preventDefault();
      applyEditorAnswerCell(att, KT.editorUI.activeSecIdx, flat[curIdx].qIdx, flat[curIdx].mIdx, sym, { advance: true, forceSet: !KT.editorUI.multiAns, forceCenter: true });
    }
  });
})();