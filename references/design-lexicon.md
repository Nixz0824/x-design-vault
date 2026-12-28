# Design Lexicon & Controlled Tag Vocabulary

This guide keeps `x-design-vault` descriptions **accurate, concrete, and accessible**—readable for developers, indie makers, and designers alike—with **zero vague buzzwords** and **zero tag sprawl**.

---

## 1. Writing Style Rules (Plain & Concrete, Zero Fluff)

1. **Ban empty praise / vague adjectives**: Never write *"looks premium / clean / smooth / aesthetic / 高级感 / 质感拉满 / 很丝滑 / 有呼吸感 / 很治愈"* on its own.
2. **Always explain the observable visual cause**: Pair plain language with concrete layout, color, surface, typography, or motion cues that an AI agent can actually translate into CSS/Canvas/WebGL code:
   - ❌ *"很有呼吸感、高级克制"*
   - ✅ *"留白占比 ≥ 50%，采用 60-30-10 低饱和中性色比，仅靠单一强调色与 1px 细线区分层级"*
   - ❌ *"动效非常丝滑"*
   - ✅ *"180–240ms 弹簧阻尼过渡（先快后慢无急停），子卡片按 40ms 错峰入场"*
   - ❌ *"质感拉满的玻璃"*
   - ✅ *"半透明磨砂玻璃（`blur(20px)`）叠加 1px 顶部高光细边（Specular Rim），底层透出柔和环境光"*
3. **Accessible craft terms over gatekeeping jargon**: Use clear, widely understood UI & design-engineering terms:
   - **Layout**: Bento 网格 (`bento-grid`), 1px 瑞士细线网格 (`hairline grid`), 留白比例 (`whitespace ratio`), 视觉重心 (`focal point`), 非对称双栏, Z 轴景深叠加
   - **Typography** *(fill `anatomy.typography` whenever type plays a visible role)*: 无衬线/衬线混排, 字重与字号层级对比 (`type scale`), 等宽数字 (`tabular-nums`), 超大展示字标 (`display type`), 字距/行高节奏
   - **Palette & Mood**: 60-30-10 主/辅/强调色比, 暗底高对比 vs. 暖纸低对比, 单一强调色聚焦, 冷暖光影互补
   - **Material / Surface**: 透景毛玻璃 (`glassmorphism`), 1px 镜面高光边 (`specular rim`), 拜耳抖动/半色调网点 (`dither / halftone`), 点刻纹理 (`stippling`), 纸纹噪点 (`paper grain`), 光学色散 (`chromatic dispersion`)
   - **Motion**: 弹簧阻尼 (`spring physics`), 错峰入场 (`stagger`), 滚屏联动 (`scroll-linked`), 物理隐喻手势 (撕开/刮擦/磁吸/拖拽), 状态微动效 (`micro-interaction`)

---

## 2. Controlled Canonical Tag List (26 Tags Only)

**Hard Rule**: Assign **2 to 4 tags** per entry strictly from the 26 canonical tags below.
- **Do NOT invent one-off tags** (e.g. `dark-ui`, `hero-section`, `card-pack`, `3d-cube`).
- **Do NOT duplicate `tone` or `media.type` as tags** (omit `dark-mode`, `light-mode`, `warm`, `cobalt`, `gif`, `multi-video`, `gallery` — they already have dedicated filters and badges).
- Put niche keywords (`confetti`, `raymarching`, `bayer`, `framer`, `sidebar`, `knob`, `swiss`) into `note`, `anatomy`, or `implementation_notes` where full-text search indexes them automatically.

### Layout & UI Components (8)
| Tag | Use for |
| :--- | :--- |
| `hero` | Hero sections, landing intros, showcase banners |
| `bento-grid` | Bento layouts, Swiss grids, modular multi-tile sections |
| `cards` | Feature cards, holo/pass cards, card packs, folder/split cards |
| `navigation` | Navbars, sidebars, mega menus, radial menus, search bars |
| `footer` | Creative, illustrative, or occlusion footers |
| `dashboard` | Dashboards, workspaces, file managers, canvas/tool UIs |
| `data-viz` | Charts, sequence diagrams, particle flows, scientific plots, globes |
| `branding` | Brand portals, editorial posters, visual identity, portfolios |

### Motion & Interaction (6)
| Tag | Use for |
| :--- | :--- |
| `micro-interaction` | Hover states, focus rings, toggles, loaders, selection, tactile scratch/tear |
| `scroll-motion` | Scroll-linked reveals, parallax depth, sticky occlusion |
| `spring-physics` | Spring damping, drag physics, 3D tilt/flip, realistic confetti |
| `transition` | State/layout morphs, text diff, FLIP animations, beat-sync reels |
| `kinetic-type` | Animated typography, morphing digits, kinetic headlines |
| `3d` | 3D scenes, isometric/voxel dioramas, 3D cards, sprite stacking, CAD/anatomy |

### Visual Craft & Shaders (7)
| Tag | Use for |
| :--- | :--- |
| `glass-refraction` | Liquid glass, frosted acrylic, fluted glass, chromatic dispersion, specular rims |
| `dither-ascii` | Bayer dithering, halftone dots, stippling, dot-matrix, ASCII art |
| `shader-webgl` | WebGL/WebGPU/WGSL/Three.js, raymarching, caustics, clouds, fluids, lighting |
| `particles` | Particle systems, flow fields, vortexes, confetti, snow |
| `gradient-color` | Soft-mist gradients, quiet-luxury palettes, color studies, monochrome contrast |
| `illustration` | Painterly shaders, watercolor, botanical/floral scenes, pixel art, print-style |
| `typography` | Serif/sans pairing, display wordmarks, Swiss editorial type, micrographics |

### Domain & Resources (5)
| Tag | Use for |
| :--- | :--- |
| `open-source` | Entries with public GitHub/GitLab repos or open licenses |
| `ui-kit` | Component libraries, shadcn/React/SwiftUI kits, icon packs, templates |
| `ai-ux` | AI agent interfaces, generative UI, agent loaders, research/design skills |
| `fintech` | Finance, DeFi, quant, health/telemetry metrics |
| `editorial` | Minimalist, magazine/print, quiet-luxury, warm paper aesthetics |
