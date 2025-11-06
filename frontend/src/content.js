/**
 * Content script for Sample Chrome Extension
 * Injects a sidebar chat interface into web pages
 */
(() => {
    // Constants
    const INJECTION_MARKER = "__sample_ext_injected__";
    const MAX_Z_INDEX = "2147483647"; // Maximum safe z-index value for topmost layer
    const SIDEBAR_WIDTH = "360px";

    // Prevent duplicate injection
    if (window[INJECTION_MARKER]) return;
    window[INJECTION_MARKER] = true;
    console.log("[chat-sidebar-extension] content script loaded", location.href);

    // State
    let sidebarRoot = null;
    let sidebarVisible = false;

    /**
     * Creates the sidebar host element with fixed positioning
     * @returns {HTMLDivElement} The host container element
     */
    function createSidebarHost() {
        const host = document.createElement("div");
        host.style.position = "fixed";
        host.style.inset = "0"; // Shorthand for top:0; right:0; bottom:0; left:0
        host.style.zIndex = MAX_Z_INDEX;
        host.style.display = "none";
        return host;
    }

    /**
     * Creates a transparent overlay that covers the entire viewport
     * @returns {HTMLDivElement} The overlay element
     */
    function createOverlay() {
        const overlay = document.createElement("div");
        overlay.style.position = "absolute";
        overlay.style.inset = "0";
        overlay.style.pointerEvents = "none"; // Allow clicks to pass through to the page
        return overlay;
    }

    /**
     * Creates the right-side area container for the sidebar panel
     * @returns {HTMLDivElement} The right area container
     */
    function createRightArea() {
        const rightArea = document.createElement("div");
        rightArea.style.position = "absolute";
        rightArea.style.top = "0";
        rightArea.style.right = "0";
        rightArea.style.bottom = "0";
        rightArea.style.display = "flex";
        rightArea.style.pointerEvents = "auto"; // Enable interactions within this area
        return rightArea;
    }

    /**
     * Creates the sidebar panel with chat interface
     * @returns {HTMLDivElement} The sidebar panel element
     */
    function createSidebarPanel() {
        const panel = document.createElement("div");
        panel.style.width = SIDEBAR_WIDTH;
        panel.style.height = "100vh";
        panel.style.pointerEvents = "auto";
        panel.style.boxShadow = "-2px 0 8px rgba(0,0,0,0.08)";
        panel.style.background = "transparent";
        return panel;
    }

    /**
     * Creates an iframe that loads the sidebar HTML
     * @returns {HTMLIFrameElement} The iframe element
     */
    function createSidebarIframe() {
        const frame = document.createElement("iframe");
        frame.src = chrome.runtime.getURL("src/sidebar/sidebar.html");
        frame.style.border = "none";
        frame.style.width = "100%";
        frame.style.height = "100%";
        frame.style.background = "white";
        return frame;
    }

    /**
     * Ensures the sidebar DOM structure exists, creating it if necessary
     * Uses Shadow DOM to isolate styles from the host page
     * @returns {HTMLDivElement} The sidebar root element
     */
    function ensureSidebar() {
        if (sidebarRoot) return sidebarRoot;

        // Create main structure
        const host = createSidebarHost();
        const shadow = host.attachShadow({ mode: "open" });

        // Build the overlay structure
        const overlay = createOverlay();
        const rightArea = createRightArea();
        const panel = createSidebarPanel();
        const frame = createSidebarIframe();

        // Assemble the DOM tree
        panel.appendChild(frame);
        rightArea.appendChild(panel);
        overlay.appendChild(rightArea);
        shadow.appendChild(overlay);
        document.documentElement.appendChild(host);

        sidebarRoot = host;
        return sidebarRoot;
    }

    /**
     * Shows or hides the sidebar
     * @param {boolean} visible - Whether the sidebar should be visible
     */
    function setSidebarVisible(visible) {
        const el = ensureSidebar();
        el.style.display = visible ? "block" : "none";
        sidebarVisible = visible;
    }

    // Message listener for commands from background script
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        // Health check ping
        if (msg?.type === "PING") {
            sendResponse({ ok: true, url: location.href });
            return true;
        }

        // Toggle sidebar visibility
        if (msg?.type === "SIDEBAR_TOGGLE") {
            setSidebarVisible(!sidebarVisible);
            sendResponse({ ok: true, visible: sidebarVisible });
            return true;
        }

        // Return false for unhandled message types
        return false;
    });
})();
