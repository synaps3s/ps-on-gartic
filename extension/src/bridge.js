// The only file that runs on Chrome's side instead of Gartic's page: it
// tells the rest where the extension's own files (the fonts) are.

document.documentElement.dataset.psOnGarticBase = chrome.runtime.getURL('');
