"use strict";

/**
 * MCP-HUB · clock-node.js
 * The first Ambient Node (Sensor Node).
 * 
 * Functions:
 * 1. Synchronizes the Brain with the real-world clock.
 * 2. Injects "Warm Time State" into the NOW domain.
 * 3. Follows Principle 06: Compression at the Boundary.
 * 
 * Cadence: Every 1 second (high fidelity for logs), 
 * but only writes to the Brain every 60 seconds (Infrastructure sync).
 */

const r = require("../electron/registry.js");
const fs = require("fs");
const path = require("path");

const SYNC_INTERVAL_MS = 60000; // 1 minute
const TICK_INTERVAL_MS = 1000;  // 1 second

console.log("[CLOCK-NODE] Initializing Ambient Time Node...");

function getClockSummary(now) {
    const hours = now.getHours();
    const minutes = now.getMinutes();
    
    // Principle 06: Compression + Contextual interpretation
    let period = "Daylight";
    if (hours >= 5 && hours < 12) period = "Morning";
    else if (hours >= 12 && hours < 17) period = "Afternoon";
    else if (hours >= 17 && hours < 21) period = "Evening";
    else period = "Night";

    const isWeekend = now.getDay() === 0 || now.getDay() === 6;
    const workday = !isWeekend;

    return {
        iso: now.toISOString(),
        human: now.toLocaleTimeString(),
        day: now.toLocaleDateString(undefined, { weekday: 'long' }),
        period: period,
        context: `${period} on a ${workday ? "workday" : "weekend"}.`,
        is_active_hours: hours >= 9 && hours <= 21
    };
}

async function run() {
    // Initial sync
    sync();

    // Set interval for infrastructure sync
    setInterval(sync, SYNC_INTERVAL_MS);

    // High-fidelity tick (for logs or real-time UI)
    setInterval(() => {
        // We could publish to a topic here if we had a live pub/sub bridge
        // For now, we just keep the process alive and sync periodically.
    }, TICK_INTERVAL_MS);
}

function sync() {
    const now = new Date();
    const summary = getClockSummary(now);
    
    try {
        const brainStatus = r.getBrainStatus();
        const ambientPath = path.join(brainStatus.brain_root, "NOW", "ambient.json");
        
        const data = {
            schema_version: 1,
            topic: "/ambient/time",
            publisher: "clock-node",
            updated_at: now.toISOString(),
            data: summary
        };

        fs.writeFileSync(ambientPath, JSON.stringify(data, null, 2), "utf8");
        console.log(`[CLOCK-NODE] Synced: ${summary.human} (${summary.context})`);
    } catch (err) {
        console.error("[CLOCK-NODE] Sync failed:", err.message);
    }
}

run().catch(err => {
    console.error("[CLOCK-NODE] Fatal error:", err);
    process.exit(1);
});
