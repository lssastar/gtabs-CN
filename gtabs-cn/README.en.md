# gTabs-CN

[简体中文](README.md) · [Privacy](PRIVACY.md) · [Development](CONTRIBUTING.md)

Group Chrome tabs by task when you choose. Review suggestions in a Simplified Chinese side panel, rename groups, change colors and deselect pages before applying native Chrome tab groups. This is an unofficial adaptation of [gTabs](https://github.com/vaddisrinivas/gtabs).

![Illustrated example of the selection and review steps using simulated pages](docs/preview.svg)

## Install

Use Chrome 120+ on desktop. Enable Developer mode on `chrome://extensions/` and select **Load unpacked**. Choose the project's `src/` directory or extract the release asset `gtabs-cn.zip` and select the directory containing `manifest.json`. Pin the extension and open its side panel.

1. Choose a provider under **模型与设置**. Test the connection and save. A test sends a short message and may incur a charge.
2. Click **刷新** and deselect sensitive pages **before** choosing **生成分组建议**. Select at least two pages.
3. Review, edit and choose **确认分组**. Changing selections here affects movement only. The provider has already received the selected input.

DeepSeek defaults to `deepseek-flash`. An OpenAI-compatible service must support non-streaming Chat Completions. Enter its HTTPS base URL including any version path, model ID and Bearer key. The extension accepts a full chat completions URL as well. For Ollama, use a locally installed model and the default `http://localhost:11434/v1`. Chrome's built-in AI requires an available Prompt API, compatible hardware and model support.

## Defaults and limitations

The badge counts eligible ungrouped pages at 30 or above. Reaching that number never starts a model call. Five recently created pages are protected. When creation data is missing, the extension uses the rightmost tabs as an estimate. Pinned, grouped, excluded and non-web pages are skipped. Incognito is disabled.

Each window has one session-only undo record. Closed tabs cannot be recovered. Later manual changes may affect order restoration. Optional snippets add up to 700 characters per page. Read the [privacy notice](PRIVACY.md) before enabling this feature.

Run `node scripts/preview.mjs` to explore a simulated session with the dummy value `demo`. Never enter real credentials in the demo. See [CONTRIBUTING.md](CONTRIBUTING.md) for testing and packaging.

## Attribution

Adapted from [gTabs at b6cf1b3](https://github.com/vaddisrinivas/gtabs/commit/b6cf1b312ba0aefcc9cb150453aa568bcfc1b033) by Srinivas Vaddi and contributors under the [MIT License](LICENSE). This edition reuses icons, extraction, provider, batching and parsing code. It omits scheduled grouping, routing, workspaces and preference learning.
