import { clearTitles, deleteTitle, getAllTitles, replaceTitles, saveTitle, saveTitles } from "./database.js";
import { filterAndSortTitles } from "./filters.js";
import { animeImageGallery, detailMarkup, escapeHtml, renderBookCards, titleFormMarkup } from "./library.js";
import { renderDashboard } from "./dashboard.js";
import { renderStatistics } from "./statistics.js";
import { renderSettings } from "./settings.js";
import {
  ALL_STATUSES, ANIME_STATUSES, CONTENT_TYPES, createId, downloadBackup, getPreferences, IMAGE_GALLERY_TYPES, readBackupFile,
  findDuplicateSeries, savePreferences, statusesForType
} from "./storage.js";

const main = document.querySelector("#app-main");
const modalRoot = document.querySelector("#modal-root");
const toastRegion = document.querySelector("#toast-region");
const searchInput = document.querySelector("#global-search");
let titles = [];
let preferences = getPreferences();
let pendingImport = null;
let listOptions = { genre: "", type: "", status: "", sort: "newest" };
let deferredInstallPrompt = null;

const installButton = document.querySelector("#install-app");
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  installButton.hidden = true;
});

function toast(message, type = "success") {
  const element = document.createElement("div");
  element.className = `toast ${type}`;
  element.textContent = message;
  toastRegion.append(element);
  window.setTimeout(() => element.remove(), 3500);
}

function applyPreferences() {
  document.body.classList.toggle("light-theme", preferences.theme === "light");
  document.querySelector("#library-count").textContent = String(titles.length);
}

function routeInfo() {
  const path = decodeURIComponent(location.hash.slice(1) || "dashboard");
  if (path.startsWith("type/")) return { page: "library", type: CONTENT_TYPES.find((type) => type.toLowerCase().replaceAll(" ", "-") === path.slice(5)) || "" };
  if (path.startsWith("status/")) return { page: "library", status: ALL_STATUSES.find((status) => status.toLowerCase().replaceAll(" ", "-") === path.slice(7)) || "" };
  if (path === "favorites") return { page: "library", favoritesOnly: true };
  if (["dashboard", "library", "statistics", "settings"].includes(path)) return { page: path };
  return { page: "dashboard" };
}

function setActiveNavigation(path) {
  document.querySelectorAll("[data-route]").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === path);
  });
  const info = routeInfo();
  const labels = { dashboard: "Dashboard", library: info.type || info.status || (info.favoritesOnly ? "Favorites" : "My Library"), statistics: "Statistics", settings: "Settings" };
  document.querySelector("#page-label").textContent = labels[info.page] || "Dashboard";
}

function pageHeading(title, description, action = "") {
  return `<div class="page-heading"><div><span class="eyebrow">YOUR COLLECTION</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div>${action}</div>`;
}

