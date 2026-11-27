// Isolated-world script: passes the extension's base URL (fonts) to the page.

document.documentElement.dataset.psOnGarticBase = chrome.runtime.getURL('');
