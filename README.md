# dsh-universe-oss · 骨架

一个人的「陪伴 agent」工程的最小参考。**只到后端**：没有前端、没有美化、没有手机端；
也不含任何私人数据（角色、日记、聊天档、身体数据、登录态都没有）。

## 这一版有什么

- 一份状态文件 + 一个只读 JSON 口（demo）。
- 插件挂载路径（plugins → profile 的 junction）。
- 自检（禁词 / 盘符绝对路径 / 坏 JSON，带 --canary）。
- 架构与边界两份文档。

## 30 分钟路线

1. Node 22+，`node -v` 确认。
2. `node demo/server.mjs`
3. 另开一个口：`curl http://127.0.0.1:47899/state`、`curl http://127.0.0.1:47899/health`，看到 JSON 就算跑通。
4. 挂进 DSH：`node tools/sync.mjs --dry` 先看要挂什么，再去掉 `--dry`（默认找 `~/.dsh/profiles/desktop`）。
5. 读 `docs/ARCHITECTURE.md`，照着 `plugins/_template/` 起第一个插件。

## 目录

```
dsh-universe-oss/
├── README.md            这一份
├── LICENSE              MIT
├── package.json         零依赖
├── config/example.json  配置模板（占位，不含真路径）
├── data/                运行期数据（.gitignore，别提交）
├── examples/memory.jsonl 假记忆（可提交；格式见 MEMORY-SCHEMA）
├── lib/
│   ├── search.mjs       BM25 + 可选向量融合（默认纯字面）
│   └── embed.mjs        向量接口（默认 null，不接任何服务）
├── demo/
│   ├── server.mjs       47899，只给 JSON
│   └── state.example.json
├── docs/
│   ├── OVERVIEW.md      总览：结构 / 模块表 / 五条联动
│   ├── flows.svg        联动图（五条线）
│   ├── ARCHITECTURE.md  分层与数据流
│   ├── architecture.svg 结构图（主循环 + 数据边界）
│   ├── MODULES.md       模块清单（谁在哪、吃什么、吐什么）
│   ├── MECHANISMS.md    记忆机制（怎么记、怎么忘）
│   ├── memory.svg       记忆图（四层 + 遗忘曲线）
│   ├── PERSON.md        人设 / 人格 / 身体 / 记忆
│   ├── person.svg       人图（四块 + 提示词拼装）
│   ├── MEMORY-SCHEMA.md 记忆条目格式（含 validFrom/validTo）
│   ├── EMBEDDING.md     向量接口（怎么接、隐私边界）
│   └── BOUNDARY.md      什么绝不进仓
├── plugins/
│   ├── _template/       起新插件用（只有 host 半边）
│   ├── hello-panel/     最小 DSH 插件壳（只有 host 半边）
│   ├── world-core/      人设注入（默认不注入任何世界）
│   └── worldview/       只读设定文件（默认 demo / 设定）
└── tools/
    ├── sync.mjs         把 plugins/* 以 junction 挂进 profile
    ├── search.mjs       检索 CLI（BM25；--embed 走接口）
    └── check.mjs        自检（带 --canary）
```

## 数据不入库

仓库只放代码与文档。所有数据——状态、档案、日记、聊天、登录态——都在仓外（`data/` 或你自己的世界目录），由 `.gitignore` 挡住。
发版前用 `git status --ignored` 看一眼，别让 `data/` 混进暂存区。

## 刻意不做什么

- **前端、美化、手机端：不做。** 界面以后单独说，这一版只到「状态文件 + JSON 口 + 插件挂载」。
- 角色设定、日记、聊天档、身体数据、登录态：不进仓。
- 抓取工具（B 站 / 抖音 / QQ）：不进仓，平台风控跟着代码走。
- 第三方内容：不进仓（见 `docs/BOUNDARY.md`）。

## 致谢

我只是一个有点想法的普通人。这套东西能跑起来，是靠各位大佬开源的代码，谢谢。

参考过、学过做法的项目：

- [Generative Agents](https://github.com/joonspk-research/generative_agents) —— recency / importance / relevance 三件套，和 reflection
- [mem0](https://github.com/mem0ai/mem0) —— 事实抽取与 ADD / UPDATE / DELETE 的 reconcile；后改成只累积
- [Letta（MemGPT）](https://github.com/letta-ai/letta) —— memory blocks + 归档的分层
- [Zep / Graphiti](https://github.com/getzep/graphiti) —— 带 valid_from / valid_to 的时序边
- [memorizz](https://github.com/richmondalake/memorizz) —— 遗忘公式的对照实现
- [Memoria](https://zenodo.org/records/22046342) —— 编码 / 巩固 / 遗忘的认知管线
- [DSH（DeepSeek Harness）](https://github.com/deepseek-ai) —— 宿主本体；插件 API 全是照它写的

全部代码是用 DSH 写的。写得不好的地方，别骂，告诉我，我修。

前端和美化也是 DSH 自己写的，水平有限；这台电脑也不太好，跑不动更花的东西。如果有人愿意接手前端 / 美化，欢迎在 issue 里联系我。
