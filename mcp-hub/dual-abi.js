"use strict";

/**
 * MCP-HUB · dual-abi.js · Dual ABI native binary loader
 *
 * Problem: Electron (ABI 121) and Node (ABI 127/137) can't share a single
 * better-sqlite3 native binary. Each runtime needs its own build.
 *
 * Solution: Swap the binary file in-place at startup (when shim is loaded).
 * Electron's binary stays in build/Release/. Node's binary is in build-node/Release/.
 * When NOT in Electron, the shim swaps build-node into build/ before any other
 * module is loaded. This way both runtimes use the same require path.
 *
 * Setup:
 *   npm run rebuild:electron → puts .node in build/Release/         (ABI 121)
 *   npm run rebuild:node     → puts .node in build-node/Release/     (ABI 127)
 */

const fs = require("fs");
const path = require("path");

const mcpHubRoot = path.resolve(__dirname);
const bsDir = path.join(mcpHubRoot, "node_modules", "better-sqlite3");
const nodeDir = path.join(bsDir, "build-node", "Release");
const targetDir = path.join(bsDir, "build", "Release");
const nodeBinary = path.join(nodeDir, "better_sqlite3.node");
const currentBinary = path.join(targetDir, "better_sqlite3.node");
const electronBinary = path.join(targetDir, "better_sqlite3.electron.node");

const isElectron = Boolean(process.versions?.electron);

if (isElectron) {
    // Electron mode: ensure the Electron-native binary is in place
    // (A previous system Node session may have left the Node binary here)
    if (fs.existsSync(electronBinary) && fs.existsSync(currentBinary)) {
        if (fs.statSync(electronBinary).size !== fs.statSync(currentBinary).size) {
            fs.writeFileSync(currentBinary, fs.readFileSync(electronBinary));
        }
    }
} else {
    // System Node mode: swap in the Node-specific binary
    if (fs.existsSync(nodeBinary) && fs.existsSync(currentBinary)) {
        if (!fs.existsSync(electronBinary)) {
            fs.writeFileSync(electronBinary, fs.readFileSync(currentBinary));
        }
        if (fs.statSync(nodeBinary).size !== fs.statSync(currentBinary).size) {
            fs.writeFileSync(currentBinary, fs.readFileSync(nodeBinary));
        }
    }
}

module.exports = { isElectron };