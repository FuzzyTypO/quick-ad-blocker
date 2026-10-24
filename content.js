(async () => {
  if ((await chrome.storage.local.get("on")).on === false) return;

  // YouTube: skip / fast-forward video ads.
  if (location.hostname.endsWith("youtube.com")) {
    setInterval(() => {
      const player = document.querySelector(".html5-video-player");
      if (!player || !player.classList.contains("ad-showing")) return;
      document.querySelector(".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern")?.click();
      const v = player.querySelector("video");
      if (v && isFinite(v.duration)) { v.muted = true; v.currentTime = v.duration; }
    }, 300);
  }
})();
