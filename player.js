const video = document.getElementById('video');

// Report status back to control window
video.addEventListener('timeupdate', () => {
  window.api.sendStatus({ type: 'timeupdate', currentTime: video.currentTime });
});

video.addEventListener('durationchange', () => {
  window.api.sendStatus({ type: 'durationchange', duration: video.duration });
});

video.addEventListener('playing', () => {
  window.api.sendStatus({ type: 'playing' });
});

video.addEventListener('pause', () => {
  window.api.sendStatus({ type: 'paused' });
});

video.addEventListener('ended', () => {
  window.api.sendStatus({ type: 'ended' });
});

video.addEventListener('error', () => {
  const msg = video.error ? video.error.message : 'Unknown error';
  window.api.sendStatus({ type: 'error', message: msg });
});

// Receive commands from control window
window.api.onCommand((cmd) => {
  if (cmd.action === 'load') {
    video.src = 'file://' + cmd.filePath;
    video.load();
  } else if (cmd.action === 'play') {
    video.play().catch((err) => {
      window.api.sendStatus({ type: 'error', message: err.message });
    });
  } else if (cmd.action === 'pause') {
    video.pause();
  } else if (cmd.action === 'stop') {
    video.pause();
    video.currentTime = 0;
  } else if (cmd.action === 'volume') {
    video.volume = cmd.volume;
  } else if (cmd.action === 'seek') {
    video.currentTime = cmd.time;
  } else if (cmd.action === 'skip') {
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + cmd.time));
  } else if (cmd.action === 'rate') {
    video.playbackRate = cmd.rate;
  } else if (cmd.action === 'loop') {
    video.loop = cmd.loop;
  }
});
