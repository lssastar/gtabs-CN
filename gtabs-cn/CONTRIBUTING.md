# 开发与发布 / Contributing

本项目使用原生 ES 模块。进入含本文件的目录，使用 Node.js 20+ 和 Python 3.10+。不需要安装 npm 依赖。Fork 布局下，先进入 `gtabs-cn/`。

| 命令 | 作用 |
| --- | --- |
| `node tests/check.mjs` | 离线模拟测试，覆盖 API 请求、筛选、分组校验、撤销 |
| `node scripts/preview.mjs` | 本机演示，填写 `demo`，无需真实密钥 |
| `node scripts/build.mjs` | 从 src 重建 dist，开发时也可直接加载 src |
| `python scripts/package.py` | 从源码白名单生成 gtabs-cn.zip 及 SHA-256 文件，校验版本和 MIT 声明 |

## 修改与测试

- 服务商设置和候选筛选在 `src/rules.js`，网络请求在 `src/llm.js`，分组提示与返回校验在 `src/grouper.js`。
- 侧栏在 `src/panel.*`，后台提醒在 `src/worker.js`，分组和撤销在 `src/layout.js`。测试替身在 `tests/mock.mjs`。
- 使用合成数据。提交前检查差异、许可证和权限。修改数据处理行为时同步更新 README 和 PRIVACY.md。

## 发布核对

1. 同步 package.json 和 src/manifest.json 的版本，更新 CHANGELOG.md。运行离线测试及打包。
2. 在干净 Chrome 配置中解压并加载发行包。用非敏感网页实测真实模型、网站权限拒绝、跨窗口选择和撤销。确认阈值不触发请求，关闭片段时服务商只接收标题、域名和临时编号。
3. 在自己的仓库启用 Actions 后，推送与版本对应的标签（例如 `cn-v0.6.0`）会创建 GitHub Release **草稿**。普通推送不会创建发行版。检查附件和说明后再手动公开。

Use synthetic data only. Run the commands above from this directory. Update both version files and the changelog before tagging. The release workflow checks the tag and creates a draft with a ZIP and SHA-256 checksum. Verify the unpacked extension in Chrome before publishing. Keep the original MIT license in both the repository and the extension.
