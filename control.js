const btnOpen = document.getElementById('btn-open');
const fileName = document.getElementById('file-name');
const displaySelect = document.getElementById('display-select');
const btnPlay = document.getElementById('btn-play');
const btnPause = document.getElementById('btn-pause');
const btnStop = document.getElementById('btn-stop');
const btnMute = document.getElementById('btn-mute');
const btnLoop = document.getElementById('btn-loop');
const speedSelect = document.getElementById('speed-select');
const volumeSlider = document.getElementById('volume-slider');
const volumeDisplay = document.getElementById('volume-display');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const seekBar = document.getElementById('seek-bar');
const statusText = document.getElementById('status-text');
const recentSection = document.getElementById('recent-section');
const recentSelect = document.getElementById('recent-select');
const btnAutoplay = document.getElementById('btn-autoplay');
const dropZone = document.getElementById('drop-zone');
const dropOverlay = document.getElementById('drop-overlay');

let selectedFile = null;
let isSeeking = false;
let isMuted = false;
let isLooping = false;
let isAutoplay = false;
let volumeBeforeMute = 1;
let isPlaying = false;

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function setTransportEnabled(enabled) {
  btnPlay.disabled = !enabled;
  btnPause.disabled = !enabled;
  btnStop.disabled = !enabled;
}

// Populate display dropdown
function updateDisplayList(displays) {
  displaySelect.innerHTML = '';
  displays.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.label + (d.primary ? ' (Primary)' : '');
    if (!d.primary) opt.selected = true;
    displaySelect.appendChild(opt);
  });
}

// Recent files
async function loadRecentFiles() {
  const files = await window.api.getRecentFiles();
  if (files.length === 0) {
    recentSection.style.display = 'none';
    return;
  }
  recentSection.style.display = '';
  recentSelect.innerHTML = '<option value="">-- select --</option>';
  files.forEach((f) => {
    const opt = document.createElement('option');
    opt.value = f;
    opt.textContent = f.split('/').pop().split('\\').pop();
    recentSelect.appendChild(opt);
  });
}

recentSelect.addEventListener('change', () => {
  const filePath = recentSelect.value;
  if (!filePath) return;
  loadFile(filePath);
});

// Load displays on startup
window.api.getDisplays().then(updateDisplayList);
window.api.onDisplayList(updateDisplayList);
loadRecentFiles();

// Restore saved settings on startup
window.api.getSettings().then((settings) => {
  if (settings.autoplay) {
    isAutoplay = true;
    btnAutoplay.textContent = 'Autoplay: On';
  }
  if (settings.loop) {
    isLooping = true;
    btnLoop.textContent = 'Loop: On';
  }
  if (settings.volume !== undefined) {
    volumeSlider.value = settings.volume;
    volumeDisplay.textContent = Math.round(settings.volume * 100) + '%';
  }
  if (settings.speed) {
    speedSelect.value = settings.speed;
  }
  if (settings.displayId) {
    // Try to select the saved display once the list is populated
    setTimeout(() => {
      const opt = displaySelect.querySelector(`option[value="${settings.displayId}"]`);
      if (opt) opt.selected = true;
    }, 200);
  }
  // Restore last video and auto-load/play
  if (settings.lastFile) {
    setTimeout(() => {
      loadFile(settings.lastFile, true);
    }, 500);
  }
});

// Load a file (shared by open dialog, recent files, and drag-drop)
// isRestore = true when loading from saved settings on startup
async function loadFile(filePath, isRestore) {
  selectedFile = filePath;
  const name = filePath.split('/').pop().split('\\').pop();
  fileName.textContent = name;
  setTransportEnabled(true);
  statusText.textContent = 'File loaded — ready to play';

  const displayId = parseInt(displaySelect.value, 10);
  window.api.sendCommand({ action: 'load', filePath: selectedFile, displayId });

  // Send persisted loop/speed/volume to player
  if (isLooping) {
    setTimeout(() => window.api.sendCommand({ action: 'loop', loop: true }), 200);
  }
  const speed = parseFloat(speedSelect.value);
  if (speed !== 1) {
    setTimeout(() => window.api.sendCommand({ action: 'rate', rate: speed }), 200);
  }
  const vol = parseFloat(volumeSlider.value);
  if (vol !== 1) {
    setTimeout(() => window.api.sendCommand({ action: 'volume', volume: vol }), 200);
  }

  if (isAutoplay) {
    setTimeout(() => {
      window.api.sendCommand({ action: 'play' });
    }, 400);
  }

  // Save last file and display
  window.api.saveSettings({ lastFile: filePath, displayId });

  if (!isRestore) {
    await window.api.addRecentFile(filePath);
    loadRecentFiles();
  }
}

// Open file dialog
btnOpen.addEventListener('click', async () => {
  const filePath = await window.api.openFileDialog();
  if (filePath) {
    loadFile(filePath);
  }
});

// Drag & drop
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.stopPropagation();
  dropOverlay.classList.add('visible');
});

dropZone.addEventListener('dragleave', (e) => {
  e.preventDefault();
  e.stopPropagation();
  dropOverlay.classList.remove('visible');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  e.stopPropagation();
  dropOverlay.classList.remove('visible');
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    loadFile(files[0].path);
  }
});

// Transport
btnPlay.addEventListener('click', () => {
  if (!selectedFile) return;
  window.api.sendCommand({ action: 'play' });
});

