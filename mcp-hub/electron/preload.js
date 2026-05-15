"use strict";

/**
 * MCP-HUB · preload.js · HTTP bridge for vaultmap.html
 *
 * The vaultmap renderer talks to the MCP server via localhost HTTP
 * instead of Electron IPC. This eliminates the native module ABI problem
 * since Electron never loads better-sqlite3 directly.
 */

const { contextBridge, ipcRenderer } = require("electron");
const HTTP_PORT = 3456;

function apiFetch(endpoint, method, body) {
    return new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : "";
        const options = {
            hostname: "localhost",
            port: HTTP_PORT,
            path: "/" + endpoint,
            method: method || "GET",
            headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(data)
            }
        };
        const req = require("http").request(options, (res) => {
            let responseData = "";
            res.on("data", (d) => { responseData += d; });
            res.on("end", () => {
                try { resolve(JSON.parse(responseData)); }
                catch { resolve(responseData); }
            });
        });
        req.on("error", reject);
        if (body) req.write(data);
        req.end();
    });
}

contextBridge.exposeInMainWorld("mcpHub", {
    // HTTP-based brain operations
    getHealth:      ()               => apiFetch("health", "GET"),
    getCatalogue:  ()               => apiFetch("catalogue", "GET"),
    getBrainStatus: ()              => apiFetch("brain-status", "GET"),
    getCurrentFocus: ()            => apiFetch("current-focus", "GET"),
    getAllTools:    (category)      => apiFetch("tools" + (category ? "?category=" + category : ""), "GET"),
    findTools:     (q, cat, limit) => apiFetch("find-tools", "POST", { query: q, category: cat, limit }),
    addTool:        (tool)          => apiFetch("execute-tool", "POST", tool),
    findMemory:     (q, domain, lim) => apiFetch("find-memory", "POST", { query: q, domain, limit: lim }),
    captureMemory:  (data)         => apiFetch("capture-memory", "POST", data),
    saveDevlogEntry: (data)        => apiFetch("save-devlog", "POST", data),
    setCurrentFocus: (focus)       => apiFetch("set-focus", "POST", { focus }),

    // Domain reads
    getDecisions:  ()              => apiFetch("decisions", "GET"),
    getProtocols:   ()              => apiFetch("protocols", "GET"),
    getDevlogEntries: (limit)      => apiFetch("devlog" + (limit ? "?limit=" + limit : ""), "GET"),
    getProjects:    ()             => apiFetch("projects", "GET"),
    getKnowledgeNotes: ()          => apiFetch("knowledge", "GET"),
    getCaptures:    (status)       => apiFetch("captures" + (status ? "?status=" + status : ""), "GET"),

    // Electron control
    getStats:       ()              => ipcRenderer.invoke("registry:getStats"),
    rebuildFts:      ()              => ipcRenderer.invoke("registry:rebuildFts"),
    getBrainHealth: ()              => ipcRenderer.invoke("mcp:health"),
    restartMcpServer: ()            => ipcRenderer.invoke("mcp:restart"),
    killMcpServer:   ()             => ipcRenderer.invoke("mcp:kill"),
});