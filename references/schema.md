# Design Vault Schema (v2.2 — Multi-Media, Open-Source Repos & Atomic Anatomy)

## Single Source of Truth

Edit only `<VAULT>/data/catalog.json`. Regenerate `data/catalog.js`, `data/index-compact.md`, and `data/index.md` via:
```bash
node "<SKILL_DIR>/scripts/rebuild-index.mjs" "<VAULT>"
```

## Entry Schema

```json
{
  "id": "kebab-case-unique-id",
  "title": "Concise descriptive English title",
  "author": "Creator name or site name",
  "handle": "@x_handle or domain.com",
  "url": "https://x.com/handle/status/... or https://website.com/...",
  "repo": "https://github.com/owner/repo (optional open-source repo / npm / CodePen from post or author replies)",
  "external": "https://optional-live-demo-or-template-url",
  "category": "glass | shader | motion | tools",
  "tone": "dark | cobalt | emerald | warm | light",
  "tags": ["2-to-4-canonical-tags-only", "see-design-lexicon.md"],
  "palette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4", "#HEX5"],
  "note": "Concise summary of the visual or motion craft",
  "implementation_notes": "Concrete CSS/Canvas/WebGL/3D implementation blueprint",
  "anatomy": {
    "curator_highlight": "The exact craft detail praised by the original X author or curator (why it was saved)",
    "layout": "Concrete spatial composition, grid, whitespace ratio, or hierarchy",
    "typography": "Optional: font pairing, weight/scale contrast, tabular numerals, or display type role",
    "palette_mood": "Color ratio (e.g. 60-30-10), light/dark polarity, and accent discipline",
    "material": "Surface craft: glass refraction, dither, halftone, dot-matrix, grain, borders/shadows",
    "motion": "Animation choreography, trigger, easing/spring physics, and state transitions",
    "borrow_when": "Best contexts to selectively borrow ONE dimension from this entry",
    "avoid_cloning": "Original motifs, subjects, copy, or layouts that must NOT be copied verbatim"
  },
  "thumb": "assets/thumbs/kebab-case-unique-id.jpg",
  "media": {
    "type": "multi-video | video | gif | gallery | image",
    "src": "assets/media/kebab-case-unique-id-clip-1.mp4",
    "items": [
      { "kind": "video", "src": "assets/media/kebab-case-unique-id-clip-1.mp4", "poster": "assets/thumbs/kebab-case-unique-id.jpg", "size_kb": 1420.5 },
      { "kind": "video", "src": "assets/media/kebab-case-unique-id-clip-2.mp4", "poster": "assets/media/kebab-case-unique-id-poster-2.jpg", "size_kb": 1180.0 },
      { "kind": "image", "src": "assets/media/kebab-case-unique-id-slide-3.jpg" }
    ]
  },
  "added_at": "YYYY-MM-DD"
}
```

## Category & Tone Enums

- `category`: `glass` | `shader` | `motion` | `tools`
- `tone`: `dark` | `cobalt` | `emerald` | `warm` | `light`
