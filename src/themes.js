(() => {
  const sans = 'Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  const serif = '"Instrument Serif", "Songti SC", "Noto Serif CJK SC", SimSun, Georgia, serif';
  const chineseSerif = 'Georgia, "Noto Serif CJK SC", "Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", "NSimSun", serif';
  const mono = '"IBM Plex Mono", Consolas, "Liberation Mono", "Courier New", monospace';

  function common(colors, titleFont = sans) {
    const { accent, ink, muted, panel, line, background, codeBackground, codeInk } = colors;

    return {
      ".wechat-article": `box-sizing: border-box; padding: 20px 16px 28px; color: ${ink}; background-color: ${background}; font-family: ${sans}; font-size: 16px; line-height: 1.78; text-align: left; overflow-wrap: anywhere;`,
      h1: `margin: 4px 0 19px; color: ${ink}; font-family: ${titleFont}; font-size: 30px; line-height: 1.24; font-weight: 750; letter-spacing: -0.025em;`,
      h2: `margin: 32px 0 13px; color: ${ink}; font-family: ${titleFont}; font-size: 22px; line-height: 1.35; font-weight: 700;`,
      "h3, h4, h5, h6": `margin: 22px 0 9px; color: ${accent}; font-family: ${titleFont}; font-size: 17px; line-height: 1.45; font-weight: 700;`,
      p: `margin: 0 0 15px; color: ${ink}; font-size: 16px; line-height: 1.78; text-indent: 0;`,
      "ol, ul": `margin: 0 0 17px; padding: 0 0 0 25px; color: ${ink}; font-size: 16px;`,
      li: "margin: 0 0 7px; line-height: 1.68;",
      "li p": "margin: 0 0 6px;",
      "li ol, li ul": "margin: 6px 0 0; padding-left: 21px;",
      a: `color: ${accent}; text-decoration: underline; overflow-wrap: anywhere;`,
      strong: "font-weight: 750;",
      em: "font-style: italic;",
      blockquote: `box-sizing: border-box; margin: 18px 0 20px; padding: 12px 14px; border-left: 3px solid ${accent}; border-radius: 0 8px 8px 0; color: ${ink}; background-color: ${panel};`,
      "blockquote p": "margin: 0 0 6px;",
      "blockquote p:last-child": "margin-bottom: 0;",
      code: `padding: 1px 4px; border-radius: 4px; color: ${accent}; background-color: ${panel}; font-family: ${mono}; font-size: 0.9em; overflow-wrap: anywhere;`,
      pre: `box-sizing: border-box; margin: 15px 0 21px; padding: 14px 15px; max-width: 100%; overflow-x: auto; border-radius: 8px; color: ${codeInk}; background-color: ${codeBackground}; font-family: ${mono}; font-size: 13px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere;`,
      "pre code": `display: block; padding: 0; border-radius: 0; color: ${codeInk}; background-color: transparent; font-family: ${mono}; font-size: inherit; line-height: inherit; white-space: inherit; overflow-wrap: inherit;`,
      table: `width: 100%; margin: 4px 0 18px; border: 1px solid ${line}; border-collapse: collapse; font-size: 14px; line-height: 1.55;`,
      "th, td": `padding: 8px 9px; border: 1px solid ${line}; color: ${ink}; text-align: left; vertical-align: top; overflow-wrap: anywhere;`,
      th: `background-color: ${panel}; font-weight: 700;`,
      "tbody tr:nth-child(even) td": `background-color: ${panel};`,
      hr: `height: 0; margin: 26px 0; border: 0; border-top: 1px solid ${line};`,
      img: "max-width: 100%; height: auto; vertical-align: middle; border-radius: 7px;",
      ".wx-image": "margin: 20px 0;",
      figcaption: `margin-top: 7px; color: ${muted}; font-size: 13px; line-height: 1.5; text-align: center;`,
      ".wx-flow": "box-sizing: border-box; margin: 18px 0 22px;",
      ".wx-reveal": "box-sizing: border-box; margin: 13px 0 16px;",
      ".wx-flow-static, .wx-reveal-static": `padding: 12px 14px; border: 1px solid ${line}; border-radius: 8px; color: ${ink}; background-color: ${panel};`,
      ".wx-flow-static p:last-child, .wx-reveal-static p:last-child": "margin-bottom: 0;",
    };
  }

  const manual = {
    accent: "#275C9E", ink: "#172A3F", muted: "#4A6079", panel: "#EDF4FC",
    line: "#CCD9E8", background: "#FCFDFF", deep: "#193C66", soft: "#DCEBFF",
    codeBackground: "#172B43", codeInk: "#ECF4FF",
  };
  const magazine = {
    accent: "#974526", ink: "#33261D", muted: "#6B5547", panel: "#F3E8D8",
    line: "#DDC7AD", background: "#FFFBF3", deep: "#6F3022", soft: "#F2DCCB",
    codeBackground: "#F0E3D2", codeInk: "#3D2C20",
  };
  const terminal = {
    accent: "#176452", ink: "#29283E", muted: "#5B5474", panel: "#EFEDF8",
    line: "#D8D1EC", background: "#FCFAFF", deep: "#1A1933", soft: "#E8E0F7",
    codeBackground: "#101227", codeInk: "#D7FFEA",
  };

  const gridBlue = {
    accent: "#156DAE", secondary: "#40B8FA", ink: "#383838", muted: "#626262",
    panel: "#F2F8FC", line: "#DCE7EE", background: "#FFFFFF", deep: "#1D78B3",
    soft: "#9FDBFC", codeBackground: "#282C34", codeInk: "#ECEFF4",
  };
  const riddle = {
    accent: "#07645F", secondary: "#25B4AA", ink: "#262B2A", muted: "#526864",
    panel: "#EEF9F8", line: "#87DADA", background: "#FFFFFF", paper: "#FFFFFF",
    deep: "#144740", soft: "#DBF1EE", teal: "#25B4AA", blush: "#FFB2BE", lime: "#8EC965",
    codeBackground: "#183532", codeInk: "#ECFBF7",
  };
  const aurora = {
    accent: "#274FBD", secondary: "#AE245F", ink: "#222B49", muted: "#576381",
    panel: "#EBF1FF", line: "#D1DAF2", background: "#F9FAFF",
    deep: "#192449", soft: "#FCE7F3", codeBackground: "#121B38", codeInk: "#EDF2FF",
  };
  const citrus = {
    accent: "#A5371D", secondary: "#8A4A04", ink: "#3A261E", muted: "#6E5143",
    panel: "#FFF0D6", line: "#EFC893", background: "#FFF9EF",
    deep: "#4E241A", soft: "#FFD083", codeBackground: "#362018", codeInk: "#FFF1D5",
  };
  const jade = {
    accent: "#166350", secondary: "#795221", ink: "#223C36", muted: "#4D665E",
    panel: "#E5F4E9", line: "#BFD8C7", background: "#F8FCF6",
    deep: "#17483E", soft: "#F6EDD6", codeBackground: "#112E28", codeInk: "#E2F5E8",
  };
  const violet = {
    accent: "#6244A4", secondary: "#8B2D6C", ink: "#342541", muted: "#685576",
    panel: "#F0E9FA", line: "#DCCCEB", background: "#FCF8FF",
    deep: "#432A69", soft: "#F7E5F0", codeBackground: "#271A41", codeInk: "#F4E8FF",
  };

  const gridBlueStyles = common(gridBlue, chineseSerif);
  const gridBluePaper = `background-color: ${gridBlue.background};
    background-image: linear-gradient(to right, #F4F1F1 1px, transparent 1px),
      linear-gradient(to bottom, #F4F1F1 1px, transparent 1px);
    background-position: 0 0; background-size: 24px 24px;`;
  const riddleStyles = common(riddle);
  const auroraStyles = common(aurora);
  const citrusStyles = common(citrus);
  const jadeStyles = common(jade, serif);
  const violetStyles = common(violet, serif);

  function gradient(fallback, colors) {
    return `background-color: ${fallback}; background-image: linear-gradient(${colors});`;
  }

  const auroraBanner = "122deg, #204CB5 0%, #5935AF 57%, #9F2D6B 100%";
  const citrusBanner = "115deg, #FFD996 0%, #FFBE76 52%, #FFAF92 100%";
  const jadeBanner = "116deg, #D5F0DF 0%, #E6F3DD 62%, #F7EACD 100%";
  const violetBanner = "122deg, #442868 0%, #633277 56%, #8A3270 100%";

  window.articleThemes = {
    gridBlue: {
      name: "全栈蓝 · 方格纸",
      swatch: "linear-gradient(140deg, #DDF2FD 0%, #FFFFFF 56%, #36B5F3 100%)",
      headingDecoration: true,
      codeWindow: true,
      boyIllustrations: true,
      paperStyles: gridBluePaper,
      colors: gridBlue,
      styles: {
        ...gridBlueStyles,
        ".wechat-article": `${gridBlueStyles[".wechat-article"]}
          font-family: ${chineseSerif}; font-size: 17px; line-height: 1.72;
          letter-spacing: 0.006em; word-break: normal; overflow-wrap: break-word; ${gridBluePaper}`,
        h1: `${gridBlueStyles.h1} margin: 4px 0 34px; color: #2693C9; font-size: 30px;
          font-weight: 700; letter-spacing: 0; line-height: 1.36;
          word-break: normal; overflow-wrap: break-word;`,
        h2: `${gridBlueStyles.h2} margin: 34px 0 26px; border-bottom: 4px solid ${gridBlue.secondary};
          color: #238FC8; font-size: 23px; font-weight: 700; line-height: 1.42;
          letter-spacing: 0; word-break: normal; overflow-wrap: break-word;`,
        "h2:first-child": "margin-top: 12px;",
        ".wx-heading-icon": `display: inline-block; box-sizing: border-box; width: 22px; height: 20px;
          margin-right: 6px; line-height: 1; vertical-align: -1px;`,
        ".wx-heading-rail": `display: block; box-sizing: border-box; width: 65%; height: 11px;
          margin: -6px 0 0 auto; border-radius: 7px 0 0 0; background-color: rgba(64, 184, 250, 0.5);`,
        ".wx-boy-heading-row": "display: table; width: 100%; table-layout: fixed;",
        ".wx-boy-heading-text": "display: table-cell; vertical-align: bottom; padding: 0 6px 5px 0;",
        ".wx-boy-heading-sticker": "display: table-cell; width: 75px; vertical-align: bottom; padding: 0 4px 4px 0;",
        "img.wx-boy-illustration": "display: block; height: auto; margin: 0; border: 0; border-radius: 0; box-shadow: none;",
        ".wx-boy-aside": "overflow: hidden;",
        ".wx-boy-aside img.wx-boy-illustration": "float: right; max-width: 26%; margin: 1px 0 1px 9px;",
        "blockquote.wx-boy-note": `margin: 20px 0 24px; padding: 11px 13px 12px;
          border: 1px solid #DDEAF2; border-left: 3px solid #79BEE5;
          border-radius: 2px 8px 8px 2px; background-color: #F1F8FC;`,
        "blockquote.wx-boy-note-caution": "border-color: #EFE2C8; border-left-color: #D9A755; background-color: #FFF8E9;",
        "blockquote.wx-boy-note-summary": "border-color: #DCE9F1; border-left-color: #9FC5DD; background-color: #F8FBFD;",
        ".wx-boy-note-label": `display: block; margin: 0 0 5px; color: #235E88; font-family: ${sans};
          font-size: 13px; font-weight: 700; line-height: 1.5; letter-spacing: 0.05em;`,
        ".wx-boy-note-caution .wx-boy-note-label": "color: #80551C;",
        ".wx-boy-note-label img.wx-boy-illustration": "float: right; max-width: 26%;",
        ".wx-boy-note p:last-child": "margin-bottom: 0;",
        p: `${gridBlueStyles.p} margin-bottom: 19px; font-size: 17px; line-height: 1.72;`,
        "ol, ul": `${gridBlueStyles["ol, ul"]} font-size: 17px;`,
        li: `${gridBlueStyles.li} line-height: 1.86;`,
        a: `${gridBlueStyles.a} color: #1273A8; text-underline-offset: 3px;`,
        strong: `color: ${gridBlue.deep}; font-weight: 700;`,
        code: `${gridBlueStyles.code} padding: 2px 5px; border-radius: 5px;
          background-color: #F0F1F4; font-size: 0.9em;`,
        "pre strong": "color: inherit;",
        pre: `${gridBlueStyles.pre} padding: 13px 14px; border-radius: 8px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.21);`,
        ".wx-code-frame": `box-sizing: border-box; margin: 17px 0 23px; max-width: 100%;
          overflow: hidden; background-color: ${gridBlue.codeBackground}; border-radius: 8px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.21);`,
        ".wx-code-window": "display: block; height: 26px; padding-left: 11px; line-height: 26px;",
        ".wx-code-dot": "display: inline-block; width: 8px; height: 8px; margin-right: 5px; border-radius: 50%; vertical-align: 1px;",
        ".wx-code-dot:nth-child(1)": "background-color: #FF5F57;",
        ".wx-code-dot:nth-child(2)": "background-color: #FEBC2E;",
        ".wx-code-dot:nth-child(3)": "background-color: #28C840;",
        ".wx-code-frame pre": "margin: 0; padding-top: 0; border-radius: 0; box-shadow: none;",
        ".wx-image": "margin: 21px 0 24px;",
        ".wx-image img": "display: block; margin: 0 auto; border-radius: 9px; box-shadow: 0 4px 11px rgba(0, 0, 0, 0.20);",
        ".wx-image figcaption": "margin-top: 10px; color: #6C6C6C; font-size: 15px; line-height: 1.48;",
      },
    },
    riddle: {
      name: "青绿猜图",
      swatch: "linear-gradient(135deg, #EEF9F8 0%, #87DADA 52%, #25B4AA 100%)",
      colors: riddle,
      styles: {
        ...riddleStyles,
        ".wechat-article": `${riddleStyles[".wechat-article"]}
          padding: 20px 13px 29px; font-size: 15px; font-weight: 400; line-height: 1.95;
          letter-spacing: 0.04em;`,
        h1: `${riddleStyles.h1} padding: 15px 13px 17px; border: 1px solid ${riddle.line};
          border-top: 4px solid ${riddle.teal}; border-radius: 2px 12px 2px 2px;
          box-shadow: 5px 5px 0 ${riddle.soft}; background-color: ${riddle.paper}; color: ${riddle.deep};
          font-size: 29px; letter-spacing: 0.015em;`,
        h2: `${riddleStyles.h2} padding: 6px 13px 7px; border: 1px solid ${riddle.line};
          border-left: 4px solid ${riddle.teal}; border-radius: 3px 15px 15px 3px;
          background-color: ${riddle.panel}; color: ${riddle.deep}; font-size: 20px; letter-spacing: 0.035em;`,
        p: `${riddleStyles.p} font-size: 15px; font-weight: 400; line-height: 1.95;`,
        "ol, ul": `${riddleStyles["ol, ul"]} font-size: 15px;`,
        li: `${riddleStyles.li} line-height: 1.87;`,
        blockquote: `${riddleStyles.blockquote} border: 1px solid ${riddle.line};
          border-radius: 2px; box-shadow: 5px 5px 0 ${riddle.soft}; background-color: ${riddle.paper};`,
        "blockquote strong": `color: ${riddle.accent};`,
        ".wx-image": `${riddleStyles[".wx-image"]} padding: 5px; border: 1px solid ${riddle.line};
          border-radius: 3px; background-color: ${riddle.paper};`,
        img: `${riddleStyles.img} border-radius: 1px;`,
        hr: `${riddleStyles.hr} width: 58%; margin-right: auto; margin-left: auto;
          border-top: 2px dotted ${riddle.teal};`,
      },
    },
    aurora: {
      name: "极光蓝粉",
      swatch: `linear-gradient(${auroraBanner})`,
      colors: aurora,
      styles: {
        ...auroraStyles,
        ".wechat-article": `${auroraStyles[".wechat-article"]}
          ${gradient(aurora.background, "152deg, #F2F7FF 0%, #FFFFFF 52%, #FFF1F8 100%")}`,
        h1: `${auroraStyles.h1} padding: 17px 16px 20px; border-radius: 12px;
          color: #FFFFFF; ${gradient(aurora.accent, auroraBanner)}`,
        h2: `${auroraStyles.h2} padding: 9px 12px 10px; border-left: 4px solid ${aurora.accent};
          border-radius: 0 8px 8px 0; color: ${aurora.deep};
          ${gradient(aurora.panel, "105deg, #E3EEFF 0%, #F6E8FF 68%, #FCE5F0 100%")}`,
        "h3, h4, h5, h6": `${auroraStyles["h3, h4, h5, h6"]} color: ${aurora.secondary};`,
        blockquote: `${auroraStyles.blockquote} border-left-color: ${aurora.secondary}; border-radius: 0 10px 10px 0;
          ${gradient(aurora.soft, "110deg, #FBE7F2 0%, #F3E8FC 100%")}`,
        pre: `${auroraStyles.pre} border-top: 3px solid #9BAEFF;
          background-image: linear-gradient(118deg, #111C39, #251936);`,
      },
    },
    citrus: {
      name: "柑橘晨报",
      swatch: `linear-gradient(${citrusBanner})`,
      colors: citrus,
      styles: {
        ...citrusStyles,
        h1: `${citrusStyles.h1} padding: 13px 14px 16px; border-top: 4px solid ${citrus.accent};
          border-bottom: 2px solid ${citrus.accent}; color: ${citrus.deep};
          ${gradient(citrus.soft, citrusBanner)}`,
        h2: `${citrusStyles.h2} padding: 7px 12px; border-bottom: 2px solid ${citrus.accent};
          color: ${citrus.deep}; ${gradient(citrus.panel, "105deg, #FFE1A9 0%, #FFF0D5 100%")}`,
        blockquote: `${citrusStyles.blockquote} border: 1px solid ${citrus.line}; border-top: 3px solid ${citrus.accent};
          border-radius: 2px; background-color: #FFF2DD;`,
        pre: `${citrusStyles.pre} border-left: 3px solid #F6B76B; border-radius: 3px;`,
        hr: `${citrusStyles.hr} border-top-color: ${citrus.accent};`,
      },
    },
    jade: {
      name: "翡翠画报",
      swatch: `linear-gradient(${jadeBanner})`,
      colors: jade,
      styles: {
        ...jadeStyles,
        h1: `${jadeStyles.h1} padding: 17px 13px 19px; border-top: 2px solid ${jade.accent};
          border-bottom: 1px solid ${jade.line}; color: ${jade.deep}; font-size: 34px;
          ${gradient(jade.panel, jadeBanner)}`,
        h2: `${jadeStyles.h2} padding: 3px 0 8px; border-bottom: 2px solid ${jade.line};
          color: ${jade.deep}; font-size: 25px;`,
        blockquote: `${jadeStyles.blockquote} border-left: 3px solid ${jade.secondary};
          border-radius: 0 12px 12px 0; ${gradient(jade.panel, "112deg, #E2F3E6 0%, #F7EFD8 100%")}`,
        pre: `${jadeStyles.pre} border-bottom: 3px solid #81C1A3;
          background-image: linear-gradient(110deg, #102E28, #1F3B32);`,
        hr: `${jadeStyles.hr} width: 30%; margin-right: auto; margin-left: auto; border-top-color: ${jade.secondary};`,
      },
    },
    violet: {
      name: "紫罗兰剧场",
      swatch: `linear-gradient(${violetBanner})`,
      colors: violet,
      styles: {
        ...violetStyles,
        ".wechat-article": `${violetStyles[".wechat-article"]}
          ${gradient(violet.background, "154deg, #F9F0FF 0%, #FFFFFF 57%, #FDF0F6 100%")}`,
        h1: `${violetStyles.h1} padding: 19px 15px; border-radius: 14px 14px 4px 4px;
          color: #FFFFFF; font-size: 34px; text-align: center; ${gradient(violet.deep, violetBanner)}`,
        h2: `${violetStyles.h2} padding: 8px 12px; border-radius: 8px 8px 2px 2px;
          color: #FFFFFF; font-size: 23px; ${gradient(violet.deep, violetBanner)}`,
        "h3, h4, h5, h6": `${violetStyles["h3, h4, h5, h6"]} color: ${violet.secondary};`,
        blockquote: `${violetStyles.blockquote} border: 1px solid ${violet.line}; border-radius: 10px;
          ${gradient(violet.panel, "115deg, #EDE3FA 0%, #F9E5F1 100%")}`,
        pre: `${violetStyles.pre} border: 1px solid ${violet.accent}; border-radius: 10px;`,
      },
    },
    manual: {
      name: "蓝灰手册",
      swatch: "linear-gradient(125deg, #275C9E, #DCEBFF)",
      colors: manual,
      styles: {
        ...common(manual),
        h1: `${common(manual).h1} padding: 14px 0 15px; border-top: 4px solid ${manual.accent}; border-bottom: 1px solid ${manual.line};`,
        h2: `${common(manual).h2} padding: 6px 10px; border-left: 4px solid ${manual.accent}; background-color: ${manual.panel}; border-radius: 0 6px 6px 0;`,
      },
    },
    magazine: {
      name: "暖白杂志",
      swatch: "linear-gradient(125deg, #974526, #F3E8D8)",
      colors: magazine,
      styles: {
        ...common(magazine, serif),
        h1: `${common(magazine, serif).h1} margin-top: 8px; padding: 16px 0 18px; border-top: 1px solid ${magazine.accent}; border-bottom: 1px solid ${magazine.line}; font-size: 34px; letter-spacing: -0.015em; text-align: center;`,
        h2: `${common(magazine, serif).h2} padding-bottom: 8px; border-bottom: 1px solid ${magazine.line}; color: ${magazine.deep}; font-size: 24px;`,
        blockquote: `${common(magazine, serif).blockquote} padding: 13px 15px 14px; border-top: 1px solid ${magazine.line}; border-left: 0; border-bottom: 1px solid ${magazine.line}; border-radius: 0; font-family: ${serif};`,
        pre: `${common(magazine, serif).pre} border: 1px solid ${magazine.line}; border-radius: 5px;`,
        hr: `${common(magazine, serif).hr} width: 22%; margin-right: auto; margin-left: auto; border-top-color: ${magazine.accent};`,
      },
    },
    terminal: {
      name: "深靛终端",
      swatch: "linear-gradient(125deg, #101227, #176452 60%, #D7FFEA)",
      colors: terminal,
      styles: {
        ...common(terminal),
        h1: `${common(terminal).h1} margin-top: 0; padding: 14px 12px; border: 1px solid ${terminal.deep}; border-top: 4px solid #76CDB3; border-radius: 8px; color: ${terminal.codeInk}; background-color: ${terminal.deep}; font-family: ${mono}; font-size: 29px;`,
        h2: `${common(terminal).h2} padding-bottom: 8px; border-bottom: 2px solid ${terminal.line}; color: ${terminal.deep}; font-family: ${mono};`,
        blockquote: `${common(terminal).blockquote} border: 1px solid ${terminal.line}; border-left: 3px solid ${terminal.accent}; border-radius: 7px;`,
        pre: `${common(terminal).pre} border: 1px solid ${terminal.deep};`,
      },
    },
  };
})();
