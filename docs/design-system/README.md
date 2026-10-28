A calm, factual marketplace for fixed-term leave coverage. The product is a utility, not a social network. The look is quiet paper, deep green and plain type. Every screen must help someone find or fill a date range.

> [!NOTE]
> The brand name is not decided. "Interim Leave Marketplace" is a working name. There is no logo yet. Set the name in `heading-2` (Newsreader) in `ink` until a mark exists.

## Content fundamentals

- Write plain facts. State dates, durations and pay ranges. Do not sell.
- Address the reader as "you". Refer to the platform as "we" only in policy text.
- Use sentence case for headings, buttons and labels. The `label` style is uppercase by style, not by typing caps.
- Use specific numbers: "6 months", "$38–44/hr", "Available from 3 Mar 2027".
- Do not use hype or AI language: no "supercharge", "AI-powered", "smart match", "unlock".
- Do not use social language: no "connect with", "followers", "endorse", "network".
- Do not use emoji.
- Use the product's own terms exactly: Handover Overlap, Solo Coverage, Return Buffer, Coverage Statement, Reveal Toggle, Continuity Credit, Mark as Filled.

| Do | Do not |
| --- | --- |
| "6-month cover. Two-week handover. $38–44/hr." | "An exciting opportunity to make an impact!" |
| "Your name stays hidden until you approve." | "Our AI keeps your data safe." |
| "Listing expires 14 Nov." | "Hurry, don't miss out!" |

## Color

- Use `surface` for the page and `surface-raised` for cards and rows.
- Set text in `ink`. Set metadata in `ink-muted`.
- Use `moss` for the one primary action per view, with `on-moss` for its label.
- Use `moss` for links (`link`) and for the selected state on `moss-soft`.
- Use `rust` only for errors, expired listings and destructive actions. Put `rust` text on `rust-soft` or a surface.
- `moss` and `rust` have the same lightness. Always add a word or an icon to a status. Do not show status by color alone.
- Use `line` for dividers. Use `line-strong` for input and control borders.
- Do not use gradients. Do not use shadows; separate surfaces with `line`.

### Timeline phases

Every listing and profile shows a coverage timeline. Each phase has a fixed color:

| Phase | Fill | Text on fill |
| --- | --- | --- |
| Handover Overlap | `sand` | `ink` |
| Solo Coverage | `moss` | `on-moss` |
| Return Buffer | `sage` | `ink` |
| Unavailable (filled dates) | `line` | `ink-muted` |

Always write the phase name beside or inside the bar.

## Type

- Headings use Newsreader (serif). Body and UI use Public Sans. Load both from Google Fonts.
- Use `display` only on marketing pages. Use `heading-1` for one title per page.
- Use `heading-2` for page sections. Use `heading-3` (sans) for card and form group titles.
- Use `body` for default text and inputs. Use `small` for metadata. Use `label` for field labels and phase labels.
- Show dates and pay in tabular figures (`font-variant-numeric: tabular-nums`).

## Space, radius and layout

- Spacing steps: `space-1`, `space-2`, `space-4`, `space-6`, `space-10`. Do not use other values.
- Pad cards with `space-4`. Separate cards with `space-6`. Separate page sections with `space-10`.
- Use `radius-sm` for inputs, badges and timeline bars. Use `radius-md` for buttons and cards.
- Use `radius-pill` only for status chips and the Reveal Toggle.
- Search results are a sortable list of rows, not a grid of cards. Show factual fields only. Do not rank or score.

## States and focus

- The focus ring is a solid 2px `moss` outline with a 2px offset. It holds 6.3:1 or more on every surface.
- Disabled controls use `ink-muted` text on `surface` with a `line` border. Add the reason as helper text.
- Filled dates on a candidate calendar show in `line` with the word "Filled".

## Iconography

- No icon set is chosen yet. Until one is chosen, use text labels.
- When icons are added, use a single-weight outline set at 1.5px stroke on a 24px grid, in `ink` or `ink-muted`.

## Imagery

- Profile photos are required for candidates. Show them square with `radius-md`.
- Do not use stock photos of people at laptops. Do not use illustrations of handshakes or rockets.
