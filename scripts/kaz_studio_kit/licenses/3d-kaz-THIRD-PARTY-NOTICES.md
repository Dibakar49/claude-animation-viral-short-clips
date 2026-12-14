# Third-party notices

3D Kaz does not bundle third-party code. These tools are downloaded or must
already be present when the studio is set up, and each stays under its own
license.

| Software | Used for | License | How it arrives |
| --- | --- | --- | --- |
| three.js 0.160.0 | 3D scenes and rendering | MIT | `npm install` in the studio folder |
| Playwright | Driving headless Chromium to film each frame | Apache-2.0 | Already installed, or `npm install playwright` |
| Chromium | The browser that draws the frames | BSD-3-Clause and others | Installed with Playwright |
| FFmpeg | Encoding frames into MP4, adding audio | LGPL/GPL (depends on build) | Must be installed on the machine |

Fonts are not bundled. Captions use Charter and the HUD uses Inter when the
machine has them, and fall back to Georgia and Arial otherwise.
