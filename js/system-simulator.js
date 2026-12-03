/**
 * INTERACTIVE DISTRIBUTED SYSTEM & JVM OBSERVABILITY HUB
 * Simulates the Verteil Connector Request Path (Riyadh Air & Pegasus Airlines)
 * Showcases: EntryGate, Offer / Order mgmt, v1 REST & v3 gRPC Connectors, IATA NDC 21.3 -> VDC, JFR
 */

class SystemSimulator {
  constructor() {
    this.container = document.getElementById('system-simulator');
    if (!this.container) return;

    this.selectedAirline = 'riyadh'; // 'riyadh' | 'pegasus'
    this.selectedConnector = 'v1';   // 'v1' | 'v3'
    this.isSpikeActive = false;
    this.simulatedLatency = 248; // ms

    this.activeTab = 'stream'; // 'stream' | 'proto' | 'jfr'
    this.flowTimers = [];

    this.airlines = {
      riyadh: {
        name: 'Riyadh Air',
        node: 'riyadh',
        baseLatency: { v1: 248, v3: 218 }
      },
      pegasus: {
        name: 'Pegasus',
        node: 'pegasus',
        baseLatency: { v1: 242, v3: 212 }
      }
    };

    this.connectorLabels = {
      v1: 'v1 REST',
      v3: 'v3 gRPC'
    };

    this.init();
  }

  init() {
    this.bindEvents();
    const output = document.getElementById('telemetry-log');
    if (output) output.innerHTML = '';
    this.streamLogsHtml = '';
    this.syncRouteUI();
    this.appendLog(
      'SIMULATED',
      'INFO',
      'Connector path ready. Choose Riyadh Air or Pegasus, select v1 REST or v3 gRPC, and click "Send a flight search".'
    );
  }

