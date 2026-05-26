const song = {
  title: "Thế giới của anh -@MAH",
  bpm: 92,
  lines: [
    { time: 0.0, text: " " },
    { time: 1.0, text: "Thế giới tưởng to, ấy nhưng mà lại bé,bé như là quả nho" },
    { time: 4.4, text: "Xinh gái lại được cái ngố, thế thì ai mà chả lo" },
    { time: 7.1, text: "Nên là cậu nào mà dám dòm ngó của tớ, tớ lại vả cho" },
    { time: 9.5, text: "Nếu thế giới này u ám để anh vẽ những áng mây" },
    { time: 12.5, text: "Có hai người xàm xí ở bên dưới những tán cây" },
    { time: 15, text: "Mấy vệ tinh mà bay tới, pow-pow là choáng ngay" },
    { time: 17.3, text: "Vì ở bên trong thế giới này" },
    { time: 18.3, text: "chỉ một người được đắm say" },
  ]
};

const titleEl = document.getElementById("song-title");
const lyricsWindowEl = document.getElementById("lyrics-window");
const lyricsListEl = document.getElementById("lyrics-list");
const toggleBtn = document.getElementById("toggle-btn");
const seekEl = document.getElementById("seek");
const timeLabelEl = document.getElementById("time-label");
const hintEl = document.getElementById("hint");
const fileInputEl = document.getElementById("audio-file");
const audioEl = document.getElementById("audio");

const state = {
  rafId: 0,
  running: false,
  manualTime: 0,
  manualStartMs: 0,
  activeIndex: -1,
  objectUrl: null,
  baseDuration: song.lines[song.lines.length - 1].time + 5,
  duration: song.lines[song.lines.length - 1].time + 5
};

let lyricNodes = [];

titleEl.textContent = song.title;
renderLyrics();
updateSeekMax();
paintFrame(0);

// Chặn chuột phải
document.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  return false;
});

// Chặn F12 và các phím tắt Dev Tools
document.addEventListener("keydown", (e) => {
  // F12
  if (e.key === "F12") {
    e.preventDefault();
    return false;
  }
  // Ctrl+Shift+I
  if (e.ctrlKey && e.shiftKey && e.key === "I") {
    e.preventDefault();
    return false;
  }
  // Ctrl+Shift+C
  if (e.ctrlKey && e.shiftKey && e.key === "C") {
    e.preventDefault();
    return false;
  }
  // Ctrl+Shift+J
  if (e.ctrlKey && e.shiftKey && e.key === "J") {
    e.preventDefault();
    return false;
  }
  // Ctrl+Shift+K
  if (e.ctrlKey && e.shiftKey && e.key === "K") {
    e.preventDefault();
    return false;
  }
  // Ctrl+Shift+M
  if (e.ctrlKey && e.shiftKey && e.key === "M") {
    e.preventDefault();
    return false;
  }
});

// Chặn kéo thả file (tránh kiểm tra mã)
document.addEventListener("dragover", (e) => {
  e.preventDefault();
  return false;
});

document.addEventListener("drop", (e) => {
  e.preventDefault();
  return false;
});

// Chặn Copy - Paste (tùy chọn - bạn có thể bỏ nếu muốn cho phép)
document.addEventListener("copy", (e) => {
  e.preventDefault();
  return false;
});

document.addEventListener("cut", (e) => {
  e.preventDefault();
  return false;
});

toggleBtn.addEventListener("click", () => {
  if (state.running) {
    pausePlayback();
    return;
  }
  playPlayback();
});

seekEl.addEventListener("input", () => {
  const newTime = Number(seekEl.value);
  setCurrentTime(newTime);
  paintFrame(newTime);
});

fileInputEl.addEventListener("change", handleAudioSelection);

audioEl.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
    state.duration = audioEl.duration;
    updateSeekMax();
    updateTimeLabel(getCurrentTime());
  }
});

audioEl.addEventListener("play", () => {
  if (!state.running) {
    state.running = true;
    toggleBtn.textContent = "Tam dung";
    startLoop();
  }
});

