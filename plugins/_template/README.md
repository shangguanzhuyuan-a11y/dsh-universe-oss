# 插件模板

复制整个 `_template/` 改名就能起一个新插件：

1. 改 `package.json` 的 `name`（`@local/<你的名字>`）和 `description`。
2. 改 `cordis.patch.yml` 里的 `id` / `name`。
3. host 逻辑写 `index.js` 的 `apply(ctx)`。页面逻辑这一版不做，以后再说。
4. 根目录 `node tools/sync.mjs --profile <你的 profile>` 挂上去，重启宿主。

## 两个坑

- **一个包一个插件行**：几个插件合成一个包会抢同一份 `dsh.client` manifest，界面那半边只活一个。
  所以一个仓库多个包，运行期还是一条一条挂。
- **版本**：`dsh.bundle.patch` 和 `dsh.client` 的字段名跟 DSH 版本走；换大版本先对一遍官方插件示例。

`client.js` 那半边依赖宿主的 slot / 主题 API，各版本不一样，这里只留说明，不写死调用。
