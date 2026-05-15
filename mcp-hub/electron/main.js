"use strict";

/**
 * MCP-HUB · main.js · Electron entry point
 *
 * Spawns mcp-server.js as a child process (HTTP mode) and serves vaultmap.html.
 * No native module dependencies here — the MCP server handles all brain operations.
 * The renderer connects via localhost HTTP instead of IPC.
 */

const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const http = require("http");

const MCP_SERVER_PORT = 3456;
let mainWindow;
let mcpProcess = null;

function startMcpServer() {
    const { spawn } = require("child_process");
    const mcpPath = path.join(__dirname, "mcp-server.js");
    // Use system Node.js for the MCP server process (better-sqlite3 ABI 137)
    // rather than Electron's Node (which requires ABI 121 but produces segfaults)
    const nodeBin = process.env.NODE || process.env.MCP_NODE || "node";

    mcpProcess = spawn(nodeBin, [mcpPath, "--http"], {
        stdio: ["pipe", "pipe", "pipe"],
        detached: false,
        env: { ...process.env }
    });

    mcpProcess.stdout.on("data", (d) => {
        const line = d.toString().trim();
        if (line) console.log("[mcp]", line);
    });

    mcpProcess.stderr.on("data", (d) => {
        const line = d.toString().trim();
        if (line) console.error("[mcp:err]", line);
    });

    mcpProcess.on("exit", (code) => {
        if (code !== 0) console.error(`MCP server exited with code ${code}`);
    });

    return mcpProcess;
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        backgroundColor: "#0a0a0a",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
        },
        titleBarStyle: "hiddenInset",
        title: "MCP-HUB"
    });

    mainWindow.loadFile(path.join(__dirname, "../vaultmap.html"));
}

app.whenReady().then(() => {
    startMcpServer();
    createWindow();
});

app.on("window-all-closed", () => {
    if (mcpProcess) mcpProcess.kill();
    if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("before-quit", () => {
    if (mcpProcess) mcpProcess.kill();
});

// Screenshot shortcut
app.on("browser-window-focus", () => {
    mainWindow?.webContents.on("before-input-event", (_, input) => {
        if (input.key === "S" && input.control && input.shift && input.type === "keyDown") {
            mainWindow?.webContents.capturePage().then((img) => {
                const fs = require("fs");
                const out = `/tmp/mcp-vault-${Date.now()}.png`;
                fs.writeFileSync(out, img.toPNG());
                console.log("Screenshot saved:", out);
            });
        }
    });
});

// Proxy /health to check MCP server is running
ipcMain.handle("mcp:health", () => {
    return new Promise((resolve) => {
        http.get(`http://localhost:${MCP_SERVER_PORT}/health`, (res) => {
            let data = "";
            res.on("data", (d) => { data += d; });
            res.on("end", () => {
                try { resolve(JSON.parse(data)); }
                catch { resolve({ status: "ok" }); }
            });
        }).on("error", () => resolve({ status: "offline" }));
    });
});

ipcMain.handle("mcp:kill", () => {
    if (mcpProcess) { mcpProcess.kill(); mcpProcess = null; }
    return { success: true };
});

ipcMain.handle("mcp:restart", () => {
    if (mcpProcess) mcpProcess.kill();
    startMcpServer();
    return { success: true };
});