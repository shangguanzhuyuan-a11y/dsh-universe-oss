# 插件

每个子目录是一个包，运行期一条插件行。

- `_template/`：空白模板，复制改名。
- `hello-panel/`：最小壳，证明「能挂上去」，不绑界面。

## 一条线

```
plugins/<包>/
  package.json       name=@local/<名字>；dsh.bundle.patch 指 cordis.patch.yml
  cordis.patch.yml   往宿主配置里插一行
  index.js           host 半边：apply(ctx)
```

这一版只做 host 半边；页面那半边（client.js / dsh.client）等界面另说。

## 版本

插件字段名跟 DSH 版本走。换版本先对照官方示例，再改这里的 `dsh` 段。

## 已搬的

- `world-core`：按会话所在世界注入 persona（`deployment:persona-prefix`）。默认 `worlds: ''`，不注入任何世界，要注入自己填。
- `worldview`：只读设定文件。默认 `worlds: 'demo'`、`dir: '设定'`，改配置指到自己的世界。
- `hello-panel` / `_template`：壳和模板。

## 没搬的（只给结构）

`un-mind`（记忆 / 唤醒 / 投影）、`zone-relay`、`chat`、抓取脚本：私人路径和运营数据太多，整包搬等于把使用习惯带出去。
它们的分层与流程写在 `docs/MECHANISMS.md` 和 `docs/MODULES.md`，接入点（向量、valid 标记）在 `docs/EMBEDDING.md` 和 `docs/MEMORY-SCHEMA.md`。
