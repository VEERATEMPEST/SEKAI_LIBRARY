import { completedChapterCount, completedVolumeCount, progressFor } from "./filters.js";
import { escapeHtml, imageMarkup } from "./library.js";

function miniCards(titles) {
  if (!titles.length) return `<div class="muted" style="font-size:10px;padding:12px 0">Titles added to your collection will appear here.</div>`;
  return `<div class="mini-grid">${titles.map((title) => `<article class="mini-card" data-action="open-title" data-id="${escapeHtml(title.id)}" tabindex="0" role="button" aria-label="View ${escapeHtml(title.title)}"><div class="mini-cover">${imageMarkup(title)}</div><h3>${escapeHtml(title.title)}</h3><p>${escapeHtml(title.type)}</p></article>`).join("")}</div>`;
}

function readingItems(titles) {
  if (!titles.length) return `<div class="muted" style="font-size:10px;padding:8px 0">Nothing in progress right now.</div>`;
  return titles.slice(0, 4).map((title) => {
    const progress = progressFor(title);
    return `<div class="continue-item" data-action="open-title" data-id="${escapeHtml(title.id)}" tabindex="0" role="button">
      ${imageMarkup(title, "continue-cover")}<div class="continue-copy"><strong>${escapeHtml(title.title)}</strong><small>Chapter ${Number(title.chapterCurrent) || 0}${title.chapterTotal ? ` of ${title.chapterTotal}` : ""}</small>${progress === null ? "" : `<div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>`}</div><span class="progress-percent">${progress === null ? "—" : `${progress}%`}</span>
    </div>`;
  }).join("");
}

export function renderDashboard(titles) {
  const mangaTypes = ["Anime", "Manga", "Manhwa", "Manhua", "Webtoon"];
  const stats = [
    ["▦", titles.length, "Total collection", ""],
    ["A", titles.filter((title) => mangaTypes.includes(title.type)).length, "Anime & comics", "pink"],
    ["N", titles.filter((title) => ["Novel", "Light Novel"].includes(title.type)).length, "Novels", "blue"],
    ["◷", titles.filter((title) => ["Currently Reading", "Re-reading", "Watching"].includes(title.status)).length, "In progress", "orange"],
    ["✓", titles.filter((title) => title.status === "Completed").length, "Completed", "green"],
    ["✦", titles.filter((title) => ["Plan to Read", "Plan to Watch"].includes(title.status)).length, "Plan to read / watch", ""],
    ["Ⅱ", titles.filter((title) => title.status === "On Hold").length, "On hold", "orange"],
    ["♥", titles.filter((title) => title.favorite).length, "Favorites", "pink"]
  ];
  const added = [...titles].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, 6);
  const updated = [...titles].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")).slice(0, 6);
  const favorites = titles.filter((title) => title.favorite).slice(0, 6);
  const recentlyViewed = [...titles].filter((title) => title.lastViewedAt).sort((a, b) => b.lastViewedAt.localeCompare(a.lastViewedAt)).slice(0, 6);
  const reading = titles.filter((title) => title.status === "Currently Reading" || title.status === "Re-reading");
  const totalKnownChapters = titles.reduce((sum, title) => sum + (Number(title.chapterTotal) || 0), 0);
  const totalReadChapters = completedChapterCount(titles);
  const overallProgress = totalKnownChapters ? Math.min(100, Math.round(totalReadChapters / totalKnownChapters * 100)) : null;

  return `<section class="welcome-banner"><div class="welcome-copy"><span class="eyebrow">YOUR STORY, YOUR SHELF</span><h1>Welcome back, <em>reader.</em></h1><p>Your next adventure is only a page away.</p><div class="banner-actions"><button class="button button-primary" data-action="add-title">＋ Add a title</button><button class="button button-quiet" data-action="random-title">✧ Surprise me</button></div></div><div class="banner-illustration" aria-hidden="true">✦</div></section>
    <div class="stats-grid">${stats.map(([icon, value, label, tone]) => `<div class="stat-card"><div class="stat-icon ${tone}">${icon}</div><div class="stat-copy"><strong>${value}</strong><span>${label}</span></div></div>`).join("")}</div>
    <section class="section-block"><div class="section-heading"><div><h2>Recently added</h2><p>Fresh arrivals on your shelf</p></div><button class="text-link" data-route="library">View library →</button></div>${miniCards(added)}</section>
    <div class="dash-columns section-block">
      <section class="dash-panel"><div class="section-heading"><div><h2>Continue reading</h2><p>Pick up where you left off</p></div><button class="text-link" data-route="status/currently-reading">See all →</button></div>${readingItems(reading)}</section>
      <section class="dash-panel"><div class="section-heading"><div><h2>Reading at a glance</h2><p>Your collection progress</p></div><button class="text-link" data-route="statistics">Details →</button></div>
        <div class="quick-stats"><div class="quick-stat-row"><span>Chapters read</span><strong>${totalReadChapters.toLocaleString()}</strong></div><div class="quick-stat-row"><span>Volumes read</span><strong>${completedVolumeCount(titles).toLocaleString()}</strong></div><div class="quick-stat-row"><span>Overall chapter progress</span><strong>${overallProgress === null ? "—" : `${overallProgress}%`}</strong></div></div>${overallProgress === null ? `<p class="muted" style="font-size:9px;margin:12px 0 0">Add known chapter totals to see your overall progress.</p>` : `<div class="progress-track" style="margin-top:13px"><div class="progress-fill" style="width:${overallProgress}%"></div></div>`}
      </section>
    </div>
    <section class="section-block"><div class="section-heading"><div><h2>Recently updated</h2><p>Progress and details you changed recently</p></div></div>${miniCards(updated)}</section>
    <section class="section-block"><div class="section-heading"><div><h2>Personal favorites</h2><p>Stories close to your heart</p></div><button class="text-link" data-route="favorites">View favorites →</button></div>${miniCards(favorites)}</section>
    ${recentlyViewed.length ? `<section class="section-block"><div class="section-heading"><div><h2>Recently viewed</h2><p>Pick up a title you explored lately</p></div></div>${miniCards(recentlyViewed)}</section>` : ""}`;
}
