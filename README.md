# Live Face Detection

Real-time selfie quality checks in the browser, built for ID and visa photo
capture. Everything runs on-device with MediaPipe, no images are uploaded.

## Features

- Live camera feed in a circular frame that turns green when the selfie is valid
- Checks on every frame:
  - exactly one face in view
  - face centred in the frame
  - looking straight (head yaw and pitch from face landmarks)
  - eyes open (blendshape blink scores)
  - no sunglasses (image classifier)
- Guidance message telling the user what to fix first
- Capture is enabled only when all checks pass
- Upload a selfie instead and get the same checks on the still image
- Front / back camera switch, mirrored preview, download the result

## How it works

- `FaceLandmarker` (478 point face mesh + blendshapes) runs in `VIDEO` mode on each frame
- `ImageClassifier` (EfficientNet-Lite0) runs every 400 ms to spot sunglasses
- `src/lib/face/analyze.ts` turns landmarks into simple pass / fail checks
- Models and the wasm runtime load once and are shared between live and upload modes

## Tech

Next.js (App Router), React, TypeScript, Tailwind CSS, MediaPipe Tasks Vision.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 and allow camera access. The camera needs
`localhost` or HTTPS.
