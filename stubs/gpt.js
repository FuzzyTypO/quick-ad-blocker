// Fake Google Publisher Tag: pages think ads loaded, nothing is shown.
(() => {
  const noop = () => {};
  const chain = new Proxy(noop, { get: (t, p) => (p === "then" ? undefined : () => chain), apply: () => chain });
  const pubads = new Proxy({}, { get: (t, p) => (p === "getSlots" ? () => [] : () => pubads) });
  const old = (window.googletag && window.googletag.cmd) || [];
  const gt = window.googletag = {
    apiReady: true, pubadsReady: true,
    cmd: { push: (...fns) => { fns.forEach(f => { try { f(); } catch (e) {} }); return 0; } },
    pubads: () => pubads, defineSlot: () => chain, defineOutOfPageSlot: () => chain,
    sizeMapping: () => chain, companionAds: () => chain, content: () => chain,
    display: noop, destroySlots: () => true, enableServices: noop, setAdIframeTitle: noop,
    getVersion: () => "", openConsole: noop
  };
  [].slice.call(old).forEach(f => gt.cmd.push(f));
})();
