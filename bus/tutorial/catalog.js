(() => {
  const catalog = document.querySelector('.catalog');
  const input = catalog.querySelector('input');
  const clear = catalog.querySelector('button');
  const status = catalog.querySelector('.matches');
  const topics = catalog.querySelector('.topics');
  const groups = [...catalog.querySelectorAll('.topic')];
  const en = document.documentElement.lang === 'en';
  const normalize = text => text.toLowerCase().replace(/[\s，、。「」？.,?!-]/g, '');
  const index = groups.flatMap(group => [...group.querySelectorAll('li')].map(row => ({
    row,
    text: normalize(group.querySelector('h2').textContent + row.textContent + (row.dataset.keywords || ''))
  })));

  function filter() {
    const words = input.value.split(/\s+/).map(normalize).filter(Boolean);
    let count = 0;
    for (const { row, text } of index) {
      row.hidden = !words.every(word => text.includes(word));
      if (!row.hidden) count++;
    }
    for (const group of groups) group.hidden = !group.querySelector('li:not([hidden])');
    topics.hidden = words.length > 0;
    clear.hidden = !input.value;
    status.textContent = !words.length ? '' : count
      ? (en ? count + (count === 1 ? ' guide found' : ' guides found') : '找到 ' + count + ' 篇指南')
      : (en ? 'No matches. Try “transfers” or “alerts”.' : '没有找到相关教程。试试「换乘」或「提醒」。');
  }
  clear.addEventListener('click', () => {
    input.value = '';
    filter();
    input.focus();
  });
  input.addEventListener('input', filter);
  window.addEventListener('pageshow', filter);
  catalog.querySelector('search').hidden = false;
  filter();
})();
