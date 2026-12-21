# gtabs-CN

**标签页多了，再让 AI 帮你整理。** 平时按自己的习惯打开网页。需要整理时，选择想归类的标签页，预览 AI 给出的中文分组，确认后再应用到 Chrome 标签栏。

基于 [原版 gTabs](https://github.com/vaddisrinivas/gtabs) 开发的非官方中文扩展，支持 DeepSeek、第三方 OpenAI 兼容接口、Ollama 和 Chrome 本地 AI。

感谢原作者 Srinivas Vaddi 及所有贡献者的开源贡献。

[下载中文版源码 ZIP](https://github.com/lssastar/gtabs-CN/archive/refs/heads/cn.zip) · [安装与使用](#安装与使用) · [隐私说明](gtabs-cn/PRIVACY.md) · [更新记录](gtabs-cn/CHANGELOG.md) · [English](gtabs-cn/README.en.md)

![分组流程示意：16 个标签页中保留最近打开的 5 页，跳过 3 页，为其余 8 页生成可编辑的分组建议](gtabs-cn/docs/preview.svg)

## 它会怎样整理标签页？

比如你同时在 GitHub、技术博客和文档网站查资料，扩展可以把相关页面归到「浏览器扩展开发」和「中文语义检索」等任务下。同一网站的页面也可以分到不同组。

| 你的操作 | 扩展的行为 |
| --- | --- |
| 继续打开网页 | 保留最近新开的 5 个符合条件的页面，数量可调。缺少创建记录时，按标签栏右侧优先估算 |
| 标签页越开越多 | 符合条件的未分组网页达到 30 页时，图标显示数量。可以调整阈值或关闭提醒。不会自动移动标签或调用模型 |
| 点击「生成分组建议」 | 只分析当前窗口中选中的网页，跳过固定页、已分组页、排除的域名和浏览器内部页 |
| 检查预览 | 可以修改组名、选择颜色、取消勾选单页或整组 |
| 点击「确认分组」 | 创建 Chrome 原生标签组。当前浏览器会话内，每个窗口可撤销最近一次分组，尽量恢复原顺序 |

## 安装与使用

适用于桌面版 Chrome 120 及以上，无需编译。

1. [下载本仓库的 cn 分支](https://github.com/lssastar/gtabs-CN/archive/refs/heads/cn.zip)，将 ZIP 解压到准备长期保留的位置。
2. 在 Chrome 地址栏输入 `chrome://extensions/`，开启右上角的「开发者模式」。
3. 点击「加载已解压的扩展程序」。进入解压后的仓库目录，再依次打开 **`gtabs-cn` → `src`**，选中这个 `src` 文件夹。
4. 在扩展菜单里固定 **gTabs 中文版 · 按需整理**。点击图标打开侧栏，进入「模型与设置」，选择服务，测试连接并保存。
5. 点击「刷新」，展开「查看并选择待整理的标签页」。选好至少两个网页后，点击「生成分组建议」，检查结果再点「确认分组」。

> **选对目录**　中文版的清单文件在 [gtabs-cn/src/manifest.json](gtabs-cn/src/manifest.json)。仓库根目录的 `manifest.json` 和 `src/` 属于上游原版。如果看到英文界面，请检查加载路径。

## 模型设置

| 服务 | 怎么填 |
| --- | --- |
| [DeepSeek 官方](https://api-docs.deepseek.com/zh-cn/) | 填写自己的 API Key。默认模型为 `deepseek-flash`，也可改为账号支持的模型 |
| 第三方 OpenAI 兼容接口 | 填写服务商提供的 HTTPS 地址、模型 ID 和对应密钥。地址示例为 `https://example.com/v1` |
| Ollama | 默认地址为 `http://localhost:11434/v1`，填写本机已安装的模型名 |
| Chrome 本地 AI | 无需密钥。可用性取决于设备、Chrome 版本、语言及本地模型支持情况 |

第三方服务需支持非流式 Chat Completions 和 Bearer 认证。地址可以包含完整的 `/chat/completions` 路径。如果服务商要求 `/v1`，请在地址里写明。测试连接只发送一条简短消息，服务商可能计费。

## 隐私与数据

- **生成建议前先排除敏感页面。** 默认发送所选网页的标题、域名和临时编号。可在设置里排除域名及其子域名，也可以在候选列表里取消勾选。到了预览阶段再取消勾选，只会阻止移动该页。
- 「读取网页片段辅助分类」默认关闭。启用后需要网站访问权限，每页最多附带 700 个字符的描述、小标题或正文片段。选择远程模型时，提供商会收到这些内容。
- API Key 保存在本机扩展存储中，不随 Chrome 同步。请勿在代码、公开讨论或截图里放入真实密钥。详见[隐私说明](gtabs-cn/PRIVACY.md)。

## 开发与许可

在仓库根目录运行 `node gtabs-cn/scripts/preview.mjs`，可用模拟数据体验侧栏。演示时填写 `demo` 即可。测试、打包和发布步骤见[开发指南](gtabs-cn/CONTRIBUTING.md)。

感谢 Srinivas Vaddi 和 [vaddisrinivas/gtabs](https://github.com/vaddisrinivas/gtabs) 的贡献者。中文版沿用 [MIT 许可证](gtabs-cn/LICENSE)，复用了原版的图标、网页片段提取、模型调用和分组校验逻辑。中文侧栏、按需提醒、最近标签保护和撤销流程由本分支独立维护。
