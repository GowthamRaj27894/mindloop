document.addEventListener("DOMContentLoaded", () => {
  initScrollReveal();
  initMasonryScrub();
  initMissionWordReveal();
  initCtaHls();
  initSubscribeForm();
});

/* --------------------------------------------------------------------
   Generic scroll-in reveal: mirrors the React "fadeUp" helper.
   Adds .is-visible to any [data-reveal] element once it scrolls into
   view, then stops observing it (matches viewport: { once: true }).
   -------------------------------------------------------------------- */
function initScrollReveal() {
  // Exclude masonry items — they use the scrub system instead
  const targets = document.querySelectorAll("[data-reveal]:not(.masonry__item)");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -100px 0px", threshold: 0.05 },
  );

  targets.forEach((el) => observer.observe(el));
}

/* --------------------------------------------------------------------
   Masonry scrub: scroll-linked enter/exit animations.
   Each .masonry__item gets its transforms driven by its position
   relative to the viewport — fading in from below and fading out above.
   -------------------------------------------------------------------- */
function initMasonryScrub() {
  const items = document.querySelectorAll(".masonry__item");
  if (!items.length) return;

  // Tag items so CSS initial state kicks in
  items.forEach((el) => {
    el.setAttribute("data-scrub", "");
    // Remove data-reveal so one-shot system ignores them
    el.removeAttribute("data-reveal");
  });

  const vh = () => window.innerHeight;

  // Easing: cubic ease-out for smooth deceleration
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function update() {
    const viewH = vh();
    // Enter zone: from bottom of viewport to center
    const enterStart = viewH * 1.05;  // item top enters below viewport
    const enterEnd = viewH * 0.45;    // fully visible around mid-viewport
    // Exit zone: from center to above viewport
    const exitStart = viewH * 0.15;   // start fading near top
    const exitEnd = -viewH * 0.1;     // fully gone above viewport

    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const itemCenter = rect.top + rect.height * 0.5;

      let opacity, translateY, scale, rotate;

      if (itemCenter > enterStart) {
        // Completely below viewport — hidden
        opacity = 0;
        translateY = 80;
        scale = 0.92;
        rotate = parseFloat(getComputedStyle(el).getPropertyValue("--scrub-rotate")) || 1.5;
      } else if (itemCenter > enterEnd) {
        // Entering — scrub in
        const raw = 1 - (itemCenter - enterEnd) / (enterStart - enterEnd);
        const t = easeOutCubic(clamp(raw, 0, 1));
        opacity = t;
        translateY = 80 * (1 - t);
        scale = 0.92 + 0.08 * t;
        const baseRotate = parseFloat(getComputedStyle(el).getPropertyValue("--scrub-rotate")) || 1.5;
        rotate = baseRotate * (1 - t);
      } else if (itemCenter > exitStart) {
        // Fully visible — resting state
        opacity = 1;
        translateY = 0;
        scale = 1;
        rotate = 0;
      } else if (itemCenter > exitEnd) {
        // Exiting — scrub out
        const raw = 1 - (itemCenter - exitEnd) / (exitStart - exitEnd);
        const t = easeOutCubic(clamp(raw, 0, 1));
        opacity = 1 - t * 0.7;
        translateY = -40 * t;
        scale = 1 - 0.06 * t;
        rotate = 0;
      } else {
        // Completely above viewport — hidden
        opacity = 0.3;
        translateY = -40;
        scale = 0.94;
        rotate = 0;
      }

      el.style.opacity = opacity;
      el.style.transform =
        `translateY(${translateY}px) scale(${scale}) rotate(${rotate}deg)`;
    });
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  // Initial pass
  update();
}

/* --------------------------------------------------------------------
   Mission section: scroll-driven word-by-word reveal.
   Splits both paragraphs into <span class="word"> elements, assigns
   each one a [start, end] slice of the section's scroll progress, and
   fades its opacity from 0.15 -> 1 as the section moves through the
   middle of the viewport.
   -------------------------------------------------------------------- */
