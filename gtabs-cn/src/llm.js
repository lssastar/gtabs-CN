// Adapted from gTabs by Srinivas Vaddi (MIT). See LICENSE.
const LLM_TIMEOUT_MS = 75000;
function estimateTokens(text) {
    return Math.ceil(text.length / 4);
}
function normalizeBaseUrl(baseUrl) {
    return baseUrl.replace(/\/+$/, '');
}
async function fetchWithTimeout(url, init, timeoutMs = LLM_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            ...init,
            redirect: 'error',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: controller.signal
        });
        return res;
    } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
            throw new Error("连接超时，请检查网络或更换模型。");
        }
        throw new Error("连接失败，请检查接口网址、网络及网站访问权限。");
    } finally{
        clearTimeout(timer);
    }
}
export function isChromeAIAvailable() {
    return typeof globalThis.LanguageModel !== 'undefined';
}
async function completeChromeAI(messages) {
    const LM = globalThis.LanguageModel;
    if (!LM) throw new Error("当前 Chrome 未提供本地 AI，请选择其他模型。");
    const systemPrompt = messages.filter((m)=>m.role === 'system').map((m)=>m.content).join('\n');
    const userContent = messages.filter((m)=>m.role !== 'system').map((m)=>m.content).join('\n');
    const session = await LM.create(systemPrompt ? {
        initialPrompts: [
            {
                role: "system",
                content: systemPrompt
            }
        ]
    } : {});
    try {
        const content = await session.prompt(userContent);
        return {
            content,
            inputTokens: estimateTokens(systemPrompt + userContent),
            outputTokens: estimateTokens(content)
        };
    } finally{
        session.destroy();
    }
}
async function completeOpenAI(config, messages) {
    const headers = {
        'Content-Type': 'application/json'
    };
    const apiKey = config.apiKey.trim();
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const inputText = messages.map((m)=>m.content).join('');
    const res = await fetchWithTimeout(`${normalizeBaseUrl(config.baseUrl)}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            model: config.model,
            messages,
            stream: false,
            ...config.provider === "deepseek" ? {
                thinking: {
                    type: "disabled"
                }
            } : {}
        })
    });
    if (!res.ok) throw new Error("HTTP " + res.status + " · " + (({
        401: "请检查密钥。",
        402: "请检查账户余额。",
        403: "接口拒绝访问。",
        404: "请确认接口路径和模型名称。",
        429: "请求过于频繁，请稍后重试。"
    })[res.status] || "请检查接口地址、模型及请求额度。"));
    const data = await res.json();
    const choice = data.choices?.[0];
    if (typeof choice?.message?.content !== 'string' || !choice.message.content.trim()) throw new Error('模型未返回消息内容。请检查 Chat Completions 兼容性。');
    const content = choice.message.content;
    return {
        content,
        inputTokens: data.usage?.prompt_tokens ?? estimateTokens(inputText),
        outputTokens: data.usage?.completion_tokens ?? estimateTokens(content)
    };
}
function isChromeAI(config) {
    return !config.baseUrl && config.model === 'gemini-nano';
}
export async function complete(config, messages) {
    const result = await completeWithUsage(config, messages);
    return result.content;
}
export async function completeWithUsage(config, messages) {
    if (isChromeAI(config)) return completeChromeAI(messages);
    return completeOpenAI(config, messages);
}
export async function testConnection(config) {
    const result = await completeWithUsage(config, [
        {
            role: 'user',
            content: 'Reply with exactly: OK'
        }
    ]);
    return result.content;
}
