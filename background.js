// WhetraLogGetter - Background Service Worker
// コンテンツスクリプトからのリクエストに応じてタブのスクリーンショットをキャプチャする

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'captureVisibleTab') {
        if (!sender.tab || !sender.tab.active || sender.tab.windowId == null) {
            sendResponse({ dataUrl: null, error: '対象タブをアクティブにしてください。' });
            return;
        }
        chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' }, (dataUrl) => {
            if (chrome.runtime.lastError) {
                const errorMsg = chrome.runtime.lastError.message;
                console.error('[WhetraLogGetter BG] Capture failed:', errorMsg);
                sendResponse({ dataUrl: null, error: errorMsg });
            } else {
                chrome.tabs.query({ active: true, windowId: sender.tab.windowId }, tabs => {
                    if (chrome.runtime.lastError) {
                        sendResponse({ dataUrl: null, error: chrome.runtime.lastError.message });
                    } else if (!tabs[0] || tabs[0].id !== sender.tab.id) {
                        sendResponse({ dataUrl: null, error: 'キャプチャ中にタブが切り替わりました。' });
                    } else {
                        sendResponse({ dataUrl: dataUrl, error: null });
                    }
                });
            }
        });
        return true; // 非同期でレスポンスを返すために必要
    }
});
