(() => {
  "use strict";

  const VAULT_ROOT_PATH = "__VAULT_ROOT__";
  const FALLBACK_PALETTE = ["#0B0E17", "#1F2A44", "#5C8DFF", "#86E8C8", "#E9EFFB"];

  let catalog = window.DESIGN_VAULT_CATALOG || { items: [] };
  let items = Array.isArray(catalog.items) ? [...catalog.items] : [];
  let serverOnline = false;
  let activeDetailItem = null;
  let activeDetailDim = "all";
  let uploadedImageDataUrl = "";
  let uploadedPalette = [...FALLBACK_PALETTE];

  const filters = { query: "", cat: "all", tone: "all", tag: "all", view: "grid", motion: "hover" };
  let activeGallerySlides = [];
  let activeSlideIdx = 0;

  // Scalability: incremental DOM batching + bounded GPU video decoder pool
  const PAGE_SIZE = 36;
  const MAX_ACTIVE_VIDEOS = 8;
  let filteredList = [];
  let renderedCount = 0;
  const activeVideoPool = new Set();

  function indexItemSearch(item) {
    const a = item.anatomy || {};
    item._hay = [
      item.title,
      item.author,
      item.handle,
      item.note,
      item.implementation_notes,
      item.repo,
      item.external,
      a.curator_highlight,
      a.layout,
      a.typography,
      a.palette_mood,
      a.material,
      a.motion,
      a.borrow_when,
      ...(item.tags || []),
      ...(item.palette || [])
    ]
      .join(" ")
      .toLowerCase();
    return item;
  }
  items.forEach(indexItemSearch);

  // DOM references
  const grid = document.getElementById("vaultGrid");
  const countLabel = document.getElementById("vaultCountLabel");
  const serverModeLabel = document.getElementById("serverModeLabel");
  const searchInput = document.getElementById("searchInput");
  const catControl = document.getElementById("catControl");
  const toneControl = document.getElementById("toneControl");
  const tagSelect = document.getElementById("tagSelect");
  const motionModeControl = document.getElementById("motionModeControl");
  const viewModeControl = document.getElementById("viewModeControl");

  const backdrop = document.getElementById("modalBackdrop");
  const detailModal = document.getElementById("detailModal");
  const addModal = document.getElementById("addModal");
  const guideModal = document.getElementById("guideModal");
  const toast = document.getElementById("toastBanner");

  // Detail modal nodes
  const detailTitle = document.getElementById("detailTitle");
  const detailMeta = document.getElementById("detailMeta");
  const detailVideo = document.getElementById("detailVideo");
  const detailImg = document.getElementById("detailImg");
  const detailFallback = document.getElementById("detailFallback");
  const detailVideoControls = document.getElementById("detailVideoControls");
  const detailPlayToggle = document.getElementById("detailPlayToggle");
  const detailScrubber = document.getElementById("detailScrubber");
  const detailTimeReadout = document.getElementById("detailTimeReadout");
  const detailSpeedControl = document.getElementById("detailSpeedControl");
  const detailGalleryBar = document.getElementById("detailGalleryBar");
  const galleryPrevBtn = document.getElementById("galleryPrevBtn");
  const galleryNextBtn = document.getElementById("galleryNextBtn");
  const galleryDots = document.getElementById("galleryDots");
  const galleryCounter = document.getElementById("galleryCounter");
  const detailHighlightBlock = document.getElementById("detailHighlightBlock");
  const detailHighlight = document.getElementById("detailHighlight");
  const detailNote = document.getElementById("detailNote");
  const detailAnatomyBlock = document.getElementById("detailAnatomyBlock");
  const detailAnatomyList = document.getElementById("detailAnatomyList");
  const anatomyDimControl = document.getElementById("anatomyDimControl");
  const anatomyTypeTab = document.getElementById("anatomyTypeTab");
  const detailImplBlock = document.getElementById("detailImplBlock");
  const detailImpl = document.getElementById("detailImpl");
  const detailSwatches = document.getElementById("detailSwatches");
  const detailTags = document.getElementById("detailTags");
  const detailXLink = document.getElementById("detailXLink");
  const detailRepoLink = document.getElementById("detailRepoLink");
  const detailExtLink = document.getElementById("detailExtLink");
  const copyCssVarsBtn = document.getElementById("copyCssVarsBtn");
  const copyAiRefBtn = document.getElementById("copyAiRefBtn");
  const deleteItemBtn = document.getElementById("deleteItemBtn");

  // Add modal nodes
  const openAddBtn = document.getElementById("openAddBtn");
  const openGuideBtn = document.getElementById("openGuideBtn");
  const addForm = document.getElementById("addForm");
  const addModeHint = document.getElementById("addModeHint");
  const saveItemBtn = document.getElementById("saveItemBtn");
  const copyJsonEntryBtn = document.getElementById("copyJsonEntryBtn");
  const fUrl = document.getElementById("fUrl");
  const fTitle = document.getElementById("fTitle");
  const fHandle = document.getElementById("fHandle");
  const fRepo = document.getElementById("fRepo");
  const fExternal = document.getElementById("fExternal");
  const fCategory = document.getElementById("fCategory");
  const fTone = document.getElementById("fTone");
  const fTags = document.getElementById("fTags");
  const fHighlight = document.getElementById("fHighlight");
  const fNote = document.getElementById("fNote");
  const fImpl = document.getElementById("fImpl");
  const pasteZone = document.getElementById("pasteZone");
  const pastePreview = document.getElementById("pastePreview");
  const pastePrompt = document.getElementById("pastePrompt");
  const fImageInput = document.getElementById("fImageInput");
  const addPalettePreview = document.getElementById("addPalettePreview");

  // Guide modal nodes
  const bookmarkletLink = document.getElementById("bookmarkletLink");
  const copyBookmarkletBtn = document.getElementById("copyBookmarkletBtn");
  const copyEgoCmdBtn = document.getElementById("copyEgoCmdBtn");
  const copyAiPromptBtn = document.getElementById("copyAiPromptBtn");

  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  async function copyText(str, okMsg) {
    try {
      await navigator.clipboard.writeText(str);
      showToast(okMsg || "Copied");
    } catch {
      showToast("Copy unavailable in this context");
    }
  }

  // Build one-click browser Bookmarklet for X posts
  const BOOKMARKLET_SRC = `javascript:(()=>{const art=document.querySelector('article');const m=location.href.match(/(https:\\/\\/x\\.com\\/([^/]+)\\/status\\/\\d+)/);const url=m?m[1]:location.href;const handle=m?'@'+m[2]:'@web';const lines=(art?art.innerText:document.title).split('\\n').map(s=>s.trim()).filter(Boolean);const img=art?.querySelector('img[src*="twimg.com/media"],img[src*="video_thumb"]');const vid=art?.querySelector('video');const mediaUrl=vid?.poster||img?.src||'';const payload={url,handle,author:lines[0]||handle,title:(lines.slice(2,5).join(' ')||document.title).slice(0,56),note:lines.slice(2,7).join(' ').slice(0,150),mediaUrl,category:'motion',tone:'dark',tags:['x-bookmark']};fetch('http://127.0.0.1:4190/api/add',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(r=>r.json()).then(d=>{const t=document.createElement('div');t.textContent=d.duplicate?'Already in Design Vault':'Saved to Design Vault ('+d.total+')';Object.assign(t.style,{position:'fixed',top:'20px',right:'20px',zIndex:999999,padding:'10px 16px',borderRadius:'999px',background:'#111827',color:'#fff',font:'600 13px sans-serif',boxShadow:'0 12px 32px rgba(0,0,0,0.45)',border:'1px solid rgba(255,255,255,0.2)'});document.body.appendChild(t);setTimeout(()=>t.remove(),2600);}).catch(()=>alert('Start Design Vault local server first (scripts/start-vault.ps1)'));})();`;

  bookmarkletLink.href = BOOKMARKLET_SRC;
  bookmarkletLink.addEventListener("click", (e) => {
    e.preventDefault();
    showToast("Drag this button onto your browser bookmarks bar");
  });

  // Detect live local vault-server.mjs
  async function checkLocalServer() {
    if (location.protocol === "file:") {
      serverModeLabel.textContent = "Offline file mode";
      return;
    }
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        serverOnline = true;
        serverModeLabel.textContent = "Local sync ready";
        serverModeLabel.classList.add("is-live");
        const fresh = await fetch("/api/catalog");
        if (fresh.ok) {
          catalog = await fresh.json();
          items = Array.isArray(catalog.items) ? catalog.items.map(indexItemSearch) : [];
          rebuildTagOptions();
          renderGrid();
        }
      }
    } catch {
      serverModeLabel.textContent = "Read-only preview";
    }
  }

  const DIM_META = {
    motion: { key: "motion", label: "Motion", cta: "Copy motion ref for AI" },
    layout: { key: "layout", label: "Layout", cta: "Copy layout ref for AI" },
    typography: { key: "typography", label: "Typography", cta: "Copy type ref for AI" },
    palette: { key: "palette_mood", label: "Palette", cta: "Copy palette ref for AI" },
    material: { key: "material", label: "Material", cta: "Copy material ref for AI" }
  };

  // Controlled 26-tag taxonomy groups so the tag filter stays clean and meaningful
  const TAG_GROUPS = [
    { label: "Layout & UI", tags: ["hero", "bento-grid", "cards", "navigation", "footer", "dashboard", "data-viz", "branding"] },
    { label: "Motion & Interaction", tags: ["micro-interaction", "scroll-motion", "spring-physics", "transition", "kinetic-type", "3d"] },
    { label: "Visual Craft & Shaders", tags: ["glass-refraction", "dither-ascii", "shader-webgl", "particles", "gradient-color", "illustration", "typography"] },
    { label: "Domain & Resources", tags: ["open-source", "ui-kit", "ai-ux", "fintech", "editorial"] }
  ];

  function buildAiRefSnippet(item, dim = "all") {
    const absThumb = item.thumb ? `${VAULT_ROOT_PATH}/${item.thumb}` : "(no local thumbnail)";
    const a = item.anatomy || {};

    if (dim !== "all" && DIM_META[dim]) {
      const cfg = DIM_META[dim];
      const dimVal = a[cfg.key] || item.implementation_notes || item.note || "";
      return [
        `Selective Design Reference — Borrow ONLY [${cfg.label}] from: ${item.title} (${item.handle})`,
        `Rule: Do NOT clone the original page layout, subject matter, copy, or brand. Extract ONLY the ${cfg.label.toLowerCase()} principle below and apply it freshly to the current project.`,
        a.curator_highlight ? `Curator Highlight: ${a.curator_highlight}` : "",
        `Borrowed ${cfg.label}: ${dimVal}`,
        dim === "palette" ? `Palette HEX: ${(item.palette || []).join(", ")}` : "",
        a.avoid_cloning ? `Avoid Cloning: ${a.avoid_cloning}` : "",
        `Local Visual Reference: ${absThumb}`,
        item.repo ? `Open-Source Repo: ${item.repo}` : "",
        `Source: ${item.url}`
      ]
        .filter(Boolean)
        .join("\n");
    }

    return [
      `Design Reference (Remix Only — Do NOT Clone Whole Page): ${item.title} (${item.handle})`,
      `Local Thumbnail: ${absThumb}`,
      a.curator_highlight ? `Curator Highlight: ${a.curator_highlight}` : "",
      `Palette HEX: ${(item.palette || []).join(", ")}`,
      a.layout ? `Layout: ${a.layout}` : "",
      a.typography ? `Typography: ${a.typography}` : "",
      a.palette_mood ? `Palette & Mood: ${a.palette_mood}` : "",
      a.material ? `Material: ${a.material}` : "",
      a.motion ? `Motion: ${a.motion}` : "",
      a.borrow_when ? `Borrow When: ${a.borrow_when}` : "",
      a.avoid_cloning ? `Avoid Cloning: ${a.avoid_cloning}` : "",
      item.implementation_notes ? `Implementation Blueprint: ${item.implementation_notes}` : "",
      item.repo ? `Open-Source Repo: ${item.repo}` : "",
      item.external ? `Live Demo / Site: ${item.external}` : "",
      `Source: ${item.url}`
    ]
      .filter(Boolean)
      .join("\n");
  }

  function renderDetailAnatomy() {
    if (!activeDetailItem) return;
    const a = activeDetailItem.anatomy;
    if (!a) {
      detailAnatomyBlock.hidden = true;
      copyAiRefBtn.textContent = "Copy remix ref for AI";
      return;
    }

    detailAnatomyBlock.hidden = false;
    if (anatomyTypeTab) anatomyTypeTab.hidden = !a.typography;
    if (activeDetailDim === "typography" && !a.typography) activeDetailDim = "all";
    detailAnatomyList.innerHTML = "";

    const rows =
      activeDetailDim === "all"
        ? [
            ["Layout", a.layout, false],
            ["Typography", a.typography, false],
            ["Palette", a.palette_mood, false],
            ["Material", a.material, false],
            ["Motion", a.motion, false],
            ["Borrow when", a.borrow_when, false],
            ["Avoid cloning", a.avoid_cloning, true]
          ]
        : [
            [DIM_META[activeDetailDim].label, a[DIM_META[activeDetailDim].key], false],
            ["Borrow when", a.borrow_when, false],
            ["Avoid cloning", a.avoid_cloning, true]
          ];

    rows.forEach(([label, text, isAvoid]) => {
      if (!text) return;
      const wrap = document.createElement("div");
      wrap.className = isAvoid ? "anatomy-row is-avoid" : "anatomy-row";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = text;
      wrap.append(dt, dd);
      detailAnatomyList.appendChild(wrap);
    });

    copyAiRefBtn.textContent =
      activeDetailDim === "all" ? "Copy remix ref for AI" : DIM_META[activeDetailDim].cta;
  }

  function rebuildTagOptions() {
    const counts = new Map();
    items.forEach((item) => {
      (item.tags || []).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    const prev = tagSelect.value;
    const groupedSet = new Set();
    let visibleTagTotal = 0;
    const frag = document.createDocumentFragment();

    TAG_GROUPS.forEach((grp) => {
      const present = grp.tags
        .filter((t) => counts.has(t))
        .sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b));
      if (!present.length) return;
      const og = document.createElement("optgroup");
      og.label = grp.label;
      present.forEach((tag) => {
        groupedSet.add(tag);
        visibleTagTotal++;
        const opt = document.createElement("option");
        opt.value = tag;
        opt.textContent = `#${tag} (${counts.get(tag)})`;
        og.appendChild(opt);
      });
      frag.appendChild(og);
    });

    // Only show custom non-canonical tags if reused (count >= 2) or in tiny vaults (< 20 items)
    const minCustomCount = items.length >= 20 ? 2 : 1;
    const customTags = [...counts.entries()]
      .filter(([t, n]) => !groupedSet.has(t) && n >= minCustomCount)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (customTags.length) {
      const og = document.createElement("optgroup");
      og.label = "Custom";
      customTags.forEach(([tag, n]) => {
        visibleTagTotal++;
        const opt = document.createElement("option");
        opt.value = tag;
        opt.textContent = `#${tag} (${n})`;
        og.appendChild(opt);
      });
      frag.appendChild(og);
    }

    tagSelect.innerHTML = `<option value="all">All tags (${visibleTagTotal})</option>`;
    tagSelect.appendChild(frag);
    if ([...tagSelect.options].some((o) => o.value === prev)) {
      tagSelect.value = prev;
    }
  }

  function renderSwatches(container, palette) {
    container.innerHTML = "";
    (palette || FALLBACK_PALETTE).forEach((hex) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn";
      btn.style.backgroundColor = hex;
      btn.title = `Copy ${hex}`;
      btn.setAttribute("aria-label", `Copy color ${hex}`);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyText(hex, `Copied ${hex}`);
      });
      container.appendChild(btn);
    });
  }

  let lockedScrollY = 0;

  function getActiveModal() {
    return [detailModal, addModal, guideModal].find((m) => m && !m.hidden) || null;
  }

  function openModal(el) {
    if (!document.body.classList.contains("is-modal-open")) {
      lockedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const sbw = window.innerWidth - document.documentElement.clientWidth;
      if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
      document.documentElement.classList.add("is-modal-open");
      document.body.classList.add("is-modal-open");
      document.body.style.top = `-${lockedScrollY}px`;
    }
    backdrop.hidden = false;
    detailModal.hidden = el !== detailModal;
    addModal.hidden = el !== addModal;
    guideModal.hidden = el !== guideModal;
    if (el) el.scrollTop = 0;
  }

  function stopDetailVideo() {
    detailVideo.pause();
    detailVideo.removeAttribute("src");
    detailVideo.load();
    detailVideo.hidden = true;
    detailVideoControls.hidden = true;
  }

  function closeModals() {
    const wasLocked = document.body.classList.contains("is-modal-open");
    stopDetailVideo();
    backdrop.hidden = true;
    detailModal.hidden = true;
    addModal.hidden = true;
    guideModal.hidden = true;
    if (wasLocked) {
      document.documentElement.classList.remove("is-modal-open");
      document.body.classList.remove("is-modal-open");
      document.body.style.top = "";
      document.body.style.paddingRight = "";
      window.scrollTo(0, lockedScrollY);
    }
  }

  // Prevent wheel scroll-chaining to the background page when a modal is open
  window.addEventListener(
    "wheel",
    (e) => {
      if (backdrop.hidden) return;
      const active = getActiveModal();
      if (!active || !active.contains(e.target)) {
        e.preventDefault();
        return;
      }
      const canScroll = active.scrollHeight > active.clientHeight + 1;
      if (!canScroll) {
        e.preventDefault();
        return;
      }
      const atTop = active.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = active.scrollTop + active.clientHeight >= active.scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  function renderDetailSlide() {
    const slide = activeGallerySlides[activeSlideIdx];
    if (!slide) return;
    if (slide.kind === "video" || slide.kind === "gif") {
      detailImg.hidden = true;
      detailFallback.hidden = true;
      detailVideo.hidden = false;
      detailVideoControls.hidden = false;
      detailVideo.poster = slide.poster || "";
      detailVideo.src = slide.src;
      detailVideo.currentTime = 0;
      detailVideo.playbackRate = 1;
      detailScrubber.value = "0";
      detailTimeReadout.textContent = "0.0s";
      detailSpeedControl.querySelectorAll(".seg-btn").forEach((b) => {
        const active = b.dataset.speed === "1";
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      detailPlayToggle.textContent = "Pause";
      detailVideo.play().catch(() => {});
    } else {
      stopDetailVideo();
      detailFallback.hidden = true;
      detailImg.src = slide.src;
      detailImg.hidden = false;
    }

    if (activeGallerySlides.length > 1) {
      detailGalleryBar.hidden = false;
      const label = slide.kind === "gif" ? "GIF" : slide.kind === "video" ? "Clip" : "Image";
      galleryCounter.textContent = `${label} ${activeSlideIdx + 1}/${activeGallerySlides.length}`;
      galleryDots.innerHTML = "";
      activeGallerySlides.forEach((s, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = idx === activeSlideIdx ? "slide-dot is-active" : "slide-dot";
        dot.textContent = s.kind === "image" ? `Img ${idx + 1}` : `▶ ${idx + 1}`;
        dot.setAttribute("aria-selected", idx === activeSlideIdx ? "true" : "false");
        dot.addEventListener("click", () => {
          activeSlideIdx = idx;
          renderDetailSlide();
        });
        galleryDots.appendChild(dot);
      });
    } else {
      detailGalleryBar.hidden = true;
    }
  }

  function openDetail(item) {
    activeDetailItem = item;
    activeDetailDim = "all";
    anatomyDimControl.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b.dataset.dim === "all";
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    detailTitle.textContent = item.title;
    detailMeta.textContent = `${item.author} (${item.handle}) · ${item.added_at || "Archived"}`;

    if (item.anatomy?.curator_highlight) {
      detailHighlight.textContent = item.anatomy.curator_highlight;
      detailHighlightBlock.hidden = false;
      detailNote.hidden = true;
    } else {
      detailHighlightBlock.hidden = true;
      detailNote.hidden = false;
      detailNote.textContent = item.note || "No notes added yet.";
    }

    renderDetailAnatomy();

    if (item.implementation_notes) {
      detailImpl.textContent = item.implementation_notes;
      detailImplBlock.hidden = false;
    } else {
      detailImplBlock.hidden = true;
    }

    // Build unified media playlist supporting v2.1 multi-video/gif/photo items[] AND legacy formats
    activeGallerySlides = [];
    activeSlideIdx = 0;
    const m = item.media;
    if (m && Array.isArray(m.items) && m.items.length > 0) {
      m.items.forEach((entry, idx) => {
        if (typeof entry === "string") {
          activeGallerySlides.push({ kind: "image", src: entry });
        } else if (entry && entry.src) {
          activeGallerySlides.push({
            kind: entry.kind || "image",
            src: entry.src,
            poster: entry.poster || (idx === 0 ? item.thumb || "" : "")
          });
        }
      });
    } else if (m && (m.type === "video" || m.type === "gif" || m.type === "multi-video") && m.src) {
      activeGallerySlides.push({ kind: m.type === "gif" ? "gif" : "video", src: m.src, poster: item.thumb || "" });
      if (Array.isArray(m.slides)) {
        m.slides.forEach((s) => activeGallerySlides.push({ kind: "image", src: s }));
      }
    } else if (m && m.type === "gallery" && Array.isArray(m.slides) && m.slides.length) {
      m.slides.forEach((s) => activeGallerySlides.push({ kind: "image", src: s }));
    } else if (item.thumb) {
      activeGallerySlides.push({ kind: "image", src: item.thumb });
    }

    if (activeGallerySlides.length > 0) {
      renderDetailSlide();
    } else {
      stopDetailVideo();
      detailImg.hidden = true;
      detailGalleryBar.hidden = true;
      detailFallback.hidden = false;
      detailFallback.textContent = item.title;
    }

    detailSwatches.innerHTML = "";
    (item.palette || FALLBACK_PALETTE).forEach((hex) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "swatch-chip";
      chip.innerHTML = `<span class="swatch-chip-fill" style="background:${hex}"></span><span class="swatch-chip-hex">${hex}</span>`;
      chip.addEventListener("click", () => copyText(hex, `Copied ${hex}`));
      detailSwatches.appendChild(chip);
    });

    detailTags.textContent = (item.tags || []).map((t) => `#${t}`).join("  ");
    detailXLink.href = item.url || "#";
    detailXLink.hidden = !item.url;
    if (detailRepoLink) {
      if (item.repo) {
        detailRepoLink.href = item.repo;
        detailRepoLink.hidden = false;
      } else {
        detailRepoLink.hidden = true;
      }
    }
    if (item.external) {
      detailExtLink.href = item.external;
      detailExtLink.hidden = false;
    } else {
      detailExtLink.hidden = true;
    }
    deleteItemBtn.hidden = !serverOnline;

    openModal(detailModal);
  }

  // Bounded LRU video decoder pool so huge vaults never exhaust browser video memory
  function releaseCardVideo(vid) {
    if (!vid) return;
    vid.pause();
    if (vid.hasAttribute("src")) {
      vid.removeAttribute("src");
      vid.load();
    }
    vid.classList.remove("is-playing");
    activeVideoPool.delete(vid);
  }

  function releaseAllCardVideos() {
    for (const vid of [...activeVideoPool]) releaseCardVideo(vid);
  }

  function activateCardVideo(vid) {
    if (!vid || !vid.dataset.src) return;
    if (!vid.getAttribute("src")) vid.src = vid.dataset.src;
    activeVideoPool.delete(vid);
    activeVideoPool.add(vid);
    while (activeVideoPool.size > MAX_ACTIVE_VIDEOS) {
      const oldest = activeVideoPool.values().next().value;
      if (!oldest || oldest === vid) break;
      releaseCardVideo(oldest);
    }
    vid.classList.add("is-playing");
    vid.play().catch(() => {});
  }

  function deactivateCardVideo(vid) {
    if (!vid) return;
    vid.pause();
    vid.classList.remove("is-playing");
    if (activeVideoPool.size > MAX_ACTIVE_VIDEOS) {
      releaseCardVideo(vid);
    }
  }

  // Viewport IntersectionObserver for smooth Autoplay mode (auto-pauses & recycles offscreen clips)
  const autoplayObserver = new IntersectionObserver(
    (entries) => {
      if (filters.motion !== "auto") return;
      entries.forEach((entry) => {
        const vid = entry.target;
        if (entry.isIntersecting) {
          activateCardVideo(vid);
        } else {
          releaseCardVideo(vid);
        }
      });
    },
    { rootMargin: "120px 0px", threshold: 0.15 }
  );

  // Incremental rendering sentinel observer so 1,000+ item vaults stay 60fps
  const loadMoreObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        appendNextBatch();
      }
    },
    { rootMargin: "420px 0px" }
  );

  function syncCardAutoplayMode() {
    const videos = grid.querySelectorAll(".thumb-video");
    autoplayObserver.disconnect();
    videos.forEach((vid) => {
      if (filters.motion === "auto") {
        autoplayObserver.observe(vid);
      } else {
        releaseCardVideo(vid);
      }
    });
  }

  function createCardElement(item) {
    const card = document.createElement("article");
    card.className = "vault-card";

    const thumbBtn = document.createElement("button");
    thumbBtn.type = "button";
    thumbBtn.className = "thumb-btn";
    thumbBtn.setAttribute("aria-label", `Inspect ${item.title}`);

    const m = item.media;
    const primaryMotionItem =
      m && Array.isArray(m.items)
        ? m.items.find((x) => x && (x.kind === "video" || x.kind === "gif") && x.src)
        : m && (m.type === "video" || m.type === "gif" || m.type === "multi-video") && m.src
          ? { kind: m.type === "gif" ? "gif" : "video", src: m.src }
          : null;
    const hasMotion = Boolean(primaryMotionItem);

    if (item.thumb) {
      const img = document.createElement("img");
      img.src = item.thumb;
      img.alt = item.title;
      img.loading = "lazy";
      img.decoding = "async";
      thumbBtn.appendChild(img);
    } else {
      const div = document.createElement("div");
      div.className = "procedural-thumb";
      div.textContent = item.title;
      thumbBtn.appendChild(div);
    }

    if (hasMotion) {
      const vid = document.createElement("video");
      vid.className = "thumb-video";
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = "none";
      vid.dataset.src = primaryMotionItem.src;
      if (item.thumb) vid.poster = item.thumb;
      thumbBtn.appendChild(vid);

      card.addEventListener("pointerenter", () => activateCardVideo(vid));
      card.addEventListener("pointerleave", () => {
        if (filters.motion === "auto") return;
        deactivateCardVideo(vid);
      });
    }
    thumbBtn.addEventListener("click", () => openDetail(item));

    const body = document.createElement("div");
    body.className = "card-body";

    const top = document.createElement("div");
    top.className = "card-top";
    const h3 = document.createElement("h3");
    h3.className = "card-title";
    h3.textContent = item.title;
    h3.addEventListener("click", () => openDetail(item));
    const handle = document.createElement("span");
    handle.className = "card-handle";
    handle.textContent = item.handle;
    top.append(h3, handle);

    const note = document.createElement("p");
    note.className = "card-note";
    note.textContent = item.note;

    const strip = document.createElement("div");
    strip.className = "palette-strip";
    renderSwatches(strip, item.palette);

    const footer = document.createElement("div");
    footer.className = "card-footer";
    const leftMeta = document.createElement("div");
    leftMeta.style.display = "flex";
    leftMeta.style.alignItems = "center";
    leftMeta.style.gap = "0.55rem";

    const xA = document.createElement("a");
    xA.href = item.url || "#";
    xA.target = "_blank";
    xA.rel = "noopener noreferrer";
    xA.textContent = item.external && !item.repo ? "X / Site" : "X post";
    leftMeta.appendChild(xA);

    if (item.repo) {
      const repoA = document.createElement("a");
      repoA.className = "card-repo-link";
      repoA.href = item.repo;
      repoA.target = "_blank";
      repoA.rel = "noopener noreferrer";
      repoA.textContent = "Repo ↗";
      repoA.title = item.repo;
      leftMeta.appendChild(repoA);
    }

    if (m && Array.isArray(m.items) && m.items.length > 1) {
      const vCount = m.items.filter((x) => x.kind === "video" || x.kind === "gif").length;
      const kind = document.createElement("span");
      kind.className = "card-media-kind";
      kind.textContent = vCount > 1 ? `${vCount} clips · ${m.items.length} media` : vCount === 1 ? `Video + ${m.items.length - 1} imgs` : `${m.items.length} slides`;
      leftMeta.appendChild(kind);
    } else if (hasMotion) {
      const kind = document.createElement("span");
      kind.className = "card-media-kind";
      kind.textContent = primaryMotionItem.kind === "gif" ? "GIF" : "Video";
      leftMeta.appendChild(kind);
    } else if (m && m.type === "gallery" && Array.isArray(m.slides)) {
      const kind = document.createElement("span");
      kind.className = "card-media-kind";
      kind.textContent = `${m.slides.length} slides`;
      leftMeta.appendChild(kind);
    }

    const aiBtn = document.createElement("button");
    aiBtn.type = "button";
    aiBtn.className = "text-action";
    aiBtn.textContent = "Copy AI ref";
    aiBtn.addEventListener("click", () => copyText(buildAiRefSnippet(item), "Copied AI prompt reference"));

    footer.append(leftMeta, aiBtn);
    body.append(top, note, strip, footer);
    card.append(thumbBtn, body);
    return card;
  }

  function appendNextBatch() {
    const oldSentinel = grid.querySelector(".load-more-sentinel");
    if (oldSentinel) {
      loadMoreObserver.unobserve(oldSentinel);
      oldSentinel.remove();
    }
    if (renderedCount >= filteredList.length) return;

    const nextEnd = Math.min(renderedCount + PAGE_SIZE, filteredList.length);
    const frag = document.createDocumentFragment();
    const newVideos = [];
    for (let i = renderedCount; i < nextEnd; i++) {
      const card = createCardElement(filteredList[i]);
      const vid = card.querySelector(".thumb-video");
      if (vid) newVideos.push(vid);
      frag.appendChild(card);
    }
    renderedCount = nextEnd;
    grid.appendChild(frag);

    if (filters.motion === "auto") {
      newVideos.forEach((vid) => autoplayObserver.observe(vid));
    }

    if (renderedCount < filteredList.length) {
      const sentinel = document.createElement("div");
      sentinel.className = "load-more-sentinel";
      const remain = filteredList.length - renderedCount;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      btn.textContent = `Showing ${renderedCount} of ${filteredList.length} · Load more (${Math.min(PAGE_SIZE, remain)})`;
      btn.addEventListener("click", () => appendNextBatch());
      sentinel.appendChild(btn);
      grid.appendChild(sentinel);
      loadMoreObserver.observe(sentinel);
    }
  }

  function renderGrid() {
    const q = filters.query.trim().toLowerCase();
    filteredList = items.filter((item) => {
      if (filters.cat !== "all" && item.category !== filters.cat) return false;
      if (filters.tone !== "all" && item.tone !== filters.tone) return false;
      if (filters.tag !== "all" && !(item.tags || []).includes(filters.tag)) return false;
      if (q) {
        if (!item._hay) indexItemSearch(item);
        if (!item._hay.includes(q)) return false;
      }
      return true;
    });

    countLabel.textContent = filteredList.length === items.length ? `${items.length} items` : `${filteredList.length} / ${items.length} items`;
    grid.classList.toggle("is-list", filters.view === "list");
    releaseAllCardVideos();
    autoplayObserver.disconnect();
    loadMoreObserver.disconnect();
    grid.innerHTML = "";
    renderedCount = 0;

    if (!filteredList.length) {
      const empty = document.createElement("div");
      empty.className = "glass-surface empty-state";
      empty.textContent = "No inspirations match these filters. Try clearing your search or tone filter.";
      grid.appendChild(empty);
      return;
    }

    appendNextBatch();
  }

  // Client-side palette extraction for newly pasted/uploaded images in Quick Add modal
  function extractPaletteClient(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = 48;
        c.height = 48;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 48, 48);
        const data = ctx.getImageData(0, 0, 48, 48).data;
        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const r = Math.round(data[i] / 24) * 24;
          const g = Math.round(data[i + 1] / 24) * 24;
          const b = Math.round(data[i + 2] / 24) * 24;
          const key = `${r},${g},${b}`;
          const prev = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
          prev.r += data[i];
          prev.g += data[i + 1];
          prev.b += data[i + 2];
          prev.n++;
          buckets.set(key, prev);
        }
        const sorted = [...buckets.values()]
          .map((v) => [v.r / v.n, v.g / v.n, v.b / v.n, v.n])
          .sort((a, b) => b[3] - a[3]);
        const picked = [];
        for (const minD of [48, 22, 0]) {
          for (const col of sorted) {
            if (picked.length === 5) break;
            if (picked.every((p) => Math.hypot(p[0] - col[0], p[1] - col[1], p[2] - col[2]) > minD)) {
              picked.push(col);
            }
          }
        }
        const hexes = picked.map((v) => "#" + [v[0], v[1], v[2]].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase());
        while (hexes.length < 5) hexes.push(FALLBACK_PALETTE[hexes.length]);
        resolve(hexes);
      };
      img.onerror = () => resolve([...FALLBACK_PALETTE]);
      img.src = dataUrl;
    });
  }

  async function attachImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = async () => {
      uploadedImageDataUrl = reader.result;
      pastePreview.src = uploadedImageDataUrl;
      pastePreview.hidden = false;
      pastePrompt.hidden = true;
      uploadedPalette = await extractPaletteClient(uploadedImageDataUrl);
      renderSwatches(addPalettePreview, uploadedPalette);
    };
    reader.readAsDataURL(file);
  }

  // Auto-fill @handle when user pastes an X URL
  fUrl.addEventListener("input", () => {
    const m = fUrl.value.match(/x\.com\/([^/]+)\/status/i);
    if (m && !fHandle.value) fHandle.value = `@${m[1]}`;
  });

  pasteZone.addEventListener("click", () => fImageInput.click());
  fImageInput.addEventListener("change", () => {
    if (fImageInput.files?.[0]) attachImageFile(fImageInput.files[0]);
  });
  pasteZone.addEventListener("dragover", (e) => e.preventDefault());
  pasteZone.addEventListener("drop", (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files?.[0]) attachImageFile(e.dataTransfer.files[0]);
  });

  // Global Ctrl+V screenshot paste while Add modal is open
  window.addEventListener("paste", (e) => {
    if (addModal.hidden) return;
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      const imgFile = [...files].find((f) => f.type.startsWith("image/"));
      if (imgFile) {
        attachImageFile(imgFile);
        showToast("Screenshot attached from clipboard");
      }
    }
  });

  function buildDraftEntry() {
    const handle = fHandle.value.trim() || "@web";
    const tags = fTags.value
      .split(/[,，\s]+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    return {
      title: fTitle.value.trim(),
      author: handle.replace(/^@/, ""),
      handle,
      url: fUrl.value.trim(),
      repo: fRepo ? fRepo.value.trim() : "",
      external: fExternal.value.trim(),
      category: fCategory.value,
      tone: fTone.value,
      tags: tags.length ? tags : [fCategory.value],
      palette: uploadedPalette,
      note: fNote.value.trim(),
      implementation_notes: fImpl.value.trim(),
      anatomy: {
        curator_highlight: (fHighlight?.value || "").trim() || fNote.value.trim(),
        layout: "",
        palette_mood: "",
        material: "",
        motion: "",
        borrow_when: "",
        avoid_cloning: "Adapt the borrowed visual principle to the target project without copying original branding or full composition."
      },
      imageDataUrl: uploadedImageDataUrl
    };
  }

  addForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = buildDraftEntry();

    if (!serverOnline) {
      const { imageDataUrl, ...clean } = payload;
      await copyText(JSON.stringify(clean, null, 2), "Offline mode: copied JSON entry for AI/catalog.json");
      return;
    }

    saveItemBtn.disabled = true;
    try {
      const res = await fetch("/api/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.ok && data.item) {
        items.unshift(indexItemSearch(data.item));
        rebuildTagOptions();
        renderGrid();
        addForm.reset();
        uploadedImageDataUrl = "";
        pastePreview.hidden = true;
        pastePrompt.hidden = false;
        addPalettePreview.innerHTML = "";
        closeModals();
        showToast(`Saved "${data.item.title}" to catalog.json`);
      } else if (data.duplicate) {
        showToast("This URL is already in your Design Vault");
      } else {
        showToast(data.error || "Save failed");
      }
    } catch {
      showToast("Could not reach local vault server");
    } finally {
      saveItemBtn.disabled = false;
    }
  });

  copyJsonEntryBtn.addEventListener("click", () => {
    const { imageDataUrl, ...clean } = buildDraftEntry();
    copyText(JSON.stringify(clean, null, 2), "Copied JSON entry");
  });

  deleteItemBtn.addEventListener("click", async () => {
    if (!activeDetailItem || !serverOnline) return;
    const id = activeDetailItem.id;
    try {
      const res = await fetch("/api/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.ok) {
        items = items.filter((x) => x.id !== id);
        rebuildTagOptions();
        renderGrid();
        closeModals();
        showToast("Removed from Design Vault");
      }
    } catch {
      showToast("Delete failed");
    }
  });

  // Event wiring (debounced search so 1,000+ items stay responsive)
  let searchTimer = null;
  searchInput.addEventListener("input", () => {
    filters.query = searchInput.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => renderGrid(), 140);
  });

  catControl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    filters.cat = btn.dataset.cat;
    catControl.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderGrid();
  });

  toneControl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tone]");
    if (!btn) return;
    filters.tone = btn.dataset.tone;
    toneControl.querySelectorAll(".tone-dot").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderGrid();
  });

  tagSelect.addEventListener("change", () => {
    filters.tag = tagSelect.value;
    renderGrid();
  });

  motionModeControl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-motion]");
    if (!btn) return;
    filters.motion = btn.dataset.motion;
    motionModeControl.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    syncCardAutoplayMode();
  });

  // Lightbox motion study controls (play/pause, scrub, 0.25x / 0.5x / 1x speed, gallery prev/next)
  detailPlayToggle.addEventListener("click", () => {
    if (detailVideo.paused) {
      detailVideo.play().catch(() => {});
      detailPlayToggle.textContent = "Pause";
    } else {
      detailVideo.pause();
      detailPlayToggle.textContent = "Play";
    }
  });

  detailVideo.addEventListener("timeupdate", () => {
    if (!detailVideo.duration || Number.isNaN(detailVideo.duration)) return;
    detailScrubber.value = String(Math.round((detailVideo.currentTime / detailVideo.duration) * 1000));
    detailTimeReadout.textContent = `${detailVideo.currentTime.toFixed(1)}s`;
  });

  detailScrubber.addEventListener("input", () => {
    if (!detailVideo.duration || Number.isNaN(detailVideo.duration)) return;
    detailVideo.currentTime = (Number(detailScrubber.value) / 1000) * detailVideo.duration;
  });

  detailSpeedControl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-speed]");
    if (!btn) return;
    detailVideo.playbackRate = Number(btn.dataset.speed);
    detailSpeedControl.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
  });

  galleryPrevBtn.addEventListener("click", () => {
    if (activeGallerySlides.length < 2) return;
    activeSlideIdx = (activeSlideIdx - 1 + activeGallerySlides.length) % activeGallerySlides.length;
    renderDetailSlide();
  });

  galleryNextBtn.addEventListener("click", () => {
    if (activeGallerySlides.length < 2) return;
    activeSlideIdx = (activeSlideIdx + 1) % activeGallerySlides.length;
    renderDetailSlide();
  });

  viewModeControl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-view]");
    if (!btn) return;
    filters.view = btn.dataset.view;
    viewModeControl.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderGrid();
  });

  openAddBtn.addEventListener("click", () => {
    addModeHint.textContent = serverOnline
      ? "Local server connected: saves directly to data/catalog.json, assets/thumbs, and data/index.md."
      : "Offline file mode: start scripts/start-vault.ps1 for 1-click disk save, or copy JSON for AI.";
    saveItemBtn.textContent = serverOnline ? "Save to local Vault" : "Copy JSON entry";
    openModal(addModal);
    fUrl.focus();
  });

  openGuideBtn.addEventListener("click", () => openModal(guideModal));
  backdrop.addEventListener("click", closeModals);
  document.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", closeModals));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModals();
  });

  copyCssVarsBtn.addEventListener("click", () => {
    if (!activeDetailItem) return;
    const css = `:root {\n${(activeDetailItem.palette || FALLBACK_PALETTE).map((h, i) => `  --palette-${i + 1}: ${h};`).join("\n")}\n}`;
    copyText(css, "Copied CSS variables");
  });

  anatomyDimControl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-dim]");
    if (!btn) return;
    activeDetailDim = btn.dataset.dim;
    anatomyDimControl.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderDetailAnatomy();
  });

  copyAiRefBtn.addEventListener("click", () => {
    if (!activeDetailItem) return;
    const msg =
      activeDetailDim === "all"
        ? "Copied remix reference for AI"
        : `Copied ${DIM_META[activeDetailDim].label} reference for AI`;
    copyText(buildAiRefSnippet(activeDetailItem, activeDetailDim), msg);
  });

  copyBookmarkletBtn.addEventListener("click", () => copyText(BOOKMARKLET_SRC, "Copied Bookmarklet code"));
  copyEgoCmdBtn.addEventListener("click", () => copyText(document.getElementById("egoSyncCmd").textContent, "Copied Ego Lite sync command"));
  copyAiPromptBtn.addEventListener("click", () => copyText(document.getElementById("aiUsagePrompt").textContent, "Copied AI lookup instruction"));

  rebuildTagOptions();
  renderGrid();
  checkLocalServer();
})();
