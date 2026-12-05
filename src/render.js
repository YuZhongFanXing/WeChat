(function articleRenderer() {
  "use strict";

  const headingSelector = "h1, h2, h3, h4, h5, h6";
  const troubleshooting = /排查|排障|排错|故障|常见问题|踩坑|疑难|troubleshoot|faq|debug/i;
  const illustrationBase = "https://yuzhongfanxing.github.io/WeChat/assets/";
  const markdownParser = window.markdownit({ html: false });
  const validateMarkdownLink = markdownParser.validateLink.bind(markdownParser);
  markdownParser.validateLink = (url) =>
    validateMarkdownLink(url) && /^(?:https?:\/\/|mailto:|#|data:image\/)/i.test(url);

  const basicColors = {
    accent: "#235b8e",
    ink: "#172638",
    muted: "#4f6274",
    panel: "#eef5fa",
    line: "#c9d8e5",
    background: "#ffffff"
  };

  function normalizedText(text) {
    return text.replace(/\s+/g, " ").trim();
  }

  function escapeMarkup(text) {
    return markdownParser.utils.escapeHtml(text);
  }

  function previewWidth(character) {
    if (character.codePointAt(0) > 255) return 2;
    return /[MW@%]/.test(character) ? 1.8 : 1;
  }

  function svgTextLines(text, maxWidth, maxLines) {
    const characters = Array.from(normalizedText(text));
    const lines = [];
    let line = "";
    let width = 0;

    for (const character of characters) {
      if (width + previewWidth(character) > maxWidth) {
        if (lines.length + 1 === maxLines) {
          return [...lines, `${Array.from(line).slice(0, -1).join("").trimEnd()}…`];
        }
        lines.push(line.trim());
        line = "";
        width = 0;
      }
      line += character;
      width += previewWidth(character);
    }

    if (line) lines.push(line.trim());
    return lines;
  }

  function stepText(item) {
    const label = item.cloneNode(true);
    label.querySelectorAll("ol, ul, pre, blockquote").forEach((block) => block.remove());
    const paragraph = label.firstElementChild;
    return normalizedText((paragraph?.tagName === "P" ? paragraph : label).textContent);
  }

  function findFlow(article, requiresHeading) {
    let flowSectionLevel = 0;

    for (const block of article.children) {
      if (requiresHeading && block.matches(headingSelector)) {
        const level = Number(block.tagName[1]);
        if (flowSectionLevel >= level) flowSectionLevel = 0;
        if (normalizedText(block.textContent).includes("流程演示")) flowSectionLevel = level;
      }
      if (block.tagName !== "OL" || (requiresHeading && !flowSectionLevel)) continue;
      const steps = Array.from(block.children).filter((item) => item.tagName === "LI");
      if (steps.length < 3 || steps.length > 5) continue;

      const labels = steps.map(stepText);
      if (labels.every(Boolean)) {
        return { block, steps, labels, start: Number(block.getAttribute("start") || 1) };
      }
    }
    return null;
  }

  function findTroubleshootingQuote(article, quizQuotes) {
    let sectionLevel = 0;

    for (const block of article.children) {
      if (block.matches(headingSelector)) {
        const level = Number(block.tagName[1]);
        if (sectionLevel >= level) sectionLevel = 0;
        if (troubleshooting.test(block.textContent)) sectionLevel = level;
      }
      if (sectionLevel && block.tagName === "BLOCKQUOTE" && !quizQuotes.has(block) && normalizedText(block.textContent)) {
        return block;
      }
    }

    return null;
  }

  function quizMarker(quote, marker) {
    const first = quote?.firstElementChild;
    if (quote?.tagName !== "BLOCKQUOTE" || first?.tagName !== "P") return null;
    return first.textContent.match(marker)?.[0] ?? null;
  }

  function findQuizzes(article) {
    const quizzes = [];
    for (const clue of article.querySelectorAll(":scope > blockquote")) {
      const clueMarker = quizMarker(clue, /^\s*线索\s*[:：]\s*/);
      if (!clueMarker) continue;
      const answer = clue.nextElementSibling;
      const answerMarker = quizMarker(answer, /^\s*答案\s*[:：]\s*/);
      if (answerMarker) quizzes.push({ clue, clueMarker, answer, answerMarker });
    }
    return quizzes;
  }

  function removeQuizMarker(quote, marker) {
    const paragraph = quote.firstElementChild;
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    let remaining = marker.length;
    while (remaining > 0 && walker.nextNode()) {
      const text = walker.currentNode;
      const consumed = Math.min(remaining, text.length);
      text.deleteData(0, consumed);
      remaining -= consumed;
    }
    if (!paragraph.textContent.trim() && !paragraph.querySelector("img")) paragraph.remove();
  }

  function normalizeImages(article) {
    for (const image of article.querySelectorAll("img")) {
      const source = image.getAttribute("src") || "";
      if (!/^https:\/\//i.test(source)) {
        image.replaceWith(document.createTextNode(image.getAttribute("alt") || ""));
        continue;
      }
      image.setAttribute("referrerpolicy", "no-referrer");
    }

    for (const paragraph of article.querySelectorAll("p")) {
      const images = Array.from(paragraph.children);
      if (!images.length || paragraph.textContent.trim() || images.some((child) => child.tagName !== "IMG")) continue;

      const figures = document.createDocumentFragment();
      for (const image of images) {
        const figure = document.createElement("figure");
        figure.className = "wx-image";
        figure.append(image);
        const captionText = image.getAttribute("alt")?.trim();
        if (captionText) {
          const caption = document.createElement("figcaption");
          caption.textContent = captionText;
          figure.append(caption);
        }
        figures.append(figure);
      }
      paragraph.replaceWith(figures);
    }
  }

  function makeSwipeSection(label, count, colors) {
    const section = document.createElement("section");
    section.className = "wx-swipe";
    section.setAttribute("role", "region");
    section.setAttribute("aria-label", label);
    section.style.cssText = "box-sizing:border-box;max-width:100%;min-width:0;margin:16px 0 22px;";

    const hint = document.createElement("p");
    hint.textContent = label + " · 共 " + count + " 项 ›";
    hint.style.cssText = "margin:0 0 8px;font-size:13px;line-height:1.5;font-weight:600;color:" + colors.muted + ";";
    section.append(hint);
    return section;
  }

  function enableSwipe(track, cards) {
    track.classList.add("wx-swipe-track");
    track.tabIndex = 0;
    track.style.cssText += ";box-sizing:border-box;display:flex;align-items:stretch;max-width:100%;overflow-x:auto;scroll-snap-type:x proximity;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;white-space:normal;margin:0;padding:1px 1px 10px;";

    for (const card of cards) {
      card.classList.add("wx-swipe-card");
      card.style.cssText += ";box-sizing:border-box;flex:0 0 82%;min-width:0;max-width:22rem;white-space:normal;overflow-wrap:anywhere;scroll-snap-align:start;margin:0 10px 0 0;";
    }
  }

  function addStepSwipe(flow, colors) {
    const section = makeSwipeSection("左右滑动查看步骤", flow.steps.length, colors);
    flow.block.before(section);
    section.append(flow.block);
    enableSwipe(flow.block, flow.steps);

    for (const step of flow.steps) {
      step.style.cssText += ";padding:14px 15px;list-style-position:inside;border:1px solid " + colors.line + ";border-radius:10px;background-color:" + colors.panel + ";";
    }
  }

  function comparisonCaption(figure, label) {
    if (!figure?.matches("figure.wx-image")) return null;
    const caption = figure.querySelector("figcaption");
    const match = caption?.textContent.match(label);
    return match ? { figure, caption, description: match[1]?.trim() || "" } : null;
  }

  function addImageComparisons(article, colors, staticMode) {
    const pairs = [];
    for (const figure of article.querySelectorAll(":scope > figure.wx-image")) {
      const before = comparisonCaption(figure, /^(?:改前|修改前|前|before)\s*(?:[:：]\s*(.*))?$/i);
      if (!before) continue;
      const after = comparisonCaption(figure.nextElementSibling, /^(?:改后|修改后|后|after)\s*(?:[:：]\s*(.*))?$/i);
      if (after) pairs.push([before, after]);
    }

    for (const pair of pairs) {
      const section = document.createElement("section");
      section.className = "wx-comparison";
      section.setAttribute("role", "region");
      section.setAttribute("aria-label", "改前改后对照");
      section.style.cssText = "box-sizing:border-box;max-width:100%;min-width:0;margin:20px 0 22px;";

      const track = document.createElement("section");
      track.className = "wx-comparison-track";
      pair[0].figure.before(section);
      section.append(track);
      track.append(...pair.map(({ figure }) => figure));

      pair.forEach(({ figure, caption, description }, index) => {
        const label = document.createElement("strong");
        label.textContent = index === 0 ? "改前" : "改后";
        const labelColor = index === 0 ? colors.muted : colors.accent;
        const badgeColor = index === 0 ? colors.panel : colors.soft || colors.panel;
        label.style.cssText = "display:inline-block;padding:2px 7px;margin-right:6px;border-radius:4px;font-size:12px;color:" + labelColor + ";background-color:" + badgeColor + ";";
        caption.replaceChildren(label, document.createTextNode(description ? " " + description : ""));
        caption.style.cssText += ";margin:0 0 8px;text-align:left;color:" + colors.muted + ";";
        figure.prepend(caption);
        figure.classList.add("wx-comparison-state");
        figure.style.cssText += ";box-sizing:border-box;padding:10px;border:1px solid " + colors.line + ";border-radius:9px;background-color:" + colors.background + ";";
        figure.querySelector("img").style.width = "100%";
      });

      if (!staticMode) {
        const hint = document.createElement("p");
        hint.textContent = "左右滑动比较 ›";
        hint.style.cssText = "margin:0 0 7px;font-size:12px;line-height:1.5;text-align:right;color:" + colors.muted + ";";
        section.prepend(hint);
        enableSwipe(track, pair.map(({ figure }) => figure));
        track.style.scrollSnapType = "x mandatory";
      }
    }
    return pairs.length;
  }

  function addImageSwipes(article, colors) {
    const galleries = [];
    let adjacentImages = [];
    for (const child of article.children) {
      if (child.matches("figure.wx-image")) {
        adjacentImages.push(child);
        continue;
      }
      if (adjacentImages.length >= 2) galleries.push(adjacentImages);
      adjacentImages = [];
    }
    if (adjacentImages.length >= 2) galleries.push(adjacentImages);

    for (const images of galleries) {
      const section = makeSwipeSection("左右滑动查看图片", images.length, colors);
      const track = document.createElement("section");
      images[0].before(section);
      section.append(track);
      track.append(...images);
      enableSwipe(track, images);
      for (const figure of images) {
        figure.querySelector("img").style.width = "100%";
      }
    }
    return galleries.length;
  }

  function plainText(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    const tag = node.tagName;
    if (tag === "PRE") return `${node.textContent.replace(/\n$/, "")}\n\n`;
    if (tag === "BR") return "\n";
    if (tag === "HR") return "\n";
    if (tag === "IMG") {
      return node.parentElement?.querySelector("figcaption") ? "" : node.getAttribute("alt") || "";
    }

    if (tag === "UL" || tag === "OL") {
      const start = Number(node.getAttribute("start") || 1);
      return Array.from(node.children, (item, index) => {
        const marker = tag === "OL" ? `${start + index}. ` : "• ";
        return marker + plainText(item).trim().replace(/\n/g, "\n   ");
      }).join("\n") + "\n\n";
    }

    const content = Array.from(node.childNodes, plainText).join("");
    if (tag === "TH" || tag === "TD") return `${content}\t`;
    if (tag === "TR") return `${content.trimEnd()}\n`;
    if (["P", "BLOCKQUOTE", "TABLE", "FIGURE"].includes(tag) || node.matches(headingSelector)) {
      return `${content.trim()}\n\n`;
    }
    return content;
  }

  function createFlowAnimation(flow, colors) {
    const { labels, start } = flow;
    const spacing = 51;
    const rows = labels.map((label, index) => {
      const y = 50 + index * spacing;
      const center = y + 18;
      const shortLabel = svgTextLines(label, 32, 1)[0];
      const node = `
        <circle cx="33" cy="${center}" r="13" fill="${colors.background}" stroke="${colors.accent}"></circle>
        <text x="33" y="${center + 4}" fill="${colors.accent}" font-size="11" font-weight="700" text-anchor="middle">${start + index}</text>
        <path d="M46 ${center}h12" fill="none" stroke="${colors.line}" stroke-width="1.5"></path>
        <rect x="58" y="${y}" width="261" height="36" rx="7" fill="${colors.background}" stroke="${colors.line}"></rect>
        <text x="72" y="${center + 5}" fill="${colors.ink}" font-size="14" font-weight="600">${escapeMarkup(shortLabel)}</text>
        <path d="M303 ${center - 3}l3 3-3 3" fill="none" stroke="${colors.accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></path>`;

      if (index === labels.length - 1) return node;

      const arrow = `M33 ${center + 14}v${spacing - 29}m-3-3 3 3 3-3`;
      const delay = (0.25 + index * 0.6).toFixed(2);
      return `${node}
        <path d="${arrow}" fill="none" stroke="${colors.muted}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="${arrow}" fill="none" stroke="${colors.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0">
          <animate attributeName="opacity" begin="${delay}s" dur="1s" values="0;1;1;0" keyTimes="0;0.2;0.65;1" repeatCount="1"></animate>
        </path>`;
    });
    const height = 50 + (labels.length - 1) * spacing + 36 + 20;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 340 ${height}" role="img" aria-label="操作流程" style="display:block;width:100%;height:auto;">
      <rect x="0.5" y="0.5" width="339" height="${height - 1}" rx="12" fill="${colors.panel}" stroke="${colors.line}"></rect>
      <path d="M20 40h299" fill="none" stroke="${colors.line}"></path>
      <text x="20" y="29" fill="${colors.ink}" font-size="17" font-weight="700">操作流程</text>
      <text x="319" y="29" fill="${colors.muted}" font-size="10" text-anchor="end">共 ${labels.length} 步</text>
      ${rows.join("")}
    </svg>`;
  }

  function createRevealAnimation(answer, colors) {
    const lines = svgTextLines(answer, 38, 3).map((line, index) =>
      `<text x="20" y="${54 + index * 19}" fill="${colors.ink}" font-size="14">${escapeMarkup(line)}</text>`
    );
    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 340 112" role="group" aria-label="点击查看排查提示" style="display:block;width:100%;height:auto;">
      <rect width="340" height="112" rx="14" fill="${colors.panel}"></rect>
      <text x="20" y="30" fill="${colors.accent}" font-size="16" font-weight="700">排查提示</text>
      ${lines.join("")}
      <g aria-label="点击查看排查提示" style="cursor:pointer;">
        <rect width="340" height="112" rx="14" fill="${colors.accent}"></rect>
        <text x="20" y="49" fill="${colors.background}" font-size="19" font-weight="700">点一下，看看怎么排查</text>
        <path d="M21 71h16m-6-6 6 6-6 6" fill="none" stroke="${colors.background}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
        <animate attributeName="opacity" begin="click" dur="0.42s" from="1" to="0" fill="freeze" restart="never"></animate>
      </g>
    </svg>`;
  }

  function addFlow(flow, colors, staticMode) {
    const wrapper = document.createElement("figure");
    wrapper.className = staticMode ? "wx-flow wx-flow-static" : "wx-flow";

    if (staticMode) {
      const title = document.createElement("strong");
      title.textContent = "操作流程";
      const sequence = document.createElement("p");
      sequence.textContent = flow.labels.map((label) => svgTextLines(label, 36, 1)[0]).join(" → ");
      wrapper.append(title, sequence);
    } else {
      wrapper.innerHTML = createFlowAnimation(flow, colors);
      const caption = document.createElement("figcaption");
      caption.textContent = "流程图 · 按编号依次完成";
      wrapper.append(caption);
    }
    flow.block.before(wrapper);
  }

  function addReveal(quote, colors, staticMode) {
    if (staticMode) {
      quote.classList.add("wx-reveal", "wx-reveal-static");
      return;
    }
    const wrapper = document.createElement("section");
    wrapper.className = "wx-reveal";
    wrapper.innerHTML = createRevealAnimation(normalizedText(quote.textContent), colors);
    quote.before(wrapper);
  }

  function createQuizCover(colors, index) {
    const paper = colors.paper || colors.background;
    const tint = colors.teal || colors.accent;
    const corner = colors.blush || colors.line;
    return `<svg xmlns="http://www.w3.org/2000/svg" class="wx-quiz-trigger" width="100%" height="100%" role="button" tabindex="0" aria-label="揭晓第 ${index} 张卡片" style="position:absolute;top:0;left:0;z-index:1;display:block;pointer-events:none;">
      <g opacity="1">
        <rect width="100%" height="100%" fill="${colors.panel}"></rect>
        <rect x="5%" y="17%" width="90%" height="70%" rx="9" fill="${colors.line}"></rect>
        <rect x="4%" y="13%" width="92%" height="70%" rx="9" fill="${tint}" opacity="0.4"></rect>
        <rect x="3%" y="9%" width="94%" height="70%" rx="9" fill="${paper}" stroke="${colors.line}"></rect>
      <rect x="43%" y="9%" width="14%" height="5" rx="2.5" fill="${corner}"></rect>
      <text x="50%" y="45%" dy="0.3em" text-anchor="middle" fill="${colors.accent}" font-size="17" font-weight="700">点一下揭晓答案</text>
      <g opacity="0">
        <rect x="42%" y="62%" width="16%" height="3" rx="1.5" fill="${tint}"></rect>
        <animate attributeName="opacity" values="0;1;1" keyTimes="0;0.6;1" dur="0.3s" begin="click" fill="freeze" restart="never"></animate>
        <rect class="wx-quiz-hit" width="100%" height="100%" fill="transparent" style="pointer-events:all;cursor:pointer;">
          <animate attributeName="width" values="100%;100%;0%" keyTimes="0;0.97;1" dur="0.72s" begin="click" fill="freeze" restart="never"></animate>
        </rect>
      </g>
      <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -24" keyTimes="0;0.42;1" dur="0.72s" begin="click" fill="freeze" restart="never"></animateTransform>
      <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.42;1" dur="0.72s" begin="click" fill="freeze" restart="never"></animate>
      </g>
    </svg>`;
  }

  function addQuizzes(quizzes, colors, staticMode) {
    quizzes.forEach(({ clue, clueMarker, answer, answerMarker }, index) => {
      removeQuizMarker(clue, clueMarker);
      removeQuizMarker(answer, answerMarker);

      const card = document.createElement("section");
      card.className = "wx-quiz";
      card.style.cssText = `box-sizing:border-box;margin:20px 0 24px;padding:13px 13px 14px;border:1px solid ${colors.line};border-radius:12px;background-color:${colors.panel};`;
      clue.before(card);
      card.append(clue);
      clue.classList.add("wx-quiz-clue");
      clue.style.cssText = "margin:0 0 10px;padding:0 3px;border:0;";
      const clueLabel = document.createElement("strong");
      clueLabel.textContent = "线索";
      clueLabel.style.cssText = `display:block;margin:0 0 5px;color:${colors.accent};font-size:13px;`;
      clue.prepend(clueLabel);

      const panel = document.createElement("section");
      panel.className = "wx-quiz-panel";
      panel.style.cssText = "position:relative;overflow:hidden;border-radius:9px;";
      card.append(panel);
      panel.append(answer);
      answer.classList.add("wx-quiz-answer");
      answer.style.cssText = `box-sizing:border-box;margin:0;padding:13px 15px;border:1px solid ${colors.line};border-radius:9px;background-color:${colors.paper || colors.background};`;
      const answerLabel = document.createElement("strong");
      answerLabel.textContent = "答案";
      answerLabel.style.cssText = clueLabel.style.cssText;
      answer.prepend(answerLabel);

      if (!staticMode) {
        answer.style.minHeight = "105px";
        panel.insertAdjacentHTML("beforeend", createQuizCover(colors, index + 1));
      }
    });
  }

  function applyTheme(article, styles) {
    for (const [selector, css] of Object.entries(styles)) {
      const elements = article.matches(selector) ? [article] : [];
      elements.push(...article.querySelectorAll(selector));
      for (const element of elements) {
        const tableAlignment = element.matches("th, td") ? element.style.textAlign : "";
        element.style.cssText += `;${css}`;
        if (tableAlignment) element.style.textAlign = tableAlignment;
      }
    }
  }

  function addHeadingDecoration(article, colors) {
    for (const heading of article.querySelectorAll("h2")) {
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("class", "wx-heading-icon");
      icon.setAttribute("aria-hidden", "true");
      icon.setAttribute("viewBox", "0 0 24 22");
      icon.setAttribute("width", "24");
      icon.setAttribute("height", "22");
      icon.setAttribute("fill", "none");
      icon.setAttribute("stroke", colors.secondary || colors.accent);
      icon.setAttribute("stroke-width", "1.5");
      icon.setAttribute("stroke-linecap", "round");
      icon.setAttribute("stroke-linejoin", "round");
      icon.innerHTML = '<rect x="1.5" y="2.5" width="21" height="17" rx="2.8"></rect>' +
        '<path d="M2 7.5h20M5 5h.1m2 0h.1m2 0h.1M9 10.5l-3 2.5 3 2.5m6-5 3 2.5-3 2.5m-2-5.5-2 6"></path>';

      const rail = document.createElement("span");
      rail.className = "wx-heading-rail";
      rail.setAttribute("aria-hidden", "true");
      heading.prepend(icon);
      heading.append(rail);
    }
  }

  function boyIllustration(pose, width) {
    const image = document.createElement("img");
    image.className = "wx-boy-illustration";
    image.src = illustrationBase + "boy-" + pose + ".png";
    image.alt = "";
    image.width = width;
    return image;
  }

  function addBoyAside(paragraph, pose, width) {
    if (!paragraph?.textContent.trim()) return;
    paragraph.classList.add("wx-boy-aside");
    paragraph.prepend(boyIllustration(pose, width));
  }

  function addBoyIllustrations(article, quote, quizzes, quizQuotes) {
    const heading = article.querySelector(":scope > h2");
    if (heading) {
      const rail = heading.querySelector(".wx-heading-rail");
      const row = document.createElement("span");
      row.className = "wx-boy-heading-row";
      const text = document.createElement("span");
      text.className = "wx-boy-heading-text";
      text.append(...Array.from(heading.childNodes).filter((node) => node !== rail));
      const sticker = document.createElement("span");
      sticker.className = "wx-boy-heading-sticker";
      sticker.append(boyIllustration("coding", 70));
      row.append(text, sticker);
      heading.insertBefore(row, rail);
    } else {
      addBoyAside(article.querySelector(":scope > p"), "coding", 62);
    }

    const note = Array.from(article.querySelectorAll(":scope > blockquote"))
      .find((candidate) => candidate !== quote && !quizQuotes.has(candidate) && candidate.querySelector("p")?.textContent.trim());
    addBoyAside(note?.querySelector("p"), "idea", 46);
    addBoyAside(quote?.querySelector("p"), "thinking", 48);

    if (quizzes.length) {
      const { clue, answer } = quizzes[0];
      addBoyAside(clue.querySelector("p"), "thinking", 48);
      addBoyAside(answer.querySelector("p"), "cheer", 54);
    }
  }

  function addCodeWindows(article) {
    for (const pre of article.querySelectorAll("pre")) {
      if (!pre.textContent.trim()) continue;

      const frame = document.createElement("section");
      frame.className = "wx-code-frame";
      const windowBar = document.createElement("span");
      windowBar.className = "wx-code-window";
      windowBar.setAttribute("aria-hidden", "true");
      for (let index = 0; index < 3; index += 1) {
        const dot = document.createElement("span");
        dot.className = "wx-code-dot";
        windowBar.append(dot);
      }
      pre.before(frame);
      frame.append(windowBar, pre);
    }
  }

  window.renderArticle = function renderArticle(markdown, themeKey, staticMode = false) {
    const themes = window.articleThemes;
    const theme = themes[themeKey] || Object.values(themes)[0];
    const colors = { ...basicColors, ...theme.colors };
    const article = document.createElement("section");
    article.className = "wechat-article";

    const fragment = document.createElement("template");
    fragment.innerHTML = markdownParser.render(markdown);
    article.append(fragment.content);

    const titleHeading = article.querySelector(":scope > h1");
    const title = titleHeading ? normalizedText(titleHeading.textContent) : "";
    if (title) titleHeading.remove();

    normalizeImages(article);
    const plain = plainText(article).replace(/^\n+|\n+$/g, "");
    const flow = findFlow(article, themeKey === "gridBlue");
    const quizzes = findQuizzes(article);
    const quizQuotes = new Set(quizzes.flatMap(({ clue, answer }) => [clue, answer]));
    const quote = findTroubleshootingQuote(article, quizQuotes);
    if (flow) addFlow(flow, colors, staticMode);
    if (quote) addReveal(quote, colors, staticMode);
    if (theme.headingDecoration) addHeadingDecoration(article, colors);
    if (theme.codeWindow) addCodeWindows(article);
    if (theme.boyIllustrations) addBoyIllustrations(article, quote, quizzes, quizQuotes);
    applyTheme(article, theme.styles);
    addQuizzes(quizzes, colors, staticMode);

    if (flow && !staticMode) addStepSwipe(flow, colors);
    const comparisons = addImageComparisons(article, colors, staticMode);
    const imageSwipes = staticMode ? 0 : addImageSwipes(article, colors);

    return {
      title,
      html: article.outerHTML,
      plain,
      effects: {
        flow: Boolean(flow && !staticMode),
        reveal: Boolean(quote && !staticMode),
        swipe: Boolean(!staticMode && (flow || comparisons || imageSwipes)),
        comparison: !staticMode && comparisons > 0,
        comparisonCount: comparisons,
        quiz: !staticMode && quizzes.length > 0,
        quizCount: quizzes.length
      },
      externalImageCount: article.querySelectorAll("img").length
    };
  };
})();
