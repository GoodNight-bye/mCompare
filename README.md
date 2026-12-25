# mCompare

<img src="build/icon.png" alt="mCompare icon" width="72" height="72" align="left" />

一个 Windows / Linux（Ubuntu）下的轻量对比工具，只保留高频功能，聚焦两条主线：

<br clear="left" />

- **代码文件对比**：按文本打开、语法高亮、可编辑保存；差异按代码变更和注释/排版变更分级着色。
- **远端 ↔ 远端目录对比**：通过 SSH/SFTP 连接两台服务器（或同一服务器的两个目录），递归比较、双向复制/同步。

![文本对比](docs/screenshots/text-compare.png)

## 功能

### 文件对比

- **自动识别**：文本/代码文件用可编辑文本视图打开；二进制文件自动进入十六进制视图，也可手动切换。
- **红蓝两级差异**：
  - **红色整行**：实际代码内容发生变化。
  - **蓝色整行**：只有注释、缩进、空格等排版变化，代码 token 序列不变。
  - 注释本身按语法高亮显示为蓝色。
- **行内精确差异**：红色/蓝色行内，实际变化的 token 会用更深的红色/蓝色标出，不用再逐字找差异。
- **光标行详情**：点击任意一行后，底部显示左右对应行号和完整内容；用方向键移动光标时详情会跟随。插入/删除行会标为“无对应行”，长行可滚动查看。
- **全部 / 仅差异**：仅差异模式会折叠未修改区域，只保留差异行及其上下文；上下文行数可选 0/1/2/3/5/10。
- 行号可显示/隐藏；在仅差异模式下行号仍保持原文件行号。上下文行数无论调大还是调小都会立即重新计算。
- Monaco 编辑器：双栏并排、行内编辑、查找、撤销重做、同步滚动、差异概览条。
- 上一处 / 下一处差异跳转（`F7` / `Shift+F7`），支持概览条点击定位。
- 文本编辑后 `Ctrl+S` 保存；左右两侧可分别保存或全部保存，保留原文件编码。
- **文件内容双向复制**：工具栏“左 → 右”“右 → 左”可整体复制另一侧内容；目标侧变为未保存状态，保存后写入目标文件，可用撤销恢复。
- **文本片段对比**：顶栏“文本片段”或 `Ctrl+Alt+V` 打开临时对比页，直接粘贴两段文本即可比较，不读写磁盘文件；支持左右粘贴、交换、清空和双向复制。临时内容关闭后不会保留。
- 某一侧文件不存在时不再拒绝打开：该侧按空文件参与比较，保存/复制保存会创建文件（远端会自动创建父目录）。
- 编码自动识别：UTF-8 / UTF-8 BOM / UTF-16 / GB18030(GBK) / Big5 / Shift_JIS 等，保存时写回原编码。
- 文本按行比较一致但字节数/行尾/编码不同时，会提示可能的 CRLF/LF 或编码差异，并可切换十六进制定位。
- 十六进制视图：地址、16 字节十六进制、ASCII 三条信息并排，差异字节标红，支持跳转。
- 可选显示空白字符（空格/制表符以蓝色标记）。
- **路径栏可直接编辑**：本地路径直接输入，或粘贴 `user@host:/home/user/project`、`ssh://user@host:22/home/user/project` 等 SSH 原生路径；自动匹配已保存的连接。

![文本差异上下文](docs/screenshots/text-context.png)

### 文件夹对比

- 递归扫描两个目录，状态分为：相同 / 不同 / 仅左侧 / 仅右侧 / 类型不同。修改时间不参与差异判断。
- 两种比较模式：
  - **快速**：只按文件大小判断（默认，最快）；同大小但内容不同的文件会被视为一致。
  - **内容**：对同大小文件计算 SHA-256，可确认内容是否真正一致；忽略时间戳。
