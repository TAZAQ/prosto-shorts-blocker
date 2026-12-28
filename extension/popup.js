const toggle = document.getElementById('enabled');
const statusText = document.getElementById('status');

function show(enabled) {
  toggle.checked = enabled;
  toggle.disabled = false;
  statusText.textContent = enabled
    ? 'Shorts are hidden. Shorts links open your Subscriptions feed.'
    : 'Shorts are visible. Open the link again to watch a Short.';
}

chrome.storage.local.get({ enabled: true })
  .then(settings => show(settings.enabled))
  .catch(() => { statusText.textContent = 'Could not load your preference. Reopen this popup.'; });

toggle.addEventListener('change', async () => {
  const enabled = toggle.checked;
  toggle.disabled = true;
  try {
    const saved = await chrome.runtime.sendMessage({ enabled });
    if (!saved) throw new Error('Could not update blocking');
    show(enabled);
  } catch {
    show(!enabled);
    statusText.textContent = 'Could not save your preference. Please try again.';
  }
});
