/**
 * INTERACTIVE CLI TERMINAL
 * Full interactive terminal with command history, autocompletion,
 * and deep links into Sidharth Sreekumar's SWE background.
 */

class InteractiveTerminal {
  constructor() {
    this.modal = document.getElementById('terminal-modal');
    this.input = document.getElementById('terminal-cmd-input');
    this.body = document.getElementById('terminal-log-body');
    this.closeBtn = document.getElementById('terminal-close-btn');

    this.history = [];
    this.historyIndex = -1;

    this.commands = {
      'help': () => this.cmdHelp(),
      'bio': () => this.cmdBio(),
      'about': () => this.cmdBio(),
      'skills': () => this.cmdSkills(),
      'experience': () => this.cmdExperience(),
      'projects': () => this.cmdProjects(),
      'education': () => this.cmdEducation(),
      'contact': () => this.cmdContact(),
      'jfr': () => this.cmdJFR(),
      'sound': (args) => this.cmdSound(args),
      'theme': (args) => this.cmdTheme(args),
      'drone': () => this.cmdDrone(),
      'sim': () => this.cmdDrone(),
      'resume': () => this.cmdResume(),
      'clear': () => this.cmdClear(),
      'exit': () => this.toggle(false)
    };

    this.init();
  }

  init() {
    if (!this.modal || !this.input) return;

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.toggle(false));
    }

    // Quick command buttons (mobile friendly)
    const quickCmdBtns = this.modal.querySelectorAll('.term-quick-btn');
    quickCmdBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.soundEngine && window.soundEngine.playTerminalKey();
        const cmd = btn.dataset.cmd;
        if (cmd) {
          this.execute(cmd);
          this.history.push(cmd);
          this.historyIndex = this.history.length;
        }
      });
    });

    // Keyboard global shortcut: 't' or '`'
    window.addEventListener('keydown', (e) => {
      if ((e.key === 't' || e.key === 'T') && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        this.toggle();
      } else if (e.key === 'Escape' && !this.modal.classList.contains('hidden')) {
        this.toggle(false);
      }
    });

    // Input handlers
    this.input.addEventListener('keydown', (e) => {
      window.soundEngine && window.soundEngine.playTerminalKey();

      if (e.key === 'Enter') {
        const line = this.input.value.trim();
        if (line) {
          this.execute(line);
          this.history.push(line);
          this.historyIndex = this.history.length;
        }
        this.input.value = '';
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.input.value = this.history[this.historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.input.value = this.history[this.historyIndex];
        } else {
          this.historyIndex = this.history.length;
          this.input.value = '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.autocomplete();
      }
    });

    this.printBanner();
  }

  toggle(forceState = null) {
    window.soundEngine && window.soundEngine.playClick();
    const shouldOpen = forceState !== null ? forceState : this.modal.classList.contains('hidden');

    if (shouldOpen) {
      this.modal.classList.remove('hidden');
      setTimeout(() => this.input.focus(), 80);
    } else {
      this.modal.classList.add('hidden');
    }
  }

  printBanner() {
    this.print(`
<span style="background:var(--signal);color:var(--ink);padding:0 0.35rem;font-weight:700;">SIDHARTH SREEKUMAR // BACKEND &amp; SYSTEMS TERMINAL</span>
Version: 2.4.0 (x86_64-apple-darwin / Java 18+ JVM)
Type '<span style="font-weight:700;text-decoration:underline;">help</span>' to list available commands.
`, false);
  }

  print(html, prefix = true) {
    const div = document.createElement('div');
    div.style.marginBottom = '0.5rem';
    div.innerHTML = prefix ? `<span style="opacity:0.85;">guest@sidharth:~$</span> ${html}` : html;
    this.body.appendChild(div);
    this.body.scrollTop = this.body.scrollHeight;
  }

  execute(rawCmd) {
    this.print(`<span style="font-weight:600;">${this.escape(rawCmd)}</span>`, true);
    const parts = rawCmd.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (this.commands[cmd]) {
      this.commands[cmd](args);
    } else {
      this.print(`<span style="background:var(--signal);color:var(--ink);padding:0 0.25rem;font-weight:600;">Command not found: '${this.escape(cmd)}'. Type 'help' for commands.</span>`, false);
    }
  }

  autocomplete() {
    const raw = this.input.value.trimStart().toLowerCase();
    if (raw.startsWith('sound ')) {
      const arg = raw.slice(6).trim();
      const subMatches = ['on', 'off'].filter(s => s.startsWith(arg));
      if (subMatches.length === 1) {
        this.input.value = `sound ${subMatches[0]}`;
      } else if (subMatches.length > 1) {
        this.print(`<span>Suggestions: ${subMatches.map(s => `sound ${s}`).join(', ')}</span>`, false);
      }
      return;
    }
    const current = raw.trim();
    const matches = Object.keys(this.commands).filter(c => c.startsWith(current));
    if (matches.length === 1) {
      this.input.value = matches[0] + ' ';
    } else if (matches.length > 1) {
      this.print(`<span>Suggestions: ${matches.join(', ')}</span>`, false);
    }
  }

  cmdHelp() {
    this.print(`
Available commands:
  <span style="font-weight:700;">about</span>        - Summary of background &amp; core competencies
  <span style="font-weight:700;">skills</span>       - Technical skill breakdown
  <span style="font-weight:700;">experience</span>   - Verteil Technologies (SWE &amp; SWE Intern)
  <span style="font-weight:700;">projects</span>     - claude-agy-cowork, Swarm Drones &amp; earlier work
  <span style="font-weight:700;">education</span>    - Amrita School of Engineering &amp; certifications
  <span style="font-weight:700;">jfr</span>          - Simulated Java Flight Recorder snapshot
  <span style="font-weight:700;">drone</span>        - Launch autonomous swarm drone simulation
  <span style="font-weight:700;">sound</span>        - Toggle synthesized audio (sound on|off)
  <span style="font-weight:700;">theme</span>        - Show active palette info
  <span style="font-weight:700;">contact</span>      - Email, phone, GitHub, LinkedIn
  <span style="font-weight:700;">resume</span>       - Download Résumé (PDF)
  <span style="font-weight:700;">clear</span>        - Clear terminal history
  <span style="font-weight:700;">exit</span>         - Close Terminal
`, false);
  }

  cmdBio() {
    this.print(`
<span style="font-weight:700;text-decoration:underline;">Sidharth Sreekumar — Software Engineer</span>
Kerala, India | +91 9645332233 | sidharthsmsd@gmail.com
• Backend engineer at Verteil Technologies. Co-owned the Riyadh Air NDC (airline retail API) integration and owned the Pegasus Airlines integration at the connector layer.
• Built the airline connectors (v1 REST and v3 gRPC for internal use) calling each airline's NDC provider and unifying IATA NDC 21.3 responses into Verteil Direct Connect (VDC) format.
• Builds Java 18+ and Spring Boot microservices on AWS with gRPC, PostgreSQL, Redis, and OAuth 2.0/JWT security.
• Uses GitHub Actions, ArgoCD, Java Flight Recorder (JFR), Grafana, and Kibana for CI/CD automation, load testing, and observability.
• Builds agentic developer tooling, such as claude-agy-cowork where Claude plans and reviews while Antigravity writes the code.
`, false);
  }

  cmdSkills() {
    this.print(`
<span style="font-weight:700;">Backend &amp; data:</span> Java 18+, Spring Boot, gRPC &amp; Protobuf, REST · OAuth 2.0 / JWT, Redis &amp; PostgreSQL
<span style="font-weight:700;">Cloud &amp; delivery:</span> AWS, Docker, GitHub Actions, ArgoCD, Git
<span style="font-weight:700;">Performance &amp; observability:</span> JFR, JVM profiling, Load testing, Grafana, Kibana
<span style="font-weight:700;">AI &amp; agentic workflows:</span> Claude Code, Antigravity, Codex, GitHub Copilot, Plugins, skills &amp; hooks
<span style="font-weight:700;">Also used:</span> Python, OpenCV, C++, JavaScript, MySQL, Neo4j, LangChain, GPT-4o API
`, false);
  }

  cmdExperience() {
    this.print(`
<span style="font-weight:700;">1. Software Engineer @ Verteil Technologies Pvt. Ltd (Oct 2023 – Present)</span>
   • Co-owned the Riyadh Air NDC integration and owned the Pegasus Airlines integration at the connector layer: each connector calls the airline's NDC provider and unifies its IATA NDC 21.3 response into Verteil Direct Connect (VDC) format.
   • v1 REST connectors: air shopping, flight price, order create, and ancillaries before and after booking.
   • v3 gRPC connectors (internal): reissue, deferred ticketing, and processing the order change notifications airlines send to our webhook.
   • Built Java 18+ and Spring Boot microservices on AWS (PostgreSQL, Redis, gRPC between services) and OAuth 2.0 / JWT-secured REST APIs that standardize airline data retrieval; Copilot and Claude Code scaffolding made feature delivery 30% faster.
   • Automated CI/CD pipelines with GitHub Actions and ArgoCD, validated peak load with JFR profiling, and built Kibana and Grafana dashboards to reduce MTTR for production issues.

<span style="font-weight:700;">2. Software Engineering Intern @ Verteil Technologies Pvt. Ltd (Mar 2023 – Jul 2023)</span>
   • Built backend services using Java, Spring Boot, and REST APIs for airline data processing workflows.
   • Worked closely with senior engineers in Agile sprints on clean code, testing, and debugging.
`, false);
  }

  cmdProjects() {
    this.print(`
• <span style="font-weight:700;">claude-agy-cowork (2026 · Claude Code plugin):</span> A switchable Claude Code plugin that splits the work: Claude designs, plans and reviews; Antigravity (agy) writes the code, with a logged delegate script, diff/test verification, and a stall watchdog. <a href="https://github.com/sdd410/claude-agy-cowork" target="_blank" rel="noopener noreferrer" style="color:var(--signal);text-decoration:underline;">github.com/sdd410/claude-agy-cowork</a>
• <span style="font-weight:700;">Security &amp; Surveillance using Swarm Drones (2022 – 2023):</span> Decentralized flight-path coordination algorithms and real-time OpenCV object detection in Python. <a href="https://github.com/sdd410/AeroSentinel" target="_blank" rel="noopener noreferrer" style="color:var(--signal);text-decoration:underline;">github.com/sdd410/AeroSentinel</a>
• <span style="font-weight:700;">Earlier work — Sign Language Gesture Detection (2022 – 2023):</span> CNN and OpenCV pipeline for real-time hand gesture segmentation and text translation in Python. <a href="https://github.com/sdd410/SignBridge" target="_blank" rel="noopener noreferrer" style="color:var(--signal);text-decoration:underline;">github.com/sdd410/SignBridge</a>
• <span style="font-weight:700;">Earlier work — Chronic Kidney Disease (CKD) Prediction (2021 – 2022):</span> Comparative diagnostic classification using Logistic Regression, Random Forest, and SVM with cross-validated tuning.
• <span style="font-weight:700;">Stick (Habit App):</span> Offline-first mobile habit tracker built in public. <a href="https://github.com/sdd410/Stick" target="_blank" rel="noopener noreferrer" style="color:var(--signal);text-decoration:underline;">github.com/sdd410/Stick</a>
• <span style="font-weight:700;">More on GitHub:</span> <a href="https://github.com/sdd410" target="_blank" style="color:var(--signal);text-decoration:underline;">github.com/sdd410</a>
`, false);
  }

  cmdEducation() {
    this.print(`
<span style="font-weight:700;">B.Tech in Computer Science and Engineering</span>
Amrita School of Engineering · Graduated May 2023

<span style="font-weight:700;">Certifications:</span> SQL (Intermediate &amp; Basic), Python (Basic) — HackerRank · C Programming, HTML &amp; CSS — Coursera
`, false);
  }

  cmdContact() {
    this.print(`
Email:    <a href="mailto:sidharthsmsd@gmail.com" style="color:var(--signal);text-decoration:underline;">sidharthsmsd@gmail.com</a>
Phone:    <a href="tel:+919645332233" style="color:var(--signal);text-decoration:underline;">+91 9645332233</a>
LinkedIn: <a href="https://linkedin.com/in/sdd410" target="_blank" style="color:var(--signal);text-decoration:underline;">linkedin.com/in/sdd410</a>
GitHub:   <a href="https://github.com/sdd410" target="_blank" style="color:var(--signal);text-decoration:underline;">github.com/sdd410</a>
Location: Kerala, India
`, false);
  }

  cmdJFR() {
    this.print(`
[Simulated JFR Telemetry Snapshot]
Thread Count: 2,840 | Heap: 29.5% used | ZGC Avg/Max Pause: 0.45ms / 0.92ms
JVM Status: Healthy | 0 memory leak warnings.
`, false);
  }

  cmdTheme() {
    this.print(`One palette now: signal orange on ink.`, false);
  }

  cmdSound(args = []) {
    const sub = (args[0] || '').toLowerCase();
    const engine = window.soundEngine;
    if (!engine) {
      this.print(`Sound engine unavailable.`, false);
      return;
    }

    if (sub === 'on') {
      engine.setMuted(false);
      window.updateSoundUI && window.updateSoundUI();
      engine.playPop();
      this.print(`Sound on. Fading in; ambient bed active.`, false);
    } else if (sub === 'off') {
      engine.setMuted(true);
      window.updateSoundUI && window.updateSoundUI();
      this.print(`Sound off. Master gain faded out.`, false);
    } else {
      const state = engine.isMuted ? 'off' : 'on';
      this.print(`Sound is currently ${state}. Usage: sound on | sound off`, false);
    }
  }

  cmdResume() {
    this.print(`Downloading Résumé (PDF): <a href="Sidharth_Sreekumar_SWE.pdf" download style="color:var(--signal);text-decoration:underline;">Sidharth_Sreekumar_SWE.pdf</a>`, false);
    const link = document.createElement('a');
    link.href = 'Sidharth_Sreekumar_SWE.pdf';
    link.download = 'Sidharth_Sreekumar_SWE.pdf';
    link.click();
  }

  cmdDrone() {
    this.print(`Launching Autonomous Swarm Drone Simulation...`, false);
    const btn = document.getElementById('open-drone-sim-btn');
    if (btn) {
      setTimeout(() => {
        this.toggle(false);
        btn.click();
      }, 250);
    }
  }

  cmdClear() {
    this.body.innerHTML = '';
  }

  escape(str) {
    return str.replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[m]);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.interactiveTerminalInstance = new InteractiveTerminal();
});
