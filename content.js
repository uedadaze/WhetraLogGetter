(function () {
    'use strict';

    // 定数定義
    const SIDEBAR_WIDTH = 'min(640px, calc(100vw - 40px))';
    const MAX_SIDEBAR_LOGS = 20;
    const POST_SELECTOR = '.talk_list div[id]';

    function isPost(element) {
        return element.matches(POST_SELECTOR) &&
            Array.from(element.classList).some(name => name.startsWith('chat_shout'));
    }

    function findPost(element) {
        while (element && !isPost(element)) element = element.parentElement;
        return element;
    }

    function comparePostIds(a, b) {
        return a.id.localeCompare(b.id, undefined, { numeric: true });
    }

    const ACTIONS_SELECTOR = '.mention, .mension';
    const CAPTURING_CLASS = 'whetra-log-getter-capturing';
    let captureOperations = 0;
    let hadCapturingClass = false;

    async function withHiddenCharaArea(callback) {
        const root = document.documentElement;
        if (captureOperations++ === 0) {
            hadCapturingClass = root.classList.contains(CAPTURING_CLASS);
            root.classList.add(CAPTURING_CLASS);
        }
        try {
            return await callback();
        } finally {
            if (--captureOperations === 0 && !hadCapturingClass) {
                root.classList.remove(CAPTURING_CLASS);
            }
        }
    }

    // 1. スタイルの挿入
    const css = `
        .whetra-log-getter-capturing .chara_area {
            visibility: hidden !important;
            opacity: 0 !important;
        }

        /* サイドバー本体 */
        #whetra-log-getter-sidebar {
            position: fixed;
            top: 0;
            bottom: 0;
            right: 0;
            width: ${SIDEBAR_WIDTH};
            background: rgba(15, 22, 30, 0.85);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border-left: 1px solid rgba(255, 255, 255, 0.1);
            box-shadow: -5px 0 25px rgba(0, 0, 0, 0.5);
            z-index: 9999;
            box-sizing: border-box;
            padding: 20px;
            color: #e0f7ff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            transition: transform 0.3s cubic-bezier(0.25, 1, 0.5, 1);
            display: flex;
            flex-direction: column;
            overflow-y: auto;
        }

        /* サイドバー非表示状態 */
        #whetra-log-getter-sidebar.collapsed {
            transform: translateX(100%);
        }

        /* ヘッダーデザイン */
        .whetra-sidebar-header {
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.15);
        }

        .whetra-sidebar-title {
            margin: 0;
            font-size: 1.25rem;
            font-weight: 700;
            letter-spacing: 0.5px;
            background: linear-gradient(45deg, #FFD700, #FFA500);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            text-shadow: 0 0 15px rgba(255, 215, 0, 0.2);
            text-align: center;
        }

        /* 開閉トグルボタン */
        #whetra-sidebar-toggle {
            position: fixed;
            top: 20px;
            right: ${SIDEBAR_WIDTH};
            width: 40px;
            height: 40px;
            background: rgba(15, 22, 30, 0.85);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-right: none;
            border-radius: 8px 0 0 8px;
            color: #FFD700;
            font-size: 1.2rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            box-shadow: -3px 0 10px rgba(0, 0, 0, 0.3);
            transition: right 0.3s cubic-bezier(0.25, 1, 0.5, 1), background 0.2s, color 0.2s;
        }

        #whetra-sidebar-toggle:hover {
            background: rgba(25, 35, 48, 0.95);
            color: #ffffff;
            box-shadow: -3px 0 15px rgba(255, 215, 0, 0.3);
        }

        #whetra-sidebar-toggle.collapsed {
            right: 0;
            border-right: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 8px 0 0 8px;
        }

        /* コンテンツ領域 */
        .whetra-sidebar-content {
            flex-grow: 1;
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        /* 既存のbodyのマージン遷移 */
        body {
            transition: margin-right 0.3s cubic-bezier(0.25, 1, 0.5, 1);
        }

        /* ログ追加ボタン（元のページスタイルに負けないよう詳細度と!importantを強化） */
        .post-actions button.whetra-add-log-btn,
        button.whetra-add-log-btn {
            background-color: #1b5e20 !important;
            background-image: none !important;
            color: #ffffff !important;
            width: 24.4px !important;
            height: 24.4px !important;
            min-width: 24.4px !important;
            min-height: 24.4px !important;
            max-width: 24.4px !important;
            max-height: 24.4px !important;
            box-sizing: border-box !important;
            display: inline-flex !important;
            flex: 0 0 24.4px !important;
            align-items: center !important;
            justify-content: center !important;
            vertical-align: middle !important;
            padding: 0 !important;
            border: 1px solid #144a18 !important;
            border-radius: 4px !important;
            cursor: pointer !important;
            font-size: 16px !important;
            line-height: 1 !important;
            transition: background-color 0.2s, transform 0.1s !important;
            font-weight: bold !important;
            margin: 0 0 0 5px !important;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2) !important;
        }

        .post-actions button.whetra-add-log-btn:hover,
        button.whetra-add-log-btn:hover {
            background-color: #0d3c13 !important;
            background-image: none !important;
            color: #ffffff !important;
        }

        .post-actions button.whetra-add-log-btn:active,
        button.whetra-add-log-btn:active {
            transform: scale(0.95) !important;
        }

        button.whetra-add-log-btn[data-state="adding"] {
            opacity: 0.6 !important;
        }

        button.whetra-add-log-btn[data-state="added"] {
            background-color: #298c30 !important;
        }

        button.whetra-add-log-btn[data-state="already_exists"] {
            background-color: #a36300 !important;
        }

        button.whetra-add-log-btn[data-state="error"] {
            background-color: #b3261e !important;
        }

        .talk_list .mention > :not(.whetra-add-log-btn),
        .talk_list .mension > :not(.whetra-add-log-btn) {
            align-self: flex-end;
        }

        /* 上部ボタングループ（2分割横並び配置） */
        .whetra-btn-row {
            display: flex;
            gap: 10px;
            margin-bottom: 15px;
            width: 100%;
        }

        /* 一括追加ボタン（幅を半分にして横並び対応） */
        .whetra-add-all-btn {
            flex: 1;
            background: linear-gradient(135deg, #17a2b8, #117a8b);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 10px 6px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            transition: background 0.2s, transform 0.1s, box-shadow 0.2s;
            margin-bottom: 0;
            box-shadow: 0 4px 10px rgba(17, 122, 139, 0.3);
            text-align: center;
        }

        .whetra-add-all-btn:hover {
            background: linear-gradient(135deg, #138496, #0f6c7c);
            box-shadow: 0 4px 15px rgba(17, 122, 139, 0.5);
        }

        .whetra-add-all-btn:active {
            transform: scale(0.98);
        }

        /* 全削除ボタン */
        .whetra-delete-all-btn {
            flex: 1;
            background: linear-gradient(135deg, #dc3545, #bd2130);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 10px 6px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            transition: background 0.2s, transform 0.1s, box-shadow 0.2s;
            margin-bottom: 0;
            box-shadow: 0 4px 10px rgba(220, 53, 69, 0.3);
            text-align: center;
        }

        .whetra-delete-all-btn:hover {
            background: linear-gradient(135deg, #c82333, #a71d2a);
            box-shadow: 0 4px 15px rgba(220, 53, 69, 0.5);
        }

        .whetra-delete-all-btn:active {
            transform: scale(0.98);
        }

        /* サイドバー内のログ要素の枠 */
        .whetra-sidebar-log-wrapper {
            position: relative;
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 6px;
            padding: 10px; /* ★カード内余白（上下左右） */
            padding-right: 34px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
            transition: border-color 0.2s, background-color 0.2s;
        }

        .whetra-sidebar-log-wrapper:hover {
            border-color: rgba(255, 215, 0, 0.3);
            background-color: rgba(255, 255, 255, 0.12);
        }

        /* サイドバー内ログ用にpostの余白などを調整 */
        .whetra-sidebar-log-wrapper .post {
            background: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            display: grid;
            grid-template-columns: auto minmax(0, 1fr);
            gap: 2px 10px;
            color: #e0f7ff;
            word-wrap: break-word;
        }

        .whetra-sidebar-log-wrapper .post .icon img {
            width: 48px;
            height: 48px;
            object-fit: cover;
            flex-shrink: 0;
            border-radius: 4px;
        }

        .whetra-sidebar-log-wrapper .post-content-area {
            flex-grow: 1;
        }

        .whetra-sidebar-log-wrapper .post strong {
            color: #FFD700;
            font-size: 1.0em;
            margin-right: 10px;
        }

        .whetra-sidebar-log-wrapper .post strong a {
            color: #FFD700;
            text-decoration: none;
        }

        .whetra-sidebar-log-wrapper .post em {
            color: #aaaaaa;
            font-size: 0.8em;
            font-style: normal;
        }

        /* ★ログ本文の行間・余白設定 */
        .whetra-sidebar-log-wrapper .chat_nakami {
            margin-top: 2px; /* ★発言者名・日付との上部余白 */
            font-size: 0.9em;
            line-height: 1.35; /* ★本文テキストの行間（お好みに合わせて調整可能） */
            word-break: break-word;
            overflow-wrap: break-word;
        }
        .whetra-sidebar-log-wrapper .chat_nakami img,
        .whetra-org-item-card .chat_nakami img {
            max-width: 100%;
            height: auto;
        }
        .whetra-sidebar-log-wrapper .post > .icon,
        .whetra-org-item-card .post > .icon {
            grid-row: 1 / span 2;
        }
        .whetra-sidebar-log-wrapper .post > .chat_data,
        .whetra-sidebar-log-wrapper .post > .chat_nakami,
        .whetra-org-item-card .post > .chat_data,
        .whetra-org-item-card .post > .chat_nakami {
            grid-column: 2;
        }
        .whetra-sidebar-log-wrapper .post > .chat_data,
        .whetra-org-item-card .post > .chat_data {
            border-bottom: 1px solid rgba(255, 255, 255, 0.3);
            padding-bottom: 4px;
            margin-bottom: 4px;
        }
        .whetra-sidebar-log-wrapper .post .chat_data .chat_name,
        .whetra-org-item-card .post .chat_data .chat_name {
            font-size: 1.1em !important;
            font-weight: bold !important;
        }
        .whetra-sidebar-log-wrapper .post .chat_data .chat_time,
        .whetra-org-item-card .post .chat_data .chat_time {
            color: inherit !important;
        }

        /* サイドバーログの削除ボタン */
        .whetra-log-delete-btn {
            position: absolute;
            top: 8px;
            right: 8px;
            width: 22px;
            height: 22px;
            background: rgba(255, 255, 255, 0.15);
            border: none;
            border-radius: 50%;
            color: #aaaaaa;
            font-size: 14px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: background-color 0.2s, color 0.2s;
        }

        .whetra-log-delete-btn:hover {
            background-color: rgba(220, 53, 69, 0.8);
            color: white;
        }

        /* 整理モード移行ボタン */
        .whetra-to-organizer-btn {
            width: 100%;
            background: linear-gradient(135deg, #6f42c1, #5a32a3);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 10px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            transition: background 0.2s, transform 0.1s, box-shadow 0.2s;
            margin-bottom: 15px;
            box-shadow: 0 4px 10px rgba(111, 66, 193, 0.3);
        }

        .whetra-to-organizer-btn:hover {
            background: linear-gradient(135deg, #5e35b1, #4a2891);
            box-shadow: 0 4px 15px rgba(111, 66, 193, 0.5);
        }

        .whetra-to-organizer-btn:active {
            transform: scale(0.98);
        }

        /* 20件超え案内通知ボックス */
        .whetra-over-limit-notice {
            display: none;
            background: rgba(255, 193, 7, 0.12);
            border: 1px solid rgba(255, 193, 7, 0.35);
            border-radius: 6px;
            padding: 8px 10px;
            margin-top: -5px;
            margin-bottom: 15px;
            font-size: 1.0rem;
            color: #ffe082;
            line-height: 1.4;
            text-align: center;
            box-sizing: border-box;
        }

        .whetra-over-limit-notice strong {
            color: #ffd54f;
            font-size: 0.95rem;
        }

        /* 整理画面オーバーレイ */
        #whetra-organizer-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(18, 20, 24, 0.98);
            color: #e0f7ff;
            z-index: 10001;
            display: flex;
            flex-direction: column;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            box-sizing: border-box;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s ease;
        }

        #whetra-organizer-overlay.active {
            opacity: 1;
            pointer-events: auto;
        }

        /* 上部エリア (比率 1) */
        .whetra-org-header {
            flex: 0 0 80px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 30px;
            background: #11151c;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            box-sizing: border-box;
        }

        .whetra-org-title {
            margin: 0;
            flex: 1;
            min-width: 0;
            overflow-wrap: anywhere;
            font-size: 1.6rem;
            font-weight: 700;
            background: linear-gradient(45deg, #FFD700, #FFA500);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .whetra-org-actions {
            display: flex;
            gap: 15px;
        }

        .whetra-org-btn {
            padding: 8px 16px;
            border-radius: 6px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.0rem;
            transition: all 0.2s;
            border: none;
        }

        .whetra-org-btn-primary {
            background: #28a745;
            color: white;
        }
        .whetra-org-btn-primary:hover {
            background: #218838;
        }

        .whetra-org-btn-secondary {
            background: #6c757d;
            color: white;
        }
        .whetra-org-btn-secondary:hover {
            background: #5a6268;
        }

        /* 下部エリア (比率 4) */
        .whetra-org-body {
            flex: 1;
            min-height: 0;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            overflow: hidden;
            box-sizing: border-box;
        }

        /* 左右分割パネル */
        .whetra-org-panel {
            min-width: 0;
            min-height: 0;
            height: 100%;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-sizing: border-box;
        }

        .whetra-org-panel-left {
            border-right: 1px solid rgba(255, 255, 255, 0.1);
        }

        .whetra-org-panel-right {
            background: #14181f;
        }

        .whetra-org-panel-header {
            padding: 15px 25px;
            background: rgba(255, 255, 255, 0.03);
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            font-weight: bold;
            font-size: 1.2rem;
            color: #87cefa;
            display: flex;
            justify-content: space-between;
            align-items: center;
            box-sizing: border-box;
        }

        /* 整理画面 操作パネル（右側上部） */
        .whetra-org-control-panel {
            background: rgba(255, 255, 255, 0.04);
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            padding: 12px 25px;
            display: flex;
            flex-direction: column;
            flex: 0 1 auto;
            min-height: 0;
            max-height: 55%;
            overflow-y: auto;
            gap: 10px;
            box-sizing: border-box;
        }

        .whetra-org-control-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
            width: 100%;
            box-sizing: border-box;
        }

        /* ログ選択プルダウン */
        .whetra-org-select {
            flex: 1 1 120px;
            min-width: 0;
            background: #1e2630;
            color: #e0f7ff;
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 1.2rem;
            outline: none;
            cursor: pointer;
            transition: border-color 0.2s;
        }

        .whetra-org-select:focus {
            border-color: #87cefa;
        }

        /* 新規ログ作成ボタン */
        .whetra-org-btn-new-proj {
            background: linear-gradient(135deg, #17a2b8, #117a8b);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 8px 14px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            white-space: nowrap;
            transition: background 0.2s, transform 0.1s;
        }

        .whetra-org-btn-new-proj:hover {
            background: linear-gradient(135deg, #138496, #0f6c7c);
        }

        .whetra-org-btn-new-proj:active {
            transform: scale(0.98);
        }

        /* ログ削除ボタン */
        .whetra-org-btn-delete-proj {
            background: linear-gradient(135deg, #dc3545, #c82333);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 8px 14px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            white-space: nowrap;
            transition: background 0.2s, transform 0.1s;
        }

        .whetra-org-btn-delete-proj:hover {
            background: linear-gradient(135deg, #c82333, #bd2130);
        }

        .whetra-org-btn-delete-proj:active {
            transform: scale(0.98);
        }

        /* 整理画面 左パネル上部のツールバー */
        .whetra-org-left-toolbar {
            background: rgba(255, 255, 255, 0.04);
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            padding: 12px 25px;
            box-sizing: border-box;
        }

        /* IDが小さいものから全て出力に追加ボタン */
        .whetra-org-btn-add-all-left {
            background: linear-gradient(135deg, #28a745, #218838);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 9px 15px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            width: 100%;
            box-sizing: border-box;
            box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);
            transition: background 0.2s, transform 0.1s;
        }

        .whetra-org-btn-add-all-left:hover {
            background: linear-gradient(135deg, #218838, #1e7e34);
        }

        .whetra-org-btn-add-all-left:active {
            transform: scale(0.98);
        }

        /* ログ名称入力欄 */
        .whetra-org-input {
            flex: 1 1 120px;
            min-width: 0;
            background: #1e2630;
            color: #e0f7ff;
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 1.2rem;
            outline: none;
            transition: border-color 0.2s;
        }

        .whetra-org-input:focus {
            border-color: #87cefa;
        }

        /* 名称保存ボタン */
        .whetra-org-btn-save-name {
            background: rgba(255, 255, 255, 0.15);
            color: #e0f7ff;
            border: 1px solid rgba(255, 255, 255, 0.25);
            border-radius: 6px;
            padding: 8px 12px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            white-space: nowrap;
            transition: background 0.2s, color 0.2s;
        }

        .whetra-org-btn-save-name:hover {
            background: rgba(255, 255, 255, 0.25);
            color: white;
        }

        /* ダミーpost追加ボタン */
        .whetra-org-btn-add-dummy {
            background: linear-gradient(135deg, #e67e22, #d35400);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 8px 14px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            white-space: nowrap;
            box-shadow: 0 2px 8px rgba(230, 126, 34, 0.3);
            transition: background 0.2s, transform 0.1s;
        }

        .whetra-org-btn-add-dummy:hover {
            background: linear-gradient(135deg, #d35400, #c0392b);
            box-shadow: 0 2px 12px rgba(230, 126, 34, 0.5);
        }

        .whetra-org-btn-add-dummy:active {
            transform: scale(0.98);
        }

        /* 操作パネル内のHTMLダウンロードボタン */
        .whetra-org-btn-download-panel {
            background: linear-gradient(135deg, #28a745, #218838);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 8px 14px;
            font-weight: bold;
            cursor: pointer;
            font-size: 1.2rem;
            white-space: nowrap;
            box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);
            transition: background 0.2s, transform 0.1s;
        }

        .whetra-org-btn-download-panel:hover {
            background: linear-gradient(135deg, #218838, #1e7e34);
        }

        .whetra-org-btn-download-panel:active {
            transform: scale(0.98);
        }

        .whetra-org-panel-content {
            flex: 1;
            min-height: 0;
            min-width: 0;
            overflow-y: auto;
            overflow-x: hidden;
            overflow-wrap: anywhere;
            padding: 25px;
            display: flex;
            flex-direction: column;
            gap: 20px;
            box-sizing: border-box;
        }

        /* 右パネルのスクロールバーを明示表示 */
        .whetra-org-panel-right .whetra-org-panel-content {
            scrollbar-width: thin;
            scrollbar-color: rgba(255, 255, 255, 0.35) rgba(255, 255, 255, 0.05);
        }

        .whetra-org-panel-right .whetra-org-panel-content::-webkit-scrollbar {
            width: 8px;
        }

        .whetra-org-panel-right .whetra-org-panel-content::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 4px;
        }

        .whetra-org-panel-right .whetra-org-panel-content::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.3);
            border-radius: 4px;
        }

        .whetra-org-panel-right .whetra-org-panel-content::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.5);
        }

        /* 整理画面内でのログ項目のカードラッパー */
        .whetra-org-item-card {
            background: rgba(255, 255, 255, 0.04);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 8px;
            padding: 15px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            box-sizing: border-box;
            min-width: 0;
        }

        @media (max-width: 700px) {
            .whetra-org-header {
                padding: 8px;
                gap: 8px;
            }
            .whetra-org-title {
                font-size: 1rem;
            }
            .whetra-org-panel-header,
            .whetra-org-left-toolbar,
            .whetra-org-control-panel,
            .whetra-org-panel-content {
                padding: 8px;
            }
            .whetra-org-control-row > button {
                max-width: 100%;
                white-space: normal;
                overflow-wrap: anywhere;
            }
        }

        /* 整理画面内のpost要素表示のクリーンアップ */
        .whetra-org-item-card .post {
            background: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            display: grid;
            grid-template-columns: auto minmax(0, 1fr);
            gap: 2px 15px;
            color: #e0f7ff;
            word-wrap: break-word;
        }

        .whetra-org-item-card .post .icon img {
            width: 48px;
            height: 48px;
            object-fit: cover;
            flex-shrink: 0;
            border-radius: 4px;
        }

        .whetra-org-item-card .post-content-area {
            flex-grow: 1;
        }

        .whetra-org-item-card .post strong {
            color: #FFD700;
            font-size: 1.0em;
            margin-right: 10px;
        }

        .whetra-org-item-card .post strong a {
            color: #FFD700;
            text-decoration: none;
        }

        .whetra-org-item-card .post em {
            color: #aaaaaa;
            font-size: 0.8em;
            font-style: normal;
        }

        .whetra-org-item-card .post-body {
            margin-top: 2px;
            font-size: 0.9em;
            line-height: 1.35;
            word-break: break-word;
            overflow-wrap: break-word;
        }

        /* 操作ボタン */
        .whetra-org-action-btn {
            width: 100%;
            padding: 8px;
            border: none;
            border-radius: 4px;
            font-weight: bold;
            cursor: pointer;
            transition: background 0.2s;
            font-size: 0.85rem;
            color: white;
            text-align: center;
            box-sizing: border-box;
        }

        .whetra-org-btn-move {
            background: #1b5e20;
        }
        .whetra-org-btn-move:hover {
            background: #0d3c13;
        }

        .whetra-org-btn-delete {
            background: #c62828;
        }
        .whetra-org-btn-delete:hover {
            background: #b71c1c;
        }

        /* 整理画面カード内のボタングループ */
        .whetra-org-card-btn-group {
            display: flex;
            gap: 8px;
            width: 100%;
            box-sizing: border-box;
        }

        .whetra-org-btn-order {
            flex: 1;
            background: rgba(255, 255, 255, 0.12);
            color: #e0f7ff;
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 4px;
            padding: 8px 6px;
            font-size: 0.8rem;
            font-weight: bold;
            cursor: pointer;
            transition: background 0.2s, color 0.2s;
            text-align: center;
            white-space: nowrap;
        }

        .whetra-org-btn-order:hover:not(:disabled) {
            background: rgba(255, 255, 255, 0.25);
            color: white;
            border-color: #87cefa;
        }

        .whetra-org-btn-order:disabled {
            opacity: 0.35;
            cursor: not-allowed;
            border-color: rgba(255, 255, 255, 0.1);
        }

        .whetra-org-card-btn-group .whetra-org-btn-delete {
            flex: 1.2;
            width: auto;
        }

        /* 返信先（.reply-to）リンク解除後のスタイル */
        .reply-to {
            margin: 2px 0 4px 0;
            font-size: 0.85em;
        }

        .reply-to span.reply-to-text {
            color: #87cefa;
            font-size: 0.85em;
            text-decoration: none;
            display: inline-block;
            margin-right: 6px;
        }

        /* 返信先引用プレビュー枠 */
        .whetra-reply-quote {
            background: rgba(0, 0, 0, 0.4);
            border-left: 3px solid #87cefa;
            border-radius: 4px;
            padding: 5px 8px;
            margin: 4px 0 6px 0;
            font-size: 0.68em;
            color: #cccccc;
            box-sizing: border-box;
        }

        .whetra-reply-quote-header {
            margin-bottom: 2px;
            display: flex;
            gap: 6px;
            align-items: baseline;
            flex-wrap: wrap;
        }

        .whetra-reply-quote-header strong {
            color: #FFD700 !important;
            font-size: 0.95em;
            margin-right: 0 !important;
        }

        .whetra-reply-quote-header em {
            color: #aaaaaa !important;
            font-size: 0.85em;
            font-style: normal;
        }

        .whetra-reply-quote-body {
            color: #e0e0e0;
            line-height: 1.35;
            word-break: break-word;
            overflow-wrap: anywhere;
            white-space: pre-wrap;
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
        }

        /* 整理画面の「さらに読み込む」ボタン */
        .whetra-org-load-more-btn {
            width: 100%;
            background: rgba(255, 255, 255, 0.08);
            border: 1px dashed rgba(255, 255, 255, 0.25);
            color: #87cefa;
            border-radius: 6px;
            padding: 12px;
            font-weight: bold;
            cursor: pointer;
            font-size: 0.95rem;
            transition: background 0.2s, color 0.2s, border-color 0.2s;
            text-align: center;
            box-sizing: border-box;
        }

        .whetra-org-load-more-btn:hover {
            background: rgba(255, 255, 255, 0.15);
            color: #ffffff;
            border-color: #87cefa;
        }

        /* 一括処理中オーバーレイ（右フレーム内のみを覆う） */
        .whetra-batch-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(15, 22, 30, 0.92);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            z-index: 1000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            pointer-events: auto;
            opacity: 0;
            transition: opacity 0.2s ease-in-out;
            box-sizing: border-box;
            padding: 20px;
        }

        .whetra-batch-overlay.active {
            opacity: 1;
        }

        .whetra-batch-overlay-card {
            background: #1a222d;
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 12px;
            padding: 24px 20px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6);
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            width: 85%;
            max-width: 320px;
            box-sizing: border-box;
        }

        .whetra-batch-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid rgba(255, 255, 255, 0.1);
            border-top-color: #17a2b8;
            border-radius: 50%;
            animation: whetra-spin 0.8s linear infinite;
        }

        @keyframes whetra-spin {
            to { transform: rotate(360deg); }
        }

        .whetra-batch-title {
            font-size: 1.3rem;
            font-weight: bold;
            color: #e0f7ff;
        }

        .whetra-batch-status {
            font-size: 1.0rem;
            color: #87cefa;
        }

        .whetra-batch-sub {
            font-size: 0.8rem;
            color: #aaaaaa;
        }
    `;

    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    // 2. DOMの作成
    // サイドバー
    const sidebar = document.createElement('div');
    sidebar.id = 'whetra-log-getter-sidebar';

    // ヘッダー
    const header = document.createElement('div');
    header.className = 'whetra-sidebar-header';
    const title = document.createElement('h3');
    title.className = 'whetra-sidebar-title';
    title.textContent = 'WhetraLogGetter';
    header.appendChild(title);
    sidebar.appendChild(header);

    // コンテンツ領域
    const content = document.createElement('div');
    content.className = 'whetra-sidebar-content';

    // 上部ボタングループコンテナ（横並び2分割）
    const btnRow = document.createElement('div');
    btnRow.className = 'whetra-btn-row';

    // 「全投稿を一括追加」ボタンの作成
    const addAllBtn = document.createElement('button');
    addAllBtn.type = 'button';
    addAllBtn.className = 'whetra-add-all-btn';
    addAllBtn.textContent = 'ページ内の全投稿をID順に追加';
    addAllBtn.addEventListener('click', async () => {
        // サイドバー外の全投稿を取得
        const posts = Array.from(document.querySelectorAll(POST_SELECTOR)).filter(isPost);
        if (posts.length === 0) {
            alert('ページ内に投稿が見つかりませんでした。');
            return;
        }

        // ボタンの状態変更
        const originalText = addAllBtn.textContent;
        addAllBtn.textContent = '一括追加中...';
        addAllBtn.disabled = true;

        // IDの数値順にソート (昇順: 古い順)
        posts.sort(comparePostIds);

        // 一括処理用オーバーレイ（黒い半透明スクリーン）を作成・表示
        const overlay = document.createElement('div');
        overlay.className = 'whetra-batch-overlay';

        const card = document.createElement('div');
        card.className = 'whetra-batch-overlay-card';

        const spinner = document.createElement('div');
        spinner.className = 'whetra-batch-spinner';

        const title = document.createElement('div');
        title.className = 'whetra-batch-title';
        title.textContent = '処理中...';

        const status = document.createElement('div');
        status.className = 'whetra-batch-status';
        status.textContent = `準備中 (全 ${posts.length} 件)...`;

        const sub = document.createElement('div');
        sub.className = 'whetra-batch-sub';
        sub.textContent = '各投稿に自動スクロールして画面キャプチャ・保存を行っています。しばらく時間がかかります。この画面は開いたままにしてお待ちください。';

        card.appendChild(spinner);
        card.appendChild(title);
        card.appendChild(status);
        card.appendChild(sub);
        overlay.appendChild(card);
        const sidebarScrollTop = sidebar.scrollTop;
        const sidebarOverflowY = sidebar.style.overflowY;
        sidebar.style.overflowY = 'hidden';
        sidebar.scrollTop = 0;
        sidebar.appendChild(overlay);

        // フェードイン
        requestAnimationFrame(() => {
            overlay.classList.add('active');
        });

        // 順次スクロールしてサイドバーに追加
        const failures = [];
        await withHiddenCharaArea(async () => {
            for (let i = 0; i < posts.length; i++) {
                const post = posts[i];
                const numericId = post.id;
                status.textContent = `処理中 (${i + 1} / ${posts.length} 件) [ID: ${numericId}]`;

                try {
                    await addLogToSidebar(post);
                } catch (err) {
                    failures.push(`${post.id}: ${err.message}`);
                    console.error('[WhetraLogGetter] Failed to add log in batch:', err);
                }
            }
        });

        // オーバーレイの削除
        overlay.classList.remove('active');
        setTimeout(() => {
            overlay.remove();
            sidebar.style.overflowY = sidebarOverflowY;
            sidebar.scrollTop = sidebarScrollTop;
        }, 200);

        // 20件超え通知の更新
        await updateOverLimitNotice();

        addAllBtn.textContent = failures.length ? `${failures.length}件の追加に失敗` : '一括追加完了';
        if (failures.length) alert(`追加に失敗した投稿:\n${failures.slice(0, 5).join('\n')}${failures.length > 5 ? '\nほか' : ''}`);
        setTimeout(() => {
            addAllBtn.textContent = originalText;
            addAllBtn.disabled = false;
        }, 1500);
    });

    // 「取得したログを全て削除」ボタンの作成
    const deleteAllBtn = document.createElement('button');
    deleteAllBtn.type = 'button';
    deleteAllBtn.className = 'whetra-delete-all-btn';
    deleteAllBtn.textContent = '取得したログを全て削除';
    deleteAllBtn.addEventListener('click', async () => {
        const hasLogs = content.querySelectorAll('.whetra-sidebar-log-wrapper').length > 0;
        if (!hasLogs) {
            alert('削除対象のログが存在しません。');
            return;
        }

        const ok = confirm('保存されているすべてのログを削除しますか？\nこの操作は取り消せません。');
        if (!ok) return;

        try {
            const db = await openDB();
            await clearAllLogs(db);

            // サイドバー内のすべてのログラッパー要素を削除
            const logWrappers = content.querySelectorAll('.whetra-sidebar-log-wrapper');
            logWrappers.forEach(wrapper => wrapper.remove());

            // プレースホルダーを再表示
            updatePlaceholderVisibility();
            await updateOverLimitNotice();

            const originalText = deleteAllBtn.textContent;
            deleteAllBtn.textContent = '全削除完了';
            setTimeout(() => {
                deleteAllBtn.textContent = originalText;
            }, 1500);
        } catch (err) {
            console.error('[whetranLogGetter] Failed to clear all logs from IndexedDB:', err);
            alert('ログの削除中にエラーが発生しました。');
        }
    });

    btnRow.appendChild(addAllBtn);
    btnRow.appendChild(deleteAllBtn);
    content.appendChild(btnRow);

    // 「ログ整理＆HTML出力モードへ移行する」ボタンの作成と挿入
    const toOrganizerBtn = document.createElement('button');
    toOrganizerBtn.type = 'button';
    toOrganizerBtn.className = 'whetra-to-organizer-btn';
    toOrganizerBtn.textContent = 'ログ整理＆HTML出力モードへ移行する';
    toOrganizerBtn.addEventListener('click', () => {
        openOrganizer();
    });
    content.appendChild(toOrganizerBtn);

    // 20件超え案内通知ボックス
    const overLimitNotice = document.createElement('div');
    overLimitNotice.className = 'whetra-over-limit-notice';
    content.appendChild(overLimitNotice);

    // 仮プレースホルダー
    const placeholder = document.createElement('p');
    placeholder.style.fontSize = '0.9rem';
    placeholder.style.color = '#87cefa';
    placeholder.style.textAlign = 'center';
    placeholder.style.margin = '20px 0';
    placeholder.textContent = 'Log getter panel is ready.';
    content.appendChild(placeholder);
    sidebar.appendChild(content);

    // トグルボタン
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'whetra-sidebar-toggle';
    toggleBtn.innerHTML = '&#10095;'; // 「❯」の矢印
    toggleBtn.title = 'サイドバーを閉じる';

    // bodyの余白調整用関数
    function adjustBodyMargin(collapsed) {
        if (collapsed) {
            document.body.style.marginRight = '0';
        } else {
            document.body.style.marginRight = SIDEBAR_WIDTH;
        }
    }

    const STORAGE_KEY_COLLAPSED = 'whetra_sidebar_collapsed';

    // サイドバーの開閉状態をUIに適用し、必要に応じてlocalStorageへ保存する関数
    function applySidebarState(collapsed, save = true) {
        isCollapsed = collapsed;
        if (isCollapsed) {
            sidebar.classList.add('collapsed');
            toggleBtn.classList.add('collapsed');
            toggleBtn.innerHTML = '&#10094;'; // 「❮」の矢印
            toggleBtn.title = 'サイドバーを開く';
            adjustBodyMargin(true);
        } else {
            sidebar.classList.remove('collapsed');
            toggleBtn.classList.remove('collapsed');
            toggleBtn.innerHTML = '&#10095;'; // 「❯」の矢印
            toggleBtn.title = 'サイドバーを閉じる';
            adjustBodyMargin(false);
        }
        if (save) {
            try {
                localStorage.setItem(STORAGE_KEY_COLLAPSED, isCollapsed ? 'true' : 'false');
            } catch (e) {
                console.warn('[whetranLogGetter] Failed to save sidebar state to localStorage:', e);
            }
        }
    }

    // localStorageから保存された開閉状態を読み込む（未保存の場合は開いた状態: false）
    let savedCollapsedState = false;
    try {
        const saved = localStorage.getItem(STORAGE_KEY_COLLAPSED);
        if (saved !== null) {
            savedCollapsedState = (saved === 'true');
        }
    } catch (e) {
        savedCollapsedState = false;
    }
    let isCollapsed = savedCollapsedState;

    // トグル動作の登録
    toggleBtn.addEventListener('click', () => {
        applySidebarState(!isCollapsed, true);
    });

    // 3. IndexedDB ユーティリティ
    const dbName = 'WhetraLogGetterDB';
    const storeName = 'logs';
    const projectsStoreName = 'projects';
    const appStateStoreName = 'app_state';
    const dbVersion = 2;

    function openDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(dbName, dbVersion);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(storeName)) {
                    db.createObjectStore(storeName, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(projectsStoreName)) {
                    db.createObjectStore(projectsStoreName, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(appStateStoreName)) {
                    db.createObjectStore(appStateStoreName, { keyPath: 'key' });
                }
            };
        });
    }

    function saveLog(db, logData) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            store.put(logData);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('ログの保存が中止されました。'));
        });
    }

    function deleteLog(db, id) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.delete(id);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    }

    function getAllLogs(db) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.getAll();
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    function clearAllLogs(db) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.clear();
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    }

    function getLog(db, id) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.get(id);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    function disableLinks(root) {
        root.querySelectorAll('a').forEach(link => {
            const span = document.createElement('span');
            for (const attr of link.attributes) {
                if (!/^(href|target|download|ping|on.*)$/i.test(attr.name)) {
                    span.setAttribute(attr.name, attr.value);
                }
            }
            span.append(...link.childNodes);
            link.replaceWith(span);
        });
    }

    function getReplyIds(postEl) {
        const ids = new Set();
        const home = new URL('home.php', document.baseURI);
        for (const link of postEl.querySelectorAll('.chat_data .chat_address a[href]')) {
            let url;
            try {
                url = new URL(link.getAttribute('href'), document.baseURI);
            } catch (err) {
                if (!(err instanceof TypeError)) throw err;
                continue;
            }
            const id = url.searchParams.get('res');
            if (url.origin === home.origin && url.pathname === home.pathname &&
                url.searchParams.get('list') === 'tree' && url.hash === '#chat' &&
                id && /^\d+$/.test(id)) {
                ids.add(`chat_${id}`);
            }
        }
        return ids;
    }

    function getQuoteText(body) {
        const blocks = new Set(['DIV', 'P', 'LI', 'BLOCKQUOTE', 'PRE', 'SECTION']);
        let text = '';
        const newline = () => {
            if (text && !text.endsWith('\n')) text += '\n';
        };
        function visit(node, inPre = false) {
            if (node.nodeType === Node.TEXT_NODE) {
                text += inPre ? node.nodeValue.replace(/\r\n?/g, '\n') :
                    node.nodeValue.replace(/[\t\n\r\f ]+/g, ' ');
                return;
            }
            if (node.nodeType !== Node.ELEMENT_NODE ||
                node.matches('.whetra-reply-quote, script, style')) return;
            if (node.tagName === 'BR') {
                text += '\n';
                return;
            }
            const isBlock = blocks.has(node.tagName);
            if (isBlock) newline();
            node.childNodes.forEach(child => visit(child, inPre || node.tagName === 'PRE'));
            if (isBlock) newline();
        }
        body.childNodes.forEach(node => visit(node));
        return text.replace(/[ \t]*\n[ \t]*/g, '\n').trim().split('\n').slice(0, 2).join('\n');
    }

    async function addReplyQuotes(postEl, clonedPost) {
        const body = clonedPost.querySelector('.chat_nakami');
        const ids = getReplyIds(postEl);
        ids.delete(postEl.id);
        if (!body || ids.size === 0) return;

        const db = await openDB();
        const quotes = document.createDocumentFragment();
        for (const id of ids) {
            const log = await getLog(db, id);
            if (!log || !log.html) continue;

            const savedPost = document.createElement('div');
            savedPost.innerHTML = log.html;
            const data = savedPost.querySelector('.chat_data');
            const savedBody = savedPost.querySelector('.chat_nakami');
            if (!data && !savedBody) continue;

            const quote = document.createElement('div');
            quote.className = 'whetra-reply-quote';
            if (data) {
                const header = document.createElement('div');
                header.className = 'whetra-reply-quote-header';
                disableLinks(data);
                header.appendChild(data);
                quote.appendChild(header);
            }
            if (savedBody) {
                const excerpt = document.createElement('div');
                excerpt.className = 'whetra-reply-quote-body';
                excerpt.textContent = getQuoteText(savedBody);
                quote.appendChild(excerpt);
            }
            quotes.appendChild(quote);
        }
        body.insertBefore(quotes, body.firstChild);
    }

    // ログプロジェクト（編集状況）のIndexedDB保存
    async function saveProjectsToDB(db, projects, activeProjectId) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction([projectsStoreName, appStateStoreName], 'readwrite');
            const projStore = tx.objectStore(projectsStoreName);
            const stateStore = tx.objectStore(appStateStoreName);

            projStore.clear();
            projects.forEach(p => {
                projStore.put({
                    id: p.id,
                    name: p.name,
                    items: Array.isArray(p.items) ? p.items : []
                });
            });

            stateStore.put({ key: 'activeProjectId', value: activeProjectId });

            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    // ログプロジェクト（編集状況）のIndexedDB読み込み
    async function loadProjectsFromDB(db) {
        return new Promise((resolve, reject) => {
            if (!db.objectStoreNames.contains(projectsStoreName) || !db.objectStoreNames.contains(appStateStoreName)) {
                resolve(null);
                return;
            }
            const tx = db.transaction([projectsStoreName, appStateStoreName], 'readonly');
            const projStore = tx.objectStore(projectsStoreName);
            const stateStore = tx.objectStore(appStateStoreName);

            const projReq = projStore.getAll();
            const stateReq = stateStore.get('activeProjectId');

            tx.oncomplete = () => {
                const rawProjects = projReq.result || [];
                const activeId = stateReq.result ? stateReq.result.value : null;

                if (rawProjects.length === 0) {
                    resolve(null);
                    return;
                }

                const projects = rawProjects.map(p => {
                    let items = [];
                    if (Array.isArray(p.items)) {
                        items = p.items;
                    } else if (Array.isArray(p.selectedIds)) {
                        // 旧形式（selectedIds）の場合はIDリストのみ保持
                        items = p.selectedIds.map(id => ({ id, html: '' }));
                    }
                    return {
                        id: p.id,
                        name: p.name,
                        items: items
                    };
                });

                resolve({ projects, activeProjectId: activeId || projects[0].id });
            };
            tx.onerror = () => reject(tx.error);
        });
    }

    // 4. 画像データの Base64 変換 (chrome.tabs.captureVisibleTab を用いた画面キャプチャとクロップ)
    const MIN_CAPTURE_INTERVAL = 800; // クォータ制限（最大2回/秒）回避のための最小呼び出し間隔(ms)
    let lastCaptureTimestamp = 0;

    // クォータ制限エラー時の自動待機＆リトライ付きキャプチャ実行関数
    async function requestTabCaptureWithRetry(maxRetries = 3) {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            // 前回のキャプチャ呼び出しからの経過時間を確認し、800ms未満なら差分待機
            const now = Date.now();
            const elapsed = now - lastCaptureTimestamp;
            if (elapsed < MIN_CAPTURE_INTERVAL) {
                await new Promise(r => setTimeout(r, MIN_CAPTURE_INTERVAL - elapsed));
            }
            lastCaptureTimestamp = Date.now();

            const result = await new Promise((resolve) => {
                chrome.runtime.sendMessage({ action: 'captureVisibleTab' }, (response) => {
                    if (chrome.runtime.lastError) {
                        resolve({ dataUrl: null, error: chrome.runtime.lastError.message });
                    } else if (!response || !response.dataUrl) {
                        resolve({ dataUrl: null, error: response?.error || 'No dataUrl' });
                    } else {
                        resolve({ dataUrl: response.dataUrl, error: null });
                    }
                });
            });

            if (result.dataUrl) {
                return result.dataUrl;
            }

            console.warn(`[whetranLogGetter] Capture attempt ${attempt + 1} failed: ${result.error}. Retrying after delay...`);
            if (attempt < maxRetries) {
                // クォータ超過時は1.2秒待機してからリトライ
                await new Promise(r => setTimeout(r, 1200));
            }
        }
        throw new Error('画面キャプチャに失敗しました。対象タブをアクティブにしてください。');
    }

    async function convertImageWithTabCapture(imgEl) {
        const currentSrc = imgEl.currentSrc || imgEl.src;
        if (!currentSrc) throw new Error('画像のURLがありません。');
        if (/^data:image\/[^,;]+;base64,/i.test(currentSrc)) return currentSrc;
        const contentBox = imgEl.closest('.content_box') || imgEl;
        const overlapsInViewport = (a, b) =>
            Math.max(a.left, b.left, 0) < Math.min(a.right, b.right, window.innerWidth) &&
            Math.max(a.top, b.top, 0) < Math.min(a.bottom, b.bottom, window.innerHeight);
        const captureVisibility = () => {
            const imageRect = imgEl.getBoundingClientRect();
            const boxRect = contentBox.getBoundingClientRect();
            const sidebarRect = sidebar.getBoundingClientRect();
            return {
                hideSidebar: overlapsInViewport(boxRect, sidebarRect) ||
                    overlapsInViewport(imageRect, sidebarRect),
                hideToggle: overlapsInViewport(imageRect, toggleBtn.getBoundingClientRect())
            };
        };
        const updateCaptureVisibility = () => {
            const visibility = captureVisibility();
            sidebar.style.visibility = visibility.hideSidebar ? 'hidden' : sidebarVisibility;
            toggleBtn.style.visibility = visibility.hideToggle ? 'hidden' : toggleVisibility;
            return visibility;
        };
        const scrollPositions = [];
        for (let parent = imgEl.parentElement; parent; parent = parent.parentElement) {
            scrollPositions.push([parent, parent.scrollLeft, parent.scrollTop]);
        }
        const scrollX = window.scrollX;
        const scrollY = window.scrollY;
        const sidebarVisibility = sidebar.style.visibility;
        const toggleVisibility = toggleBtn.style.visibility;
        try {
            imgEl.scrollIntoView({ behavior: 'instant', block: 'start', inline: 'start' });
            updateCaptureVisibility();
            await new Promise(resolve => setTimeout(resolve, 150));
            if (!imgEl.complete || !imgEl.naturalWidth) {
                await new Promise((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error('画像の読み込みがタイムアウトしました。')), 15000);
                    imgEl.decode().then(() => {
                        clearTimeout(timer);
                        resolve();
                    }, () => {
                        clearTimeout(timer);
                        reject(new Error('画像が読み込まれていません。'));
                    });
                });
            }
            const initial = imgEl.getBoundingClientRect();
            if (!initial.width || !initial.height) throw new Error('画像が表示されていません。');

            const canvas = document.createElement('canvas');
            const scale = window.devicePixelRatio || 1;
            canvas.width = Math.ceil(initial.width * scale);
            canvas.height = Math.ceil(initial.height * scale);
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('画像の変換を開始できませんでした。');

            for (let y = 0; y < initial.height;) {
                let rowHeight = 0;
                for (let x = 0; x < initial.width;) {
                    let rect = imgEl.getBoundingClientRect();
                    window.scrollBy({ left: rect.left + x, top: rect.top + y, behavior: 'instant' });
                    await new Promise(resolve => setTimeout(resolve, 120));
                    rect = imgEl.getBoundingClientRect();
                    const left = rect.left + x;
                    const top = rect.top + y;
                    const width = Math.min(initial.width - x, window.innerWidth - left);
                    const height = Math.min(initial.height - y, window.innerHeight - top);
                    if (left < -0.5 || top < -0.5 || width <= 0 || height <= 0 ||
                        Math.abs(rect.width - initial.width) > 0.5 || Math.abs(rect.height - initial.height) > 0.5) {
                        throw new Error('画像全体を画面に表示できません。');
                    }
                    for (let parent = imgEl.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
                        const style = getComputedStyle(parent);
                        const bounds = parent.getBoundingClientRect();
                        const clipsX = /^(auto|scroll|hidden|clip)$/.test(style.overflowX);
                        const clipsY = /^(auto|scroll|hidden|clip)$/.test(style.overflowY);
                        if ((clipsX && (left < bounds.left - 0.5 || left + width > bounds.right + 0.5)) ||
                            (clipsY && (top < bounds.top - 0.5 || top + height > bounds.bottom + 0.5))) {
                            throw new Error('画像がスクロール領域などに隠れています。');
                        }
                    }
                    if (document.visibilityState !== 'visible') {
                        throw new Error('対象タブを表示してください。');
                    }
                    const visibility = updateCaptureVisibility();
                    const dataUrl = await requestTabCaptureWithRetry();
                    const afterCapture = imgEl.getBoundingClientRect();
                    const afterVisibility = captureVisibility();
                    if (document.visibilityState !== 'visible' ||
                        Math.abs(afterCapture.left - rect.left) > 0.5 ||
                        Math.abs(afterCapture.top - rect.top) > 0.5 ||
                        Math.abs(afterCapture.width - rect.width) > 0.5 ||
                        Math.abs(afterCapture.height - rect.height) > 0.5 ||
                        (!visibility.hideSidebar && afterVisibility.hideSidebar) ||
                        (!visibility.hideToggle && afterVisibility.hideToggle)) {
                        throw new Error('キャプチャ中に画面の配置が変わりました。再度お試しください。');
                    }
                    const image = new Image();
                    await new Promise((resolve, reject) => {
                        image.onload = resolve;
                        image.onerror = () => reject(new Error('キャプチャ画像の読み込みに失敗しました。'));
                        image.src = dataUrl;
                    });
                    const sx = image.width / window.innerWidth;
                    const sy = image.height / window.innerHeight;
                    ctx.drawImage(image, left * sx, top * sy, width * sx, height * sy,
                        x * scale, y * scale, width * scale, height * scale);
                    rowHeight = rowHeight ? Math.min(rowHeight, height) : height;
                    x += width;
                }
                y += rowHeight;
            }
            return canvas.toDataURL('image/png');
        } finally {
            scrollPositions.forEach(([element, left, top]) => {
                element.scrollLeft = left;
                element.scrollTop = top;
            });
            window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
            sidebar.style.visibility = sidebarVisibility;
            toggleBtn.style.visibility = toggleVisibility;
        }
    }

    // 5. ログ追加・復元の制御

    // 単一のログをサイドバーに追加し、必要に応じてIndexedDBに保存する共通関数
    let addQueue = Promise.resolve();
    function addLogToSidebar(postEl, isFromRestore = false, savedHtml = null) {
        const result = addQueue.then(() => addLogToSidebarNow(postEl, isFromRestore, savedHtml));
        addQueue = result.catch(() => {});
        return result;
    }

    async function addLogToSidebarNow(postEl, isFromRestore = false, savedHtml = null) {
        if (!postEl) return { status: 'error' };

        // 重複チェック
        // 1. サイドバー上に既に表示されているか
        if (Array.from(content.querySelectorAll('.whetra-sidebar-log-wrapper'))
            .some(wrapper => wrapper.dataset.postId === postEl.id)) {
            return { status: 'already_exists' };
        }

        // 2. 復元時以外で、IndexedDB内に既に存在するか
        if (!isFromRestore) {
            try {
                const db = await openDB();
                const existing = await getLog(db, postEl.id);
                if (existing) {
                    return { status: 'already_exists' };
                }
            } catch (err) {
                console.error('[WhetraLogGetter] Failed to check existing log in DB:', err);
                throw err;
            }
        }

        let finalHtml = savedHtml;

        if (!finalHtml) {
            postEl.scrollIntoView({ behavior: 'instant', block: 'start' });
            await new Promise(resolve => setTimeout(resolve, 120));
            // 新規追加の場合: 画像をBase64に変換した上でHTMLを作成

            // 1. post要素を複製
            const clonedPost = postEl.cloneNode(true);

            clonedPost.querySelectorAll(ACTIONS_SELECTOR).forEach(actions => actions.remove());
            clonedPost.querySelectorAll('.chat_data').forEach(disableLinks);

            const originalDetails = Array.from(postEl.querySelectorAll('details'));
            const detailsStates = originalDetails.map(detail => detail.open);
            originalDetails.forEach(detail => { detail.open = true; });
            clonedPost.querySelectorAll('details').forEach(detail => { detail.open = true; });
            try {
                const selector = '.icon img, .chat_nakami img';
                const originals = Array.from(postEl.querySelectorAll(selector))
                    .filter(image => !image.closest(ACTIONS_SELECTOR));
                const clones = clonedPost.querySelectorAll(selector);
                await withHiddenCharaArea(async () => {
                    for (let i = 0; i < originals.length; i++) {
                        clones[i].src = await convertImageWithTabCapture(originals[i]);
                        clones[i].removeAttribute('srcset');
                        clones[i].removeAttribute('sizes');
                        const picture = clones[i].closest('picture');
                        if (picture) picture.querySelectorAll('source').forEach(source => source.remove());
                    }
                });
            } finally {
                originalDetails.forEach((detail, i) => { detail.open = detailsStates[i]; });
            }

            await addReplyQuotes(postEl, clonedPost);
            finalHtml = clonedPost.innerHTML;

            // 5. IndexedDBへの保存 (新規追加時のみ)
            if (!isFromRestore) {
                try {
                    const db = await openDB();
                    await saveLog(db, {
                        id: postEl.id,
                        html: finalHtml,
                        addedAt: Date.now()
                    });
                } catch (err) {
                    console.error('[WhetraLogGetter] Failed to save log to IndexedDB:', err);
                    throw err;
                }
            }
        }

        // 4. ラッパー（外枠）を作成し、削除ボタンを取り付ける
        const logWrapper = document.createElement('div');
        logWrapper.className = 'whetra-sidebar-log-wrapper';
        logWrapper.setAttribute('data-post-id', postEl.id);

        // クローンされた内容を再現するダミーの post 要素を作成
        const postContainer = document.createElement('div');
        postContainer.className = 'post';
        postContainer.innerHTML = finalHtml;

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'whetra-log-delete-btn';
        deleteBtn.innerHTML = '&times;'; // ×マーク
        deleteBtn.title = 'このログを削除';

        deleteBtn.addEventListener('click', async () => {
            logWrapper.remove();
            updatePlaceholderVisibility();

            // IndexedDBから削除
            try {
                const db = await openDB();
                await deleteLog(db, postEl.id);
                await updateOverLimitNotice();
            } catch (err) {
                console.error('[whetranLogGetter] Failed to delete log from IndexedDB:', err);
            }
        });

        logWrapper.appendChild(postContainer);
        logWrapper.appendChild(deleteBtn);

        // 5. サイドバーのコンテンツ領域に追加（新着順: 新規追加時は先頭に挿入、復元時は末尾に追加）
        if (!isFromRestore) {
            const firstLog = content.querySelector('.whetra-sidebar-log-wrapper');
            if (firstLog) {
                content.insertBefore(logWrapper, firstLog);
            } else {
                content.appendChild(logWrapper);
            }
        } else {
            content.appendChild(logWrapper);
        }

        // サイドバーの表示件数を最新20件に制限
        const currentLogs = content.querySelectorAll('.whetra-sidebar-log-wrapper');
        if (currentLogs.length > MAX_SIDEBAR_LOGS) {
            for (let i = MAX_SIDEBAR_LOGS; i < currentLogs.length; i++) {
                currentLogs[i].remove();
            }
        }

        // プレースホルダーの状態更新
        updatePlaceholderVisibility();

        return { status: 'added' };
    }

    // 単一の投稿に「ログ追加」ボタンを挿入する関数
    function injectLogButton(postEl) {
        if (!isPost(postEl)) return;
        const actionsEl = postEl.querySelector(ACTIONS_SELECTOR);
        if (!actionsEl) return;

        // 既にボタンが追加されている場合はスキップ
        if (actionsEl.querySelector('.whetra-add-log-btn')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'whetra-add-log-btn';
        btn.textContent = '+';
        btn.title = 'ログ追加';
        btn.setAttribute('aria-label', 'ログ追加');

        // ボタン列の最後（返信ボタンの右）に追加
        actionsEl.appendChild(btn);
    }

    // 既存のすべての投稿にボタンを追加
    function initLogButtons() {
        document.querySelectorAll(POST_SELECTOR).forEach(injectLogButton);
    }

    // 新しい投稿が動的に追加されたかを監視する MutationObserver
    function observeNewPosts() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach(mutation => {
                if (mutation.type === 'attributes') {
                    if (!mutation.target.closest('#whetra-log-getter-sidebar')) {
                        const post = findPost(mutation.target);
                        if (post) injectLogButton(post);
                    }
                    return;
                }
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType !== Node.ELEMENT_NODE) return;

                    if (node.closest('#whetra-log-getter-sidebar')) return;
                    const parentPost = findPost(node);
                    if (parentPost) injectLogButton(parentPost);
                    node.querySelectorAll(POST_SELECTOR).forEach(injectLogButton);
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'id']
        });
    }

    // プレースホルダーの表示/非表示を更新する関数
    function updatePlaceholderVisibility() {
        const hasLogs = content.querySelectorAll('.whetra-sidebar-log-wrapper').length > 0;
        if (hasLogs) {
            placeholder.style.display = 'none';
        } else {
            placeholder.style.display = 'block';
        }
    }

    // 20件超え案内通知の更新関数
    async function updateOverLimitNotice() {
        if (!overLimitNotice) return;
        try {
            const db = await openDB();
            const logs = await getAllLogs(db);
            const totalCount = logs.length;
            if (totalCount > MAX_SIDEBAR_LOGS) {
                overLimitNotice.style.display = 'block';
                overLimitNotice.innerHTML = `※保存ログが <strong>全${totalCount}件</strong> あります。<br>（サイドバーには最新20件を表示中。古いログの確認や出力は上のボタンから移行してください）`;
            } else {
                overLimitNotice.style.display = 'none';
            }
        } catch (err) {
            console.error('[whetranLogGetter] Failed to update over limit notice:', err);
        }
    }

    // IndexedDBからログを読み込んでサイドバーに復元する関数
    async function restoreLogsFromDB() {
        try {
            const db = await openDB();
            const logs = await getAllLogs(db);

            // 保存日時 (addedAt) で降順ソート（新しい順）
            logs.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));

            // 最新20件のみサイドバーに表示
            const recentLogs = logs.slice(0, MAX_SIDEBAR_LOGS);

            for (const log of recentLogs) {
                // 復元用のダミー post 要素を作成
                const dummyPost = document.createElement('div');
                dummyPost.id = log.id;

                await addLogToSidebar(dummyPost, true, log.html);
            }
        } catch (err) {
            console.error('[whetranLogGetter] Failed to restore logs from IndexedDB:', err);
        }
    }

    // 6. イベント登録
    // ログ追加ボタンのクリック検知（イベント委譲）
    document.body.addEventListener('click', async (e) => {
        if (!e.target.classList.contains('whetra-add-log-btn')) return;

        const postEl = findPost(e.target.parentElement);
        if (!postEl) return;

        const button = e.target;
        const setState = (state, label) => {
            button.dataset.state = state;
            button.title = label;
            button.setAttribute('aria-label', label);
        };
        setState('adding', '追加中...');
        button.disabled = true;

        try {
            const result = await addLogToSidebar(postEl);
            await updateOverLimitNotice();

            if (result && result.status === 'already_exists') {
                setState('already_exists', '既に追加されています');
                setTimeout(() => {
                    setState('', 'ログ追加');
                    button.disabled = false;
                }, 1500);
            } else {
                setState('added', '追加完了');
                setTimeout(() => {
                    setState('', 'ログ追加');
                    button.disabled = false;
                }, 1000);
            }
        } catch (err) {
            console.error('[WhetraLogGetter] Failed to add log:', err);
            alert(`ログの追加に失敗しました: ${err.message}`);
            setState('error', '追加に失敗しました');
            setTimeout(() => {
                setState('', 'ログ追加');
                button.disabled = false;
            }, 1000);
        }
    });

    // 7. ログ整理＆HTML出力モード関連のロジック
    let organizerOverlay = null;
    let allSavedLogs = [];
    let originalSidebarState = false; // 整理画面を開く前のサイドバーの開閉状態
    let organizerLeftDisplayLimit = 20; // 左側パネルの表示件数リミット

    // 複数ログプロジェクト管理
    let logProjects = [
        { id: 'proj_1', name: 'ログ1', items: [] }
    ];
    let currentProjectId = 'proj_1';

    // 現在アクティブなプロジェクトを取得するヘルパー関数
    function getCurrentProject() {
        let proj = logProjects.find(p => p.id === currentProjectId);
        if (!proj) {
            if (logProjects.length === 0) {
                logProjects.push({ id: 'proj_1', name: 'ログ1', items: [] });
            }
            proj = logProjects[0];
            currentProjectId = proj.id;
        }
        return proj;
    }

    // 現在のプロジェクト一覧とアクティブIDをIndexedDBに保存する関数
    async function saveCurrentProjectsToDB() {
        try {
            const db = await openDB();
            await saveProjectsToDB(db, logProjects, currentProjectId);
        } catch (err) {
            console.error('[whetranLogGetter] Failed to save projects to IndexedDB:', err);
        }
    }

    // 整理画面（オーバーレイ）のDOMを作成
    function createOrganizerOverlay() {
        if (organizerOverlay) return;

        organizerOverlay = document.createElement('div');
        organizerOverlay.id = 'whetra-organizer-overlay';

        // 上部ヘッダー (比率 1)
        const orgHeader = document.createElement('div');
        orgHeader.className = 'whetra-org-header';

        const orgTitle = document.createElement('h2');
        orgTitle.className = 'whetra-org-title';
        orgTitle.textContent = 'WhetraLogGetter - ログ整理＆HTML出力';
        orgHeader.appendChild(orgTitle);

        const orgActions = document.createElement('div');
        orgActions.className = 'whetra-org-actions';

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'whetra-org-btn whetra-org-btn-secondary';
        closeBtn.textContent = '閉じる（ログ収集に戻る）';
        closeBtn.addEventListener('click', closeOrganizer);
        orgActions.appendChild(closeBtn);

        orgHeader.appendChild(orgActions);
        organizerOverlay.appendChild(orgHeader);

        // 下部ボディ (比率 4)
        const orgBody = document.createElement('div');
        orgBody.className = 'whetra-org-body';

        // 下部左側パネル (収集済みログ一覧)
        const leftPanel = document.createElement('div');
        leftPanel.className = 'whetra-org-panel whetra-org-panel-left';

        const leftHeader = document.createElement('div');
        leftHeader.className = 'whetra-org-panel-header';
        leftHeader.innerHTML = '<span>収集済みログ一覧</span>';
        leftPanel.appendChild(leftHeader);

        // 左パネル上部のツールバー（全追加ボタン）
        const leftToolbar = document.createElement('div');
        leftToolbar.className = 'whetra-org-left-toolbar';

        const addAllLeftBtn = document.createElement('button');
        addAllLeftBtn.type = 'button';
        addAllLeftBtn.className = 'whetra-org-btn-add-all-left';
        addAllLeftBtn.textContent = 'IDが小さいものから全て出力に追加';
        addAllLeftBtn.addEventListener('click', async () => {
            const currentProj = getCurrentProject();
            // 全プロジェクト横断で使用済みIDを収集
            const allUsedIdSet = new Set();
            logProjects.forEach(p => (p.items || []).forEach(it => allUsedIdSet.add(it.id)));
            const availableLogs = allSavedLogs.filter(log => !allUsedIdSet.has(log.id));
            if (availableLogs.length === 0) {
                alert('追加可能な収集済みログがありません。');
                return;
            }

            const ok = confirm(`収集済みのログ（全${availableLogs.length}件）を、IDが小さい順（古い順）に現在のログ「${currentProj.name}」の出力対象に追加しますか？`);
            if (!ok) return;

            // IDが小さい順（数値昇順）にソートして追加
            const sorted = [...availableLogs].sort(comparePostIds);

            sorted.forEach(log => {
                if (!allUsedIdSet.has(log.id)) {
                    currentProj.items.push({
                        id: log.id,
                        html: log.html,
                        addedAt: log.addedAt || Date.now()
                    });
                    allUsedIdSet.add(log.id);
                }
            });
            await saveCurrentProjectsToDB();
            renderOrganizerPanels();
            // 右パネルを最下部までスクロール
            const rc = document.getElementById('whetra-org-right-content');
            if (rc) rc.scrollTop = rc.scrollHeight;
        });

        leftToolbar.appendChild(addAllLeftBtn);
        leftPanel.appendChild(leftToolbar);

        const leftContent = document.createElement('div');
        leftContent.className = 'whetra-org-panel-content';
        leftContent.id = 'whetra-org-left-content';
        leftPanel.appendChild(leftContent);

        // 下部右側パネル (保存・出力対象項目)
        const rightPanel = document.createElement('div');
        rightPanel.className = 'whetra-org-panel whetra-org-panel-right';

        const rightHeader = document.createElement('div');
        rightHeader.className = 'whetra-org-panel-header';
        rightHeader.innerHTML = '<span>出力対象項目（保存項目）</span>';
        rightPanel.appendChild(rightHeader);

        // 右パネル上部の操作パネル
        const controlPanel = document.createElement('div');
        controlPanel.className = 'whetra-org-control-panel';

        // 上段：プルダウン ＋ 新規ログ作成ボタン ＋ 現在のログを削除ボタン
        const row1 = document.createElement('div');
        row1.className = 'whetra-org-control-row';

        const projSelect = document.createElement('select');
        projSelect.id = 'whetra-org-project-select';
        projSelect.className = 'whetra-org-select';
        projSelect.addEventListener('change', async () => {
            currentProjectId = projSelect.value;
            await saveCurrentProjectsToDB();
            renderOrganizerPanels();
        });

        const newProjBtn = document.createElement('button');
        newProjBtn.type = 'button';
        newProjBtn.className = 'whetra-org-btn-new-proj';
        newProjBtn.textContent = '新規ログ作成';
        newProjBtn.addEventListener('click', async () => {
            const inputName = prompt('新規ログの名前を入力してください:', '新規ログ');
            if (inputName === null) return; // キャンセル
            const baseName = inputName.trim() || '新規ログ';

            // 重複名の連番処理
            const existingNames = new Set(logProjects.map(p => p.name));
            let finalName = baseName;
            if (existingNames.has(finalName)) {
                let counter = 2;
                while (existingNames.has(`${baseName} - ${counter}`)) {
                    counter++;
                }
                finalName = `${baseName} - ${counter}`;
            }

            const newId = 'proj_' + Date.now();
            logProjects.push({
                id: newId,
                name: finalName,
                items: []
            });
            currentProjectId = newId;
            await saveCurrentProjectsToDB();
            renderOrganizerPanels();
        });

        const deleteProjBtn = document.createElement('button');
        deleteProjBtn.type = 'button';
        deleteProjBtn.className = 'whetra-org-btn-delete-proj';
        deleteProjBtn.textContent = 'このログを削除';
        deleteProjBtn.addEventListener('click', async () => {
            const currentProj = getCurrentProject();
            const ok = confirm(`現在選択中のログ「${currentProj.name}」（全${currentProj.items.length}件）の編集データを削除しますか？\n\n※収集済みのログ本体（IndexedDBおよびサイドバー）は削除されません。`);
            if (!ok) return;

            logProjects = logProjects.filter(p => p.id !== currentProj.id);
            if (logProjects.length === 0) {
                logProjects = [{ id: 'proj_' + Date.now(), name: 'ログ1', items: [] }];
            }
            currentProjectId = logProjects[0].id;
            await saveCurrentProjectsToDB();
            renderOrganizerPanels();
        });

        row1.appendChild(projSelect);
        row1.appendChild(newProjBtn);
        row1.appendChild(deleteProjBtn);

        // 3段目：名称入力欄 ＋ 名前を保存ボタン
        const row3 = document.createElement('div');
        row3.className = 'whetra-org-control-row';

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.id = 'whetra-org-project-name-input';
        nameInput.className = 'whetra-org-input';
        nameInput.placeholder = 'ログ名称';

        const saveNameBtn = document.createElement('button');
        saveNameBtn.type = 'button';
        saveNameBtn.className = 'whetra-org-btn-save-name';
        saveNameBtn.textContent = '名前を保存';
        saveNameBtn.addEventListener('click', async () => {
            const currentProj = getCurrentProject();
            const newName = nameInput.value.trim();
            if (newName) {
                currentProj.name = newName;
                await saveCurrentProjectsToDB();
                renderOrganizerPanels();
                saveNameBtn.textContent = '保存完了';
                setTimeout(() => {
                    saveNameBtn.textContent = '名前を保存';
                }, 1000);
            }
        });

        row3.appendChild(nameInput);
        row3.appendChild(saveNameBtn);

        // 2段目：ダミーpost追加（テキスト入力欄 ＋ 追加ボタン）
        const row2 = document.createElement('div');
        row2.className = 'whetra-org-control-row';

        const dummyInput = document.createElement('input');
        dummyInput.type = 'text';
        dummyInput.className = 'whetra-org-input';
        dummyInput.placeholder = 'ダミーpostの本文を入力';

        const addDummyBtn = document.createElement('button');
        addDummyBtn.type = 'button';
        addDummyBtn.className = 'whetra-org-btn-add-dummy';
        addDummyBtn.textContent = 'ダミーpost追加';
        addDummyBtn.addEventListener('click', async () => {
            const text = dummyInput.value.trim();
            if (!text) return;

            const currentProj = getCurrentProject();
            const dummyHtml = `<div class="post-content-area"><div class="post-body">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</div></div>`;

            currentProj.items.push({
                id: 'post-dummy',
                html: dummyHtml,
                addedAt: Date.now()
            });

            dummyInput.value = '';
            await saveCurrentProjectsToDB();
            renderOrganizerPanels();
            // 右パネルを最下部までスクロール
            const rc = document.getElementById('whetra-org-right-content');
            if (rc) rc.scrollTop = rc.scrollHeight;
        });

        row2.appendChild(dummyInput);
        row2.appendChild(addDummyBtn);

        // 4段目：HTMLとしてダウンロードボタン
        const row4 = document.createElement('div');
        row4.className = 'whetra-org-control-row';

        const downloadBtn = document.createElement('button');
        downloadBtn.type = 'button';
        downloadBtn.className = 'whetra-org-btn-download-panel';
        downloadBtn.textContent = 'HTMLとしてダウンロード';
        downloadBtn.addEventListener('click', exportToHTML);

        row4.appendChild(downloadBtn);

        controlPanel.appendChild(row1);
        controlPanel.appendChild(row2);
        controlPanel.appendChild(row3);
        controlPanel.appendChild(row4);
        rightPanel.appendChild(controlPanel);

        const rightContent = document.createElement('div');
        rightContent.className = 'whetra-org-panel-content';
        rightContent.id = 'whetra-org-right-content';
        rightPanel.appendChild(rightContent);

        orgBody.appendChild(leftPanel);
        orgBody.appendChild(rightPanel);
        organizerOverlay.appendChild(orgBody);

        document.body.appendChild(organizerOverlay);
    }

    // 整理画面を開く
    async function openOrganizer() {
        createOrganizerOverlay();

        // 現在のサイドバーの状態を記録して閉じる（一時的なので保存フラグはfalse）
        originalSidebarState = isCollapsed;
        if (!isCollapsed) {
            applySidebarState(true, false);
        }

        // トグルボタンを隠す (整理画面の裏に隠れるが、念のため非表示にする)
        toggleBtn.style.display = 'none';

        // 表示リミットを初期値（20件）にリセット
        organizerLeftDisplayLimit = 20;

        // IndexedDBから最新のログデータとプロジェクト状態を読み込む
        try {
            const db = await openDB();
            allSavedLogs = await getAllLogs(db);
            // 新着順（降順: 新しいものが上）にソート
            allSavedLogs.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));

            // プロジェクト状態の復元
            const savedState = await loadProjectsFromDB(db);
            if (savedState && savedState.projects && savedState.projects.length > 0) {
                // 旧形式データのHTML補完マイグレーション
                const logMap = new Map(allSavedLogs.map(l => [l.id, l]));
                logProjects = savedState.projects.map(p => {
                    const validItems = (p.items || []).map(it => {
                        if (!it.html && logMap.has(it.id)) {
                            return { id: it.id, html: logMap.get(it.id).html, addedAt: it.addedAt || logMap.get(it.id).addedAt };
                        }
                        return it;
                    });
                    return {
                        id: p.id,
                        name: p.name,
                        items: validItems
                    };
                });
                currentProjectId = savedState.activeProjectId;
            } else if (!logProjects || logProjects.length === 0) {
                logProjects = [{ id: 'proj_1', name: 'ログ1', items: [] }];
                currentProjectId = 'proj_1';
            }
        } catch (err) {
            console.error('[whetranLogGetter] Failed to load logs/projects for organizer:', err);
            allSavedLogs = [];
        }

        // 整理画面を表示
        organizerOverlay.classList.add('active');

        // パネルを描画
        renderOrganizerPanels();
    }

    // 整理画面を閉じる
    function closeOrganizer() {
        if (!organizerOverlay) return;
        organizerOverlay.classList.remove('active');

        // トグルボタンを表示に戻す
        toggleBtn.style.display = 'flex';

        // サイドバーを元の開閉状態に戻す（一時的な復元なので保存フラグはfalse）
        applySidebarState(originalSidebarState, false);
    }

    // パネルのレンダリング
    function renderOrganizerPanels() {
        const leftContent = document.getElementById('whetra-org-left-content');
        const rightContent = document.getElementById('whetra-org-right-content');
        const projSelect = document.getElementById('whetra-org-project-select');
        const nameInput = document.getElementById('whetra-org-project-name-input');

        if (!leftContent || !rightContent) return;

        const currentProj = getCurrentProject();
        // 全プロジェクト横断で使用済みIDを収集（左パネルから除外するため）
        const allUsedIdSet = new Set();
        logProjects.forEach(p => (p.items || []).forEach(it => allUsedIdSet.add(it.id)));

        // 1. 操作パネルのUI同期
        if (projSelect) {
            projSelect.innerHTML = '';
            logProjects.forEach(proj => {
                const opt = document.createElement('option');
                opt.value = proj.id;
                opt.textContent = `${proj.name} (${proj.items.length}件)`;
                if (proj.id === currentProj.id) {
                    opt.selected = true;
                }
                projSelect.appendChild(opt);
            });
        }

        if (nameInput) {
            nameInput.value = currentProj.name;
        }

        leftContent.innerHTML = '';
        rightContent.innerHTML = '';

        // 2. 未選択ログ（左側候補: どのプロジェクトにも含まれていないもの）の抽出
        const availableLogs = allSavedLogs.filter(log => !allUsedIdSet.has(log.id));
        const logsToDisplay = availableLogs.slice(0, organizerLeftDisplayLimit);

        // 左側パネルの描画
        logsToDisplay.forEach(log => {
            const card = document.createElement('div');
            card.className = 'whetra-org-item-card';

            const postContainer = document.createElement('div');
            postContainer.className = 'post';
            postContainer.innerHTML = log.html;

            const moveBtn = document.createElement('button');
            moveBtn.type = 'button';
            moveBtn.className = 'whetra-org-action-btn whetra-org-btn-move';
            moveBtn.textContent = '保存項目に移行';
            moveBtn.addEventListener('click', async () => {
                // 現在のプロジェクトに既にある場合はスキップ（安全チェック）
                const currentItemIds = new Set(currentProj.items.map(it => it.id));
                if (!currentItemIds.has(log.id)) {
                    currentProj.items.push({
                        id: log.id,
                        html: log.html,
                        addedAt: log.addedAt || Date.now()
                    });
                }
                await saveCurrentProjectsToDB();
                renderOrganizerPanels();
                // 右パネルを最下部までスクロール
                const rc = document.getElementById('whetra-org-right-content');
                if (rc) rc.scrollTop = rc.scrollHeight;
            });

            card.appendChild(postContainer);
            card.appendChild(moveBtn);
            leftContent.appendChild(card);
        });

        // 20件以上ある場合、「さらに20件を読み込む」ボタンを追加
        if (availableLogs.length > organizerLeftDisplayLimit) {
            const remainingCount = availableLogs.length - organizerLeftDisplayLimit;
            const loadMoreBtn = document.createElement('button');
            loadMoreBtn.type = 'button';
            loadMoreBtn.className = 'whetra-org-load-more-btn';
            loadMoreBtn.textContent = `さらに20件を読み込む (残り ${remainingCount} 件)`;
            loadMoreBtn.addEventListener('click', () => {
                organizerLeftDisplayLimit += 20;
                renderOrganizerPanels();
            });
            leftContent.appendChild(loadMoreBtn);
        }

        // 3. 選択済みログ（右側保存項目: プロジェクト独立データから描画）
        currentProj.items.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'whetra-org-item-card';

            const postContainer = document.createElement('div');
            postContainer.className = 'post';
            postContainer.innerHTML = item.html;

            const btnGroup = document.createElement('div');
            btnGroup.className = 'whetra-org-card-btn-group';

            // 「上に1つ移動」ボタン
            const moveUpBtn = document.createElement('button');
            moveUpBtn.type = 'button';
            moveUpBtn.className = 'whetra-org-btn-order';
            moveUpBtn.textContent = '▲ 上に1つ移動';
            moveUpBtn.disabled = (index === 0);
            moveUpBtn.addEventListener('click', async () => {
                if (index > 0) {
                    const temp = currentProj.items[index];
                    currentProj.items[index] = currentProj.items[index - 1];
                    currentProj.items[index - 1] = temp;
                    await saveCurrentProjectsToDB();
                    renderOrganizerPanels();
                }
            });

            // 「下に1つ移動」ボタン
            const moveDownBtn = document.createElement('button');
            moveDownBtn.type = 'button';
            moveDownBtn.className = 'whetra-org-btn-order';
            moveDownBtn.textContent = '▼ 下に1つ移動';
            moveDownBtn.disabled = (index === currentProj.items.length - 1);
            moveDownBtn.addEventListener('click', async () => {
                if (index < currentProj.items.length - 1) {
                    const temp = currentProj.items[index];
                    currentProj.items[index] = currentProj.items[index + 1];
                    currentProj.items[index + 1] = temp;
                    await saveCurrentProjectsToDB();
                    renderOrganizerPanels();
                }
            });

            // 「この項目を削除」ボタン
            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'whetra-org-action-btn whetra-org-btn-delete';
            deleteBtn.textContent = 'この項目を削除';
            deleteBtn.addEventListener('click', async () => {
                currentProj.items.splice(index, 1);
                await saveCurrentProjectsToDB();
                renderOrganizerPanels();
            });

            btnGroup.appendChild(moveUpBtn);
            btnGroup.appendChild(moveDownBtn);
            btnGroup.appendChild(deleteBtn);

            card.appendChild(postContainer);
            card.appendChild(btnGroup);
            rightContent.appendChild(card);
        });

        // パネルヘッダーのカウント更新
        const leftHeader = document.querySelector('.whetra-org-panel-left .whetra-org-panel-header span');
        const rightHeader = document.querySelector('.whetra-org-panel-right .whetra-org-panel-header span');
        if (leftHeader) {
            leftHeader.textContent = `収集済みログ一覧 (${logsToDisplay.length} / ${availableLogs.length} 件)`;
        }
        if (rightHeader) {
            rightHeader.textContent = `出力対象項目（${currentProj.name}） (${currentProj.items.length} 件)`;
        }
    }

    // HTMLとして出力
    function exportToHTML() {
        const currentProj = getCurrentProject();

        if (currentProj.items.length === 0) {
            alert(`出力対象項目（${currentProj.name}）が空です。左側から項目を選択してください。`);
            return;
        }

        // プロジェクト内の独立した items データをそのまま使用
        const exportLogs = currentProj.items;

        // チャットを再現するための埋め込みCSS
        const embeddedStyles = `
            body {
                background: linear-gradient(to bottom, #6494aa, #22aa7a);
                background-attachment: fixed;
                min-height: 100vh;
                color: #000;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                margin: 0;
                padding: 40px 20px;
                display: flex;
                justify-content: center;
                box-sizing: border-box;
            }
            .log-title {
                color: #000;
                font-size: 1.5em;
                font-weight: bold;
                text-align: center;
                margin: 0 0 10px 0;
                padding-bottom: 15px;
                border-bottom: 1px solid rgba(0, 0, 0, 0.2);
                letter-spacing: 0.05em;
                word-break: break-word;
            }
            .log-container {
                width: 100%;
                max-width: 800px;
                padding: 30px;
                display: flex;
                flex-direction: column;
                gap: 20px;
                box-sizing: border-box;
            }
            .post {
                display: grid;
                grid-template-columns: auto minmax(0, 1fr);
                gap: 2px 15px;
                padding: 15px;
                background: #fff;
                border: 1px solid rgba(0, 0, 0, 0.15);
                border-radius: 8px;
                word-wrap: break-word;
                color: #000;
            }
            .post .icon img {
                width: 48px;
                height: 48px;
                object-fit: cover;
                flex-shrink: 0;
                border-radius: 4px;
            }
            .post > .icon {
                grid-row: 1 / span 2;
            }
            .post > .chat_data, .post > .chat_nakami {
                grid-column: 2;
            }
            .post > .chat_data {
                border-bottom: 1px solid rgba(0, 0, 0, 0.2);
                padding-bottom: 4px;
                margin-bottom: 4px;
            }
            .post .chat_data {
                color: #555;
            }
            .post .chat_data .chat_name {
                color: #000;
                font-size: 1.1em;
                font-weight: bold;
            }
            .post .chat_data .chat_time {
                color: inherit;
            }
            .post-content-area {
                flex-grow: 1;
            }
            .post strong {
                font-size: 1.0em;
                margin-right: 10px;
            }
            .post a {
                color: inherit;
            }
            .post em {
                color: inherit;
                font-size: 0.8em;
                font-style: normal;
            }
            .post-body {
                margin-top: 2px;
                font-size: 0.95em;
                line-height: 1.35;
                word-break: break-word;
                overflow-wrap: break-word;
                color: #000;
            }
            .chat_nakami img, .post-body img {
                max-width: 100%;
            }
            .reply-to {
                margin: 2px 0 4px 0;
                font-size: 0.85em;
            }
            .reply-to span.reply-to-text {
                color: inherit;
                font-size: 0.85em;
                text-decoration: none;
                display: inline-block;
                margin-right: 6px;
            }
            .whetra-reply-quote {
                background: #eee;
                border-left: 3px solid #888;
                border-radius: 4px;
                padding: 5px 8px;
                margin: 4px 0 6px 0;
                font-size: 0.68em;
                color: #000;
                box-sizing: border-box;
            }
            .whetra-reply-quote-header {
                margin-bottom: 2px;
                display: flex;
                gap: 6px;
                align-items: baseline;
                flex-wrap: wrap;
            }
            .whetra-reply-quote-header strong {
                font-size: 0.95em;
                margin-right: 0 !important;
            }
            .whetra-reply-quote-header em {
                color: inherit;
                font-size: 0.85em;
                font-style: normal;
            }
            .whetra-reply-quote-body {
                color: #000;
                line-height: 1.35;
                word-break: break-word;
                overflow-wrap: anywhere;
                white-space: pre-wrap;
                display: -webkit-box;
                -webkit-box-orient: vertical;
                -webkit-line-clamp: 2;
                overflow: hidden;
            }
        `;

        // 特殊文字エスケープヘルパー
        const escapedProjName = currentProj.name
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');

        // 出力時に投稿内のリンクを無効化
        let logsHtml = '';
        exportLogs.forEach(log => {
            const tempDiv = document.createElement('div');
            tempDiv.className = 'post';
            tempDiv.id = log.id;
            tempDiv.innerHTML = log.html;
            disableLinks(tempDiv);
            logsHtml += tempDiv.outerHTML + '\n';
        });

        const fullHtml = `<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <title>Whetra ログ出力結果 - ${escapedProjName}</title>
    <style>
        ${embeddedStyles}
    </style>
</head>
<body>
    <div class="log-container">
        <h1 class="log-title">${escapedProjName}</h1>
        ${logsHtml}
    </div>
</body>
</html>`;

        // Blobの作成とダウンロード実行
        const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        // ファイル名に現在の日時とログ名を付与
        const now = new Date();
        const dateString = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}_${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`;
        // ファイル名に使用できない記号を除去
        const safeProjName = currentProj.name.replace(/[\\/:*?"<>|]/g, '_');
        link.href = url;
        link.setAttribute('download', `whetra_logs_${safeProjName}_${dateString}.html`);

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        // ダウンロード完了後の削除確認ダイアログ
        setTimeout(async () => {
            const targetIds = currentProj.items.map(it => it.id);
            const count = targetIds.length;

            // 1. 収集済みログ一覧（本体）からの削除確認
            const okDeleteLogs = confirm(`「${currentProj.name}」としてダウンロードしたログ（全${count}件）を、収集済みログ一覧から削除しますか？\n\n※OKを押すと、IndexedDBおよびサイドバーから該当ログが削除されます。`);

            if (okDeleteLogs) {
                try {
                    const db = await openDB();
                    // IndexedDBから削除
                    for (const id of targetIds) {
                        await deleteLog(db, id);
                    }
                    // サイドバーDOMから削除
                    targetIds.forEach(id => {
                        const el = Array.from(content.querySelectorAll('.whetra-sidebar-log-wrapper'))
                            .find(wrapper => wrapper.dataset.postId === id);
                        if (el) el.remove();
                    });
                    updatePlaceholderVisibility();
                    await updateOverLimitNotice();

                    // 最新ログを再読み込み
                    allSavedLogs = await getAllLogs(db);
                    allSavedLogs.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
                } catch (err) {
                    console.error('[whetranLogGetter] Failed to delete exported logs:', err);
                    alert('ログの削除中にエラーが発生しました。');
                }
            }

            // 2. 当該ログの編集データ（プロジェクト枠）の削除確認
            const okDeleteProj = confirm(`現在編集中のログ「${currentProj.name}」の編集データ（プロジェクト枠）も削除しますか？\n\n※OKを押すと、プルダウンの選択肢からこのログが削除されます。`);

            if (okDeleteProj) {
                logProjects = logProjects.filter(p => p.id !== currentProj.id);
                if (logProjects.length === 0) {
                    logProjects = [{ id: 'proj_' + Date.now(), name: 'ログ1', items: [] }];
                }
                currentProjectId = logProjects[0].id;
            }

            // 状態をIndexedDBに保存して再描画
            await saveCurrentProjectsToDB();
            renderOrganizerPanels();
        }, 300);
    }

    // ドキュメントに追加
    document.body.appendChild(sidebar);
    document.body.appendChild(toggleBtn);

    // 初期化実行
    async function init() {
        initLogButtons();
        observeNewPosts();
        applySidebarState(isCollapsed, false);
        await restoreLogsFromDB();
        await updateOverLimitNotice();
    }
    init();
})();
