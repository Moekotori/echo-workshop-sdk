# 做出你的第一个 ECHO 插件

目标：先运行一个会显示播放状态的功能，再改一句提示，在 ECHO 里看到自己的修改。第一次无需网络或系统权限，也无需发布到 Steam。

## 1. 准备 SDK

在 ECHO「创意工坊 → 更多工具」访问 SDK，或解包 GitHub Release 中实际列出的 SDK 下载包。安装 Node.js 20 或更新版本，然后在 SDK 文件夹打开终端。

```sh
node bin/echo-workshop-sdk.mjs doctor
node bin/echo-workshop-sdk.mjs example hello-plugin ./my-first-plugin
cd my-first-plugin
```

预期结果：doctor 显示成功；项目内出现 `src/plugin.js`、`content/`、`.echo-sdk/`、`AGENTS.md` 和 `package.json`。项目已携带本地工具，不需要再安装 npm 依赖。用 Codex 等开发工具打开项目时，可直接读取 `AGENTS.md` 中的文件分工、API 契约与试用发布流程；已有项目运行 `npm run fix` 可补齐，已有指引不会被覆盖。

推荐在 IDE 或 Codex 中开发，ECHO 负责本地试用、上传和更新。若要使用内置编辑器，可从「更多工具 → 高级创作台」进入。直接创建的项目保存到 `.echo` JSON 包；打开带 `src/` 的 SDK 项目时，创作台读取并保存同一份源文件，再同步包内容。新增、删除和重命名文件请在 `src/` 中完成后重新打开项目。

## 2. 改一句提示

打开 `src/plugin.js`。示例注册的功能 ID 是 `hello-echo`，外层清单已经声明了这个功能及 `playback:read` 权限。先保留 ID，把通知内容改成：

```js
echo.commands.register('hello-echo', { title: 'Hello ECHO' }, async () => {
  const status = await echo.playback.getStatus();
  await echo.ui.notify(status.currentTrackId
    ? '我的第一个插件：已经有歌曲了！'
    : '我的第一个插件：先选一首歌曲试试。');
});
```

`echo.commands.register` 注册执行逻辑；`echo.playback.getStatus` 读取宿主状态；`echo.ui.notify` 把结果显示给用户。

保存源文件后运行：

```sh
npm run check
npm run dev
```

预期结果：检查没有 blocker，dev 输出本地作者控制台地址。用浏览器打开终端给出的地址，尝试示例命令；这里使用模拟播放状态。关闭服务时在终端按 Ctrl+C。

`check` 会把 `src/plugin.js` 同步进 `content/community.echo`，更新清单和哈希。不要手改哈希，也不要同时把 SDK 项目的 `.echo` 文件当源代码编辑。

## 3. 在 ECHO 中看到结果

1. 打开 ECHO「创意工坊 → 开发预览」，选择 `my-first-plugin`，只需选一次。
2. 按客户端提示确认权限。本例只需要读取播放状态。若已在高级创作台打开项目，也可点击「本地试用」，直接保存并导入当前项目。
3. 有界面的插件会打开自己的界面；本例按 Ctrl+Shift+P 打开插件菜单，搜索项目名称或 `Hello ECHO`，运行功能。
4. 预期看到你写的中文提示。选择一首本地歌曲后再运行，对比另一种状态。

再次修改时：在 IDE 中保存 `src/plugin.js`、HTML、CSS 或 `content/` 资源，ECHO 会合并连续保存、校验临时副本并刷新当前插件，无需重新导入。入口脚本语法或清单校验失败时保留正在运行的版本，修正后再保存。新增权限或联网域名时点击「确认权限」；手动禁用插件后不会因保存而重新启用。停止时回到创意工坊点击「停止自动刷新」，关闭启动预览的窗口也会停止监听。项目文件保持只读，重载会重置插件界面内的临时状态。

开发预览目前用于 SDK `plugin-package` 项目。SDK 的 `npm run dev` 仍是模拟控制台；不启动开发预览时，仍可运行 `npm run check` 后通过「导入本地包」手动试用。发布前继续运行本地检查和真实功能验证。

## 4. 增加真正的功能

先从 SDK 目录查询，而不是猜方法名称：

```sh
npm run snippet
npm run guide -- types
```

例如要读曲库，先用 SDK 命令给项目加入 `library:read`，再使用 `echo.library` 的公开方法。功能标题和入口来自 `content/community.echo` 的 `manifest.contributes`；改变脚本里的注册标题不等于改变宿主菜单标题。

每次加功能都回答四件事：用户从哪里打开、需要什么权限、成功后看到什么、失败后怎样恢复。为用户收集参数可以用 command 的 `parameters`；要显示更复杂内容再添加 HTML 面板。

## 卡住时先检查这里

| 现象 | 下一步 |
| --- | --- |
| 找不到 node 或 npm | 安装 Node 20+，重新打开终端 |
| npm 找不到 package.json | 先进入生成的项目文件夹 |
| 提示权限不足 | 查看 API 要求，在清单声明对应权限；重新检查和导入 |
| 改了代码但 ECHO 没变化 | 外部修改后重新打开项目，点击本地试用；终端路径则运行 check 后重新导入 |
| 已启用但菜单没有功能 | 检查 contributes.commands 的 ID 与注册 ID 一致，并在功能管理里检查是否隐藏 |
| mock 成功而 ECHO 失败 | 检查宿主版本和功能可用性；模拟环境通过不能代替真实客户端试用 |

## 最后再发布

先确认本地功能可用，再点击创意工坊页面顶部的「上传插件」，选择当前项目文件夹或已打包的 ZIP，补齐封面、插件介绍与可见性，确认授权后发布。无需在 ECHO 中创建工程或编辑代码。

选择带 `src/` 的 SDK 项目时，ECHO 会把最新源文件同步到临时上传副本并更新包体哈希，原工程保持不变，无需额外压 ZIP。纯内容目录仍须先通过检查；添加或修改包体外的资源时仍运行 `npm run check` 更新清单。

更新时点击顶部「更新插件」，在「我的上传」找到作品，点击该作品的「更新插件」，选择新包并确认上传。介绍和可见性沿用已有作品，需要时展开「修改作品信息」；更新说明可选，作品 ID 保持不变。

同一发布窗口中重新选择同一插件的新包，会保留已经填写的介绍、可见性、更新说明与手动选择的封面；新包仍须重新勾选授权。切换插件、目标作品或 Steam 账号时不会沿用这些编辑。

本教程中的 SDK 命令和本地试用不会上传；只有你明确执行发布才上传到 Steam。
