# KL Remote Desktop

A consent-first browser screen-sharing demo. The person sharing must explicitly choose a screen, window, or tab in the browser. This demo supports viewing only; it does not provide remote keyboard or mouse control.

## Start it on Windows without opening Command Prompt

1. Install [Node.js LTS](https://nodejs.org/) once if it is not already installed.
2. Double-click `Start KL Remote Desktop.vbs` in the project folder. On first launch, it installs the project dependencies automatically in the background.
3. Use the **Share a screen** or **View a screen** page in the browser that opens.
4. When finished, double-click `Stop KL Remote Desktop.vbs`.

The scripts are in this repository's top-level folder, beside the `server` folder. Keep the project folder in place while using the app.

## Start it from a terminal instead

```bash
cd server
npm install
npm start
```

Then open `http://localhost:3000`.

## Notes

- Browser screen capture requires your explicit approval and generally requires HTTPS or localhost.
- `localhost` is for testing on the same computer. Using this with another device requires hosting the app on a reachable HTTPS address and configuring network access.
- Screen contents are sent peer-to-peer with WebRTC; the signaling server relays connection setup messages, not the video stream.
- This project intentionally does not include silent capture, hidden access, credential collection, or persistent remote control.
