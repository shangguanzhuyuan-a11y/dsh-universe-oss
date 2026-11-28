# 总览：结构 / 模块 / 联动

![模块](modules.svg)

## 一、总结构

三层，别混：

```
宿主内     插件：un-mind / world-core / un-body / zone-relay / worldview
宿主外     服务：chat / body / body.exe / 面板组
最底层     数据：worlds/ · membridge/ · conversations/ · archive.sqlite（全在仓外）
```

插件碰数据（只碰自己那格），服务走本地口，手机只走桥。

## 二、模块细化

| 模块 | 职责 | 输入 | 输出 | 依赖 | 挂了会怎样 |
|---|---|---|---|---|---|
| un-mind | 投影、记忆、心情、唤醒、刻刀 | conversations、archive | mood / wake / self / memory | 宿主、文件 | 不记心情、不主动开口；对话照常 |
| world-core | 把人设注进提示词 | persona.md | 提示词前缀 | 文件 | 人设不生效，只剩默认预设 |
| un-body | 身体 json → 此刻一行 | body/*.json | 提示词、body_now | body 引擎 | 提示词里没有身体状态 |
| zone-relay | 动作单 → 回执 | 动作单文件 | 回执 | 文件 | 中继断，别的照常 |
| worldview | 只读设定，列/读一节 | 设定文件 | 工具结果 | 文件 | 查设定查不到 |
| chat（小聊） | 三间房投话、回读 | 会话档、life.json | 房间表、状态 | 宿主 schedule | 手机没得聊，网页照常 |
| body 引擎 | 生理值 / 周期，算此刻 | body json | 状态 json、此刻一行 | 无 | 身体不动，人设照常 |
| body.exe | 浮球 / 壳页 / 托盘，管 5 口 + 桥 | 服务 | 状态 | 无 | 桌面入口没了，口还在 |
| phone-remote | 转发宿主口、鉴权 | 宿主 | 手机可访问 | 桥 | 手机连不上，换 tailnet 直连 |
| 面板组 | 工作台 / 归档 / 花费 / 状态 | 档案、账 | 页面数据 | 无 | 只是看不见，不影响对话 |
| 定时 | 23:00 摘 / 23:05 日记 / 23:20 认识 | conversations | 日记、events、页 | 宿主定时 | 那天没记，不补 |

## 三、联动（四条）

![联动](flows.svg)

### A. 一句话怎么变成下一轮的记忆

1. 她说一句 → 落 `conversations/<日期>.jsonl`（逐字）。
2. 投影每 90 秒把新行喂进 `archive.records`。
3. 23:00 digest 把当天值得记的摘成 `events.jsonl`：重要度 + 当时十二维。
4. 下一轮 recall 按相关性 + 衰减取 top N，命中写温度。
5. 拼进提示词（人设 → 身体 → 记忆 → 最近对话）。

### B. 记忆取用（每轮）

触发：这一轮要开口。
- recall 查档案 → 打分 = 相关性 × 遗忘权重（重要度拉长半衰期）→ 有心情就加共振 → top N。
- 命中写 `recall-hits.jsonl`（下次复习更优先）。
- 取不到就空着，不硬凑。

### C. 夜里三班

1. 23:00 摘事件：当天对话 → events（没料就写「今日无」）。
2. 23:05 写日记：人 / 生活 / 活 三段；她自己的本子另写一本。
3. 23:20 改认识页：旧句标 `止`（supersedes），不删。

### D. 开机

1. 启动文件夹快捷方式 → `自启.cmd`（全 ASCII，CRLF）。
2. → `startup.js` → `管家 up`。
3. 管家起 chat / body / 桥，记日志、看状态页。

## 四、骨架里已经有的

- 总图、模块表、五条联动：本文件 + 三张 SVG。
- 已搬进骨架的插件：world-core、worldview（脱敏版）。
- 接口：embedding 只留插口（`lib/embed.mjs`），有效标记进 schema（`docs/MEMORY-SCHEMA.md`）。
- 没搬：un-mind / zone-relay / chat / 抓取——私人路径和运营数据太多，只给结构。
