/**
 * Options page script for Sample Chrome Extension
 * Manages the API base URL configuration
 */

// Constants
const SAVE_SUCCESS_MESSAGE = "API URL saved successfully!";
const SAVE_DURATION_MS = 2000;

// DOM elements
const apiBaseInput = document.getElementById("apiBase");
const saveButton = document.getElementById("saveApi");

/**
 * Loads and restores saved API settings from Chrome storage
 */
async function loadSavedSettings() {
    try {
        const { apiBaseUrl = "" } = await chrome.storage.sync.get(["apiBaseUrl"]);
        if (apiBaseInput) {
            apiBaseInput.value = apiBaseUrl;
        }
    } catch (error) {
        console.error("Failed to load saved settings:", error);
    }
}

/**
 * Displays a temporary success message to the user
 * @param {string} message - The message to display
 */
function showSuccessMessage(message) {
    const messageElement = document.createElement("div");
    messageElement.textContent = message;
    messageElement.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4caf50;
        color: white;
        padding: 12px 24px;
        border-radius: 4px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        z-index: 1000;
        font-family: system-ui, -apple-system, sans-serif;
    `;

    document.body.appendChild(messageElement);

    setTimeout(() => {
        messageElement.remove();
    }, SAVE_DURATION_MS);
}

/**
 * Saves the API base URL to Chrome storage
 */
async function saveApiSettings() {
    try {
        const apiBaseUrl = apiBaseInput?.value?.trim() ?? "";
        await chrome.storage.sync.set({ apiBaseUrl });
        showSuccessMessage(SAVE_SUCCESS_MESSAGE);
    } catch (error) {
        console.error("Failed to save API settings:", error);
        alert("Failed to save settings. Please try again.");
    }
}

// Initialize: Load saved settings when page loads
loadSavedSettings();

// Event listener: Save button click
saveButton?.addEventListener("click", saveApiSettings);
