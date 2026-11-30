import { completedChapterCount, completedVolumeCount, progressFor } from "./filters.js";
import { escapeHtml } from "./library.js";
import { CONTENT_TYPES } from "./storage.js";

function distribution(title, entries, total) {
  if (!entries.length) return `<p class="muted" style="font-size:10px">Add titles to see your collection breakdown.</p>`;
  return `<div class="distribution">${entries.map(([label, count, color], index) => {
    const percent = total ? Math.round(count / total * 100) : 0;
    return `<div class="distribution-row"><div class="distribution-label"><span class="distribution-dot" style="background:${color || `hsl(${270 - index * 29} 70% 68%)`}"></span>${escapeHtml(label)}<strong>${count}</strong></div><div class="distribution-track"><div class="distribution-fill" style="width:${percent}%;background:${color || `hsl(${270 - index * 29} 70% 68%)`}"></div></div><small>${percent}%</small></div>`;
  }).join("")}</div>`;
}

export function renderStatistics(titles) {
  const total = titles.length;
  const completed = titles.filter((title) => title.status === "Completed").length;
  const chapters = completedChapterCount(titles);
  const volumes = completedVolumeCount(titles);
  const types = CONTENT_TYPES.map((type) => [type, titles.filter((title) => title.type === type).length]);
  const statuses = ["Currently Reading", "Completed", "Plan to Read", "On Hold", "Dropped", "Waiting for Updates", "Re-reading"].map((status) => [status, titles.filter((title) => title.status === status).length]);
  const genreCounts = new Map();
  titles.forEach((title) => (title.genres || []).forEach((genre) => genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1)));
  const genres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  const knownTitles = titles.filter((title) => progressFor(title) !== null);
  const progress = knownTitles.length ? Math.round(knownTitles.reduce((sum, title) => sum + progressFor(title), 0) / knownTitles.length) : null;
  const overallChapters = titles.reduce((sum, title) => sum + (Number(title.chapterTotal) || 0), 0);
  const allProgress = overallChapters ? Math.min(100, Math.round(chapters / overallChapters * 100)) : null;
  return `<div class="page-heading"><div><span class="eyebrow">YOUR READING JOURNEY</span><h1>Statistics</h1><p>A closer look at your personal collection.</p></div></div>
    <div class="stats-grid"><div class="stat-card"><div class="stat-icon">▦</div><div class="stat-copy"><strong>${total}</strong><span>Total titles collected</span></div></div><div class="stat-card"><div class="stat-icon green">✓</div><div class="stat-copy"><strong>${completed}</strong><span>Completed titles</span></div></div><div class="stat-card"><div class="stat-icon blue">▤</div><div class="stat-copy"><strong>${chapters.toLocaleString()}</strong><span>Chapters read</span></div></div><div class="stat-card"><div class="stat-icon orange">▧</div><div class="stat-copy"><strong>${volumes.toLocaleString()}</strong><span>Volumes read</span></div></div></div>
    <div class="stats-panels"><section class="stats-panel"><div class="section-heading"><div><h2>By content type</h2><p>How your shelves are arranged</p></div></div>${distribution("Content type", types.filter(([, count]) => count > 0), total)}</section>
    <section class="stats-panel"><div class="section-heading"><div><h2>Reading status</h2><p>Where your stories stand</p></div></div>${distribution("Status", statuses.filter(([, count]) => count > 0), total)}</section>
    <section class="stats-panel"><div class="section-heading"><div><h2>Favorite genres</h2><p>Genres you collect most</p></div></div>${distribution("Genres", genres, genres.reduce((sum, [, count]) => sum + count, 0))}</section>
    <section class="stats-panel"><div class="section-heading"><div><h2>Reading progress overview</h2><p>Based on titles with known chapter totals</p></div></div><div class="progress-overview"><div><span>Average title progress</span><strong>${progress === null ? "—" : `${progress}%`}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${progress || 0}%"></div></div><div><span>Overall chapters read</span><strong>${allProgress === null ? "—" : `${allProgress}%`}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${allProgress || 0}%"></div></div><small>${knownTitles.length} of ${total} titles have known chapter totals.</small></div></section></div>`;
}
