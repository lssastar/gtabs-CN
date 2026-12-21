# 隐私说明 · Privacy notice

## 何时读取数据

扩展在后台查询窗口中的标签信息以更新图标数字，并记录新标签的创建时间。此过程在本机完成。侧栏展示候选网页，只有你点击「生成分组建议」后才会把所选数据交给模型。「测试连接」会单独发送一条要求回复 OK 的消息。

- **默认输入**包括所选页的标题、域名和临时编号。扩展不会把完整网址路径或查询参数作为单独字段发送。标题本身仍可能包含网址、姓名或内部信息。
- **可选片段**包括描述、一级和二级标题及正文段落，每页最多 700 个字符。网页读取受浏览器权限和页面状态限制。启用时申请 HTTP 和 HTTPS 网站访问权。关闭后不再提取，已授予的权限可在 Chrome 扩展详情中管理。
- **发送前排除**可通过域名排除列表或候选页勾选完成。收到建议后取消勾选无法撤回先前的请求。

## 存储、服务商与清除

API Key 和一套设置保存在 `chrome.storage.local`，扩展不会同步它们。此存储并非加密保险库。可在设置中清除密钥。点击测试或整理时，扩展直接连接配置的提供商。远程服务商按各自条款处理输入。请只配置可信接口。选择本机 Ollama 时请核对地址及模型的实际运行位置。

创建时间、标签 ID、分组 ID 和撤销顺序使用 `chrome.storage.session`。浏览器会话结束后失效。扩展不运营代理、分析服务或云端历史库。卸载扩展会移除其本地存储，不能删除服务商已收到的数据。

## 权限

| 权限 | 用途 |
| --- | --- |
| tabs、tabGroups | 统计候选页，读取标题和网址，确认后创建分组，撤销时恢复顺序 |
| storage | 保存设置、密钥以及临时撤销信息 |
| sidePanel | 展示设置和预览 |
| scripting | 在启用网页片段时读取所选网页内容 |
| 可选网站权限 | 请求所配置的服务域名，或在启用片段时请求 HTTP(S) 网站访问 |

## English

The background worker reads tab metadata locally for the badge and records creation times. It does not call a model automatically. Generating suggestions sends selected titles, hostnames and temporary numbers to your chosen provider. A connection test sends a short request for an OK response. Full URL paths and query strings are omitted as separate fields, but titles or optional excerpts may contain sensitive details. Exclude sensitive pages before generating suggestions.

Optional snippets require HTTP(S) site access. The extractor reads descriptions, headings and paragraph text, up to 700 characters per page. Turning this feature off stops extraction. Previously granted access can be managed in Chrome. The extension uses tabs and tabGroups for grouping and undo, sidePanel for its UI, scripting for snippets and storage for preferences and session state.

The key and settings live in local extension storage without synchronization. This storage is not an encrypted vault. Clear the key in settings. The browser session retains tab creation times, IDs and the last undo state per window. There is no project-operated proxy or analytics service. Data goes directly to the configured provider, whose terms and retention policy apply. Removing the extension clears its local data but cannot recall previous requests.