- **实时扫描进度**：首次扫描就会实时构建目录树（文件和目录随扫描出现），扫描和内容比较过程中都可展开/折叠、右键跳过；刷新/切换模式重扫时会保留已有结果树，上方显示紧凑进度条。
- **跳过目录/文件**：在实时条目列表或已有结果树中右键，或点击“当前目录”旁的“跳过目录”按钮，会立即停止扫描该目录并**继续当前扫描**（不会重启整个对比），同时在该对比页中隐藏。跳过项会以路径标签显示在过滤器区域，可逐个移除或清除；跳过只作用于当前对比页。跳过按相对路径**精确匹配其子树**（跳过 `src` 不会误伤 `pkg/src`），与 glob 过滤器的按名称匹配是两套规则。
- **全部 / 仅差异**：仅差异视图隐藏相同项，只保留内容/结构差异；差异目录自动展开。
- **过滤器**：包含/排除两组 glob（`*`、`?`、`**`，逗号或分号分隔）。例如排除 `node_modules, .git, *.log, **/dist/**`。过滤变更会**即时作用于当前结果，不会自动重新触发比较**；点击刷新/开始新扫描时会按当前过滤条件跳过目录。放宽过滤范围后如需恢复未扫描内容，界面会提示手动刷新。
- **扫描告警**：无权限目录、超过 48 层的递归、内容哈希读取失败等不会再被静默忽略；结果页顶部会显示告警数量和具体路径，避免把“没读到”误认为“只存在于另一侧”。哈希失败的条目保守标记为“不同”。
- **复制与同步的写入安全**：本地覆盖写通过同目录临时文件 + 重命名完成，单个文件失败不会留下半个目标文件；本地文件复制会保留源文件权限位。
- 路径栏可直接输入/粘贴本地路径和 SSH 路径，不必每次点“更换”。
- **右键菜单**（目录树和扫描实时列表）：
  - 跳过此目录/文件（当前对比，显示在过滤器区域）
  - 复制文件名
  - 复制相对路径（可直接粘进过滤器）
  - 复制左侧/右侧完整路径
  - 对比、复制到另一侧、重新扫描
- 路径输入框和过滤器输入框支持原生右键菜单（撤销/剪切/复制/粘贴/全选）。
- 目录默认折叠，不再自动展开差异目录；切换“仅差异”时会展开差异目录，也可手动展开全部/折叠全部。重新扫描（刷新/切换模式）时保留你当前的展开状态。
- 双击文件对直接打开文件对比；**仅一侧存在的文件（新增/删除）也可以打开**，缺失的一侧显示为空，复制另一侧内容并保存会在该侧创建文件。
- 行内复制按钮：文件/目录可整棵子树复制到另一侧（带确认）。
- **同步全部差异**：一键把差异文件同步到右侧或左侧，带进度和失败统计；只同步缺失和内容不同的文件。
- 本地 ↔ 本地、本地 ↔ 远端、**远端 ↔ 远端** 均可。

![文件夹对比与过滤器](docs/screenshots/folder-compare.png)
![实时扫描进度](docs/screenshots/scan-progress.png)
![右键菜单](docs/screenshots/context-menu.png)

### SSH 远端

- 用户名 + 密码登录（按需求实现），支持键盘交互认证。
- 保存常用连接；密码使用 Electron `safeStorage` 加密后保存在本机用户目录。
- **主机指纹校验**：首次连接弹窗确认 SHA256 指纹，之后指纹变化会阻止连接并告警。
- **密码失效重试**：密码错误或服务器上已修改时，弹出重新输入密码面板；保存后关闭旧会话并自动重试当前文件/文件夹对比或远端浏览。
- 远端目录浏览、远端文件读取/编辑/保存（保存前二次确认）、远端文件夹与本地或另一远端对比。
- 远端 ↔ 远端复制通过本地临时文件中转。
- 支持直接粘贴 `192.0.2.10:/home/user/repo`、`user@host:/path`、`host:port:/path`、`ssh://user@host/path`，按主机/端口/用户名匹配已保存连接。

### 最近对比历史

- 成功打开过的文件对比/文件夹对比会自动记录，应用重启后仍保留。
- 欢迎页显示最近 6 条；顶栏“历史”可查看全部（最多 40 条），点击即可重新打开，无需再次输入路径。
- 支持一键清空历史；历史只保存在本机 `%APPDATA%\mcompare\recent.json`。

### 集成与交互

