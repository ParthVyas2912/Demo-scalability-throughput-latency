/* ═══════════════════════════════════════════════════════════
   System Design Visualizer — app.js
   Interactive demos: Latency · Throughput · Scalability · Concurrency
   ═══════════════════════════════════════════════════════════ */

// ─────────────── CHART DEFAULTS ───────────────
Chart.defaults.color = '#9ca3af';
Chart.defaults.borderColor = 'rgba(255,255,255,.06)';
Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.pointStyleWidth = 10;
Chart.defaults.animation.duration = 400;

// ─────────────── NAV HIGHLIGHT ───────────────
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(l => l.classList.toggle('active', l.dataset.section === e.target.id));
    }
  });
}, { threshold: 0.35 });
sections.forEach(s => observer.observe(s));


/* ═══════════════════════════════════════════════════════════
   1 ·  LATENCY
   ═══════════════════════════════════════════════════════════ */
(() => {
  const slider = document.getElementById('latencySlider');
  const sliderVal = document.getElementById('latencySliderVal');
  const sendBtn = document.getElementById('latencySendBtn');
  const burstBtn = document.getElementById('latencyBurstBtn');
  const packet = document.getElementById('latencyPacket');
  const pipeLabel = document.getElementById('latencyPipeLabel');
  const elLast = document.getElementById('latencyLast');
  const elAvg = document.getElementById('latencyAvg');
  const elP95 = document.getElementById('latencyP95');
  const elP99 = document.getElementById('latencyP99');

  const history = [];
  let busy = false;

  // Chart
  const ctx = document.getElementById('latencyChart').getContext('2d');
  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Latency (ms)',
        data: [],
        borderColor: '#818cf8',
        backgroundColor: 'rgba(129,140,248,.15)',
        fill: true,
        tension: .3,
        pointRadius: 3,
      }]
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Request #' } },
        y: { title: { display: true, text: 'ms' }, beginAtZero: true }
      },
      plugins: { legend: { display: false } }
    }
  });

  slider.oninput = () => { sliderVal.textContent = slider.value + ' ms'; };

  function jitter(base) {
    // ±20% randomness to simulate real-world variance
    return Math.round(base * (0.8 + Math.random() * 0.4));
  }

  function percentile(arr, p) {
    const sorted = [...arr].sort((a, b) => a - b);
    const i = Math.ceil(p / 100 * sorted.length) - 1;
    return sorted[Math.max(0, i)];
  }

  function updateStats(val) {
    history.push(val);
    const avg = Math.round(history.reduce((a, b) => a + b, 0) / history.length);
    elLast.textContent = val + ' ms';
    elAvg.textContent = avg + ' ms';
    elP95.textContent = percentile(history, 95) + ' ms';
    elP99.textContent = percentile(history, 99) + ' ms';

    chart.data.labels.push(history.length);
    chart.data.datasets[0].data.push(val);
    if (chart.data.labels.length > 50) {
      chart.data.labels.shift();
      chart.data.datasets[0].data.shift();
    }
    chart.update();
  }

  async function sendRequest() {
    if (busy) return;
    busy = true;
    sendBtn.disabled = true;

    const base = parseInt(slider.value);
    const halfTrip = jitter(base) / 2;

    // Outbound
    packet.className = 'la-packet';
    packet.style.setProperty('--trip-time', halfTrip + 'ms');
    pipeLabel.textContent = 'Sending…';
    void packet.offsetWidth; // reflow
    packet.classList.add('sending');

    await sleep(halfTrip);

    // Return
    packet.className = 'la-packet';
    pipeLabel.textContent = 'Responding…';
    packet.style.setProperty('--trip-time', halfTrip + 'ms');
    void packet.offsetWidth;
    packet.classList.add('returning');

    await sleep(halfTrip);

    packet.className = 'la-packet';
    pipeLabel.textContent = 'Done ✓';
    const total = Math.round(halfTrip * 2);
    updateStats(total);

    busy = false;
    sendBtn.disabled = false;
  }

  sendBtn.onclick = sendRequest;

  burstBtn.onclick = async () => {
    for (let i = 0; i < 10; i++) {
      await sendRequest();
      await sleep(80);
    }
  };
})();


