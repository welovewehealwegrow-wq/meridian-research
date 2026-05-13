"use strict";
const r = require("../electron/registry.js");
const bs = r.getBrainStatus();
console.log("Full brain state:");
console.log(JSON.stringify(bs.domain_counts, null, 2));
console.log("\nTools:");
r.getAllTools().forEach(t => console.log("  [" + t.category + "/" + t.type + "]", t.name, "-", t.description.slice(0, 80)));
