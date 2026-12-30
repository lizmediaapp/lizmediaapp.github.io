(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const picker = document.querySelector('.task-picker');
  const toast = document.getElementById('toast');
  let timer;

  function choose() {
    const value = picker.querySelector(':checked').value;
    for (const pane of document.querySelectorAll('[data-task]')) {
      pane.hidden = pane.dataset.task !== value;
      if (pane.hidden) pane.querySelector('details').open = false;
    }
    toast.textContent = '';
  }
  function followLink() {
    const pane = document.getElementById(location.hash.slice(1));
    if (pane?.hasAttribute('data-task')) {
      picker.querySelector('input[value="'+pane.dataset.task+'"]').checked = true;
    }
    choose();
  }
  picker.hidden = false;
  picker.addEventListener('change',() => {
    choose();
    const hash = '#'+document.querySelector('[data-task]:not([hidden])').id;
    document.querySelector('.lang').hash = hash;
    if (location.protocol !== 'file:') history.replaceState(null,'',hash);
  });
  addEventListener('hashchange',followLink);
  addEventListener('pageshow',followLink);
  followLink();

  async function copy(event) {
    const task = event.currentTarget.closest('.handoff');
    const prompt = task.querySelector('[data-prompt]');
    const text = prompt.textContent;
    try {
      await navigator.clipboard.writeText(text);
      toast.textContent = en ? 'Copied. Paste it into your AI client.' : '已复制，可直接粘贴给 AI';
    } catch {
      task.querySelector('details').open = true;
      const range = document.createRange();
      range.selectNodeContents(prompt);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      prompt.scrollIntoView({block:'nearest'});
      toast.textContent = en ? 'Prompt selected. Copy the highlighted text.' : '已选中完整内容，请复制选中文字';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { toast.textContent = ''; }, 3200);
  }
  for (const button of document.querySelectorAll('[data-act=copy]')) {
    button.addEventListener('click',copy);
  }
})();
