(() => {
  const controls = document.getElementById('vendor-search-controls');
  const query = document.getElementById('vendor-query');
  const status = document.getElementById('vendor-result-count');
  const records = [...document.querySelectorAll('#vendor-grid [data-record-id]')];
  if (!controls || !query || !status) return;

  const labels = records.map(record => record.textContent.toLowerCase());
  function update() {
    const words = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    records.forEach((record, index) => {
      const matches = words.every(word => labels[index].includes(word));
      record.hidden = !matches;
      if (matches) count++;
    });
    status.textContent = count ? count + (count === 1 ? ' vendor' : ' vendors') : 'No vendors match. Try a different company or capability.';
  }

  query.addEventListener('input', update);
  update();
  controls.hidden = false;
})();