- 命令行：Windows 为 `mCompare.exe <左侧> <右侧>`，Linux 为 `mcompare <左侧> <右侧>`，目录或文件均可。便携版/AppImage 建议传绝对路径。
- 启动参数：`--new-window` 新开窗口；配合 `--new-file` / `--new-folder` 可在新窗口中直接打开空白的文件/文件夹对比标签（任务栏 Jump List 使用的就是这些参数）。
- 单实例运行：再次启动会把路径交给已运行窗口；配合右键菜单可依次选择两个文件自动组成对比。
- Windows 资源管理器右键 “Compare with mCompare”（文件 + 文件夹），脚本见下文。
- 多标签页、深浅主题、未保存标记、关闭前保存提示。
- **首页入口**：标签栏左侧的“首页”可随时回到欢迎页开始新的对比，已打开的标签页保持不动（含未保存内容）；点击原标签即可返回。
- **多窗口**：顶栏 `⧉` 或 `Ctrl+Shift+N` 新开一个窗口，适合并行处理另一个对比任务。Windows 任务栏右键菜单还提供“新建窗口 / 新建文件对比 / 新建文件夹对比”（Jump List，固定到任务栏或通过快捷方式启动时可用）。
- **设置记忆**：主题、文本视图（全部/仅差异、上下文行数、行号、空白字符、并排）、文件夹比较模式、全部/仅差异视图、过滤器都会保存在本机，重启后继续生效。跳过项只作用于当前对比页，不作为全局设置保存。
- 快捷键：
  - `Ctrl+O` 新建文件对比
  - `Ctrl+Alt+V` 新建文本片段对比
  - `Ctrl+Shift+O` 新建文件夹对比
  - `Ctrl+S` 保存当前文件
  - `Ctrl+W` 关闭标签页
  - `Ctrl+Shift+N` 新建窗口
  - `Ctrl+Tab` 切换标签页（在首页时进入标签页）
  - `F7` / `Shift+F7` 下一处 / 上一处差异
  - `F5` 刷新文件夹对比

![最近对比历史](docs/screenshots/history.png)

## 版本号

- 采用 SemVer：`MAJOR.MINOR.PATCH`。当前处于 `0.x` 阶段：新增功能升 `MINOR`，修复升 `PATCH`。
- 版本号的唯一来源是 `package.json`，构建时注入界面，左上角显示 `mCompare vX.Y.Z`。
- 每个发布版本在 `CHANGELOG.md` 记录变更，并在合入 `main` 后打 git tag（如 `v0.1.2`）。
- 打包文件名自动带上版本号，不需要手工改 README 或配置。

发布流程：

```bash
# 1. 修改 package.json 版本并更新 CHANGELOG（或使用 npm version minor/patch）
# 2. 合入 main 后打标签
git tag -a v0.1.2 -m "mCompare 0.1.2"
git push origin main --tags
# 3. 打包
npm run dist
```

## 快速开始

环境：Windows 10/11，或 Ubuntu 22.04+（含 WSL2 + WSLg）；Node.js 20+（开发使用 Node 24）。

```bash
npm install
npm run dev
```

如果 Electron 二进制下载失败，可指定镜像：

```bash
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install
# 或单独执行
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ node node_modules/electron/install.js
```

运行测试与类型检查：

```bash
npm test           # Vitest 单元/集成测试
npm run test:watch # 监听模式
npm run typecheck  # 主进程 + 渲染进程 TypeScript 检查
```

测试覆盖：glob 语义、客户端树过滤、文件夹扫描/跳过/内容哈希、路径穿越防护、编码识别与无损写回、原子 JSON 存储、实时树构建、复制工具函数等。

生产方式运行：

```bash
npm run build
npm start
```

双平台构建（在对应系统上执行；不要在 Windows 上交叉打 Linux 包）：

```bash
# Windows：便携版 + 安装版
npm run dist:win
# 输出（版本号来自 package.json）：
#   release/mCompare-<version>.exe        单文件便携版
#   release/mCompare-<version>-setup.exe  安装版（推荐，任务栏 Jump List 多窗口入口依赖安装版）

# Linux（Ubuntu）：AppImage + tar.gz + deb
npm run dist:linux
# 输出：
#   release/mCompare-<version>-linux-x64.AppImage
#   release/mCompare-<version>-linux-x64.tar.gz
#   release/mCompare-<version>-linux-amd64.deb

# 只打包 Windows 便携版：
npm run dist:portable

# 当前系统对应目标：
npm run dist
```

每次 `dist` / `dist:win` / `dist:linux` 都会先清理 `release/` 中对应平台的旧产物，再开始构建，避免旧版本残留：

- `dist:win`：只清理 Windows 旧包，保留 Linux 包
- `dist:linux`：只清理 Linux 旧包，保留 Windows 包
- `dist`：清空整个 `release/` 后构建当前系统

如果 `release/` 里的 exe 正在运行，Windows 会拒绝删除，脚本会提示先关闭 mCompare。

> 便携版的启动器会把程序解压到临时目录并锁定该目录，因此再次启动便携版 exe 会等待而不是转发参数。便携版请使用顶栏 `⧉` / `Ctrl+Shift+N` 新开窗口；任务栏右键的“新建窗口 / 新建文件对比 / 新建文件夹对比”由安装版（或未加锁的 unpacked 版本）提供。

