/* ==========================================================================
   Tanisha Gupta — Portfolio Interactive Script
   Zero external runtime dependencies; all data strictly from resume.
   ========================================================================== */

(function () {
  'use strict';

  // ---------------- Audio Synthesizer (subtle optional UI feedback) ----------------
  let soundEnabled = false;
  let audioCtx = null;

  function playBeep(freq = 560, duration = 0.045, type = 'sine', gainVal = 0.03) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  // ---------------- Toast Helper ----------------
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  // ---------------- Multilingual Preloader (r1shabh.me-inspired) ----------------
  const preloader = document.getElementById('preloader');
  const preloaderSlot = document.getElementById('preloader-word-slot');
  const preloaderPath = document.getElementById('preloader-curve-path');

  const greetings = [
    { text: 'Hello', lang: 'en', dir: 'ltr' },
    { text: 'Bonjour', lang: 'fr', dir: 'ltr' },
    { text: 'नमस्ते', lang: 'hi', dir: 'ltr' },
    { text: 'Olá', lang: 'pt', dir: 'ltr' },
    { text: 'Hola', lang: 'es', dir: 'ltr' },
    { text: 'Ciao', lang: 'it', dir: 'ltr' },
    { text: 'こんにちは', lang: 'ja', dir: 'ltr' },
    { text: 'Guten Tag', lang: 'de', dir: 'ltr' },
    { text: 'مرحبا', lang: 'ar', dir: 'rtl' },
    { text: 'Привет', lang: 'ru', dir: 'ltr' },
    { text: 'สวัสดี', lang: 'th', dir: 'ltr' },
    { text: 'Xin chào', lang: 'vi', dir: 'ltr' }
  ];

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let preloaderTimers = [];
  let preloaderFinished = false;

  function showGreeting(item) {
    if (!preloaderSlot) return;
    const prevWords = preloaderSlot.querySelectorAll('.preloader-word.is-active');
    prevWords.forEach((node) => {
      node.classList.remove('is-active');
      node.classList.add('is-exit');
      setTimeout(() => node.remove(), 340);
    });

    const next = document.createElement('span');
    next.className = 'preloader-word is-enter';
    next.lang = item.lang;
    next.dir = item.dir;
    next.textContent = item.text;
    preloaderSlot.appendChild(next);

    // Force layout so the browser transitions cleanly from is-enter -> is-active
    void next.offsetWidth;
    next.classList.remove('is-enter');
    next.classList.add('is-active');
  }

  function finishPreloader() {
    if (preloaderFinished || !preloader) return;
    preloaderFinished = true;
    preloaderTimers.forEach((id) => clearTimeout(id));
    preloaderTimers = [];
    document.body.classList.remove('preloader-active');

    if (prefersReducedMotion) {
      preloader.classList.add('hidden');
      return;
    }

    preloader.classList.add('is-leaving');
    const duration = 680;
    const start = performance.now();

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = easeInOutCubic(p);
      // Slide upward off-screen while bowing the bottom edge into a smooth arch
      const translatePct = -128 * eased;
      const arch = Math.sin(p * Math.PI) * 260;
      preloader.style.transform = `translate3d(0, ${translatePct}%, 0)`;
      if (preloaderPath) {
        preloaderPath.setAttribute('d', `M0 0 H1440 V1000 Q720 ${(1000 + arch).toFixed(1)} 0 1000 Z`);
      }
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        preloader.classList.add('hidden');
      }
    }
    requestAnimationFrame(step);
  }

  if (preloader && preloaderSlot) {
    if (prefersReducedMotion) {
      preloaderTimers.push(setTimeout(finishPreloader, 450));
    } else {
      document.body.classList.add('preloader-active');
      let elapsed = 620; // Hold "Hello" slightly longer on initial mount
      for (let i = 1; i < greetings.length; i++) {
        const item = greetings[i];
        preloaderTimers.push(setTimeout(() => showGreeting(item), elapsed));
        elapsed += 320;
      }
      // Pause briefly on the final greeting ("Xin chào") before lifting the curtain
      preloaderTimers.push(setTimeout(finishPreloader, elapsed + 380));
    }

    // Allow impatient visitors to click or press Escape/Space/Enter to skip
    preloader.addEventListener('click', finishPreloader);
    const onPreloaderKey = (e) => {
      if (preloaderFinished) {
        window.removeEventListener('keydown', onPreloaderKey);
        return;
      }
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        window.removeEventListener('keydown', onPreloaderKey);
        finishPreloader();
      }
    };
    window.addEventListener('keydown', onPreloaderKey);
  }

  // ---------------- Theme Toggle ----------------
  const themeBtn = document.getElementById('theme-toggle-btn');
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('tg-theme');
  if (savedTheme === 'dark') root.classList.add('dark');

  themeBtn.addEventListener('click', () => {
    const isDark = root.classList.toggle('dark');
    localStorage.setItem('tg-theme', isDark ? 'dark' : 'light');
    playBeep(isDark ? 420 : 660, 0.06);
    drawGlobe();
  });

  // ---------------- Cover Moon & Stars ----------------
  const coverCard = document.getElementById('cover-card');
  const coverStars = document.getElementById('cover-stars');
  const starCoords = [
    [12, 18], [24, 34], [38, 12], [52, 26], [64, 15], [75, 38], [86, 16],
    [18, 46], [31, 24], [44, 42], [58, 8], [71, 22], [91, 34], [6, 32]
  ];
  starCoords.forEach(([x, y], i) => {
    const s = document.createElement('span');
    s.className = 'cover-star';
    s.style.left = x + '%';
    s.style.top = y + '%';
    s.style.animationDelay = (i * 0.27) + 's';
    coverStars.appendChild(s);
  });

  function toggleCoverMoon() {
    coverCard.classList.toggle('moon-lit');
    playBeep(520, 0.05);
  }
  coverCard.addEventListener('click', toggleCoverMoon);
  coverCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCoverMoon();
    }
  });

  // ---------------- Avatar Switcher ----------------
  const avatarImg = document.getElementById('avatar-img');
  const avatarToggleImg = document.getElementById('avatar-toggle-img');
  const switchAvatarBtn = document.getElementById('switch-avatar-btn');
  let showingIllustrated = true;

  function swapAvatar() {
    showingIllustrated = !showingIllustrated;
    avatarImg.style.opacity = '0';
    setTimeout(() => {
      avatarImg.src = showingIllustrated ? 'assets/avatar-illustrated.jpg' : 'assets/avatar-desk.jpg';
      avatarImg.alt = showingIllustrated
        ? 'Illustrated portrait of Tanisha Gupta'
        : 'Dark-mode late-night developer desk setup';
      avatarImg.style.opacity = '1';
    }, 140);
    playBeep(showingIllustrated ? 620 : 480, 0.05);
  }
  avatarToggleImg.addEventListener('click', swapAvatar);
  switchAvatarBtn.addEventListener('click', swapAvatar);

  // ---------------- Sound Toggle ----------------
  const soundBtn = document.getElementById('sound-toggle-btn');
  const soundIcon = document.getElementById('sound-icon');
  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    soundBtn.setAttribute('aria-label', soundEnabled ? 'Disable sound' : 'Enable sound');
    soundIcon.innerHTML = soundEnabled
      ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'
      : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
    if (soundEnabled) playBeep(680, 0.06);
    showToast(soundEnabled ? 'Subtle UI sounds enabled' : 'Sound muted');
  });

  // ---------------- Rotating Hero Subtitle ----------------
  const rotatingRoles = [
    'B.Tech CSE Student',
    'RAG Systems Builder',
    'Agentic AI Developer',
    'FastAPI Backend Builder'
  ];
  const roleEl = document.getElementById('rotating-role');
  let roleIdx = 0;
  setInterval(() => {
    roleEl.classList.add('swap');
    setTimeout(() => {
      roleIdx = (roleIdx + 1) % rotatingRoles.length;
      roleEl.textContent = rotatingRoles[roleIdx];
      roleEl.classList.remove('swap');
    }, 260);
  }, 3000);

  // ---------------- Copy Phone & Email ----------------
  document.getElementById('copy-phone-btn').addEventListener('click', () => {
    navigator.clipboard?.writeText('+91 8791942584').catch(() => {});
    showToast('Phone copied: +91 8791942584');
    playBeep(620, 0.045);
  });
  document.getElementById('copy-email-btn').addEventListener('click', () => {
    navigator.clipboard?.writeText('gtanisha162@gmail.com').catch(() => {});
    showToast('Email copied: gtanisha162@gmail.com');
    playBeep(620, 0.045);
  });

  // ---------------- Tech Stack Marquee ----------------
  const marqueeItems = [
    { name: 'Python', color: '#3776ab', dot: 'Py' },
    { name: 'FastAPI', color: '#009688', dot: 'FA' },
    { name: 'LangGraph', color: '#1c3c3c', dot: 'LG' },
    { name: 'CrewAI', color: '#f97316', dot: 'CA' },
    { name: 'LlamaIndex', color: '#2563eb', dot: 'LI' },
    { name: 'ChromaDB', color: '#ef4444', dot: 'Ch' },
    { name: 'Supabase', color: '#10b981', dot: 'Sb' },
    { name: 'Google Gemini', color: '#2563eb', dot: 'Gm' },
    { name: 'DeepSeek-R1', color: '#4f46e5', dot: 'DS' },
    { name: 'Hugging Face', color: '#f59e0b', dot: 'HF' },
    { name: 'PostgreSQL', color: '#336791', dot: 'PG' },
    { name: 'C++', color: '#00599c', dot: 'C+' },
    { name: 'JavaScript', color: '#ca8a04', dot: 'JS' },
    { name: 'OpenRouter', color: '#525252', dot: 'OR' },
    { name: 'Pytest', color: '#0ea5e9', dot: 'Pt' },
    { name: 'AWS', color: '#d97706', dot: 'AW' }
  ];

  const track = document.getElementById('marquee-track');
  function buildPill(item) {
    return `<span class="tech-pill">
      <span class="tech-dot-icon" style="border-radius:4px;background:${item.color};color:#fff;font-family:var(--font-mono);font-size:0.55rem;font-weight:700;">${item.dot}</span>
      ${item.name}
    </span>`;
  }
  track.innerHTML = marqueeItems.map(buildPill).join('') + marqueeItems.map(buildPill).join('');

  // ---------------- Projects Data & Grid/List View ----------------
  const projects = [
    {
      id: 'repoguardian',
      title: 'RepoGuardian',
      subtitle: 'Software Agent SDK',
      featured: true,
      image: 'assets/proj-repoguardian.jpg',
      summary: 'Python agent SDK letting an LLM search code, read & edit files, run commands, and audit repositories via tool calling.',
      metric: '600+ LOC audited',
      stack: ['Python', 'FastAPI', 'OpenRouter', 'Pytest'],
      chips: [
        { label: 'Py', bg: '#3776ab', fg: '#fff' },
        { label: 'FA', bg: '#009688', fg: '#fff' },
        { label: 'OR', bg: '#171717', fg: '#fff' },
        { label: 'Pt', bg: '#0ea5e9', fg: '#fff' }
      ],
      github: 'https://github.com/tanisha162/repo-guardian-agent',
      bullets: [
        'Built a Python agent SDK that lets an LLM search code, read and edit files, run commands, and maintain conversation history using LLM tool calling.',
        'Found and fixed 2 issues in the project’s own 600+ LOC codebase, with audits taking 10–25 seconds, by adding repository checks for security, error handling, packaging, and tests.',
        'Delivered 3 FastAPI endpoints, 2 reusable agent skills, and a Python client, validated by 8 Pytest cases covering tool execution, path validation, and API routes.'
      ]
    },
    {
      id: 'snapclass',
      title: 'SnapClass',
      subtitle: 'AI Attendance & Identity Verification',
      featured: false,
      image: 'assets/proj-snapclass.jpg',
      summary: 'Automated student attendance using Dlib face embeddings, QR/code enrollment, teacher & student portals, and Supabase.',
      metric: '95% accuracy',
      stack: ['Python', 'Streamlit', 'Dlib', 'Supabase'],
      chips: [
        { label: 'Py', bg: '#3776ab', fg: '#fff' },
        { label: 'St', bg: '#ff4b4b', fg: '#fff' },
        { label: 'Dl', bg: '#1e3a8a', fg: '#fff' },
        { label: 'Sb', bg: '#10b981', fg: '#fff' }
      ],
      github: 'https://github.com/tanisha162/SNAPCLASS',
      bullets: [
        'Automated student attendance recording by building an application that uses Dlib face embeddings to identify students.',
        'Streamlined student and subject management by adding QR/code-based student enrollment, teacher and student portals, and Supabase integration for student and subject records.',
        'Achieved 95% face-recognition accuracy, measured by testing the system with 50 students across 100–200 attempts.'
      ]
    },
    {
      id: 'ragenius',
      title: 'RAGenius AI',
      subtitle: 'Retrieval-Augmented Document Q&A',
      featured: false,
      image: 'assets/proj-ragenius.jpg',
      summary: 'RAG pipeline with Hugging Face embeddings, ChromaDB vector search, and DeepSeek-R1 answering PDF questions in ~2 seconds.',
      metric: '~2s response',
      stack: ['Python', 'LlamaIndex', 'ChromaDB', 'FastAPI'],
      chips: [
        { label: 'Py', bg: '#3776ab', fg: '#fff' },
        { label: 'LI', bg: '#2563eb', fg: '#fff' },
        { label: 'Ch', bg: '#ef4444', fg: '#fff' },
        { label: 'FA', bg: '#009688', fg: '#fff' }
      ],
      github: 'https://github.com/tanisha162/RAGenius-AI',
      bullets: [
        'Built a RAG pipeline with Hugging Face embeddings and ChromaDB to retrieve relevant content from PDFs.',
        'Generated answers to document questions using DeepSeek-R1 by implementing PDF processing, text chunking, vector storage, and context retrieval.',
        'Achieved approximately 2-second response times, measured by testing the system with 10 PDFs of 50–100 pages each.'
      ]
    }
  ];

  const projectsGrid = document.getElementById('projects-grid');
  projectsGrid.innerHTML = projects.map((p) => `
    <button type="button" class="project-card ${p.featured ? 'featured' : ''}" data-project-id="${p.id}">
      <div class="project-media">
        <img src="${p.image}" alt="${p.title} — ${p.subtitle} preview">
      </div>
      <div class="project-body">
        <div class="project-title-row">
          <h3 class="project-title">${p.title}</h3>
          <span class="project-arrow" aria-hidden="true">↗</span>
        </div>
        <p class="project-desc">${p.summary}</p>
        <div class="project-footer">
          <div class="stack-avatars" aria-label="Tech stack">
            ${p.chips.map((c) => `<span class="stack-chip" style="background:${c.bg};color:${c.fg};" title="${c.label}">${c.label}</span>`).join('')}
          </div>
          <span class="metric-pill">${p.metric}</span>
        </div>
      </div>
    </button>
  `).join('');

  // Grid / List view switcher
  const listBtn = document.getElementById('view-list-btn');
  const gridBtn = document.getElementById('view-grid-btn');
  listBtn.addEventListener('click', () => {
    projectsGrid.classList.add('list-view');
    listBtn.classList.add('active');
    gridBtn.classList.remove('active');
    listBtn.setAttribute('aria-pressed', 'true');
    gridBtn.setAttribute('aria-pressed', 'false');
    playBeep(500, 0.04);
  });
  gridBtn.addEventListener('click', () => {
    projectsGrid.classList.remove('list-view');
    gridBtn.classList.add('active');
    listBtn.classList.remove('active');
    gridBtn.setAttribute('aria-pressed', 'true');
    listBtn.setAttribute('aria-pressed', 'false');
    playBeep(580, 0.04);
  });

  // Project Detail Modal
  const pmTitle = document.getElementById('pm-title');
  const pmBody = document.getElementById('pm-body');
  projectsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-project-id]');
    if (!card) return;
    const p = projects.find((x) => x.id === card.dataset.projectId);
    if (!p) return;
    pmTitle.textContent = `${p.title} — ${p.subtitle}`;
    pmBody.innerHTML = `
      <img src="${p.image}" alt="${p.title} preview" class="modal-cover">
      <div class="modal-pills">
        ${p.stack.map((s) => `<span class="mini-tool-badge">${s}</span>`).join('')}
        <span class="metric-pill">${p.metric}</span>
      </div>
      <ul class="modal-bullets">
        ${p.bullets.map((b) => `<li>${b}</li>`).join('')}
      </ul>
      <div class="modal-actions">
        <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="btn btn-dark">
          View on GitHub ↗
        </a>
        <button type="button" class="btn btn-outline" data-close-modal>Close</button>
      </div>
    `;
    openModal('project-modal');
  });
  projectsGrid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('[data-project-id]');
    if (!card) return;
    e.preventDefault();
    card.click();
  });

  // ---------------- Experience & Education Timeline ----------------
  const experiences = [
    {
      role: 'Full Stack Web Developer Intern',
      org: 'MSG Technologies',
      date: 'Sep 2026 – Nov 2026',
      summary: 'Built a Python AI embedding & summarization pipeline with Supabase vector search at ~2-second retrieval latency.',
      tools: ['Python', 'Gemini Embeddings', 'Supabase Vector', 'REST APIs'],
      bullets: [
        'Built a Python AI pipeline that turns 10–20 academic profiles into Gemini embeddings and summaries in about 5–15 seconds.',
        'Enabled semantic search over academic profiles with Supabase vector storage, at about 2-second retrieval latency in testing.',
        'Collaborated with a development team on REST APIs connecting frontend apps to backend AI services and databases.'
      ],
      open: true
    },
    {
      role: 'Software Engineer Intern',
      org: 'Tridevum Technologies',
      date: 'Mar 2026 – Aug 2026',
      summary: 'Engineered an Agentic AI app with multi-step reasoning, tool calling, and 7 FastAPI REST endpoints.',
      tools: ['Python', 'Gemini API', 'FastAPI', 'Agentic Workflows'],
      bullets: [
        'Built an Agentic AI app with Python and Gemini API to automate repetitive workflows and reduce manual execution time.',
        'Implemented multi-step reasoning, tool calling, and task planning for autonomous execution of user-directed tasks.',
        'Developed 7 FastAPI REST endpoints and integrated external APIs to connect AI-driven workflows with backend services.',
        'Collaborated with a team to build and test features, review code, and improve application performance and output quality.'
      ],
      open: false
    },
    {
      role: 'Software Engineering Intern',
      org: 'Traviez Innovations Pvt. Ltd.',
      date: 'May 2025 – Jul 2025',
      summary: 'Delivered 8 authenticated FastAPI REST endpoints for a live city guide app (~500 ms–1s response times).',
      tools: ['Python', 'FastAPI', 'React.js', 'Session Auth'],
      bullets: [
        'Delivered 8 REST API endpoints for a live location-based city guide application, enabling search, geospatial filtering, and shop verification, by building them with Python and FastAPI.',
        'Secured backend operations and improved request handling, by implementing session-based authentication and data validation.',
        'Confirmed API response times of approximately 500 ms–1 second, by testing functionality with multiple testing methods and integrating the services with a React.js frontend.'
      ],
      open: false
    },
    {
      role: 'B.Tech, Computer Science & Engineering',
      org: 'Jaypee University · CGPA: 7.7/10',
      date: 'Aug 2023 – May 2027',
      summary: 'Computer Science undergraduate building LLM-powered apps, RAG pipelines, and production backends alongside coursework.',
      tools: ['DSA', 'Python', 'C++', 'SQL', 'Machine Learning', 'NLP'],
      bullets: [
        'Solved 500+ Data Structures and Algorithms problems across LeetCode and GeeksforGeeks.',
        'Secured 3rd Rank in the Naukri 360 Silver League Weekly Coding Leaderboard.',
        'Achieved 5th position university-wide in the Advanced Python Bootcamp.'
      ],
      open: false
    }
  ];

  const timelineEl = document.getElementById('experience-timeline');
  timelineEl.innerHTML = experiences.map((exp, idx) => `
    <div class="timeline-item ${exp.open ? 'open' : ''}" data-exp-idx="${idx}">
      <span class="timeline-dot" aria-hidden="true"></span>
      <button type="button" class="timeline-trigger" aria-expanded="${exp.open}">
        <div class="timeline-head-main">
          <div>
            <h3 class="timeline-role">${exp.role}</h3>
            <p class="timeline-org">${exp.org}</p>
          </div>
          <span class="timeline-chevron" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
        </div>
        <span class="timeline-date">${exp.date}</span>
      </button>
      <p class="timeline-summary">${exp.summary}</p>
      <div class="timeline-panel">
        <div class="timeline-panel-inner">
          <div class="timeline-details">
            <p class="detail-sublabel">Technologies &amp; Focus</p>
            <div class="timeline-tools">
              ${exp.tools.map((t) => `<span class="mini-tool-badge">${t}</span>`).join('')}
            </div>
            <p class="detail-sublabel">What I did</p>
            <ul class="timeline-bullets">
              ${exp.bullets.map((b) => `<li>${b}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  timelineEl.addEventListener('click', (e) => {
    const trigger = e.target.closest('.timeline-trigger');
    if (!trigger) return;
    const item = trigger.closest('.timeline-item');
    const isOpen = item.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(isOpen));
    playBeep(isOpen ? 560 : 440, 0.04);
  });

  // ---------------- Github Activity 52x7 Dot-Matrix Calendar ----------------
  const ghMonthsEl = document.getElementById('gh-months');
  const ghGridEl = document.getElementById('gh-grid');
  const ghStatusNote = document.getElementById('gh-status-note');

  const ghSnapshot = {"start":"2025-12-29","end":"2026-12-27","active":[["2026-05-13",27],["2026-05-15",1],["2026-06-01",1],["2026-06-12",2],["2026-06-20",3],["2026-06-22",5],["2026-06-23",16],["2026-06-24",13],["2026-06-25",20],["2026-06-26",23],["2026-06-27",20],["2026-06-28",26],["2026-07-02",11],["2026-07-03",15],["2026-07-07",8],["2026-07-20",10],["2026-07-21",19],["2026-07-22",5],["2026-07-24",3],["2026-07-25",7],["2026-07-26",4],["2026-07-27",3],["2026-07-28",5],["2026-07-29",7],["2026-07-30",8],["2026-07-31",5],["2026-08-01",7],["2026-08-02",2],["2026-08-09",10],["2026-08-10",6],["2026-08-11",5],["2026-08-15",4],["2026-08-24",3],["2026-09-05",2],["2026-09-06",5],["2026-09-11",6],["2026-09-14",3],["2026-09-15",10],["2026-09-16",10],["2026-09-17",7],["2026-09-18",3],["2026-09-19",10],["2026-09-20",5],["2026-09-21",16],["2026-09-22",2],["2026-09-24",4],["2026-09-25",5],["2026-09-26",12],["2026-09-27",9],["2026-09-28",2],["2026-09-29",1],["2026-09-30",1],["2026-10-01",3],["2026-10-15",4],["2026-11-01",7],["2026-11-02",2],["2026-11-03",1],["2026-11-04",3],["2026-11-05",3],["2026-11-06",6],["2026-11-07",6],["2026-11-08",5],["2026-11-09",3],["2026-11-10",28],["2026-11-11",5],["2026-11-12",2],["2026-11-13",3],["2026-11-14",1],["2026-11-15",6],["2026-11-16",14],["2026-11-17",8],["2026-11-18",7],["2026-11-19",8],["2026-11-20",13],["2026-11-21",6],["2026-11-22",10],["2026-11-23",7],["2026-11-24",7],["2026-11-25",5],["2026-11-26",2],["2026-11-27",6],["2026-11-28",7],["2026-11-29",7],["2026-11-30",4],["2026-12-01",3],["2026-12-02",2],["2026-12-03",3],["2026-12-07",3],["2026-12-08",5],["2026-12-09",5],["2026-12-10",5],["2026-12-11",5],["2026-12-12",4],["2026-12-13",6],["2026-12-14",15],["2026-12-15",12],["2026-12-16",22],["2026-12-17",3],["2026-12-18",3],["2026-12-19",3],["2026-12-20",2],["2026-12-22",3],["2026-12-23",3],["2026-12-24",5],["2026-12-25",5],["2026-12-26",3],["2026-12-27",3]]};

  function expandSnapshot(snap) {
    const activeMap = new Map(snap.active);
    const out = [];
    const d = new Date(snap.start + 'T00:00:00');
    const end = new Date(snap.end + 'T00:00:00');
    while (d <= end) {
      const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      out.push({ date: iso, count: activeMap.get(iso) || 0 });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }

  function renderContributionCalendar(contributions, sourceLabel) {
    if (!Array.isArray(contributions) || !contributions.length) return;
    const recent = contributions.slice(-364);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const labels = [];
    for (let m = 0; m < 12; m++) {
      const idx = Math.min(recent.length - 1, Math.floor((m / 12) * recent.length));
      const dt = new Date(recent[idx].date + 'T00:00:00');
      labels.push(monthNames[dt.getMonth()]);
    }
    ghMonthsEl.innerHTML = labels.map((m) => `<span>${m}</span>`).join('');

    let total = 0;
    let activeDays = 0;
    let busiest = 0;
    let curStreak = 0;
    let longestStreak = 0;

    ghGridEl.innerHTML = recent.map((day) => {
      const c = Number(day.count) || 0;
      total += c;
      if (c > 0) {
        activeDays += 1;
        curStreak += 1;
        if (curStreak > longestStreak) longestStreak = curStreak;
        if (c > busiest) busiest = c;
      } else {
        curStreak = 0;
      }
      const lvl = c === 0 ? 0 : (c <= 2 ? 1 : c <= 5 ? 2 : c <= 10 ? 3 : 4);
      const cls = lvl ? `l${lvl}` : '';
      const text = c > 0 ? (c > 99 ? '99' : c) : '';
      return `<span class="gh-cell ${cls}" title="${day.date}: ${c} contribution${c === 1 ? '' : 's'}">${text}</span>`;
    }).join('');

    document.getElementById('gh-longest-streak').textContent = String(longestStreak);
    document.getElementById('gh-active-days').textContent = String(activeDays);
    document.getElementById('gh-busiest-day').textContent = String(busiest);
    document.getElementById('gh-total-contribs').textContent = total.toLocaleString();
    const hlGh = document.getElementById('hl-gh-num');
    if (hlGh) hlGh.textContent = total.toLocaleString();
    ghStatusNote.textContent = sourceLabel || 'Hover any circle for daily contribution count';
  }

  // Render real snapshot immediately so offline/sandboxed previews stay populated
  renderContributionCalendar(expandSnapshot(ghSnapshot), 'GitHub snapshot (Dec 27, 2026) · Refreshes live when online');

  // Auto-refresh live GitHub contributions, profile stats & latest public event
  fetch('https://github-contributions-api.jogruber.de/v4/tanisha162?y=last')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.contributions)) {
        renderContributionCalendar(data.contributions, 'Live data from GitHub · Hover any circle for daily count');
      }
    })
    .catch(() => {});

  fetch('https://api.github.com/users/tanisha162')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data || typeof data.public_repos !== 'number') return;
      document.getElementById('live-gh-meta').textContent =
        `${data.followers} followers · ${data.public_repos} repos`;
      const hlGhSub = document.getElementById('hl-gh-sub');
      if (hlGhSub) hlGhSub.textContent = `Last 12 months · ${data.public_repos} repos`;
    })
    .catch(() => {});

  fetch('https://api.github.com/users/tanisha162/events/public?per_page=1')
    .then((r) => (r.ok ? r.json() : null))
    .then((events) => {
      if (!Array.isArray(events) || !events[0]) return;
      const ev = events[0];
      const repo = ev.repo?.name || 'tanisha162';
      const label = ev.type === 'PushEvent' ? 'Pushed to'
        : ev.type === 'PullRequestEvent' ? 'Opened PR in'
        : ev.type === 'CreateEvent' ? 'Updated'
        : 'Active in';
      document.getElementById('live-gh-text').innerHTML = `${label} <strong>${escapeHtml(repo)}</strong>`;
    })
    .catch(() => {});

  // ---------------- Insights Dual-Line LeetCode Chart ----------------
  const insightsSvg = document.getElementById('insights-svg');
  const lcDefaults = {
    username: 'tanisha162',
    easy: 186,
    medium: 245,
    hard: 50,
    ranking: 242368,
    streak: 21,
    longestStreak: 25,
    acceptanceRate: 79.3
  };

  function computeStreaks(submissionCalendar) {
    if (!submissionCalendar || typeof submissionCalendar !== 'object') return null;
    const daySet = new Set();
    for (const [ts, cnt] of Object.entries(submissionCalendar)) {
      if (Number(cnt) > 0) {
        const d = new Date(Number(ts) * 1000);
        const iso = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
        daySet.add(iso);
      }
    }
    if (!daySet.size) return null;
    const sorted = Array.from(daySet).sort();

    // Longest streak
    let longest = 0;
    let run = 0;
    let prevTime = null;
    for (const iso of sorted) {
      const t = Date.parse(iso + 'T00:00:00Z');
      run = (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) ? run + 1 : 1;
      if (run > longest) longest = run;
      prevTime = t;
    }

    // Current streak ending today or yesterday (UTC)
    const now = new Date();
    const toIso = (dt) => dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
    let cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (!daySet.has(toIso(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
    let current = 0;
    while (daySet.has(toIso(cursor))) {
      current += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return { current, longest };
  }

  function renderInsightsChart(stats, isLive) {
    const W = 680, H = 185;
    const padL = 44, padR = 44, padT = 22, padB = 34;
    const xs = [padL, W / 2, W - padR];
    const plotH = H - padT - padB;
    const baseY = padT + plotH;

    const easy = Math.max(0, Number(stats.easy) || 0);
    const med = Math.max(0, Number(stats.medium) || 0);
    const hard = Math.max(0, Number(stats.hard) || 0);
    const total = easy + med + hard;
    const maxVal = Math.max(10, total);
    const cum = [easy, easy + med, total];
    const per = [easy, med, hard];

    const toY = (v) => baseY - (v / maxVal) * (plotH - 8);
    const cumPts = cum.map((v, i) => [xs[i], toY(v)]);
    const perPts = per.map((v, i) => [xs[i], toY(v)]);

    const cumPath = `M ${cumPts[0][0]} ${cumPts[0][1]} C ${xs[0] + 100} ${cumPts[0][1] - 10}, ${xs[1] - 100} ${cumPts[1][1] + 6}, ${cumPts[1][0]} ${cumPts[1][1]} S ${xs[2] - 80} ${cumPts[2][1] + 2}, ${cumPts[2][0]} ${cumPts[2][1]}`;
    const perPath = `M ${perPts[0][0]} ${perPts[0][1]} C ${xs[0] + 100} ${perPts[0][1] - 6}, ${xs[1] - 100} ${perPts[1][1]}, ${perPts[1][0]} ${perPts[1][1]} S ${xs[2] - 90} ${perPts[2][1] - 12}, ${perPts[2][0]} ${perPts[2][1]}`;

    insightsSvg.innerHTML = `
      <line x1="${padL}" y1="${baseY}" x2="${W - padR}" y2="${baseY}" stroke="var(--border)" stroke-width="1"/>
      <path d="${cumPath}" fill="none" stroke="var(--accent-blue)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="${perPath}" fill="none" stroke="var(--fg)" stroke-width="2.2" stroke-linecap="round"/>
      ${cumPts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--bg)" stroke="var(--accent-blue)" stroke-width="2.2"><title>Cumulative: ${cum[i]}</title></circle>`).join('')}
      ${perPts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.2" fill="var(--bg)" stroke="var(--fg)" stroke-width="2.2"><title>${['Easy','Medium','Hard'][i]}: ${per[i]}</title></circle>`).join('')}
      <text x="${xs[0]}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-fg)">Easy (${easy})</text>
      <text x="${xs[1]}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-fg)">Medium (${med})</text>
      <text x="${xs[2]}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted-fg)">Hard (${hard})</text>
    `;

    document.getElementById('lc-solved-val').textContent = total.toLocaleString();
    document.getElementById('lc-streak-val').textContent = stats.streak ? `${stats.streak} days` : '—';
    document.getElementById('lc-diff-label').textContent = `Per difficulty (Easy ${easy} · Medium ${med} · Hard ${hard})`;

    const hlLcNum = document.getElementById('hl-lc-num');
    const hlLcSub = document.getElementById('hl-lc-sub');
    if (hlLcNum) hlLcNum.textContent = total.toLocaleString();
    if (hlLcSub) hlLcSub.textContent = `${easy} Easy · ${med} Medium · ${hard} Hard (500+ w/ GFG)`;

    if (stats.ranking) {
      document.getElementById('insights-meta-label').textContent = `LeetCode progress · rank #${Number(stats.ranking).toLocaleString()}`;
    }
    document.getElementById('live-lc-mini').textContent = stats.streak
      ? `LeetCode ${total} solved · ${stats.streak} day streak`
      : `LeetCode ${total} solved`;

    const prefix = isLive ? 'Live from leetcode.com/u/tanisha162' : 'Snapshot (Dec 27, 2026) · Refreshes live online';
    const rateTxt = stats.acceptanceRate ? ` · ${Number(stats.acceptanceRate).toFixed(1)}% AC rate` : '';
    const maxTxt = stats.longestStreak ? ` · ${stats.longestStreak}-day max streak` : '';
    document.getElementById('lc-status-note').textContent = `${prefix}${rateTxt}${maxTxt} · 500+ total DSA w/ GFG`;
  }

  renderInsightsChart(lcDefaults, false);

  // Dual-redundant live LeetCode fetcher (wildcard CORS public APIs — works on localhost, file://, and deployed domains)
  async function syncLeetCodeLive() {
    const endpoints = [
      {
        url: 'https://leetcode-api-faisalshohag.vercel.app/tanisha162',
        parse: (d) => {
          if (!d || typeof d.totalSolved !== 'number') return null;
          const streaks = computeStreaks(d.submissionCalendar);
          const allArr = Array.isArray(d.totalSubmissions) ? d.totalSubmissions.find((x) => x.difficulty === 'All') : null;
          const acArr = Array.isArray(d.matchedUserStats?.acSubmissionNum) ? d.matchedUserStats.acSubmissionNum.find((x) => x.difficulty === 'All') : null;
          const rate = (allArr && acArr && allArr.submissions) ? (acArr.submissions / allArr.submissions) * 100 : lcDefaults.acceptanceRate;
          return {
            easy: d.easySolved,
            medium: d.mediumSolved,
            hard: d.hardSolved,
            ranking: d.ranking,
            acceptanceRate: rate,
            streak: streaks?.current ?? lcDefaults.streak,
            longestStreak: streaks?.longest ?? lcDefaults.longestStreak
          };
        }
      },
      {
        url: 'https://alfa-leetcode-api.onrender.com/tanisha162/solved',
        parse: (d) => {
          if (!d || typeof d.solvedProblem !== 'number') return null;
          const acAll = Array.isArray(d.acSubmissionNum) ? d.acSubmissionNum.find((x) => x.difficulty === 'All') : null;
          const totAll = Array.isArray(d.totalSubmissionNum) ? d.totalSubmissionNum.find((x) => x.difficulty === 'All') : null;
          const rate = (acAll && totAll && totAll.submissions) ? (acAll.submissions / totAll.submissions) * 100 : lcDefaults.acceptanceRate;
          return {
            easy: d.easySolved,
            medium: d.mediumSolved,
            hard: d.hardSolved,
            acceptanceRate: rate
          };
        }
      }
    ];

    for (const ep of endpoints) {
      try {
        const res = await fetch(ep.url);
        if (!res.ok) continue;
        const data = await res.json();
        const parsed = ep.parse(data);
        if (parsed) {
          renderInsightsChart({ ...lcDefaults, ...parsed }, true);
          return;
        }
      } catch (_) {}
    }
  }
  syncLeetCodeLive();

  // ---------------- Certifications ----------------
  const certs = [
    {
      title: 'Artificial Intelligence — Infosys Springboard',
      desc: 'Core AI concepts, applied reasoning, and practical problem solving.',
      tag: 'Certification'
    },
    {
      title: 'AWS Cloud Fundamentals',
      desc: 'Foundational cloud architecture, compute, storage, and deployment primitives.',
      tag: 'Cloud'
    },
    {
      title: 'GenAI-Powered Data Analytics Job Simulation',
      desc: 'Applying generative AI techniques to exploratory analysis and insight workflows.',
      tag: 'GenAI'
    },
    {
      title: 'Introduction to NLP Deep Learning',
      desc: 'Neural text representations, embeddings, and language modeling fundamentals.',
      tag: 'NLP / DL'
    },
    {
      title: 'Python Bootcamp — 5th University-Wide',
      desc: 'Completed Python Bootcamp and ranked 5th university-wide in the Advanced Python Bootcamp.',
      tag: 'Achievement'
    }
  ];

  document.getElementById('certifications-list').innerHTML = certs.map((c) => `
    <div class="editorial-row">
      <div>
        <h3 class="editorial-title">${c.title}</h3>
        <p class="editorial-excerpt">${c.desc}</p>
      </div>
      <span class="editorial-tag">${c.tag}</span>
    </div>
  `).join('');

  // ---------------- Guestbook (localStorage) ----------------
  const GB_KEY = 'tg-portfolio-guestbook-v1';
  const defaultNotes = [
    {
      id: 'seed-1',
      name: 'Tanisha',
      msg: 'Welcome to my corner of the internet — feel free to leave a note!',
      date: '2026-12-26',
      seed: true
    }
  ];

  function loadNotes() {
    try {
      const parsed = JSON.parse(localStorage.getItem(GB_KEY));
      return Array.isArray(parsed) && parsed.length ? parsed : defaultNotes;
    } catch {
      return defaultNotes;
    }
  }

  function saveNotes(notes) {
    try { localStorage.setItem(GB_KEY, JSON.stringify(notes)); } catch {}
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  const gbNotesEl = document.getElementById('guestbook-notes');
  function renderNotes() {
    const notes = loadNotes();
    gbNotesEl.innerHTML = notes.map((n) => `
      <div class="note-card">
        <p class="note-msg">${escapeHtml(n.msg)}</p>
        <div class="note-meta">
          <span>— ${escapeHtml(n.name)} · ${escapeHtml(n.date)}</span>
          ${n.seed ? '' : `<button type="button" class="note-delete" data-del-note="${n.id}" aria-label="Delete note">remove</button>`}
        </div>
      </div>
    `).join('');
  }
  renderNotes();

  document.getElementById('guestbook-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('gb-name');
    const msgInput = document.getElementById('gb-msg');
    const name = nameInput.value.trim();
    const msg = msgInput.value.trim();
    if (!name || !msg) return;
    const notes = loadNotes();
    notes.unshift({
      id: 'n-' + Date.now(),
      name,
      msg,
      date: new Date().toISOString().slice(0, 10),
      seed: false
    });
    saveNotes(notes);
    renderNotes();
    nameInput.value = '';
    msgInput.value = '';
    playBeep(720, 0.06);
    showToast('Note added to the wall!');
  });

  gbNotesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del-note]');
    if (!btn) return;
    const notes = loadNotes().filter((n) => n.id !== btn.dataset.delNote);
    saveNotes(notes.length ? notes : defaultNotes);
    renderNotes();
  });

  // ---------------- Interactive AI & Core CS Quiz ----------------
  const quizQuestions = [
    {
      topic: 'RAG',
      q: 'What is the primary purpose of chunking PDFs before generating embeddings in a RAG pipeline?',
      options: [
        'Fit context limits and improve retrieval precision',
        'Compress image resolution inside PDFs',
        'Bypass vector database indexing completely',
        'Encrypt user prompts before inference'
      ],
      answer: 0,
      explain: 'Smaller semantic chunks match specific queries accurately and stay within LLM token limits.'
    },
    {
      topic: 'Agents',
      q: 'In a ReAct agent loop, what follows an LLM "Thought" that requests an external tool?',
      options: [
        'Model retraining on the prompt',
        'Action execution followed by an Observation',
        'Database schema migration',
        'Immediate termination of the session'
      ],
      answer: 1,
      explain: 'ReAct alternates Reasoning (Thought), Acting (tool call), and Observing the tool output.'
    },
    {
      topic: 'Vectors',
      q: 'How does semantic search in Supabase/ChromaDB compare a query against stored profiles?',
      options: [
        'Exact ASCII alphabetical sorting',
        'Vector similarity (e.g., cosine distance) on embeddings',
        'MD5 checksum matching',
        'Random sampling from table rows'
      ],
      answer: 1,
      explain: 'Embeddings place semantically similar texts close together in high-dimensional vector space.'
    },
    {
      topic: 'FastAPI',
      q: 'Which FastAPI feature validates incoming REST JSON payloads automatically before route logic runs?',
      options: [
        'CSS media queries',
        'Pydantic type-annotated models',
        'Git commit hooks',
        'Browser cookies only'
      ],
      answer: 1,
      explain: 'FastAPI uses Pydantic models for automatic parsing, validation, and OpenAPI docs generation.'
    },
    {
      topic: 'DSA',
      q: 'What is the worst-case time complexity of binary search on a sorted array of n elements?',
      options: [
        'O(n²)',
        'O(n)',
        'O(log n)',
        'O(1)'
      ],
      answer: 2,
      explain: 'Binary search halves the remaining search interval on every comparison, taking O(log n).'
    }
  ];

  const quizCard = document.getElementById('quiz-card');
  let qIdx = 0;
  let score = 0;
  let answered = false;

  function renderQuiz() {
    if (qIdx >= quizQuestions.length) {
      const pct = Math.round((score / quizQuestions.length) * 100);
      quizCard.innerHTML = `
        <div class="quiz-top">
          <span>Completed</span>
          <span class="quiz-score">Score ${score} / ${quizQuestions.length}</span>
        </div>
        <div class="quiz-progress"><div class="quiz-progress-bar" style="width:100%"></div></div>
        <p class="quiz-question">You scored ${score}/${quizQuestions.length} (${pct}%)!</p>
        <p style="margin:0 0 1.1rem;font-size:0.88rem;color:var(--muted-fg);">
          ${score >= 4 ? 'Sharp instincts across AI engineering & CS fundamentals.' : 'Nice run — want to take another shot?'}
        </p>
        <button type="button" class="btn btn-dark" id="quiz-retry-btn">Try again</button>
      `;
      document.getElementById('quiz-retry-btn').addEventListener('click', () => {
        qIdx = 0;
        score = 0;
        answered = false;
        renderQuiz();
      });
      return;
    }

    const cur = quizQuestions[qIdx];
    const progress = ((qIdx + 1) / quizQuestions.length) * 100;
    quizCard.innerHTML = `
      <div class="quiz-top">
        <span>${cur.topic} · Question ${qIdx + 1} of ${quizQuestions.length}</span>
        <span class="quiz-score">Score ${score}</span>
      </div>
      <div class="quiz-progress"><div class="quiz-progress-bar" style="width:${progress}%"></div></div>
      <p class="quiz-question">${cur.q}</p>
      <div class="quiz-options">
        ${cur.options.map((opt, i) => `<button type="button" class="quiz-opt" data-opt-idx="${i}">${opt}</button>`).join('')}
      </div>
      <div class="quiz-feedback" id="quiz-feedback"></div>
    `;
  }
  renderQuiz();

  quizCard.addEventListener('click', (e) => {
    const optBtn = e.target.closest('[data-opt-idx]');
    if (!optBtn || answered) return;
    answered = true;
    const chosen = Number(optBtn.dataset.optIdx);
    const cur = quizQuestions[qIdx];
    const allBtns = quizCard.querySelectorAll('.quiz-opt');
    allBtns.forEach((b, i) => {
      b.disabled = true;
      if (i === cur.answer) b.classList.add('correct');
      else if (i === chosen) b.classList.add('wrong');
    });
    const ok = chosen === cur.answer;
    if (ok) score += 1;
    playBeep(ok ? 740 : 280, 0.08);
    quizCard.querySelector('.quiz-score').textContent = `Score ${score}`;
    const fb = document.getElementById('quiz-feedback');
    fb.innerHTML = `
      <span><strong>${ok ? 'Correct.' : 'Not quite.'}</strong> ${cur.explain}</span>
      <button type="button" class="btn btn-dark" id="quiz-next-btn" style="padding:0.4rem 0.9rem;font-size:0.8rem;">
        ${qIdx === quizQuestions.length - 1 ? 'See result' : 'Next →'}
      </button>
    `;
    document.getElementById('quiz-next-btn').addEventListener('click', () => {
      qIdx += 1;
      answered = false;
      renderQuiz();
    });
  });

  // ---------------- Tools Icon Grid ----------------
  const tools = [
    { name: 'Python', bg: '#eff6ff', fg: '#3776ab', svg: '<path d="M12 3c-3 0-3 1.4-3 3v2h6v1H7.5C5.6 9 4 10.6 4 12.5S5.6 16 7.5 16H9v-1.8C9 12.4 10.4 11 12.2 11H15c1.7 0 3-1.3 3-3V6c0-1.6-1.3-3-3-3h-3zm-1 2.2a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" fill="#3776ab"/><path d="M12 21c3 0 3-1.4 3-3v-2H9v-1h7.5c1.9 0 3.5-1.6 3.5-3.5S18.4 8 16.5 8H15v1.8c0 1.8-1.4 3.2-3.2 3.2H9c-1.7 0-3 1.3-3 3v2c0 1.6 1.3 3 3 3h3zm1-2.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" fill="#f59e0b"/>' },
    { name: 'FastAPI', bg: '#f0fdfa', fg: '#009688', svg: '<circle cx="12" cy="12" r="9.5" fill="#009688"/><path d="M12.8 5.5 7.5 13h4l-.7 5.5L16.5 11h-4l.3-5.5z" fill="#fff"/>' },
    { name: 'LangGraph', bg: '#f8fafc', fg: '#0f172a', svg: '<circle cx="6" cy="7" r="2.6" fill="#0f172a"/><circle cx="18" cy="7" r="2.6" fill="#2563eb"/><circle cx="12" cy="17.5" r="2.6" fill="#10b981"/><path d="M8.5 7h7M7.4 9.2l3.3 6M16.6 9.2l-3.3 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    { name: 'CrewAI', bg: '#fff7ed', fg: '#ea580c', svg: '<circle cx="9" cy="10" r="3" stroke="#ea580c" stroke-width="2" fill="none"/><circle cx="16" cy="12" r="2.5" stroke="#ea580c" stroke-width="2" fill="none"/><path d="M4.5 19c.7-2.6 2.3-4 4.5-4s3.8 1.4 4.5 4M14 19c.4-1.8 1.4-2.8 2.8-2.8 1.3 0 2.3 1 2.7 2.8" stroke="#ea580c" stroke-width="2" stroke-linecap="round" fill="none"/>' },
    { name: 'ChromaDB', bg: '#fef2f2', fg: '#ef4444', svg: '<circle cx="9.5" cy="12" r="5" fill="#ef4444" fill-opacity="0.85"/><circle cx="14.5" cy="12" r="5" fill="#3b82f6" fill-opacity="0.8"/>' },
    { name: 'Supabase', bg: '#ecfdf5', fg: '#10b981', svg: '<path d="M13.5 21a1 1 0 0 1-1.7-.7V13H5.2a1 1 0 0 1-.8-1.6l7.5-8.7a1 1 0 0 1 1.7.7V11h6.6a1 1 0 0 1 .8 1.6l-7.5 8.4z" fill="#10b981"/>' },
    { name: 'Gemini', bg: '#eff6ff', fg: '#2563eb', svg: '<path d="M12 2.5C12.9 7.9 16.1 11.1 21.5 12c-5.4.9-8.6 4.1-9.5 9.5-.9-5.4-4.1-8.6-9.5-9.5 5.4-.9 8.6-4.1 9.5-9.5z" fill="#2563eb"/>' },
    { name: 'DeepSeek', bg: '#eef2ff', fg: '#4f46e5', svg: '<rect x="4" y="4" width="16" height="16" rx="5" fill="#4f46e5"/><path d="M8.5 14c1.2-3 2.8-4.5 5-4.5 1.2 0 2.2.4 3 1.2" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="10.5" cy="11" r="1.1" fill="#fff"/>' },
    { name: 'PostgreSQL', bg: '#eff6ff', fg: '#336791', svg: '<path d="M12 4C8.4 4 6 6.4 6 9.8v4.2c0 2.8 1.6 4.6 3.5 4.8v-4.2h5v4.2c1.9-.2 3.5-2 3.5-4.8V9.8C18 6.4 15.6 4 12 4z" fill="#336791"/><circle cx="10" cy="10" r="1" fill="#fff"/><circle cx="14" cy="10" r="1" fill="#fff"/>' },
    { name: 'JavaScript', bg: '#fefce8', fg: '#ca8a04', svg: '<rect x="3" y="3" width="18" height="18" rx="3" fill="#facc15"/><text x="12" y="16.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#171717" font-family="sans-serif">JS</text>' },
    { name: 'C++', bg: '#eff6ff', fg: '#00599c', svg: '<polygon points="12 2.5 20.5 7.2 20.5 16.8 12 21.5 3.5 16.8 3.5 7.2" fill="#00599c"/><text x="12" y="15" text-anchor="middle" font-size="7.6" font-weight="800" fill="#fff" font-family="sans-serif">C++</text>' },
    { name: 'GitHub', bg: '#f5f5f5', fg: '#171717', svg: '<path fill="#171717" d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12c0-5.52-4.48-10-10-10z"/>' }
  ];

  document.getElementById('tools-grid').innerHTML = tools.map((t) => `
    <div class="tool-tile">
      <div class="tool-icon-box" style="background:${t.bg};color:${t.fg};">
        <svg viewBox="0 0 24 24">${t.svg}</svg>
      </div>
      <span class="tool-name">${t.name}</span>
    </div>
  `).join('');

  // ---------------- Modals ----------------
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    playBeep(540, 0.04);
  }
  function closeAllModals() {
    document.querySelectorAll('.modal-overlay.open').forEach((m) => m.classList.remove('open'));
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-open-modal]');
    if (openBtn) {
      e.preventDefault();
      openModal(openBtn.dataset.openModal + '-modal');
      return;
    }
    if (e.target.closest('[data-close-modal]') || e.target.classList.contains('modal-overlay')) {
      closeAllModals();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  // ---------------- Booking Modal Slots ----------------
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const times = ['11:00 AM', '2:30 PM', '5:00 PM', '7:30 PM'];
  let selectedDay = days[0];
  let selectedTime = times[1];

  const daySlotsEl = document.getElementById('day-slots');
  const timeSlotsEl = document.getElementById('time-slots');
  daySlotsEl.innerHTML = days.map((d) => `<button type="button" class="slot-pill ${d === selectedDay ? 'selected' : ''}" data-day="${d}">${d}</button>`).join('');
  timeSlotsEl.innerHTML = times.map((t) => `<button type="button" class="slot-pill ${t === selectedTime ? 'selected' : ''}" data-time="${t}">${t}</button>`).join('');

  daySlotsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    selectedDay = b.dataset.day;
    daySlotsEl.querySelectorAll('.slot-pill').forEach((p) => p.classList.toggle('selected', p === b));
  });
  timeSlotsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-time]');
    if (!b) return;
    selectedTime = b.dataset.time;
    timeSlotsEl.querySelectorAll('.slot-pill').forEach((p) => p.classList.toggle('selected', p === b));
  });

  document.getElementById('booking-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('book-name').value.trim();
    const email = document.getElementById('book-email').value.trim();
    const topic = document.getElementById('book-topic').value.trim();
    const subject = encodeURIComponent(`Intro call with ${name} — ${topic}`);
    const body = encodeURIComponent(
      `Hi Tanisha,\n\nI'd love to connect regarding: ${topic}\nPreferred slot: ${selectedDay} at ${selectedTime} IST\nReply email: ${email}\n\nBest,\n${name}`
    );
    window.location.href = `mailto:gtanisha162@gmail.com?subject=${subject}&body=${body}`;
    closeAllModals();
    showToast(`Email draft ready for ${selectedDay}, ${selectedTime} IST`);
  });

  // ---------------- Pixel-Dithered Sky-Blue Earth Globe ----------------
  function drawGlobe() {
    const canvas = document.getElementById('globe-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const style = getComputedStyle(document.documentElement);
    const cA = style.getPropertyValue('--globe-a').trim();
    const cB = style.getPropertyValue('--globe-b').trim();
    const cC = style.getPropertyValue('--globe-c').trim();
    const cD = style.getPropertyValue('--globe-d').trim();

    const cx = w / 2;
    const cy = h + 215;
    const r = 395;
    const step = 4;
    const bayer = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5]
    ];

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > r) continue;

        const nx = dx / r;
        const ny = dy / r;
        // Soft synthetic continent wave pattern
        const wave = Math.sin(nx * 5.2 + 0.6) * Math.cos(ny * 6.5 - 1.1) +
                     0.5 * Math.sin(nx * 11 - ny * 7 + 1.8) +
                     0.28 * Math.cos(nx * 16 + ny * 13);
        const rim = Math.max(0, (dist - r + 52) / 52);
        const shade = Math.max(0, Math.min(1, 0.35 + (wave * 0.28) + rim * 0.45));
        const threshold = bayer[(y / step) % 4][(x / step) % 4] / 16;

        if (dist > r - 6) {
          if (threshold < 0.72) { ctx.fillStyle = cC; ctx.fillRect(x, y, step - 1, step - 1); }
          continue;
        }
        if (shade > 0.72) {
          ctx.fillStyle = threshold < 0.65 ? cD : cC;
          ctx.fillRect(x, y, step - 1, step - 1);
        } else if (shade > 0.45) {
          ctx.fillStyle = threshold < 0.62 ? cC : cB;
          ctx.fillRect(x, y, step - 1, step - 1);
        } else if (threshold < 0.68) {
          ctx.fillStyle = threshold < 0.28 ? cB : cA;
          ctx.fillRect(x, y, step - 1, step - 1);
        }
      }
    }
  }
  drawGlobe();

  // ---------------- Scroll Reveal & Dock Active State ----------------
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  const dockLinks = Array.from(document.querySelectorAll('.floating-dock a[href^="#"]'));
  window.addEventListener('scroll', () => {
    let activeId = 'home';
    for (const link of dockLinks) {
      const id = link.getAttribute('href').slice(1);
      const sec = document.getElementById(id);
      if (sec && sec.getBoundingClientRect().top <= 240) activeId = id;
    }
    dockLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === '#' + activeId));
  }, { passive: true });

  // ---------------- Subtle Pixel Cat Companion ----------------
  const cat = document.getElementById('pixel-cat');
  const catToggleBtn = document.getElementById('cat-toggle-btn');
  let catEnabled = true;
  let catX = 48, catY = 48, targetX = 48, targetY = 48;
  cat.style.left = catX + 'px';
  cat.style.top = catY + 'px';

  window.addEventListener('mousemove', (e) => {
    targetX = e.clientX - 18;
    targetY = e.clientY + 22;
  }, { passive: true });

  catToggleBtn.addEventListener('click', () => {
    catEnabled = !catEnabled;
    cat.classList.toggle('hidden', !catEnabled);
    showToast(catEnabled ? 'Pixel cat is awake!' : 'Pixel cat went to sleep');
    playBeep(catEnabled ? 660 : 400, 0.05);
  });

  function animateCat() {
    if (catEnabled) {
      const dx = targetX - catX;
      const dy = targetY - catY;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        catX += dx * 0.05;
        catY += dy * 0.05;
        cat.style.left = catX + 'px';
        cat.style.top = catY + 'px';
        cat.classList.add('walking');
        const dir = dx < -1 ? -1 : 1;
        cat.style.setProperty('--cat-dir', String(dir));
        cat.classList.toggle('flip', dir === -1);
      } else {
        cat.classList.remove('walking');
      }
    }
    requestAnimationFrame(animateCat);
  }
  requestAnimationFrame(animateCat);
})();
