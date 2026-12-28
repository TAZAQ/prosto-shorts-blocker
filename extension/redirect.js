// Handle direct visits before YouTube responds. In-page routes stay in content.js.
const redirect = {
  id: 1,
  condition: {
    regexFilter: '^https://(www\\.|m\\.)?youtube\\.com/shorts([/?#]|$)',
    resourceTypes: ['main_frame'],
    requestMethods: ['get'],
  },
  action: {
    type: 'redirect',
    redirect: { transform: { path: '/feed/subscriptions', query: '', fragment: '' } },
  },
};

function setRedirect(enabled) {
  return chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [redirect.id],
    addRules: enabled ? [redirect] : [],
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  const { enabled } = await chrome.storage.local.get({ enabled: true });
  await setRedirect(enabled);
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || typeof message?.enabled !== 'boolean') return;
  const { enabled } = message;
  setRedirect(enabled)
    .then(() => chrome.storage.local.set({ enabled }))
    .then(() => reply(true))
    .catch(async () => {
      const saved = await chrome.storage.local.get({ enabled: true });
      await setRedirect(saved.enabled).catch(() => {});
      reply(false);
    });
  return true;
});
