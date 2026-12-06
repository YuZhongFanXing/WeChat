# 只看一半，你能猜出这个开发场景吗？

先看线索，卡住了就点开提示。想好以后，再揭晓答案。

## 第一关 · 屏幕里藏着什么？

> 线索：地址栏里有一个只属于这台电脑的地址。图的下半部分，究竟连接着什么？
>
> ![线索图：只显示地址栏的浏览器](https://yuzhongfanxing.github.io/WeChat/assets/quiz-clue.png)

> 提示：留意地址栏里的 `127.0.0.1`。它指向正在打开浏览器的那台设备。

> 答案：浏览器连接到了同一台电脑上的本地服务器。
>
> ![完整图：浏览器通过本机地址访问开发服务器](https://yuzhongfanxing.github.io/WeChat/assets/quiz-answer.png)

`127.0.0.1` 始终指向当前设备。常见的使用场景是预览还没发布的网页。

## 同一个地址，为什么页面变了？

左边是 Python 看到的目录，右边是放入 `index.html` 后刷新看到的首页。两张图用的是同一个地址。

![改前：目录里没有首页，浏览器列出文件](https://yuzhongfanxing.github.io/WeChat/assets/preview-before.png)

![改后：放入 index.html 后，刷新显示首页](https://yuzhongfanxing.github.io/WeChat/assets/preview-after.png)

## 第二关 · 为什么 8000 会报错？

> 线索：网页目录没问题，服务却提示地址已经在使用。

> 答案：8000 端口已经有进程在监听。保留原进程，把新服务改到 8001，再打开 `http://127.0.0.1:8001/`。

## 第三关 · 为什么手机打不开？

> 线索：电脑上能预览，把同一个地址发给旁边的手机却打不开。

> 答案：手机访问 `127.0.0.1` 时找的是手机自己。样稿里的服务仅监听电脑自己的本机地址。

## 流程演示

1. **找到网页文件。** 用 `Get-ChildItem` 确认 `index.html` 在当前目录。
2. **检查端口。** 8000 已被使用时，这次预览可以用 8001。
3. **启动本地服务。** 若选用 8000，运行 `python -m http.server 8000 --bind 127.0.0.1`。
4. **在浏览器看到结果。** 打开 `http://127.0.0.1:8000/`，修改文件后刷新页面。

   ![同一个本机地址加载了 index.html](https://yuzhongfanxing.github.io/WeChat/assets/preview-after.png)

> 小结：只在本机预览时，浏览器的地址和服务器的监听端口要对应。
