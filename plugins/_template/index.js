/**
 * Host 半边。宿主加载这个包时会调 apply(ctx)。
 *
 * 能做的事（按版本可能不同）：
 *   - 注册工具（ctx.tool / ctx.registerTool）
 *   - 起本地服务（http.createServer）
 *   - 读写自己那格数据（别越界去碰 worlds/）
 *
 * 这个模板故意是空的：先让 apply 能被调，再往里加东西。
 */
export function apply(ctx) {
  // 例：console.log('plugin-template loaded', typeof ctx);
}
