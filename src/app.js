(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const source = byId('source');
  const preview = byId('articlePreview');
  const paper = byId('paper');
  const title = byId('articleTitle');
  const staticMode = byId('staticMode');
  const copyBody = byId('copyBody');
  const copyTitle = byId('copyTitle');
  const replay = byId('replayEffects');
  const importFile = byId('importFile');
  const dropZone = byId('dropZone');
  const importStatus = byId('importStatus');
  const status = byId('status');
  const imageNote = byId('imageNote');
  const themeChoices = byId('themeChoices');
  const themes = window.articleThemes;
  let themeKey = 'gridBlue';
  let current;
  let pendingSelection;
  let importRun = 0;

  function setStatus(text) {
    status.textContent = text;
    status.hidden = !text;
  }

  function render() {
    const theme = themes[themeKey];
    current = window.renderArticle(source.value, themeKey, staticMode.checked);
    paper.style.cssText = theme.paperStyles || '';
    paper.style.setProperty('--paper-bg', theme.colors.background);
    paper.classList.toggle('has-paper', Boolean(theme.paperStyles));
    title.textContent = current.title;
    title.style.cssText = theme.styles.h1;
    byId('articleHeading').hidden = !current.title;
    copyTitle.hidden = !current.title;
    preview.innerHTML = current.html;
    const storyboard = preview.querySelector('.wx-role-steps');
    if (storyboard) (storyboard.closest('.wx-swipe') || storyboard).id = 'storyboard';
    if (location.protocol === 'file:') {
      for (const image of preview.querySelectorAll('img')) {
        const bundled = image.src.match(/^https:\/\/yuzhongfanxing\.github\.io\/WeChat\/assets\/(preview-(?:before|after)|quiz-(?:clue|answer)|boy-(?:coding|idea|thinking|cheer))\.png$/);
        if (bundled) image.src = new URL(`./assets/${bundled[1]}.png`, location.href);
      }
    }
    const hasBody = Boolean(preview.textContent.trim() || preview.querySelector('img,hr,svg'));
    byId('empty').hidden = hasBody || Boolean(current.title);
    copyBody.disabled = !hasBody;
    replay.hidden = !current.effects.flow && !current.effects.reveal && !current.effects.quiz;
    imageNote.hidden = !current.externalImageCount;
    imageNote.textContent = current.externalImageCount
      ? `正文有 ${current.externalImageCount} 张网络图片。粘贴后请用手机预览确认图片。`
      : '';
    pendingSelection = undefined;
    setStatus('');
  }

  function chooseTheme(key) {
    themeKey = key;
    for (const button of themeChoices.children) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === key));
    }
    render();
  }

  for (const [key, theme] of Object.entries(themes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme';
    button.dataset.themeChoice = key;
    button.textContent = theme.name;
    button.style.setProperty('--swatch', theme.swatch || theme.colors.accent);
    button.addEventListener('click', () => chooseTheme(key));
    themeChoices.append(button);
  }

  function selectForCopy(node, article) {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
    pendingSelection = { node, article };
    setStatus('已选中，按 Ctrl+C（Mac 用 ⌘C）复制');
  }

  document.addEventListener('copy', (event) => {
    const selection = window.getSelection();
    if (!pendingSelection || !event.clipboardData || selection.rangeCount !== 1) return;
    const range = selection.getRangeAt(0);
    const { node, article } = pendingSelection;
    if (range.startContainer !== node || range.endContainer !== node ||
        range.startOffset !== 0 || range.endOffset !== node.childNodes.length) return;
    if (article) {
      event.clipboardData.setData('text/html', article.html);
      event.clipboardData.setData('text/plain', article.plain);
      event.preventDefault();
    }
    pendingSelection = undefined;
    setStatus(article ? '正文已复制，可以粘贴到公众号。' : '标题已复制。');
  });

  copyBody.addEventListener('click', async () => {
    const article = current;
    try {
      const clipboard = new ClipboardItem({
        'text/html': new Blob([article.html], { type: 'text/html' }),
        'text/plain': new Blob([article.plain], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([clipboard]);
      if (article === current) setStatus('正文已复制，可以粘贴到公众号。');
    } catch {
      if (article === current) selectForCopy(preview, article);
    }
  });

  copyTitle.addEventListener('click', async () => {
    const article = current;
    try {
      await navigator.clipboard.writeText(article.title);
      if (article === current) setStatus('标题已复制。');
    } catch {
      if (article === current) selectForCopy(title, null);
    }
  });

  async function importMarkdown(file) {
    if (!file) return;
    const run = ++importRun;
    if (!/\.(md|markdown|mdown|txt)$/i.test(file.name)) {
      importStatus.textContent = '请选择 .md、.markdown、.mdown 或 .txt 文件。';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      importStatus.textContent = '这个文件超过 2 MB。可以先复制其中一段 Markdown 到原稿区。';
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (run !== importRun) return;
      const utf16LE = bytes[0] === 255 && bytes[1] === 254;
      const utf16BE = bytes[0] === 254 && bytes[1] === 255;
      const encoding = utf16LE ? 'utf-16le' : utf16BE ? 'utf-16be' : 'utf-8';
      const markdown = new TextDecoder(encoding, { fatal: true }).decode(bytes);
      source.value = markdown;
      importStatus.textContent = `已导入 ${file.name}`;
      render();
      if (matchMedia('(max-width: 830px)').matches) dropZone.scrollIntoView({ block: 'start' });
    } catch {
      if (run === importRun) importStatus.textContent = '文件读取失败。请另存为 UTF-8 后重新导入。';
    }
  }

  byId('openImport').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', () => {
    const file = importFile.files[0];
    importFile.value = '';
    void importMarkdown(file);
  });
  for (const type of ['dragenter', 'dragover']) {
    dropZone.addEventListener(type, (event) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      dropZone.classList.add('dragging');
    });
  }
  dropZone.addEventListener('dragleave', (event) => {
    if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove('dragging');
  });
  dropZone.addEventListener('drop', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    dropZone.classList.remove('dragging');
    void importMarkdown(event.dataTransfer.files[0]);
  });

  source.addEventListener('input', () => {
    ++importRun;
    render();
  });
  preview.addEventListener('keydown', (event) => {
    const trigger = event.target.closest('.wx-quiz-trigger');
    if (!trigger || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    trigger.querySelector('.wx-quiz-hit').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  staticMode.addEventListener('change', render);
  replay.addEventListener('click', render);
  function loadSample(interactive) {
    ++importRun;
    source.value = interactive ? window.quizMarkdown : window.sampleMarkdown;
    importStatus.textContent = interactive ? '已载入互动样稿。' : '在这里粘贴 Markdown，或拖入 .md 文件。';
    chooseTheme('gridBlue');
  }

  byId('loadSample').addEventListener('click', () => loadSample(false));
  byId('loadQuiz').addEventListener('click', () => loadSample(true));
  staticMode.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
  loadSample(new URLSearchParams(location.search).get('sample') === 'interactive');
  if (location.hash === '#storyboard') {
    window.addEventListener('load', () => byId('storyboard')?.scrollIntoView(), { once: true });
  }
})();