function renderLibrary(route) {
  const filters = {
    query: searchInput.value,
    genre: listOptions.genre,
    type: route.type || listOptions.type,
    status: route.status || listOptions.status,
    favoritesOnly: Boolean(route.favoritesOnly),
    sort: listOptions.sort
  };
  const filtered = filterAndSortTitles(titles, filters);
  const allGenres = [...new Set(titles.flatMap((title) => title.genres || []))].sort((a, b) => a.localeCompare(b));
  const typeSelected = filters.type || "";
  const statusSelected = filters.status || "";
  const statusOptions = route.type ? statusesForType(route.type) : ALL_STATUSES;
  return `${pageHeading(route.type || route.status || (route.favoritesOnly ? "Favorites" : "My Library"), route.type ? `Browse your ${route.type} collection.` : route.status ? `Titles marked “${route.status}”.` : route.favoritesOnly ? "Stories you have added to your favorites." : "Every story on your personal shelves.", `<button class="button button-primary" data-action="add-title">＋ Add a title</button>`)}
    <div class="library-toolbar toolbar"><label class="toolbar-search"><span>⌕</span><input id="library-search" type="search" value="${escapeHtml(searchInput.value)}" placeholder="Search title, author, artist..." aria-label="Search titles"></label>
      <select id="genre-filter" aria-label="Filter by genre"><option value="">All genres</option>${allGenres.map((genre) => `<option value="${escapeHtml(genre)}" ${genre === filters.genre ? "selected" : ""}>${escapeHtml(genre)}</option>`).join("")}</select>
      ${route.type || route.favoritesOnly ? "" : `<select id="type-filter" aria-label="Filter by content type"><option value="">All types</option>${CONTENT_TYPES.map((type) => `<option value="${escapeHtml(type)}" ${type === typeSelected ? "selected" : ""}>${escapeHtml(type)}</option>`).join("")}</select>`}
      ${route.status || route.favoritesOnly ? "" : `<select id="status-filter" aria-label="Filter by status"><option value="">All statuses</option>${statusOptions.map((status) => `<option value="${escapeHtml(status)}" ${status === statusSelected ? "selected" : ""}>${escapeHtml(status)}</option>`).join("")}</select>`}
      <select id="sort-filter" aria-label="Sort library"><option value="newest" ${listOptions.sort === "newest" ? "selected" : ""}>Recently added</option><option value="oldest" ${listOptions.sort === "oldest" ? "selected" : ""}>Oldest added</option><option value="title-asc" ${listOptions.sort === "title-asc" ? "selected" : ""}>Title A–Z</option><option value="title-desc" ${listOptions.sort === "title-desc" ? "selected" : ""}>Title Z–A</option><option value="rating-high" ${listOptions.sort === "rating-high" ? "selected" : ""}>Highest rated</option><option value="rating-low" ${listOptions.sort === "rating-low" ? "selected" : ""}>Lowest rated</option><option value="updated" ${listOptions.sort === "updated" ? "selected" : ""}>Recently updated</option></select>
      <div class="view-toggle" aria-label="Library view"><button data-action="set-view" data-view="grid" class="${preferences.view === "grid" ? "active" : ""}" aria-label="Grid view" aria-pressed="${preferences.view === "grid"}">▦</button><button data-action="set-view" data-view="list" class="${preferences.view === "list" ? "active" : ""}" aria-label="List view" aria-pressed="${preferences.view === "list"}">☷</button></div>
    </div><div class="results-line"><span>${filtered.length} ${filtered.length === 1 ? "title" : "titles"}</span><span>${filters.query ? `Search: “${escapeHtml(filters.query)}”` : ""}</span></div>${renderBookCards(filtered, preferences.view)}`;
}

async function render() {
  applyPreferences();
  const route = routeInfo();
  setActiveNavigation(location.hash.slice(1) || "dashboard");
  if (route.page === "dashboard") main.innerHTML = renderDashboard(titles);
  else if (route.page === "library") main.innerHTML = renderLibrary(route);
  else if (route.page === "statistics") main.innerHTML = renderStatistics(titles);
  else main.innerHTML = renderSettings(preferences);
  if (route.page === "library") {
    const search = main.querySelector("#library-search");
    if (search) search.value = searchInput.value;
  }
}

