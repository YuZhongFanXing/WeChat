# 在 Windows 启动本地网页并排查端口占用

改完一页 HTML，想在浏览器里看效果？用 Python 启一个只监听本机的静态服务器，就能从 PowerShell 打开预览。

## 预览流程

1. 进入网页目录
2. 启动本地服务
3. 打开浏览器

## 进入网页目录

在 PowerShell 中切换到存放 `index.html` 的目录。把示例路径替换为你自己的项目路径。

```powershell
Set-Location 'C:\Projects\demo'
Get-ChildItem
```

> 启动前确认目录里有 `index.html`。如果没有首页，浏览器可能显示目录列表。

## 启动本地服务

电脑需要已安装 Python 3。用下面的命令把服务绑定到 `127.0.0.1`，只允许本机访问。启动后让这个窗口继续运行。

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

## 打开浏览器

另开一个 PowerShell 窗口，使用默认浏览器打开预览。查看完成后，回到运行服务的窗口按 `Ctrl+C` 结束服务。

```powershell
Start-Process 'http://127.0.0.1:8000/'
```

## 排错

> 端口被占用时，改用 8001。

如果启动时提示地址已在使用，可以先查 8000 端口有没有进程监听。`OwningProcess` 列显示对应的进程 ID。

```powershell
Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

保留原进程，换一个端口重新启动。浏览器地址也一起改为 `http://127.0.0.1:8001/`。

```powershell
python -m http.server 8001 --bind 127.0.0.1
```
