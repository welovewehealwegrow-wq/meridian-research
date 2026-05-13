"use strict";

if (process.argv.includes("--mcp")) {
    require("./mcp-server.js");
    return;
}

if (process.argv.includes("--exec")) {
    const script = process.argv[process.argv.indexOf("--exec") + 1];
    if (script) { require(require("path").resolve(script)); }
    return;
}

const fs = require("fs");
const { app, BrowserWindow, ipcMain, dialog } = require("electron");

// Headless capture mode: renders Vaultmap, saves PNG, exits
if (process.argv.includes("--capture")) {
    const out = process.argv[process.argv.indexOf("--capture") + 1] || "/tmp/mcp-vault.png";
    app.whenReady().then(async () => {
        const win = new BrowserWindow({ width: 1400, height: 900, show: false, webPreferences: { preload: require("path").join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false } });
        await win.loadFile(require("path").join(__dirname, "../vaultmap.html"));
        await new Promise(r => setTimeout(r, 3000));
        const img = await win.webContents.capturePage();
        fs.writeFileSync(out, img.toPNG());
        console.log("Captured:", out, `(${img.getSize().width}x${img.getSize().height})`);
        app.quit();
    });
    return;
}
const path = require("path");
const {
    getAllTools, getAllCategories, findTools,
    addTool, deleteTool, getStats, rebuildFtsIndex,
    getBrainStatus, configureBrainFolder,
    addCapture, getCaptures, updateCaptureStatus, deleteCapture,
    addProject, getProjects, updateProject, deleteProject,
    addKnowledgeNote, getKnowledgeNotes, updateKnowledgeNote, deleteKnowledgeNote,
    addDecision, getDecisions, updateDecision, deleteDecision,
    addProtocol, getProtocols, updateProtocol, deleteProtocol,
    addDevlogEntry, getDevlogEntries, deleteDevlogEntry,
    addLink, getLinksFor,
    getDomainCounts, getCurrentFocus, setCurrentFocus, findMemory,
} = require("./registry.js");

let mainWindow;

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

    // Load vaultmap.html directly — no build step, no dev server
    mainWindow.loadFile(path.join(__dirname, "../vaultmap.html"));
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

// Screenshot shortcut: CmdOrCtrl+Shift+S — captures the Vaultmap to /tmp/
app.on("browser-window-focus", () => {
    mainWindow?.webContents.on("before-input-event", (_, input) => {
        if (input.key === "S" && input.control && input.shift && input.type === "keyDown") {
            mainWindow?.webContents.capturePage().then((img) => {
                const fs = require("fs");
                const out = `/tmp/mcp-vault-${Date.now()}.png`;
                fs.writeFileSync(out, img.toPNG());
                console.log("📸 Screenshot saved:", out);
            });
        }
    });
});

// ─── IPC HANDLERS (renderer → main → registry) ───────────────────────────────

ipcMain.handle("registry:getStats",       ()               => getStats());
ipcMain.handle("registry:getAllTools",    (_, category)    => getAllTools(category));
ipcMain.handle("registry:getAllCategories",()              => getAllCategories());
ipcMain.handle("registry:findTools",     (_, q, cat, lim) => findTools(q, cat, lim));
ipcMain.handle("registry:addTool",       (_, tool)        => { addTool(tool); return { success: true }; });
ipcMain.handle("registry:deleteTool",    (_, id)          => { deleteTool(id); return { success: true }; });
ipcMain.handle("registry:rebuildFts",    ()               => rebuildFtsIndex());
ipcMain.handle("brain:getStatus",        ()               => getBrainStatus());
ipcMain.handle("brain:useDefault",       ()               => {
    const status = getBrainStatus();
    return configureBrainFolder(status.brain_root);
});
ipcMain.handle("brain:chooseFolder", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        title: "Choose MCP-HUB Brain Folder",
        properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled || !result.filePaths[0]) {
        return { canceled: true, status: getBrainStatus() };
    }
    return { canceled: false, status: configureBrainFolder(result.filePaths[0]) };
});

// ─── DOMAIN IPC HANDLERS ───────────────────────────────────────────────────────

// Captures
ipcMain.handle("domain:addCapture", (_, data) => { addCapture(data); return { success: true }; });
ipcMain.handle("domain:getCaptures", (_, status) => getCaptures(status));
ipcMain.handle("domain:updateCaptureStatus", (_, id, status) => { updateCaptureStatus(id, status); return { success: true }; });
ipcMain.handle("domain:deleteCapture", (_, id) => { deleteCapture(id); return { success: true }; });

// Projects
ipcMain.handle("domain:addProject", (_, data) => { addProject(data); return { success: true }; });
ipcMain.handle("domain:getProjects", (_, status) => getProjects(status));
ipcMain.handle("domain:updateProject", (_, id, data) => { updateProject(id, data); return { success: true }; });
ipcMain.handle("domain:deleteProject", (_, id) => { deleteProject(id); return { success: true }; });

// Knowledge Notes
ipcMain.handle("domain:addKnowledgeNote", (_, data) => { addKnowledgeNote(data); return { success: true }; });
ipcMain.handle("domain:getKnowledgeNotes", () => getKnowledgeNotes());
ipcMain.handle("domain:updateKnowledgeNote", (_, id, data) => { updateKnowledgeNote(id, data); return { success: true }; });
ipcMain.handle("domain:deleteKnowledgeNote", (_, id) => { deleteKnowledgeNote(id); return { success: true }; });

// Decisions
ipcMain.handle("domain:addDecision", (_, data) => { addDecision(data); return { success: true }; });
ipcMain.handle("domain:getDecisions", (_, status) => getDecisions(status));
ipcMain.handle("domain:updateDecision", (_, id, data) => { updateDecision(id, data); return { success: true }; });
ipcMain.handle("domain:deleteDecision", (_, id) => { deleteDecision(id); return { success: true }; });

// Protocols
ipcMain.handle("domain:addProtocol", (_, data) => { addProtocol(data); return { success: true }; });
ipcMain.handle("domain:getProtocols", (_, name) => getProtocols(name));
ipcMain.handle("domain:updateProtocol", (_, id, data) => { updateProtocol(id, data); return { success: true }; });
ipcMain.handle("domain:deleteProtocol", (_, id) => { deleteProtocol(id); return { success: true }; });

// Devlog
ipcMain.handle("domain:addDevlogEntry", (_, data) => { addDevlogEntry(data); return { success: true }; });
ipcMain.handle("domain:getDevlogEntries", (_, limit) => getDevlogEntries(limit));
ipcMain.handle("domain:deleteDevlogEntry", (_, id) => { deleteDevlogEntry(id); return { success: true }; });

// Links
ipcMain.handle("domain:addLink", (_, data) => addLink(data));
ipcMain.handle("domain:getLinksFor", (_, type, id) => getLinksFor(type, id));

// Domain utilities
ipcMain.handle("domain:getCounts", () => getDomainCounts());
ipcMain.handle("domain:getCurrentFocus", () => getCurrentFocus());
ipcMain.handle("domain:setCurrentFocus", (_, focus) => setCurrentFocus(focus));
ipcMain.handle("domain:findMemory", (_, query, domain, limit) => findMemory(query, domain, limit));
