/**
 * Sidebar chat interface for Sample Chrome Extension
 * Handles chat UI and streaming responses from the backend API
 */

// Constants
const DEFAULT_MODEL = "gpt-4o-mini";
const SYSTEM_PROMPT = "You are a helpful assistant.";
const SSE_DONE_MARKER = "[DONE]";
const SSE_DELIMITER = "\n\n";
const ERROR_CONFIG_MISSING = "API Base URL is not configured. Please set it in the extension options.";

// DOM elements
const messages = document.getElementById("messages");
const input = document.getElementById("input");
const send = document.getElementById("send");

// State
let apiBaseUrl = "";

/**
 * Appends a message to the chat interface
 * @param {string} text - The message text to display
 * @param {string} who - The sender: "me" for user, "bot" for assistant
 */
function appendMessage(text, who) {
    const div = document.createElement("div");
    div.className = `msg ${who}`;
    div.textContent = text;
    messages?.appendChild(div);
    scrollToBottom();
}

/**
 * Scrolls the message container to the bottom
 */
function scrollToBottom() {
    messages?.scrollTo({ top: messages.scrollHeight });
}

/**
 * Ensures the API configuration is loaded from storage
 * @returns {Promise<boolean>} True if config exists, false otherwise
 */
async function ensureConfig() {
    if (apiBaseUrl) return true;
    try {
        const { apiBaseUrl: url } = await chrome.storage.sync.get(["apiBaseUrl"]);
        apiBaseUrl = url || "";
        return !!apiBaseUrl;
    } catch (error) {
        console.error("Failed to load config:", error);
        return false;
    }
}

/**
 * Creates a message box for the bot's response
 * @returns {HTMLDivElement} The created message box element
 */
function createBotMessageBox() {
    const box = document.createElement("div");
    box.className = "msg bot";
    box.textContent = "";
    messages?.appendChild(box);
    scrollToBottom();
    return box;
}

/**
 * Parses Server-Sent Events (SSE) data chunks
 * @param {string} chunk - Raw SSE chunk to parse
 * @returns {string|null} Extracted data content or null if invalid
 */
function parseSSEChunk(chunk) {
    const lines = chunk.split("\n");
    for (const line of lines) {
        if (line.startsWith("data: ")) {
            return line.slice(6); // Remove "data: " prefix
        }
    }
    return null;
}

/**
 * Processes the SSE stream from the chat API
 * @param {ReadableStreamDefaultReader} reader - Stream reader from fetch response
 * @param {HTMLDivElement} messageBox - DOM element to append content to
 */
async function processSSEStream(reader, messageBox) {
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        // Decode and add to buffer
        buffer += decoder.decode(value, { stream: true });

        // Split on SSE delimiter, keeping incomplete chunks in buffer
        const chunks = buffer.split(SSE_DELIMITER);
        buffer = chunks.pop() || "";

        // Process complete chunks
        for (const chunk of chunks) {
            const data = parseSSEChunk(chunk);
            if (!data) continue;

            if (data === SSE_DONE_MARKER) {
                return;
            }

            messageBox.textContent += data;
            scrollToBottom();
        }
    }
}

/**
 * Sends a chat request and streams the response
 * @param {string} userText - The user's message
 */
async function streamReply(userText) {
    const messageBox = createBotMessageBox();

    try {
        const response = await fetch(`${apiBaseUrl}/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "text/event-stream"
            },
            body: JSON.stringify({
                model: DEFAULT_MODEL,
                messages: [
                    { role: "system", content: SYSTEM_PROMPT },
                    { role: "user", content: userText }
                ]
            })
        });

        if (!response.ok || !response.body) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const reader = response.body.getReader();
        await processSSEStream(reader, messageBox);

    } catch (error) {
        console.error("Chat streaming error:", error);
        messageBox.textContent = (messageBox.textContent || "") + `\n[Error] ${String(error)}`;
    }
}

// Event listener for send button
send?.addEventListener("click", async () => {
    const text = input?.value?.trim();
    if (!text) return;

    input.value = "";
    appendMessage(text, "me");

    if (!(await ensureConfig())) {
        appendMessage(ERROR_CONFIG_MISSING, "bot");
        return;
    }

    await streamReply(text);
});
