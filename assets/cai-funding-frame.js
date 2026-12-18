// Match the CUAI article frame to the exercise, including expanded answers.
const fundingReader = document.querySelector('iframe[data-cai-funding-reader]');

if (fundingReader && 'ResizeObserver' in window) {
  let observer;
  function observeReader() {
    const exercise = fundingReader.contentDocument?.querySelector('.cai-practice');
    if (!exercise) return;
    observer?.disconnect();
    const fitReader = () => {
      fundingReader.height = String(Math.ceil(exercise.getBoundingClientRect().height) + 2);
    };
    fitReader();
    observer = new ResizeObserver(fitReader);
    observer.observe(exercise);
  }
  fundingReader.addEventListener('load', observeReader);
  observeReader();
}
