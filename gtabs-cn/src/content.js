// Adapted from gTabs by Srinivas Vaddi (MIT). See LICENSE.
const CONTENT_SIGNAL_ORIGINS = [
    'http://*/*',
    'https://*/*'
];
const MAX_CONTENT_SIGNAL_CHARS = 700;
export function isTabUrlAllowed(url) {
    if (!url || url.length === 0) return false;
    if (/^(chrome|edge|about|chrome-extension):\/\//.test(url)) return false;
    if (/^(file|data|blob|about):/.test(url)) return false;
    return true;
}
export function isContentSignalUrlAllowed(url) {
    if (!isTabUrlAllowed(url)) return false;
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch  {
        return false;
    }
}
export function sanitizeContentSignal(text, maxLen = MAX_CONTENT_SIGNAL_CHARS) {
    return text.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}
async function hasContentSignalPermission() {
    try {
        return await chrome.permissions.contains({
            origins: CONTENT_SIGNAL_ORIGINS
        });
    } catch  {
        return false;
    }
}
async function extractTabContentSignal(tabId, expected) {
    try {
        const results = await chrome.scripting.executeScript({
            target: {
                tabId
            },
            args: [
                expected
            ],
            func: (expected)=>{
                if (location.href !== expected) return "";
                const text = (value)=>(value || '').replace(/\s+/g, ' ').trim();
                const meta = text(document.querySelector('meta[name="description"]')?.content || document.querySelector('meta[property="og:description"]')?.content);
                const headings = Array.from(document.querySelectorAll('h1,h2')).slice(0, 8).map((el)=>text(el.textContent)).filter(Boolean);
                const bodyParts = Array.from(document.querySelectorAll('main p, article p, p')).slice(0, 12).map((el)=>text(el.textContent)).filter((part)=>part.length > 20);
                return [
                    meta,
                    ...headings,
                    ...bodyParts
                ].filter(Boolean).join(' ');
            }
        });
        const raw = results?.[0]?.result;
        if (typeof raw !== 'string') return null;
        const sanitized = sanitizeContentSignal(raw);
        return sanitized.length > 0 ? sanitized : null;
    } catch  {
        return null;
    }
}
export async function enrichTabsWithContentSignals(tabs) {
    if (!await hasContentSignalPermission()) throw new Error("网页读取权限已撤销，请重新保存设置或关闭网页摘要。");
    const enriched = await Promise.all(tabs.map(async (tab)=>{
        if (!isContentSignalUrlAllowed(tab.url)) return tab;
        const contentSignal = await extractTabContentSignal(tab.id, tab.url);
        return contentSignal ? {
            ...tab,
            contentSignal
        } : tab;
    }));
    return enriched;
}
