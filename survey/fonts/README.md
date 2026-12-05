# fonts/ — 自托管字体

这四个 `woff2` 是网页字体，**不是**系统字体。放在这里是为了让页面在
`file://` 双击打开、以及完全离线的情况下，字体依然生效（走 CDN 就做不到这两点）。

## 内容

| 文件 | 字重 | 大小 | 字形范围 |
|---|---|---|---|
| `manrope-400.woff2` | 400 regular | ~14 KB | 仅拉丁 |
| `manrope-500.woff2` | 500 medium | ~14 KB | 仅拉丁 |
| `manrope-700.woff2` | 700 bold | ~14 KB | 仅拉丁 |
| `manrope-800.woff2` | 800 extrabold | ~14 KB | 仅拉丁 |

合计约 55 KB。

**只含拉丁字形**，所以中文不会走这个字体 —— 中文由 `--sans` 里的回退链承担
（`Microsoft YaHei` / `PingFang SC` / `Noto Sans SC` …）。这样做是有意的：
一个包含中文字形的 `woff2` 通常要几 MB，为了几个拉丁字母不值得。

## 来源与许可

- 字体：[Manrope](https://github.com/googlefonts/manrope)
- 许可：SIL Open Font License 1.1，全文见同目录 [`OFL.txt`](./OFL.txt)
- 版权：Copyright 2018 The Manrope Project Authors
- 取自参考站 `https://ti.u5tc.cn/` 的 `/assets/`（那边的构建产物），
  文件名里的哈希已去掉，改成固定名字，避免以后重新下载时又要改 HTML。

OFL-1.1 允许再分发与嵌入，条件是保留许可证与版权声明 —— 所以 `OFL.txt`
必须跟着这些字体文件一起留在仓库里，不要删。

## 怎么改字体

1. 换字体文件：把新的 `woff2` 放进本目录，文件名保持 `manrope-<字重>.woff2`。
2. 换字体家族或字重：要同时改**五个**页面 `<style>` 里的 `@font-face` 声明
   和 `--sans` 变量（本项目没有共享样式表，每页各写一份）。
   `index.html` 的 `@font-face` 块最好当作模板，其余四页应与它一致。
3. 改完跑 `node scripts/verify-render.mjs`：其中有一条断言要求 404 页也
   自托管字体且在字体栈首位，漏改会直接失败。