  bindEvents() {
    const sendReqBtn = document.getElementById('sim-send-req');
    const spikeBtn = document.getElementById('sim-spike-btn');
    const jfrBtn = document.getElementById('sim-jfr-btn');

    if (sendReqBtn) {
      sendReqBtn.addEventListener('click', () => {
        window.soundEngine && window.soundEngine.playClick();
        this.simulateRequest();
      });
    }

    if (spikeBtn) {
      spikeBtn.addEventListener('click', () => {
        this.toggleTrafficSpike(spikeBtn);
      });
    }

    if (jfrBtn) {
      jfrBtn.addEventListener('click', () => {
        window.soundEngine && window.soundEngine.playClick();
        this.simulateJFRDump();
      });
    }

    // Airline segmented toggle
    const airlineBtns = Array.from(this.container.querySelectorAll('.sim-seg-btn[data-airline]'));
    airlineBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const airline = btn.dataset.airline;
        if (!this.airlines[airline] || airline === this.selectedAirline) return;
        window.soundEngine && window.soundEngine.playHover();
        this.selectedAirline = airline;
        airlineBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        this.syncRouteUI();
      });
    });

    // Connector version segmented toggle
    const connectorBtns = Array.from(this.container.querySelectorAll('.sim-seg-btn[data-connector]'));
    connectorBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const conn = btn.dataset.connector;
        if (!this.connectorLabels[conn] || conn === this.selectedConnector) return;
        window.soundEngine && window.soundEngine.playHover();
        this.selectedConnector = conn;
        connectorBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        this.syncRouteUI();
      });
    });

    // Tab switching + ARIA tablist keyboard navigation
    const tabBtns = Array.from(document.querySelectorAll('.telemetry-tabs .tab-btn'));
    const activateTabBtn = (btn, moveFocus = false) => {
      tabBtns.forEach((b) => {
        const isTarget = b === btn;
        b.classList.toggle('active', isTarget);
        b.setAttribute('aria-selected', isTarget ? 'true' : 'false');
        b.setAttribute('tabindex', isTarget ? '0' : '-1');
      });
      if (moveFocus) btn.focus();
      this.switchTab(btn.dataset.tab, btn.id);
    };

    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        window.soundEngine && window.soundEngine.playHover();
        activateTabBtn(btn, false);
      });

      btn.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabBtns.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabBtns.length - 1;
        window.soundEngine && window.soundEngine.playHover();
        activateTabBtn(tabBtns[nextIdx], true);
      });
    });

    // Node click inspection
    const archNodes = this.container.querySelectorAll('.arch-node');
    archNodes.forEach((node) => {
      node.addEventListener('click', () => {
        window.soundEngine && window.soundEngine.playHover();
        archNodes.forEach((n) => {
          n.classList.remove('active');
          n.setAttribute('aria-pressed', 'false');
        });
        node.classList.add('active');
        node.setAttribute('aria-pressed', 'true');
        this.inspectNode(node.dataset.node);
      });
    });
  }

  syncRouteUI() {
    const airlineInfo = this.airlines[this.selectedAirline];
    const connLabel = this.connectorLabels[this.selectedConnector];
    const base = airlineInfo.baseLatency[this.selectedConnector];
    this.simulatedLatency = this.isSpikeActive ? base + 74 : base;

    const badgeEl = document.getElementById('sim-route-badge');
    if (badgeEl) {
      badgeEl.textContent = `${airlineInfo.name} · ${connLabel}`;
    }

    const riyadhNode = this.container.querySelector('.arch-node[data-node="riyadh"]');
    const pegasusNode = this.container.querySelector('.arch-node[data-node="pegasus"]');
    if (riyadhNode) riyadhNode.classList.toggle('is-route-target', this.selectedAirline === 'riyadh');
    if (pegasusNode) pegasusNode.classList.toggle('is-route-target', this.selectedAirline === 'pegasus');

    this.updateMetricDisplays();
  }

  simulateRequest() {
    const airlineInfo = this.airlines[this.selectedAirline];
    const connLabel = this.connectorLabels[this.selectedConnector];
    const base = airlineInfo.baseLatency[this.selectedConnector];
    const spikeOffset = this.isSpikeActive ? 74 : 0;
    this.simulatedLatency = base + spikeOffset;

    this.animatePacketFlow(airlineInfo.node);
    this.updateMetricDisplays();

    const summary = `Search · ${airlineInfo.name} · ${connLabel} · NDC 21.3 → VDC · ${this.simulatedLatency} ms (simulated)`;
    this.appendLog('TRACE', 'METRIC', summary);

    // F4: show the result next to the button (the log can be far below it on
    // phones), and on small screens bring the request path into view.
    const inline = document.getElementById('sim-inline-status');
    if (inline) inline.textContent = `Search sent · ${airlineInfo.name} · ${connLabel} · NDC 21.3 → VDC · ${this.simulatedLatency} ms (simulated)`;
    if (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) {
      const topo = this.container.querySelector('.sim-topology');
      if (topo) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        topo.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
    }
  }

  toggleTrafficSpike(btn) {
    this.isSpikeActive = !this.isSpikeActive;
    if (this.isSpikeActive) {
      window.soundEngine && window.soundEngine.playSpike();
      btn.classList.add('active-spike');
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg><span>Stop load spike</span>`;
      this.appendLog('LOAD SPIKE', 'WARN', 'Simulated 4,850 req/s burst across Spring Boot pods (12 → 48).');
    } else {
      window.soundEngine && window.soundEngine.playClick();
      btn.classList.remove('active-spike');
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg><span>Simulate load spike</span>`;
      this.appendLog('TRAFFIC NORMALIZED', 'INFO', 'Simulated load returned to baseline (12 pods).');
    }
    this.syncRouteUI();
  }

  simulateJFRDump() {
    const jfrBtn = document.getElementById('tab-jfr');
    const tabBtns = document.querySelectorAll('.telemetry-tabs .tab-btn');
    tabBtns.forEach((b) => {
      const isJfr = b.dataset.tab === 'jfr';
      b.classList.toggle('active', isJfr);
      b.setAttribute('aria-selected', isJfr ? 'true' : 'false');
      b.setAttribute('tabindex', isJfr ? '0' : '-1');
    });
    this.switchTab('jfr', jfrBtn ? jfrBtn.id : 'tab-jfr');
    this.appendLog('JFR PROFILER', 'METRIC', 'Simulated JFR snapshot: 0 memory leaks, ZGC pause 0.45ms.');
  }

  clearPacketFlow() {
    this.flowTimers.forEach((id) => clearTimeout(id));
    this.flowTimers = [];
    this.container.querySelectorAll('.arch-node.is-hop').forEach((el) => el.classList.remove('is-hop'));
    this.container.querySelectorAll('.flow-path.is-flow-active').forEach((el) => el.classList.remove('is-flow-active'));
  }

  animatePacketFlow(providerNode) {
    this.clearPacketFlow();
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getNode = (name) => this.container.querySelector(`.arch-node[data-node="${name}"]`);
    const getPaths = (step) => Array.from(this.container.querySelectorAll(`.flow-path[data-flow-step="${step}"]`));

    const branchSuffix = providerNode === 'riyadh' ? '4a' : '4b';

    // Outbound: client -> EntryGate -> Offer / Order mgmt -> Connector -> chosen provider
    // Return: provider -> Connector -> Offer / Order mgmt -> EntryGate -> client (as VDC)
    const steps = [
      { node: 'client', paths: [] },
      { node: 'entrygate', paths: ['out-1'] },
      { node: 'mgmt', paths: ['out-2'] },
      { node: 'connector', paths: ['out-3'] },
      { node: providerNode, paths: [`out-${branchSuffix}`] },
      { node: 'connector', paths: [`ret-${branchSuffix}`] },
      { node: 'mgmt', paths: ['ret-3'] },
      { node: 'entrygate', paths: ['ret-2'] },
      { node: 'client', paths: ['ret-1'] }
    ];

    if (reducedMotion) {
      steps.forEach((s) => {
        const n = getNode(s.node);
        if (n) n.classList.add('is-hop');
        s.paths.forEach((p) => getPaths(p).forEach((el) => el.classList.add('is-flow-active')));
      });
      this.flowTimers.push(setTimeout(() => this.clearPacketFlow(), 900));
      return;
    }

    const totalMs = 1350;
    const stepDelay = Math.floor((totalMs - 220) / steps.length);

    steps.forEach((step, idx) => {
      const t = setTimeout(() => {
        this.container.querySelectorAll('.arch-node.is-hop').forEach((el) => el.classList.remove('is-hop'));
        const nodeEl = getNode(step.node);
        if (nodeEl) nodeEl.classList.add('is-hop');
        step.paths.forEach((p) => getPaths(p).forEach((el) => el.classList.add('is-flow-active')));
      }, idx * stepDelay);
      this.flowTimers.push(t);
    });

    this.flowTimers.push(setTimeout(() => this.clearPacketFlow(), totalMs));
  }

  inspectNode(nodeName) {
    const details = {
      client: "The travel seller who sent the search. Gets the answer in VDC format.",
      entrygate: "Front door for Verteil's clients. Takes the request and passes it to offer or order management.",
      mgmt: "Decides what to ask the airline for, and calls the connector.",
      connector: "My part. One per airline, in two versions: v1 over REST, and v3 over gRPC for internal use. Calls the airline's NDC provider, takes the IATA NDC 21.3 response and unifies it into VDC.",
      riyadh: "Riyadh Air's NDC provider. Answers in IATA NDC 21.3.",
      pegasus: "Pegasus Airlines' NDC provider. Answers in IATA NDC 21.3."
    };

    const labels = {
      client: 'VERTEIL CLIENT',
      entrygate: 'ENTRYGATE',
      mgmt: 'OFFER / ORDER MGMT',
      connector: 'CONNECTOR',
      riyadh: 'RIYADH AIR · NDC PROVIDER',
      pegasus: 'PEGASUS · NDC PROVIDER'
    };

    const text = details[nodeName] || 'Connector flow node';
    const label = labels[nodeName] || nodeName.toUpperCase();
    const streamBtn = document.getElementById('tab-stream');
    if (this.activeTab !== 'stream' && streamBtn) {
      const tabBtns = document.querySelectorAll('.telemetry-tabs .tab-btn');
      tabBtns.forEach((b) => {
        const isStream = b.dataset.tab === 'stream';
        b.classList.toggle('active', isStream);
        b.setAttribute('aria-selected', isStream ? 'true' : 'false');
        b.setAttribute('tabindex', isStream ? '0' : '-1');
      });
      this.switchTab('stream', streamBtn.id);
    }
    this.appendLog('INSPECT', 'INFO', `[${label}] ${text}`);
  }

  switchTab(tab, tabId = null) {
    this.activeTab = tab;
    // F19: the panel shows only the action that belongs to the active tab
    const panel = document.querySelector('.sim-telemetry-panel');
    if (panel) panel.dataset.activeTab = tab;
    const output = document.getElementById('telemetry-log');
    if (!output) return;

    if (tabId) {
      output.setAttribute('aria-labelledby', tabId);
    }

    output.setAttribute('aria-live', 'off');

    if (tab === 'stream') {
      output.innerHTML = this.streamLogsHtml || `<div class="log-entry"><span class="log-level-info">[SIMULATED]</span> Telemetry stream active.</div>`;
    } else if (tab === 'proto') {
      output.textContent = `// illustrative, not Verteil's real schema
syntax = "proto3";

package connector.v3;

service AirlineConnectorV3 {
  rpc Reissue (ReissueRequest) returns (ReissueResponse);
  rpc DeferredTicketing (DeferredTicketingRequest) returns (DeferredTicketingResponse);
  rpc ProcessOrderChangeNotification (OrderChangeNotificationRequest) returns (OrderChangeNotificationResponse);
}

message ReissueRequest {
  string trace_id = 1;
  string airline = 2;  // e.g., "RIYADH_AIR" | "PEGASUS"
  string order_id = 3;
}

message ReissueResponse {
  string trace_id = 1;
  string format = 2;   // "VDC" (unified from IATA NDC 21.3)
}`;
    } else if (tab === 'jfr') {
      output.textContent = `=== JAVA FLIGHT RECORDER (SIMULATED SNAPSHOT) ===\nJava Flight Recorder (JFR) is the JVM's built-in profiler.
JVM Version: OpenJDK 64-Bit Server VM (18.0.2+9)
GC Algorithm: ZGC (Generational)
Heap Total: 8,192 MB | Used: 2,418 MB (29.5%)
Peak Allocation Rate: 420 MB/s
Avg GC Pause Time: 0.45 ms (p99: 0.92 ms)

[THREAD TELEMETRY]
Virtual Threads Active: 2,840
Carrier OS Threads: 16 (1:1 CPU affinity)
JVM Contention Events: 0 blocked threads
JIT Compiler: C2 Tier-4 active

[PROFILING OBSERVATIONS]
- Zero memory leaks identified in NDC 21.3 payload mapper
- Zero heap contention in gRPC / REST thread pools`;
    }

    requestAnimationFrame(() => {
      output.setAttribute('aria-live', 'polite');
    });
  }

  appendLog(prefix, level, message) {
    const output = document.getElementById('telemetry-log');
    if (!output) return;

    const time = new Date().toISOString().substring(11, 19);
    let levelClass = 'log-level-info';
    if (level === 'WARN') levelClass = 'log-level-warn';
    if (level === 'METRIC') levelClass = 'log-level-metric';

    const logEntry = `<div class="log-entry"><span class="log-time">[${time}]</span> <span class="${levelClass}">[${prefix}]</span> ${message}</div>`;

    if (this.activeTab === 'stream') {
      output.insertAdjacentHTML('beforeend', logEntry);
      output.scrollTop = output.scrollHeight;
    }

    this.streamLogsHtml = (this.streamLogsHtml || '') + logEntry;
  }

  updateMetricDisplays() {
    const airlineInfo = this.airlines[this.selectedAirline];
    const connLabel = this.connectorLabels[this.selectedConnector];

    const elLatency = document.getElementById('metric-latency');
    const elAirline = document.getElementById('metric-airline');
    const elConnector = document.getElementById('metric-connector');
    const elFormat = document.getElementById('metric-format');

    if (elLatency) elLatency.textContent = `${this.simulatedLatency} ms`;
    if (elAirline) elAirline.textContent = airlineInfo.name;
    if (elConnector) elConnector.textContent = connLabel;
    if (elFormat) elFormat.textContent = 'VDC';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.systemSimulatorInstance = new SystemSimulator();
});