audioEl.addEventListener("pause", () => {
  if (hasAudioSource() && state.running) {
    state.running = false;
    toggleBtn.textContent = "Tiep tuc";
    stopLoop();
  }
});

audioEl.addEventListener("ended", () => {
  state.running = false;
  toggleBtn.textContent = "Phat lai";
  stopLoop();
  paintFrame(getCurrentTime());
});

function renderLyrics() {
  lyricsListEl.innerHTML = song.lines
    .map((line) => `<li class="lyric-line">${line.text}</li>`)
    .join("");
  lyricNodes = Array.from(lyricsListEl.querySelectorAll(".lyric-line"));
}

function handleAudioSelection(event) {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  if (state.objectUrl) {
    URL.revokeObjectURL(state.objectUrl);
  }

  state.objectUrl = URL.createObjectURL(file);
  audioEl.src = state.objectUrl;
  audioEl.load();
  hintEl.textContent = `Da nap file: ${file.name}. Loi se chay theo thoi gian bai hat.`;
  seekEl.value = "0";
  setCurrentTime(0);
  paintFrame(0);
}

function hasAudioSource() {
  return Boolean(audioEl.getAttribute("src"));
}

async function playPlayback() {
  if (hasAudioSource()) {
    if (audioEl.currentTime >= Math.max(0, state.duration - 0.08)) {
      audioEl.currentTime = 0;
    }
    try {
      await audioEl.play();
      state.running = true;
      toggleBtn.textContent = "Tam dung";
      startLoop();
      return;
    } catch (_error) {
      hintEl.textContent = "Khong the phat tu dong. Hay bam lai hoac chon file MP3 khac.";
      return;
    }
  }

  if (state.manualTime >= Math.max(0, state.duration - 0.08)) {
    state.manualTime = 0;
  }

  state.running = true;
  state.manualStartMs = performance.now() - state.manualTime * 1000;
  toggleBtn.textContent = "Tam dung";
  startLoop();
}

function pausePlayback() {
  if (hasAudioSource()) {
    audioEl.pause();
  } else {
    state.manualTime = getCurrentTime();
  }

  state.running = false;
  toggleBtn.textContent = "Tiep tuc";
  stopLoop();
}

function startLoop() {
  stopLoop();
  state.rafId = window.requestAnimationFrame(loop);
}

function stopLoop() {
  if (!state.rafId) {
    return;
  }
  window.cancelAnimationFrame(state.rafId);
  state.rafId = 0;
}

function loop() {
  const time = getCurrentTime();

  if (!hasAudioSource() && time >= state.duration) {
    state.manualTime = state.duration;
    state.running = false;
    toggleBtn.textContent = "Phat lai";
    paintFrame(state.duration);
    stopLoop();
    return;
  }

  paintFrame(time);
  state.rafId = window.requestAnimationFrame(loop);
}

function getCurrentTime() {
  if (hasAudioSource()) {
    return audioEl.currentTime || 0;
  }

  if (!state.running) {
    return state.manualTime;
  }

  return (performance.now() - state.manualStartMs) / 1000;
}

function setCurrentTime(nextTime) {
  const safeTime = clamp(nextTime, 0, state.duration);

  if (hasAudioSource()) {
    audioEl.currentTime = safeTime;
    return;
  }

  state.manualTime = safeTime;
  if (state.running) {
    state.manualStartMs = performance.now() - safeTime * 1000;
  }
}

function paintFrame(time) {
  const safeTime = clamp(time, 0, state.duration);
  updateSeek(safeTime);
  updateTimeLabel(safeTime);
  updateActiveLine(safeTime);
}

function updateSeek(time) {
  seekEl.value = String(time);
  const max = Number(seekEl.max) || 1;
  const progress = (time / max) * 100;
  seekEl.style.setProperty("--seek-progress", `${progress}%`);
}

function updateTimeLabel(current) {
  timeLabelEl.textContent = `${formatTime(current)} / ${formatTime(state.duration)}`;
}

function updateSeekMax() {
  seekEl.max = String(state.duration);
  seekEl.step = "0.01";
}

