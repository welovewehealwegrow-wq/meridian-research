/**
 * MERIDIAN World Tick — The shared heartbeat of NEUROGRID
 * 
 * Every system subscribes to this clock.
 * The beat flows through everything: agents, city, mesh, Telegram.
 * 
 * BPM = 174 (Drum & Bass tempo) ≈ every 345ms
 * Infrastructure tick = every 5s (for state sync)
 * Full system heartbeat = every 60s
 */

const EventEmitter = require('events');

class WorldTick extends EventEmitter {
  constructor() {
    super();
    this.barCount = 32;
    this.bpm = 174;
    this.beatInterval = (60000 / this.bpm) * 4 * this.barCount; // 32 bars ≈ 44s
    this.infrastructureInterval = 5000;    // 5s
    this.heartbeatInterval = 60000;        // 60s

    this.beatCount = 0;
    this.infrastructureCount = 0;
    this.heartbeatCount = 0;
    this.startedAt = null;
    this.lastBeat = null;
    this.lastInfrastructure = null;
    this.lastHeartbeat = null;

    this._beatTimer = null;
    this._infraTimer = null;
    this._heartTimer = null;

    // State shared across all systems
    this.state = {
      phase: 0,           // 0-1 within each beat
      energy: 0.5,        // current system energy level
      agentsOnline: 0,
      toolsRegistered: 0,
      nodesOnMesh: 0,
      lastEvent: null,
    };
  }

  start() {
    this.startedAt = Date.now();
    
    // Beat: every 32 bars — the world pulse
    this._beatTimer = setInterval(() => {
      this.beatCount++;
      this.lastBeat = Date.now();
      this.state.phase = (this.beatCount % 4) / 4;
      this.state.energy = 0.5 + Math.sin(this.beatCount * 0.1) * 0.3;
      const bars = this.beatCount * this.barCount;
      this.emit('beat', {
        count: this.beatCount,
        bars: bars,
        barCount: this.barCount,
        phase: this.state.phase,
        bpm: this.bpm,
        energy: this.state.energy,
        timestamp: this.lastBeat,
      });
      console.log(`[TICK] ${bars} bars elapsed · ${this.bpm} BPM · Energy ${Math.round(this.state.energy * 100)}%`);
    }, this.beatInterval);

    // Infrastructure tick: state sync
    this._infraTimer = setInterval(() => {
      this.infrastructureCount++;
      this.lastInfrastructure = Date.now();
      this.emit('infrastructure', {
        count: this.infrastructureCount,
        timestamp: this.lastInfrastructure,
        state: { ...this.state },
      });
    }, this.infrastructureInterval);

    // Heartbeat: full system health
    this._heartTimer = setInterval(() => {
      this.heartbeatCount++;
      this.lastHeartbeat = Date.now();
      this.emit('heartbeat', {
        count: this.heartbeatCount,
        uptime: Math.floor((Date.now() - this.startedAt) / 1000),
        bpm: this.bpm,
        beatsElapsed: this.beatCount,
        timestamp: this.lastHeartbeat,
      });
    }, this.heartbeatInterval);

    console.log(`[TICK] World clock started — ${this.bpm} BPM · ${this.barCount} bars per tick (every ${Math.round(this.beatInterval / 1000)}s)`);
    console.log(`[TICK] Infrastructure sync every ${this.infrastructureInterval / 1000}s`);
    console.log(`[TICK] Heartbeat every ${this.heartbeatInterval / 1000}s`);
  }

  stop() {
    if (this._beatTimer) clearInterval(this._beatTimer);
    if (this._infraTimer) clearInterval(this._infraTimer);
    if (this._heartTimer) clearInterval(this._heartTimer);
    console.log('[TICK] World clock stopped');
  }

  getStatus() {
    return {
      running: this.startedAt !== null,
      startedAt: this.startedAt,
      uptime: this.startedAt ? Math.floor((Date.now() - this.startedAt) / 1000) : 0,
      bpm: this.bpm,
      barCount: this.barCount,
      beatInterval: this.beatInterval,
      ticksElapsed: this.beatCount,
      barsElapsed: this.beatCount * this.barCount,
      infraElapsed: this.infrastructureCount,
      heartElapsed: this.heartbeatCount,
      currentPhase: this.state.phase,
      currentEnergy: this.state.energy,
      lastBeat: this.lastBeat,
      lastInfrastructure: this.lastInfrastructure,
      lastHeartbeat: this.lastHeartbeat,
    };
  }

  updateState(updates) {
    Object.assign(this.state, updates);
  }
}

// Singleton
const worldTick = new WorldTick();
module.exports = worldTick;