> Ubuntu/Linux 运行依赖：`libasound2` 和一款中文字体（推荐 `fonts-noto-cjk`，否则界面中文可能显示为方块）。AppImage 还需要 `libfuse2`，或改用 `tar.gz`。可执行：
>
> ```bash
> bash scripts/install-linux-deps.sh
> ```
>
> 使用 tar.gz：
>
> ```bash
> tar -xzf mCompare-<version>-linux-x64.tar.gz
> ./mCompare-<version>-linux-x64/mcompare
> ```
>
> Ubuntu/Debian 推荐直接安装 deb（apt 会自动解析依赖并创建菜单入口）：
>
> ```bash
> sudo apt install ./mCompare-<version>-linux-amd64.deb
> ```

### 在 WSL（Ubuntu 22.04 + WSLg）中使用

需要 Windows 11 的 WSLg 图形支持。安装依赖、解压并运行：

```bash
cd /mnt/d/code/mine/mCompare
bash scripts/install-linux-deps.sh          # 可选：安装 libasound2 / fonts-noto-cjk / libfuse2
mkdir -p ~/mcompare-app
tar -xzf release/mCompare-0.1.2-linux-x64.tar.gz -C ~/mcompare-app
~/mcompare-app/mCompare-0.1.2-linux-x64/mcompare
```

WSL 里如果遇到 Electron 沙箱错误，可在命令后加 `--no-sandbox`（仅建议在个人 WSL 测试环境使用）。

> `electron-builder` 首次打包可能需要联网下载平台打包工具；网络受限时可配置镜像后重试。
> 当前未配置代码签名，首次运行 Windows 便携版时 SmartScreen 可能提示“未知发布者”，选择“仍要运行”即可。

### 双平台发布（GitHub Actions）

推送 `v*` 标签会触发 `.github/workflows/release.yml`，分别在 `windows-latest` 和 `ubuntu-22.04` 上测试、构建，并把两套产物附加到同一个 GitHub Release：

```bash
git tag -a v0.1.2 -m "mCompare 0.1.2"
git push origin main --tags
```

Release 附件包含 Windows 的便携版/安装版，以及 Linux 的 AppImage/tar.gz/deb。

## Windows 右键菜单（可选）

先打包并拿到 `mCompare.exe`，然后以当前用户身份注册（无需管理员）。Linux 暂未提供文件管理器右键集成：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-context-menu.ps1 -ExePath "D:\path\to\mCompare.exe"
```

卸载：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\uninstall-context-menu.ps1
```

Explorer 多选文件时，系统会为每个文件分别启动一次命令。mCompare 是单实例应用：第一次启动打开左侧，第二次启动自动补到右侧，因此右键两个文件即可得到完整对比。

## 示例

`samples/` 下提供了可直接试用的素材：

```bash
npm run build
npx electron . samples/a.ts samples/b.ts
npx electron . samples/dirA samples/dirB
```

打包后也可以直接：

```powershell
.\release\mCompare-0.1.2.exe "$PWD\samples\a.ts" "$PWD\samples\b.ts"
```

> 提示：`samples/dirA` 与 `samples/dirB` 中的 `sub/inner.txt` 大小相同，快速模式会视为一致；切换到“内容”模式即可检出差异。

## 项目结构

```
src/
  main/          Electron 主进程：窗口、CLI、IPC、本地/远端文件系统、扫描与复制
    encoding.ts  编码识别与无损写回
    fileErrors.ts 本地/SFTP “文件不存在”错误识别
    filters.ts   服务端 glob 过滤器
    jsonStore.ts 原子 JSON 持久化 + 损坏文件备份
    launch.ts    命令行/任务栏启动参数解析
    local.ts     本地读取/扫描/哈希/原子复制
    pathSafety.ts 相对路径清理与目录包含校验
    recent.ts    最近对比历史持久化
    ssh.ts       SSH 连接管理、SFTP、主机指纹校验、远端扫描
    scan.ts      文件夹对齐、差异状态、扫描告警、复制/同步
    ipc.ts       渲染进程 IPC
  preload/       contextBridge 安全 API
  renderer/src/  React + Monaco 界面
    components/  TextDiff / HexCompare / FolderCompare / FolderToolbar / FolderFilterBar / FolderTree / LiveTree / ScanProgress / ContextMenu / LocationBar / History
    folderTree.ts  结果树展平、同步候选、目录集合
    liveTreeModel.ts 扫描中的实时树模型
    treeFilter.ts 客户端即时过滤（不改动扫描结果）
    settings.ts  界面设置持久化
    monaco.ts    Monaco 主题（注释蓝、红蓝差异装饰）
    styles.css   全部界面样式
  shared/
    types.ts     主进程与渲染进程共享类型
    globs.ts     共享 glob 编译器（主进程与渲染进程行为一致）
    pathUtils.ts 跳过路径规范化与匹配
  **/*.test.ts   Vitest 测试，与源码同目录
build/
  icon.svg                       图标矢量源文件
  icon.png / icons/              Windows/Linux 图标资源
scripts/
  clean-release.mjs               构建前清理对应平台的旧产物
  install-linux-deps.sh           Ubuntu 运行依赖（libasound2 / 中文字体 / libfuse2）
  install-context-menu.ps1 / uninstall-context-menu.ps1
samples/         演示文件
```

