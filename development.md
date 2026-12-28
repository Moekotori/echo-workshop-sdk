# 在 ECHO 中预览源码修改

普通 SDK 插件在 ECHO 创意工坊点「开发预览」，选择项目并确认权限后，保存 `src/` 就会刷新。持续修改同一份工程，无需改版本或重新导入。

有独立构建脚本的工程，新增 `echo.workshop.development.json`：

```json
{
  "schemaVersion": 1,
  "build": ["node", "build.mjs", "--development"],
  "contentDirectory": "content",
  "watch": ["authoring", "src/page.html", "src/page.css", "build.mjs"]
}
```

`build` 是作者在终端执行的命令及参数，不经过 shell。构建脚本自行支持 `--development` 并跳过 ZIP；生成的 `content` 仍需包含完整外层清单及插件包。`watch` 是项目内真实源码文件或目录，最多 16 项，不要监听构建输出。

在项目 `package.json` 添加 `"dev": "node ./.echo-sdk/bin/echo-workshop-dev.mjs ."`。运行 `npm run dev`，首次成功后在 ECHO「开发预览」选择这个工程一次。随后保存源码即可自动构建、校验和刷新。ECHO 直接使用完整构建包，不再用 `src/` 替换其中的文件。

构建失败保留上次成功预览；Ctrl+C 停止构建监听。`.echo-development/` 和 `.echo-workshop-development-ready.json` 是工具管理的本机构建缓存，加入 `.gitignore`；只保留最近两份成功快照，重新启动时清理已退休的快照。权限或域名变化仍通过 ECHO 原有确认流程。准备发布时再执行正常构建与上传。
