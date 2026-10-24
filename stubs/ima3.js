// Fake Google IMA (video ad) SDK: reports "no ads available" so players go straight to the show.
(() => {
  const noop = () => {};
  class Emitter {
    constructor() { this.l = {}; }
    addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
    removeEventListener(t, f) { this.l[t] = (this.l[t] || []).filter(x => x !== f); }
    fire(t, e) { (this.l[t] || []).forEach(f => { try { f(e); } catch (_) {} }); }
  }
  class AdError {
    getErrorCode() { return 1009; } getMessage() { return "No ads"; } getType() { return "adLoadError"; }
    getInnerError() { return null; } getVastErrorCode() { return 303; }
  }
  class AdErrorEvent {
    constructor() { this.type = "adError"; }
    getError() { return new AdError(); } getUserRequestContext() { return {}; }
  }
  AdErrorEvent.Type = { AD_ERROR: "adError" };
  class ImaSdkSettings {
    constructor() { return new Proxy(this, { get: (t, p) => (p in t ? t[p] : noop) }); }
  }
  class AdsLoader extends Emitter {
    getSettings() { return new ImaSdkSettings(); }
    contentComplete() {} destroy() {}
    requestAds() { setTimeout(() => this.fire("adError", new AdErrorEvent()), 0); }
  }
  class AdDisplayContainer { initialize() {} destroy() {} }

  window.google = window.google || {};
  window.google.ima = {
    AdDisplayContainer, AdsLoader, AdsRequest: class {}, AdsRenderingSettings: class {},
    AdErrorEvent, AdError, ImaSdkSettings, settings: new ImaSdkSettings(), VERSION: "3.0.0",
    AdEvent: { Type: new Proxy({}, { get: (t, p) => String(p).toLowerCase() }) },
    AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: "adsManagerLoaded" } },
    ViewMode: { NORMAL: "normal", FULLSCREEN: "fullscreen" }, UiElements: {}
  };
})();
