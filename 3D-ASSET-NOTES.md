# Asset notes

> **Theme update:** the former Three.js scene (`future-studio-webgl.js`) is no longer
> loaded by any page. It was replaced by the cinematic video background layer and
> video background defined in `video-bg.css` + `video-bg.js`. The legacy
> file remains in the repo only for reference and can be deleted safely.

## Legacy Three.js assets (no longer referenced)

The retired immersive studio scene loaded selected GLB assets from Tevy's public CC0 model library. These models are dedicated to the public domain under CC0 1.0 and may be used, modified, and distributed commercially without attribution.

Models formerly referenced by `future-studio-webgl.js`:

- Over-Ear Headphones — https://tevy.dev/models/over-ear-headphones
- DJ Booth — https://tevy.dev/models/dj-booth
- Microphone and Stand Set — https://tevy.dev/models/microphone-set
- Drum Kit — https://tevy.dev/models/drum-kit
- Acoustic Guitar — https://tevy.dev/models/acoustic-guitar

Each model is loaded as a GLB at LOD2 to keep transfer size and mobile rendering cost lower. Procedural fallbacks remain available if a remote asset cannot load.

License source: https://creativecommons.org/publicdomain/zero/1.0/
