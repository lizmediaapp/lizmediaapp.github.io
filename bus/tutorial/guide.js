(() => {
  const flow = document.querySelector('.lb-flow');
  const steps = [...flow.querySelectorAll('section')];
  const previous = flow.querySelector('.lb-prev');
  const next = flow.querySelector('.lb-next');
  const desktop = matchMedia('(min-width: 960px)');
  const en = document.documentElement.lang === 'en';
  const nextLabel = next.textContent;
  let current = 0;
  flow.style.setProperty('--count', steps.length);

  function show(index, focus = false) {
    current = index;
    steps.forEach((step, i) => {
      const active = current === i;
      step.classList.toggle('lb-active', active);
      const link = step.querySelector('h2 a');
      if (active && desktop.matches) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    previous.disabled = current === 0;
    next.textContent = current === steps.length - 1 ? (en ? 'First step' : '回到第一步') : nextLabel;
    if (focus) {
      const link = steps[index].querySelector('h2 a');
      link.focus({ preventScroll: true });
      if (flow.getBoundingClientRect().top < 0) flow.scrollIntoView({ block: 'start' });
    }
  }

  function select(index, focus) {
    show(index, focus);
    history.replaceState(history.state, '', '#' + steps[index].id);
  }

  steps.forEach((step, i) => {
    step.querySelector('h2 a').addEventListener('click', event => {
      if (!desktop.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(i, true);
    });
  });
  previous.addEventListener('click', () => select(current - 1, true));
  next.addEventListener('click', () => select((current + 1) % steps.length, true));
  const fromHash = () => show(Math.max(0, steps.findIndex(step => '#' + step.id === location.hash)));
  window.addEventListener('hashchange', fromHash);
  desktop.addEventListener('change', () => {
    show(current);
    if (!desktop.matches && location.hash === '#' + steps[current].id) steps[current].scrollIntoView();
  });
  fromHash();
  flow.classList.add('lb-steps');

  // Keep the image link usable without a dialog or JavaScript.
  const viewer = document.querySelector('.viewer');
  if (!viewer.showModal) return;
  const viewport = viewer.querySelector('.viewer-body');
  const zoom = viewer.querySelector('.magnify');
  const image = document.createElement('div');
  image.className = 'viewer-image';
  viewport.append(image);

  function magnify(expand) {
    image.classList.toggle('zoomed', expand);
    zoom.textContent = expand ? (en ? 'Fit to window' : '适应窗口') : (en ? 'Zoom in' : '放大');
    if (expand) {
      // The focus box is measured from each edge of the full desktop screenshot.
      const [top, right, bottom, left] = image.style.getPropertyValue('--focus-box').trim().split(/\s+/).map(parseFloat);
      viewport.scrollLeft = image.offsetWidth * (100 + left - right) / 200 - viewport.clientWidth / 2;
      viewport.scrollTop = image.offsetHeight * (100 + top - bottom) / 200 - viewport.clientHeight / 2;
    }
  }
  function toggleZoom() { magnify(!image.classList.contains('zoomed')); }
  zoom.addEventListener('click', toggleZoom);
  image.addEventListener('click', toggleZoom);
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  flow.addEventListener('click', event => {
    const link = event.target.closest('.lb-image, .lb-zoom');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const step = link.closest('section');
    const screenshot = step.querySelector('img').cloneNode();
    screenshot.loading = 'eager';
    image.style.setProperty('--focus-box', step.style.getPropertyValue('--focus-box'));
    image.replaceChildren(screenshot);
    viewer.querySelector('.viewer-bar span').textContent = step.querySelector('figcaption span').textContent;
    viewer.querySelector('a').href = link.href;
    viewer.showModal();
    magnify(!desktop.matches);
  });
})();
