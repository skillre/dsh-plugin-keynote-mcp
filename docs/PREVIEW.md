# 预览图画板（可选）

详情页的预览图是 `docs/preview.svg` / `docs/preview.zh.svg`，它们**本身就是权威产物**：
直接手写或由设计工具导出都可以，DSH 渲染的是文件内容，不关心它从哪里来。

本文件只在**你选择用飞书画板当编辑源**时才需要填。填了之后，
`node scripts/preview.mjs push|pull` 才能在本地 SVG 与画板之间往返：

| 语言 | 文档 | 画板 token |
|---|---|---|
| `en` | （待填：飞书文档 URL） | （待填：whiteboard token） |
| `zh` | （待填：飞书文档 URL） | （待填：whiteboard token） |

## 操作

```sh
# 把本地 SVG 推上画板（整板重建）
node scripts/preview.mjs push --lang zh

# 从画板导出 SVG 覆盖本地文件（会重新裁切到 640x300 横幅）
node scripts/preview.mjs pull --lang zh

# 离线校验（npm run check 会自动调用）
node scripts/preview.mjs check
```

## 注意

- 本文件**不进 npm 包**（`package.json#files` 里有 `!docs/PREVIEW.md`），
  所以飞书内部链接和 token 不会随发布物外泄。
- 一个语言一个画板；改图流程是「画板改 → `pull` → 提交 SVG」或「本地改 → `push`」。
- 不用画板时把本文件留在仓库里即可，`check` 只会提示表格未填。
