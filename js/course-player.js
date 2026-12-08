(function () {
  var SLIDE_W = 1280;
  var SLIDE_H = 720;
  var STORAGE_KEY = "jumeng-course-player-v2";

  var META = {
    main: {
      title: "主课件",
      bg: { 30: "#0A0A0A" },
      groups: [
        { label: "开场", slides: [{ n: 1, title: "封面" }] },
        { label: "第一章 · 认识中转站", slides: [
          { n: 2, title: "我们公司的业务是什么？" },
          { n: 3, title: "我们处于产业链的什么位置？" },
          { n: 4, title: "商务人员每天需要做什么？" }
        ] },
        { label: "第二章 · API 协议", slides: [
          { n: 5, title: "什么是 API？" },
          { n: 6, title: "大模型有 4 种协议" },
          { n: 7, title: "国产主流模型支持哪些协议？" },
          { n: 8, title: "OpenAI Chat Completions" },
          { n: 9, title: "OpenAI Responses API" },
          { n: 10, title: "Anthropic Messages API" },
          { n: 11, title: "Google Gemini API" },
          { n: 12, title: "四种协议对比" },
          { n: 13, title: "协议兼容不等于官方能力完整支持" }
        ] },
        { label: "第三章 · 向上游采购", slides: [
          { n: 14, title: "上游供应商应该提供什么？" },
          { n: 15, title: "如何确认是否支持官方能力？" },
          { n: 16, title: "TPM、RPM、并发是什么？" },
          { n: 17, title: "TTFT、TPOT、TPS、QPS 是什么？" },
          { n: 18, title: "模型价格应该怎么问？" },
          { n: 19, title: "如何判断供应商是否可靠？" },
          { n: 20, title: "上游询价实战演练" },
          { n: 21, title: "采购前必须完成的确认事项" }
        ] },
        { label: "第四章 · 下游销售", slides: [
          { n: 22, title: "模型到底有哪些能力？" },
          { n: 23, title: "输入能力和输出能力不能混淆" },
          { n: 24, title: "如何制作模型能力产品卡？" },
          { n: 25, title: "如何根据客户需求推荐模型？" },
          { n: 26, title: "如何向下游客户介绍模型？" }
        ] },
        { label: "第五章 · 实战与红线", slides: [
          { n: 27, title: "案例一：声称支持 OpenAI 全协议" },
          { n: 28, title: "案例二：声称支持联网搜索" },
          { n: 29, title: "案例三：声称不限并发" },
          { n: 30, title: "六个禁止事项" }
        ] },
        { label: "第六章 · 流程与考核", slides: [
          { n: 31, title: "商务标准工作流程" },
          { n: 32, title: "培训考核" }
        ] }
      ]
    },
    billing: {
      title: "计费专题",
      bg: { 1: "#0E1A33" },
      groups: [
        { label: "开场", slides: [{ n: 1, title: "封面" }] },
        { label: "四类模型怎么计价", slides: [
          { n: 2, title: "四类模型，区别在哪？" },
          { n: 3, title: "先统一 token 口径" },
          { n: 4, title: "文本模型：按 token 计费" },
          { n: 5, title: "生图：按张、按 token、按分辨率" },
          { n: 6, title: "生图价格实例" },
          { n: 7, title: "生视频：四个变量决定价格" },
          { n: 8, title: "生视频价格实例" },
          { n: 9, title: "视频报价最容易漏算的三笔钱" },
          { n: 10, title: "生音频：按字符、分钟、次、秒" },
          { n: 11, title: "四类模型计费口径对照" }
        ] },
        { label: "怎么选模型", slides: [
          { n: 12, title: "如何找到价格合适、质量够用的模型" },
          { n: 13, title: "做一张可复核的评分表" },
          { n: 14, title: "用每个合格任务成本看性价比" }
        ] }
      ]
    }
  };

  var els = {
    outline: document.getElementById("outline"),
    seen: document.getElementById("seen-label"),
    stage: document.getElementById("stage"),
    scaler: document.getElementById("scaler"),
    label: document.getElementById("slide-label"),
    title: document.getElementById("slide-title"),
    prev: document.getElementById("prev"),
    next: document.getElementById("next"),
    scrub: document.getElementById("scrub"),
    restart: document.getElementById("restart"),
    fullscreen: document.getElementById("fullscreen"),
    note: document.getElementById("deck-note"),
    tabMain: document.getElementById("tab-main"),
    tabBilling: document.getElementById("tab-billing")
  };

  var decks = window.DECKS || {};
  var pageDeck = document.body.getAttribute("data-deck") === "billing" ? "billing" : "main";
  var state = load();

  function pageFor(deck) {
    return deck === "billing" ? "billing.html" : "course.html";
  }

  function load() {
    var fresh = {
      deck: "main",
      index: { main: 0, billing: 0 },
      seen: { main: {}, billing: {} }
    };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fresh;
      var saved = JSON.parse(raw);
      if (!saved || !saved.index || !saved.seen) return fresh;
      fresh.deck = saved.deck === "billing" ? "billing" : "main";
      fresh.index.main = clamp("main", saved.index.main || 0);
      fresh.index.billing = clamp("billing", saved.index.billing || 0);
      fresh.seen = saved.seen;
      return fresh;
    } catch (err) {
      return fresh;
    }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) {}
  }

  function slidesOf(deck) {
    return decks[deck] || [];
  }

  function clamp(deck, index) {
    var len = slidesOf(deck).length || 1;
    index = index | 0;
    if (index < 0) return 0;
    if (index > len - 1) return len - 1;
    return index;
  }

  function titleOf(deck, index) {
    var groups = META[deck].groups;
    var n = index + 1;
    for (var i = 0; i < groups.length; i++) {
      var slides = groups[i].slides;
      for (var j = 0; j < slides.length; j++) {
        if (slides[j].n === n) return slides[j].title;
      }
    }
    return "第 " + n + " 页";
  }

  function seenCount(deck) {
    var seen = state.seen[deck] || {};
    var n = 0;
    for (var key in seen) if (seen[key]) n += 1;
    return n;
  }

  function markSeen(deck, index) {
    if (!state.seen[deck]) state.seen[deck] = {};
    state.seen[deck][index] = 1;
  }

  function readHash() {
    var match = /^#(main|billing)\/(\d+)$/.exec(location.hash || "");
    if (!match || !slidesOf(match[1]).length) return null;
    return { deck: match[1], index: clamp(match[1], parseInt(match[2], 10) - 1) };
  }

  function fit() {
    var shell = document.querySelector(".player");
    var full = document.fullscreenElement === shell;
    var width = full ? shell.clientWidth - 36 : els.stage.clientWidth;
    if (!width) return;
    var scale = width / SLIDE_W;
    if (full) {
      var avail = shell.clientHeight - 36;
      var bar = shell.querySelector(".player-bar");
      var sub = shell.querySelector(".player-sub");
      if (bar) avail -= bar.offsetHeight + 12;
      if (sub) avail -= sub.offsetHeight + 8;
      if (els.note && !els.note.hidden) avail -= els.note.offsetHeight + 10;
      scale = Math.min(scale, Math.max(avail, 180) / SLIDE_H);
      els.stage.style.width = Math.round(SLIDE_W * scale) + "px";
      els.stage.style.margin = "0 auto";
    } else {
      els.stage.style.width = "";
      els.stage.style.margin = "";
    }
    els.scaler.style.transform = "scale(" + scale + ")";
    els.stage.style.height = Math.round(SLIDE_H * scale) + "px";
  }

  function renderOutline() {
    var deck = state.deck;
    var current = state.index[deck];
    var html = "";
    META[deck].groups.forEach(function (group) {
      html += '<p class="outline-chapter">' + group.label + "</p>";
      group.slides.forEach(function (slide) {
        var index = slide.n - 1;
        var currentAttr = index === current ? ' aria-current="true"' : "";
        var seenClass = state.seen[deck] && state.seen[deck][index] ? " is-seen" : "";
        html += '<button type="button" class="outline-item' + seenClass + '" data-index="' + index + '"' + currentAttr + ">" +
          '<span>' + String(slide.n).padStart(2, "0") + "</span>" + slide.title + "</button>";
      });
    });
    els.outline.innerHTML = html;
    var active = els.outline.querySelector('[aria-current="true"]');
    if (active) {
      var top = active.offsetTop;
      var bottom = top + active.offsetHeight;
      if (top < els.outline.scrollTop) els.outline.scrollTop = top - 8;
      else if (bottom > els.outline.scrollTop + els.outline.clientHeight) {
        els.outline.scrollTop = bottom - els.outline.clientHeight + 8;
      }
    }
  }

  function render() {
    var deck = state.deck;
    var slides = slidesOf(deck);
    var index = clamp(deck, state.index[deck]);
    state.index[deck] = index;
    markSeen(deck, index);
    var total = slides.length;
    var bg = (META[deck].bg && META[deck].bg[index + 1]) || "#ffffff";
    var title = titleOf(deck, index);

    els.scaler.innerHTML = slides[index] || "";
    var slide = els.scaler.querySelector(".ppt-slide");
    if (slide) slide.style.background = bg;
    els.stage.style.background = bg;
    els.stage.setAttribute("aria-label", "第 " + (index + 1) + " 页，" + title);

    els.label.textContent = (index + 1) + " / " + total;
    els.title.textContent = title;
    els.seen.textContent = "已看 " + seenCount(deck) + "/" + total;
    els.scrub.max = String(total);
    els.scrub.value = String(index + 1);
    document.title = title + " · 培训课件";

    var atStart = index === 0;
    var atEnd = index === total - 1;
    els.prev.disabled = deck === "main" && atStart;
    els.prev.textContent = deck === "billing" && atStart ? "返回主课件" : "上一页";
    if (!atEnd) els.next.textContent = "下一页";
    else if (deck === "main") els.next.textContent = "学习计费专题";
    else els.next.textContent = "去做询价与测试";

    if (els.tabMain) els.tabMain.setAttribute("aria-selected", deck === "main" ? "true" : "false");
    if (els.tabBilling) els.tabBilling.setAttribute("aria-selected", deck === "billing" ? "true" : "false");

    var bothDone = seenCount("main") === slidesOf("main").length && seenCount("billing") === slidesOf("billing").length;
    if (deck === "main" && atEnd) {
      els.note.hidden = false;
      els.note.textContent = "主课件最后一页。下一份是四类模型的计费和选型。";
    } else if (deck === "billing" && atEnd) {
      els.note.hidden = false;
      els.note.textContent = bothDone ? "两份课件都看过了。下一步用表格把询价和测试记下来。" : "计费专题最后一页。看完可以去做询价与测试。";
    } else {
      els.note.hidden = true;
      els.note.textContent = "";
    }

    renderOutline();
    fit();
    save();
  }

  function go(deck, index, replaceHash) {
    if (!slidesOf(deck).length) return;
    state.deck = deck;
    state.index[deck] = clamp(deck, index);
    var hash = "#" + deck + "/" + (state.index[deck] + 1);
    if ((location.hash || "") !== hash) {
      if (replaceHash) history.replaceState(null, "", hash);
      else history.pushState(null, "", hash);
    }
    render();
  }

  function next() {
    var deck = state.deck;
    var index = state.index[deck];
    if (index < slidesOf(deck).length - 1) go(deck, index + 1, false);
    else if (deck === "main") location.href = "billing.html";
    else location.href = "sheets.html";
  }

  function prev() {
    var deck = state.deck;
    var index = state.index[deck];
    if (index > 0) go(deck, index - 1, false);
    else if (deck === "billing") location.href = "course.html#main/31";
  }

  els.prev.addEventListener("click", prev);
  els.next.addEventListener("click", next);
  if (els.tabMain) els.tabMain.addEventListener("click", function () { go("main", state.index.main || 0, false); });
  if (els.tabBilling) els.tabBilling.addEventListener("click", function () { go("billing", state.index.billing || 0, false); });
  els.restart.addEventListener("click", function () { go(state.deck, 0, false); });
  els.scrub.addEventListener("input", function () {
    go(state.deck, parseInt(els.scrub.value, 10) - 1, true);
  });
  els.outline.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-index]");
    if (!button) return;
    go(state.deck, parseInt(button.getAttribute("data-index"), 10), false);
  });
  els.fullscreen.addEventListener("click", function () {
    var shell = document.querySelector(".player");
    if (!document.fullscreenElement) {
      (shell.requestFullscreen || shell.webkitRequestFullscreen).call(shell);
    } else {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
  });

  document.addEventListener("keydown", function (event) {
    var tag = (event.target && event.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      prev();
    } else if (event.key === "Home") {
      event.preventDefault();
      go(state.deck, 0, false);
    } else if (event.key === "End") {
      event.preventDefault();
      go(state.deck, slidesOf(state.deck).length - 1, false);
    } else if (event.key === "f" || event.key === "F") {
      event.preventDefault();
      els.fullscreen.click();
    }
  });

  window.addEventListener("popstate", function () {
    var fromHash = readHash();
    if (!fromHash) return;
    if (fromHash.deck !== pageDeck) {
      location.replace(pageFor(fromHash.deck) + "#" + fromHash.deck + "/" + (fromHash.index + 1));
      return;
    }
    state.deck = pageDeck;
    state.index[pageDeck] = fromHash.index;
    render();
  });

  var touchX = null;
  els.stage.addEventListener("touchstart", function (event) {
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  els.stage.addEventListener("touchend", function (event) {
    if (touchX == null) return;
    var dx = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) < 48) return;
    if (dx < 0) next();
    else prev();
  }, { passive: true });

  window.addEventListener("resize", fit);
  document.addEventListener("fullscreenchange", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.querySelector(".player"));

  if (!slidesOf(pageDeck).length) {
    els.scaler.innerHTML = '<p class="player-missing">课件内容没有加载出来。请确认 preview/decks.js 和本页在同一目录下打开。</p>';
    return;
  }

  var fromHash = readHash();
  if (fromHash && fromHash.deck !== pageDeck) {
    location.replace(pageFor(fromHash.deck) + "#" + fromHash.deck + "/" + (fromHash.index + 1));
    return;
  }
  state.deck = pageDeck;
  if (fromHash) state.index[pageDeck] = fromHash.index;
  go(pageDeck, state.index[pageDeck], true);
})();
