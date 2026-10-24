// Fake AdSense loader: marks ad slots as "filled" so the page doesn't notice.
(() => {
  const mark = () => document.querySelectorAll("ins.adsbygoogle").forEach(i => {
    i.setAttribute("data-adsbygoogle-status", "done");
    i.setAttribute("data-ad-status", "filled");
  });
  window.adsbygoogle = { loaded: true, push: mark };
  mark();
})();
