# ⚡ System Design Visualizer — Latency, Throughput, Scalability & Concurrency

An interactive web application that demonstrates core system design concepts through live simulations and real-time charts. Built for the **Destination FAANG** YouTube series.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat&logo=chartdotjs&logoColor=white)

## 🎯 Features

### 🏓 Latency Simulator
- Send individual or burst requests and visualize round-trip time
- Adjustable simulated latency with animated packet animation
- Real-time stats: Last, Average, P95, P99 latencies
- Live line chart tracking latency over time

### 📊 Throughput Simulator
- Visual request pipeline: Queue → Server → Done
- Configurable server capacity (concurrent slots) and processing time
- Streams 100 requests and measures real-time throughput (req/s)
- Visual server slot utilization indicators

### 📈 Scalability Demo
- **Vertical Scaling**: See diminishing returns as you scale up a single server
- **Horizontal Scaling**: Add servers behind a load balancer
- Comparison chart showing Ideal Linear vs Horizontal vs Vertical scaling curves

### 🔄 Concurrency Impact
- Simulate 1–100 concurrent users hitting a server
- See how concurrency affects both latency and throughput
- **Auto Ramp** mode: automatically ramps from 1 to 100 users with live charts
- Visual user indicators showing active (green) vs queued (orange) users
- Queuing theory model showing the saturation point

## 🚀 Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Edge, Safari)
- No build tools or Node.js required!

### Running the App
1. Open `index.html` in your browser, or
2. Use the VS Code Live Server extension, or
3. Use the VS Code task: **Launch Dev Server**

```bash
# Option: Use Python's built-in server
python -m http.server 8080
# Then open http://localhost:8080
```

## 📁 Project Structure

```
coding app/
├── index.html          # Main HTML with all 4 sections
├── style.css           # Dark-theme styling & animations
├── app.js              # All simulation logic & Chart.js setup
├── README.md           # This file
├── .github/
│   └── copilot-instructions.md
└── .vscode/
    └── tasks.json
```

## 🎥 Using for YouTube Videos

This app is designed to be visually striking on camera:
- **Dark theme** with glowing accents — looks great on screen recordings
- **Large, readable charts** with smooth animations
- **Interactive controls** — adjust parameters live while recording
- **Auto Ramp** feature in the Concurrency section creates a dramatic visual

### Recommended Demo Flow
1. **Latency** — Send single requests, explain RTT, then send a burst
2. **Throughput** — Start with low capacity, run the stream, then increase capacity and compare
3. **Scalability** — Show the chart, explain why vertical has diminishing returns
4. **Concurrency** — Use Auto Ramp to dramatically show the saturation point

## 🛠️ Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** — no frameworks, no build step
- **Chart.js 4.x** (loaded via CDN) — beautiful, responsive charts
- **CSS Custom Properties** — easy theming
- **CSS Animations & Keyframes** — smooth packet/server animations

## 📄 License

Free to use for educational purposes.
