/**
 * Background service worker for Sample Chrome Extension
 * Handles extension lifecycle events and sidebar toggle functionality
 */

/**
 * Extension installation handler
 * Logs when the extension is first installed or updated
 */
chrome.runtime.onInstalled.addListener(() => {
    console.log("chat-sidebar-extension installed.");
});

/**
 * Extension icon click handler
 * Toggles the sidebar visibility in the active tab
 */
chrome.action.onClicked.addListener(async (tab) => {
    // Validate that we have a tab ID
    if (!tab.id) {
        console.warn("Cannot toggle sidebar: tab.id is undefined");
        return;
    }

    try {
        const response = await chrome.tabs.sendMessage(tab.id, { type: "SIDEBAR_TOGGLE" });
        console.log("Sidebar toggled:", response);
    } catch (error) {
        // This can happen if the content script hasn't loaded yet
        console.warn("Toggle failed. Is content script loaded?", error);
    }
});
