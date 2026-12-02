import { BUILT_IN_GENRES, CONTENT_TYPES, IMAGE_GALLERY_TYPES, statusesForType } from "./storage.js";
import { progressFor } from "./filters.js";

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

export function slug(value = "") {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function imageMarkup(title, className = "") {
  if (title.coverData) {
    return `<img class="${escapeHtml(className)}" src="${escapeHtml(title.coverData)}" alt="Cover of ${escapeHtml(title.title)}">`;
  }
  return `<div class="${escapeHtml(className)} cover-fallback"><span class="fallback-mark">✦</span><strong>${escapeHtml(title.title || "Untitled")}</strong><small>${escapeHtml(title.type || "Your library")}</small></div>`;
}

export function renderBookCards(titles, view = "grid") {
  if (!titles.length) {
    return `<div class="empty-state"><div class="empty-art">✦</div><h3>Your shelves are waiting</h3><p>Nothing matches this view yet. Add a title or adjust your search and filters.</p><button class="button button-primary" data-action="add-title">＋ Add your first title</button></div>`;
  }
  if (view === "list") {
    return `<div class="book-list">${titles.map((title) => {
      const progress = progressFor(title);
      return `<article class="list-card" data-action="open-title" data-id="${escapeHtml(title.id)}" tabindex="0" role="button" aria-label="View ${escapeHtml(title.title)}">
        ${imageMarkup(title, "list-cover")}<div class="list-main"><strong>${escapeHtml(title.title)}</strong><small>${escapeHtml(title.type)} · ${(title.genres || []).slice(0, 3).map(escapeHtml).join(", ") || "No genres"} · ${escapeHtml(title.status)}</small></div>
        <div class="list-side"><span class="muted">${progress === null ? `${Number(title.chapterCurrent) || 0} ch.` : `${progress}%`}</span>${progress === null ? "" : `<div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>`}<span class="favorite-nav">${title.favorite ? "♥" : ""}</span></div>
      </article>`;
    }).join("")}</div>`;
  }
  return `<div class="book-grid">${titles.map((title) => {
    const progress = progressFor(title);
    return `<article class="book-card" data-action="open-title" data-id="${escapeHtml(title.id)}" tabindex="0" role="button" aria-label="View ${escapeHtml(title.title)}">
      <div class="book-cover">${imageMarkup(title)}<button class="favorite-button ${title.favorite ? "is-favorite" : ""}" data-action="toggle-favorite" data-id="${escapeHtml(title.id)}" aria-label="${title.favorite ? "Remove from" : "Add to"} favorites" aria-pressed="${Boolean(title.favorite)}">${title.favorite ? "♥" : "♡"}</button><span class="status-badge status-${slug(title.status)}">${escapeHtml(title.status)}</span></div>
      <div class="book-info"><h3 class="book-title" title="${escapeHtml(title.title)}">${escapeHtml(title.title)}</h3><div class="book-meta"><span>${escapeHtml(title.type)}</span><span>${Number(title.rating) ? `★ ${Number(title.rating)}` : ""}</span></div>${progress === null ? "" : `<div class="book-progress"><div class="progress-fill" style="width:${progress}%"></div></div>`}</div>
    </article>`;
  }).join("")}</div>`;
}

function optionList(values, selected) {
  return values.map((value) => `<option value="${escapeHtml(value)}" ${value === selected ? "selected" : ""}>${escapeHtml(value)}</option>`).join("");
}

export function animeImageGallery(images = [], group, removable = false) {
  if (!images.length) {
    const label = group === "characters" ? "character" : "highlight";
    return `<p class="muted anime-image-empty">No ${label} pictures added yet.</p>`;
  }
  const label = group === "characters" ? "Character" : "Highlight";
  return `<div class="anime-image-grid">${images.map((image, index) => `<figure class="anime-image-card">
    <img src="${escapeHtml(image)}" alt="${label} picture ${index + 1}">
    ${removable ? `<button type="button" class="anime-image-remove" data-action="remove-anime-image" data-group="${group}" data-index="${index}" aria-label="Remove ${label.toLocaleLowerCase()} picture ${index + 1}">×</button>` : ""}
  </figure>`).join("")}</div>`;
}

export function titleFormMarkup(title = null, preferences = {}) {
  const editing = Boolean(title);
  const record = title || {
    title: "", alternativeTitle: "", author: "", artist: "", year: "", language: "",
    type: "Manga", genres: [], description: "", chapterTotal: "", chapterCurrent: 0,
    volumeTotal: "", volumeCurrent: 0, status: "Plan to Read", rating: "", favorite: false,
    notes: "", tags: [], review: "", coverData: "", characterImages: [], highlightImages: []
  };
  const genres = [...new Set([...BUILT_IN_GENRES, ...(preferences.customGenres || [])])];
  return `<form id="title-form" data-id="${escapeHtml(record.id || "")}">
    <div class="form-grid">
      <div class="field full"><span class="field-label">Cover image</span><div class="cover-upload">
        <img id="cover-preview" class="cover-preview" src="${record.coverData ? escapeHtml(record.coverData) : ""}" alt="Cover preview" ${record.coverData ? "" : "hidden"}>
        <div><input id="cover-file" type="file" accept="image/jpeg,image/png,image/webp"><div class="field-hint">JPG, PNG, or WebP · up to 8 MB</div></div>
        <button type="button" class="button button-small" id="cover-remove" data-action="remove-cover" ${record.coverData ? "" : "hidden"}>Remove cover</button>
      </div></div>
      <div class="field"><label for="title">Title <span aria-hidden="true">*</span></label><input id="title" name="title" maxlength="160" required value="${escapeHtml(record.title)}" placeholder="The name of your title"></div>
      <div class="field"><label for="alternativeTitle">Alternative title</label><input id="alternativeTitle" name="alternativeTitle" maxlength="160" value="${escapeHtml(record.alternativeTitle || "")}"></div>
      <div class="field full"><p id="duplicate-series-warning" class="field-hint duplicate-warning" role="status" hidden></p></div>
      <div class="field"><label for="author">Author</label><input id="author" name="author" maxlength="120" value="${escapeHtml(record.author || "")}"></div>
      <div class="field"><label for="artist">Artist / Illustrator</label><input id="artist" name="artist" maxlength="120" value="${escapeHtml(record.artist || "")}"></div>
      <div class="field"><label for="year">Release year</label><input id="year" name="year" type="number" min="1" max="${new Date().getFullYear() + 10}" step="1" value="${escapeHtml(record.year || "")}" placeholder="e.g. 2022"></div>
      <div class="field"><label for="language">Original language</label><input id="language" name="language" maxlength="60" value="${escapeHtml(record.language || "")}" placeholder="e.g. English"></div>
      <div class="field"><label for="type">Content type</label><select id="type" name="type">${optionList(CONTENT_TYPES, record.type)}</select></div>
      <div class="field"><label for="status">Status</label><select id="status" name="status">${optionList(statusesForType(record.type), record.status)}</select></div>
      <div class="field full"><span class="field-label">Genres</span><div class="check-list">${genres.map((genre) => `<label class="check-option"><input type="checkbox" name="genres" value="${escapeHtml(genre)}" ${(record.genres || []).includes(genre) ? "checked" : ""}><span>${escapeHtml(genre)}</span></label>`).join("")}</div></div>
      <section id="anime-info" class="field full anime-info" ${IMAGE_GALLERY_TYPES.includes(record.type) ? "" : "hidden"}>
        <span class="field-label">${escapeHtml(record.type)} Info</span>
        <div class="anime-image-group"><div class="anime-image-heading"><span class="field-label">Character pictures</span><label class="button button-small file-button">Add pictures<input id="character-image-files" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label></div><div id="character-image-previews">${animeImageGallery(record.characterImages || [], "characters", true)}</div><div class="field-hint">JPG, PNG, or WebP · up to 8 MB each</div></div>
        <div class="anime-image-group"><div class="anime-image-heading"><span class="field-label">Highlight pictures</span><label class="button button-small file-button">Add pictures<input id="highlight-image-files" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label></div><div id="highlight-image-previews">${animeImageGallery(record.highlightImages || [], "highlights", true)}</div><div class="field-hint">JPG, PNG, or WebP · up to 8 MB each</div></div>
      </section>
      <div class="field full"><label for="description">Description</label><textarea id="description" name="description" maxlength="6000" placeholder="A short synopsis...">${escapeHtml(record.description || "")}</textarea></div>
      <div class="field"><label for="chapterTotal">Total chapters</label><input id="chapterTotal" name="chapterTotal" type="number" min="0" step="1" value="${escapeHtml(record.chapterTotal ?? "")}" placeholder="Unknown"></div>
      <div class="field"><label for="chapterCurrent">Current chapter</label><input id="chapterCurrent" name="chapterCurrent" type="number" min="0" step="1" value="${escapeHtml(record.chapterCurrent ?? 0)}"></div>
      <div class="field"><label for="volumeTotal">Total volumes</label><input id="volumeTotal" name="volumeTotal" type="number" min="0" step="1" value="${escapeHtml(record.volumeTotal ?? "")}" placeholder="Unknown"></div>
      <div class="field"><label for="volumeCurrent">Current volume</label><input id="volumeCurrent" name="volumeCurrent" type="number" min="0" step="1" value="${escapeHtml(record.volumeCurrent ?? 0)}"></div>
      <div class="field"><label for="rating">Rating (1–10)</label><input id="rating" name="rating" type="number" min="1" max="10" step="1" value="${escapeHtml(record.rating || "")}" placeholder="Optional"></div>
      <div class="field"><label for="tags">Custom tags</label><input id="tags" name="tags" maxlength="300" value="${escapeHtml((record.tags || []).join(", "))}" placeholder="Comma-separated"></div>
      <div class="field full"><label class="check-option"><input type="checkbox" name="favorite" ${record.favorite ? "checked" : ""}><span>♥ Add to favorites</span></label></div>
      <div class="field full"><label for="notes">Personal notes</label><textarea id="notes" name="notes" maxlength="5000" placeholder="Your reading notes...">${escapeHtml(record.notes || "")}</textarea></div>
      <div class="field full"><label for="review">Personal review</label><textarea id="review" name="review" maxlength="5000" placeholder="What did you think?">${escapeHtml(record.review || "")}</textarea></div>
    </div>
    <div class="form-actions"><button type="button" class="button button-quiet" data-action="close-modal">Cancel</button><button type="submit" class="button button-primary">${editing ? "Save changes" : "Add to library"}</button></div>
  </form>`;
}

export function detailMarkup(title) {
  const progress = progressFor(title);
  const facts = [
    ["Content type", title.type], ["Status", title.status], ["Author", title.author],
    ["Artist / Illustrator", title.artist], ["Release year", title.year], ["Language", title.language],
    ["Current chapter", `${Number(title.chapterCurrent) || 0}${title.chapterTotal ? ` / ${title.chapterTotal}` : ""}`],
    ["Current volume", `${Number(title.volumeCurrent) || 0}${title.volumeTotal ? ` / ${title.volumeTotal}` : ""}`],
    ["Rating", title.rating ? `${title.rating} / 10` : "Not rated"], ["Date added", formatDate(title.createdAt)],
    ["Last updated", formatDate(title.updatedAt)]
  ];
  return `<div class="detail-layout">
    ${title.coverData ? `<img class="detail-cover" src="${escapeHtml(title.coverData)}" alt="Cover of ${escapeHtml(title.title)}">` : `<div class="detail-cover cover-fallback">${escapeHtml(title.title)}</div>`}
    <div class="detail-info"><h2>${escapeHtml(title.title)}</h2>${title.alternativeTitle ? `<div class="detail-alt">${escapeHtml(title.alternativeTitle)}</div>` : ""}
      <div class="check-list">${(title.genres || []).map((genre) => `<span class="pill">${escapeHtml(genre)}</span>`).join("") || `<span class="muted">No genres added</span>`}</div>
      <div class="detail-facts">${facts.map(([label, value]) => `<div class="detail-fact"><span>${label}</span><strong>${escapeHtml(value || "—")}</strong></div>`).join("")}</div>
      ${IMAGE_GALLERY_TYPES.includes(title.type) ? `<div class="detail-section anime-detail"><h3>${escapeHtml(title.type)} Info</h3><h4>Character pictures</h4>${animeImageGallery(title.characterImages || [], "characters")}<h4>Highlight pictures</h4>${animeImageGallery(title.highlightImages || [], "highlights")}</div>` : ""}
      ${progress === null ? `<div class="detail-section"><h3>Reading progress</h3><p>${Number(title.chapterCurrent) || 0} chapters read${title.chapterTotal ? ` of ${title.chapterTotal}` : ""}. Total chapters unknown; percentage is not shown.</p></div>` : `<div class="detail-section"><h3>Reading progress · ${progress}%</h3><div class="detail-progress"><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div><span class="muted">${Number(title.chapterCurrent) || 0} / ${title.chapterTotal} chapters</span></div></div>`}
      ${title.description ? `<div class="detail-section"><h3>Synopsis</h3><p>${escapeHtml(title.description)}</p></div>` : ""}
      ${title.notes ? `<div class="detail-section"><h3>Personal notes</h3><p>${escapeHtml(title.notes)}</p></div>` : ""}
      ${title.review ? `<div class="detail-section"><h3>Personal review</h3><p>${escapeHtml(title.review)}</p></div>` : ""}
      ${(title.tags || []).length ? `<div class="detail-section"><h3>Tags</h3><div class="check-list">${title.tags.map((tag) => `<span class="pill">${escapeHtml(tag)}</span>`).join("")}</div></div>` : ""}
      <div class="detail-actions"><button class="button button-primary button-small" data-action="update-progress" data-id="${escapeHtml(title.id)}">＋ Update progress</button><button class="button button-small" data-action="decrease-chapter" data-id="${escapeHtml(title.id)}" aria-label="Decrease chapter">− Ch.</button><button class="button button-small" data-action="increase-chapter" data-id="${escapeHtml(title.id)}" aria-label="Increase chapter">＋ Ch.</button><button class="button button-small" data-action="change-status" data-id="${escapeHtml(title.id)}">Change status</button><button class="button button-small" data-action="edit-title" data-id="${escapeHtml(title.id)}">Edit title</button><button class="button button-small" data-action="toggle-favorite" data-id="${escapeHtml(title.id)}">${title.favorite ? "♥ Favorited" : "♡ Add favorite"}</button><button class="button button-danger button-small" data-action="delete-title" data-id="${escapeHtml(title.id)}">Delete</button></div>
    </div>
  </div>`;
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