function openModal(title, body, options = {}) {
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal ${options.wide ? "modal-wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-head"><h2 id="modal-title">${escapeHtml(title)}</h2><button class="modal-close" data-action="close-modal" aria-label="Close dialog">×</button></header><div class="modal-body">${body}</div></section></div>`;
  modalRoot.querySelector(".modal-backdrop").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeModal();
  });
  modalRoot.querySelector(".modal-close").focus();
}

function closeModal() {
  modalRoot.innerHTML = "";
  pendingImport = null;
}

function confirmModal(title, message, action, id = "") {
  openModal(title, `<p class="confirm-copy">${escapeHtml(message)}</p><div class="form-actions"><button class="button button-quiet" data-action="close-modal">Cancel</button><button class="button button-danger" data-action="${action}" ${id ? `data-id="${escapeHtml(id)}"` : ""}>Confirm</button></div>`);
}

async function openTitle(id) {
  const title = titles.find((item) => item.id === id);
  if (!title) return toast("That title could not be found.", "error");
  title.lastViewedAt = new Date().toISOString();
  try {
    await saveTitle(title);
    openModal(title.title, detailMarkup(title), { wide: true });
  } catch (error) {
    console.error("Could not update recently viewed title.", error);
    openModal(title.title, detailMarkup(title), { wide: true });
    toast(`Title opened, but its view history was not saved: ${error.message}`, "error");
  }
}

function openTitleForm(id = "") {
  const title = id ? titles.find((item) => item.id === id) : null;
  if (id && !title) return toast("That title could not be found.", "error");
  openModal(title ? "Edit title" : "Add a new title", titleFormMarkup(title, preferences), { wide: true });
  const form = modalRoot.querySelector("#title-form");
  form.dataset.coverData = title?.coverData || "";
  form.dataset.characterImages = JSON.stringify(title?.characterImages || []);
  form.dataset.highlightImages = JSON.stringify(title?.highlightImages || []);
  const updateDuplicateWarning = () => {
    const candidate = {
      title: form.querySelector("#title")?.value || "",
      alternativeTitle: form.querySelector("#alternativeTitle")?.value || ""
    };
    const duplicate = findDuplicateSeries(candidate, titles, form.dataset.id);
    const warning = form.querySelector("#duplicate-series-warning");
    const submitButton = form.querySelector('[type="submit"]');
    warning.hidden = !duplicate;
    warning.textContent = duplicate
      ? `This series is already in your library as “${duplicate.title}”.`
      : "";
    submitButton.disabled = Boolean(duplicate);
  };
  form.querySelector("#title").addEventListener("input", updateDuplicateWarning);
  form.querySelector("#alternativeTitle").addEventListener("input", updateDuplicateWarning);
  updateDuplicateWarning();
  const fileInput = form.querySelector("#cover-file");
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      fileInput.value = "";
      return toast("Choose a JPG, PNG, or WebP image.", "error");
    }
    if (file.size > 8 * 1024 * 1024) {
      fileInput.value = "";
      return toast("Cover images must be 8 MB or smaller.", "error");
    }
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not read the selected image."));
        reader.readAsDataURL(file);
      });
      form.dataset.coverData = data;
      const preview = form.querySelector("#cover-preview");
      preview.src = data;
      preview.hidden = false;
      form.querySelector("#cover-remove").hidden = false;
    } catch (error) {
      console.error("Cover image preview failed.", error);
      toast(error.message, "error");
    }
  });
  [
    { inputId: "character-image-files", dataKey: "characterImages", previewId: "character-image-previews", group: "characters" },
    { inputId: "highlight-image-files", dataKey: "highlightImages", previewId: "highlight-image-previews", group: "highlights" }
  ].forEach(({ inputId, dataKey, previewId, group }) => {
    const input = form.querySelector(`#${inputId}`);
    input.addEventListener("change", async () => {
      const files = Array.from(input.files || []);
      input.value = "";
      if (!files.length) return;
      const imageTypes = ["image/jpeg", "image/png", "image/webp"];
      const invalidFile = files.find((file) => !imageTypes.includes(file.type));
      if (invalidFile) return toast("Choose JPG, PNG, or WebP images.", "error");
      if (files.some((file) => file.size > 8 * 1024 * 1024)) return toast("Each Anime picture must be 8 MB or smaller.", "error");
      try {
        const images = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read an Anime picture."));
          reader.onerror = () => reject(new Error("Could not read an Anime picture."));
          reader.readAsDataURL(file);
        })));
        const allImages = [...JSON.parse(form.dataset[dataKey]), ...images];
        form.dataset[dataKey] = JSON.stringify(allImages);
        form.querySelector(`#${previewId}`).innerHTML = animeImageGallery(allImages, group, true);
      } catch (error) {
        console.error("Anime picture upload failed.", error);
        toast(error.message, "error");
      }
    });
  });
}

