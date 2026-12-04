(() => {
  const publication = document.getElementById('reminder-publication');
  const cadence = document.getElementById('reminder-cadence');
  const text = document.getElementById('reminder-text');
  const button = document.getElementById('copy-reminder');
  const status = document.getElementById('reminder-status');
  function updateReminder() {
    const name = publication.selectedOptions[0].textContent;
    const link = new URL(publication.value, 'https://creditunionainews.com').href;
    text.value = cadence.value + ' in my local time, remind me to read ' + name + '. Send me just this link: ' + link;
    status.textContent = '';
  }
  publication.addEventListener('change', updateReminder);
  cadence.addEventListener('change', updateReminder);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.value);
    } catch {
      text.focus();
      text.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* The selected text can still be copied manually. */ }
      if (!copied) {
        status.textContent = 'Reminder selected. Use your device’s Copy command.';
        return;
      }
    }
    status.textContent = 'Copied. Paste the reminder into your AI.';
  });
  updateReminder();
  button.hidden = false;
})();
