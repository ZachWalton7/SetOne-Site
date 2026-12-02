/* ==========================================================================
   SetOne — landing page behavior
   No analytics. No third-party scripts. Just the waitlist and the badge swap.
   ========================================================================== */

// ── Launch switch ─────────────────────────────────────────────────────────
// Pre-launch: null → show the waitlist.
// Launch day: paste the App Store URL → the hero CTA swaps to Apple's badge.
// FLIPPED Dec 2, 2026 — SetOne 1.0 is live.
const APP_STORE_URL = "https://apps.apple.com/app/id6791356071";

// ── Waitlist backend (Supabase, insert-only under RLS) ────────────────────
const SUPABASE_URL = "https://pcupaezqkvgetnuwrtcw.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_9qztrf-FJOtSv9DBNbMQAA_ZqSpZi8N";

async function joinWaitlist(email) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/waitlist`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ email }),
  });
  // 201 = joined; 409 = already on the list (treat as success).
  return res.status === 201 || res.status === 409;
}

// ── Copy (in voice) ───────────────────────────────────────────────────────
const MSG = {
  invalid: "That doesn't look like an email. Check it.",
  loading: "Adding you…",
  success: "You're on the list. The story, the date, the link. Then we stop.",
  error: "Didn't go through. Try again in a minute.",
};

// Reasonable email check. RFC-perfect isn't the point; catching typos is.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setStatus(el, text, kind) {
  el.textContent = text;
  el.classList.remove("is-error", "is-success");
  if (kind) el.classList.add(`is-${kind}`);
}

function wireForm(form) {
  if (!form) return;
  const input = form.querySelector('input[type="email"]');
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector(".waitlist-status");

  // Clear the invalid state as soon as they start fixing it.
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    if (status.classList.contains("is-error")) setStatus(status, "");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = input.value.trim();

    if (!EMAIL_RE.test(email)) {
      input.setAttribute("aria-invalid", "true");
      setStatus(status, MSG.invalid, "error");
      input.focus();
      return;
    }

    button.disabled = true;
    button.classList.add("is-loading");
    setStatus(status, MSG.loading);

    let ok = false;
    try {
      ok = await joinWaitlist(email);
    } catch (_) {
      ok = false;
    }

    button.classList.remove("is-loading");

    if (ok) {
      // Success is a terminal state: lock the row, keep it quiet.
      setStatus(status, MSG.success, "success");
      input.value = "";
      input.disabled = true;
      button.disabled = true;
      const label = button.querySelector(".btn-label");
      if (label) label.textContent = "On the list";
    } else {
      button.disabled = false;
      setStatus(status, MSG.error, "error");
    }
  });
}

// ── App Store badge (launch day) ──────────────────────────────────────────
// Apple's official "Download on the App Store" badge asset (App Store
// marketing tools, black/en-US), self-hosted in assets/ per the no-CDN rule.
function appStoreBadgeMarkup(url) {
  return `
    <a href="${url}" aria-label="Download SetOne on the App Store"
       target="_blank" rel="noopener">
      <img class="appstore-badge" src="assets/appstore-badge.svg"
           alt="Download on the App Store" width="250" height="83" />
    </a>`;
}

function applyLaunchState() {
  if (!APP_STORE_URL) return; // pre-launch: waitlist stays.

  const heroCta = document.querySelector(".hero-cta");
  const badgeSlot = document.getElementById("appstore-cta");
  if (heroCta) heroCta.classList.add("is-launched");
  if (badgeSlot) {
    badgeSlot.innerHTML = appStoreBadgeMarkup(APP_STORE_URL);
    badgeSlot.hidden = false;
  }

  // Turn the closing-section form into a badge link too.
  const closing = document.getElementById("waitlist-form-2");
  if (closing) {
    const wrapper = document.createElement("div");
    wrapper.className = "appstore-cta";
    wrapper.innerHTML = appStoreBadgeMarkup(APP_STORE_URL);
    closing.replaceWith(wrapper);
  }
}

// ── Init ──────────────────────────────────────────────────────────────────
document.querySelectorAll(".waitlist").forEach(wireForm);
applyLaunchState();
