# WeChat

[打开公众号排版工作台](https://yuzhongfanxing.github.io/WeChat/)

导入 Markdown，切换主题，再把排好的富文本整篇粘贴到微信公众号。网页无需登录，文件在浏览器里读取。下载仓库后也可以直接在 Chrome 或 Edge 打开 `index.html`。

## 使用方法

1. 点「导入 Markdown」，选择 `.md` 文件。也可以把文件拖进原稿区，或直接粘贴内容。
2. 在手机预览上方挑选主题。点「互动样稿」看点按揭晓、改前改后和流程动效。打开「静态版」可纵向查看完整内容。
3. 分别复制标题和正文到公众号。保存草稿后，用手机微信检查图片、滑动和点击效果。

默认主题「全栈蓝 · 方格纸」用浅方格、蓝色双层小标题和衬线正文排版。蓝帽衫男孩会出现在开篇、提示和排错，选用这个主题即可随正文复制插图。 [排版参考](https://www.mdnice.com/writing/633391e3fb264962bb886824dc24ff6c) · [下载教程样稿](./sample.md)

## 在 Markdown 中写互动

- **点按揭晓**。每题写一段 `> 线索：` 和一段 `> 答案：`，中间可加 `> 提示：`。各段引用之间空一行。读者可以分别点开提示和答案，图片也可以放在引用内。排错部分的首条普通引用可以生成简短的点按提示。
- **角色提示卡**。全栈蓝将独立的 `> 提示：`、`> 注意：` 和 `> 小结：` 分别排成带角色插图的卡片。
- **改前改后**。连续添加两张图片，每张单独成段，替代文字分别以 `改前：` 和 `改后：` 开头。手机上左右滑动查看两张图，静态版会纵向排列。
- **流程分镜**。在 `## 流程演示` 下写 3–5 项编号步骤。全栈蓝会配上角色分镜，静态版按顺序纵向排列。想给某一步换画面时，在该步骤内另起一段写 HTTPS 图片，图片行与列表正文对齐。该步的第一张独立图片会和图注一起成为分镜画面。

[打开互动样稿](https://yuzhongfanxing.github.io/WeChat/?sample=interactive) · [下载 Markdown](./quiz.md) · [推文参考](https://mp.weixin.qq.com/s/5cZg5bekaM2Q-BXFirnfFA)

## 写给 AI 的排版指令

> 把素材整理成公众号 Markdown。用一个一级标题作为文章标题。需要比对两张截图时，分两段写 HTTPS 图片，替代文字分别以「改前：」和「改后：」起头。想做猜题时，分别写「线索」和「答案」引文。完整步骤和命令留在正文里。

横滑卡片使用内联 CSS。全栈蓝的点按揭晓用 SVG 接收一次点击，让蓝光扫过卡片并移开遮罩。公众号保存后请用手机微信检查，遇到效果失效时可切到「静态版」重贴。 [Doocs 微信 SVG Skill](https://github.com/doocs/md/blob/main/.agents/skills/wechat-svg/SKILL.md)

## 项目结构

网页直接从 `index.html` 加载。`src/themes.js` 定义主题，`src/render.js` 负责生成适合复制的正文，`src/app.js` 管理导入、预览与剪贴板。Markdown 解析由随项目提供的 [markdown-it](https://github.com/markdown-it/markdown-it) 实现。 [第三方许可证](./vendor/markdown-it-LICENSE.txt)
