# VideoApp

A dual-window video player built with Electron. Designed for presentations, installations, and any setup where you need video playback on a secondary display (projector, TV, etc.) while controlling it from your main screen.

**Developer:** Jaime Reyes

## How It Works

The app opens two windows:

- **Control window** — appears on your primary monitor with all playback controls
- **Player window** — opens fullscreen on a selected display showing only the video

## Features

- **Multi-display support** — choose which display to send the video to
- **Transport controls** — play, pause, stop
- **Volume slider** with mute/unmute
- **Seek bar** — scrub to any point in the video
- **Playback speed** — 0.25x to 2x
- **Loop toggle** — repeat the video continuously
- **Autoplay toggle** — start playing as soon as a file is loaded
- **Drag & drop** — drop a video file onto the control window
- **Recent files** — quick access to last 10 opened files
- **Persistent settings** — autoplay, loop, volume, speed, last video, and target display are saved across sessions
- **Keyboard shortcuts:**

| Key | Action |
|-----|--------|
| Space | Play / Pause |
| S | Stop |
| Left Arrow | Skip back 5s |
| Right Arrow | Skip forward 5s |
| Up Arrow | Volume up |
| Down Arrow | Volume down |
| F | Toggle fullscreen |
| M | Mute / Unmute |
| L | Loop on / off |

## Supported Formats

MP4, MOV, WebM, OGG, MP3, WAV

## Installation

### From DMG (no development tools needed)

1. Open `dist/VideoApp-1.0.0-arm64.dmg`
2. Drag **VideoApp** to Applications
3. On first launch: right-click the app, click **Open**, then confirm

### From Source

```bash
cd VIDEOAPP
npm install
npm start
```

### Build from Source

```bash
npm run build        # macOS
npm run build:win    # Windows
npm run build:linux  # Linux
```

Output goes to the `dist/` folder.

## Permanent Installation Use

For kiosk or permanent setups:

1. Open a video file
2. Select the target display
3. Turn on **Autoplay** and **Loop**
4. Close and reopen the app — it will automatically load the same video on the same display and start playing

All settings persist between sessions, so after a reboot the app picks up exactly where it left off.