function currentFormTitle(form) {
  const values = new FormData(form);
  const previous = titles.find((title) => title.id === form.dataset.id);
  return {
    ...(previous || {}),
    id: previous?.id || createId(),
    title: String(values.get("title") || "").trim(),
    alternativeTitle: String(values.get("alternativeTitle") || "").trim(),
    author: String(values.get("author") || "").trim(),
    artist: String(values.get("artist") || "").trim(),
    year: values.get("year") ? Number(values.get("year")) : null,
    language: String(values.get("language") || "").trim(),
    type: String(values.get("type") || "Manga"),
    genres: values.getAll("genres").map(String),
    characterImages: IMAGE_GALLERY_TYPES.includes(String(values.get("type"))) ? JSON.parse(form.dataset.characterImages || "[]") : [],
    highlightImages: IMAGE_GALLERY_TYPES.includes(String(values.get("type"))) ? JSON.parse(form.dataset.highlightImages || "[]") : [],
    description: String(values.get("description") || "").trim(),
    chapterTotal: values.get("chapterTotal") === "" ? null : Number(values.get("chapterTotal")),
    chapterCurrent: Number(values.get("chapterCurrent") || 0),
    volumeTotal: values.get("volumeTotal") === "" ? null : Number(values.get("volumeTotal")),
    volumeCurrent: Number(values.get("volumeCurrent") || 0),
    status: String(values.get("status") || (String(values.get("type")) === "Anime" ? "Plan to Watch" : "Plan to Read")),
    rating: values.get("rating") === "" ? null : Number(values.get("rating")),
    favorite: values.has("favorite"),
    notes: String(values.get("notes") || "").trim(),
    tags: String(values.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean),
    review: String(values.get("review") || "").trim(),
    coverData: form.dataset.coverData || "",
    createdAt: previous?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

async function submitTitleForm(form) {
  if (!form.reportValidity()) return;
  if (form.dataset.submitting === "true") return;
  const title = currentFormTitle(form);
  if (title.chapterTotal !== null && title.chapterCurrent > title.chapterTotal) {
    return toast("Current chapter cannot exceed the known chapter total.", "error");
  }
  if (title.volumeTotal !== null && title.volumeCurrent > title.volumeTotal) {
    return toast("Current volume cannot exceed the known volume total.", "error");
  }
  if (title.rating !== null && (title.rating < 1 || title.rating > 10)) return toast("Rating must be between 1 and 10.", "error");
  const duplicate = findDuplicateSeries(title, titles, title.id);
  if (duplicate) return toast(`“${duplicate.title}” is already in your library. The duplicate was not added.`, "error");
  const submitButton = form.querySelector('[type="submit"]');
  form.dataset.submitting = "true";
  submitButton.disabled = true;
  try {
    await saveTitle(title);
    titles = await getAllTitles();
    closeModal();
    await render();
    toast(form.dataset.id ? "Title updated." : "Title added to your library.");
  } catch (error) {
    console.error("Could not save title.", error);
    toast(`Could not save the title: ${error.message}`, "error");
  } finally {
    if (submitButton.isConnected) {
      form.dataset.submitting = "false";
      submitButton.disabled = false;
    }
  }
}

function openProgressModal(id) {
  const title = titles.find((item) => item.id === id);
  if (!title) return toast("That title could not be found.", "error");
  openModal("Update reading progress", `<form id="progress-form" data-id="${escapeHtml(id)}"><p class="confirm-copy">${escapeHtml(title.title)}</p><div class="form-grid">
      <div class="field"><label for="progress-chapter">Current chapter ${title.chapterTotal ? `(of ${title.chapterTotal})` : ""}</label><input id="progress-chapter" name="chapter" type="number" min="0" ${title.chapterTotal ? `max="${title.chapterTotal}"` : ""} step="1" value="${Number(title.chapterCurrent) || 0}" required></div>
      <div class="field"><label for="progress-volume">Current volume ${title.volumeTotal ? `(of ${title.volumeTotal})` : ""}</label><input id="progress-volume" name="volume" type="number" min="0" ${title.volumeTotal ? `max="${title.volumeTotal}"` : ""} step="1" value="${Number(title.volumeCurrent) || 0}" required></div>
    </div><div class="form-actions"><button type="button" class="button button-quiet" data-action="close-modal">Cancel</button><button class="button button-primary">Save progress</button></div></form>`);
}

function openStatusModal(id) {
  const title = titles.find((item) => item.id === id);
  if (!title) return toast("That title could not be found.", "error");
  openModal("Change status", `<form id="status-form" data-id="${escapeHtml(id)}"><p class="confirm-copy">${escapeHtml(title.title)}</p><div class="field"><label for="new-status">Status</label><select id="new-status" name="status">${statusesForType(title.type).map((status) => `<option ${status === title.status ? "selected" : ""}>${escapeHtml(status)}</option>`).join("")}</select></div><div class="form-actions"><button type="button" class="button button-quiet" data-action="close-modal">Cancel</button><button class="button button-primary">Save status</button></div></form>`);
}

function updateStatusFromProgress(title) {
  if (title.type === "Anime" && ["Plan to Watch", "Plan to Read"].includes(title.status)) {
    title.status = "Watching";
  } else if (title.type !== "Anime" && title.status === "Plan to Read") {
    title.status = "Currently Reading";
  }
}

async function changeChapter(id, amount) {
  const title = titles.find((item) => item.id === id);
  if (!title) return toast("That title could not be found.", "error");
  const next = Math.max(0, (Number(title.chapterCurrent) || 0) + amount);
  if (title.chapterTotal !== null && title.chapterTotal !== undefined && next > Number(title.chapterTotal)) {
    return toast("Progress cannot exceed the known chapter total.", "error");
  }
  title.chapterCurrent = next;
  title.updatedAt = new Date().toISOString();
  if (next > 0) updateStatusFromProgress(title);
  await persistAndRender(title, "Reading progress updated.");
  if (reachedFinalMilestone(title) && title.status !== "Completed" && window.confirm("You reached the final chapter or volume. Mark this title as Completed?")) {
    title.status = "Completed";
    title.updatedAt = new Date().toISOString();
    await persistAndRender(title, "Title marked as completed.");
  }
  if (modalRoot.querySelector(".modal")) openModal(title.title, detailMarkup(title), { wide: true });
}

function reachedFinalMilestone(title) {
  const chapterFinished = Number(title.chapterTotal) > 0 && Number(title.chapterCurrent) >= Number(title.chapterTotal);
  const volumeFinished = Number(title.volumeTotal) > 0 && Number(title.volumeCurrent) >= Number(title.volumeTotal);
  return chapterFinished || volumeFinished;
}

async function persistAndRender(title, successMessage) {
  try {
    await saveTitle(title);
    titles = await getAllTitles();
    await render();
    toast(successMessage);
    return true;
  } catch (error) {
    console.error("Could not update title.", error);
    toast(`Could not update the title: ${error.message}`, "error");
    return false;
  }
}

async function savePreferencesAndRender(next) {
  try {
    savePreferences(next);
    preferences = next;
    closeModal();
    await render();
  } catch (error) {
    console.error("Could not save preferences.", error);
    toast(error.message, "error");
  }
}

async function handleAction(action, target) {
  const id = target.dataset.id || "";
  if (action === "close-modal") closeModal();
  else if (action === "add-title") openTitleForm();
  else if (action === "open-title") await openTitle(id);
  else if (action === "edit-title") openTitleForm(id);
  else if (action === "update-progress") openProgressModal(id);
  else if (action === "change-status") openStatusModal(id);
  else if (action === "increase-chapter") await changeChapter(id, 1);
  else if (action === "decrease-chapter") await changeChapter(id, -1);
  else if (action === "delete-title") confirmModal("Delete title?", "This permanently removes the title and its uploaded cover image from this browser.", "confirm-delete", id);
  else if (action === "confirm-delete") {
    try {
      await deleteTitle(id);
      titles = await getAllTitles();
      closeModal();
      await render();
      toast("Title deleted.");
    } catch (error) {
      console.error("Could not delete title.", error);
      toast(`Could not delete the title: ${error.message}`, "error");
    }
  } else if (action === "toggle-favorite") {
    const title = titles.find((item) => item.id === id);
    if (!title) return;
    title.favorite = !title.favorite;
    title.updatedAt = new Date().toISOString();
    await persistAndRender(title, title.favorite ? "Added to favorites." : "Removed from favorites.");
    if (modalRoot.querySelector(".modal")) openModal(title.title, detailMarkup(title), { wide: true });
  } else if (action === "random-title") {
    if (!titles.length) return toast("Add a title first to get a recommendation.", "error");
    await openTitle(titles[Math.floor(Math.random() * titles.length)].id);
  } else if (action === "set-view") {
    await savePreferencesAndRender({ ...preferences, view: target.dataset.view });
  } else if (action === "install-app") {
    if (!deferredInstallPrompt) return;
    try {
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
    } catch (error) {
      console.error("Could not start app installation.", error);
      toast(`Could not install the app: ${error.message}`, "error");
    } finally {
      deferredInstallPrompt = null;
      installButton.hidden = true;
    }
  } else if (action === "export-backup") {
    try {
      downloadBackup(titles);
      toast("Your library backup is ready to download.");
    } catch (error) {
      console.error("Could not export the library.", error);
      toast(`Could not export the backup: ${error.message}`, "error");
    }
  } else if (action === "clear-library") {
    confirmModal("Clear your entire library?", `This will permanently delete all ${titles.length} titles and their cover images. This cannot be undone.`, "confirm-clear");
  } else if (action === "confirm-clear") {
    try {
      await clearTitles();
      titles = [];
      closeModal();
      await render();
      toast("Your library has been cleared.");
    } catch (error) {
      console.error("Could not clear the library.", error);
      toast(`Could not clear the library: ${error.message}`, "error");
    }
  } else if (action === "reset-preferences") {
    if (!window.confirm("Reset theme, view, custom genres, and other preferences? Your titles will not be changed.")) return;
    await savePreferencesAndRender({ theme: "dark", view: "grid", customGenres: [] });
    toast("Preferences reset.");
  } else if (action === "add-genre") {
    const input = document.querySelector("#custom-genre-input");
    const genre = input?.value.trim();
    if (!genre) return toast("Enter a genre name first.", "error");
    if ((preferences.customGenres || []).some((item) => item.toLocaleLowerCase() === genre.toLocaleLowerCase())) return toast("That custom genre already exists.", "error");
    await savePreferencesAndRender({ ...preferences, customGenres: [...(preferences.customGenres || []), genre] });
    toast("Custom genre added.");
  } else if (action === "remove-genre") {
    await savePreferencesAndRender({ ...preferences, customGenres: (preferences.customGenres || []).filter((genre) => genre !== target.dataset.genre) });
    toast("Custom genre removed.");
  } else if (action === "import-mode") {
    await importTitles(target.dataset.mode);
  } else if (action === "remove-cover") {
    const form = modalRoot.querySelector("#title-form");
    form.dataset.coverData = "";
    form.querySelector("#cover-preview").hidden = true;
    form.querySelector("#cover-file").value = "";
    target.hidden = true;
  } else if (action === "remove-anime-image") {
    const form = modalRoot.querySelector("#title-form");
    const groups = {
      characters: { dataKey: "characterImages", previewId: "character-image-previews" },
      highlights: { dataKey: "highlightImages", previewId: "highlight-image-previews" }
    };
    const group = groups[target.dataset.group];
    const index = Number(target.dataset.index);
    if (!group || !Number.isInteger(index)) return toast("Could not remove that Anime picture.", "error");
    const images = JSON.parse(form.dataset[group.dataKey] || "[]");
    if (index < 0 || index >= images.length) return toast("Could not remove that Anime picture.", "error");
    images.splice(index, 1);
    form.dataset[group.dataKey] = JSON.stringify(images);
    form.querySelector(`#${group.previewId}`).innerHTML = animeImageGallery(images, target.dataset.group, true);
  }
}

async function importTitles(mode) {
  if (!pendingImport) return;
  try {
    let imported = pendingImport;
    if (mode === "replace") {
      await replaceTitles(imported);
    } else {
      const existingIds = new Set(titles.map((title) => title.id));
      const accepted = [];
      const seen = [...titles];
      for (const title of imported) {
        if (findDuplicateSeries(title, seen)) continue;
        const importedTitle = existingIds.has(title.id) ? { ...title, id: createId() } : title;
        accepted.push(importedTitle);
        seen.push(importedTitle);
      }
      imported = accepted;
      await saveTitles(imported);
    }
    titles = await getAllTitles();
    closeModal();
    await render();
    toast(`${imported.length} ${imported.length === 1 ? "title" : "titles"} imported.`);
  } catch (error) {
    console.error("Could not import library backup.", error);
    toast(`Import failed: ${error.message}`, "error");
  } finally {
    pendingImport = null;
  }
}

document.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (target) {
    event.preventDefault();
    await handleAction(target.dataset.action, target);
  }
  if (event.target.classList.contains("modal-backdrop")) closeModal();
  const routeTarget = event.target.closest("[data-route]");
  if (routeTarget) {
    event.preventDefault();
    location.hash = routeTarget.dataset.route;
    closeSidebar();
  }
});

