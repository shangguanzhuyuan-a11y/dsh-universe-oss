# 模块

这张讲「有哪几块、各在哪、吃什么、吐什么」。数据层一律在仓外。

![模块图](modules.svg)

## 清单

| 模块 | 跑在哪 | 干什么 | 读 | 写 | 口 / 表 |
|---|---|---|---|---|---|
| un-mind（dsh-membridge） | DSH 进程内插件 | 档案投影、记忆、心情、唤醒、刻刀、desk、recall、heart | conversations、archive | mood / wake / self / memory | 档案表、`mood-log.jsonl` |
| world-core | 插件 | 把 persona 注进提示词；work 不注入 | `worlds/<w>/基础/persona.md` | 提示词 | — |
| un-body | 插件 | 身体 json 压成【身体·此刻】；给 `body_now` | `worlds/<w>/body/*.json` | 提示词、工具结果 | — |
| zone-relay | 插件 | 三区中继：动作单 → 回执 | 动作单 | 回执 | — |
| worldview | 插件 | 只读世界观文件，列目录、读一节 | `worlds/life/色情/世界观*` | 工具结果 | — |
| qing-*（客户端） | 页面 | 面板 / raw / 代办 / 矩阵 / 桌宠 / 侧栏 | 宿主 API | — | — |
| chat（小聊） | 独立 node | 三间房投话、回读；只投家会话 | 会话档、`life.json` | 房间表、状态 | 47801 |
| body 引擎 | 独立 node | 生理值 / 周期，JSON 接口 | body json | 状态 json | 47720 |
| body.exe 壳 | 独立 exe | 浮球 / 房间 / 控制页 / 托盘，管 5 口 + 4 桥 | 服务、状态 | — | 47750 等 |
| 面板组 | 独立 node | 工作台 / 归档 / 花费 / md / 状态 / 三视 | 档案、账 | — | 47701 / 47706 / 47707 / 47708 / 47709 / 47790 |
| 定时 | DSH 定时 | 23:00 摘记忆、23:05 日记、23:20 认页、每日风格 | conversations | 日记、events、今日风格 | — |

## 三条边

1. **插件 ↔ 数据**：只读自己的世界；写只写自己那格（mood / wake / self）。
2. **独立进程 ↔ 数据**：通过本地口读，不直接碰 worlds/ 里的正文。

（手机桥这一版不做。）

## 开源时怎么拆

| 层 | 入仓 | 备注 |
|---|---|---|
| 插件（un-mind / world-core / un-body / zone-relay / worldview） | 可 | 脱敏：路径、默认世界名 |
| 服务（chat / body / 面板） | 可 | 只放代码，数据目录靠环境变量 |
| 桌面壳 body.exe | 可 | C#，不依赖第三方 |
| 客户端 qing-* | 暂不 | 前端，先不写 |
| worlds/ · membridge · archive | 不进 | 数据层 |
| 抓取脚本（B站/抖音/QQ） | 不进 | 平台风控跟着代码走 |
