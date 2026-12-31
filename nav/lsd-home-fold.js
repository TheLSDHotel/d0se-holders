/* lsd-home-fold.js — thelsdhotel.com HOME page only.
   Folds the "Join the Swarm" and "Room 333" promo cards into one thin strip under the top bar,
   collapsed by default, so landing shows the NFT sheet. Tap/click the strip to expand the full cards.
   Also makes sure the shared top bar's mobile MENU starts closed on every load.
   Plain JS, no dependencies. Safe to load on every page: it only acts on the home page ("/"). */
(function () {
  "use strict";
  if (window.__lsdHomeFold) return;
  window.__lsdHomeFold = true;

  var CSS =
    ".lsd-fold{position:relative;z-index:3;margin:.35rem .7rem .2rem;font-family:var(--font-mono,'Dosage Mono',monospace)}" +
    ".lsd-fold-strip{box-sizing:border-box;display:flex;align-items:center;gap:.45rem;width:100%;margin:0;padding:.22rem .3rem;" +
      "border:2px solid #4a2a40;background:#140810;color:#f4efe4;font:inherit;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}" +
    ".lsd-fold-strip:hover{border-color:#7a4a68}" +
    ".lsd-fold-strip:focus-visible{outline:2px solid #ffe14a;outline-offset:2px}" +
    ".lsd-fold-pill{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.35em;min-width:max-content;flex:none;" +
      "padding:.3rem .5rem;border:2px solid;background:#140810;font-size:12px;line-height:1;letter-spacing:.04em;white-space:nowrap;overflow:hidden}" +
    ".lsd-fold-pill.swarm{border-color:#3dff6a;color:#3dff6a;box-shadow:0 0 10px #3dff6a22}" +
    ".lsd-fold-pill.room{border-color:#c44dff;color:#ff4ad8;box-shadow:0 0 10px #c44dff22}" +
    ".lsd-fold-pill .lbl{overflow:hidden;text-overflow:ellipsis}" +
    ".lsd-fold-pill .arw{flex:none}" +
    ".lsd-fold-more{flex:none;margin-left:auto;display:inline-flex;align-items:center;gap:.3em;padding:0 .35rem;color:#ffe14a;font-size:12px;line-height:1;letter-spacing:.04em;white-space:nowrap}" +
    ".lsd-fold-cards{margin-top:.3rem}" +
    ".lsd-fold-cards[hidden]{display:none!important}" +
    ".lsd-fold-cards>aside.swarm-cta{margin:.1rem 0 .3rem}" +
    ".lsd-fold-cards>aside.room333-spot{margin:.1rem 0 .1rem}" +
    "@media (max-width:799px){.lsd-fold{margin:.3rem .4rem .15rem}.lsd-fold-strip{gap:.3rem;padding:.2rem .22rem}" +
      ".lsd-fold-pill{padding:.34rem .3rem;font-size:11px;letter-spacing:.02em}" +
      ".lsd-fold-more{padding:0 .15rem;font-size:11px}}" +
    "@media (max-width:389px){.lsd-fold-pill .long{display:none}}" +
    "@media (prefers-reduced-motion:no-preference){.lsd-fold-cards:not([hidden]){animation:lsdFoldIn .16s ease-out}}" +
    "@keyframes lsdFoldIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}";

  function isHome() {
    var p = location.pathname.replace(/\/index\.html$/, "/");
    // live site: "/". Local saved copy used for testing: "/thelsdhotel.com/" or "/thelsdhotel.com/index.html".
    return p === "/" || p === "/thelsdhotel.com" || p === "/thelsdhotel.com/";
  }

  function closeMenus() {
    document.querySelectorAll("lsd-nav").forEach(function (n) {
      if (window.lsdNav && typeof window.lsdNav.close === "function" && n.hasAttribute("data-open")) window.lsdNav.close();
      else n.removeAttribute("data-open");
    });
  }

  function build() {
    if (!isHome() || document.querySelector(".lsd-fold")) return;
    var swarm = document.querySelector("aside.swarm-cta");
    var room = document.querySelector("aside.room333-spot");
    if (!swarm || !room || swarm.parentNode !== room.parentNode) return;

    if (!document.getElementById("lsd-fold-css")) {
      var st = document.createElement("style");
      st.id = "lsd-fold-css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    var fold = document.createElement("div");
    fold.className = "lsd-fold";
    fold.setAttribute("data-open", "false");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lsd-fold-strip";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "lsd-fold-cards");
    btn.setAttribute("aria-label", "Show the Join the Swarm and Room 333 cards");
    btn.innerHTML =
      '<span class="lsd-fold-pill swarm"><span class="lbl">JOIN THE SWARM<span class="long"> · 90% ROYALTIES</span></span><span class="arw" aria-hidden="true">▸</span></span>' +
      '<span class="lsd-fold-pill room"><span class="lbl">ROOM 333</span><span class="arw" aria-hidden="true">▸</span></span>' +
      '<span class="lsd-fold-more" aria-hidden="true"><span class="more-txt">MORE</span><span class="more-ico">▾</span></span>';

    var cards = document.createElement("div");
    cards.className = "lsd-fold-cards";
    cards.id = "lsd-fold-cards";
    cards.hidden = true;

    swarm.parentNode.insertBefore(fold, swarm);
    fold.appendChild(btn);
    fold.appendChild(cards);
    cards.appendChild(swarm);
    cards.appendChild(room);

    function setOpen(open) {
      fold.setAttribute("data-open", open ? "true" : "false");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Hide the Join the Swarm and Room 333 cards" : "Show the Join the Swarm and Room 333 cards");
      cards.hidden = !open;
      btn.querySelector(".more-txt").textContent = open ? "LESS" : "MORE";
      btn.querySelector(".more-ico").textContent = open ? "▴" : "▾";
    }
    btn.addEventListener("click", function () { setOpen(fold.getAttribute("data-open") !== "true"); });
    fold.__setOpen = setOpen;
  }

  // Put the two cards back where they were (used when leaving the home page in the single-page app).
  function unbuild() {
    var fold = document.querySelector(".lsd-fold");
    if (!fold) return;
    var cards = fold.querySelector(".lsd-fold-cards");
    while (cards && cards.firstChild) fold.parentNode.insertBefore(cards.firstChild, fold);
    fold.parentNode.removeChild(fold);
  }

  function sync() {
    if (isHome()) build(); else unbuild();
  }

  function start() {
    closeMenus();
    sync();
    // The home content may render after this script runs, or appear later through client-side navigation.
    if (window.MutationObserver) {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; sync(); }, 50);
      }).observe(document.documentElement, { childList: true, subtree: true });
    }
    ["popstate", "lsd-nav:location"].forEach(function (n) { window.addEventListener(n, function () { setTimeout(sync, 0); }); });
    ["pushState", "replaceState"].forEach(function (fn) {
      var orig = history[fn];
      if (!orig || orig.__lsdFold) return;
      var wrapped = function () { var r = orig.apply(this, arguments); setTimeout(sync, 0); return r; };
      wrapped.__lsdFold = true;
      history[fn] = wrapped;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  // Back/forward cache restore: still land collapsed, with the menu closed.
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    closeMenus();
    var f = document.querySelector(".lsd-fold");
    if (f && f.__setOpen) f.__setOpen(false);
  });
})();
