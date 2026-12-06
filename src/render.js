(function articleRenderer() {
  "use strict";

  const headingSelector = "h1, h2, h3, h4, h5, h6";
  const troubleshooting = /排查|排障|排错|故障|常见问题|踩坑|疑难|troubleshoot|faq|debug/i;
  const illustrationBase = "https://yuzhongfanxing.github.io/WeChat/assets/";
  const boyNotes = {
    "提示": { tone: "tip", pose: "idea" },
    "注意": { tone: "caution", pose: "thinking" },
    "小结": { tone: "summary", pose: "cheer" }
  };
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
    label.querySelectorAll("ol, ul, pre, blockquote, figure").forEach((block) => block.remove());
    const paragraph = label.firstElementChild;
    return normalizedText((paragraph?.tagName === "P" ? paragraph : label).textContent);
  }

  function findFlow(article, requiresHeading, excludedBlock) {
    let flowSectionLevel = 0;

    for (const block of article.children) {
      if (requiresHeading && block.matches(headingSelector)) {
        const level = Number(block.tagName[1]);
        if (flowSectionLevel >= level) flowSectionLevel = 0;
        if (normalizedText(block.textContent).includes("流程演示")) flowSectionLevel = level;
      }
      if (block === excludedBlock || block.tagName !== "OL" || (requiresHeading && !flowSectionLevel)) continue;
      const steps = Array.from(block.children).filter((item) => item.tagName === "LI");
      if (steps.length < 3 || steps.length > 5) continue;

      const labels = steps.map(stepText);
      if (labels.every(Boolean)) {
        return { block, steps, labels, start: Number(block.getAttribute("start") || 1) };
      }
    }
    return null;
  }

  function timelineLabel(item) {
    const container = item.firstElementChild?.matches("p") ? item.firstElementChild : item;
    const label = Array.from(container.childNodes).find((node) =>
      node.nodeType !== Node.TEXT_NODE || node.textContent.trim()
    );
    if (label?.nodeName !== "STRONG" || !normalizedText(label.textContent)) return null;

    const range = document.createRange();
    range.setStartAfter(label);
    range.setEnd(item, item.childNodes.length);
    const body = range.cloneContents();
    return normalizedText(body.textContent) || body.querySelector("img") ? label : null;
  }

  function findTimeline(article, excludedBlock) {
    let sectionLevel = 0;
    for (const block of article.children) {
      if (block.matches(headingSelector)) {
        const level = Number(block.tagName[1]);
        if (level <= sectionLevel) sectionLevel = 0;
        if (/^(时间线|里程碑)$/.test(normalizedText(block.textContent))) sectionLevel = level;
      }
      if (!sectionLevel || block === excludedBlock || !block.matches("ol, ul")) continue;

      const items = Array.from(block.children);
      if (items.length < 2 || items.length > 8) continue;
      const labels = items.map(timelineLabel);
      if (labels.every(Boolean)) return { block, items, labels };
    }
    return null;
  }

  function findTroubleshootingQuote(article, excludedQuotes, notes) {
    let sectionLevel = 0;

    for (const block of article.children) {
      if (block.matches(headingSelector)) {
        const level = Number(block.tagName[1]);
        if (sectionLevel >= level) sectionLevel = 0;
        if (troubleshooting.test(block.textContent)) sectionLevel = level;
      }
      if (sectionLevel && block.tagName === "BLOCKQUOTE" && !excludedQuotes.has(block) &&
          !notes.has(block) && normalizedText(block.textContent)) {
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
      const nextQuote = clue.nextElementSibling;
      const hintMarker = quizMarker(nextQuote, /^\s*提示\s*[:：]\s*/);
      const hint = hintMarker ? nextQuote : null;
      const answer = hint ? hint.nextElementSibling : nextQuote;
      const answerMarker = quizMarker(answer, /^\s*答案\s*[:：]\s*/);
      if (answerMarker) quizzes.push({ clue, clueMarker, hint, hintMarker, answer, answerMarker });
    }
    return quizzes;
  }

  const disclosureKinds = {
    faq: {
      title: "问题",
      answerLabel: "回答",
      tapLabel: "点开回答",
      answerPattern: /^\s*回答\s*[:：]\s*/,
      icon: '<path d="M4 4h16v11H9l-5 4zM8 8h8m-8 3h6"></path>'
    },
    highlight: {
      title: "看点",
      answerLabel: "详情",
      tapLabel: "展开详情",
      answerPattern: /^\s*详情\s*[:：]\s*/,
      icon: '<path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9zM20 15v6m-3-3h6"></path>'
    }
  };

  function findDisclosures(article) {
    const disclosures = [];
    for (const question of article.querySelectorAll(":scope > blockquote")) {
      const questionMarker = quizMarker(question, /^\s*(?:问题|看点)\s*[:：]\s*/);
      if (!questionMarker) continue;

      const kind = questionMarker.trimStart().startsWith("问题") ? "faq" : "highlight";
      const answer = question.nextElementSibling;
      const answerMarker = quizMarker(answer, disclosureKinds[kind].answerPattern);
      if (answerMarker) disclosures.push({ kind, question, questionMarker, answer, answerMarker });
    }
    return disclosures;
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

  function localImageDataUrl(source, localImages) {
    if (!/^#wx-local-image-[A-Za-z0-9_-]+$/.test(source)) return null;

    const dataUrl = localImages.get(source)?.dataUrl;
    if (typeof dataUrl !== "string") return null;
    const match = /^data:image\/(?:png|jpeg|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(dataUrl);
    if (!match || match[0].length !== dataUrl.length || match[1].length % 4 !== 0) return null;
    return dataUrl;
  }

  function normalizeImages(article, localImages) {
    const localReferences = new Map();
    for (const image of article.querySelectorAll("img")) {
      const source = image.getAttribute("src") || "";
      const dataUrl = localImageDataUrl(source, localImages);
      if (dataUrl) {
        image.setAttribute("src", dataUrl);
        localReferences.set(image, source);
      } else if (!/^https:\/\//i.test(source)) {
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
    return localReferences;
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

  function addTimeline(timeline, colors, staticMode) {
    const { block, items, labels } = timeline;
    block.classList.add("wx-timeline");
    block.setAttribute("role", "list");
    block.style.cssText += ";box-sizing:border-box;min-width:0;max-width:100%;margin:16px 0 22px;padding:0;";

    if (staticMode) {
      block.style.cssText += `;padding-left:15px;border-left:2px solid ${colors.line};`;
    } else {
      const section = makeSwipeSection("左右滑动查看时间线", items.length, colors);
      block.before(section);
      section.append(block);
      enableSwipe(block, items);
      block.style.scrollSnapType = "x mandatory";
      block.style.scrollPaddingInline = "1px";
    }

    items.forEach((item, index) => {
      item.classList.add("wx-timeline-card");
      item.style.cssText += `;box-sizing:border-box;min-width:0;list-style:none;padding:12px 14px;
        border:1px solid ${colors.line};border-radius:9px;background-color:${colors.background};
        color:${colors.ink};overflow-wrap:anywhere;`;
      const label = labels[index];
      label.style.cssText += `;display:table;box-sizing:border-box;max-width:100%;margin:0 0 7px;
        padding:3px 8px;border-radius:4px;color:${colors.accent};background-color:${colors.panel};
        font-size:14px;line-height:1.45;font-weight:700;overflow-wrap:anywhere;`;

      if (staticMode) {
        item.style.cssText += ";position:relative;margin:0 0 11px;";
        const dot = document.createElement("span");
        dot.setAttribute("aria-hidden", "true");
        dot.style.cssText = `position:absolute;left:-21px;top:16px;width:8px;height:8px;
          border:2px solid ${colors.background};border-radius:50%;background-color:${colors.accent};`;
        item.prepend(dot);
      } else {
        item.style.borderTop = "3px solid " + colors.accent;
        item.style.scrollSnapStop = "always";
      }
    });
    if (!staticMode) items.at(-1).style.marginRight = "18%";
  }

  function drawRoleStepScene(scene, pose, colors) {
    const paper = colors.background;
    const soft = colors.soft || colors.panel;
    const bright = colors.secondary || colors.accent;
    const dark = colors.codeBackground || colors.ink;
    const warm = "#F6BA61";
    const mint = "#69CDB9";
    const art = {
      coding: `
        <path d="M99 82q11-3 18-15t17-15" stroke="${bright}" stroke-width="1.4" stroke-dasharray="2 5" fill="none"></path>
        <path d="M147 33l14-7h50l17 13v44h-81z" fill="${paper}" stroke="${colors.line}" stroke-width="1.5"></path>
        <path d="M211 26v13h17M161 47h45m-45 8h31m-31 8h43" fill="none" stroke="${bright}" stroke-width="1.4"></path>
        <path d="M132 58h27l8 7h65v30h-100z" fill="${colors.panel}" stroke="${colors.accent}" stroke-width="1.5"></path>
        <path d="M134 73h99l-8 25h-82z" fill="${bright}" stroke="${colors.accent}" stroke-width="1.4"></path>
        <path d="M176 85h15m13-65 2-6m10 9 8-4" fill="none" stroke="${paper}" stroke-width="2"></path>
        <circle cx="126" cy="46" r="2.8" fill="${warm}"></circle>`,
      thinking: `
        <circle cx="110" cy="72" r="2.5" fill="${bright}"></circle>
        <circle cx="119" cy="64" r="3.3" fill="${bright}"></circle>
        <path d="M133 36h98a7 7 0 0 1 7 7v43a7 7 0 0 1-7 7h-98a7 7 0 0 1-7-7V43a7 7 0 0 1 7-7z" fill="${dark}" stroke="${colors.ink}" stroke-width="1.5"></path>
        <path d="M127 49h110" fill="none" stroke="${bright}" stroke-opacity=".55"></path>
        <circle cx="137" cy="43" r="2" fill="#FF8582"></circle>
        <circle cx="145" cy="43" r="2" fill="${warm}"></circle>
        <circle cx="153" cy="43" r="2" fill="${mint}"></circle>
        <path d="M141 60l5 4-5 4m11 1h7m8-5h33m-33 12h21" fill="none" stroke="${mint}" stroke-width="1.7"></path>
        <path d="M141 76h16m37 0h20" fill="none" stroke="${bright}" stroke-width="1.6"></path>
        <path d="M219 18v12m-6-6h12" stroke="${bright}" stroke-width="1.6"></path>
        <circle cx="231" cy="24" r="1.7" fill="${warm}"></circle>`,
      idea: `
        <path d="M103 82q9-6 19-16m11-8 14-7" fill="none" stroke="${bright}" stroke-width="1.5" stroke-dasharray="2 5"></path>
        <path d="M149 43h80a4 4 0 0 1 4 4v42a4 4 0 0 1-4 4h-80a4 4 0 0 1-4-4V47a4 4 0 0 1 4-4z" fill="${paper}" stroke="${colors.accent}" stroke-width="1.5"></path>
        <path d="M145 60h88m-88 17h88m-77 16v5m66-5v5" fill="none" stroke="${colors.accent}" stroke-width="1.5"></path>
        <path d="M157 52h26m-26 17h34m-34 17h21" stroke="${bright}" stroke-width="2"></path>
        <circle cx="212" cy="52" r="2.6" fill="${mint}"></circle>
        <circle cx="222" cy="52" r="2.6" fill="${bright}"></circle>
        <circle cx="212" cy="69" r="2.6" fill="${mint}"></circle>
        <circle cx="222" cy="69" r="2.6" fill="${bright}"></circle>
        <circle cx="212" cy="86" r="2.6" fill="${mint}"></circle>
        <circle cx="222" cy="86" r="2.6" fill="${bright}"></circle>
        <path d="M176 37l11-17-1 11h8l-12 13 2-7z" fill="${warm}" stroke="#D99A3A" stroke-width="1"></path>
        <path d="M164 29l-5-4m45 5 5-4" fill="none" stroke="${warm}" stroke-width="1.6"></path>`,
      cheer: `
        <path d="M135 34h93a6 6 0 0 1 6 6v49a6 6 0 0 1-6 6h-93a6 6 0 0 1-6-6V40a6 6 0 0 1 6-6z" fill="${paper}" stroke="${colors.accent}" stroke-width="1.5"></path>
        <path d="M130 47h103m-80-6h63" fill="none" stroke="${bright}" stroke-width="1.5"></path>
        <circle cx="137" cy="41" r="1.5" fill="${warm}"></circle>
        <circle cx="143" cy="41" r="1.5" fill="${mint}"></circle>
        <path d="M140 57h20m-20 7h15m50 13h17m-17 6h13" fill="none" stroke="${colors.line}" stroke-width="2"></path>
        <circle cx="182" cy="71" r="15" fill="${soft}" stroke="${bright}" stroke-width="1.5"></circle>
        <path d="m175 71 4.5 4.5 9-9" fill="none" stroke="${colors.accent}" stroke-width="2.4"></path>
        <path d="M115 48l-7-3m13-7-3-6m121 17 5-4m-7 29 7 3m-65-52 1-6m13 9 5-5" stroke="${warm}" stroke-width="2"></path>
        <circle cx="234" cy="22" r="2.6" fill="${mint}"></circle>
        <circle cx="114" cy="85" r="2.5" fill="${bright}"></circle>`,
    };

    scene.setAttribute("aria-hidden", "true");
    scene.style.position = "relative";
    scene.style.overflow = "hidden";
    scene.style.minHeight = "120px";
    scene.insertAdjacentHTML("beforeend", `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="116" viewBox="0 0 260 116" preserveAspectRatio="none" focusable="false" style="position:absolute;inset:0;width:100%;height:100%;display:block;">
      <rect width="260" height="116" fill="${colors.panel}"></rect>
      <path d="M4 89C41 49 94 38 138 30s86 2 118-17v103H4z" fill="${soft}"></path>
      <path d="M6 101h247M20 111h219M42 93l-4 22m182-22 8 22" fill="none" stroke="${colors.line}" stroke-width="1"></path>
      <g stroke-linecap="round" stroke-linejoin="round">${art[pose] || art.coding}</g>
    </svg>`);

    const boy = boyIllustration(pose, 112);
    boy.style.cssText = "position:absolute;left:4%;bottom:0;display:block;width:44%;max-width:114px;height:auto;margin:0;";
    scene.append(boy);
  }

  function addRoleSteps(flow, colors, staticMode) {
    const { block, steps, start } = flow;
    block.classList.add("wx-role-steps");
    block.setAttribute("role", "list");
    block.style.cssText += ";box-sizing:border-box;max-width:100%;min-width:0;margin:16px 0 22px;padding:0;";
    if (!staticMode) {
      const section = makeSwipeSection("左右滑动查看分镜", steps.length, colors);
      block.before(section);
      section.append(block);
      enableSwipe(block, steps);
      block.style.scrollSnapType = "x mandatory";
      block.style.scrollPaddingInline = "1px";
      steps.at(-1).style.marginRight = "18%";
    }

    const poses = ["coding", "thinking", "idea", "thinking"].slice(0, steps.length - 1);
    poses.push("cheer");
    steps.forEach((step, index) => {
      step.classList.add("wx-role-step");
      step.style.cssText += `;box-sizing:border-box;min-width:0;max-width:none;list-style:none;padding:0;
        border:1px solid ${colors.line};border-radius:10px;background-color:${colors.background};
        box-shadow:0 2px 0 ${colors.line};overflow-wrap:anywhere;scroll-snap-stop:always;`;
      if (staticMode) step.style.margin = "0 0 12px";

      const number = document.createElement("strong");
      number.textContent = `第 ${start + index} 步`;
      number.style.cssText = `display:block;padding:7px 13px;background-color:#F7FBFD;border-radius:9px 9px 0 0;
        border-bottom:1px solid ${colors.line};color:${colors.accent};font-size:13px;line-height:1.4;`;

      const scene = document.createElement("section");
      scene.className = "wx-role-step-scene";
      scene.style.cssText = `box-sizing:border-box;border-bottom:1px solid ${colors.line};
        background-color:${colors.panel};`;

      const screenshot = step.querySelector(":scope > figure.wx-image");
      if (screenshot) {
        scene.classList.add("wx-role-step-custom");
        screenshot.style.margin = "0";
        screenshot.style.padding = "10px 11px";
        const image = screenshot.querySelector("img");
        image.style.cssText += ";display:block;width:100%;height:auto;border-radius:5px;box-shadow:none;";
        scene.append(screenshot);
      } else {
        drawRoleStepScene(scene, poses[index], colors);
      }

      const body = document.createElement("section");
      body.className = "wx-role-step-body";
      body.style.cssText = "box-sizing:border-box;min-width:0;padding:11px 13px 13px;";
      body.append(...step.childNodes);
      if (body.lastElementChild?.matches("p")) body.lastElementChild.style.marginBottom = "0";
      step.append(number, scene, body);
    });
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

  function createQuizHotspot(duration, area) {
    return `<rect class="wx-quiz-hit" ${area} fill="transparent" style="pointer-events:all;cursor:pointer;">
      <animate attributeName="width" values="100%;100%;0%" keyTimes="0;0.97;1" dur="${duration}" begin="click" fill="freeze" restart="never"></animate>
    </rect>`;
  }

  function createQuizCover(colors, index, label, scanline) {
    const paper = colors.paper || colors.background;
    const tint = scanline ? colors.secondary || colors.accent : colors.teal || colors.accent;
    const corner = scanline ? colors.soft || colors.line : colors.blush || colors.line;
    const duration = scanline ? "0.88s" : "0.72s";
    const paperTiming = scanline ? "0;0.56;1" : "0;0.42;1";
    const isHint = label === "提示";
    const tapLabel = isHint ? "点一下看提示" : "点一下揭晓答案";
    const icon = isHint
      ? '<path d="M9 16.5c0-2.3-3-3.1-3-6.5a6 6 0 1 1 12 0c0 3.4-3 4.2-3 6.5M9 17h6m-5.2 3h4.4M12 1v1M3 4l1.2 1.2M21 4l-1.2 1.2"></path>'
      : '<rect x="5" y="10" width="14" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2.5"></path>';
    const hotspot = createQuizHotspot(duration, 'y="-28%" width="100%" height="156%"');
    const feedback = scanline ? `<g opacity="0">
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.77;1" dur="0.64s" begin="click" fill="freeze" restart="never"></animate>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -23;0 18;0 18" keyTimes="0;0.67;1" dur="0.64s" begin="click" fill="freeze" restart="never"></animateTransform>
        <rect x="12%" y="45%" width="76%" height="2" rx="1" fill="${tint}"></rect>
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.53;0.72;1" dur="0.64s" begin="click" fill="freeze" restart="never"></animate>
          <svg x="74%" y="45%" width="26" height="20" viewBox="0 0 26 20" overflow="visible">
            <circle cx="10" cy="10" r="8.5" fill="${tint}"></circle>
            <path d="m6 10 2.6 2.6 5.1-5.3" fill="none" stroke="${paper}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path>
            <path d="M22 0v6m-3-3h6" fill="none" stroke="${tint}" stroke-width="1.25" stroke-linecap="round"></path>
          </svg>
          ${hotspot}
        </g>
      </g>
    </g>` : `<g opacity="0">
      <rect x="42%" y="62%" width="16%" height="3" rx="1.5" fill="${tint}"></rect>
      <animate attributeName="opacity" values="0;1;1" keyTimes="0;0.6;1" dur="0.3s" begin="click" fill="freeze" restart="never"></animate>
      ${hotspot}
    </g>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" class="wx-quiz-trigger" width="100%" height="100%" role="button" tabindex="0" aria-label="揭晓第 ${index} 题的${label}" style="position:absolute;top:0;left:0;z-index:1;display:block;pointer-events:none;">
      <g opacity="1">
        <rect width="100%" height="100%" fill="${colors.panel}"></rect>
        <rect x="5%" y="17%" width="90%" height="70%" rx="9" fill="${colors.line}"></rect>
        <rect x="4%" y="13%" width="92%" height="70%" rx="9" fill="${tint}" opacity="0.4"></rect>
        <rect x="3%" y="9%" width="94%" height="70%" rx="9" fill="${paper}" stroke="${colors.line}"></rect>
        <rect x="43%" y="9%" width="14%" height="5" rx="2.5" fill="${corner}"></rect>
        ${scanline ? `<svg x="50%" y="50%" width="24" height="24" transform="translate(-12 -32)" viewBox="0 0 24 24" fill="none" stroke="${isHint ? "#A56E20" : colors.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          ${icon}
        </svg>` : ""}
        <text x="50%" y="${scanline ? "50%" : "45%"}" dy="${scanline ? "14" : "0.3em"}" text-anchor="middle" fill="${colors.accent}" font-size="17" font-weight="700">${tapLabel}</text>
        ${feedback}
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -24" keyTimes="${paperTiming}" dur="${duration}" begin="click" fill="freeze" restart="never"></animateTransform>
        <animate attributeName="opacity" values="1;1;0" keyTimes="${paperTiming}" dur="${duration}" begin="click" fill="freeze" restart="never"></animate>
      </g>
    </svg>`;
  }

  function addQuizzes(quizzes, colors, staticMode, scanline) {
    quizzes.forEach(({ clue, clueMarker, hint, hintMarker, answer, answerMarker }, index) => {
      removeQuizMarker(clue, clueMarker);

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

      const parts = [
        { quote: hint, marker: hintMarker, label: "提示", className: "wx-quiz-hint" },
        { quote: answer, marker: answerMarker, label: "答案", className: "wx-quiz-answer" }
      ];
      for (const { quote, marker, label, className } of parts) {
        if (!quote) continue;
        removeQuizMarker(quote, marker);
        const panel = document.createElement("section");
        panel.className = "wx-quiz-panel";
        panel.style.cssText = "position:relative;overflow:hidden;border-radius:9px;";
        if (quote === hint) panel.style.marginBottom = "9px";
        card.append(panel);
        panel.append(quote);
        quote.classList.add(className);
        quote.style.cssText = `box-sizing:border-box;margin:0;padding:13px 15px;border:1px solid ${colors.line};border-radius:9px;background-color:${colors.paper || colors.background};`;
        const partLabel = document.createElement("strong");
        partLabel.textContent = label;
        partLabel.style.cssText = clueLabel.style.cssText;
        quote.prepend(partLabel);

        if (!staticMode) {
          quote.style.minHeight = "105px";
          panel.insertAdjacentHTML("beforeend", createQuizCover(colors, index + 1, label, scanline));
        }
      }
    });
  }

  function createDisclosureCover(colors, kind, index, mascot) {
    const { tapLabel, icon } = disclosureKinds[kind];
    const tint = mascot || kind === "highlight" ? colors.secondary || colors.accent : colors.accent;
    const surface = kind === "highlight" ? colors.soft || colors.panel : colors.panel;
    const paper = colors.paper || colors.background;
    const duration = "0.45s";

    return `<svg xmlns="http://www.w3.org/2000/svg" class="wx-quiz-trigger wx-disclosure-trigger" width="100%" height="100%" role="button" tabindex="0" aria-label="第 ${index} 张卡片，${tapLabel}" style="position:absolute;top:0;left:0;z-index:1;display:block;pointer-events:none;">
      <g opacity="1">
        <rect width="100%" height="100%" fill="${paper}"></rect>
        <rect x="0.5%" y="1%" width="99%" height="98%" rx="8" fill="${surface}" stroke="${colors.line}"></rect>
        <svg x="17" y="50%" width="31" height="31" transform="translate(0 -15.5)" viewBox="0 0 31 31" overflow="visible">
          <circle cx="15.5" cy="15.5" r="15" fill="${paper}" stroke="${tint}" opacity="0.9"></circle>
          <g transform="translate(6 6) scale(.8)" fill="none" stroke="${colors.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
        </svg>
        <text x="58" y="50%" dy=".35em" fill="${colors.accent}" font-size="15" font-weight="700">${tapLabel}</text>
        <svg x="100%" y="50%" width="18" height="18" transform="translate(-37 -9)" viewBox="0 0 18 18" overflow="visible">
          <path d="m3 6 6 6 6-6" fill="none" stroke="${colors.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
        ${createQuizHotspot(duration, 'width="100%" height="100%"')}
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -12" keyTimes="0;0.25;1" dur="${duration}" begin="click" fill="freeze" restart="never"></animateTransform>
        <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.25;1" dur="${duration}" begin="click" fill="freeze" restart="never"></animate>
      </g>
    </svg>`;
  }

  function addDisclosures(disclosures, colors, staticMode, mascot) {
    disclosures.forEach(({ kind, question, questionMarker, answer, answerMarker }, index) => {
      const { title, answerLabel } = disclosureKinds[kind];
      const paper = colors.paper || colors.background;
      removeQuizMarker(question, questionMarker);
      removeQuizMarker(answer, answerMarker);

      const card = document.createElement("section");
      card.className = `wx-disclosure wx-disclosure-${kind}`;
      card.style.cssText = `box-sizing:border-box;margin:17px 0 22px;padding:13px;border:1px solid ${colors.line};border-radius:10px;background-color:${paper};`;
      question.before(card);
      card.append(question);

      const lead = document.createElement("strong");
      lead.textContent = title;
      lead.style.cssText = `display:inline-block;margin:0 0 5px;font-size:12px;line-height:1.5;color:${colors.accent};`;
      if (kind === "highlight") {
        card.style.borderTop = `3px solid ${colors.secondary || colors.accent}`;
        lead.style.cssText += `;padding:1px 6px;border-radius:4px;background-color:${colors.soft || colors.panel};`;
      }
      question.classList.add("wx-disclosure-question");
      question.style.cssText = "box-sizing:border-box;margin:0 0 10px;padding:0 2px;border:0;background-color:transparent;";
      question.prepend(lead);

      const panel = document.createElement("section");
      panel.className = "wx-disclosure-panel";
      panel.style.cssText = "position:relative;overflow:hidden;border-radius:8px;";
      card.append(panel);
      panel.append(answer);

      const label = document.createElement("strong");
      label.textContent = answerLabel;
      label.style.cssText = lead.style.cssText;
      answer.classList.add("wx-disclosure-answer");
      answer.style.cssText = `box-sizing:border-box;margin:0;padding:10px 12px;border:1px solid ${colors.line};border-radius:8px;background-color:${paper};`;
      answer.prepend(label);

      if (!staticMode) {
        answer.style.minHeight = "66px";
        panel.insertAdjacentHTML("beforeend", createDisclosureCover(colors, kind, index + 1, mascot));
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

  function findBoyNotes(article, quizQuotes) {
    const notes = new Map();
    for (const quote of article.querySelectorAll(":scope > blockquote")) {
      if (quizQuotes.has(quote)) continue;
      const paragraph = quote.firstElementChild;
      if (paragraph?.tagName !== "P") continue;
      const marker = paragraph.textContent.match(/^\s*(提示|注意|小结)\s*[:：]\s*/);
      if (!marker || (!quote.textContent.slice(marker[0].length).trim() && !quote.querySelector("img"))) continue;
      notes.set(quote, { prefix: marker[0], title: marker[1], ...boyNotes[marker[1]] });
    }
    return notes;
  }

  function addBoyIllustrations(article, quote, quizzes, quizQuotes, notes) {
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

    for (const [note, { prefix, title, tone, pose }] of notes) {
      removeQuizMarker(note, prefix);
      note.classList.add("wx-boy-note", "wx-boy-note-" + tone);
      const label = document.createElement("strong");
      label.className = "wx-boy-note-label";
      label.textContent = title;
      const paragraph = note.querySelector("p");
      if (paragraph) {
        addBoyAside(paragraph, pose, 46);
      } else {
        label.append(boyIllustration(pose, 46));
      }
      note.prepend(label);
    }

    if (!notes.size) {
      const note = Array.from(article.querySelectorAll(":scope > blockquote"))
        .find((candidate) => candidate !== quote && !quizQuotes.has(candidate) && candidate.querySelector("p")?.textContent.trim());
      addBoyAside(note?.querySelector("p"), "idea", 46);
    }
    addBoyAside(quote?.querySelector("p"), "thinking", 48);

    for (const { clue, hint, answer } of quizzes) {
      addBoyAside(clue.querySelector("p"), "thinking", 48);
      addBoyAside(hint?.querySelector("p"), "idea", 48);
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

  window.renderArticle = function renderArticle(markdown, themeKey, staticMode = false, localImages = new Map()) {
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

    const localReferences = normalizeImages(article, localImages);
    const plain = plainText(article).replace(/^\n+|\n+$/g, "");
    const explicitFlow = findFlow(article, true);
    const timeline = findTimeline(article, explicitFlow?.block);
    const flow = explicitFlow || (themeKey !== "gridBlue" ? findFlow(article, false, timeline?.block) : null);
    const quizzes = findQuizzes(article);
    const disclosures = findDisclosures(article);
    const quizQuotes = new Set(quizzes.flatMap(({ clue, hint, answer }) => hint ? [clue, hint, answer] : [clue, answer]));
    for (const { question, answer } of disclosures) {
      quizQuotes.add(question);
      quizQuotes.add(answer);
    }
    const notes = theme.boyIllustrations ? findBoyNotes(article, quizQuotes) : new Map();
    const quote = findTroubleshootingQuote(article, quizQuotes, notes);
    if (flow) addFlow(flow, colors, staticMode);
    if (quote) addReveal(quote, colors, staticMode);
    if (theme.headingDecoration) addHeadingDecoration(article, colors);
    if (theme.codeWindow) addCodeWindows(article);
    if (theme.boyIllustrations) addBoyIllustrations(article, quote, quizzes, quizQuotes, notes);
    applyTheme(article, theme.styles);
    addQuizzes(quizzes, colors, staticMode, theme.boyIllustrations);
    addDisclosures(disclosures, colors, staticMode, theme.boyIllustrations);
    if (timeline) addTimeline(timeline, colors, staticMode);

    if (flow && theme.boyIllustrations) addRoleSteps(flow, colors, staticMode);
    else if (flow && !staticMode) addStepSwipe(flow, colors);
    const comparisons = addImageComparisons(article, colors, staticMode);
    const imageSwipes = staticMode ? 0 : addImageSwipes(article, colors);
    const images = Array.from(article.querySelectorAll("img"));
    const localImageIds = images.map((image) => localReferences.get(image)).filter(Boolean);

    return {
      title,
      html: article.outerHTML,
      plain,
      effects: {
        flow: Boolean(flow && !staticMode),
        reveal: Boolean(quote && !staticMode),
        swipe: Boolean(!staticMode && (flow || timeline || comparisons || imageSwipes)),
        disclosure: !staticMode && disclosures.length > 0,
        comparison: !staticMode && comparisons > 0,
        comparisonCount: comparisons,
        quiz: !staticMode && quizzes.length > 0,
        quizCount: quizzes.length
      },
      localImages: Array.from(new Set(localImageIds)),
      localImageCount: localImageIds.length,
      externalImageCount: images.length - localImageIds.length
    };
  };
})();
