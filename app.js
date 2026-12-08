/**
 * プロジェクト質問書の動き。
 * - 質問・プリセット・スキル一覧は data.js の BRIEF_DATA から作る
 * - 回答・複数の下書き・自分で足した選択肢・質問・スキルは localStorage（projectBrief.v2）に保存する
 * - 画面に出す文字は textContent で入れる（入力内容を HTML として扱わないため）
 */
(function () {
  "use strict";

  var DATA = window.BRIEF_DATA;
  var KEY_V2 = "projectBrief.v2";
  var KEY_V1 = "projectBrief.v1";
  var UNDECIDED = "未定（AIに提案してほしい）";
  var PRIO_LABEL = { must: "必須", want: "できれば", no: "作らない" };
  var PRIO_ORDER = ["must", "want", "no"];
  var OUTPUT_TAB = "output";

  /* ---------- 保存と読み込み（v2 複数下書き + v1 自動移行） ---------- */
  function blankDraft(id) {
    return {
      id: id || "d-default",
      updatedAt: new Date().toISOString(),
      answers: {},
      skills: { selected: [], auto: false, memo: "" },
      activeTab: DATA.tabs[0].id,
      includeUnanswered: false,
      appliedPreset: ""
    };
  }

  function blankStore() {
    return {
      version: 2,
      activeDraftId: "d-default",
      drafts: { "d-default": blankDraft("d-default") },
      customOptions: {},
      customQuestions: {},
      customSkills: [],
      hiddenSkills: []
    };
  }

  function normalizeDraft(raw, id) {
    var d = blankDraft(id);
    if (!raw || typeof raw !== "object") return d;
    if (raw.updatedAt) d.updatedAt = raw.updatedAt;
    if (raw.answers && typeof raw.answers === "object") d.answers = raw.answers;
    if (raw.skills && typeof raw.skills === "object") {
      d.skills.selected = Array.isArray(raw.skills.selected) ? raw.skills.selected : [];
      d.skills.auto = !!raw.skills.auto;
      d.skills.memo = typeof raw.skills.memo === "string" ? raw.skills.memo : "";
    }
    if (typeof raw.activeTab === "string") d.activeTab = raw.activeTab;
    d.includeUnanswered = !!raw.includeUnanswered;
    d.appliedPreset = typeof raw.appliedPreset === "string" ? raw.appliedPreset : "";
    return d;
  }

  function normalizeStore(raw) {
    var base = blankStore();
    if (!raw || typeof raw !== "object") return base;

    if (raw.version === 2 && raw.drafts && typeof raw.drafts === "object") {
      var normalizedDrafts = {};
      Object.keys(raw.drafts).forEach(function (id) {
        normalizedDrafts[id] = normalizeDraft(raw.drafts[id], id);
      });
      if (!Object.keys(normalizedDrafts).length) {
        normalizedDrafts["d-default"] = blankDraft("d-default");
      }
      base.drafts = normalizedDrafts;
      base.activeDraftId = normalizedDrafts[raw.activeDraftId]
        ? raw.activeDraftId
        : Object.keys(normalizedDrafts)[0];
      if (raw.customOptions && typeof raw.customOptions === "object") base.customOptions = raw.customOptions;
      if (raw.customQuestions && typeof raw.customQuestions === "object") base.customQuestions = raw.customQuestions;
      if (Array.isArray(raw.customSkills)) base.customSkills = raw.customSkills;
      if (Array.isArray(raw.hiddenSkills)) base.hiddenSkills = raw.hiddenSkills;
      return base;
    }

    // v1 形式のデータを v2 へ移行
    var d = normalizeDraft(raw, "d-default");
    base.drafts = { "d-default": d };
    base.activeDraftId = "d-default";
    if (raw.customOptions && typeof raw.customOptions === "object") base.customOptions = raw.customOptions;
    if (raw.customQuestions && typeof raw.customQuestions === "object") base.customQuestions = raw.customQuestions;
    if (raw.skills && typeof raw.skills === "object") {
      if (Array.isArray(raw.skills.custom)) base.customSkills = raw.skills.custom;
      if (Array.isArray(raw.skills.hidden)) base.hiddenSkills = raw.skills.hidden;
    }
    return base;
  }

  function loadStore() {
    try {
      var rawV2 = localStorage.getItem(KEY_V2);
      if (rawV2) return normalizeStore(JSON.parse(rawV2));
      var rawV1 = localStorage.getItem(KEY_V1);
      if (rawV1) {
        var migrated = normalizeStore(JSON.parse(rawV1));
        try { localStorage.setItem(KEY_V2, JSON.stringify(migrated)); } catch (e) { /* 容量不足などは無視 */ }
        return migrated;
      }
    } catch (e) { /* 壊れていたら初期状態で始める */ }
    return blankStore();
  }

  var store = loadStore();
  var presetNotice = "";

  function draft() {
    if (!store.drafts[store.activeDraftId]) {
      var keys = Object.keys(store.drafts);
      if (!keys.length) {
        store.drafts["d-default"] = blankDraft("d-default");
        store.activeDraftId = "d-default";
      } else {
        store.activeDraftId = keys[0];
      }
    }
    return store.drafts[store.activeDraftId];
  }

  function save() {
    draft().updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEY_V2, JSON.stringify(store)); } catch (e) { /* 容量不足などは無視 */ }
  }

  /* ---------- 小さな道具 ---------- */
  // 要素を作る。props.text は textContent に入れる
  function el(tag, props, children) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === undefined || v === null || v === false) return;
      if (k === "text") node.textContent = v;
      else if (k === "class") node.className = v;
      else if (k.indexOf("on") === 0) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    });
    (children || []).forEach(function (c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  // SVG アイコン（絵文字は使わない）
  function icon(name) {
    var paths = {
      copy: "M8 8h11v13H8zM5 16H4V3h11v1",
      download: "M12 3v12m0 0l-5-5m5 5l5-5M4 21h16",
      prev: "M15 5l-7 7 7 7",
      next: "M9 5l7 7-7 7"
    };
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", paths[name]);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    svg.appendChild(p);
    return svg;
  }

  function ans(qid) {
    var d = draft();
    if (!d.answers[qid]) d.answers[qid] = { selected: [], text: "", prio: {}, note: "" };
    var a = d.answers[qid];
    a.selected = a.selected || []; a.prio = a.prio || {}; a.text = a.text || ""; a.note = a.note || "";
    return a;
  }

  function isChoice(q) { return q.type === "single" || q.type === "multi" || q.type === "priority"; }

  // タブの質問（data.js の質問＋自分で足した質問）
  function questionsOf(tab) {
    var custom = (store.customQuestions[tab.id] || []).map(function (c) {
      return { id: c.id, type: "textarea", title: c.title, custom: true };
    });
    return tab.questions.concat(custom);
  }

  function optionsOf(q) {
    return (q.options || []).concat(store.customOptions[q.id] || []);
  }

  function isAnswered(q) {
    var a = draft().answers[q.id];
    if (!a) return false;
    var hasNote = !!(a.note && a.note.trim());
    if (q.type === "priority") {
      return Object.keys(a.prio || {}).length > 0 || (a.selected || []).indexOf(UNDECIDED) >= 0 || hasNote;
    }
    if (isChoice(q)) return (a.selected || []).length > 0 || hasNote;
    return !!(a.text && a.text.trim());
  }

  function skillsAnswered() {
    var sk = draft().skills;
    return sk.auto || sk.selected.length > 0;
  }

  function isTabOptional(tab) {
    if (tab.id === "skills") return false;
    var kindA = draft().answers.kind;
    var kind = kindA && kindA.selected && kindA.selected[0];
    var optList = (DATA.optionalTabsByKind && kind && DATA.optionalTabsByKind[kind]) || [];
    // 「作るものの種類」だけで決める（回答の有無で任意かどうかが変わると、進み具合の母数が急に増えるため）
    return optList.indexOf(tab.id) >= 0;
  }

  // タブごとの [回答数, 質問数]
  function tabCount(tab) {
    if (tab.id === "skills") return [skillsAnswered() ? 1 : 0, 1];
    var qs = questionsOf(tab);
    return [qs.filter(isAnswered).length, qs.length];
  }

  function newId(prefix) {
    return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ---------- 下書きバー ---------- */
  var tabsEl = document.getElementById("tabs");
  var panelEl = document.getElementById("panel");
  var progressEl = document.getElementById("progress");
  var draftSelectEl = document.getElementById("draft-select");
  var delDraftBtn = document.getElementById("btn-del-draft");

  function draftTitle(d) {
    var n = d.answers && d.answers.name && d.answers.name.text;
    return n && n.trim() ? n.trim() : "（無題の下書き）";
  }

  function renderDraftBar() {
    var ids = Object.keys(store.drafts);
    draftSelectEl.textContent = "";
    ids.forEach(function (id) {
      var d = store.drafts[id];
      draftSelectEl.appendChild(el("option", { value: id, text: draftTitle(d) }));
    });
    draftSelectEl.value = store.activeDraftId;
    delDraftBtn.disabled = ids.length <= 1;
  }

  function refreshDraftOptionLabel() {
    var opt = draftSelectEl.options[draftSelectEl.selectedIndex];
    if (opt) opt.textContent = draftTitle(draft());
  }

  /* ---------- 描画 ---------- */
  function allTabs() {
    return DATA.tabs.concat([{ id: OUTPUT_TAB, title: "出力" }]);
  }

  function renderTabs() {
    tabsEl.textContent = "";
    var active = draft().activeTab;
    allTabs().forEach(function (tab, i) {
      var isOut = tab.id === OUTPUT_TAB;
      var cnt = isOut ? null : tabCount(tab);
      var optional = !isOut && isTabOptional(tab);
      var done = cnt && cnt[1] > 0 && cnt[0] === cnt[1];
      var btn = el("button", {
        type: "button",
        class: "tab" + (done ? " done" : "") + (optional ? " optional" : ""),
        role: "tab",
        id: "tab-" + tab.id,
        "aria-selected": active === tab.id ? "true" : "false",
        onclick: function () { switchTab(tab.id); }
      }, [
        el("span", { class: "num", text: isOut ? "済" : String(i + 1) }),
        tab.title,
        cnt ? el("span", { class: "count", text: cnt[0] + "/" + cnt[1] }) : null
      ]);
      tabsEl.appendChild(btn);
    });
    // 全体の進み具合（種別ごとに任意扱いのタブは母数から除く）
    var total = 0, answered = 0;
    DATA.tabs.forEach(function (t) {
      var c = tabCount(t);
      answered += c[0];
      total += isTabOptional(t) ? c[0] : c[1];
    });
    progressEl.textContent = "回答済み " + answered + " / " + total;
  }

  function switchTab(id, targetQid) {
    draft().activeTab = id;
    save();
    render();
    if (targetQid) {
      var card = document.getElementById("q-" + targetQid);
      if (card) {
        if (card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("highlight");
        setTimeout(function () { card.classList.remove("highlight"); }, 1500);
      }
    } else {
      window.scrollTo(0, 0);
    }
    var t = document.getElementById("tab-" + id);
    if (t && t.scrollIntoView) t.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // 回答だけ変わったとき（選択・入力中）は、カード状態とタブ数字だけ更新する
  function refreshCounts(card, q) {
    if (card && q) card.classList.toggle("answered", isAnswered(q));
    if (q && q.id === "name") refreshDraftOptionLabel();
    renderTabs();
  }

  function render() {
    renderDraftBar();
    renderTabs();
    panelEl.textContent = "";
    var active = draft().activeTab;
    panelEl.setAttribute("aria-labelledby", "tab-" + active);
    if (active === OUTPUT_TAB) return renderOutput();
    var tab = DATA.tabs.filter(function (t) { return t.id === active; })[0] || DATA.tabs[0];
    panelEl.appendChild(el("h2", { text: tab.title }));
    panelEl.appendChild(el("p", { class: "lead", text: tab.lead }));
    if (tab.id === "overview" && DATA.presets && DATA.presets.length) {
      panelEl.appendChild(renderPresets());
    }
    if (tab.id === "skills") renderSkills();
    else {
      questionsOf(tab).forEach(function (q, i) { panelEl.appendChild(renderQuestion(q, i + 1, tab)); });
      panelEl.appendChild(renderAddQuestion(tab));
    }
    panelEl.appendChild(renderPager(tab.id));
  }

  /* ---------- プリセット ---------- */
  function hasChoiceAnswers() {
    var answers = draft().answers;
    return Object.keys(answers).some(function (qid) {
      var a = answers[qid];
      return a && ((a.selected && a.selected.length > 0) || Object.keys(a.prio || {}).length > 0);
    });
  }

  function applyPreset(preset) {
    if (hasChoiceAnswers() && !confirm("「" + preset.label + "」の定番回答を当てはめますか？\n選択式の回答はいったんすべて消えます（プロジェクト名・自由記述・補足は残ります）")) {
      return;
    }
    // 前のひな型や手で選んだ回答が混ざらないよう、選択式の回答を先に空にする
    var answers = draft().answers;
    Object.keys(answers).forEach(function (qid) {
      var a = answers[qid];
      if (!a) return;
      a.selected = [];
      a.prio = {};
    });
    Object.keys(preset.answers).forEach(function (qid) {
      var a = ans(qid);
      a.selected = preset.answers[qid].slice();
      a.prio = {};
    });
    draft().appliedPreset = preset.id;
    presetNotice = "「" + preset.label + "」を当てはめました（" + Object.keys(preset.answers).length + "項目を設定）";
    save();
    render();
  }

  function renderPresets() {
    var applied = draft().appliedPreset;
    var list = el("div", { class: "preset-list" });
    DATA.presets.forEach(function (p) {
      var isActive = applied === p.id;
      list.appendChild(el("button", {
        type: "button",
        class: "preset-btn" + (isActive ? " active" : ""),
        "aria-pressed": isActive ? "true" : "false",
        onclick: function () { applyPreset(p); }
      }, [
        el("span", { class: "preset-top" }, [
          el("span", { class: "preset-title", text: p.label }),
          isActive ? el("span", { class: "preset-badge", text: "適用中" }) : null
        ]),
        el("span", { class: "preset-desc", text: p.desc })
      ]));
    });
    return el("section", { class: "card preset-bar" }, [
      el("div", { class: "preset-head" }, [
        el("h3", { text: "ひな型から始める（任意）" }),
        el("span", { class: "preset-note", text: "押すと定番の選択がまとめて入ります" })
      ]),
      list,
      el("p", { class: "preset-status", "aria-live": "polite", text: presetNotice })
    ]);
  }

  /* ---------- 質問1つ分のカード ---------- */
  function renderQuestion(q, no, tab) {
    var a = ans(q.id);
    var card = el("section", { id: "q-" + q.id, class: "card" + (isAnswered(q) ? " answered" : "") });
    var typeLabel = { single: "1つ選ぶ", multi: "いくつでも", priority: "押して切り替え", text: "入力", textarea: "入力" }[q.type];

    var head = el("div", { class: "q-head" }, [
      el("h3", { class: "q-title" }, [el("span", { class: "qno", text: "Q" + no }), q.title]),
      el("span", { class: "q-type", text: typeLabel })
    ]);
    if (q.custom) {
      head.appendChild(el("button", {
        type: "button", class: "del", title: "この質問を消す", "aria-label": "この質問を消す",
        onclick: function () {
          if (!confirm("「" + q.title + "」を消しますか？")) return;
          store.customQuestions[tab.id] = (store.customQuestions[tab.id] || []).filter(function (c) { return c.id !== q.id; });
          delete draft().answers[q.id];
          save(); render();
        }
      }, ["×"]));
    }
    card.appendChild(head);
    if (q.hint) card.appendChild(el("p", { class: "q-hint", text: q.hint }));

    if (isChoice(q)) {
      if (q.type === "priority") {
        card.appendChild(el("div", { class: "legend" }, [
          el("span", { class: "l-must", text: "必須" }),
          el("span", { class: "l-want", text: "できれば" }),
          el("span", { class: "l-no", text: "作らない" })
        ]));
      }
      var box = el("div", { class: "options", role: "group", "aria-label": q.title });
      var optionControls = [];
      var undecidedBtn = null;

      function syncChoiceUI() {
        optionControls.forEach(function (entry) {
          if (q.type === "priority") {
            var p = a.prio[entry.opt];
            entry.btn.className = "opt" + (p ? " prio-" + p : "");
            entry.btn.setAttribute("aria-label", entry.opt + "（" + (p ? PRIO_LABEL[p] : "未選択") + "）");
            var tag = entry.btn.querySelector(".prio-tag");
            if (p) {
              if (!tag) {
                tag = el("span", { class: "prio-tag" });
                entry.btn.appendChild(tag);
              }
              tag.textContent = PRIO_LABEL[p];
            } else if (tag) {
              tag.remove();
            }
          } else {
            var on = a.selected.indexOf(entry.opt) >= 0;
            entry.btn.setAttribute("aria-pressed", on ? "true" : "false");
          }
        });
        if (undecidedBtn) {
          undecidedBtn.setAttribute("aria-pressed", a.selected.indexOf(UNDECIDED) >= 0 ? "true" : "false");
        }
      }

      optionsOf(q).forEach(function (opt) {
        box.appendChild(renderOption(q, opt, card, optionControls, syncChoiceUI));
      });
      undecidedBtn = renderUndecided(q, card, syncChoiceUI);
      box.appendChild(undecidedBtn);

      card.appendChild(box);
      card.appendChild(renderAddOption(q));
      card.appendChild(renderNote(q, a, card));
    } else {
      var input = q.type === "text"
        ? el("input", { type: "text", class: "field", placeholder: q.placeholder || "", "aria-label": q.title })
        : el("textarea", { placeholder: q.placeholder || "", "aria-label": q.title });
      input.value = a.text;
      input.addEventListener("input", function () { a.text = input.value; save(); refreshCounts(card, q); });
      card.appendChild(input);
    }
    return card;
  }

  function renderOption(q, opt, card, optionControls, syncChoiceUI) {
    var a = ans(q.id);
    var isCustom = (store.customOptions[q.id] || []).indexOf(opt) >= 0;
    var btn;

    if (q.type === "priority") {
      var p = a.prio[opt];
      btn = el("button", {
        type: "button",
        class: "opt" + (p ? " prio-" + p : ""),
        "aria-label": opt + "（" + (p ? PRIO_LABEL[p] : "未選択") + "）",
        onclick: function () {
          // 必須 → できれば → 作らない → 未選択 の順に切り替える
          var idx = PRIO_ORDER.indexOf(a.prio[opt]);
          var next = PRIO_ORDER[idx + 1];
          if (next) a.prio[opt] = next; else delete a.prio[opt];
          a.selected = a.selected.filter(function (s) { return s !== UNDECIDED; });
          syncChoiceUI();
          save();
          refreshCounts(card, q);
        }
      }, [opt, p ? el("span", { class: "prio-tag", text: PRIO_LABEL[p] }) : null]);
    } else {
      var on = a.selected.indexOf(opt) >= 0;
      btn = el("button", {
        type: "button",
        class: "opt",
        "aria-pressed": on ? "true" : "false",
        onclick: function () {
          var currentlyOn = a.selected.indexOf(opt) >= 0;
          var sel = a.selected.filter(function (s) { return s !== UNDECIDED; });
          if (q.type === "single") sel = currentlyOn ? [] : [opt];
          else sel = currentlyOn ? sel.filter(function (s) { return s !== opt; }) : sel.concat([opt]);
          a.selected = sel;
          syncChoiceUI();
          save();
          refreshCounts(card, q);
        }
      }, [opt, q.rec === opt ? el("span", { class: "badge", text: "おすすめ" }) : null]);
    }

    optionControls.push({ opt: opt, btn: btn });

    if (!isCustom) return btn;
    // 自分で足した選択肢には削除ボタンを付ける
    return el("span", { class: "opt-wrap" }, [btn, el("button", {
      type: "button", class: "del", title: "この選択肢を消す", "aria-label": "「" + opt + "」を消す",
      onclick: function () {
        store.customOptions[q.id] = store.customOptions[q.id].filter(function (o) { return o !== opt; });
        a.selected = a.selected.filter(function (s) { return s !== opt; });
        delete a.prio[opt];
        save(); render();
      }
    }, ["×"])]);
  }

  // 「未定」はほかの選択と同時には選べない
  function renderUndecided(q, card, syncChoiceUI) {
    var a = ans(q.id);
    var on = a.selected.indexOf(UNDECIDED) >= 0;
    return el("button", {
      type: "button",
      class: "opt undecided",
      "aria-pressed": on ? "true" : "false",
      onclick: function () {
        var currentlyOn = a.selected.indexOf(UNDECIDED) >= 0;
        a.selected = currentlyOn ? [] : [UNDECIDED];
        if (!currentlyOn) a.prio = {};
        syncChoiceUI();
        save();
        refreshCounts(card, q);
      }
    }, [UNDECIDED]);
  }

  function renderAddOption(q) {
    var input = el("input", {
      type: "text",
      placeholder: "選択肢を追加（例：自分の言葉で）",
      "aria-label": q.title + "に選択肢を追加",
      "data-add-opt-for": q.id,
      maxlength: "200"
    });
    function add() {
      var v = input.value.trim();
      if (!v || v === UNDECIDED) return;
      var list = store.customOptions[q.id] = store.customOptions[q.id] || [];
      if (optionsOf(q).indexOf(v) < 0) list.push(v);
      // 追加した選択肢はそのまま選んだ状態にする
      var a = ans(q.id);
      a.selected = a.selected.filter(function (s) { return s !== UNDECIDED; });
      if (q.type === "priority") a.prio[v] = a.prio[v] || "must";
      else if (q.type === "single") a.selected = [v];
      else if (a.selected.indexOf(v) < 0) a.selected.push(v);
      save(); render();
      var again = document.querySelector('[data-add-opt-for="' + q.id + '"]');
      if (again) again.focus();
    }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
    return el("div", { class: "add-row" }, [input, el("button", { type: "button", class: "btn ghost small", onclick: add }, ["追加"])]);
  }

  function renderNote(q, a, card) {
    var id = "note-" + q.id;
    var input = el("input", { type: "text", class: "field", id: id, placeholder: "選んだ理由や細かい希望があれば", maxlength: "500" });
    input.value = a.note;
    input.addEventListener("input", function () { a.note = input.value; save(); refreshCounts(card, q); });
    return el("div", { class: "note-row" }, [el("label", { for: id, text: "補足（任意）" }), input]);
  }

  function renderAddQuestion(tab) {
    var input = el("input", { type: "text", placeholder: "例：競合サイトとの違いは？", "aria-label": "質問を追加", maxlength: "200" });
    function add() {
      var v = input.value.trim();
      if (!v) return;
      var list = store.customQuestions[tab.id] = store.customQuestions[tab.id] || [];
      list.push({ id: newId("cq"), title: v });
      save(); render();
    }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
    return el("section", { class: "card add-question" }, [
      el("h3", { text: "このタブに質問を追加する" }),
      el("div", { class: "add-row" }, [input, el("button", { type: "button", class: "btn ghost small", onclick: add }, ["追加"])])
    ]);
  }

  function renderPager(tabId) {
    var tabs = allTabs();
    var i = tabs.map(function (t) { return t.id; }).indexOf(tabId);
    var prev = tabs[i - 1], next = tabs[i + 1];
    return el("div", { class: "pager" }, [
      prev ? el("button", { type: "button", class: "btn ghost", onclick: function () { switchTab(prev.id); } }, [icon("prev"), prev.title]) : el("span"),
      next ? el("button", { type: "button", class: "btn", onclick: function () { switchTab(next.id); } }, [next.title + "へ", icon("next")]) : el("span")
    ]);
  }

  /* ---------- スキル・プラグイン ---------- */
  function skillGroups() {
    var hidden = store.hiddenSkills;
    var groups = DATA.skillGroups.map(function (g) {
      return { group: g.group, items: g.items.filter(function (s) { return hidden.indexOf(s.name) < 0; }) };
    }).filter(function (g) { return g.items.length; });
    if (store.customSkills.length) {
      groups.push({ group: "自分で追加したもの", items: store.customSkills.map(function (s) { return { name: s.name, desc: s.desc, custom: true }; }) });
    }
    return groups;
  }

  function findSkill(name) {
    var all = [];
    DATA.skillGroups.forEach(function (g) { all = all.concat(g.items); });
    all = all.concat(store.customSkills);
    return all.filter(function (s) { return s.name === name; })[0];
  }

  function renderSkills() {
    var sk = draft().skills;

    // 上の段：おまかせ・選んだ数・非表示を戻す
    var auto = el("input", { type: "checkbox", id: "skill-auto" });
    auto.checked = sk.auto;
    auto.addEventListener("change", function () { sk.auto = auto.checked; save(); renderTabs(); });
    var countBadge = el("span", { class: "progress", id: "skill-count", text: "選択中 " + sk.selected.length + " 件" });
    var top = el("div", { class: "skill-top" }, [
      el("label", { class: "check-line", for: "skill-auto" }, [auto, "選んだもの以外も、AIが必要と判断したら使ってよい"]),
      countBadge
    ]);
    if (store.hiddenSkills.length) {
      top.appendChild(el("button", {
        type: "button", class: "btn ghost small",
        onclick: function () { store.hiddenSkills = []; save(); render(); }
      }, ["非表示にした " + store.hiddenSkills.length + " 件を元に戻す"]));
    }
    panelEl.appendChild(top);

    var skillIdx = 0;
    skillGroups().forEach(function (g) {
      var list = el("div", { class: "skill-list" });
      g.items.forEach(function (s) {
        list.appendChild(renderSkill(s, skillIdx++, countBadge));
      });
      panelEl.appendChild(el("section", { class: "card skill-group" }, [el("h3", { text: g.group }), list]));
    });

    // 自分で追加
    var nameIn = el("input", { type: "text", placeholder: "名前（例：my-skill）", "aria-label": "スキル・プラグインの名前", maxlength: "100" });
    var descIn = el("input", { type: "text", placeholder: "説明（例：社内の書き方ルールで文章を整える）", "aria-label": "スキル・プラグインの説明", maxlength: "200" });
    function add() {
      var n = nameIn.value.trim().replace(/^\//, "");
      if (!n) { nameIn.focus(); return; }
      if (!findSkill(n)) store.customSkills.push({ name: n, desc: descIn.value.trim() });
      store.hiddenSkills = store.hiddenSkills.filter(function (h) { return h !== n; });
      if (sk.selected.indexOf(n) < 0) sk.selected.push(n);
      save(); render();
    }
    [nameIn, descIn].forEach(function (inp) {
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
    });
    panelEl.appendChild(el("section", { class: "card add-question" }, [
      el("h3", { text: "スキル・プラグインを追加する" }),
      el("div", { class: "skill-add" }, [nameIn, descIn, el("button", { type: "button", class: "btn ghost small", onclick: add }, ["追加"])])
    ]));

    // 使い方の指示
    var memo = el("textarea", { id: "skill-memo", placeholder: "例：最初に brainstorming で設計を固め、公開前に pre-release-check を使ってほしい" });
    memo.value = sk.memo;
    memo.addEventListener("input", function () { sk.memo = memo.value; save(); });
    panelEl.appendChild(el("section", { class: "card" }, [
      el("h3", { class: "q-title" }, [el("label", { for: "skill-memo", text: "スキルの使い方の指示（任意）" })]),
      memo
    ]));
  }

  function renderSkill(s, idx, countBadge) {
    var sk = draft().skills;
    var id = "sk-" + idx;
    var on = sk.selected.indexOf(s.name) >= 0;
    var cb = el("input", { type: "checkbox", id: id });
    cb.checked = on;
    var row = el("div", { class: "skill" + (on ? " checked" : "") });
    cb.addEventListener("change", function () {
      if (cb.checked) { if (sk.selected.indexOf(s.name) < 0) sk.selected.push(s.name); }
      else sk.selected = sk.selected.filter(function (n) { return n !== s.name; });
      row.classList.toggle("checked", cb.checked);
      if (countBadge) countBadge.textContent = "選択中 " + sk.selected.length + " 件";
      save();
      renderTabs();
    });
    row.appendChild(cb);
    // 「プラグイン名:スキル名」はプラグイン名を小さく分けて表示する（長い名前の折り返しを防ぐ）
    var colon = s.name.indexOf(":");
    row.appendChild(el("label", { for: id }, [
      colon > 0 ? el("span", { class: "skill-plugin", text: s.name.slice(0, colon) }) : null,
      el("span", { class: "skill-name", text: colon > 0 ? s.name.slice(colon + 1) : s.name }),
      s.custom ? el("span", { class: "mine", text: "追加" }) : null,
      el("span", { class: "skill-desc", text: s.desc || "" })
    ]));
    // 消す：初期のものは非表示に、自分で足したものは削除
    row.appendChild(el("button", {
      type: "button", class: "del",
      title: s.custom ? "削除する" : "一覧から隠す",
      "aria-label": s.name + (s.custom ? "を削除する" : "を一覧から隠す"),
      onclick: function () {
        if (s.custom) store.customSkills = store.customSkills.filter(function (c) { return c.name !== s.name; });
        else store.hiddenSkills.push(s.name);
        Object.keys(store.drafts).forEach(function (did) {
          var dsk = store.drafts[did].skills;
          if (dsk && Array.isArray(dsk.selected)) {
            dsk.selected = dsk.selected.filter(function (n) { return n !== s.name; });
          }
        });
        save(); render();
      }
    }, ["×"]));
    return row;
  }

  /* ---------- Markdown の出力 ---------- */
  function today() {
    var d = new Date();
    function z(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }

  function answerLines(q) {
    var a = draft().answers[q.id];
    var lines = [];
    if (!isAnswered(q)) return ["- 未回答"];
    if (q.type === "priority") {
      if (a.selected.indexOf(UNDECIDED) >= 0) lines.push("- " + UNDECIDED);
      PRIO_ORDER.forEach(function (p) {
        var items = optionsOf(q).filter(function (o) { return a.prio[o] === p; });
        if (items.length) lines.push("- " + PRIO_LABEL[p] + "：" + items.join("、"));
      });
    } else if (isChoice(q)) {
      a.selected.forEach(function (s) {
        lines.push((q.checklist && s !== UNDECIDED ? "- [ ] " : "- ") + s);
      });
    } else {
      // 自由入力は複数行でもそのまま入れる
      lines.push(a.text.trim());
    }
    if (a.note && a.note.trim()) lines.push("- 補足：" + a.note.trim());
    return lines;
  }

  function hasUndecidedAnswer() {
    var answers = draft().answers;
    return Object.keys(answers).some(function (qid) {
      var a = answers[qid];
      return a && Array.isArray(a.selected) && a.selected.indexOf(UNDECIDED) >= 0;
    });
  }

  // 未回答の質問の一覧（任意扱いのタブは除く）
  function missingItems() {
    var missing = [];
    DATA.tabs.forEach(function (tab) {
      if (isTabOptional(tab)) return;
      if (tab.id === "skills") { if (!skillsAnswered()) missing.push({ tab: tab, qid: null, title: "使うスキル・プラグイン" }); return; }
      questionsOf(tab).forEach(function (q) { if (!isAnswered(q)) missing.push({ tab: tab, qid: q.id, title: q.title }); });
    });
    return missing;
  }

  function selectedOptionOf(qid) {
    var a = draft().answers[qid];
    return a && Array.isArray(a.selected) && a.selected.length ? a.selected[0] : "";
  }

  function buildMarkdown() {
    var d = draft();
    var includeUnanswered = !!d.includeUnanswered;
    var nameA = d.answers.name;
    var name = nameA && nameA.text.trim() ? nameA.text.trim() : "（名前未定）";
    var out = [];
    out.push("# プロジェクト質問書：" + name, "");
    out.push("作成日：" + today(), "");

    // 進め方の回答と連動させて矛盾を防ぐ
    var styleChoice = selectedOptionOf("style");
    var unknownChoice = selectedOptionOf("unknown");
    var hasGoalSuccess = !!(d.answers.success && d.answers.success.selected && d.answers.success.selected.length);

    out.push("## AIへのお願い");
    out.push("- この質問書に沿って、プロジェクトを進めてください。");
    if (styleChoice === "最後まで一気に作る") {
      out.push("- 方針の確認は最小限にし、まず動く形まで一気に仕上げてください。");
    } else if (styleChoice === "小さく作って見せながら直す") {
      out.push("- 最初に全体の方針を簡潔に示し、小さく動くものを作って確認を取りながら進めてください。");
    } else {
      out.push("- 作業を始める前に全体を読み、方針（構成・技術・手順）を示して確認を取ってから着手してください。");
    }
    if (unknownChoice === "おすすめ案で進めて、あとで報告する") {
      out.push("- 細かい不明点はおすすめ案で進めて構いません（判断した内容はあとで報告してください）。");
    } else {
      out.push("- 回答どうしで矛盾があるときや前提が足りないときは、推測で決めずに質問してください。");
    }
    if (hasUndecidedAnswer()) {
      out.push("- 「" + UNDECIDED + "」の項目は、選択肢ごとの長所・短所とおすすめを示して確認してください。");
    }
    // 未回答は「該当なし」ではなく「書き忘れ・まだ決めていない」かもしれない。AIに確かめてもらう
    var missingCount = missingItems().length;
    if (missingCount) {
      var where = includeUnanswered ? "「未回答」と書いた項目" : "末尾の「未回答の項目」";
      out.push(unknownChoice === "おすすめ案で進めて、あとで報告する"
        ? "- " + where + "は、作業に関係するものだけおすすめ案で進め、決めた内容をあとで報告してください。"
        : "- " + where + "は、まだ決めていないか書き忘れです。作業に関係するものは、おすすめ案を示して確認してください。");
    }
    if (hasGoalSuccess || includeUnanswered) {
      out.push("- 「ゴール」の完成の条件は、報告の前に一つずつ自分で確認してください。");
    }
    out.push("");

    var secNo = 0;
    DATA.tabs.forEach(function (tab) {
      if (tab.id === "skills") {
        var sk = d.skills;
        var hasSkillContent = skillsAnswered() || !!(sk.memo && sk.memo.trim());
        if (!includeUnanswered && !hasSkillContent) return;
        secNo += 1;
        out.push("## " + secNo + ". " + tab.title);
        out.push(buildSkillsMarkdown());
        return;
      }
      var qs = questionsOf(tab);
      var targetQs = includeUnanswered ? qs : qs.filter(isAnswered);
      if (!targetQs.length) return;
      secNo += 1;
      out.push("## " + secNo + ". " + tab.title);
      targetQs.forEach(function (q) {
        out.push("### " + q.title);
        out.push(answerLines(q).join("\n"), "");
      });
    });

    // 未回答を省いたときは、項目名だけを末尾にまとめて残す（AIが抜けに気づけるように）
    if (!includeUnanswered && missingCount) {
      out.push("## 未回答の項目");
      out.push(missingItems().map(function (m) { return m.tab.title + "／" + m.title; }).join("、"), "");
    }
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function buildSkillsMarkdown() {
    var sk = draft().skills;
    var lines = ["### 使ってほしいスキル・プラグイン"];
    if (!sk.selected.length) lines.push("- 指定なし");
    sk.selected.forEach(function (n) {
      var s = findSkill(n);
      lines.push("- `" + n + "`" + (s && s.desc ? "：" + s.desc : ""));
    });
    lines.push("");
    if (sk.selected.length) {
      lines.push("- 指定したスキルがこの環境にない場合は、説明に沿った同等の手順で代替すること");
    }
    lines.push(sk.auto
      ? "- 上記以外のスキルも、必要と判断したら使ってよい（使ったら報告すること）"
      : "- 上記以外のスキルを使うときは、先に確認すること");
    lines.push("");
    if (sk.memo && sk.memo.trim()) {
      lines.push("### スキルの使い方の指示", sk.memo.trim(), "");
    }
    return lines.join("\n");
  }

  function fileName() {
    var nameA = draft().answers.name;
    var base = nameA && nameA.text.trim() ? nameA.text.trim() : "project";
    // Windows のファイル名に使えない文字を置き換える
    base = base.replace(/[\\\/:*?"<>|\s]+/g, "_").slice(0, 60);
    return base + "-brief.md";
  }

  function renderOutput() {
    var d = draft();
    var md = buildMarkdown();
    var fname = fileName();
    panelEl.appendChild(el("h2", { text: "出力" }));
    panelEl.appendChild(el("p", { class: "lead", text: "回答を AI が読みやすい Markdown にまとめました。コピーして貼るか、ファイルで保存してください。" }));

    var howto = el("ol", { class: "howto" }, [
      el("li", {}, ["「.md で保存」して、新しいプロジェクトのフォルダに置く（", el("code", { text: fname }), "）"]),
      el("li", {}, ["AIに「", el("code", { text: fname + " を読んで、足りない点を質問してから作業を始めて" }), "」と伝える"]),
      el("li", { text: "ファイルを置かない場合は「コピー」してチャットに貼る" })
    ]);
    panelEl.appendChild(howto);

    // 未回答の質問へのリンク（該当タブ・該当質問カードまでジャンプ）
    var missing = missingItems();
    if (missing.length) {
      var list = el("p", { class: "unanswered-list" }, ["未回答 " + missing.length + " 件（未回答のままでも出力できます）："]);
      missing.forEach(function (m, i) {
        if (i) list.appendChild(document.createTextNode("、"));
        list.appendChild(el("button", { type: "button", onclick: function () { switchTab(m.tab.id, m.qid); } }, [m.tab.title + "／" + m.title]));
      });
      panelEl.appendChild(list);
    }

    var toast = el("span", { class: "toast", "aria-live": "polite" });
    var area = el("textarea", { class: "output", readonly: true, "aria-label": "出力された Markdown" });
    area.value = md;

    var incCb = el("input", { type: "checkbox", id: "out-include-unanswered" });
    incCb.checked = !!d.includeUnanswered;
    incCb.addEventListener("change", function () {
      d.includeUnanswered = incCb.checked;
      save();
      md = buildMarkdown();
      area.value = md;
    });
    panelEl.appendChild(el("div", { class: "output-opt" }, [
      el("label", { class: "check-line", for: "out-include-unanswered" }, [incCb, "未回答の項目も出力に含める"])
    ]));

    var copyBtn = el("button", {
      type: "button", class: "btn",
      onclick: function () {
        var currentMd = area.value;
        function done() { toast.textContent = "コピーしました"; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(currentMd).then(done, function () { fallbackCopy(area); done(); });
        } else { fallbackCopy(area); done(); }
      }
    }, [icon("copy"), "コピー"]);

    var dlBtn = el("button", {
      type: "button", class: "btn ghost",
      onclick: function () {
        var currentMd = area.value;
        var currentName = fileName();
        var blob = new Blob([currentMd], { type: "text/markdown;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = el("a", { href: url, download: currentName });
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast.textContent = currentName + " を保存しました";
      }
    }, [icon("download"), ".md で保存"]);

    panelEl.appendChild(el("div", { class: "output-actions" }, [copyBtn, dlBtn, toast]));
    panelEl.appendChild(area);
  }

  // 古いブラウザ向けのコピー
  function fallbackCopy(area) {
    area.focus();
    area.select();
    try { document.execCommand("copy"); } catch (e) { /* 失敗したら手で選んでもらう */ }
  }

  /* ---------- 下書き操作と全体のボタン ---------- */
  draftSelectEl.addEventListener("change", function () {
    store.activeDraftId = draftSelectEl.value;
    presetNotice = "";
    save(); render();
  });

  document.getElementById("btn-new-draft").addEventListener("click", function () {
    var id = newId("d");
    store.drafts[id] = blankDraft(id);
    store.activeDraftId = id;
    presetNotice = "";
    save(); render();
  });

  document.getElementById("btn-dup-draft").addEventListener("click", function () {
    var copy = JSON.parse(JSON.stringify(draft()));
    var id = newId("d");
    copy.id = id;
    if (copy.answers && copy.answers.name && copy.answers.name.text && copy.answers.name.text.trim()) {
      copy.answers.name.text = copy.answers.name.text.trim() + "（コピー）";
    }
    store.drafts[id] = normalizeDraft(copy, id);
    store.activeDraftId = id;
    presetNotice = "";
    save(); render();
  });

  delDraftBtn.addEventListener("click", function () {
    var ids = Object.keys(store.drafts);
    if (ids.length <= 1) return;
    var cur = draft();
    if (!confirm("下書き「" + draftTitle(cur) + "」を削除しますか？")) return;
    delete store.drafts[store.activeDraftId];
    store.activeDraftId = Object.keys(store.drafts)[0];
    presetNotice = "";
    save(); render();
  });

  document.getElementById("btn-clear").addEventListener("click", function () {
    if (!confirm("この下書きの回答を消しますか？（自分で足した選択肢・質問・スキルや他の下書きは残ります）")) return;
    var d = draft();
    d.answers = {};
    d.skills = { selected: [], auto: false, memo: "" };
    d.activeTab = DATA.tabs[0].id;
    d.appliedPreset = "";
    presetNotice = "";
    save(); render();
  });

  /* ---------- JSON バックアップ（書き出し・読み込み） ---------- */
  var backupToast = document.getElementById("backup-toast");
  var importFileInput = document.getElementById("import-json-file");

  document.getElementById("btn-export-json").addEventListener("click", function () {
    var json = JSON.stringify(store, null, 2);
    var fname = "project-brief-backup-" + today() + ".json";
    var blob = new Blob([json], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = el("a", { href: url, download: fname });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    backupToast.textContent = fname + " を書き出しました";
  });

  document.getElementById("btn-import-json").addEventListener("click", function () {
    importFileInput.value = "";
    importFileInput.click();
  });

  importFileInput.addEventListener("change", function () {
    var file = importFileInput.files && importFileInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        var isValidV2 = parsed && parsed.version === 2 && parsed.drafts && typeof parsed.drafts === "object";
        var isValidV1 = parsed && typeof parsed === "object" && parsed.answers && typeof parsed.answers === "object";
        if (!isValidV2 && !isValidV1) {
          alert("プロジェクト質問書のバックアップ形式ではありません。");
          return;
        }
        if (!confirm("ファイルの内容で現在の下書きと設定を置き換えますか？")) return;
        store = normalizeStore(parsed);
        presetNotice = "";
        save(); render();
        backupToast.textContent = "設定と下書きを読み込みました";
      } catch (e) {
        alert("JSON ファイルを読み込めませんでした。ファイル形式を確認してください。");
      }
    };
    reader.readAsText(file, "utf-8");
  });

  render();
})();
