# 记忆条目格式（含有效标记）

一行一条 JSON（`examples/memory.jsonl` 是样子）。字段：

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 稳定 id，改口后旧条也留着 |
| `at` | 是 | 发生时间（ISO） |
| `text` | 是 | 一句自足的话 |
| `importance` | 否 | 0–100，决定遗忘曲线拉多长 |
| `mood` | 否 | 当时的维度快照（十二维或更少） |
| `recallCount` | 否 | 被取用过几次（复习温度） |
| `validFrom` | 是 | 从哪天起算数（YYYY-MM-DD） |
| `validTo` | 否 | 到哪天为止；**空 = 还有效** |
| `supersedes` | 否 | 这条是改口：填被它取代的旧条 id |
| `kind` | 否 | `event` / `semantic` |

## 两条规则

1. **有效过滤**：`validTo` 为空（或晚于现在）才算有效。检索默认只取有效的（`includeInvalid: true` 才全取）。
2. **改口不删**：

```json
{"id":"mem_A1","text":"她喜欢先把房间收拾干净","validTo":"2026-11-22", ...}
{"id":"mem_A3","text":"她改名了：从现在起叫「阿岚」","supersedes":"mem_A1","validTo":null, ...}
```

旧条填 `validTo`，新条填 `supersedes`——两条都留着，能查「以前怎么想」。

## 兼容旧数据

没有 `validFrom/validTo` 的条目，解析时按 `validTo: null` 处理，等于「一直有效」。不用批量迁移。

## 迁移到 md

`worlds/*/memory/记忆.md` 现在是 `- [id] 时间｜类型｜标签｜正文`。要加有效字段，两种写法：
- 行尾加 `｜止：YYYY-MM-DD`（旧格式兼容，解析出 `validTo`）；
- 或新增一列 `起｜止`（要改解析器，一行正则）。

改之前先备份；解析器同时认新旧两种，才不会把老条目读丢。
