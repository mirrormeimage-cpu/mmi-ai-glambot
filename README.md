# AI GlamBot (MMI test build)

One photo in, a Glambot-style slow-motion camera move out. No robotic arm.

## How it works
1. Operator taps Start. 3, 2, 1, "Flip your hair!" and the app grabs 8 quick frames.
2. Tap the best frame, then Make my GlamBot. It goes to fal.ai (Kling image-to-video).
3. When the clip comes back (about 1 to 3 minutes), the app adds a speed ramp, a logo bug and a 2 second end card, then saves it.
4. Tap Show guest for a full-screen loop and a QR code. The QR opens a page where the guest can watch and save the video.

Several guests can be in line at once. Keep the app open on the screen while clips finish branding.

## Deploy (Netlify CLI, about 5 minutes)
Drag-and-drop deploys do not run functions, so use the CLI or a GitHub repo.

```
npm install -g netlify-cli
cd mmi-ai-glambot
npm install
netlify login
netlify init        # create a new site, e.g. glambot.mmieventslive.com later
netlify env:set FAL_KEY your_fal_key_here
netlify env:set APP_PIN 4821          # optional, recommended
netlify deploy --prod
```

Then open the site on the iPad in Safari, allow the camera, go to Setup, enter the PIN, upload a logo and set the event name.
Tip: Share > Add to Home Screen for a full-screen app.

## Files
- public/index.html  operator app (Shoot, Clips, Setup)
- public/v.html      guest download page (QR target)
- netlify/functions/submit.mjs  sends the photo to fal.ai (keeps your key private)
- netlify/functions/status.mjs  checks progress
- netlify/functions/proxy.mjs   loads the finished clip through your domain for branding
- netlify/functions/save.mjs, clip.mjs  store and serve branded clips (Netlify Blobs)

## Cost
Kling 2.6 Pro and 2.5 Turbo Pro on fal.ai run about $0.35 per 5 second clip (no audio). Check fal.ai pricing before quoting.

## Tuning tips
- Change the camera move and prompt in Setup. Every preset ends with a line telling the AI to keep the face and backdrop the same.
- Backdrop text can wobble in AI video. Big simple logos hold up better than long taglines.
- Best results: full body framing, plain backdrop, strong front light, guest mid hair-flip.
