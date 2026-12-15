# Zzurvanaes Code

Python 代码发布与在线运行网站，以本机为服务器，Cloudflare Tunnel 绑定 zzurvanaes.info。

[![Live Demo](https://img.shields.io/badge/Live%20Demo-zzurvanaes.info-00c8ff)](https://zzurvanaes.info)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![Python](https://img.shields.io/badge/Python-FastAPI-3776ab)
![Pyodide](https://img.shields.io/badge/Run%20in%20Browser-Pyodide-blueviolet)

**在线演示：https://zzurvanaes.info** （公开访问；注册后可保存 / 发布代码）

## 简介

- **浏览器内运行 Python**：Pyodide（WebAssembly），无需本机安装 Python；支持 `input()` 标准输入、运行历史、结果复制 / 导出
- **1000 段分级库示例**（简单 / 中等 / 复杂）+ **180 个 Python 模块目录**（搜索 / 分类筛选）
- **代码社区**：发布分享、Fork、评论、收藏夹、作者主页与公开统计
- **五语界面**：简 / 繁 / EN / 日 / 西，API 错误与 SEO 全量多语
- **25 种代码字体选项**、明暗主题、编辑器分栏拖动 / 专注模式 / 快捷键自定义
- **管理后台**：注册与内容管理、数据库备份 / 恢复、审计日志、用户反馈处理
- 服务端代码版本历史（每段最多 20 个）、本地草稿、热度统计

## 本地运行

```powershell
.\setup.ps1     # 创建 .venv 并安装依赖（fastapi + uvicorn）
.\run.ps1       # 启动 http://127.0.0.1:8080
```

## 安全说明

仓库不含 `data/`（数据库、管理员凭据、备份）与 `logs/`；管理员凭据运行时生成。真实用户数据不随仓库分发。

## 迭代进度

- [x] 阶段 1：项目骨架、代码编辑器、浏览器内运行 Python（Pyodide）
- [x] 阶段 2：用户注册 / 登录、代码保存到 SQLite
- [x] 阶段 3：代码库首页、搜索、发布分享
- [x] 阶段 4a：Cloudflare Tunnel、开机自启、安全加固
- [x] 阶段 4b：域名 zzurvanaes.info 接入 Cloudflare，HTTPS 上线
- [x] 多语言 1/3：中英文界面、自动检测、手动切换与持久化
- [x] 多语言 2/3：动态提示、运行状态、代码库与分享页
- [x] 多语言 3/3：API 错误码、语言协商与中英回归测试
- [x] 编辑器效率包：本地草稿、快捷键、复制/下载、示例模板、移动端工具栏
- [x] 视觉与体验第 2 部分：明暗主题、SEO、robots/sitemap、自定义 404、可访问性
- [x] 体验第 3 部分：代码库排序、标签筛选、浏览/复制热度、快捷入口、账户概览与修改密码
- [x] 社区第 4 部分：公开代码评论、评论管理、私人收藏夹与登录回流
- [x] 第五轮第 1 部分：管理员后台、注册与内容管理、数据库备份/恢复、审计日志
- [x] 第五轮第 2 部分：官方精选示例、简介字段、代码库内容优化与官方筛选
- [x] 第五轮第 3 部分：可调代码字体（编辑器与分享页）
- [x] 第五轮第 4 部分：Python 模块管理与预加载状态
- [x] 第五轮第 5 部分：作者主页、公开作者统计与 Fork 代码
- [x] 第六轮：150 个分级库示例（简单 / 中等 / 复杂各 50）、双语难度标签与库内容种子
- [x] 第六轮：Python 模块目录扩展到 100 个常用包，新增搜索与分类筛选
- [x] 第七轮 A：账户公开资料扩展（显示名称、职位、所在地、公司、网站、GitHub、技能与 500 字简介）
- [x] 第七轮 B：编辑器页面优化（可拖动分栏、光标/选区状态栏、自动换行与专注模式）
- [x] 第七轮 C：代码库再增 50 段示例，共 200 段分级库、206 段公开代码（70 / 65 / 65）
- [x] 第七轮 D：Python 模块目录扩展到 120 个，新增「地理与空间」「开发与测试」分类
- [x] 第七轮 E：完整回归、版本更新、生产备份与上线
- [x] 第八轮 A：完整繁体中文（台湾）语系、`zh-Hant` / `zh-HK` / `zh-MO` 检测、三语 API 错误与 SEO
- [x] 第八轮 B：日本語与 Español 完整语系、五语切换、五语 API 错误与 SEO、日语/西语模板与示例
- [x] 第八轮 C：完整回归、静态版本更新、生产备份、服务重启与公网五语烟测
- [x] 第九轮：运行控制台标准输入（`input()`）、输入行数徽标与本地持久化
- [x] 第九轮：运行结果复制 / `.txt` 导出、空输入提示、五语文案与控制台回归
- [x] 第十轮：本机运行历史（最近 10 次）、结果恢复/复制/导出/删除/清空与五语文案
- [x] 第十一轮：服务端代码版本历史（每段最多 20 个）、预览/完整代码/恢复、五语文案与级联清理
- [x] 第十二轮 A：代码字体扩展到 14 种内置字体并支持自定义字体栈；运行 / 保存 / 复制 / 换行快捷键可自定义
- [x] 第十二轮 B：全站用户反馈浮标、匿名与登录提交、限流、管理后台筛选/处理/删除与审计
- [x] 第十二轮 C：代码库新增 300 段，共 500 段分级库、506 段公开代码（170 / 165 / 165）
- [x] 第十二轮 D：Python 模块目录扩展到 150 个，新增 30 个常用包
- [x] 第十二轮 E：完整回归、静态版本更新、生产备份、库种子、服务重启与公网烟测
- [x] 第十三轮 A：梳理代码字体、注册流程、分级库与模块目录，确定扩展与兼容方案
- [x] 第十三轮 B：内置代码字体扩展到 24 种（共 25 个选项）；注册页改为登录 / 注册双标签，新增实时用户名检查、密码强度与显示切换、可选显示名称和 390 px 适配
- [x] 第十三轮 C：分级库新增 500 段，共 1000 段分级库、1006 段公开代码（340 / 330 / 330）
- [x] 第十三轮 D：Python 模块目录扩展到 180 个，新增 30 个常用包
- [x] 第十三轮 E：完整回归、静态版本更新、生产备份、库种子、服务重启与公网烟测

访问地址：https://zzurvanaes.info （https://www.zzurvanaes.info 同样可用）

## 页面

- `/`：代码编辑器，浏览器内运行 Python；支持拖动或键盘调整编辑器/结果区分栏、光标与选区状态、行数与字符统计、自动换行（Alt+Z，可自定义）和专注模式（Esc 退出）；工具栏「输入」为 `input()` 准备标准输入，结果区支持复制与 `.txt` 导出，并可查看最近 10 次本机运行历史；右下角反馈浮标可在任意页面提交意见
- `/library`：公开代码库，按标题、作者、简介或标签搜索；支持最新、最热门、浏览最多、复制最多四种排序，标签筛选、官方精选筛选与分页浏览；官方示例带金色徽章和简介；简单 / 中等 / 复杂三个难度以本地化标签显示，并可通过 `?tag=beginner|intermediate|advanced` 筛选；卡片作者名链接到作者主页
- `/u/<用户名>`：公开作者主页；显示显示名称、头像首字母、职位、简介、所在地、公司、个人网站、GitHub、技能标签、加入时间、公开代码数与浏览/复制/收藏统计，支持搜索、最新/热门排序和分页；用户名大小写不敏感
- `/library?sort=popular`：顶部「热门」快捷入口，直达最热门代码
- `/s/<public_id>`：只读分享页；公开代码由服务端注入标题、简介、canonical，取消公开或不存在时返回 404（页面仍显示友好错误提示）；页面底部提供评论区和收藏按钮，评论可公开阅读、发表与删除，收藏需登录
- `/admin`：管理员后台；未登录跳转到登录框并回跳，普通用户返回 403，管理员可管理注册用户、代码、评论与用户反馈，执行数据库备份与审计日志查看；页面与响应均为 `noindex, nofollow` / `no-store`
- `/robots.txt`：爬虫规则，允许页面访问、禁止 `/api/` 与 `/admin`，并声明 sitemap
- `/sitemap.xml`：首页、代码库与全部公开分享页
- 其他不存在的地址：自定义五语 404 页面，返回 HTTP 404；`/api/*` 仍返回 JSON 错误

## 主题与视觉

- 默认深色主题，可在顶部切换为浅色；选择保存在 `localStorage` 的 `zzurvanaes.theme`，刷新和跨页面保持。
- 主题脚本在 `<head>` 中同步执行，先于样式表设置 `data-theme`，避免刷新时深浅色闪烁。
- 编辑器随主题切换 CodeMirror 配色：深色 `material-darker`，浅色 `neo`。
- 顶部主题按钮带多语言 `title` / `aria-label`，语言切换后即时更新。
- 浅色主题覆盖编辑器、面板、按钮、对话框、代码库卡片、分享页与 404 页；`theme-color` 同步更新。
- 支持键盘焦点轮廓和 `prefers-reduced-motion`，减少动画。

## SEO 与可访问性

- 首页、代码库、分享页和作者主页均包含 `description`、Open Graph、Twitter Card、canonical 与五语 `og:locale` / `og:locale:alternate`。
- 分享页由服务端读取公开代码并注入真实标题、描述、canonical 与 `robots`，爬虫无需执行 JavaScript；作者填写简介时以简介作为页面摘要，否则使用本地化通用摘要；用户标题与描述会做 HTML 转义。
- 作者主页 `/u/<用户名>` 同样由服务端注入资料与统计；有简介时作为 SEO 摘要。搜索、非默认排序或第 2 页及以后设置 `noindex,follow`；不存在的作者返回 404、`noindex,nofollow` 与 `X-Robots-Tag`。
- 代码库搜索词、标签筛选、非默认排序或第 2 页及以后设置 `noindex,follow`，避免重复收录；不存在的分享页返回 404、`noindex,nofollow` 与 `X-Robots-Tag`。
- `/sitemap.xml` 始终使用 `https://zzurvanaes.info`，不依赖请求 Host；公开代码发布/取消公开后随请求更新。
- 所有页面提供「跳到主要内容」链接，`<main>` 可聚焦；对话框使用 `aria-labelledby`，内核状态、草稿状态和 toast 使用 `aria-live`。
- 代码库当前页使用 `aria-current`，主题按钮使用 `aria-pressed`，键盘可完整操作。

## 发布与分享

在「我的代码」中点击「公开」即可生成分享链接；取消公开后链接立即失效，重新公开沿用同一链接。保存更新不会改变代码的公开状态。

## 编辑器效率包

- 本地草稿：编辑内容在停止输入约 0.6 秒后自动写入 `localStorage` 的 `zzurvanaes.draft.v1`；刷新或重新打开页面时显示恢复提示，可选择「恢复草稿」或「放弃」。草稿不会自动覆盖编辑器内容，成功保存到服务器后会清除。
- 快捷键：`Ctrl+Enter` 运行、`Ctrl+S` 保存（未登录时直接打开登录框）、`Ctrl+Shift+C` 复制当前代码；浏览器默认的 `Ctrl+C` 复制选中文本不受影响。
- 复制与下载：工具栏提供「复制」「下载」按钮，下载文件名为当前代码标题（默认 `main.py`），内容为当前编辑器代码。
- 示例模板：内置 Hello World、斐波那契数列、Matplotlib 绘图、数据处理四种示例；插入前若存在未保存修改会先确认，模板注释与输出文案随当前语言切换。
- 移动端：编辑器标题栏、示例选择、复制/下载与草稿提示在窄屏自动换行，`≤520px` 时隐藏运行按钮的快捷键角标，避免横向溢出；顶部导航在 `≤640px` 自动换行。

## 编辑器布局优化（第七轮 B）

- 可拖动分栏：编辑器与结果区之间新增分隔手柄，鼠标拖动即可调整宽度；比例限制在 35%–72%，默认 56%，双击或键盘操作可恢复默认。
- 分隔手柄具备 `role="separator"`、方向、范围和当前值语义；聚焦后可用左右方向键以 2% 步长调整，比例保存在 `localStorage` 的 `zzurvanaes.editor.split.v1`，刷新后恢复。
- 状态栏实时显示光标行列、选中字符数、总行数与字符数；简中显示「第 N 行，第 M 列」与「已选 N 个字符」，繁中显示「已選 N 個字元」，英文为 `Ln N, Col M` / `N selected`。
- 自动换行：工具栏「换行」按钮或 `Alt+Z` 切换，状态栏显示开关状态；选择保存在 `zzurvanaes.editor.wrap.v1`，刷新和跨页面保持。
- 专注模式：工具栏「专注」隐藏顶部导航、结果区与分隔手柄，编辑器占满视口，按 `Esc` 退出；桌面与 390 px 移动端均适用。
- 分栏手柄在移动端隐藏；工具栏按钮、状态栏与专注模式均无横向溢出，五语标签、浅色主题和快捷键说明同步更新。

## 运行控制台增强（第九轮）

- 工具栏新增「输入」按钮，打开标准输入对话框，为 Python `input()` 准备逐行文本；最多 100,000 个字符，支持清空、行数与字符数实时统计。按钮上的徽标显示有效行数，超过 99 行显示 `99+`。
- 标准输入只保存在当前浏览器的 `localStorage`（键名 `zzurvanaes.stdin.v1`），关闭页面、刷新或跨标签页均不会上传服务器；运行时由主线程发送给同页面的 Pyodide Web Worker。
- 运行含 `input()` 的代码时，Worker 会把文本包装为 `sys.stdin`，按顺序逐行返回给 `input()`；行数不足时 Python 抛出 `EOFError`，与本地解释器行为一致。
- 未填写标准输入却运行含 `input()` 的代码时，结果区会先提示点击工具栏「输入」补充内容，便于区分真实代码错误与缺少输入。
- 结果区标题栏新增「复制」与「导出」：复制会写入当前结果区的全部可见文本；导出生成 `zzurvanaes-output-YYYYMMDD-HHmmss.txt` 并触发浏览器下载。结果为空时显示本地化提示，不写入空文件。
- 输入对话框、复制/导出按钮与全部提示均提供简体中文、繁體中文、日本語、Español、English 五语文案；语言切换会即时重渲染行数统计与系统提示。390 px 下对话框保持在视口内，工具栏按钮自动换行且无横向溢出。
- 实现位于 `static/index.html`、`static/js/app.js`、`static/js/runner-worker.js`、`static/js/i18n.js` 与 `static/css/style.css`；本部分无后端接口或数据库结构变更。

## 本机运行历史（第十轮）

- 结果区标题栏新增「历史」按钮，按钮徽标显示已保存的运行条数。每次成功、出错或超时的运行完成后，自动记录代码、标准输入、该次运行输出、状态、耗时与时间。
- 最多保留最近 10 次，存储于当前浏览器的 `localStorage`（键名 `zzurvanaes.history.v1`），不会上传服务器。单条代码最多 100,000 个字符；输出最多保留前 20,000 个字符，超出时在详情中提示。
- 历史对话框按最新在前列出记录，摘要显示成功/出错、代码首行、时间与耗时；展开后可查看代码、标准输入和运行结果，并支持「恢复代码」「复制」「导出」「删除」。
- 「恢复代码」会同时恢复这次运行的代码和标准输入，并写入本地草稿；若编辑器存在未保存修改，会先确认。「导出」生成 `zzurvanaes-history-YYYYMMDD-HHmmss.txt`。「清空历史」需要确认，清空后移除本地存储键。
- 历史记录全部使用 `textContent` 构建 DOM，用户代码与输出不会作为 HTML 执行；损坏或缺少字段的历史数据会被安全忽略，存储容量不足时优先保留最新记录。
- 历史对话框、状态、操作与提示提供五语文案；语言切换会即时重渲染列表。写入和恢复逻辑位于 `static/js/app.js`，结构与样式位于 `static/index.html` 与 `static/css/style.css`；本部分无后端接口或数据库结构变更。

## 代码版本历史（第十一轮）

- 新建代码时自动保存第一个版本；之后每次保存若标题、简介、代码或标签有变化，自动新增一个版本；内容完全相同的保存不会产生重复版本。
- 每个代码最多保留最近 20 个版本，服务端写入后自动裁剪更早的记录；版本属于账号私有数据，只有代码作者可以查看、读取完整代码或恢复，其他用户与未登录请求分别返回 `404` 与 `401`。
- 「我的代码」每一项新增「版本」按钮，打开「版本历史」对话框：按最新在前列出时间、标题、简介、标签、代码预览与字符/行数，最新版本带「最新」徽标。
- 列表只返回代码前 500 个字符作为预览；超出时显示「仅显示前 500 个字符」与「查看完整代码」，点击后按需读取完整版本内容。所有内容使用 `textContent` 渲染，代码、标题与简介中的 HTML 不会执行。
- 恢复版本会同时恢复标题、简介、代码与标签，但保留当前公开/私密状态；恢复本身会生成一个新的版本，便于回退。若编辑器正在编辑该代码且有未保存修改，会先要求确认；恢复成功后编辑器与编辑器标签即时同步。
- 版本对话框、按钮与提示提供五语文案；语言切换会保留已展开的版本与已加载的完整代码。数据表 `snippet_revisions` 通过外键级联删除，删除代码或账号时对应版本自动清理；接口为 `GET /api/snippets/{id}/revisions`、`GET /api/snippets/{id}/revisions/{revision_id}` 与 `POST /api/snippets/{id}/revisions/{revision_id}/restore`。
- 实现位于 `db.py`、`app.py`、`api_errors.py`、`static/index.html`、`static/js/account.js`、`static/js/app.js`、`static/js/i18n.js` 与 `static/css/style.css`；本部分新增数据库表，部署时需重启 FastAPI。

## 代码字体与自定义快捷键（第十二轮，第十三轮扩展）

### 代码字体

- 「代码字体」对话框的字号仍为 12–22 px（默认 14 px）；字体族由 4 种扩展到 24 种内置字体栈：系统等宽、Consolas、Cascadia Code、Courier New、Fira Code、JetBrains Mono、Source Code Pro、IBM Plex Mono、Ubuntu Mono、Menlo、Monaco、Noto Sans Mono CJK、Sarasa Mono 与 DejaVu Sans Mono；第十三轮新增 Hack、Inconsolata、Roboto Mono、Space Mono、Overpass Mono、Red Hat Mono、Victor Mono、Anonymous Pro、Iosevka 与 Intel One Mono，并用本机后备字体逐级回退。
- 第 25 个选项「自定义字体…」可输入本机已安装的字体名或字体栈（最长 120 个字符）。服务端不参与字体选择；输入会去除控制字符、分号、花括号与尖括号，按逗号拆分并自动补上 `monospace` 后备，空值回退系统等宽，避免把任意 CSS 注入页面。
- 字体设置保存在 `localStorage` 的 `zzurvanaes.codefont`（`{size, family, custom?}`），作用于 CodeMirror 编辑器和分享页代码 `<pre>`，刷新、跨页面与分享页共享；「恢复默认」删除存储并回到 14 px / 系统等宽。非法字号收敛到 12–22，未知字体族回退系统等宽。

### 自定义快捷键

- 编辑器工具栏「快捷键」对话框支持编辑运行、保存、复制与自动换行四个动作；默认为 `Ctrl+Enter`、`Ctrl+S`、`Ctrl+Shift+C`、`Alt+Z`。
- 点击「修改」后直接按下新组合；只接受 Ctrl 或 Alt 搭配字母、数字、Enter 或 Space。与已有动作冲突、或属于浏览器保留组合（如 `Ctrl+W`、`Ctrl+T`、`Ctrl+N`、`Ctrl+L`、`Ctrl+R`、`Alt+F4` 等）时拒绝并显示原因。
- 自定义结果保存在 `localStorage` 的 `zzurvanaes.shortcuts.v1`，刷新与跨页面保持；运行按钮角标、对话框按键帽与 `aria-keyshortcuts` 同步更新。损坏、重复或保留组合的本地数据会整体回退默认值；「恢复默认」清除自定义存储并立即生效。
- 快捷键监听使用捕获阶段的 `keydown`，在输入框、CodeMirror 与对话框打开时不劫持按键；对话框打开时忽略页面快捷键，避免误触。

## 注册页优化（第十三轮）

- 登录框改为「登录 / 注册」双标签；注册标签显示账户收益说明与三项能力（保存代码、个人主页、评论/收藏/分享），登录标签保持原有简洁表单，切换时保留已输入内容并同步 `aria-selected`。
- 注册新增可选「显示名称」，最多 40 个字符，留空时回退为用户名；提交时与用户名、密码一起写入账号资料，登录后右上角用户名与作者主页即时显示。
- 用户名输入带 350 ms 防抖的实时可用性检查，并显示「正在检查 / 用户名可用 / 已被注册」三种状态；请求按序号忽略过期响应，避免快速输入时旧结果覆盖新结果。规则仍为 3–32 位字母、数字、下划线或短横线。
- 新增密码显示/隐藏按钮、确认密码字段与密码强度条（弱 / 中 / 强）；确认密码不一致、用户名已被占用或格式不合法时阻止提交并显示本地化提示。
- 注册成功后自动登录、关闭对话框并刷新用户菜单；公开作者 API 与账户设置可读取显示名称。对话框在 390 px 视口内完整显示且无横向溢出，五语文案与浅色主题同步适配。
- 新增接口 `GET /api/auth/username-available?username=...`；注册接口 `POST /api/auth/register` 接受可选 `display_name`。`users.display_name` 已存在，本部分无数据库结构变更。
- 实现位于 `static/index.html`、`static/js/account.js`、`static/js/i18n.js`、`static/css/style.css`、`app.py` 与 `db.py`。

## 用户反馈（第十二轮）

- 全站每个页面（包括代码库、分享页与 404）右下角都有「反馈」浮标，打开对话框后可填写称呼、邮箱、类型与反馈内容；类型为问题、建议、内容纠正或其他，内容上限 2,000 字并带实时计数。
- 匿名访问者可直接提交；登录用户提交时自动关联账号，称呼留空则使用用户名。邮箱可选，但填写时必须是有效地址。内容会去除控制字符、统一换行并去掉首尾空白；来源页面自动记录并截断到 200 字。
- 同一 IP 每 10 分钟最多提交 5 条，超出返回 `429` 与本地化限流提示。反馈只保存在本站 SQLite，不会发送到第三方。
- 管理后台新增「用户反馈」标签页：可按关键词与状态（全部 / 待处理 / 已处理）筛选、分页查看，执行「标记已处理」「重新打开」与「删除」；删除需要确认。反馈内容全部使用 `textContent` 渲染，昵称与正文中的 HTML 不会执行。
- 处理与删除操作写入管理员审计日志（`feedback.status`、`feedback.delete`）。管理接口带 `Cache-Control: no-store`，普通用户与未登录请求分别返回 `403` / `401`。
- 新增数据表 `feedback` 与 `idx_feedback_created`、`idx_feedback_status` 索引；接口为 `POST /api/feedback`、`GET /api/admin/feedback`、`PATCH /api/admin/feedback/{id}`、`DELETE /api/admin/feedback/{id}`。部署时需重启 FastAPI，旧数据库启动时自动补表。
- 实现位于 `db.py`、`app.py`、`api_errors.py`、`static/js/feedback.js`、`static/js/admin.js`、`static/admin.html`、`static/index.html` 与 `static/css/style.css`。

## 代码库热度、标签与账户

- 标签：保存代码时可填写最多 5 个标签，每个 1–24 个字符，允许字母、数字、下划线、短横线与中文；自动转小写并去重，可带 `#`。标签显示在「我的代码」、代码库卡片与分享页。
- 浏览统计：分享页首次加载时按浏览器会话记录一次浏览（`sessionStorage` 去重），避免刷新刷量；服务端对同一 IP 与代码组合限制为每小时 60 次。
- 复制统计：分享页点击「复制代码」并成功写入剪贴板后计数；服务端限制每小时 120 次。取消公开后不再计数。
- 排序：代码库支持 `newest`（默认）、`popular`（`浏览量 + 复制量 × 3`）、`viewed`、`copied`；排序与标签筛选写入 URL 参数，可收藏或分享。
- 标签筛选：代码库顶部读取 `/api/public/tags` 显示标签及公开代码数量，可点击切换；标签可与搜索词组合。
- 难度标签：分级库使用 `beginner`、`intermediate`、`advanced` 作为首个标签。界面显示「简单 / 中等 / 复杂」（繁體：「簡單 / 中等 / 複雜」；English：Beginner / Intermediate / Advanced），卡片、分享页和筛选按钮带对应配色；普通用户标签仍显示 `#标签`。数据库与 URL 保留英文原值，`?tag=beginner` 等链接可长期使用。
- 快捷入口：顶部「热门」直达 `/library?sort=popular`；编辑器工具栏「快捷键」打开键盘快捷键说明。
- 账户概览：点击右上角用户名 →「账户设置」，显示加入日期、保存代码数、公开代码数、公开浏览与被复制总数。
- 修改密码：需要当前密码；新密码至少 8 位且不能与当前密码相同。修改成功后当前设备保持登录，其他设备的会话全部失效；接口限制每小时 5 次。

## 评论与收藏（第 4 部分）

### 评论

- 任何访问者都能在公开分享页阅读最新 200 条评论；发表评论需要登录。
- 评论正文去除首尾空白后必须为 1–1000 个字符，按纯文本渲染，HTML 标签不会执行；同一 IP + 用户限制为每 10 分钟 10 条。
- 评论作者和该代码的作者都可以删除评论；其他登录用户只能阅读，接口返回 `403` 与 `comment_forbidden`。
- 删除后列表与计数即时更新；评论接口响应带 `Cache-Control: no-store`，避免共享缓存泄露个性化删除权限。
- 未登录时显示登录提示；登录成功后浏览器返回原分享页并保持登录状态。

### 收藏

- 登录用户可在分享页点击「收藏」切换收藏状态；按钮同步显示当前代码的公开收藏总数和 `aria-pressed` 状态。
- 收藏是私人数据：右上角用户菜单 →「我的收藏」只列出当前账号收藏的公开代码，不向其他用户公开收藏者身份。
- 代码取消公开后会从收藏列表隐藏，但收藏记录保留；重新公开后会再次出现。
- 收藏切换接口限制为每 IP + 用户每小时 120 次。

### 登录回流

分享页的收藏按钮与评论登录提示携带 `?login=1&next=<当前路径>` 打开登录框；登录成功后回到原分享页。`next` 只接受同源且以 `/` 开头的路径，外部地址会被丢弃，防止开放重定向。

### 相关接口

- `GET /api/public/snippets/{public_id}/comments`：评论列表与总数，登录用户额外获得 `can_delete`
- `POST /api/public/snippets/{public_id}/comments`：发表评论（需登录）
- `DELETE /api/comments/{comment_id}`：删除评论（作者或代码作者）
- `GET /api/me/favorites`：当前账号的收藏列表（需登录）
- `POST /api/public/snippets/{public_id}/favorite`：切换收藏并返回 `{ favorited, count }`（需登录）

## 管理员后台（第五轮第 1 部分）

### 账号与入口

- 管理员是 `users.role = admin` 的账号；升级时会自动为旧数据库补齐 `role`、`status`、`last_login_at` 列并创建审计表，升级前应先备份 `data/zzurvanaes.db`。
- 通过命令行创建，不使用网页注册：在项目目录运行 `.\.venv\Scripts\python.exe manage.py create-admin --username admin`。命令生成 20 位随机密码，只写入 `data/admin-credentials.txt`，不会打印到终端。
- 凭据文件位于网站静态目录之外，Windows 上使用 `icacls` 设为仅当前用户可读写；保存到密码管理器后应删除该文件。
- 其他命令：`list-admins`、`promote USERNAME`、`demote USERNAME`、`reset-admin-password USERNAME`。`demote` 拒绝移除最后一个可用管理员；重置密码会撤销该管理员的所有会话。
- 登录入口：`https://zzurvanaes.info/?login=1&next=%2Fadmin`，登录后回到 `/admin`；普通用户访问返回 `403`，未登录返回 `303` 到登录框。
- `/admin`、`/api/admin/*` 均返回 `Cache-Control: no-store`；页面带 `noindex, nofollow` 与 `X-Robots-Tag`，`robots.txt` 也禁止抓取 `/admin`。

### 用户与内容管理

- 概览显示用户、管理员、代码、评论、收藏、会话与审计条目数量，以及数据库页数、WAL、备份占用等指标。
- 用户列表支持用户名/ID 搜索、状态与角色筛选、分页；可禁用/启用账号、设为管理员/普通用户、删除账号。
- 禁用账号会立即删除该用户的全部会话，之后登录返回 `account_disabled`；重新启用后可正常登录。
- 管理员不能修改自己的角色或状态；删除用户需要再次输入管理员密码并完整输入目标用户名，且会级联删除该用户的代码、评论、收藏与会话。
- 代码管理支持按标题、作者、标签搜索与公开/私密筛选，可切换公开状态或删除；取消公开后分享链接立即 404，重新公开沿用原链接。
- 评论管理支持搜索与删除；所有用户/代码/评论管理操作写入审计日志。

### 数据库维护

- 安全操作仅限：创建备份、完整性检查、WAL checkpoint + `VACUUM`、下载备份、恢复备份；不提供任意 SQL 控制台。
- 备份使用 SQLite 在线备份 API 写入 `data/backups/zzurvanaes-<prefix>-<时间>-<随机>.db`；下载与恢复需要重新输入管理员密码，下载使用 POST，避免密码或备份名进入 URL。
- 恢复前会校验备份完整性、必需表和至少一个可用管理员，并自动创建 `pre-restore` 备份；恢复后重新执行建表/索引迁移。
- 恢复会覆盖当前数据库：备份之后创建的账号、代码、评论与登录会话会消失；若当前管理员不在备份中，需要重新登录或使用 `manage.py` 恢复管理权限。
- 完整性检查返回 `PRAGMA integrity_check` 结果；`VACUUM` 会先执行 `wal_checkpoint(TRUNCATE)` 再整理数据库。

### 审计与安全

- 审计日志记录管理员、动作、目标、IP、时间和 JSON 详情；动作包括 `user.status`、`user.role`、`user.delete`、`snippet.visibility`、`snippet.delete`、`comment.delete`、`database.backup`、`database.download`、`database.restore`、`database.vacuum`。
- 敏感操作（删除用户、下载备份、恢复备份、VACUUM）额外校验管理员密码并限速；所有管理员写操作要求同源 `Origin`，跨站请求返回 `csrf_rejected`。
- 后台所有用户/评论/代码/详情文本按纯文本渲染，不使用 `innerHTML` 拼接用户数据。

### 相关接口

- `GET /api/admin/overview`、`GET /api/admin/users`、`PATCH /api/admin/users/{id}/status`、`PATCH /api/admin/users/{id}/role`、`DELETE /api/admin/users/{id}`
- `GET /api/admin/snippets`、`PATCH /api/admin/snippets/{id}/visibility`、`DELETE /api/admin/snippets/{id}`
- `GET /api/admin/comments`、`DELETE /api/admin/comments/{id}`、`GET /api/admin/audit`
- `GET /api/admin/database`、`GET /api/admin/database/integrity`、`POST /api/admin/database/backup`、`POST /api/admin/database/backups/{name}/download`、`POST /api/admin/database/restore`、`POST /api/admin/database/vacuum`

## 官方精选与代码库内容（第五轮第 2 部分）

### 官方示例

- 代码库内置 6 段中文注释的进阶示例：曼德博集合分形、康威生命游戏、八皇后位掩码回溯、Dijkstra 最短路径、蒙特卡洛估计圆周率、数独求解器（MRV + 位掩码）。
- 官方示例由专用账号 `zzurvanaes` 发布，`users.is_official = 1`；该账号使用随机丢弃的密码创建，不能登录。若同名普通账号已存在，种子命令会拒绝接管。
- 使用 `.\.venv\Scripts\python.exe manage.py seed-examples` 写入或更新。命令是幂等的：首次创建 6 段；再次执行内容未变时返回 `0 created, 0 updated, 6 unchanged`。
- 种子不会在应用启动时自动运行，测试临时数据库不会意外出现官方内容。
- 官方示例使用固定 `official_key` 与稳定 `public_id`（如 `mandelbrot-fractal`）。重新种子只更新标题、简介、代码、标签与可见性，不改变分享链接，也不清零浏览量与复制量。

### 分级学习库（第六轮 + 第七轮 C + 第十二轮 + 第十三轮）

- 库内共 1000 段面向学习路径的公开示例：简单 340 段、中等 330 段、复杂 330 段；连同原有 6 段官方精选，生产代码库共 1006 段公开代码。
- 简单（`lib-simple-001` 起）覆盖数字、字符串、循环、函数、列表/字典、编码、基础算法、序列统计、词频、单位换算、字符串体检、库存盘点、成绩排序、数论、递推、位移加密、日期与账单分摊；中等（`lib-medium-001` 起）覆盖解析、排序、文本处理、数据结构、区间/矩阵算法、面向对象、LRU 缓存、网格寻路、加权最短路、拓扑排序、二叉搜索树、堆、LCS、编辑距离、背包、找零、LIS 与滑动窗口；复杂（`lib-complex-001` 起）覆盖解释器、正则引擎、图与搜索、压缩、密码学、数值优化、机器学习、模拟与 ETL，并新增 A*、Bellman-Ford、哈夫曼编码、高斯消元、银行流水、观察者模式与命令模式。
- 第十二轮新增 300 段：简单 `lib-simple-071` 至 `lib-simple-170`、中等 `lib-medium-066` 至 `lib-medium-165`、复杂 `lib-complex-066` 至 `lib-complex-165`。新条目使用 `family-variant` 形式的后缀（例如 `lib-simple-071-seq-stats-sales`、`lib-medium-066-lru-cache-browser`、`lib-complex-066-astar-warehouse`），同一主题的五到十个变体共享稳定前缀，便于检索与长期链接。
- 第十三轮再新增 500 段：简单 `lib-simple-171` 至 `lib-simple-340`、中等 `lib-medium-166` 至 `lib-medium-330`、复杂 `lib-complex-166` 至 `lib-complex-330`。主题包括气温/时长/进制/罗马数字换算、购物结算、食谱缩放、密码体检、骰子与 BMI、成绩与质因数、列表/字典/文本工作台、字母异位词、贷款月供、CSV 与 JSON 报表、数据类库存、命名元组路线、分组与滑动窗口、二分插入、排列组合、归约流水线、上下文计时、账户校验、图形多态、订单状态机、SQLite 报表、Floyd-Warshall、Kruskal、Edmonds-Karp、N 皇后、数独、生命游戏、马尔可夫文本、LZW、JSON Schema、表达式解析、布隆过滤器、令牌桶、梯度下降、KNN 与极小化极大。
- 每段代码都在本地编译并实际运行验证，输出完整；同时按 Pyodide 0.26.4 / Python 3.12 语法检查，均在网页内核 20 秒用户代码时限内完成。算法类示例另做随机交叉验证；第十三轮 500 段在独立 Python 子进程中逐段执行，0 失败。
- 难度是每个示例的第一个标签：`beginner`、`intermediate`、`advanced`。不新增数据库列，直接复用现有标签筛选；界面本地化显示「简单 / 中等 / 复杂」或 Beginner / Intermediate / Advanced。
- 内容源位于 `library_common.py`、`library_simple.py`、`library_medium.py`、`library_complex.py`、`library_round7_simple.py`、`library_round7_medium.py`、`library_round7_complex.py`、第十二轮的 `library_round12_common.py`、`library_round12_simple.py`、`library_round12_medium.py`、`library_round12_complex.py`，以及第十三轮的 `library_round13_simple.py`、`library_round13_medium.py`、`library_round13_complex.py`；条目统一带固定 `official_key`、稳定 `public_id`、中文标题/简介、标签与可直接运行的代码。
- 使用 `.\.venv\Scripts\python.exe manage.py seed-library` 写入或更新。命令幂等：当前生产库首次扩展到 1000 段返回 `1000 total, 500 created, 0 updated, 500 unchanged`，重复执行返回 `0 created, 0 updated, 1000 unchanged`；不修改、不删除原有 6 段官方示例。
- 种子按 `official_key` 更新，保留 `public_id`、浏览量、复制量与评论；`seed-library` 与 `seed-examples` 分开执行，现有测试和旧数据库无需迁移。
- 1000 段示例由官方账号 `zzurvanaes` 发布，全部公开并参与搜索、标签筛选、官方精选筛选、作者主页与 sitemap。

### 简介字段

- 保存对话框新增可选「简介」，最多 280 字；`snippets.description` 默认空字符串。
- 简介显示在代码库卡片（3 行截断，下方仍保留代码摘要）和分享页标题下方；卡片与分享页的 `description` / Open Graph / Twitter 摘要优先使用它。
- 简介参与搜索，可与标签、官方筛选组合。
- 未填写简介的旧代码保持原有通用 SEO 摘要，不影响既有分享页。

### 官方筛选

- `/api/public/snippets` 新增 `official=true` 参数，返回项带 `is_official`；`/api/public/tags` 新增 `official_count`。
- 代码库在「全部」之后显示金色「★ 官方精选 N」筛选按钮，与搜索、标签筛选组合使用，URL 参数为 `official=1`；官方筛选与搜索/标签一样切换为 `noindex,follow`。
- 官方卡片使用金色「官方精选」徽章；社区卡片仍显示「公开」。
- 官方数量为 0 时不显示官方筛选按钮，保持旧数据库与既有测试的界面结构。

### 相关命令与接口

- `GET /api/public/snippets?official=1&q=...&tag=...`：官方精选筛选
- `GET /api/public/tags`：标签计数与 `official_count`
- `GET /api/public/snippets/{public_id}`：返回 `description` 与 `is_official`
- 保存/更新接口接受 `description` 字段（最多 280 字）

## 可调代码字体（第五轮第 3 部分）

- 编辑器工具栏与分享页代码区右上角新增「字体」按钮，打开「代码字体」对话框。
- 字号支持 12–22 px（默认 14 px）；字体族现有 24 种内置等宽字体栈与「自定义字体…」，共 25 个选项，对话框内提供实时预览（完整清单见「代码字体与自定义快捷键（第十二轮，第十三轮扩展）」）。
- 设置只作用于 CodeMirror 编辑器和分享页代码 `<pre>`，不影响页面其他文字；移动端同样按所选字号显示，代码区内部滚动，不撑破页面。
- 选择保存在 `localStorage` 的 `zzurvanaes.codefont`（`{size, family, custom?}`），刷新、跨页面与分享页共享。
- 「恢复默认」会重置为 14 px / 系统等宽并删除本地存储；非法或损坏的存储会被校验并回退（字号收敛到 12–22，未知字体族回退系统等宽）。
- 修改字号或字体后调用 CodeMirror `refresh()`，避免行号与光标错位；五语标签、浅色主题与 390 px 窄屏均已适配。

## Python 模块管理（第五轮第 4 部分 + 第六轮、第七轮、第十二轮、第十三轮扩展）

- 编辑器工具栏「模块」按钮打开「Python 模块」对话框，目录已扩展到 180 个 Pyodide 0.26.4 可直接加载的常用包，分为 11 个分类：数据分析 17 个、数学与科学 33 个、可视化 10 个、机器学习 10 个、文件与文本 16 个、图像与多媒体 11 个、地理与空间 8 个、网络与接口 19 个、数据库 4 个、开发与工具 27 个、开发与测试 25 个。
- 第七轮 D 新增 20 个包：地理与空间含 `shapely`、`pyproj`、`fiona`、`geopandas`、`xyzservices`、`gsw`、`cftime`；开发与测试含 `pytest`、`pytest-asyncio`、`pytest-benchmark`、`coverage`、`mypy`、`jedi`、`libcst`、`asttokens`、`pyinstrument`、`packaging`、`cbor-diag`、`xxhash`、`mmh3`。
- 第十二轮新增 30 个包：`newick`、`boost-histogram`、`clarabel`、`pyerfa`、`primecountpy`、`cycler`、`kiwisolver`、`pyheif`、`atomicwrites`、`cramjam`、`tomli`、`tomli-w`、`certifi`、`charset-normalizer`、`idna`、`protobuf`、`webencodings`、`munch`、`prompt_toolkit`、`pytz`、`termcolor`、`texttable`、`toolz`、`wcwidth`、`pycryptodome`、`logbook`、`parso`、`six`、`tblib`、`typing-extensions`。
- 第十三轮新增 30 个包：数据分析 5 个（`bitstring`、`pysam`、`sourmash`、`yt`、`mne`）、数学与科学 13 个（`tskit`、`msprime`、`galpy`、`rebound`、`reboundx`、`pyxirr`、`python-sat`、`python-solvespace`、`swiglpk`、`optlang`、`freesasa`、`demes`、`pplpy`）、网络与接口 2 个（`soupsieve`、`jsonschema-specifications`）、地理与空间 1 个（`gdal`）、开发与工具 2 个（`micropip`、`tzdata`）、开发与测试 7 个（`ipython`、`traitlets`、`cffi`、`pycparser`、`decorator`、`cytoolz`、`setuptools`）。
- 目录含 `numpy`、`pandas`、`scipy`、`sympy`、`networkx`、`matplotlib`、`scikit-learn`、`pillow`、`beautifulsoup4`、`pyyaml`、`requests`、`pydantic`、`sqlalchemy`、`duckdb`、`rich`、`cryptography` 等常用包；每行显示包名、导入示例、五语简介与当前状态。
- 对话框顶部提供名称/说明搜索和分类下拉筛选，筛选结果实时更新并显示「显示 N / 180」；没有匹配项时显示空状态。语言切换后搜索占位符、分类、简介与状态同步更新。
- 手动预加载：内核就绪后可点击「加载」，从 jsDelivr 下载该包；加载期间显示当前包名和已用秒数，同一时间只允许一个加载任务，其他按钮暂时禁用。
- 自动加载：运行代码时仍由 Pyodide 分析 `import` 自动加载依赖；运行结束、手动加载结束和内核重启后都会同步 `pyodide.loadedPackages`，对话框状态即时更新。
- 加载失败会显示失败状态与错误详情并允许重试；失败不会破坏内核，其他模块仍可继续加载。内核未就绪或正在运行代码时，加载按钮会给出对应提示。
- Pyodide 对已加载包输出的 “already loaded from default channel” 与 “No new packages to load” 提示不再显示在运行输出中；逐包 loading / ready / error 状态与真正的错误仍会显示。
- 目录中的 180 个包名均已对照 Pyodide 0.26.4 lockfile 校验，全部为可安装的 `package` 类型且无重复。
- 状态区显示「已加载 N / 180 个模块」；语言切换会即时重渲染分类、简介、状态与按钮。五语、浅色主题与 390 px 窄屏均已适配。
- 刷新页面后内核重建，已加载状态归零；模块状态只保存在当前 Worker 中，不写入 `localStorage`。
- Worker 协议：主线程发送 `load-packages`，Worker 逐包回报 `package`（loading / ready / error）并在结束时发送 `packages` 快照；主线程桥接提供 `isKernelReady()`、`getLoadedPackages()`、`loadPackages(names)`。

## 账户公开资料（第七轮 A）

- 「账户设置」新增「公开资料」表单：显示名称（40 字）、职位/一句话介绍（80 字）、所在地（80 字）、公司（80 字）、个人网站（200 字）、GitHub（用户名或链接，最长 200 字）、技能标签（最多 8 个，每个最多 20 字）与简介（500 字，带实时计数）。
- 所有字段均可留空；显示名称留空时界面回退为 `@用户名`，其它空字段在作者主页自动隐藏。
- 单行字段会合并连续空白并去除首尾空格；简介保留换行、统一 `\r\n` / `\r` 为 `\n`；技能自动去重、去 `#` 前缀并忽略大小写重复项。
- 个人网站自动补全 `https://`，仅接受 http/https，拒绝账号密码、空白主机与超长 URL；GitHub 支持 `用户名`、`@用户名`、`github.com/用户名` 或完整 GitHub 链接，拒绝其它站点与多级路径。
- `PUT /api/me/profile` 支持部分更新：只提交需要修改的字段，不会清空其他资料；注册、登录与 `/api/me` 都返回完整资料字段。
- 公开作者 API 与作者主页展示显示名称、职位、所在地、公司、个人网站、GitHub 与技能标签；不暴露角色等管理字段。
- 所有文本按纯文本渲染并做 HTML 转义，网站与 GitHub 链接二次校验后才输出；错误码包含 `profile_field_invalid`、`profile_website_invalid`、`profile_github_invalid`、`profile_skills_invalid`、`too_many_skills`，均支持中英文文案。

## 作者主页与 Fork（第五轮第 5 部分）

### 作者主页

- `/u/<用户名>` 展示公开资料：显示名称、头像首字母、`@用户名`、官方账号徽章、职位、个人简介、所在地、公司、个人网站、GitHub、技能标签、加入日期，以及公开代码数、总浏览量、总复制量与收到的收藏数。
- 作品列表只包含该账号当前公开的代码，支持标题/简介/标签搜索、最新/热门排序和分页；筛选状态写入 `?q=`、`?sort=`、`?page=` 并同步 SEO `noindex,follow`。
- 作者本人访问时显示「编辑资料」按钮，直接打开编辑器中的账户设置；未登录访问者不会看到该按钮。
- 代码库卡片和分享页作者名均为真实链接，可进入对应作者主页；卡片标题仍覆盖整张卡片，方便点击进入分享页。
- 作者不存在或账号被禁用返回 404 页面；大小写不同的用户名会渲染同一作者页，canonical 指向实际存储的用户名。

### Fork 代码

- 分享页新增「Fork 代码」按钮；未登录时先打开登录框，登录成功后自动回到原分享页，再点击即可复制。
- Fork 会创建一份**私有**副本，标题、简介、标签与代码来自来源，`snippets.forked_from` 记录来源代码 ID；Fork 不会自动公开，作者需自行发布。
- Fork 成功后跳转编辑器 `/?snippet=<id>` 并载入副本；编辑器顶部显示「Fork 自 @作者 的「标题」」，来源公开时链接分享页，来源已私有链接作者主页；来源删除后不再显示来源。
- 公开 Fork 作品时，若来源仍公开，分享页显示来源链接；来源取消公开后隐藏；来源被删除时保留副本并清除 `forked_from`，避免悬空引用。
- 自己的分享页隐藏 Fork 按钮；Fork 自己的代码返回 `400 cannot_fork_own`；Fork 接口限制为每 IP + 用户每小时 20 次。

### 个人简介

- 账户设置「公开资料」中的简介最多 500 字，带实时字数统计；通过 `PUT /api/me/profile` 保存，成功提示「公开资料已更新」。
- 简介显示在作者主页和作者相关 SEO 摘要中；未填写时主页显示本地化占位文案。
- 简介按纯文本渲染，换行与 HTML 不会作为页面结构执行。

### 相关接口

- `GET /api/public/users/{username}`：公开作者资料与统计，登录用户额外获得 `is_self`
- `GET /api/public/users/{username}/snippets?q=&page=&sort=`：作者公开作品搜索、排序与分页
- `POST /api/public/snippets/{public_id}/fork`：Fork 为当前账号的私有副本（需登录）
- `PUT /api/me/profile`：更新当前账号公开资料（支持部分字段，需登录）
- 公开作者资料与作者作品接口返回 `Cache-Control: no-store`，避免缓存个性化 `is_self` 状态。

### 第五轮第 5 部分上线说明（历史）

- 旧数据库首次启动时自动补 `users.bio`、`snippets.forked_from` 与 `idx_snippets_forked_from` 索引；升级前应先备份 `data/zzurvanaes.db`。
- 该部分上线时重启了 FastAPI 进程，并将当时的静态资源版本升级为 `20261124-authors1`；当前版本见「静态资源缓存」。

## 多语言

支持简体中文、繁體中文（台灣）、日本語、Español 与 English，顶部提供「中 / 繁 / 日 / ES / EN」五个切换按钮：

- 首次访问按浏览器语言自动选择：`zh` / `zh-CN` / `zh-SG` / `zh-Hans` 使用简体中文；`zh-TW` / `zh-HK` / `zh-MO` / `zh-Hant` 使用繁體中文；`ja` / `ja-*` 使用日本語；`es` / `es-*` 使用 Español；`en` / `en-*` 使用 English，其他语言默认 English。
- 显式脚本子标签优先于地区，例如 `zh-Hans-TW` 仍使用简体中文；繁体地区优先于通用中文。
- 顶部语言切换会写入 `localStorage` 的 `zzurvanaes.lang`，之后优先使用手动选择；刷新、跨页面与分享页保持一致。
- 五套前端语言包各 789 个键；第九轮新增 17 个控制台键（标准输入 8 个、结果复制/导出 9 个），第十轮新增 26 个本机运行历史键，第十一轮新增 20 个代码版本历史键，第十二轮新增 73 个用户反馈、自定义字体与快捷键键，第十三轮新增 17 个注册页与 10 个新增字体族键。翻译范围包括界面、提示、错误、日期格式、新建代码的启动模板、四个编辑器示例与 180 个模块的简介。用户代码、代码标题、作者名始终按原文显示。
- 日本語模板与示例使用日语注释和输出文案，Español 模板与示例使用西班牙语注释、城市与表头；切换语言不会覆盖编辑器中的现有代码。
- 切换语言会即时更新内核状态、运行结果中的系统行、登录/保存/代码列表提示、代码库、作者页、分享页与 404 页面。
- 繁體中文按台灣用語校對（例如「程式碼」「函式庫」「相依套件」「工作階段」「網路」）；日本語使用「コード」「ライブラリ」「ブラウザ」等日语技术用语；Español 使用西班牙语技术文案。
- 五个语言按钮在桌面端单行显示；`≤520px` 时顶部栏与导航允许换行并缩小按钮，390px 下无横向溢出。

### API 错误格式

请求可携带 `X-Zz-Language: zh-CN`、`zh-TW`、`ja`、`es` 或 `en`；未携带时按 `Accept-Language` 协商，仍无法判断时默认 English。`ja-JP` 归入日本語，`es-ES` 等西语地区归入 Español。错误响应示例：

```json
{
  "detail": "Please sign in first.",
  "code": "login_required",
  "messages": {
    "zh-CN": "请先登录",
    "zh-TW": "請先登入",
    "ja": "先にログインしてください。",
    "es": "Inicia sesión primero.",
    "en": "Please sign in first."
  }
}
```

`detail` 是本次请求语言对应的文案，`messages` 同时提供五种语言，前端切换语言时可直接重渲染。错误码包括 `login_required`、`invalid_credentials`、`username_invalid`、`username_taken`、`account_disabled`、`admin_required`、`user_not_found`、`cannot_modify_self`、`last_admin`、`confirmation_mismatch`、`backup_not_found`、`backup_invalid`、`backup_no_admin`、`backup_failed`、`code_empty`、`tag_invalid`、`too_many_tags`、`password_incorrect`、`snippet_not_found`、`public_snippet_not_found`、`cannot_fork_own`、`comment_empty`、`comment_not_found`、`comment_forbidden`、`rate_limited`、`csrf_rejected`、`validation_error`、`profile_field_invalid`、`profile_website_invalid`、`profile_github_invalid`、`profile_skills_invalid`、`too_many_skills`、`not_found`、`method_not_allowed`、`bad_request`、`forbidden`、`request_failed`、`server_error`。错误响应带 `Vary: X-Zz-Language, Accept-Language`。

分享页、作者页与缺失页的 `title` / `description` 由服务端按请求语言注入，覆盖五种语言；前端还会同步 `og:locale` 与其余四种语言的 `og:locale:alternate`。

## 静态资源缓存

静态脚本通过版本参数主动失效，当前版本为 `?v=20261126-round13`；修改 JS / CSS 后应同步更新 HTML 中的版本号，避免 Cloudflare 边缘继续提供旧文件。源站对 `/static/` 返回 `Cache-Control: public, max-age=300, must-revalidate`，对 HTML 返回 `no-cache`；公网经 Cloudflare 时浏览器缓存 TTL 可能被改写为 4 小时，因此版本号仍是主要失效手段。

## 内核加载与超时

浏览器内 Python 内核（Pyodide Web Worker）的依赖下载使用进度感知看门狗，不再使用固定的 120 秒总时限：

- 引擎初始化：硬上限 5 分钟；连续 90 秒无进展才判定卡住。
- 依赖加载：硬上限 10 分钟；连续 90 秒无进展才判定卡住。
- Worker 每 10 秒发送一次心跳；Pyodide 自身的加载消息和逐包状态也会续期，因此慢速但持续下载的 pandas、scipy 等大库不会被误杀。scipy 的 wheel 原始体积约 47 MB，首次加载可能需要数分钟。
- 超时后自动终止并重启 Worker，输出具体原因（连续无进展或超过上限）；重启完成后可直接再次运行。
- 模块管理对话框在加载期间显示当前包名和已用秒数，便于判断下载是否仍在推进。
- 用户代码执行仍保持 20 秒超时，与依赖下载超时分开计算。
- 已抑制 pandas 2.2 的 pyarrow 弃用警告；Pyodide 0.26.4 不提供 `pyarrow`，导入 pandas 不需要额外安装。
- Worker 脚本 URL 会继承 `app.js` 的静态版本参数，避免 HTML 已更新但浏览器继续复用旧 Worker 缓存。
- 测试专用 `window.__ZZ_TEST_TIMEOUTS__` 可缩短各项阈值；正常页面不会设置该对象。

相关实现位于 `static/js/app.js`（看门狗与心跳消费）、`static/js/runner-worker.js`（心跳与警告过滤）、`static/js/modules.js`（加载计时）和 `static/js/i18n.js`。

## 本地运行

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
powershell -ExecutionPolicy Bypass -File .\run.ps1
```

浏览器打开 http://127.0.0.1:8080

首次启用后台时，在项目目录创建管理员（密码只写入受限文件）：

```powershell
.\.venv\Scripts\python.exe manage.py create-admin --username admin
.\.venv\Scripts\python.exe manage.py list-admins
.\.venv\Scripts\python.exe manage.py seed-examples
.\.venv\Scripts\python.exe manage.py seed-library
```

生产环境的凭据文件为 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\admin-credentials.txt`，保存密码后请删除。升级旧数据库前建议先复制 `data\zzurvanaes.db` 或使用后台「数据库 → 创建备份」。

## 开机自启

Windows 登录后自动启动 FastAPI 与 cloudflared，无需管理员权限：

- 启动项：`C:\Users\yeyhc\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup\Zzurvanaes Site.vbs`
- 守护脚本：`C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\supervisor.ps1`
- 日志目录：`C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\logs`

`supervisor.ps1` 会保持一个后台实例，服务器或 Tunnel 退出后自动重启；日志分别在 `supervisor.log`、`server.err.log`、`cloudflared.err.log`。

## Cloudflare Tunnel

- Tunnel 名称：`zzurvanaes`
- Tunnel ID：`63f56d27-94a3-42e1-b057-8c59af6b7a34`
- 配置：`C:\Users\yeyhc\.cloudflared\config.yml`
- 本地源站：`http://127.0.0.1:8080`
- 当前状态：Tunnel 运行中，已注册 4 条 Cloudflare 连接，`@` 与 `www` 的代理 CNAME 均指向该 Tunnel。

### 域名与 HTTPS

- Zone：`zzurvanaes.info`，ID `6a2afebf32ef2c3380522248c7c4d0e5`，状态 `active`
- Cloudflare 激活时间：`2026-11-22T21:29:20Z`（北京时间 2026-11-23 05:29:20）
- DNS 名称服务器：`novalee.ns.cloudflare.com`、`troy.ns.cloudflare.com`
- Dynadot 侧 NS 已切换；原 Dynadot 停放 A 记录 `54.215.31.113` 已删除
- DNS：`@` 与 `www.zzurvanaes.info` 均指向 `63f56d27-94a3-42e1-b057-8c59af6b7a34.cfargotunnel.com` 的 Cloudflare 代理 CNAME
- 边缘节点示例：`104.21.33.33`、`172.67.158.127`
- 证书：Let's Encrypt，CN `zzurvanaes.info`，SAN `*.zzurvanaes.info`、`zzurvanaes.info`，有效期至 2027-01-29 18:21:46 GMT
- 强制 HTTPS：应用层已对 `zzurvanaes.info` / `www.zzurvanaes.info` 的 HTTP 请求返回 `308` 并跳转 HTTPS。Cloudflare 面板里的「Always Use HTTPS」开关仍未开启（临时 API Token 缺少 Zone Settings 权限），不影响当前访问。

本机 DNS 已于 2026-11-23 11:51 恢复正常解析（`104.21.33.33` / `172.67.158.127`），普通 `https://zzurvanaes.info` 与 `https://www.zzurvanaes.info` 访问均返回 200。若其他网络仍看到 Dynadot 停放页，通常是该网络 / 运营商的 DNS 缓存尚未过期（旧记录 TTL 约数小时），等待或清理缓存即可；也可用 `curl --resolve zzurvanaes.info:443:172.67.158.127 https://zzurvanaes.info/` 验证 Cloudflare 边缘。

### Cloudflare 建站脚本（已完成，保留备查）

`C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\setup_cloudflare_zone.ps1` 可查询/创建 Zone、清理冲突记录、创建 `@` 与 `www` 的 Tunnel 代理 CNAME，并尝试开启 Always Use HTTPS。

临时 API Token 保存在 `C:\Users\yeyhc\.cloudflared\zzurvanaes-token.txt`（脚本不会打印 Token）。该 Token 可以读取 Zone 和编辑 DNS，但读取/修改 Zone Settings 返回 403。如果后续不再需要自动管理 DNS，建议在 Cloudflare 面板 My Profile → API Tokens 中撤销，并删除该文件；不要把它提交到代码仓库。

注意：当前 `C:\Users\yeyhc\.cloudflared\cert.pem` 的 `zoneID` 属于 `zurichconsult.info`，不要用它执行 `cloudflared tunnel route dns zzurvanaes zzurvanaes.info`，否则会在 `zurichconsult.info` 下创建错误的子域名记录。创建新站点的 DNS 记录请使用 Cloudflare 面板，或单独提供具有 `zzurvanaes.info` Zone.DNS 权限的 API Token。

## 自动化测试

在项目目录执行（测试脚本使用本机 Node 与无头 Edge）：

```powershell
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\editor-part1.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\polish-part2.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\polish-part3.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\community-part4.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\admin-part1.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\examples-part2.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\fonts-part3.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\modules-part4.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\library-round6.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\kernel-timeouts.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\profile-details-part7.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\editor-layout-part7.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\console-part9.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\history-part10.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\revisions-part11.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\round12.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\round13.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\history-live.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\authors-part5-api.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\authors-part5-ui.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-part1.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-part2.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-part3.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-locales.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-zh-tw.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-ja-es.cjs
I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-live-smoke.cjs
```

- `editor-part1.cjs`：在临时数据库与独立端口上覆盖草稿自动保存/恢复/放弃、旧草稿迁移、示例模板与替换确认、复制/下载、`Ctrl+Enter` / `Ctrl+S` / `Ctrl+Shift+C`、保存后清理草稿与移动端工具栏布局。
- `polish-part2.cjs`：视觉与体验第 2 部分回归，覆盖主题切换与持久化、CodeMirror 浅色主题、静态/分享页 SEO、搜索页 `noindex`、robots/sitemap、404 页面与 API JSON 分流、跳过链接/焦点/对话框标签与移动端布局。
- `polish-part3.cjs`：体验第 3 部分回归，覆盖标签校验/搜索/筛选、四种排序与热度计算、卡片/分享页统计、按会话去重的浏览计数、复制计数、热门快捷入口、快捷键对话框、账户概览、修改密码与会话失效、移动端布局。
- `community-part4.cjs`：社区第 4 部分回归，覆盖评论发表/列表/删除权限、空白与超长校验、评论纯文本渲染、收藏切换与计数、私人收藏列表、未登录登录回流、开放重定向防护、中英文切换、静态版本与 390px 移动端布局。
- `admin-part1.cjs`：管理员后台第 1 部分回归，先在临时目录构造旧版用户表并验证迁移，再覆盖管理员 CLI 与受限凭据文件、权限门禁与登录回流、用户禁用/启用/角色/删除及会话失效、管理员自我保护、代码/评论审核、备份/完整性/下载/恢复/VACUUM、CSRF、审计、i18n 与 390px 布局。
- `examples-part2.cjs`：官方精选与简介回归（端口 18100），覆盖种子命令幂等与稳定 `public_id`、六段示例、简介搜索与分享页 SEO、官方徽章/筛选与搜索+标签组合、重新种子后浏览量/复制量保持、中英文与浅色主题、390px 布局、保存对话框简介往返。
- `fonts-part3.cjs`：可调代码字体回归（端口 18101），覆盖默认 14 px 系统等宽、字体对话框与实时预览、12–22 px 字号与字体族作用于编辑器和分享页、CodeMirror 刷新、刷新与跨页面持久化、恢复默认、非法 localStorage 回退、中英文标签、浅色主题与 390 px 下 22 px 无横向溢出；第十二轮的自定义字体栈另由 `round12.cjs` 覆盖。
- `modules-part4.cjs`：Python 模块管理回归（端口 18102），覆盖 180 个模块、11 个分类与第十三轮新增 30 个包、名称搜索与分类筛选、空状态、手动预加载 `pyyaml` 与逐包事件、重复加载提示抑制、运行代码自动加载 `numpy`、未知包失败后内核仍可用、中英文标签、浅色主题、390 px 堆叠布局、刷新后状态归零与静态版本。
- `library-round6.cjs`：分级学习库回归（端口 18106），覆盖 `seed-library` 首次创建 1000 段与重复执行幂等、原有 6 段官方示例保留、1006 段公开代码与唯一 ID、难度标签 340/330/330 及 API 组合筛选、第十三轮新增示例冒烟、分享页 SEO、浏览/复制计数跨种子保持、卡片/筛选/分享页的「简单 / 中等 / 复杂」双语标签、普通标签 `#` 前缀、浅色主题、390 px 布局与静态版本。
- `kernel-timeouts.cjs`：内核超时与恢复回归（端口 18105），覆盖模块加载中的包名/已用秒数、Worker 脚本携带静态版本参数、依赖下载连续无进展时按 3 秒测试阈值超时并自动重启、重启后继续运行 `pyyaml`、15 秒慢速 pandas 下载靠 10 秒心跳避免误判、pandas pyarrow 警告抑制。
- `profile-details-part7.cjs`：第七轮 A 账户资料回归（端口 18107），覆盖注册/登录完整资料、默认空值、字段归一化、部分更新、500 字简介、URL/GitHub/技能校验、公开作者字段与隐私、SEO 转义和中英文错误。
- `editor-layout-part7.cjs`：第七轮 B 编辑器布局回归（端口 18108），覆盖分栏拖动/键盘调整/双击恢复与比例持久化、光标和选区状态、行数/字符统计、自动换行与 `Alt+Z`、专注模式与 `Esc`、中英文标签、浅色主题及 390 px 移动端布局。
- `console-part9.cjs`：第九轮运行控制台回归（端口 18111），覆盖标准输入对话框与占位符、徽标/行数/字符统计、`localStorage` 持久化与刷新恢复、`input()` 实际读取并运行、输出复制到剪贴板、下载 `.txt` 内容与文件名、清空后 `EOFError` 与空输入提示、五语文案、静态资源与 390 px 对话框视口内布局。
- `history-part10.cjs`：第十轮本机运行历史回归（端口 18112），覆盖成功/出错运行自动记录、记录结构与单次输出隔离、历史复制/导出、代码与标准输入恢复及未保存确认、删除、清空、刷新持久化、10 条上限、20,000 字符截断、损坏数据容错、XSS 安全渲染、五语实时切换与 390 px 对话框布局。
- `revisions-part11.cjs`：第十一轮代码版本历史回归（端口 18113），覆盖创建/修改快照、无变化不新增、20 个上限与裁剪、500 字预览与完整代码、恢复保留可见性并生成新快照、仅作者可见、CSRF、级联删除、五语界面、XSS 安全、恢复后编辑器同步与 390 px 对话框布局。
- `round12.cjs`：第十二轮综合回归（端口 18114），覆盖 24 种内置字体与第 25 项自定义字体栈的持久化、分享页共享、输入清洗与恢复默认；快捷键捕获、冲突/保留组合拒绝、持久化、重置与损坏存储回退；匿名与登录反馈的校验、限流、XSS 安全、管理后台筛选/处理/删除与审计；全站反馈入口；180 个模块、1000 段分级库（1006 段公开）与固定公开 ID；五语标签；390 px 布局与静态版本。
- `round13.cjs`：第十三轮综合回归（端口 18117），覆盖 25 个代码字体选项 / 24 种内置字体（含 10 种新增字体）的选择、CSS 变量、持久化、恢复默认与分享页共享；重做后的注册页标签、收益说明、可选显示名称、实时用户名检查（已占用 / 可用）、密码强度、显示/隐藏、确认密码、390 px、注册后 `/api/me` 与公开作者资料；1006 段公开代码 / 1000 段分级库 / 340-330-330 / 51 页分页与新增示例 API；180 个模块、11 个分类计数、30 个新包与五语简介；五语注册/字体键、静态版本与移动端布局。
- `history-live.cjs`：第十轮公网运行历史烟测，在 `https://zzurvanaes.info` 运行一次代码，验证历史徽标计数、成功状态与代码首行、单次输出、`.txt` 导出文件名、刷新后 `localStorage` 持久化、记录内容与一键恢复代码。
- `authors-part5-api.cjs`：作者资料与 Fork API 回归（端口 18103），覆盖旧库增量迁移、个人简介、公开作者资料/统计/列表、隐私、浏览量/复制量排序、Fork 权限与限流、来源链、来源删除清理、sitemap 与错误文案。
- `authors-part5-ui.cjs`：作者主页与 Fork 界面回归（端口 18104），覆盖服务端作者页 SEO/404、作者统计与作品搜索/排序、代码库与分享页作者链接、未登录 Fork 登录回流、编辑器来源链、私有来源回退、自己代码隐藏 Fork、简介保存、英文切换、浅色主题与 390 px 布局。
- `i18n-part1.cjs`：静态文案、浏览器语言检测（含 `zh-TW`）、手动切换、持久化、移动端布局；会访问本机 8080 和公网域名。
- `i18n-part2.cjs`：在临时数据库上启动独立服务，覆盖动态提示、运行内核、保存/公开、代码库和分享页。
- `i18n-part3.cjs`：覆盖 API 错误码、`X-Zz-Language` / `Accept-Language` 协商（含 `zh-TW` / `zh-HK` / `zh-Hans-TW`）、登录框错误随语言切换、代码库/分享页错误重渲染。
- `i18n-locales.cjs`：纯静态校验五套语言包（各 789 个键）的键集合、占位符、模板字符与 180 个模块的 zh-TW / ja / es 简介，不启动服务。
- `i18n-zh-tw.cjs`：繁體中文专项回归（端口 18109），覆盖 `zh-TW` / `zh-HK` 自动检测、五个语言按钮与 `localStorage` 持久化、启动模板与四个示例、180 个模块描述、分享页/作者页/404 的服务端 SEO、390 px 布局与浏览器错误。
- `i18n-ja-es.cjs`：日本語 / Español 专项回归（端口 18110），覆盖 `ja-JP` / `es-ES` 自动检测、五语按钮与持久化、日语/西语模板与四个示例、180 个模块描述、五语分享页/作者页/404 的服务端 SEO、API 语言协商、`og:locale` 与四个 alternate、390 px 布局与浏览器错误。
- `i18n-live-smoke.cjs`：对本机 8080 与公网域名做上线烟测，并检查编辑器工具栏、静态资源版本、`robots.txt` / `sitemap.xml`（含作者主页）、作者主页与 404、分享页与 HTML 404 的元信息，以及五种语言下的 API 错误、代码库计数与无效分享页文案；另以 `ja-JP` / `es-ES` 浏览器自动检测公网首页，验证五按钮、启动模板、`og:locale`、180 个模块与 390px 无横向溢出。

## 验证结果（2026-11-26 第十三轮）

- 新增 `tests/round13.cjs`（端口 18117）并通过：25 个代码字体选项、24 种内置字体（含 Hack、Inconsolata、Roboto Mono、Space Mono、Overpass Mono、Red Hat Mono、Victor Mono、Anonymous Pro、Iosevka、Intel One Mono）的选择、CSS 变量、持久化、恢复默认与分享页共享；重做后的注册页双标签、三项收益、可选显示名称、实时用户名检查（已占用 / 可用）、密码强度、显示/隐藏、确认密码、390 px、注册后 `/api/me` 与公开作者资料；1006 段公开代码 / 1000 段分级库 / 340-330-330 / 51 页分页；180 个模块、11 个分类计数、30 个新包与五语简介；五语注册/字体键与静态版本。
- 27 项自动化回归全部通过：既有编辑器、主题/SEO、排序/账户、社区、管理员、官方示例、字体、180 模块、1000 段分级库、内核超时、作者/Fork、账户资料、编辑器布局、控制台、运行历史、版本历史、五语专项与上线烟测，加上第十三轮综合回归。其中 23 项使用临时数据库与独立端口（18093–18117）；`i18n-locales.cjs` 为纯静态校验，`i18n-part1.cjs`、`i18n-live-smoke.cjs` 与 `history-live.cjs` 覆盖本机 8080 与公网域名。另以无头 Edge 分别对本机与公网做第十三轮注册/字体专项烟测：25 选项 / 24 内置字体、Iosevka 持久化与重置、注册收益/显示名称/用户名可用性/密码强度/显示切换/390 px 均通过。
- 五套语言包均为 789 个键，第十三轮新增 17 个注册页键与 10 个新增字体族键；`i18n-locales.cjs` 校验键集合、占位符、模板字符，以及 `translations/ja.json` / `es.json` 源文件与运行时文案完全一致；`i18n-zh-tw.cjs`、`i18n-ja-es.cjs` 均通过，180 个模块的 zh-TW / ja / es 简介无缺失。
- 六个静态 HTML 与全部测试的缓存版本统一为 `20261126-round13`，`static/` 与 `tests/` 中不再包含上一版版本号。本机与公网首页、`app.js`、`style.css`、Worker 与分享页均引用新版本；`/api/public/snippets` 返回 `total=1006`，难度标签计数为 340 / 330 / 330，模块目录显示 180 个。
- 生产变更前使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round13-20261126-001915-532734.db`，大小 1028096 字节，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 506、comments 0、favorites 0、sessions 2、snippet_revisions 0、feedback 0）。
- `manage.py seed-library` 首次扩展返回 `1000 total, 500 created, 0 updated, 500 unchanged`；再次执行返回 `0 created, 0 updated, 1000 unchanged`。生产库现有 1006 段公开代码（1000 段分级库 + 6 段官方精选），难度分布 340 / 330 / 330，`public_id` 与 `official_key` 均无重复，标题/简介/代码无空值，`PRAGMA integrity_check` 为 `ok`。
- FastAPI 已由守护脚本重启：supervisor PID 3680 保持不变；旧 uvicorn 启动器 PID 46764、监听进程 PID 44196 已停止，新启动器 PID 42300、监听进程 PID 43856；原 cloudflared tunnel PID 6744 保持运行。`http://127.0.0.1:8080/api/health` 与公网 `/api/health` 均返回 200。
- `i18n-live-smoke.cjs`、`history-live.cjs` 与 `i18n-part1.cjs` 通过：本机与公网首页、代码库、分享页、作者页、404、`robots.txt`、`sitemap.xml`、静态版本与编辑器资源正常；公网 `ja-JP` / `es-ES` 自动检测、180 个模块、1006 段公开代码与 390 px 布局正常。

## 验证结果（2026-11-25 第十二轮）

- 新增 `tests/round12.cjs`（端口 18114）并通过：14 种内置字体、第 15 项自定义字体栈的预览/持久化/分享页共享/输入清洗/恢复默认；运行、保存、复制与换行快捷键的捕获、冲突与保留组合拒绝、持久化、重置与损坏存储回退；匿名与登录反馈的字段校验、控制字符清洗、每 IP 5 次 / 10 分钟限流、XSS 安全渲染、管理后台筛选/标记处理/重新打开/删除与审计；全站反馈浮标（含 404 页）；150 个模块、500 段分级库（506 段公开）与固定公开 ID；五语标签与 390 px 布局。
- 26 项自动化回归全部通过：既有编辑器、主题/SEO、排序/账户、社区、管理员、官方示例、字体、150 模块、500 段分级库、内核超时、作者/Fork、账户资料、编辑器布局、控制台、运行历史、版本历史、五语专项与上线烟测，加上第十二轮综合回归。其中 22 项使用临时数据库与独立端口（18093–18114）；`i18n-locales.cjs` 为纯静态校验，`i18n-part1.cjs`、`i18n-live-smoke.cjs` 与 `history-live.cjs` 覆盖本机 8080 与公网域名。
- 五套语言包均为 762 个键，第十二轮新增 73 个用户反馈、自定义字体与快捷键键；`i18n-locales.cjs` 校验键集合、占位符、模板字符，以及 `translations/ja.json` / `es.json` 源文件与运行时文案完全一致；`i18n-zh-tw.cjs`、`i18n-ja-es.cjs` 均通过。
- 六个静态 HTML 与全部测试的缓存版本统一为 `20261125-round12`，`static/` 与 `tests/` 中不再包含上一版版本号。公网首页显示「意見回饋」「字型」「快捷鍵」与 `Ctrl+↵` 运行角标，`/api/public/snippets` 返回 `total=506`。
- 生产变更前使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round12-20261125-145916-240112-1b83f4.db`，大小 516096 字节，源库与备份的 `PRAGMA integrity_check` 均为 `ok`（users 2、snippets 206、comments 0、favorites 0、sessions 2、snippet_revisions 0；备份时尚无 `feedback` 表）。
- `manage.py seed-library` 首次写入第十二轮 300 段：`500 total, 300 created, 0 updated, 200 unchanged`；生产库现有 506 段公开代码，难度分布 170 / 165 / 165，`PRAGMA integrity_check` 为 `ok`。新增 `feedback` 表与 `idx_feedback_created`、`idx_feedback_status` 索引，初始 0 条。
- FastAPI 已由守护脚本重启：supervisor PID 3680 保持不变；旧 uvicorn 启动器 PID 45880、监听进程 PID 45948 已停止，新启动器 PID 46764、监听进程 PID 44196；原 cloudflared tunnel PID 6744 保持运行。`http://127.0.0.1:8080/api/health` 与公网 `/api/health` 均返回 200；本地 `POST /api/feedback` 空内容返回 400，未登录 `GET /api/admin/feedback` 返回 401。
- `i18n-live-smoke.cjs`、`history-live.cjs` 与 `i18n-part1.cjs` 通过：本机与公网首页、代码库、分享页、作者页、404、`robots.txt`、`sitemap.xml`、静态版本与编辑器资源正常；公网 `ja-JP` / `es-ES` 自动检测、150 个模块与 390 px 布局正常。

## 验证结果（2026-11-25 第十一轮）

- 新增 `tests/revisions-part11.cjs`（端口 18113）并通过：创建与修改快照、内容无变化不新增、20 个上限与旧版本裁剪、500 字预览与完整代码接口、恢复保留公开状态并生成新快照、重复恢复不重复写入、仅作者可见、未登录 401、跨站 403、日语错误文案、删除代码级联清理版本、五语界面切换保留展开状态、XSS 载荷按纯文本渲染、恢复后编辑器与标签同步、390 px 对话框无溢出。
- 25 项自动化回归全部通过：既有编辑器、主题/SEO、排序/账户、社区、管理员、官方示例、字体、120 模块、200 段分级库、内核超时、作者/Fork、账户资料、编辑器布局、控制台、运行历史、五语专项与上线烟测，加上第十一轮版本历史回归。其中 21 项使用临时数据库与独立端口（18093–18113）；`i18n-locales.cjs` 为纯静态校验，`i18n-part1.cjs`、`i18n-live-smoke.cjs` 与 `history-live.cjs` 覆盖本机 8080 与公网域名。
- 五套语言包均为 689 个键，第十一轮新增 20 个版本历史键与 `revision_not_found` API 错误；`i18n-locales.cjs` 校验键集合、占位符、模板字符，以及 `translations/ja.json` / `es.json` 源文件与运行时文案完全一致；`i18n-zh-tw.cjs`、`i18n-ja-es.cjs` 均通过。
- 六个静态 HTML 与全部测试的缓存版本最终统一为 `20261125-revisions2`，`static/` 与 `tests/` 中不再包含上一版版本号。首次使用的 `revisions1` 查询 URL 在 Cloudflare 边缘取到了旧 `account.js`，因此改用全新的 `revisions2` URL，确认公网脚本包含展开状态保留逻辑。
- 生产变更前使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round11-20261124-202525-4555d6.db`，大小 507904 字节，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 206、comments 0、favorites 0、sessions 2；备份时尚无 `snippet_revisions` 表）。
- 本部分新增数据库表 `snippet_revisions` 与索引 `idx_snippet_revisions_snippet`，FastAPI 已由守护脚本重启：supervisor PID 3680 保持不变，新 uvicorn 启动器 PID 45880、监听进程 PID 45948；原 cloudflared tunnel PID 6744 保持运行。`http://127.0.0.1:8080/api/health` 与公网 `/api/health` 均返回 200；生产库 `PRAGMA integrity_check` 为 `ok`，新表已创建且版本记录为 0。
- `i18n-live-smoke.cjs` 与 `history-live.cjs` 通过。公网静态资源与 API 路由检查通过：首页包含版本历史对话框，`account.js` 与 `style.css` 为 `revisions2` 最新内容；未登录请求 `/api/snippets/1/revisions` 返回 `401 login_required`。

## 验证结果（2026-11-24 第十轮）

- 新增 `tests/history-part10.cjs`（端口 18112）并通过：成功/出错运行自动记录、记录结构与单次输出隔离、历史复制/导出、代码与标准输入恢复及未保存确认、单条删除、清空、刷新持久化、10 条上限、25,000 字符输出截断为 20,000 并显示本地化提示、损坏 `localStorage` 容错、XSS 载荷按纯文本渲染、五语实时切换、390 px 对话框无溢出。
- 新增 `tests/history-live.cjs` 并通过：在公网 `https://zzurvanaes.info` 运行代码后历史徽标为 1，记录显示「成功」、代码首行与输出；导出文件名为 `zzurvanaes-history-YYYYMMDD-HHmmss.txt`；刷新后记录仍在（`zzurvanaes.history.v1`），展开详情可一键恢复代码；浏览器无控制台错误。
- 24 项自动化回归全部通过：既有编辑器、主题/SEO、排序/账户、社区、管理员、官方示例、字体、120 模块、200 段分级库、内核超时、作者/Fork、账户资料、编辑器布局、控制台、五语专项与上线烟测，加上第十轮运行历史回归与公网烟测。其中 20 项使用临时数据库与独立端口；`i18n-locales.cjs` 为纯静态校验，`i18n-part1.cjs`、`i18n-live-smoke.cjs` 与 `history-live.cjs` 覆盖本机 8080 与公网域名。
- 五套语言包均为 669 个键，新增 26 个运行历史键；`i18n-locales.cjs` 校验键集合、占位符、模板字符，以及 `translations/ja.json` / `es.json` 源文件与运行时文案完全一致；`i18n-zh-tw.cjs`、`i18n-ja-es.cjs` 均通过。
- 六个静态 HTML 与全部静态引用统一升级为 `20261124-history1`，`static/` 与 `tests/` 中不再包含上一版 `20261124-console1` 版本号。
- 生产变更前使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round10-20261124-091814-248148-303c54.db`，大小 507904 字节，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 206、comments 0、favorites 0、sessions 2）。
- 本部分只修改静态 HTML / JS / CSS、五语翻译源文件、测试与文档，无后端接口或数据库结构变更；FastAPI 无需重启，supervisor PID 3680、uvicorn 启动器 PID 40200、监听进程 PID 10632 与原 cloudflared tunnel PID 6744 均保持运行。`http://127.0.0.1:8080/api/health` 与公网 `/api/health` 均返回 200。
- `i18n-live-smoke.cjs` 通过：本机与公网 HTML / JS / CSS 均引用 `20261124-history1`，编辑器新增「历史」按钮与对话框、标准输入/复制/导出控件、代码库、分享页、作者页、404、`robots.txt`、`sitemap.xml` 与五语烟测正常。

## 验证结果（2026-11-24 第九轮）

- 新增 `tests/console-part9.cjs`（端口 18111）并通过：标准输入对话框、占位符、行数徽标与字符统计、`localStorage` 持久化与刷新恢复、`input()` 按行读取并成功运行、输出复制、`.txt` 导出文件名与内容、清空后 `EOFError` 与空输入提示、五语标签、静态资源与 390 px 对话框无溢出。
- 22 项自动化回归全部通过：既有编辑器、主题/SEO、排序/账户、社区、管理员、官方示例、字体、120 模块、内核超时、作者/Fork、账户资料、编辑器布局、五语专项与上线烟测，加上第九轮控制台回归。20 项使用临时数据库与独立端口，`i18n-part1.cjs` 与 `i18n-live-smoke.cjs` 覆盖本机 8080 与公网域名。
- 五套语言包均为 643 个键，`i18n-locales.cjs` 校验键集合、占位符、模板字符，以及 `translations/ja.json` / `es.json` 源文件与运行时文案完全一致。
- 6 个静态 HTML 与全部测试的缓存版本统一升级为 `20261124-console1`；`static/` 与 `tests/` 中不再包含上一版版本号。
- 上线前使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round9-20261124-090508-644561.db`，大小 507904 字节，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 206、comments 0、favorites 0、sessions 2）。
- 本部分只修改静态 HTML / JS / CSS、五语翻译源文件、测试与文档，无后端接口或数据库结构变更；FastAPI 无需重启，supervisor PID 3680、uvicorn 启动器 PID 40200 / 监听进程 PID 10632 与原 cloudflared tunnel PID 6744 均保持运行。`http://127.0.0.1:8080/api/health` 与公网 `/api/health` 均返回 200。
- `i18n-live-smoke.cjs` 通过：本机与公网 HTML / JS / CSS 均引用 `20261124-console1`，编辑器新增控件、代码库、分享页、作者页、404、`robots.txt`、`sitemap.xml` 与五语烟测正常。
- 公网新增控制台专项烟测通过：`https://zzurvanaes.info/` 打开「输入」对话框，填入 `Ada` / `42` 后运行 `input()` 示例，输出 `Hello, Ada! Next year you will be 43.`；运行结果可复制到剪贴板，浏览器控制台无错误。

## 验证结果（2026-11-24 第八轮 C）

- 6 个静态 HTML 与全部测试的缓存版本统一升级为 `20261124-i18n5`；`static/` 与 `tests/` 中不再包含上一版版本号。
- 21 项自动化回归全部通过：编辑器、草稿与布局，主题/SEO/404，排序/标签/账户，评论/收藏，管理员，官方示例，字体，120 模块，内核超时，作者/Fork，账户详细资料，繁体中文、日本語/Español 专项，以及五语上线烟测。
- 生产升级前使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round8-20261124-083343-870e6f.db`，大小 507904 字节，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 206、comments 0、favorites 0、sessions 2）；备份文件复检同样为 `ok`。
- FastAPI 已由守护脚本重启：supervisor PID 3680 保持不变，新 uvicorn 启动器 PID 40200、监听进程 PID 10632；原 cloudflared tunnel PID 6744 保持运行。`http://127.0.0.1:8080/api/health` 与公网 `/api/health` 均返回 200。
- `i18n-live-smoke.cjs` 通过：本机与公网首页、代码库、分享页、作者页、404、`robots.txt`、`sitemap.xml`、静态版本与编辑器资源正常；本机与公网五种语言的 API 错误、代码库计数与无效分享页文案正确。
- 公网 `ja-JP` 与 `es-ES` 自动检测通过：五按钮切换、日语/西语标题与启动模板、`og:locale`、120 个模块及 numpy 简介、390px 无横向溢出均正确，浏览器控制台无错误。

## 验证结果（2026-11-24 第八轮 B）

- 前端语言包由 3 套扩展到 5 套，每套 626 个键；键集合、占位符与模板字符一致。38 个 API 错误消息与 6 组分享/作者/404 SEO 文案均补齐 `ja` / `es`；120 个模块均有 zh-TW / ja / es 简介。
- 日本語与 Español 均提供完整启动模板、Hello / Fibonacci / Matplotlib / Data 四个示例，以及代码库、作者页、分享页、404、账户、管理后台与编辑器状态栏文案。
- 顶部语言按钮由 3 个扩展为 5 个；`og:locale` 随语言更新，并动态生成其余四个 `og:locale:alternate`。`≤520px` 顶部栏与导航允许换行，390px 五语页面无横向溢出。
- `i18n-locales.cjs`、`i18n-ja-es.cjs`、`i18n-zh-tw.cjs`、`i18n-part1.cjs`、`i18n-part2.cjs`、`i18n-part3.cjs`、`modules-part4.cjs`、`editor-part1.cjs`、`editor-layout-part7.cjs`、`examples-part2.cjs`、`library-round6.cjs`、`fonts-part3.cjs`、`authors-part5-ui.cjs`、`admin-part1.cjs`、`community-part4.cjs`、`polish-part2.cjs`、`polish-part3.cjs` 全部通过。
- 静态扫描确认 ja 包未混入简体中文、es 包未混入 CJK 文本；`translations/ja.json` 的默认标题已修正为「無題」。
- 本部分修改了 `static/js/i18n.js`、`static/js/modules.js`、`static/js/app.js`、`api_errors.py`、`app.py`、六个 HTML 与 `style.css`；生产重启、缓存版本更新与公网烟测已由第八轮 C 完成（见上）。

## 验证结果（2026-11-24 第八轮 A，随后由 B 扩展为五语）

- A 阶段完成时三套前端语言包均为 624 个键，38 个 API 错误与 6 组 SEO 文案均含 `zh-CN` / `zh-TW` / `en` 三种语言，120 个模块都有繁体中文简介；B 阶段已扩展为五语、626 个键。
- `i18n-locales.cjs`、`i18n-zh-tw.cjs`、`i18n-part1.cjs`、`i18n-part2.cjs`、`i18n-part3.cjs`、`modules-part4.cjs`、`admin-part1.cjs`、`authors-part5-ui.cjs` 全部通过；`zh-TW` / `zh-HK` 自动检测、手动切换、模板/示例、模块描述、服务端 SEO、API 协商与 390 px 布局均已覆盖。
- 繁体语言包经 OpenCC `s2twp` 初译并人工校对台湾术语；静态扫描未发现残留简体字形或占位符不一致。
- A 阶段修改了 `api_errors.py` 与 `app.py`，当时尚未重启生产服务；B 阶段继续扩展后由第八轮 C 统一上线。

## 验证结果（2026-11-24 第七轮）

- 本地 17 项自动化回归全部通过：账户详细资料、编辑器分栏/状态栏/换行/专注模式、200 段分级库、120 个模块、内核超时、管理员、社区、作者、字体、多语言与视觉体验；`profile-details-part7.cjs` 使用端口 18107，`editor-layout-part7.cjs` 使用端口 18108，其余使用 18093–18106。
- `library-round6.cjs` 已更新为 200 段分级库 / 206 段公开代码 / 70-65-65 难度分布并通过；`modules-part4.cjs` 已更新为 120 个模块 / 11 个分类并通过；`kernel-timeouts.cjs` 已更新为「已加载 1 / 120」并通过。
- `i18n-live-smoke.cjs` 通过；另执行公网专项烟测，验证 206 段公开代码（简单 70、中等 65、复杂 65）、120 个模块与 11 个分类、分类/搜索筛选、编辑器分栏与专注模式、高级示例分享页、作者主页、sitemap、静态版本及无浏览器控制台错误。
- 生产写入前已使用 SQLite 在线备份 API 创建 `C:\Users\yeyhc\.dclaude\project\default\zzurvanaes\data\backups\zzurvanaes-pre-round7-20261124-071848-e1c278.db`，大小 401408 字节，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 156、comments 0、favorites 0、sessions 2）。
- 生产 `seed-library` 首次返回 `50 created, 0 updated, 150 unchanged`，再次执行返回 `0 created, 0 updated, 200 unchanged`；`seed-examples` 返回 `0 created, 0 updated, 6 unchanged`。数据库完整性为 `ok`，公开代码 206 段（200 段分级库 + 6 段原有官方精选），难度 70/65/65，206 个公开 ID 全部唯一，标题/简介/代码无空值。
- 生产服务已由守护脚本重启：新 supervisor PID 3680，uvicorn 启动器 PID 16764、监听进程 PID 14272；`http://127.0.0.1:8080/api/health` 返回 200，原 cloudflared tunnel 进程 PID 6744 保持运行。
- 本机与公网首页、代码库、作者主页、分享页、404、`robots.txt`、`sitemap.xml` 均正常；当轮的 6 个静态 HTML 使用该轮版本号，后续轮次已继续更新，当前版本见「静态资源缓存」。

## 验证结果（2026-11-24 第六轮）

- `library-round6.cjs` 通过（端口 18106）：首次 `seed-library` 创建 150 段、重复执行 150 unchanged、原有 6 段官方示例保留、公开总数 156 且 `public_id` 唯一；`beginner` / `intermediate` / `advanced` 各 50 段，API 标签与官方组合筛选、搜索、分享页 SEO、浏览/复制计数跨种子保持均正确。
- 难度标签在中英文代码库卡片、标签筛选按钮和分享页分别显示「简单 / 中等 / 复杂」与 Beginner / Intermediate / Advanced，并带独立配色；普通用户标签保持 `#标签`，URL 仍为 `tag=beginner` 等英文原值。
- `modules-part4.cjs` 已更新为 100 个模块 / 9 个分类并通过：搜索、分类筛选、空状态、`pyyaml` 手动预加载、`numpy` 自动加载、重复加载提示抑制、失败恢复、中英文、浅色主题与 390 px 布局。
- `kernel-timeouts.cjs` 同步更新为「已加载 1 / 100」并将进度秒数断言改为等待条件，避免 1 秒计时器相位造成偶发失败；全部 16 项自动化回归通过，其中 14 项使用临时数据库与独立端口（18093–18106），`i18n-part1.cjs` 与 `i18n-live-smoke.cjs` 覆盖本机 8080 与公网域名。
- 生产写入前已创建在线备份 `data/backups/zzurvanaes-pre-library-20261124-063357-7a755d.db`，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 6、comments 0、favorites 0、sessions 2）。
- 生产 `seed-library` 首次返回 `150 created, 0 updated, 0 unchanged`，再次执行返回 `0 created, 0 updated, 150 unchanged`；数据库与 API 均为 156 段公开代码，其中 150 段分级库、6 段原有官方精选，难度各 50，公开 ID 全部唯一且无空标题/简介/代码，完整性检查为 `ok`。
- 6 个静态 HTML 已统一为 `20261124-library150-mods100`。本部分新增内容文件和 `manage.py` 子命令，未修改数据库结构，无需迁移或重启生产服务。
- 公网烟测通过：`https://zzurvanaes.info/library` 显示 156 段公开代码和三个本地化难度筛选，`?tag=beginner` 返回 50 段；高级示例分享页正常；模块对话框显示 100 个模块 / 9 个分类，搜索 `duckdb` 为 1 项、数据库分类为 4 项、空搜索结果正常；公网预加载 `pyyaml` 后运行代码，不再出现 “already loaded from default channel” 或 “No new packages to load”，页面无控制台错误。

## 验证结果（2026-11-24 内核超时）

- 新增 `tests/kernel-timeouts.cjs` 并全部通过：正常下载时显示 `正在加载 pyyaml… 已用 N 秒`、Worker 请求携带 `?v=20261124-library150-mods100`、3 秒无进展阈值触发超时并自动重启、重启后 `pyyaml` 运行恢复、15 秒慢速 pandas 下载由 10 秒心跳续期而不误判、pandas pyarrow 警告不再出现
- 连同既有 14 项，共 15 项自动化回归全部通过；其中 13 项使用临时数据库与独立端口（18093–18105），`i18n-part1.cjs` 与 `i18n-live-smoke.cjs` 覆盖本机 8080 与公网域名
- `i18n-live-smoke.cjs` 通过：本机与公网首页、编辑器工具栏、作者页、代码库、分享页、404、`robots.txt` 与 `sitemap.xml` 均正常，HTML / JS / CSS 使用 `20261124-library150-mods100`
- 公网内核烟测通过：`/api/health` 返回 200，首页引用新版本，Worker URL 携带新版本参数，pandas 运行成功且无 pyarrow 警告，模块对话框显示 12 个模块，页面无控制台错误
- 本次仅修改静态 JS / HTML、测试与文档，无后端接口和数据库变更，无需迁移或重启生产服务；6 个静态 HTML 已统一升级为 `20261124-library150-mods100`

## 验证结果（2026-11-24 第五轮第 5 部分）

- 第五轮第 5 部分 A API 回归通过：旧库增量迁移、个人简介、公开作者资料/统计/列表、隐私、浏览量/复制量排序、Fork 权限与限流、来源链、来源删除清理、sitemap 与错误文案
- 第五轮第 5 部分 B 界面回归通过：作者页服务端 SEO/404、作者统计与作品搜索/排序、代码库与分享页作者链接、未登录 Fork 登录回流、编辑器来源链、来源取消公开后的作者主页回退、自己代码隐藏 Fork、简介保存、英文切换、浅色主题与 390 px 无横向溢出
- `authors-part5-api.cjs` 与 `authors-part5-ui.cjs` 加入后，连同既有测试共 14 项自动化回归全部通过：12 项使用临时数据库与独立端口（18093–18104），`i18n-part1.cjs` 与 `i18n-live-smoke.cjs` 覆盖本机 8080 与公网域名
- 上线前已使用 SQLite 在线备份 API 创建 `data/backups/zzurvanaes-pre-part5-20261124-053929-24758c.db`，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 6、sessions 2）
- 生产数据库迁移新增 `users.bio`、`snippets.forked_from` 与 `idx_snippets_forked_from`；迁移后 `PRAGMA integrity_check` 为 `ok`，账号、代码、评论、收藏与会话数量保持不变
- 生产服务已由守护脚本重启：旧 PID 668 退出，新服务进程 PID 26824（venv 启动器 PID 4484），`http://127.0.0.1:8080/api/health` 返回 200
- 静态资源版本统一为 `20261124-authors1`，`/`、`/library`、分享页、作者主页、404 与 `/admin` 均引用新版本
- 公网 `https://zzurvanaes.info/u/zzurvanaes` 返回 200，显示官方徽章、6 段公开作品和 4 项统计；代码库卡片作者链接、分享页作者链接、匿名点击 Fork 的登录回流、浅色主题与 390 px 布局均通过，不存在作者返回 404 与 `noindex`，`sitemap.xml` 包含作者主页 URL
- 本机与公网烟测通过：HTML / JS / CSS 均为 `20261124-authors1`，作者页、代码库、分享页与登录框无控制台错误

## 验证结果（2026-11-24）

- 编辑器效率包回归通过：草稿自动保存与恢复提示、放弃草稿、示例模板及中英文替换确认、复制/下载、`Ctrl+Enter` / `Ctrl+S` / `Ctrl+Shift+C`、保存到服务器后清除草稿、桌面与 390px 窄屏无横向溢出
- 视觉与体验第 2 部分回归通过：明暗主题切换与持久化、刷新无闪烁、CodeMirror 深浅配色、中英文主题按钮、首页/代码库/分享页 SEO 元信息、搜索页 `noindex`、robots 与 sitemap、有效分享页 200、失效分享页 404 与 `noindex`、自定义 404、API 404 JSON、跳过链接与键盘焦点、移动端无横向溢出
- 多语言回归全部通过：静态文案、动态提示、内核状态与运行输出、API 错误码与语言协商、代码库和分享页
- 体验第 3 部分回归通过：标签校验与搜索/筛选、四种排序及热度权重、代码库卡片与分享页标签/统计、按会话去重的浏览量、复制量、热门快捷入口、快捷键对话框、账户概览、修改密码后其他会话失效、移动端无横向溢出
- 社区第 4 部分回归通过：评论发表/列表/删除权限、空白与超长校验、评论 HTML 不执行、收藏切换与公开计数、私人收藏列表、未登录点击收藏后登录并返回原分享页、外部 `next` 被忽略、中英文切换、390px 无横向溢出
- 管理员后台第 1 部分回归通过：旧版 `users` 表自动迁移、受限凭据文件、未登录/普通用户/管理员权限门禁、登录回流、用户禁用/启用与会话清除、角色调整、自我保护、带密码与用户名确认的删除、代码/评论审核、备份/完整性检查/下载/恢复/VACUUM、CSRF 拒绝、审计日志、中英文切换与 390px 无横向溢出
- 第五轮第 2 部分回归通过：种子命令重复执行幂等、六段官方示例的固定 `public_id`、简介显示在卡片/分享页并用于搜索与 SEO、官方徽章与 `official=1` 筛选、搜索+标签+官方组合、重新种子后浏览/复制计数保持、浅色主题、中英文与 390px 无横向溢出、保存对话框简介往返
- 第五轮第 2 部分新增 `tests/examples-part2.cjs` 后，连同既有测试共 10 项自动化回归全部通过；本机与公网烟测通过
- 第五轮第 3 部分回归通过：默认 14 px 系统等宽、字体对话框实时预览、12–22 px 与四种字体族、编辑器与分享页同步、CodeMirror 刷新、刷新/跨页面持久化、恢复默认、非法存储回退、中英文标签、浅色主题、390 px 下 22 px 无横向溢出
- 第五轮第 3 部分新增 `tests/fonts-part3.cjs` 后，连同既有测试共 11 项自动化回归全部通过；本机与公网烟测通过
- 第五轮第 3 部分为纯前端改动，无需数据库迁移；上线前已创建备份（`data/backups`）
- 第五轮第 4 部分回归通过：12 个模块与 5 个分类、手动预加载 `pyyaml` 的 loading/ready 事件与状态、运行代码自动加载 `numpy`、未知包加载失败后内核仍可用、刷新状态、中英文切换、浅色主题、390 px 模块行堆叠与无横向溢出、刷新后加载状态归零
- 第五轮第 4 部分新增 `tests/modules-part4.cjs` 后，连同既有测试共 12 项自动化回归全部通过；本机与公网烟测通过
- 第五轮第 4 部分为纯前端改动（仅 static HTML / JS / CSS），无需数据库迁移或重启；上线前备份为 `data/backups/zzurvanaes-pre-part4-20261124-050733.db`，`PRAGMA integrity_check` 为 `ok`（users 2、snippets 6）；生产服务保持运行（PID 668）
- 公网 `https://zzurvanaes.info/` 已显示「模块」按钮，`/static/js/modules.js?v=20261124-modules1` 可正常访问，模块对话框包含 12 个模块
- 生产数据库升级前已备份为 `data/backups/zzurvanaes-pre-part2-20261123-204922-5c5d06.db`；迁移新增 `users.is_official`、`snippets.description` 与 `snippets.official_key` 后 `PRAGMA integrity_check` 为 `ok`。已写入 6 段官方精选，官方账号 `zzurvanaes` 无法登录；现有账号、会话与代码未受影响
- 生产数据库已在升级前备份（`data/backups`），迁移后 `PRAGMA integrity_check` 为 `ok`；已创建 `admin` 管理员，密码仅写入 `data/admin-credentials.txt`（Windows ACL 仅当前用户可读写）
- 生产服务已由守护脚本重启；本机烟测：匿名访问 `/admin` 为 303 回登录框、匿名 `/api/admin/overview` 为 401、管理员登录与后台 API 为 200、后台页面带 `noindex, nofollow` 与 `no-store`；公网 `https://zzurvanaes.info/admin` 同样回登录页
- 本机与公网烟测通过：公网 HTML / JS / CSS 均为 `20261124-modules1`，编辑器工具栏（含模块与字体）、登录框、代码库与分享页无控制台错误；公网 `/robots.txt`、`/sitemap.xml`、404 与 `X-Robots-Tag` 生效（`robots.txt` 的 `/admin` 规则在源站已生效；Cloudflare 边缘旧副本最长约 1 小时后刷新）
- 静态资源版本已统一为 `20261124-modules1`，`/`、`/library`、分享页、404 与 `/admin` 均引用新版本

## 验证结果（2026-11-23）

- 本机普通 DNS 已解析到 Cloudflare 边缘 `104.21.33.33` / `172.67.158.127`，不再需要 `--resolve`
- 正常 DNS 下用无头 Edge 打开 `http://zzurvanaes.info/`，自动跳转到 HTTPS；Pyodide 内核就绪并成功运行代码，代码库显示 0 段公开代码，无控制台错误
- `https://zzurvanaes.info/api/health` 返回 `{"status":"ok","service":"zzurvanaes-code"}`
- HTTP 访问返回 `308` 并跳转 HTTPS；跟随跳转后最终为 HTTPS 200
- 浏览器端 Pyodide 内核就绪，普通运行与 matplotlib 绘图均通过，无 CSP 或控制台错误
- HTTPS 下注册、登录、保存、发布/分享、搜索、取消公开、分享页 404、删除均通过
- `zz_session` Cookie 为 `HttpOnly`、`Secure`、`SameSite=Lax`
- 上线后访问日志无 5xx / 异常堆栈；仅有扫描器请求 `/.git/config`、`/wp-admin/...` 等返回 404
- 上线测试产生的账号 / 会话 / 代码记录已清理，数据库当前为空
- 多语言第 1/2/3 部分回归测试均通过：中英文自动检测与切换、动态文案、内核运行输出重渲染、API 错误码与语言协商、双语文案
- 公网 `https://zzurvanaes.info` 多语言烟测通过：内核就绪、登录框动态标题、代码库、无效分享页，无控制台错误
- API 对 `X-Zz-Language` 优先，其次解析 `Accept-Language` 的 `q` 权重；错误响应同时提供 `detail`、`code`、`messages`

## 安全说明

- 用户代码通过 Pyodide 在访问者浏览器内执行，不在本机服务器上执行。
- 登录使用 HttpOnly Session Cookie + scrypt 密码哈希，每人只能访问自己的代码。
- 公开代码对所有访问者可见；私密代码只有作者本人可读取。
- 评论属于公开内容：发表需要登录，按纯文本渲染；只有评论作者或代码作者可删除。收藏列表仅本人可见。
- 管理后台仅 `role = admin` 可访问，页面与 API 均 `no-store`、`noindex`；敏感操作再次校验管理员密码，管理员不能修改自己，系统始终保留至少一个可用管理员。
- 管理员凭据文件位于网站目录外可访问范围之外，仅当前 Windows 用户可读写，且不会输出到终端或聊天。
- 本机服务默认只监听 127.0.0.1，由 Cloudflare Tunnel 提供公网访问。
- 已启用 CSP（允许 Pyodide / jsDelivr / PyPI，以及 Cloudflare 注入的 Web Analytics beacon；限制脚本与连接来源）、HSTS（仅 HTTPS）、Permissions-Policy、`X-Frame-Options`、`X-Content-Type-Options` 和私密接口 `Cache-Control: no-store`。
- 公网 HTTP 请求由应用层 308 跳转到 HTTPS；HTTPS 响应带一年期 HSTS。