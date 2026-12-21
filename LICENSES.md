# Licences

## Website and tooling dependencies (added 21 December 2026)

| Component | Version | Licence | Use |
| --- | --- | --- | --- |
| Astro | 7.5.2 | MIT | Static site generator |
| @fontsource-variable/fraunces | 5.3.2 | SIL OFL 1.1 (font), MIT (package) | Headings, self-hosted |
| @fontsource-variable/source-sans-3 | 5.3.2 | SIL OFL 1.1 (font), MIT (package) | Body text, self-hosted |
| Ajv, ajv-formats | 8.20.0, 3.0.1 | MIT | Build-time JSON Schema validation |
| playwright-core | 1.66.1 | Apache-2.0 | Smoke tests (local Chrome and WebKit) |
| Node.js | 22.24.0 | MIT | Build runtime, installed per user after SHA-256 verification |
| Pillow | system | HPND | Image sanitisation, contact sheets |
| qrcode (Python) | system | BSD | Gift-card QR code |
| Apple Vision / ImageIO | macOS 26 | Apple SDK | On-device OCR, document, face and scene detection |

Icons and botanical motifs on the website were drawn for this project. No third-party images are used.

## Photographs (Patch 05)

Openly licensed photographs (CC BY / CC BY-SA, via Openverse, Wikimedia Commons and Flickr) are self-hosted in `site/public/img/`, cropped and resized. Full attribution (title, photographer, licence, source, modification) is in `site/src/data/images.json` and on the website's "Billeder" page. Adaptations of CC BY-SA images are shared under the same licence. The photos are illustrative and do not depict the recipient's own dishes.

Illustrations (`site/src/lib/illustrations.ts`, gift reveal artwork, icons) are original works made for this project.
