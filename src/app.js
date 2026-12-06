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
  const imageFile = byId('imageFile');
  const localImageTools = byId('localImageTools');
  const localImageList = byId('localImageList');
  const localImageStatus = byId('localImageStatus');
  const dropZone = byId('dropZone');
  const importStatus = byId('importStatus');
  const status = byId('status');
  const imageNote = byId('imageNote');
  const themeChoices = byId('themeChoices');
  const themes = window.articleThemes;
  const aiPrompt = `请把我附上的原稿整理成可直接粘贴到微信公众号排版工作台的 Markdown。保留原稿的语气、事实、命令和链接。先看读者需要做什么，再从下面选最自然的一两种互动；普通段落照常排版。有些文章只需要静态排版。

可用的互动写法
- 技术教程、制作步骤或画面分层：写一个 ## 流程演示，下面放一组 3–5 项编号步骤。全栈蓝会把它排成横滑分镜。
- 游记、历史故事、项目复盘：写 ## 时间线 或 ## 里程碑，下面放 2–8 个列表项。每项用粗体日期或阶段开头，例如 - **清晨** 从湖边出发。
- 使用指南、活动说明、常见疑问：用两段相邻引用，分别以 > 问题： 和 > 回答： 开头，中间空一行。每个问题都可以单独点开。
- 景点、作品细节、文章分层：用两段相邻引用，分别以 > 看点： 和 > 详情： 开头，中间空一行。读者可按兴趣点开详情。
- 科普猜题、课堂自测：用 > 线索：、可省略的 > 提示：、> 答案： 三段相邻引用，段间空一行。
- 截图对比：只在我给了两张图片时使用。把两张图连续各写一段，替代文字分别以 改前： 和 改后： 开头。

保留真实换行。使用标准 Markdown，不加转义反斜杠，不用代码围栏包住整篇。不要虚构信息、图片链接或公众号工作台未提供的互动。把关键结论保留在正文中，方便按静态版阅读。

原稿如下：
`;
  const localImages = new Map();
  const imageTypes = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
  let themeKey = 'gridBlue';
  let current;
  let pendingSelection;
  let importRun = 0;
  let draftVersion = 0;

  function setStatus(text) {
    status.textContent = text;
    status.hidden = !text;
  }

  function render() {
    const theme = themes[themeKey];
    current = window.renderArticle(source.value, themeKey, staticMode.checked, localImages);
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
    replay.hidden = !current.effects.flow && !current.effects.reveal && !current.effects.quiz && !current.effects.disclosure;
    imageNote.hidden = !current.externalImageCount && !current.localImageCount;
    imageNote.textContent = current.localImageCount
      ? `正文包含 ${current.localImageCount} 处本地图片。粘贴后保存草稿，检查图片是否显示。`
      : current.externalImageCount ? '粘贴后请用手机预览确认网络图片。' : '';
    renderLocalImageTools();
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

  byId('copyPrompt').addEventListener('click', async () => {
    const feedback = byId('promptStatus');
    const fallback = byId('promptFallback');
    try {
      await navigator.clipboard.writeText(aiPrompt);
      fallback.hidden = true;
      feedback.textContent = '已复制前导提示词。粘贴给 AI，再在末尾附上原稿。';
    } catch {
      fallback.value = aiPrompt;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      feedback.textContent = '已选中提示词，按 Ctrl+C（Mac 用 ⌘C）复制。';
    }
    feedback.hidden = false;
  });

  function setImageStatus(text) {
    localImageStatus.textContent = text;
    localImageStatus.hidden = !text;
  }

  function renderLocalImageTools() {
    localImageTools.hidden = !current.localImages.length;
    localImageList.replaceChildren();
    for (const reference of current.localImages) {
      const entry = localImages.get(reference);
      const row = document.createElement('div');
      row.className = 'local-image-row';
      const thumb = document.createElement('img');
      thumb.className = 'local-image-thumb';
      thumb.src = entry.dataUrl;
      thumb.alt = '';
      const name = document.createElement('span');
      name.className = 'local-image-name';
      name.textContent = entry.name;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button text-button';
      button.textContent = '复制图片';
      button.setAttribute('aria-label', `复制图片 ${entry.name}`);
      button.addEventListener('click', () => void copyLocalImage(entry));
      row.append(thumb, name, button);
      localImageList.append(row);
    }
  }

  async function imageAsPng(file) {
    if (file.type === 'image/png') return file;
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    bitmap.close();
    return new Promise((resolve, reject) => {
      canvas.toBlob((png) => png ? resolve(png) : reject(new Error('PNG conversion failed')), 'image/png');
    });
  }

  async function copyLocalImage(entry) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': imageAsPng(entry.file) })]);
      setImageStatus(`已复制 ${entry.name}。可在公众号对应位置粘贴。`);
    } catch {
      setImageStatus(`浏览器无法复制 ${entry.name}。可以在公众号编辑器里上传原图。`);
    }
  }

  function readLocalImage(file) {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const type = file.type || imageTypes[extension];
    if (!Object.values(imageTypes).includes(type)) throw new Error('请选择 PNG、JPG、GIF 或 WebP 图片。');
    if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} 超过 5 MB。`);
    const imageFile = file.type === type ? file : file.slice(0, file.size, type);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`无法读取 ${file.name}。`));
      reader.onload = async () => {
        const preview = new Image();
        preview.src = reader.result;
        try {
          await preview.decode();
          resolve({ dataUrl: reader.result, name: file.name || '截图.png', file: imageFile });
        } catch {
          reject(new Error(`无法打开 ${file.name || '这张截图'}。`));
        }
      };
      reader.readAsDataURL(imageFile);
    });
  }

  function putImagesInSource(markdown) {
    const text = source.value;
    const caret = source.selectionEnd;
    const start = caret ? text.lastIndexOf('\n', caret - 1) + 1 : 0;
    const nextBreak = text.indexOf('\n', caret);
    const end = nextBreak === -1 ? text.length : nextBreak;
    const line = text.slice(start, end);
    const [, prefix, marker = '', space = ''] = line.match(/^([ \t]*(?:>[ \t]*)*)(?:(\d{1,9}[.)]|[-+*])([ \t]+))?/);
    const quotePrefix = prefix.includes('>') ? prefix.slice(0, prefix.lastIndexOf('>') + 1) : '';
    const continuation = prefix + ' '.repeat(marker.length + space.length);
    const separator = `\n${quotePrefix}\n`;
    const images = markdown.map((line) => continuation + line).join(separator);
    const before = line.trim() ? separator : '';
    const tail = text.slice(end);
    const after = tail.startsWith('\n\n') ? '' : tail.startsWith('\n') ? `\n${quotePrefix}` : '\n\n';
    source.setRangeText(before + images + after, line.trim() ? end : start, end, 'end');
    source.focus();
  }

  async function addLocalImages(files) {
    if (!files.length) return;
    const version = draftVersion;
    setImageStatus('正在读取图片…');
    const results = await Promise.allSettled(files.map(async (file) => readLocalImage(file)));
    if (version !== draftVersion) return;
    const markdown = [];
    const errors = [];
    for (const result of results) {
      if (result.status === 'rejected') {
        errors.push(result.reason.message);
        continue;
      }
      const entry = result.value;
      const reference = `#wx-local-image-${crypto.randomUUID()}`;
      localImages.set(reference, entry);
      const caption = entry.name.replace(/\.[^.]+$/, '').replace(/\s+/g, ' ').trim() || '图片';
      const escaped = caption.replace(/[\\[\]*_`<>]/g, '\\$&');
      markdown.push(`![${escaped}](${reference})`);
    }
    if (markdown.length) {
      ++importRun;
      putImagesInSource(markdown);
      render();
    }
    const added = markdown.length ? `已插入 ${markdown.length} 张图片。可以在原稿中修改图注。` : '';
    setImageStatus([added, ...new Set(errors)].filter(Boolean).join(' '));
  }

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
      ++draftVersion;
      setImageStatus('');
      source.value = markdown;
      importStatus.textContent = `已导入 ${file.name}`;
      render();
      if (matchMedia('(max-width: 830px)').matches) dropZone.scrollIntoView({ block: 'start' });
    } catch {
      if (run === importRun) importStatus.textContent = '文件读取失败。请另存为 UTF-8 后重新导入。';
    }
  }

  byId('openImport').addEventListener('click', () => importFile.click());
  byId('openImage').addEventListener('click', () => imageFile.click());
  imageFile.addEventListener('change', () => {
    const files = [...imageFile.files];
    imageFile.value = '';
    void addLocalImages(files);
  });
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
    const files = [...event.dataTransfer.files];
    const images = files.filter((file) => file.type.startsWith('image/') || imageTypes[file.name.split('.').pop()?.toLowerCase()]);
    if (images.length) void addLocalImages(images);
    else void importMarkdown(files[0]);
  });
  source.addEventListener('paste', (event) => {
    const images = [...(event.clipboardData?.files || [])].filter((file) => file.type.startsWith('image/'));
    if (!images.length) return;
    event.preventDefault();
    void addLocalImages(images);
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
  function loadSample(name) {
    ++importRun;
    ++draftVersion;
    setImageStatus('');
    const samples = {
      tutorial: { markdown: window.sampleMarkdown, theme: 'gridBlue', status: '在这里粘贴 Markdown，或拖入 .md 文件。' },
      interactive: { markdown: window.quizMarkdown, theme: 'gridBlue', status: '已载入互动样稿。' },
      scenes: { markdown: window.scenesMarkdown, theme: 'magazine', status: '已载入场景样稿。' }
    };
    const sample = Object.hasOwn(samples, name) ? samples[name] : samples.tutorial;
    source.value = sample.markdown;
    importStatus.textContent = sample.status;
    chooseTheme(sample.theme);
  }

  byId('loadSample').addEventListener('click', () => loadSample('tutorial'));
  byId('loadQuiz').addEventListener('click', () => loadSample('interactive'));
  byId('loadScenes').addEventListener('click', () => loadSample('scenes'));
  staticMode.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
  loadSample(new URLSearchParams(location.search).get('sample'));
  if (location.hash === '#storyboard') {
    window.addEventListener('load', () => byId('storyboard')?.scrollIntoView(), { once: true });
  }
})();