document.addEventListener("submit", async (event) => {
  if (event.target.id === "title-form") {
    event.preventDefault();
    await submitTitleForm(event.target);
  } else if (event.target.id === "progress-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity()) return;
    const title = titles.find((item) => item.id === form.dataset.id);
    if (!title) return toast("That title could not be found.", "error");
    title.chapterCurrent = Number(new FormData(form).get("chapter"));
    title.volumeCurrent = Number(new FormData(form).get("volume"));
    title.updatedAt = new Date().toISOString();
    if (title.chapterCurrent > 0 || title.volumeCurrent > 0) updateStatusFromProgress(title);
    const shouldOfferComplete = reachedFinalMilestone(title) && title.status !== "Completed";
    const success = await persistAndRender(title, "Reading progress updated.");
    if (success && shouldOfferComplete && window.confirm("You reached the final chapter or volume. Mark this title as Completed?")) {
      title.status = "Completed";
      title.updatedAt = new Date().toISOString();
      await persistAndRender(title, "Title marked as completed.");
    }
    closeModal();
  } else if (event.target.id === "status-form") {
    event.preventDefault();
    const form = event.target;
    const title = titles.find((item) => item.id === form.dataset.id);
    if (!title) return toast("That title could not be found.", "error");
    title.status = String(new FormData(form).get("status"));
    title.updatedAt = new Date().toISOString();
    await persistAndRender(title, "Reading status updated.");
    closeModal();
  }
});

