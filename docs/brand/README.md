# Roastery brand kit

Everything needed to make a new screen, slide or social card look like Roastery. The app is the source of truth: the
values below are copied from `web/src/styles.scss`, `web/src/styles/_theme-colors.scss` and the `BrandMark` component.
Open [brand-sheet.html](brand-sheet.html) in a browser for the visual version.

![The Roastery landing page at 1440 px](../images/landing-desktop.png)

## 1. What Roastery is

A demo online shop for single-origin coffee beans, sold in 500 g and 1 kg bags, whole bean or ground. It exists to show
a .NET + Angular baseline; the products, prices and promises are fictional.

## 2. Logo

| Asset | Where it lives | Use |
|---|---|---|
| Mark | `BrandMark` with `variant="mark"` (`web/src/app/shared/brand-mark`) | App icon, favicon, avatar, small spaces |
| Lockup | `BrandMark` with `variant="lockup"` | Toolbar, sign-in page, documents |
| Favicon | `web/public/favicon.svg` (follows the system color scheme) | Browser tab |

The mark is a coffee bean tilted 30 degrees whose crease rises into a steam curl. The bean takes the primary color, the
crease the color on primary, the steam the tertiary color, so the mark follows light and dark themes on its own.

- **Clear space:** at least the height of the bean's crease (about a quarter of the mark) on every side.
- **Minimum size:** 16 px for the mark, 96 px wide for the lockup.
- **Do:** place it on the stone surface, the roast-dark inverse surface or a photograph's calm area.
- **Don't:** recolor it outside the theme, outline it, add a shadow, rotate it further, or set "Roastery" in another
  font next to the mark.

## 3. Color

Espresso and caramel on warm stone: the colors of the roast itself. (The design-taste-frontend skill first dealt a
pine-green palette; its pale generated tints read as clinical, so the brand went back to coffee tones.) In code, colors come only from the
`--mat-sys-*` tokens; the hex values are for design tools, slides and print.

| Role | Token | Light | Dark |
|---|---|---|---|
| Page surface | `--mat-sys-surface` | `#efe9e0` warm stone | `#18120e` espresso-black |
| Raised surface | `--mat-sys-surface-container` | `#e2d9cb` | `#271f19` |
| Text | `--mat-sys-on-surface` | `#201b14` | `#ede0d5` |
| Primary (brand) | `--mat-sys-primary` | `#603f2f` espresso | `#dcb48f` latte |
| On primary | `--mat-sys-on-primary` | `#ffffff` | `#47291a` |
| Primary container | `--mat-sys-primary-container` | `#e9d5bf` latte | `#603f2f` |
| Inverse primary (buttons on inverse) | `--mat-sys-inverse-primary` | `#e29d4e` caramel | `#603f2f` |
| Tertiary (accent) | `--mat-sys-tertiary` | `#885202` caramel | `#ffb86a` |
| Inverse ground | `--mat-sys-inverse-surface` | `#2a1f18` | `#efe9e0` |

Seeds for `ng generate @angular/material:theme-color`: primary `#4a2c1d`, tertiary `#c8873a`, neutral `#6f665d`;
`styles.scss` then pins the primary, its containers and the inverse primary (the generated ones lean salmon).

- One brand band a page at most: a full-width section on `--mat-sys-primary`.
- Never violet, lavender, mint or salmon tints; never color as the only signal (status is always icon + text).
- Text on the brand band and on the inverse ground uses the matching "on" token; focus rings switch to it too.

## 4. Typography

| Use | Font | Weight | Notes |
|---|---|---|---|
| Headlines, card titles, the wordmark | Fraunces | 400 (600 for the wordmark) | Tracking -2% from 32 px, -3% at hero size |
| Body, labels, buttons | Inter | 400, 500 for buttons | Sentence case, never all caps |

Both are self-hosted through `@fontsource` (no Google Fonts requests). Display sizes: hero 72 px (40 px on phones),
section headings 52 px (36 px), body 16 to 18 px.

## 5. Shape, space and motion

- **Buttons:** block style, 8 px radius, 48 px tall on landing actions, 44 px minimum touch target on phones.
- **Cards and photo frames:** 16 to 24 px radius; one card style per page.
- **Sections:** one idea per screen, 120 px vertical padding on desktop, 64 px on phones; content on the same
  left and right lines.
- **Motion:** the hero enters once on load; linked cards lift 2 px; photographs grow 2.5% inside their frame; buttons
  press on click; one scroll moment per page (the landing's statement turns to ink word by word). Everything rests
  under `prefers-reduced-motion`.

## 6. Voice

Plain and specific: say what the shop sells, in what sizes, and what happens after checkout. Facts beat adjectives.

| Write | Not |
|---|---|
| Single-origin coffee beans, by the bag | Elevate your coffee ritual |
| Each order line keeps the price you saw at checkout | Transparent, honest pricing |
| Order coffee beans | Learn more |

- Headings name a thing; buttons are a verb and an object; no exclamation marks.
- Complete sentences only (no concatenated strings); dates, currency and numbers go through Angular pipes.

## 7. Photography

Close, sharp, natural light, one warm grade: beans, grounds, sacks, the plants and the regions they grow in. No faces
passed off as staff or customers, no readable brands. The landing uses licensed Wikimedia Commons stand-ins
(credited on the page, listed in `web/src/app/pages/landing/landing-photos.ts`); replace them with the shop's own shots:

1. The bag on one plain backdrop, from three angles.
2. Whole beans and ground coffee, close, on the same surface.
3. Green coffee and the roaster's drum.
4. Each origin region, landscape format.

## 8. Screens

| Landing, desktop (dark) | Landing, phone | Shop, phone (dark) |
|---|---|---|
| ![Landing page in dark mode](../images/landing-desktop-dark.png) | ![Landing page on a phone](../images/landing-mobile.png) | ![Shop on a phone in dark mode](../images/shop-mobile-dark.png) |
