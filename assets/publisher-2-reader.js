// Keep the canonical URL available for sharing, opening a new tab, and script-free navigation.
(() => {
  const front = document.getElementById('daily-edition');
  const reader = document.getElementById('complete-edition');
  if (!front || !reader) return;

  function openStory(hash, focus) {
    const story = document.getElementById(hash.slice(1));
    if (!story || !reader.contains(story) || !story.matches('article')) return false;
    reader.open = true;
    if (focus) story.focus({preventScroll: true});
    story.scrollIntoView({block: 'start'});
    return true;
  }

  front.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const card = link.closest('[data-edition-target]');
    if (!card) return;
    const hash = '#' + card.dataset.editionTarget;
    if (!openStory(hash, true)) return;
    event.preventDefault();
    if (location.hash !== hash) location.hash = hash;
  });
  function restore() {
    if (location.hash === '#daily-edition') reader.open = false;
    else openStory(location.hash, false);
  }
  window.addEventListener('hashchange', restore);
  restore();
})();
