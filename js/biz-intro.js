(function () {
  var root = document.getElementById("biz-intro");
  if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var DURATION = 54500;
  var TEXT_UPS = ["OpenAI", "DeepSeek", "Gemini", "Anthropic"];
  var IMAGE_UPS = ["GPT Image", "Seedream", "FLUX", "Nano Banana"];
  var VIDEO_UPS = ["Veo", "Kling", "Seedance", "Sora"];
  var USER = "上海今天天气怎么样？";
  var BOT = "上海今天多云，气温 8 到 15 度，出门记得带一件外套。";
  var PLAYED = "jumeng-biz-intro-played";
  var VOICE = {
    open: "我是聚梦 API，能做什么？",
    "c-text": "接下来看文本对话。",
    ask: "客户在问上海今天的天气。",
    send: "点一下发送。",
    reply: "回答回到对话框。",
    mix: "可以再附上图片或视频，对话框会识别出来。",
    many: "很多请求可以同时进来，再分到不同上游。",
    "c-image": "接下来看生图。",
    image: "点一下生成图片。",
    "image-ok": "图片回来了，点一下可以放大。",
    "c-video": "接下来看生视频。",
    video: "点一下生成视频。",
    "video-ok": "成片回来了，点一下可以播放。",
    "c-peer": "接下来看对方接入。",
    peer: "对方也是中转站，接入聚梦 API。"
  };
  var svg = document.getElementById("biz-svg");
  var stage = document.getElementById("biz-stage");
  var title = document.getElementById("biz-title");
  var copy = document.getElementById("biz-copy");
  var kicker = document.getElementById("biz-kicker");
  var phase = document.getElementById("biz-phase");
  var progress = document.getElementById("biz-progress");
  var steps = [].slice.call(document.querySelectorAll("#biz-steps li"));
  var ups = [].slice.call(document.querySelectorAll(".biz-up"));
  var SVGNS = "http://www.w3.org/2000/svg";
  var timers = [];
  var closed = false;
  var paused = false;
  var origin = 0;
  var elapsed = 0;
  var typeTimer = 0;
  var typeState = null;
  var sceneToken = 0;
  var enlargeTimer = 0;
  var cursor = document.getElementById("biz-cursor");
  var viewer = document.getElementById("biz-viewer");
  var viewVideo = document.getElementById("biz-viewer-video");
  var sub = document.getElementById("biz-sub");
  var subText = document.getElementById("biz-sub-text");
  var replay = document.getElementById("biz-replay");
  var voice = new Audio();
  var speakToken = 0;
  var told = false;
  voice.preload = "auto";

  var scenes = [
    { at: 0, cls: "is-hub", step: "", kicker: "我们的业务", title: "我是聚梦 API，能做什么？", copy: "先看一条请求怎么走。看懂以后，再看带上图片和视频，最后看很多请求同时处理。" },
    { at: 2500, cls: "is-flow is-text is-one is-typing", step: "text", kicker: "文本模型", title: "先看一条文本请求", copy: "客户在问上海今天的天气。上游已经摆着多家，这次还没发出去。", voice: "ask", input: USER, ups: TEXT_UPS },
    { at: 6000, cls: "is-flow is-text is-one is-sent", step: "text", kicker: "文本模型", title: "点一下发送", copy: "点一下发送，这句天气问题转到 DeepSeek。", voice: "send", click: "send", ups: TEXT_UPS },
    { at: 9800, cls: "is-flow is-text is-one is-sent is-reply", step: "text", kicker: "文本模型", title: "回答回到对话框", copy: "DeepSeek 答完，天气说明沿原路回到对话框。", voice: "reply", bot: BOT, ups: TEXT_UPS },
    { at: 14200, cls: "is-flow is-text is-multi is-sent is-reply", step: "text", kicker: "文本模型", title: "同一条线，可以带图和视频", copy: "客户可以在文字之外再附上图片或视频，对话框会把它们识别出来。", voice: "mix", ups: TEXT_UPS },
    { at: 17800, cls: "is-flow is-text is-many is-sent is-reply", step: "text", kicker: "文本模型", title: "看懂以后，很多请求一起走", copy: "多个人、多句话可以同时进来，我们再分到不同上游。", voice: "many", ups: TEXT_UPS },
    { at: 21400, cls: "is-flow is-image is-one", step: "image", kicker: "生图模型", title: "先看生图", copy: "鼠标点生成之后，这次发给 Seedream。", voice: "image", card: "生图", cardVoice: "c-image", click: "go-image", ups: IMAGE_UPS },
    { at: 25000, cls: "is-flow is-image is-one is-success", step: "image", kicker: "生图模型", title: "图片回来了", copy: "生成成功后点一下，图片再放大。", voice: "image-ok", enlarge: "image", ups: IMAGE_UPS },
    { at: 30200, cls: "is-flow is-image is-multi is-success", step: "image", kicker: "生图模型", title: "可以再带一张参考图", copy: "文字加参考图，一起发给 Seedream。", ups: IMAGE_UPS },
    { at: 33400, cls: "is-flow is-image is-many is-success", step: "image", kicker: "生图模型", title: "多张图可以同时生成", copy: "几条生图请求一起进来，再分到不同的生图上游。", ups: IMAGE_UPS },
    { at: 37000, cls: "is-flow is-video is-one", step: "video", kicker: "生视频模型", title: "先看生视频", copy: "鼠标点生成之后，这次发给 Kling。", voice: "video", card: "生视频", cardVoice: "c-video", click: "go-video", ups: VIDEO_UPS },
    { at: 40600, cls: "is-flow is-video is-one is-success", step: "video", kicker: "生视频模型", title: "成片回来了", copy: "生成成功后点一下，视频再放大播放。", voice: "video-ok", enlarge: "video", ups: VIDEO_UPS },
    { at: 45800, cls: "is-flow is-video is-multi is-success", step: "video", kicker: "生视频模型", title: "可以带首帧和参考视频", copy: "文字、首帧图、参考视频一起发给 Kling。", ups: VIDEO_UPS },
    { at: 49000, cls: "is-flow is-video is-many is-success", step: "video", kicker: "生视频模型", title: "多条视频请求同时处理", copy: "多条成片任务一起进来，再分到不同的视频上游。", ups: VIDEO_UPS },
    { at: 52200, cls: "is-flow is-partner", step: "partner", kicker: "接入关系", title: "对方也是中转站，接入我们", copy: "他们自己的客户先进入他们。他们再接入聚梦 API，由我们继续转发上游。", voice: "peer", card: "对方接入", cardVoice: "c-peer", ups: ["", "上游模型", "", ""] }
  ];

  var portrait = false;
  var movers = [].slice.call(stage.querySelectorAll(".biz-app, .biz-node"));
  var savedPlace = movers.map(function (el) {
    return { el: el, left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height, minHeight: el.style.minHeight };
  });

  function curve(x1, y1, x2, y2) {
    var dx = Math.max(70, (x2 - x1) * 0.45);
    return "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
  }

  function curveV(x1, y1, x2, y2) {
    var dy = y2 - y1;
    var bend = Math.max(36, Math.abs(dy) * 0.45);
    var dir = dy >= 0 ? 1 : -1;
    return "M " + x1 + " " + y1 + " C " + x1 + " " + (y1 + dir * bend) + ", " + x2 + " " + (y2 - dir * bend) + ", " + x2 + " " + y2;
  }

  function addPacket(d, back) {
    var dot = document.createElement("span");
    dot.className = "biz-packet" + (back ? " is-back" : "");
    dot.style.offsetPath = "path('" + d + "')";
    dot.style.webkitOffsetPath = dot.style.offsetPath;
    dot.style.animationDelay = (back ? "-1.2s" : "0s");
    stage.appendChild(dot);
    return dot;
  }

  function addLink(name, x1, y1, x2, y2) {
    var d = portrait ? curveV(x1, y1, x2, y2) : curve(x1, y1, x2, y2);
    var path = document.createElementNS(SVGNS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", "biz-line");
    path.dataset.link = name;
    svg.appendChild(path);
    addPacket(d, false).dataset.link = name;
    addPacket(d, true).dataset.link = name;
  }

  function clearBoard() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    stage.querySelectorAll(".biz-packet").forEach(function (el) { el.remove(); });
  }

  function put(el, left, top, extra) {
    if (!el) return;
    el.style.left = left + "px";
    el.style.top = top + "px";
    el.style.width = extra && extra.w ? extra.w + "px" : "";
    el.style.height = extra && extra.h ? extra.h + "px" : "";
    el.style.minHeight = extra && extra.minH ? extra.minH + "px" : "";
  }

  function restorePlaces() {
    savedPlace.forEach(function (item) {
      item.el.style.left = item.left;
      item.el.style.top = item.top;
      item.el.style.width = item.width;
      item.el.style.height = item.height;
      item.el.style.minHeight = item.minHeight;
    });
  }

  function draw() {
    addLink("app", 364, 310, 556, 310);
    addLink("u0", 724, 310, 905, 150);
    addLink("u1", 724, 310, 905, 310);
    addLink("u2", 724, 310, 905, 430);
    addLink("u3", 724, 310, 905, 540);
    addLink("e0", 160, 214, 212, 290);
    addLink("e1", 160, 406, 212, 330);
    addLink("peer", 360, 310, 556, 310);
  }

  function drawPortrait() {
    var ends = stage.querySelectorAll(".biz-end");
    stage.querySelectorAll(".biz-app").forEach(function (el) { put(el, 16, 0, { w: 388, h: 320 }); });
    put(stage.querySelector(".biz-hub"), 210, 430, { w: 128, minH: 128 });
    put(ups[0], 74, 690, { w: 124 });
    put(ups[1], 210, 575, { w: 164 });
    put(ups[2], 210, 690, { w: 124 });
    put(ups[3], 346, 690, { w: 124 });
    put(ends[0], 112, 80, { w: 150 });
    put(ends[1], 308, 80, { w: 150 });
    put(stage.querySelector(".biz-peer"), 210, 220, { w: 160 });
    addLink("app", 210, 320, 210, 430);
    addLink("u1", 210, 430, 210, 575);
    addLink("u0", 210, 430, 74, 690);
    addLink("u2", 210, 430, 210, 690);
    addLink("u3", 210, 430, 346, 690);
    addLink("e0", 112, 80, 210, 220);
    addLink("e1", 308, 80, 210, 220);
    addLink("peer", 210, 220, 210, 430);
  }

  function applyLayout() {
    portrait = window.matchMedia("(max-width: 720px)").matches;
    stage.classList.toggle("is-portrait", portrait);
    if (portrait) {
      stage.style.width = "420px";
      stage.style.height = "740px";
      svg.setAttribute("viewBox", "0 0 420 740");
      svg.style.width = "420px";
      svg.style.height = "740px";
    } else {
      stage.style.width = "";
      stage.style.height = "";
      svg.setAttribute("viewBox", "0 0 1100 620");
      svg.style.width = "";
      svg.style.height = "";
      restorePlaces();
    }
    clearBoard();
    if (portrait) drawPortrait();
    else draw();
    syncLines();
    fit();
  }

  function fillList(id, items) {
    var list = document.getElementById(id);
    list.innerHTML = "";
    items.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
  }

  function stopType() {
    if (typeTimer) clearTimeout(typeTimer);
    typeTimer = 0;
    typeState = null;
  }

  function typeInto(el, text, ms) {
    stopType();
    el.classList.remove("is-done");
    typeState = { el: el, text: text, i: 0, ms: ms };
    pump();
  }

  function pump() {
    if (!typeState || closed || paused) return;
    typeState.i += 1;
    typeState.el.textContent = typeState.text.slice(0, typeState.i);
    if (typeState.i < typeState.text.length) typeTimer = window.setTimeout(pump, typeState.ms);
    else typeState.el.classList.add("is-done");
  }

  function syncLines() {
    var typing = root.classList.contains("is-typing");
    var partner = root.classList.contains("is-partner");
    var many = root.classList.contains("is-many");
    var model = root.classList.contains("is-text") || root.classList.contains("is-image") || root.classList.contains("is-video");
    var single = root.classList.contains("is-one") || root.classList.contains("is-multi");
    var back = root.classList.contains("is-reply") || root.classList.contains("is-success") || partner;
    var on = {
      app: model && !typing && !partner,
      u0: many,
      u1: !typing && (single || many || partner),
      u2: many,
      u3: many,
      e0: partner,
      e1: partner,
      peer: partner
    };
    stage.querySelectorAll("[data-link]").forEach(function (el) {
      var show = !!on[el.dataset.link];
      var isBack = el.classList.contains("is-back");
      el.classList.toggle("is-on", show && (!isBack || back));
      if (isBack) el.classList.toggle("is-hold", !(show && back));
    });
  }

  function stagePoint(el) {
    var sr = stage.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    var scale = sr.width / (portrait ? 420 : 1100) || 1;
    return {
      x: (r.left + r.width / 2 - sr.left) / scale,
      y: (r.top + r.height / 2 - sr.top) / scale
    };
  }

  function clickAt(el, done) {
    if (!el || !cursor) { if (done) done(); return; }
    var p = stagePoint(el);
    cursor.style.transition = "none";
    cursor.style.left = (p.x + 28) + "px";
    cursor.style.top = (p.y + 22) + "px";
    cursor.classList.add("is-on");
    cursor.classList.remove("is-down");
    window.requestAnimationFrame(function () {
      cursor.style.transition = "";
      cursor.style.left = (p.x - 4) + "px";
      cursor.style.top = (p.y - 12) + "px";
      window.setTimeout(function () {
        if (closed) return;
        cursor.classList.add("is-down");
        el.classList.add("is-hit");
        window.setTimeout(function () {
          cursor.classList.remove("is-down");
          el.classList.remove("is-hit");
          if (done) done();
        }, 280);
      }, 520);
    });
  }

  function speak(id, done) {
    speakToken += 1;
    var token = speakToken;
    var text = VOICE[id] || "";
    if (subText) subText.textContent = text;
    if (sub) sub.hidden = !text;
    if (portrait) window.requestAnimationFrame(fit);
    function end() {
      if (token !== speakToken) return;
      speakToken += 1;
      voice.onended = null;
      voice.onerror = null;
      if (done) done();
    }
    try { voice.pause(); } catch (err) {}
    if (!text) { end(); return; }
    voice.onended = end;
    voice.onerror = end;
    voice.src = "audio/" + id + ".mp3";
    var playing = voice.play();
    if (playing && playing.catch) playing.catch(end);
    window.setTimeout(end, 9000);
  }

  function playCard(html, voiceId, done) {
    if (cursor) cursor.classList.remove("is-on", "is-down");
    var card = document.getElementById("biz-open-card");
    card.querySelector("b").innerHTML = html;
    root.classList.remove("is-open-hide");
    root.classList.add("is-opening");
    card.style.animation = "none";
    void card.offsetWidth;
    card.style.animation = "";
    var opened = Date.now();
    speak(voiceId, function () {
      var wait = Math.max(0, 1500 - (Date.now() - opened));
      window.setTimeout(function () {
        if (closed) return;
        root.classList.add("is-open-hide");
        window.setTimeout(function () {
          if (closed) return;
          root.classList.remove("is-opening", "is-open-hide");
          if (done) done();
        }, 680);
      }, wait);
    });
  }

  function show(scene) {
    if (scene.card && !scene._cardDone) {
      scene._cardDone = true;
      sceneToken += 1;
      pause();
      playCard(scene.card, scene.cardVoice || "", function () {
        if (closed) return;
        show(scene);
        resume();
      });
      return;
    }
    sceneToken += 1;
    var token = sceneToken;
    var hold = root.classList.contains("is-paused") ? " is-paused" : "";
    root.className = "biz-intro is-play " + scene.cls + hold;
    if (scene.click === "send") root.classList.remove("is-sent");
    kicker.textContent = scene.kicker;
    title.textContent = scene.title;
    copy.textContent = scene.copy;
    if (phase) phase.textContent = "";
    steps.forEach(function (step) {
      step.classList.toggle("is-on", step.getAttribute("data-step") === scene.step);
    });
    var singleRoute = root.classList.contains("is-one") || root.classList.contains("is-multi");
    if (scene.ups) {
      ups.forEach(function (node, i) {
        node.querySelector("b").textContent = scene.ups[i] || "";
        node.classList.toggle("is-live", !singleRoute || i === 1);
      });
    }
    if (scene.input) typeInto(document.getElementById("biz-input"), scene.input, 90);
    if (scene.bot) typeInto(document.getElementById("biz-bot-text"), scene.bot, 68);
    speak(scene.voice || "");
    syncLines();
    if (scene.click) {
      var clickEl = scene.click === "send" ? document.querySelector(".biz-send")
        : scene.click === "go-image" ? document.querySelector(".biz-image .biz-go")
        : scene.click === "go-video" ? document.querySelector(".biz-video .biz-go")
        : null;
      window.setTimeout(function () {
        if (token !== sceneToken || closed) return;
        clickAt(clickEl, function () {
          if (token !== sceneToken || closed) return;
          if (scene.click === "send") {
            root.classList.add("is-sent");
            stopType();
            document.getElementById("biz-user-text").textContent = USER;
            document.getElementById("biz-input").textContent = "";
            syncLines();
          }
          window.setTimeout(function () { if (cursor) cursor.classList.remove("is-on"); }, 700);
        });
      }, 360);
    }
    if (scene.enlarge) {
      window.setTimeout(function () {
        if (token !== sceneToken || closed || paused) return;
        var el = scene.enlarge === "image"
          ? document.querySelector(".biz-image .biz-canvas")
          : document.querySelector(".biz-video .biz-player");
        clickAt(el, function () {
          if (token !== sceneToken || closed) return;
          openViewer(scene.enlarge);
          if (enlargeTimer) clearTimeout(enlargeTimer);
          enlargeTimer = window.setTimeout(function () {
            enlargeTimer = 0;
            if (!viewer.hidden) closeViewer();
          }, 2300);
        });
      }, 700);
    }
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function close() {
    if (closed || paused) return;
    var started = Date.now();
    (function waitVoice() {
      if (closed || paused) return;
      var speaking = !!(voice && voice.src && !voice.ended && !voice.paused);
      if (speaking && Date.now() - started < 12000) {
        window.setTimeout(waitVoice, 200);
        return;
      }
      window.setTimeout(function () {
        if (!closed && !paused) finish();
      }, 800);
    })();
  }

  function schedule() {
    clearTimers();
    scenes.forEach(function (scene) {
      if (scene.at <= elapsed) return;
      timers.push(window.setTimeout(function () { show(scene); }, scene.at - elapsed));
    });
    if (elapsed < DURATION) timers.push(window.setTimeout(close, DURATION - elapsed));
  }

  function pause() {
    if (paused || closed) return;
    paused = true;
    elapsed += Date.now() - origin;
    clearTimers();
    if (typeTimer) clearTimeout(typeTimer);
    root.classList.add("is-paused");
  }

  function resume() {
    if (!paused || closed) return;
    paused = false;
    origin = Date.now();
    root.classList.remove("is-paused");
    schedule();
    pump();
  }

  function openViewer(kind) {
    if (closed) return;
    if (kind === "image" && !root.classList.contains("is-image")) return;
    if (kind === "video" && !root.classList.contains("is-video")) return;
    if (!root.classList.contains("is-success")) return;
    pause();
    if (cursor) cursor.classList.remove("is-on");
    try { voice.pause(); } catch (err) {}
    viewer.className = "biz-viewer is-" + kind;
    viewer.hidden = false;
    if (kind === "video") {
      viewVideo.currentTime = 0;
      var playing = viewVideo.play();
      if (playing && playing.catch) playing.catch(function () {});
    }
  }

  function closeViewer() {
    if (viewer.hidden) return;
    viewVideo.pause();
    viewer.hidden = true;
    viewer.className = "biz-viewer";
    if (voice.src && !voice.ended) {
      var again = voice.play();
      if (again && again.catch) again.catch(function () {});
    }
    resume();
  }

  function stopPlayback() {
    clearTimers();
    stopType();
    if (enlargeTimer) clearTimeout(enlargeTimer);
    enlargeTimer = 0;
    speakToken += 1;
    try { voice.pause(); } catch (err) {}
    viewVideo.pause();
    if (cursor) cursor.classList.remove("is-on", "is-down");
    viewer.hidden = true;
    viewer.className = "biz-viewer";
  }

  var foldTimer = 0;

  function finish() {
    if (closed) return;
    closed = true;
    stopPlayback();
    try { sessionStorage.setItem(PLAYED, "1"); } catch (err) {}
    if (replay) {
      replay.hidden = false;
      var br = replay.getBoundingClientRect();
      var ir = root.getBoundingClientRect();
      if (br.width) root.style.transformOrigin = (br.left + br.width / 2 - ir.left) + "px " + (br.top + br.height / 2 - ir.top) + "px";
    }
    root.classList.remove("is-gate");
    root.classList.add("is-fold");
    foldTimer = window.setTimeout(function () {
      foldTimer = 0;
      root.hidden = true;
      root.className = "biz-intro";
      root.style.transformOrigin = "";
      document.body.classList.remove("biz-lock");
      if (!told) {
        told = true;
        document.dispatchEvent(new CustomEvent("biz-intro-done"));
      }
    }, 720);
  }

  function fit() {
    var wrap = stage.parentElement;
    if (!wrap.clientWidth || !wrap.clientHeight) return;
    var sw = portrait ? 420 : 1100;
    var sh = portrait ? 740 : 620;
    stage.style.transform = "scale(" + Math.min(wrap.clientWidth / sw, wrap.clientHeight / sh) + ")";
  }

  fillList("biz-text-queue", ["上海今天天气", "翻译这封邮件", "总结会议纪要"]);
  fillList("biz-image-queue", ["室内人像", "产品主图", "海报底图"]);
  fillList("biz-video-queue", ["白猫走路", "产品旋转", "门店门口"]);
  [].slice.call(document.querySelectorAll(".biz-attach video, .biz-clips video, #biz-open-video video")).forEach(function (clip) {
    clip.addEventListener("loadeddata", function () { try { clip.currentTime = 0.15; } catch (err) {} });
  });
  document.getElementById("biz-open-image").addEventListener("click", function () { openViewer("image"); });
  document.getElementById("biz-open-video").addEventListener("click", function () { openViewer("video"); });
  document.getElementById("biz-viewer-x").addEventListener("click", closeViewer);
  viewer.addEventListener("click", function (event) { if (event.target === viewer) closeViewer(); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !viewer.hidden) closeViewer();
  });

  function startFlow() {
    if (closed) return;
    elapsed = scenes[1].at;
    var flow = DURATION - elapsed;
    progress.style.setProperty("--biz-ms", flow + "ms");
    root.style.setProperty("--biz-ms", flow + "ms");
    origin = Date.now();
    show(scenes[1]);
    schedule();
  }

  function begin() {
    if (foldTimer) clearTimeout(foldTimer);
    foldTimer = 0;
    closed = false;
    paused = false;
    elapsed = 0;
    origin = 0;
    scenes.forEach(function (scene) { scene._cardDone = false; });
    stopPlayback();
    document.getElementById("biz-user-text").textContent = "";
    document.getElementById("biz-bot-text").textContent = "";
    document.getElementById("biz-bot-text").classList.remove("is-done");
    document.getElementById("biz-input").textContent = "";
    if (subText) subText.textContent = "";
    if (sub) sub.hidden = true;
    root.className = "biz-intro";
    root.style.transformOrigin = "";
    root.hidden = false;
    if (replay) replay.hidden = true;
    document.body.classList.add("biz-lock");
    fit();
    playCard("我是聚梦 API<br>能做什么？", "open", function () {
      playCard("文本对话", "c-text", function () { startFlow(); });
    });
  }

  function onResize() {
    var next = window.matchMedia("(max-width: 720px)").matches;
    if (next !== portrait) applyLayout();
    else fit();
  }
  applyLayout();
  window.addEventListener("resize", onResize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
  document.getElementById("biz-skip").addEventListener("click", finish);
  document.getElementById("biz-start").addEventListener("click", begin);
  if (replay) replay.addEventListener("click", begin);
  var seen = false;
  try { seen = sessionStorage.getItem(PLAYED) === "1"; } catch (err) {}
  if (seen) {
    if (replay) replay.hidden = false;
  } else {
    root.className = "biz-intro is-gate";
    root.hidden = false;
    document.body.classList.add("biz-lock");
    window.requestAnimationFrame(function () { fit(); window.requestAnimationFrame(fit); });
  }
})();