/* ═══════════════════════════════════════════════════════════
   2 ·  THROUGHPUT
   ═══════════════════════════════════════════════════════════ */
(() => {
  const capacitySlider = document.getElementById('tpCapacity');
  const capacityVal = document.getElementById('tpCapacityVal');
  const processSlider = document.getElementById('tpProcessTime');
  const processVal = document.getElementById('tpProcessTimeVal');
  const startBtn = document.getElementById('tpStartBtn');
  const resetBtn = document.getElementById('tpResetBtn');
  const slotsEl = document.getElementById('tpSlots');
  const elThroughput = document.getElementById('tpThroughput');
  const elProcessed = document.getElementById('tpProcessed');
  const elInQueue = document.getElementById('tpInQueue');
  const elElapsed = document.getElementById('tpElapsed');
  const elQueueCount = document.getElementById('tpQueueCount');
  const elDoneCount = document.getElementById('tpDoneCount');

  let running = false;
  let queue = 0;
  let processed = 0;
  let startTime = 0;
  let activeSlots = 0;
  let chartInterval = null;

  const ctx = document.getElementById('throughputChart').getContext('2d');
  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Throughput (req/s)',
        data: [],
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34,197,94,.12)',
        fill: true,
        tension: .3,
        pointRadius: 2,
      }]
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Time (s)' } },
        y: { title: { display: true, text: 'req/s' }, beginAtZero: true }
      },
      plugins: { legend: { display: false } }
    }
  });

  function renderSlots() {
    const cap = parseInt(capacitySlider.value);
    slotsEl.innerHTML = '';
    for (let i = 0; i < cap; i++) {
      const d = document.createElement('div');
      d.className = 'tp-slot' + (i < activeSlots ? ' active' : '');
      slotsEl.appendChild(d);
    }
  }

  capacitySlider.oninput = () => { capacityVal.textContent = capacitySlider.value; renderSlots(); };
  processSlider.oninput = () => { processVal.textContent = processSlider.value + ' ms'; };
  renderSlots();

  resetBtn.onclick = () => {
    running = false;
    queue = 0; processed = 0; activeSlots = 0;
    clearInterval(chartInterval);
    elThroughput.textContent = '— req/s';
    elProcessed.textContent = '0';
    elInQueue.textContent = '0';
    elElapsed.textContent = '0 s';
    elQueueCount.textContent = '0';
    elDoneCount.textContent = '0';
    chart.data.labels = [];
    chart.data.datasets[0].data = [];
    chart.update();
    renderSlots();
    startBtn.disabled = false;
  };

  startBtn.onclick = async () => {
    if (running) return;
    running = true;
    startBtn.disabled = true;
    const totalRequests = 100;
    queue = totalRequests;
    processed = 0;
    activeSlots = 0;
    startTime = performance.now();

    // Chart update interval
    let lastProcessed = 0;
    chartInterval = setInterval(() => {
      const elapsed = (performance.now() - startTime) / 1000;
      const throughput = processed / elapsed;
      const instantaneous = (processed - lastProcessed) * 2; // sampled every 500ms
      lastProcessed = processed;
      chart.data.labels.push(elapsed.toFixed(1));
      chart.data.datasets[0].data.push(Math.round(instantaneous));
      if (chart.data.labels.length > 60) { chart.data.labels.shift(); chart.data.datasets[0].data.shift(); }
      chart.update();
    }, 500);

    const capacity = parseInt(capacitySlider.value);
    const processTime = parseInt(processSlider.value);

    async function processOne() {
      const pt = Math.round(processTime * (0.7 + Math.random() * 0.6));
      await sleep(pt);
    }

    // Worker loop
    async function worker() {
      while (queue > 0 && running) {
        queue--;
        activeSlots++;
        updateUI();
        await processOne();
        activeSlots--;
        processed++;
        updateUI();
      }
    }

    function updateUI() {
      const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
      const throughput = processed > 0 ? (processed / ((performance.now() - startTime) / 1000)).toFixed(1) : 0;
      elThroughput.textContent = throughput + ' req/s';
      elProcessed.textContent = processed;
      elInQueue.textContent = queue;
      elElapsed.textContent = elapsed + ' s';
      elQueueCount.textContent = queue;
      elDoneCount.textContent = processed;
      renderSlots();
    }

    // Launch workers up to capacity
    const workers = [];
    for (let i = 0; i < capacity; i++) {
      workers.push(worker());
    }
    await Promise.all(workers);
    clearInterval(chartInterval);
    running = false;

    const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
    elElapsed.textContent = elapsed + ' s';
    elThroughput.textContent = (processed / (elapsed)).toFixed(1) + ' req/s';
    startBtn.disabled = false;
  };
})();


