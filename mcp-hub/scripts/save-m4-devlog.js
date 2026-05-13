"use strict";
const r = require("../electron/registry.js");
r.addDevlogEntry({
  date: "2026-05-13",
  summary: "M4 Vaultmap Operational UI: enhanced node info + health panel + badges",
  details: "Node info panel now shows domain-specific fields (decision context, protocol steps, devlog details, etc). Health panel displays live domain counts. Tool chips show frequency badges.",
  tags: "milestone,m4,vaultmap,ui"
});
const bs = r.getBrainStatus();
console.log("Devlog saved. Counts:", JSON.stringify(bs.domain_counts));