const MISSION_PARAGRAPH_1 =
  "We're building a space where curiosity meets clarity — where readers find depth, writers find reach, and every newsletter becomes a conversation worth having.";

const MISSION_PARAGRAPH_2 =
  "A platform where content, community, and insight flow together — with less noise, less friction, and more meaning for everyone involved.";

const MISSION_HIGHLIGHTS = new Set(["curiosity", "meets", "clarity"]);

function stripWord(word) {
  return word.toLowerCase().replace(/[^a-z]/g, "");
}

function buildWordSpans(container, text, startIndex, totalWords) {
  const words = text.split(" ");
  const frag = document.createDocumentFragment();

  words.forEach((word, i) => {
    const span = document.createElement("span");
    span.className = "word" + (MISSION_HIGHLIGHTS.has(stripWord(word)) ? " word--highlight" : "");
    span.textContent = word + " ";

    const globalIndex = startIndex + i;
    span.dataset.start = globalIndex / totalWords;
    span.dataset.end = (globalIndex + 1) / totalWords;

    frag.appendChild(span);
  });

  container.appendChild(frag);
  return words.length;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function initMissionWordReveal() {
  const section = document.querySelector(".mission");
  const p1 = document.getElementById("mission-p1");
  const p2 = document.getElementById("mission-p2");
  if (!section || !p1 || !p2) return;

  const words1Count = MISSION_PARAGRAPH_1.split(" ").length;
  const words2Count = MISSION_PARAGRAPH_2.split(" ").length;
  const totalWords = words1Count + words2Count;

  buildWordSpans(p1, MISSION_PARAGRAPH_1, 0, totalWords);
  buildWordSpans(p2, MISSION_PARAGRAPH_2, words1Count, totalWords);

  const wordEls = section.querySelectorAll(".word");

  function update() {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;

    // Matches framer-motion's useScroll offset: ["start 0.85", "end 0.35"]
    const startTrigger = vh * 0.85; // progress = 0 when rect.top reaches this line
    const endTrigger = vh * 0.35; // progress = 1 when rect.bottom reaches this line
    const denom = startTrigger - endTrigger + rect.height;

    const progress = clamp((startTrigger - rect.top) / denom, 0, 1);

    wordEls.forEach((el) => {
      const start = parseFloat(el.dataset.start);
      const end = parseFloat(el.dataset.end);
      let opacity;
      if (progress <= start) opacity = 0.15;
      else if (progress >= end) opacity = 1;
      else opacity = 0.15 + ((progress - start) / (end - start)) * 0.85;
      el.style.opacity = opacity;
    });
  }

  let ticking = false;
  function onScrollOrResize() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScrollOrResize, { passive: true });
  window.addEventListener("resize", onScrollOrResize);
  update();
}

/* --------------------------------------------------------------------
   CTA background video: HLS via hls.js, with native fallback for Safari.
   -------------------------------------------------------------------- */
const CTA_HLS_URL =
  "https://stream.mux.com/8wrHPCX2dC3msyYU9ObwqNdm00u3ViXvOSHUMRYSEe5Q.m3u8";

function initCtaHls() {
  const video = document.getElementById("cta-video");
  if (!video) return;

  if (window.Hls && window.Hls.isSupported()) {
    const hls = new window.Hls();
    hls.loadSource(CTA_HLS_URL);
    hls.attachMedia(video);
  } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = CTA_HLS_URL;
  }
}

/* --------------------------------------------------------------------
   Subscribe form (Hero): presentational only — wire this up to your
   real subscribe endpoint.
   -------------------------------------------------------------------- */
function initSubscribeForm() {
  const form = document.getElementById("subscribe-form");
  const emailInput = document.getElementById("subscribe-email");
  const submitBtn = document.getElementById("subscribe-button");
  if (!form || !emailInput || !submitBtn) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!emailInput.value.trim()) return;

    submitBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg><span>SUBSCRIBED</span>';
    submitBtn.style.gap = "0.375rem";
    submitBtn.disabled = true;
  });
}
