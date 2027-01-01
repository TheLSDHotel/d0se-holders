/*!
 * Dream Machine BBS teaser loader.
 * jsDelivr serves .html as text/plain, so this script fetches the teaser HTML,
 * gives it a <base> pointing at this folder on jsDelivr, and runs it inside an
 * iframe via srcdoc. Models, ANSI frames and backgrounds then load lazily from
 * jsDelivr (CORS enabled) only for the roll on screen.
 *
 * Usage:
 *   <div id="dream-machine-teaser"></div>
 *   <script src="https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@dm-teaser-v13/dream-machine-teaser/loader.js" defer><\/script>
 *
 * Optional attributes on the container:
 *   data-target="#id"   mount into another element
 *   data-base="https://..."  override the asset folder (testing)
 */
(function () {
  "use strict";
  if (window.DreamMachineTeaser && window.DreamMachineTeaser.__loaded) return;

  var self = document.currentScript;
  var scriptSrc = self && self.src ? self.src : "";
  var defaultBase = scriptSrc ? scriptSrc.replace(/[?#].*$/, "").replace(/\/[^\/]*$/, "") : "";

  function loadingMarkup() {
    return '<div class="dm-teaser-loading" aria-hidden="true" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#07040a;color:#e2ff3d;font:600 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;">LOADING DREAM MACHINE<span class="dm-dots"></span></div>';
  }

  function mount(container, opts) {
    opts = opts || {};
    if (!container) return null;
    if (container.__dmMounted) return container.__dmMounted;
    var base = (opts.base || container.getAttribute("data-base") || defaultBase).replace(/\/+$/, "");
    if (getComputedStyle(container).position === "static") container.style.position = "relative";
    container.insertAdjacentHTML("beforeend", loadingMarkup());
    var loadingEl = container.querySelector(".dm-teaser-loading");

    var iframe = document.createElement("iframe");
    iframe.title = "Dream Machine BBS teaser: interactive 3D CRT rig";
    iframe.setAttribute("allow", "fullscreen; autoplay");
    iframe.setAttribute("loading", "eager");
    iframe.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#07040a;opacity:0;transition:opacity .25s ease;";
    var handle = { iframe: iframe, base: base, ready: false };
    container.__dmMounted = handle;

    function fail(msg) {
      if (loadingEl) loadingEl.textContent = "DREAM MACHINE BBS · COMING SOON";
      try { container.dispatchEvent(new CustomEvent("dm-teaser-error", { detail: { message: String(msg) } })); } catch (e) {}
    }

    // v12: touch terminal mode. While connected on a phone the teaser asks the page to pin this
    // iframe over the visible area above the native keyboard (above the site top bar).
    var tmSaved = null, tmScroll = 0, tmLift = [];
    // v13: a position:fixed iframe is still trapped inside any ancestor stacking context
    // (on /bbs, main is position:relative; z-index:1), so the site top bar paints over the
    // terminal status bar. Lift those ancestors above the nav while terminal mode is on.
    function tmLiftOn() {
      tmLiftOff();
      var n = iframe.parentElement;
      while (n && n !== document.documentElement) {
        var cs = getComputedStyle(n);
        var trapped = cs.zIndex !== "auto" || cs.transform !== "none" || cs.filter !== "none" || cs.opacity !== "1" || cs.isolation === "isolate" || (cs.willChange && cs.willChange.indexOf("transform") >= 0);
        if (trapped) {
          tmLift.push({ el: n, z: n.style.zIndex, pos: n.style.position });
          if (cs.position === "static") n.style.position = "relative";
          n.style.zIndex = "2147483647";
        }
        n = n.parentElement;
      }
    }
    function tmLiftOff() {
      for (var i = 0; i < tmLift.length; i++) {
        tmLift[i].el.style.zIndex = tmLift[i].z;
        tmLift[i].el.style.position = tmLift[i].pos;
      }
      tmLift = [];
    }
    function tmPlace() {
      if (!tmSaved) return;
      var pvv = window.visualViewport;
      var top = pvv ? pvv.offsetTop : 0, left = pvv ? pvv.offsetLeft : 0;
      var w = pvv ? pvv.width : window.innerWidth, h = pvv ? pvv.height : window.innerHeight;
      iframe.style.position = "fixed";
      iframe.style.top = top + "px"; iframe.style.left = left + "px";
      iframe.style.width = w + "px"; iframe.style.height = h + "px";
      iframe.style.right = "auto"; iframe.style.bottom = "auto";
      iframe.style.zIndex = "2147483646";
    }
    function tmSet(on) {
      if (on && !tmSaved) {
        tmSaved = iframe.getAttribute("style") || "";
        tmScroll = window.scrollY || 0;
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        tmLiftOn();
        tmPlace();
      } else if (!on && tmSaved !== null) {
        iframe.setAttribute("style", tmSaved);
        tmLiftOff();
        tmSaved = null;
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
        try { window.scrollTo(0, tmScroll); } catch (e) {}
      }
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", tmPlace);
      window.visualViewport.addEventListener("scroll", tmPlace);
    }
    window.addEventListener("resize", tmPlace);

    window.addEventListener("message", function (ev) {
      if (ev.source !== iframe.contentWindow) return;
      var d = ev.data;
      if (d && d.source === "bbs-crt" && d.type === "bbs:terminal") { tmSet(!!d.on); return; }
      if (!d || d.source !== "bbs-crt") return;
      if (d.type === "bbs:ready" && !handle.ready) {
        handle.ready = true;
        if (handle.queue && handle.iframe.contentWindow) {
          handle.queue.forEach(function (m) { handle.iframe.contentWindow.postMessage(m, "*"); });
          handle.queue = [];
        }
        iframe.style.opacity = "1";
        if (loadingEl) loadingEl.remove();
        try { container.dispatchEvent(new CustomEvent("dm-teaser-ready", { detail: { seed: d.seed } })); } catch (e) {}
      }
      try { container.dispatchEvent(new CustomEvent("dm-teaser-state", { detail: d })); } catch (e) {}
    });

    function getHtml(url) {
      return fetch(url, { mode: "cors", credentials: "omit" }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      });
    }
    var htmlUrl = base + "/dream-machine-teaser.html";
    var rawUrl = htmlUrl.replace(/^https:\/\/cdn\.jsdelivr\.net\/gh\/TheLSDHotel\/d0se-holders@([^\/]+)\//, "https://raw.githubusercontent.com/TheLSDHotel/d0se-holders/$1/");
    getHtml(htmlUrl)
      .catch(function () { return rawUrl !== htmlUrl ? getHtml(rawUrl) : Promise.reject(new Error("load failed")); })
      .then(function (html) {
        var baseTag = '<base href="' + base + '/">';
        var baseScript = '<script>window.DM_TEASER_BASE=' + JSON.stringify(base) + ';</' + 'script>';
        if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, function (m) { return m + baseTag + baseScript; });
        else html = baseTag + baseScript + html;
        iframe.srcdoc = html;
        container.appendChild(iframe);
      })
      .catch(fail);
    return handle;
  }

  function reroll(container) {
    var h = container && container.__dmMounted;
    if (h && h.iframe.contentWindow) h.iframe.contentWindow.postMessage({ type: "bbs:seed", seed: Math.floor(Math.random() * 999999999) + 1 }, "*");
  }

  // v5: page API. show({seed}) puts that board's machine in the top preview (hangs up if connected),
  // connect()/hangup() drive the preview's BBS client. Calls made before the preview is ready are queued.
  function findContainer(c) {
    if (c && c.nodeType === 1) return c;
    if (typeof c === "string") return document.querySelector(c);
    return document.getElementById("dream-machine-teaser") || document.querySelector("[data-dream-machine-teaser]");
  }
  function send(container, msg) {
    var n = findContainer(container);
    var h = n && n.__dmMounted;
    if (!h) return false;
    if (h.ready && h.iframe.contentWindow) h.iframe.contentWindow.postMessage(msg, "*");
    else (h.queue = h.queue || []).push(msg);
    return true;
  }
  function show(opts) {
    opts = opts || {};
    var seed = Number(opts.seed);
    if (!isFinite(seed) || Math.floor(seed) !== seed || seed < 1 || seed > 4294967295) return false;
    var ok = send(opts.container, { type: "bbs:seed", seed: seed });
    if (opts.connect) send(opts.container, { type: "bbs:connect" });
    return ok;
  }
  function connect(container) { return send(container, { type: "bbs:connect" }); }
  function hangup(container) { return send(container, { type: "bbs:hangup" }); }

  function autoMount() {
    var nodes = document.querySelectorAll("#dream-machine-teaser, [data-dream-machine-teaser]");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var sel = n.getAttribute("data-target");
      mount(sel ? document.querySelector(sel) || n : n);
    }
  }

  window.DreamMachineTeaser = { __loaded: true, mount: mount, reroll: reroll, show: show, connect: connect, hangup: hangup, base: defaultBase };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();
})();
