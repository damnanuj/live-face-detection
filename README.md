# Live Face Detection

Real-time selfie checks for ID and visa photos. The camera feed is checked
frame by frame in the browser with MediaPipe, and the photo can only be taken
once every check passes. Nothing is uploaded.

**Live demo:** https://live-face-detection-damnanuj.vercel.app

![Live camera](docs/screenshots/1-live.jpg)

## What it checks

| Check | Passes when |
| --- | --- |
| One face | Exactly one face is in view |
| Distance | The face is not too close or too far |
| Centred | The face is in the middle of the circle |
| Looking straight | Head pitch and yaw are within ±12° |
| Eyes open | Both eyes are open (blink scores) |
| No glasses | No spectacles or sunglasses |

## How to use

### 1. Live camera

Allow camera access and look into the circle. The message under the circle says
what to fix first, for example "Too far, please come closer". The ring fills up
as checks pass and turns green when all six pass. Then the shutter button
unlocks.

### 2. Upload a photo

Switch to **Upload photo** to check a selfie from your device. It runs the same
checks on the still image.

![Upload photo](docs/screenshots/2-upload.png)

### 3. Result

The photo is shown with a clear verdict. If something is wrong, each problem is
listed so you know what to change. You can retake it or download it.

![Result](docs/screenshots/3-result.jpg)

## How it works

1. **Face mesh**: MediaPipe `FaceLandmarker` finds 478 face points and
   blendshape scores on each video frame.
2. **Checks**: `src/lib/face/analyze.ts` turns the points into pass or fail
   checks: face size for distance, face position for centring, the head pose
   matrix for looking straight, and blink scores for open eyes.
3. **Glasses**: `src/lib/face/glasses.ts` looks for the edge of a spectacle
   bridge across the nose, and runs an `ImageClassifier` on an eye crop every
   300 ms to catch sunglasses. The result is smoothed so it does not flicker.
4. **Guidance**: the first failing check becomes the message shown to the user.

Add `?debug` to the URL to see the raw glasses scores.

## Tech

Next.js, React, TypeScript, Tailwind CSS, MediaPipe Tasks Vision.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 and allow camera access. The camera only works on
`localhost` or HTTPS.

## Note

The face in the screenshots is a photo taken from the internet, held up to the
camera to show how the app works.

## Author

Built by [Anuj Kumar](https://github.com/damnanuj) ·
[Portfolio](https://www.damnanuj.com)