document.addEventListener("change", async (event) => {
  const { id, value } = event.target;
  if (id === "theme-setting") await savePreferencesAndRender({ ...preferences, theme: value });
  else if (id === "view-setting") await savePreferencesAndRender({ ...preferences, view: value });
  else if (id === "import-file") {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      pendingImport = await readBackupFile(file);
      openModal("Import library backup", `<p class="confirm-copy">Validated ${pendingImport.length} ${pendingImport.length === 1 ? "title" : "titles"}. Choose how to apply the backup. Replacing permanently removes all current titles; merging keeps them and adds the imported titles.</p><div class="form-actions"><button class="button button-quiet" data-action="close-modal">Cancel</button><button class="button" data-action="import-mode" data-mode="merge">Merge library</button><button class="button button-danger" data-action="import-mode" data-mode="replace">Replace library</button></div>`);
    } catch (error) {
      console.error("Backup validation failed.", error);
      pendingImport = null;
      toast(`Import could not be validated: ${error.message}`, "error");
    } finally {
      event.target.value = "";
    }
  } else if (id === "genre-filter") {
    listOptions.genre = value;
    await render();
  } else if (id === "type-filter") {
    listOptions.type = value;
    await render();
  } else if (id === "status-filter") {
    listOptions.status = value;
    await render();
  } else if (id === "sort-filter") {
    listOptions.sort = value;
    await render();
  } else if (id === "type") {
    const animeInfo = modalRoot.querySelector("#anime-info");
    if (animeInfo) animeInfo.hidden = !IMAGE_GALLERY_TYPES.includes(value);
    const statusSelect = modalRoot.querySelector("#status");
    if (statusSelect) {
      const currentStatus = statusSelect.value;
      const availableStatuses = statusesForType(value);
      const fallbackStatus = value === "Anime" ? "Plan to Watch" : "Plan to Read";
      const nextStatus = (value === "Anime" && currentStatus === "Plan to Read")
        || (value !== "Anime" && ANIME_STATUSES.includes(currentStatus))
        ? fallbackStatus
        : currentStatus;
      statusSelect.innerHTML = availableStatuses.map((status) => `<option value="${escapeHtml(status)}">${escapeHtml(status)}</option>`).join("");
      statusSelect.value = availableStatuses.includes(nextStatus) ? nextStatus : fallbackStatus;
    }
  }
});

