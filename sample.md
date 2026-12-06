# 在 Windows 启动本地网页并排查端口占用

## 1. 进入网页目录

手头有一个 HTML 页面，想先在浏览器里看看效果，可以在项目目录里开一个本地服务。打开 PowerShell，用 `Set-Location` 切到存放 `index.html` 的文件夹。下面的路径换成你的项目路径。

```powershell
Set-Location 'C:\Projects\demo'
Get-ChildItem
```

用 `Get-ChildItem` 确认文件名和位置。Python 启动后会从当前目录提供文件。如果浏览器里出现一列文件名，通常是启动目录里找不到首页。

## 2. 启动本地服务

如果电脑已经装了 Python 3，运行下面这一行。`--bind 127.0.0.1` 让服务只监听本机，适合预览还在改的页面。

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

> 提示：预览时请保持这个 PowerShell 窗口打开。

想改端口或指定目录，可以查 [Python 的 http.server 文档](https://docs.python.org/zh-cn/3/library/http.server.html#command-line-interface)。

## 3. 打开浏览器

在地址栏输入 `http://127.0.0.1:8000/`，或另开一个 PowerShell 窗口运行下面的命令。改完文件，刷新浏览器就能看到新的效果。

```powershell
Start-Process 'http://127.0.0.1:8000/'
```

![浏览器打开了项目目录中的 index.html](https://yuzhongfanxing.github.io/WeChat/assets/preview-after.png)

> 注意：关掉运行服务的窗口，浏览器就无法刷新。预览结束后，可以回到那个窗口按 `Ctrl+C`。

## 排错

> 改用 8001，浏览器地址里的端口也要一并修改。

如果终端提示地址已在使用，先查 8000 端口。`OwningProcess` 列给出正在监听的进程 ID。

```powershell
Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

保留原进程，把新服务开在 8001，再访问 `http://127.0.0.1:8001/`。

```powershell
python -m http.server 8001 --bind 127.0.0.1
```

> 小结：记住启动目录和端口。看到文件列表就检查目录，看到端口占用就换个端口。

