# CultPop brand asset pack

Source of truth for every logo, icon and badge. `assets.json` is the machine-readable version of the table below.

## Decisions to confirm (assumptions I made)
- Default favicon/app icon = `icons/default` (the "c." icon). Social avatar / dark alternate = `icons/alt-dark` (eclipse).
- The four badge ROLES (verified, founder, creator, moderator) are placeholders. The shapes are final; rename roles freely.
- The old "Bite C" tile icon is not in this pack. Its mark is used as the founder badge.

## Which file for which use
| Use | File |
|---|---|
| Logo on dark UI (navbar, hero, login) | `logo/wordmark-on-dark.svg` |
| Logo on light surfaces (email, docs) | `logo/wordmark-on-light.svg` |
| Small in-app mark (not an app icon) | `logo/mark-pop-dot-on-dark.svg` / `-on-light.svg` |
| Browser tab | `icons/default/favicon.svg` + `favicon.ico` |
| iOS home screen | `icons/default/apple-touch-icon-180.png` |
| PWA / Android | `icons/default/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` |
| Social avatars | `icons/alt-dark/icon-512.png` |
| Link previews | `social/og-image-1200x630.png` |
| User badges | `badges/static/*.svg`, `badges/animated/*.svg` |
| Colours / fonts | `tokens/brand.css`, `tokens/colors.json` |

## Badges
| Badge | Role (placeholder) | Silhouette | Files |
|---|---|---|---|
| verified | Verified account | scalloped seal + check | `badge-verified` |
| founder | Founding member | circle with bite | `badge-founder` |
| creator | Writer / streamer | four-point sparkle | `badge-creator` |
| moderator | Moderator | half-filled shield | `badge-moderator` |

Rules: roles are told apart by silhouette first, colour second, so they still work for colour-blind users. Minimum size 16px. Use static files at 16 to 20px and in lists; use animated files only at 24px+ (profile header, hover). Animated SVGs honour `prefers-reduced-motion`. Use them via `<img src>`, not by pasting inline. Do not recolour.

## Brand rules
- Palette: ink `#0B0A09`, film `#181512`, ivory `#F2EDE4`, smoke `#8C857A`, pop `#FF4B2B`. Pop is also the only accent. Do not use it for error states; use a separate error colour.
- Fonts: Fraunces (display), Inter (UI). Logo files are outlined, so the logo needs no font.
- Wordmark minimum width 120px. Its hairlines get thin below that; use `mark-pop-dot` instead.
- Clear space around the wordmark: the height of the red dot. Never stretch, recolour or add effects.
- Do not use the favicon/app icon as an in-page logo, or the wordmark as a favicon.

## For AI agents: replacement checklist
1. Search the repo for existing logo and icon usage: `favicon`, `apple-touch-icon`, `icon`, `logo`, `manifest`, `og:image`, `twitter:image`, `<svg`, public/ and app/ folders. List every hit before changing anything.
2. Map each hit to the table above. Replace by use, not by filename. If a use is not in the table, ask instead of guessing.
3. Next.js app router: put `favicon.ico`, `icon.svg` (from `favicon.svg`) and `apple-icon.png` (from the 180px file) in `app/`; reference the manifest icons and OG image in `metadata`. Other stacks: use the equivalent `<link>` tags and manifest.
4. Replace in-app logos with `<img>` or the framework's image component pointing at the SVGs. Do not redraw or re-encode any asset.
5. Use `tokens/brand.css` variables for colours; do not hardcode new hex values.
6. Build, run the app and check: tab icon, iOS icon, manifest icons, OG tag, and each logo on its correct background.
7. Report the list of files replaced and anything left unreplaced.

## Not yet verified
Animated badges have not been tested in a real browser, and icons have not been checked on a real phone home screen or in browser tabs. Check these before launch.