function updateActiveLine(time) {
  const index = findLineIndexByTime(time);
  if (index !== state.activeIndex) {
    state.activeIndex = index;
  }

  lyricNodes.forEach((node, idx) => {
    node.classList.remove("past", "current", "next");
    node.style.removeProperty("opacity");
    node.style.removeProperty("color");
    node.style.removeProperty("background-image");
    node.style.removeProperty("background-clip");
    node.style.removeProperty("-webkit-background-clip");
    node.style.removeProperty("--progress");
    node.style.removeProperty("--line-pulse");
    node.style.removeProperty("max-height");
    node.style.removeProperty("overflow");
    node.style.removeProperty("filter");
    node.style.removeProperty("transform");

    if (idx < index) {
      node.classList.add("past");
      return;
    }

    if (idx === index) {
      node.classList.add("current");
      return;
    }
  });

  if (index >= 0 && lyricNodes[index]) {
    const currentLineStart = song.lines[index].time;
    const nextLineStart = song.lines[index + 1]?.time ?? state.duration;
    const lineDuration = Math.max(0.01, nextLineStart - currentLineStart);
    const lineProgress = clamp((time - currentLineStart) / lineDuration, 0, 1);

    const currentLine = lyricNodes[index];
    currentLine.style.setProperty("--progress", `${lineProgress * 100}%`);
    currentLine.style.backgroundClip = "text";
    currentLine.style.webkitBackgroundClip = "text";
    currentLine.style.color = "transparent";

    focusCurrentLine(index);
    updateBackgroundGradient(index);
    return;
  }

  if (index < 0) {
    lyricsListEl.style.transform = "translateY(0)";
  }
}

function updateBackgroundGradient(index) {
  const contentEl = document.querySelector(".content");
  if (!contentEl) return;

  const totalLines = song.lines.length;
  const hueRotation = (index / totalLines) * 360;
  const opacity1 = 0.6 + (Math.sin((index * Math.PI) / totalLines) * 0.15);
  const opacity2 = 0.2 + (Math.cos((index * Math.PI * 1.5) / totalLines) * 0.15);
  const borderOpacity = 0.15 + (Math.sin((index * Math.PI * 2) / totalLines) * 0.08);

  contentEl.style.setProperty("--bg-rotation", `${160 + hueRotation * 0.3}deg`);
  contentEl.style.setProperty("--bg-opacity-1", String(opacity1));
  contentEl.style.setProperty("--bg-opacity-2", String(opacity2));
  contentEl.style.setProperty("--border-opacity", String(borderOpacity));

  // Update orb colors based on current line
  const orb1 = document.querySelector(".orb-1");
  const orb2 = document.querySelector(".orb-2");

  if (orb1) {
    const hue1 = (hueRotation + 0) % 360;
    const saturation1 = 70 + Math.sin((index * Math.PI) / totalLines) * 20;
    orb1.style.background = `radial-gradient(circle, hsla(${hue1}, ${saturation1}%, 50%, 0.7), hsla(${hue1}, ${saturation1}%, 50%, 0))`;
  }

  if (orb2) {
    const hue2 = (hueRotation + 180) % 360;
    const saturation2 = 40 + Math.cos((index * Math.PI * 1.5) / totalLines) * 15;
    orb2.style.background = `radial-gradient(circle, hsla(${hue2}, ${saturation2}%, 60%, 0.72), hsla(${hue2}, ${saturation2}%, 60%, 0))`;
  }
}

function focusCurrentLine(index) {
  const line = lyricNodes[index];
  if (!line) {
    return;
  }

  const target = line.offsetTop - lyricsWindowEl.clientHeight * 0.32;
  const shift = Math.max(0, target);
  lyricsListEl.style.transform = `translateY(${-shift}px)`;
}

function findLineIndexByTime(time) {
  for (let i = song.lines.length - 1; i >= 0; i -= 1) {
    if (time >= song.lines[i].time) {
      return i;
    }
  }
  return -1;
}

function formatTime(seconds) {
  const sec = Math.max(0, Math.floor(seconds));
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
