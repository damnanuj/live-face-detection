# Live Face Detection

Real-time selfie quality checks in the browser, built for ID and visa photo
capture. Everything runs on-device with MediaPipe, no images are uploaded.

## Features

- Live camera feed in a circular frame that turns green when the selfie is valid
- Checks on every frame:
  - exactly one face in view
  - right distance: asks to move back or come closer
  - face centred in the frame
  - looking straight: head pitch and yaw within ±12° (from the face model's transform matrix)
  - eyes open (blendshape blink scores)
  - no glasses, including clear spectacles
- Guidance message telling the user what to fix first
- Capture is enabled only when all checks pass
- Upload a selfie instead and get the same checks on the still image
- Front / back camera switch, mirrored preview, download the result

## How it works

- `FaceLandmarker` (478 point face mesh + blendshapes) runs in `VIDEO` mode on each frame
- Glasses detection (`src/lib/face/glasses.ts`) combines two signals:
  - a bridge line check: a strip across the nose, aligned to the eye line, is
    scanned for the sharp horizontal edge a spectacle bridge makes (bare skin
    scores 0.006-0.028, spectacles 0.071-0.23 on a laptop webcam)
  - `ImageClassifier` (EfficientNet-Lite0) on a tight eye crop every 300 ms for sunglasses
  - the result is smoothed across frames with hysteresis so it does not flicker
- Add `?debug` to the URL to see the raw glasses scores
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
