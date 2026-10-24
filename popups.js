// Runs in the page itself (every frame, including embedded video players).
// 1. Stops pop-under ad tags by their fingerprint, so it works even when the ad network moves to a new domain.
// 2. Blocks cross-site pop-up windows and hidden "click-jacking" links.
// Everything patched still reports itself as native code, so pages can't easily tell it was changed.
(() => {
  const toString = Function.prototype.toString;
  const disguised = new Map();
  const disguise = (fake, real) => { disguised.set(fake, toString.call(real)); return fake; };
  const fakeToString = { toString() { return disguised.has(this) ? disguised.get(this) : toString.call(this); } }.toString;
  disguised.set(fakeToString, toString.call(toString));
  Function.prototype.toString = fakeToString;

  const site = location.hostname.split(".").slice(-2).join(".");
  const isCrossSite = url => {
    try { return !new URL(url, location.href).hostname.endsWith(site); } catch (e) { return false; }
  };

  // --- 1. Ad-tag fingerprint (Monetag / PropellerAds style: <script data-zone="…" src="…/tag.min.js">) ---
  const AD_SCRIPT = /\/(tag\.min\.js|pfe\/current\/|sw\.js\?zone)|[?&]zoneid=|rtmark\.net|luugy\.com|llvpn\.com/i;
  const looksLikeAd = (el, url) =>
    el instanceof HTMLScriptElement && url && isCrossSite(url) && (el.dataset.zone || AD_SCRIPT.test(url));

  const srcDesc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
  Object.defineProperty(HTMLScriptElement.prototype, "src", {
    ...srcDesc,
    set: disguise({ set src(v) { if (!looksLikeAd(this, String(v))) srcDesc.set.call(this, v); } }
      .__lookupSetter__("src"), srcDesc.set)
  });
  const setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = disguise({ setAttribute(name, value) {
    if (String(name).toLowerCase() === "src" && looksLikeAd(this, String(value))) return;
    return setAttr.call(this, name, value);
  } }.setAttribute, setAttr);

  // --- 2. Pop-up windows ---
  const open = window.open;
  window.open = disguise({ open(url, ...rest) {
    if (url === undefined || url === "" || !isCrossSite(url)) return open.call(this, url, ...rest);
    return null;
  } }.open, open);

  // Hidden links that open an ad in a new tab when you click anywhere on the page.
  const click = HTMLElement.prototype.click;
  HTMLElement.prototype.click = disguise({ click() {
    if (this instanceof HTMLAnchorElement && this.target === "_blank" && !this.isConnected && isCrossSite(this.href)) return;
    return click.call(this);
  } }.click, click);
  addEventListener("click", e => {
    const a = e.target instanceof Element && e.target.closest("a[target=_blank]");
    if (!a || !isCrossSite(a.href)) return;
    const r = a.getBoundingClientRect();
    const st = getComputedStyle(a);
    // invisible or full-screen overlay links are ad traps, not real links
    const invisible = st.opacity === "0" || st.visibility === "hidden";
    const coversPage = r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9;
    if (invisible || coversPage) { e.preventDefault(); e.stopImmediatePropagation(); a.remove(); }
  }, true);
})();
