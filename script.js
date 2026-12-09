"use strict";

const instruments = [
  { name: "Kick", description: "THE FOUNDATION", key: "A", icon: "◉", tone: "#789778", pale: "#e9f0e5", pattern: [0, 4, 8, 12] },
  { name: "Snare", description: "THE BACKBEAT", key: "S", icon: "≋", tone: "#d99b76", pale: "#faeee7", pattern: [4, 12] },
  { name: "Clap", description: "THE ACCENT", key: "D", icon: "✳", tone: "#c89a78", pale: "#f7eee7", pattern: [4, 12] },
  { name: "Closed hat", description: "THE TIMEKEEPER", key: "F", icon: "✦", tone: "#9aaa7c", pale: "#eff3e8", pattern: [0, 2, 4, 6, 8, 10, 12, 14] },
  { name: "Open hat", description: "THE SHIMMER", key: "G", icon: "✺", tone: "#b8a47a", pale: "#f5f1e7", pattern: [7, 15] },
  { name: "Low tom", description: "THE LOW END", key: "H", icon: "◒", tone: "#8ba6a2", pale: "#eaf1ef", pattern: [] },
  { name: "High tom", description: "THE FILL", key: "J", icon: "◓", tone: "#a6a0b7", pale: "#f0eef5", pattern: [14] },
  { name: "Rim", description: "THE DETAIL", key: "K", icon: "◌", tone: "#cb9c9b", pale: "#f8eeee", pattern: [6, 14] }
];

const tracks = document.querySelector("#tracks");
const numbers = document.querySelector("#step-numbers");
const playButton = document.querySelector("#play");
const tempoInput = document.querySelector("#tempo");
const volumeInput = document.querySelector("#volume");
let pattern = instruments.map(instrument => Array.from({ length: 16 }, (_, step) => instrument.pattern.includes(step)));
let audioContext;
let master;
let noiseBuffer;
let playing = false;
let nextStep = 0;
let nextTime = 0;
let timer;
let visualTimers = [];

for (let step = 0; step < 16; step++) {
  const number = document.createElement("span");
  number.textContent = String(step + 1).padStart(2, "0");
  if (step % 4 === 0) number.className = "beat-number";
  numbers.append(number);
}

instruments.forEach((instrument, index) => {
  const row = document.createElement("div");
  row.className = "track";
  row.style.setProperty("--tone", instrument.tone);
  row.style.setProperty("--pale", instrument.pale);
  const sound = document.createElement("button");
  sound.className = "sound-button";
  sound.type = "button";
  sound.setAttribute("aria-label", `Preview ${instrument.name} (${instrument.key})`);
  const swatch = document.createElement("span");
  swatch.className = "sound-swatch";
  swatch.textContent = instrument.icon;
  const name = document.createElement("span");
  name.className = "sound-name";
  name.textContent = instrument.name;
  const description = document.createElement("small");
  description.textContent = `${instrument.description} · ${instrument.key}`;
  name.append(description);
  sound.append(swatch, name);
  sound.addEventListener("click", () => preview(index));
  const steps = document.createElement("div");
  steps.className = "steps";
  for (let step = 0; step < 16; step++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "step";
    button.setAttribute("aria-label", `${instrument.name}, step ${step + 1}`);
    button.setAttribute("aria-pressed", String(pattern[index][step]));
    button.classList.toggle("active", pattern[index][step]);
    button.addEventListener("click", () => {
      pattern[index][step] = !pattern[index][step];
      button.classList.toggle("active", pattern[index][step]);
      button.setAttribute("aria-pressed", String(pattern[index][step]));
    });
    steps.append(button);
  }
  row.append(sound, steps);
  tracks.append(row);
});

function refreshPattern() {
  document.querySelectorAll(".track").forEach((row, index) => {
    row.querySelectorAll(".step").forEach((button, step) => {
      button.classList.toggle("active", pattern[index][step]);
      button.setAttribute("aria-pressed", String(pattern[index][step]));
    });
  });
}

function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    master = audioContext.createGain();
    master.gain.value = Number(volumeInput.value) / 100 * 0.65;
    master.connect(audioContext.destination);
    noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audioContext.state === "suspended") audioContext.resume();
}

function oscillator(time, frequency, endFrequency, duration, volume, type = "sine") {
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, time);
  osc.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  osc.connect(gain).connect(master);
  osc.start(time);
  osc.stop(time + duration);
}