btnPause.addEventListener('click', () => {
  window.api.sendCommand({ action: 'pause' });
});

btnStop.addEventListener('click', () => {
  window.api.sendCommand({ action: 'stop' });
  currentTimeEl.textContent = '0:00';
  seekBar.value = 0;
  isPlaying = false;
  statusText.textContent = 'Stopped';
});

// Autoplay toggle
btnAutoplay.addEventListener('click', () => {
  isAutoplay = !isAutoplay;
  btnAutoplay.textContent = isAutoplay ? 'Autoplay: On' : 'Autoplay: Off';
  window.api.saveSettings({ autoplay: isAutoplay });
});

// Mute
btnMute.addEventListener('click', () => {
  isMuted = !isMuted;
  if (isMuted) {
    volumeBeforeMute = parseFloat(volumeSlider.value);
    volumeSlider.value = 0;
    volumeDisplay.textContent = '0%';
    btnMute.textContent = 'Unmute';
    window.api.sendCommand({ action: 'volume', volume: 0 });
  } else {
    volumeSlider.value = volumeBeforeMute;
    volumeDisplay.textContent = Math.round(volumeBeforeMute * 100) + '%';
    btnMute.textContent = 'Mute';
    window.api.sendCommand({ action: 'volume', volume: volumeBeforeMute });
  }
});

// Loop
btnLoop.addEventListener('click', () => {
  isLooping = !isLooping;
  btnLoop.textContent = isLooping ? 'Loop: On' : 'Loop: Off';
  window.api.sendCommand({ action: 'loop', loop: isLooping });
  window.api.saveSettings({ loop: isLooping });
});

// Playback speed
speedSelect.addEventListener('change', () => {
  const rate = parseFloat(speedSelect.value);
  window.api.sendCommand({ action: 'rate', rate });
  window.api.saveSettings({ speed: speedSelect.value });
});

// Volume
volumeSlider.addEventListener('input', () => {
  const vol = parseFloat(volumeSlider.value);
  volumeDisplay.textContent = Math.round(vol * 100) + '%';
  window.api.sendCommand({ action: 'volume', volume: vol });
  window.api.saveSettings({ volume: vol });
  if (vol > 0 && isMuted) {
    isMuted = false;
    btnMute.textContent = 'Mute';
  }
});

// Seek bar
seekBar.addEventListener('mousedown', () => { isSeeking = true; });
seekBar.addEventListener('mouseup', () => {
  isSeeking = false;
  window.api.sendCommand({ action: 'seek', time: parseFloat(seekBar.value) });
});
seekBar.addEventListener('input', () => {
  currentTimeEl.textContent = formatTime(parseFloat(seekBar.value));
});

// Player status updates
window.api.onPlayerStatus((status) => {
  if (status.type === 'timeupdate' && !isSeeking) {
    currentTimeEl.textContent = formatTime(status.currentTime);
    seekBar.value = status.currentTime;
  } else if (status.type === 'durationchange') {
    durationEl.textContent = formatTime(status.duration);
    seekBar.max = status.duration;
  } else if (status.type === 'playing') {
    isPlaying = true;
    statusText.textContent = 'Playing';
  } else if (status.type === 'paused') {
    isPlaying = false;
    statusText.textContent = 'Paused';
  } else if (status.type === 'ended') {
    isPlaying = false;
    statusText.textContent = 'Ended';
  } else if (status.type === 'error') {
    isPlaying = false;
    statusText.textContent = 'Error: ' + (status.message || 'Playback failed');
  }
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
  // Don't capture keys when typing in a select or input
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;

  switch (e.code) {
    case 'Space':
      e.preventDefault();
      if (!selectedFile) return;
      if (isPlaying) {
        window.api.sendCommand({ action: 'pause' });
      } else {
        window.api.sendCommand({ action: 'play' });
      }
      break;
    case 'KeyS':
      e.preventDefault();
      window.api.sendCommand({ action: 'stop' });
      currentTimeEl.textContent = '0:00';
      seekBar.value = 0;
      isPlaying = false;
      statusText.textContent = 'Stopped';
      break;
    case 'ArrowRight':
      e.preventDefault();
      window.api.sendCommand({ action: 'skip', time: 5 });
      break;
    case 'ArrowLeft':
      e.preventDefault();
      window.api.sendCommand({ action: 'skip', time: -5 });
      break;
    case 'ArrowUp':
      e.preventDefault();
      {
        const newVol = Math.min(1, parseFloat(volumeSlider.value) + 0.05);
        volumeSlider.value = newVol;
        volumeDisplay.textContent = Math.round(newVol * 100) + '%';
        window.api.sendCommand({ action: 'volume', volume: newVol });
      }
      break;
    case 'ArrowDown':
      e.preventDefault();
      {
        const newVol = Math.max(0, parseFloat(volumeSlider.value) - 0.05);
        volumeSlider.value = newVol;
        volumeDisplay.textContent = Math.round(newVol * 100) + '%';
        window.api.sendCommand({ action: 'volume', volume: newVol });
      }
      break;
    case 'KeyF':
      e.preventDefault();
      window.api.sendCommand({ action: 'toggle-fullscreen' });
      break;
    case 'KeyM':
      e.preventDefault();
      btnMute.click();
      break;
    case 'KeyL':
      e.preventDefault();
      btnLoop.click();
      break;
  }
});
