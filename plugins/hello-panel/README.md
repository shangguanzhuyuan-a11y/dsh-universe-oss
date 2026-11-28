# hello-panel

最小插件壳，只有 host 半边。挂上去之后在宿主里能看到这一行插件，但没有界面。

用途：确认两件事。

1. `package.json` 的 `dsh.bundle.patch` 能被读。
2. `cordis.patch.yml` 能被宿主插进配置、`apply(ctx)` 能被调（看宿主日志）。

界面那半边这一版不做；以后单独加。