技术栈：Electron 45 + React 19 + TypeScript + Monaco Editor + ssh2。

## 已知限制（按当前减法范围）

- 文本文件上限 32MB；十六进制视图每侧只加载前 4MB（超出会提示）。
- 快速模式只按大小判断，不校验同大小文件的内容；需要精确结果请切换“内容”模式。
- 内容模式会对同大小文件做完整流式哈希；超大文件/超大目录会比较耗时，可先用快速模式或跳过无关目录。哈希读取失败的条目会保守标为“不同”，并在扫描告警中列出。
- 目录递归上限 48 层，超过时会停止并显示告警。
- 未实现三路合并、图片/表格/注册表/MP3/PDF 对比、压缩包内比较、FTP。
- 文件夹对比未实现删除和独立下载按钮；仅保留对比、过滤、复制与双向同步。
- “同步全部差异”只复制文件：空的仅一侧目录不会创建，文件/目录类型冲突（`类型不同`）不会自动处理，确认框会提示冲突数量。
- 远端上传/远端就地保存不是原子的（SFTP 直接写目标）；远端不只是上传失败时目标文件可能不完整。远端→远端复制经本地临时文件中转。
- 远端复制不保留 Unix 权限位/属主，只写文件内容。
- SSH 仅支持密码认证（未做私钥/Agent），远端扫描为串行递归，超大目录会较慢。
- 远端扫描跳过符号链接，避免循环。
- 远端路径按 POSIX 规则拼接；若通过 OpenSSH 连接 Windows 服务器，请使用 `/C:/Users/...` 这类路径。
- 文本编码自动识别，界面暂不提供手动指定/覆盖编码的入口；无 BOM 的少数编码可能识别错误，保存前请确认。
- 命令行同时传入一个文件和一个文件夹时不会自动打开（文件对比与文件夹对比是两种模式）。
- 任务栏右键的“新建窗口”等入口依赖 Windows Jump List，目前只在 Windows 安装版/unpacked 版注册；Windows 便携版启动器无法并行启动第二个进程，请使用顶栏 `⧉`、`Ctrl+Shift+N` 或“首页”内的新建入口。Linux 不受影响，可正常使用应用内新窗口。
- Linux 产物为 AppImage、tar.gz 和 deb；Ubuntu 22.04 运行 AppImage 可能需要安装 `libfuse2`，deb 则由 apt 自动处理依赖。
- Linux/WSL 必须装有中文字体（如 `fonts-noto-cjk`），否则中文界面会显示为方块或乱码；这是系统字体问题，不是文本编码问题。
- 为兼容 Electron 45，Linux 打包跳过 ssh2 的可选原生加速模块 `cpu-features`，ssh2 会自动回退到纯 JS 实现，不影响 SSH 功能。
- 已在 WSL2 + WSLg 的 Ubuntu 22.04 上验证：源码运行、AppImage（`--appimage-extract-and-run`）和 tar.gz 版本均可启动，Linux 本地路径使用 `/`。
- Linux 暂未集成文件管理器右键菜单；Windows 的 Jump List/资源管理器集成不适用于 Linux。
- Linux 下本地路径使用 `/`，远端仍按 POSIX 规则拼接；包含 `:` 或 `\` 的特殊文件名可能受路径安全校验限制。

## 安全说明

- SSH 密码优先使用操作系统提供的安全存储（Windows DPAPI / Linux libsecret 等）加密；若系统不支持，会退化为本地 Base64 保存（仅用于保证功能可用，安全性较低）。
- 首次连接采用 TOFU（Trust On First Use）校验主机指纹；保存后指纹变化会拒绝连接。
- 本工具不会删除远端文件，复制/同步属于覆盖写操作，执行前均有确认提示。