function syncSearch(value) {
  searchInput.value = value;
  if (routeInfo().page !== "library") location.hash = "#library";
  render();
}

document.addEventListener("input", (event) => {
  if (event.target.id === "global-search" || event.target.id === "library-search") {
    syncSearch(event.target.value);
    if (event.target.id === "library-search") {
      const replacement = document.querySelector("#library-search");
      replacement?.focus();
      replacement?.setSelectionRange(valueLength(replacement), valueLength(replacement));
    }
  }
});

function valueLength(element) {
  return element?.value.length || 0;
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modalRoot.firstElementChild) closeModal();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n") {
    event.preventDefault();
    openTitleForm();
  }
  if (event.key === "Enter" && event.target.matches('[data-action="open-title"]')) {
    event.preventDefault();
    openTitle(event.target.dataset.id);
  }
});

window.addEventListener("hashchange", () => {
  listOptions = { genre: "", type: "", status: "", sort: listOptions.sort };
  render();
});

function closeSidebar() {
  document.querySelector("#sidebar").classList.remove("open");
  document.querySelector("#sidebar-scrim").classList.remove("open");
}

document.querySelector("#mobile-menu").addEventListener("click", () => {
  document.querySelector("#sidebar").classList.add("open");
  document.querySelector("#sidebar-scrim").classList.add("open");
});
document.querySelector("#sidebar-scrim").addEventListener("click", closeSidebar);
document.querySelector("#quick-add").addEventListener("click", () => openTitleForm());
document.querySelector(".global-search").addEventListener("click", () => {
  if (window.innerWidth <= 680) {
    document.querySelector(".global-search").classList.add("is-open");
    searchInput.focus();
  }
});

try {
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Sekai Library offline support could not be enabled.", error);
    });
  } else {
    console.warn("Sekai Library offline support requires a secure context and service worker support.");
  }
  if (!location.hash) location.hash = "#dashboard";
  titles = await getAllTitles();
  await render();
} catch (error) {
  console.error("Sekai Library could not initialize.", error);
  main.innerHTML = `<div class="empty-state"><div class="empty-art">!</div><h3>Library could not be opened</h3><p>${escapeHtml(error.message)} Check that this browser supports IndexedDB and that you opened the app through a local web server such as VS Code Live Server.</p></div>`;
}
