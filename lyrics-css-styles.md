# 声明式歌词 CSS 样式（契约 v1）

Workshop `plugin-package` 可通过内层 manifest 的 `contributes.lyricsStyles` 贡献样式，直接进入 ECHO 原生「歌词样式」选择器。无需注册 JS API，也不需要权限。示例使用原创 CSS，不包含第三方实现。

```json
{
  "id": "org.example.lyrics",
  "name": "Example Lyrics",
  "version": "1.0.0",
  "apiVersion": 2,
  "permissions": [],
  "contributes": {
    "lyricsStyles": [{
      "id": "org.example.clean",
      "name": "Clean",
      "css": "styles/clean.css",
      "preview": "assets/clean.webp",
      "defaultVariables": { "lyrics-font-size": "42px", "lyrics-line-gap": "1.4em" }
    }]
  }
}
```

`css` 和可选 `preview` 相对包根目录，CSS 必须在 `.echo` 的 `files` 中；图片可按现有 SDK 流程放在已声明的包内 `assets/`。CSS 的 `url()` 相对 CSS 文件所在目录解析。只贡献 `lyricsStyles` 且没有权限的包可省略 `entry`，宿主不会创建脚本 iframe；已有 JS 插件也可以声明样式。外层 Workshop manifest、文件清单、校验和及授权声明仍按现有打包流程提供。

每包最多 8 个样式，每份 CSS 最多 32 KiB、256 条规则、4 层条件嵌套。ID 使用小写、带点的反向域名，例如 `org.example.clean`，最长 96 字符；示例 `folia.clean` 也可用。不同已启用插件声明相同 ID 时，两者均不装配并记录诊断。禁用、卸载、CSS 缺失或解析失败会移除样式，当前选择恢复内置默认样式；首次插件目录加载完成前不会清除持久化 ID。

稳定 DOM：`.lyrics-page[data-lyrics-style="org.example.clean"]`、`.lyrics-line`、`.lyrics-line.is-active`、`.lyrics-line.is-prev`、`.lyrics-line.is-next`、`.lyrics-original`、`.lyrics-translation`、`.lyrics-romanization`。prev/next 是当前行相邻的前后行；无当前行时不标记。罗马音类也包含用户选择显示的假名读音。该契约适用于贡献样式使用的原生文本歌词视图，不包含内置独立舞台、桌面歌词或替代整个歌词视图的 iframe。

支持的变量（`defaultVariables` 中省略 `--`）：`--lyrics-font-family`、`--lyrics-font-size`、`--lyrics-line-gap`、`--lyrics-line-color`、`--lyrics-active-color`、`--lyrics-translation-color`、`--lyrics-romanization-color`、`--lyrics-background`。默认值在选择该样式期间应用，不写入字体、颜色等用户设置。

```css
.lyrics-page { background: var(--lyrics-background); }
.lyrics-line { color: var(--lyrics-line-color); }
.lyrics-line.is-active { color: var(--lyrics-active-color); }
.lyrics-original { font-size: var(--lyrics-font-size); }
.lyrics-translation { color: var(--lyrics-translation-color); }
.lyrics-romanization { color: var(--lyrics-romanization-color); }
```

CSS 经原生 CSSOM 解析、规范化后置于宿主生成的 `@scope`，只匹配当前歌词页及子节点。贡献声明在该作用域内统一使用 important 优先级，避免依赖宿主内部选择器的权重；规则之间仍按 CSS 层叠顺序匹配。允许普通规则、`@media` 和 `@supports`；不支持 CSS 嵌套、转义、`@import`、`@font-face`、`@keyframes`、全局动画/anchor/view-transition 名称、外链、data URL、SVG、`image-set()`、`behavior`、`expression`。`url()` 只允许经过现有包校验的 PNG/JPEG/WebP/GIF；函数使用白名单，包括变量、常见颜色/数学/渐变/变换和过滤函数。不提供任意运行时注册接口。