/* ═══════════════════════════════════════════════════════════
   3 ·  SCALABILITY
   ═══════════════════════════════════════════════════════════ */
(() => {
  const vertSlider = document.getElementById('vertSlider');
  const vertSliderVal = document.getElementById('vertSliderVal');
  const vertBar = document.getElementById('vertBar');
  const vertPower = document.getElementById('vertPower');
  const horizSlider = document.getElementById('horizSlider');
  const horizSliderVal = document.getElementById('horizSliderVal');
  const horizServers = document.getElementById('horizServers');
  const elScaleVertResult = document.getElementById('scaleVertResult');
  const elScaleHorizResult = document.getElementById('scaleHorizResult');
  const elScaleWinner = document.getElementById('scaleWinner');

  vertSlider.oninput = () => {
    const v = parseInt(vertSlider.value);
    vertSliderVal.textContent = v + '×';
    // Diminishing returns formula: output = v^0.7
    const effective = Math.pow(v, 0.7);
    const pct = Math.min(100, (effective / Math.pow(10, 0.7)) * 100);
    vertBar.style.height = pct + '%';
    vertPower.textContent = effective.toFixed(1) + '×';
  };

  horizSlider.oninput = () => {
    const n = parseInt(horizSlider.value);
    horizSliderVal.textContent = n;
    horizServers.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const s = document.createElement('div');
      s.className = 'sh-server';
      s.textContent = '🖥️';
      s.style.animationDelay = (i * 0.05) + 's';
      horizServers.appendChild(s);
    }
  };

  // Scalability chart
  const ctx = document.getElementById('scalabilityChart').getContext('2d');
  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: 'Ideal Linear',
          data: [],
          borderColor: '#9ca3af',
          borderDash: [6, 4],
          pointRadius: 0,
          tension: 0,
        },
        {
          label: 'Horizontal Scaling',
          data: [],
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34,197,94,.08)',
          fill: true,
          tension: .2,
          pointRadius: 3,
        },
        {
          label: 'Vertical Scaling',
          data: [],
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245,158,11,.08)',
          fill: true,
          tension: .3,
          pointRadius: 3,
        },
        {
          label: 'Selected Horizontal',
          data: [],
          borderColor: '#86efac',
          backgroundColor: '#86efac',
          pointRadius: 8,
          pointHoverRadius: 10,
          showLine: false,
        },
        {
          label: 'Selected Vertical',
          data: [],
          borderColor: '#fbbf24',
          backgroundColor: '#fbbf24',
          pointRadius: 8,
          pointHoverRadius: 10,
          showLine: false,
        }
      ]
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { type: 'linear', title: { display: true, text: 'Resources (units)' }, ticks: { stepSize: 1 } },
        y: { title: { display: true, text: 'Throughput (req/s)' }, beginAtZero: true }
      }
    }
  });

  function horizontalThroughput(resources, baseThroughput) {
    const efficiency = Math.max(1 - (resources - 1) * 0.012, 0.5); // 1.2% overhead per additional server
    return Math.round(baseThroughput * resources * efficiency);
  }

  function verticalThroughput(resources, baseThroughput) {
    return Math.round(baseThroughput * Math.pow(resources, 0.65));
  }

  function runScalabilityComparison() {
    const ideal = [];
    const horiz = [];
    const vert = [];
    const baseThroughput = 100;
    const selectedVert = parseInt(vertSlider.value);
    const selectedHoriz = parseInt(horizSlider.value);
    const maxResources = Math.max(selectedVert, selectedHoriz, 12);

    for (let r = 1; r <= maxResources; r++) {
      ideal.push({ x: r, y: r * baseThroughput });
      horiz.push({ x: r, y: horizontalThroughput(r, baseThroughput) });
      vert.push({ x: r, y: verticalThroughput(r, baseThroughput) });
    }

    const selectedVertThroughput = verticalThroughput(selectedVert, baseThroughput);
    const selectedHorizThroughput = horizontalThroughput(selectedHoriz, baseThroughput);

    chart.options.scales.x.max = maxResources;
    chart.data.datasets[0].data = ideal;
    chart.data.datasets[1].data = horiz;
    chart.data.datasets[2].data = vert;
    chart.data.datasets[3].data = [{ x: selectedHoriz, y: selectedHorizThroughput }];
    chart.data.datasets[4].data = [{ x: selectedVert, y: selectedVertThroughput }];
    chart.update();

    elScaleVertResult.textContent = selectedVertThroughput + ' req/s';
    elScaleHorizResult.textContent = selectedHorizThroughput + ' req/s';
    elScaleWinner.textContent = selectedHorizThroughput > selectedVertThroughput ? 'Horizontal' : selectedVertThroughput > selectedHorizThroughput ? 'Vertical' : 'Tie';
  }

  document.getElementById('scaleRunBtn').onclick = runScalabilityComparison;

  // Auto-trigger
  runScalabilityComparison();
})();


