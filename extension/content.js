(() => {
  let enabled;
  let redirecting = false;

  // Some search filters and channel tabs have only a text label, without a URL.
  const labels = 'yt-chip-cloud-chip-renderer, ytm-chip-cloud-chip-renderer, ' +
    'yt-tab-shape, tp-yt-paper-tab, ytd-search-filter-renderer, ytm-pivot-bar-item-renderer';
  function mark(element) {
    element.toggleAttribute('data-prosto-shorts-label', /^shorts$/i.test(element.textContent.trim()));
  }
  const observer = new MutationObserver(changes => {
    for (const { target, addedNodes } of changes) {
      const element = target.nodeType === 3 ? target.parentElement : target;
      const owner = element?.closest?.(labels);
      if (owner) mark(owner);
      for (const node of addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(labels)) mark(node);
        if (node.childElementCount) node.querySelectorAll(labels).forEach(mark);
      }
    }
  });

  function checkRoute() {
    if (enabled && !redirecting && /^\/shorts(?:\/|$)/i.test(location.pathname)) {
      redirecting = true;
      location.replace('/feed/subscriptions');
    }
  }

  function apply(value) {
    if (value !== enabled) {
      observer.disconnect();
      if (value) {
        document.querySelectorAll(labels).forEach(mark);
        observer.observe(document, { childList: true, subtree: true, characterData: true });
      }
    }
    enabled = value;
    document.documentElement?.toggleAttribute('data-prosto-block-shorts', enabled);
    checkRoute();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) apply(changes.enabled.newValue ?? true);
  });
  chrome.storage.local.get({ enabled: true }).then(settings => {
    if (enabled === undefined) apply(settings.enabled);
  });

  // At document_start the root element may not exist yet.
  document.addEventListener('DOMContentLoaded', () => {
    if (enabled !== undefined) apply(enabled);
  }, { once: true });
  // YouTube changes the URL without reloading the document.
  window.navigation?.addEventListener('currententrychange', checkRoute);
  document.addEventListener('yt-navigate-finish', checkRoute);
  window.addEventListener('popstate', checkRoute);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    redirecting = false;
    chrome.storage.local.get({ enabled: true }).then(settings => apply(settings.enabled));
  });
})();
