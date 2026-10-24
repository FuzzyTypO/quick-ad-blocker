// Click the toolbar icon to toggle blocking on/off.
// A fresh blocklist is downloaded once a day so newly appearing ad servers get blocked too.
const LIST_URL = "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=nohtml&showintro=0&mimetype=plaintext";
const LIST_RULE_ID = 5000;

async function isOn() { return (await chrome.storage.local.get("on")).on !== false; }

async function apply(on) {
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    on ? { enableRulesetIds: ["ads"] } : { disableRulesetIds: ["ads"] });

  const { domains = [] } = await chrome.storage.local.get("domains");
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [LIST_RULE_ID],
    addRules: on && domains.length ? [{
      id: LIST_RULE_ID, priority: 1, action: { type: "block" },
      condition: { requestDomains: domains, resourceTypes: ["sub_frame", "script", "image", "xmlhttprequest", "media", "ping", "other"] }
    }] : []
  });

  // Pop-up blocker runs inside the page itself (bypasses site security policies that block injected scripts).
  const registered = await chrome.scripting.getRegisteredContentScripts({ ids: ["popups"] });
  if (registered.length) await chrome.scripting.unregisterContentScripts({ ids: ["popups"] });
  if (on) {
    await chrome.scripting.registerContentScripts([{
      id: "popups", js: ["popups.js"], matches: ["<all_urls>"], runAt: "document_start", world: "MAIN", allFrames: true
    }]);
  }

  chrome.action.setBadgeText({ text: on ? "ON" : "OFF" });
  chrome.action.setBadgeBackgroundColor({ color: on ? "#2e7d32" : "#888" });
}

async function updateList() {
  try {
    const text = await (await fetch(LIST_URL, { cache: "no-store" })).text();
    const domains = [...new Set(text.split(/\s+/).map(d => d.trim().toLowerCase())
      .filter(d => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)))].slice(0, 20000);
    if (domains.length > 100) { // ignore broken/empty downloads
      await chrome.storage.local.set({ domains, updated: Date.now() });
      await apply(await isOn());
    }
  } catch (e) { console.warn("Blocklist update failed:", e); }
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({ on: true });
  await apply(true);
  chrome.alarms.create("update-list", { periodInMinutes: 24 * 60 });
  updateList();
});
chrome.runtime.onStartup.addListener(async () => apply(await isOn()));
chrome.alarms.onAlarm.addListener(a => { if (a.name === "update-list") updateList(); });
chrome.action.onClicked.addListener(async () => {
  const on = !(await isOn());
  await chrome.storage.local.set({ on });
  apply(on);
});