function noise(time, duration, volume, frequency, filterType = "highpass") {
  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  source.buffer = noiseBuffer;
  filter.type = filterType;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  source.connect(filter).connect(gain).connect(master);
  source.start(time);
  source.stop(time + duration);
}

function hit(index, time) {
  switch (index) {
    case 0: oscillator(time, 150, 45, 0.38, 0.95); break;
    case 1: oscillator(time, 190, 100, 0.12, 0.35); noise(time, 0.2, 0.5, 1200); break;
    case 2:
      [0, 0.012, 0.025].forEach(offset => noise(time + offset, 0.13, 0.25, 1000));
      break;
    case 3: noise(time, 0.055, 0.22, 7000); break;
    case 4: noise(time, 0.32, 0.18, 6000); break;
    case 5: oscillator(time, 150, 70, 0.3, 0.55); break;
    case 6: oscillator(time, 240, 110, 0.22, 0.48); break;
    case 7: oscillator(time, 800, 450, 0.045, 0.22, "triangle"); noise(time, 0.035, 0.1, 2000); break;
  }
}

function preview(index) {
  initAudio();
  hit(index, audioContext.currentTime);
}

function highlight(step) {
  document.querySelectorAll(".step.current").forEach(button => button.classList.remove("current"));
  document.querySelectorAll(".steps").forEach(row => row.children[step].classList.add("current"));
}

function schedule() {
  while (nextTime < audioContext.currentTime + 0.1) {
    const step = nextStep;
    instruments.forEach((_, index) => {
      if (pattern[index][step]) hit(index, nextTime);
    });
    const visualTimer = setTimeout(() => {
      visualTimers = visualTimers.filter(id => id !== visualTimer);
      if (playing) highlight(step);
    }, Math.max(0, (nextTime - audioContext.currentTime) * 1000));
    visualTimers.push(visualTimer);
    nextTime += 60 / getTempo() / 4;
    nextStep = (nextStep + 1) % 16;
  }
}

function getTempo() {
  const value = Number(tempoInput.value);
  return Number.isFinite(value) && value >= 60 && value <= 180 ? value : 120;
}

function stop() {
  playing = false;
  clearInterval(timer);
  visualTimers.forEach(clearTimeout);
  visualTimers = [];
  document.querySelectorAll(".step.current").forEach(button => button.classList.remove("current"));
  playButton.querySelector(".play-symbol").textContent = "▶";
  playButton.querySelector(".play-text").textContent = "Play beat";
  playButton.setAttribute("aria-label", "Play sequence");
}

playButton.addEventListener("click", () => {
  if (playing) {
    stop();
    return;
  }
  initAudio();
  playing = true;
  nextStep = 0;
  nextTime = audioContext.currentTime + 0.03;
  playButton.querySelector(".play-symbol").textContent = "Ⅱ";
  playButton.querySelector(".play-text").textContent = "Stop beat";
  playButton.setAttribute("aria-label", "Stop sequence");
  schedule();
  timer = setInterval(schedule, 25);
});
document.querySelector("#stop").addEventListener("click", stop);
document.querySelector("#clear").addEventListener("click", () => {
  pattern = instruments.map(() => Array(16).fill(false));
  refreshPattern();
});
document.querySelector("#preset").addEventListener("click", () => {
  pattern = instruments.map(instrument => Array.from({ length: 16 }, (_, step) => instrument.pattern.includes(step)));
  refreshPattern();
});
tempoInput.addEventListener("change", () => {
  const value = Number(tempoInput.value);
  tempoInput.value = String(tempoInput.value === "" || !Number.isFinite(value) ? 120 : Math.max(60, Math.min(180, Math.round(value))));
});
document.querySelector("#tempo-down").addEventListener("click", () => { tempoInput.value = String(Math.max(60, getTempo() - 1)); });
document.querySelector("#tempo-up").addEventListener("click", () => { tempoInput.value = String(Math.min(180, getTempo() + 1)); });
volumeInput.addEventListener("input", () => {
  if (master) master.gain.setTargetAtTime(Number(volumeInput.value) / 100 * 0.65, audioContext.currentTime, 0.01);
});
document.addEventListener("keydown", event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|TEXTAREA|BUTTON)$/.test(event.target.tagName)) return;
  const index = instruments.findIndex(instrument => instrument.key.toLowerCase() === event.key.toLowerCase());
  if (index !== -1) preview(index);
});