/* ═══════════════════════════════════════════════════════════
   4 ·  CONCURRENCY IMPACT
   ═══════════════════════════════════════════════════════════ */
(() => {
  const concSlider = document.getElementById('concSlider');
  const concSliderVal = document.getElementById('concSliderVal');
  const capacitySlider = document.getElementById('concCapacity');
  const capacityVal = document.getElementById('concCapacityVal');
  const baseTimeSlider = document.getElementById('concBaseTime');
  const baseTimeVal = document.getElementById('concBaseTimeVal');
  const runBtn = document.getElementById('concRunBtn');
  const autoBtn = document.getElementById('concAutoBtn');
  const resetBtn = document.getElementById('concResetBtn');
  const usersEl = document.getElementById('concUsers');
  const elLatency = document.getElementById('concLatency');
  const elThroughput = document.getElementById('concThroughput');
  const elQueue = document.getElementById('concQueue');
  const elUtil = document.getElementById('concUtil');

  let autoRunning = false;

  concSlider.oninput = () => {
    concSliderVal.textContent = concSlider.value;
    renderUsers();
  };
  capacitySlider.oninput = () => { capacityVal.textContent = capacitySlider.value; };
  baseTimeSlider.oninput = () => { baseTimeVal.textContent = baseTimeSlider.value + ' ms'; };

  function renderUsers() {
    const n = parseInt(concSlider.value);
    usersEl.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'conc-user';
      usersEl.appendChild(d);
    }
  }
  renderUsers();

  // Charts
  const ctxL = document.getElementById('concLatencyChart').getContext('2d');
  const ctxT = document.getElementById('concThroughputChart').getContext('2d');

  const latChart = new Chart(ctxL, {
    type: 'line',
    data: { labels: [], datasets: [{
      label: 'Avg Latency (ms)',
      data: [],
      borderColor: '#ef4444',
      backgroundColor: 'rgba(239,68,68,.1)',
      fill: true, tension: .3, pointRadius: 3,
    }] },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Concurrent Users' } },
        y: { title: { display: true, text: 'ms' }, beginAtZero: true }
      },
      plugins: { legend: { display: false } }
    }
  });

  const tpChart = new Chart(ctxT, {
    type: 'line',
    data: { labels: [], datasets: [{
      label: 'Throughput (req/s)',
      data: [],
      borderColor: '#22c55e',
      backgroundColor: 'rgba(34,197,94,.1)',
      fill: true, tension: .3, pointRadius: 3,
    }] },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Concurrent Users' } },
        y: { title: { display: true, text: 'req/s' }, beginAtZero: true }
      },
      plugins: { legend: { display: false } }
    }
  });

  function simulate(users, capacity, baseTime) {
    // Model: if users <= capacity, latency ≈ baseTime
    //        if users > capacity, excess requests queue → latency increases
    const utilization = Math.min(users / capacity, 1);
    const queueDepth = Math.max(0, users - capacity);
    // M/M/c queueing approximation
    const waitMultiplier = queueDepth > 0 ? 1 + (queueDepth / capacity) : 1;
    // As utilization → 1, latency grows non-linearly (hockey stick)
    const congestionFactor = utilization < 0.95 ? 1 / (1 - utilization * 0.9) : 1 / (1 - 0.95 * 0.9 + (utilization - 0.95) * 5);
    const avgLatency = Math.round(baseTime * congestionFactor * waitMultiplier * (0.85 + Math.random() * 0.3));

    // Throughput: limited by capacity, grows linearly then plateaus
    const effectiveConcurrency = Math.min(users, capacity);
    const throughput = Math.round((effectiveConcurrency / (baseTime / 1000)) * (0.9 + Math.random() * 0.2));

    return { avgLatency, throughput, queueDepth, utilization: Math.round(utilization * 100) };
  }

  function renderResult(users, result) {
    elLatency.textContent = result.avgLatency + ' ms';
    elThroughput.textContent = result.throughput + ' req/s';
    elQueue.textContent = result.queueDepth;
    elUtil.textContent = result.utilization + '%';

    // Color users
    const userEls = usersEl.children;
    const capacity = parseInt(capacitySlider.value);
    for (let i = 0; i < userEls.length; i++) {
      if (i < capacity) userEls[i].className = 'conc-user active';
      else userEls[i].className = 'conc-user queued';
    }
  }

  runBtn.onclick = () => {
    const users = parseInt(concSlider.value);
    const capacity = parseInt(capacitySlider.value);
    const baseTime = parseInt(baseTimeSlider.value);
    const result = simulate(users, capacity, baseTime);
    renderResult(users, result);

    latChart.data.labels.push(users);
    latChart.data.datasets[0].data.push(result.avgLatency);
    latChart.update();

    tpChart.data.labels.push(users);
    tpChart.data.datasets[0].data.push(result.throughput);
    tpChart.update();
  };

  function resetConcurrency() {
    autoRunning = false;
    autoBtn.textContent = '▶ Auto Ramp';
    concSlider.value = 1;
    capacitySlider.value = 10;
    baseTimeSlider.value = 200;
    concSliderVal.textContent = '1';
    capacityVal.textContent = '10';
    baseTimeVal.textContent = '200 ms';
    elLatency.textContent = '— ms';
    elThroughput.textContent = '— req/s';
    elQueue.textContent = '0';
    elUtil.textContent = '0%';

    latChart.data.labels = [];
    latChart.data.datasets[0].data = [];
    latChart.update();

    tpChart.data.labels = [];
    tpChart.data.datasets[0].data = [];
    tpChart.update();

    renderUsers();
  }

  resetBtn.onclick = resetConcurrency;

  autoBtn.onclick = async () => {
    if (autoRunning) {
      autoRunning = false;
      autoBtn.textContent = '▶ Auto Ramp';
      return;
    }
    autoRunning = true;
    autoBtn.textContent = '⏹ Stop';

    // Clear previous data
    latChart.data.labels = [];
    latChart.data.datasets[0].data = [];
    tpChart.data.labels = [];
    tpChart.data.datasets[0].data = [];

    const capacity = parseInt(capacitySlider.value);
    const baseTime = parseInt(baseTimeSlider.value);

    for (let u = 1; u <= 100; u++) {
      if (!autoRunning) break;
      concSlider.value = u;
      concSliderVal.textContent = u;
      renderUsers();

      const result = simulate(u, capacity, baseTime);
      renderResult(u, result);

      latChart.data.labels.push(u);
      latChart.data.datasets[0].data.push(result.avgLatency);
      latChart.update();

      tpChart.data.labels.push(u);
      tpChart.data.datasets[0].data.push(result.throughput);
      tpChart.update();

      await sleep(120);
    }
    autoRunning = false;
    autoBtn.textContent = '▶ Auto Ramp';
  };
})();


/* ─────────────── UTILITY ─────────────── */
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
