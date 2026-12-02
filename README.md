# Kl Remote Desktop

A consent-first browser remote desktop demo. It uses WebRTC for peer-to-peer screen sharing and requires the sharing device to approve access by starting capture in that browser tab.

## Features

- Explicit screen-capture consent in the browser
- One-time generated viewer room code
- WebRTC peer-to-peer video transport
- Simple status and connection controls
- No screen data stored by the application

## Run locally

```bash
cd server
npm install
npm start
```

Open `https://localhost:3000/share.html` on the device that is sharing its screen, then open `https://localhost:3000/view.html` on the viewer.

> Browser screen capture is not available on every browser or when served insecurely. Use HTTPS or localhost.

## Safety

This project intentionally does not include silent capture, hidden session access, credential harvesting, or persistent remote control. Screen sharing stops immediately when the tab/browser capture is revoked.
