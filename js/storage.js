export const PREFERENCE_KEY = "yomi-library-preferences";

export function getPreferences() {
  const defaults = { theme: "dark", view: "grid", customGenres: [] };
  try {
    const stored = JSON.parse(localStorage.getItem(PREFERENCE_KEY) || "{}");
    return { ...defaults, ...stored, customGenres: Array.isArray(stored.customGenres) ? stored.customGenres : [] };
  } catch (error) {
    console.error("Could not read Sekai preferences.", error);
    return defaults;
  }
}

export function savePreferences(preferences) {
  try {
    localStorage.setItem(PREFERENCE_KEY, JSON.stringify(preferences));
  } catch (error) {
    throw new Error(`Could not save preferences: ${error.message}`);
  }
}

export const BUILT_IN_GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Fantasy", "Romance", "Slice of Life",
  "Horror", "Mystery", "Psychological", "Thriller", "Supernatural", "Sci-Fi", "Isekai",
  "Historical", "Sports", "School Life", "Martial Arts", "Mecha", "Tragedy", "Music",
  "Cooking", "Crime", "Military", "Magic", "Vampire"
];

export const CONTENT_TYPES = ["Anime", "Manga", "Manhwa", "Manhua", "Webtoon", "Light Novel", "Novel"];
export const IMAGE_GALLERY_TYPES = ["Anime", "Manhwa", "Manhua", "Webtoon"];
export const ANIME_STATUSES = ["Plan to Watch", "Watching"];
export const READING_STATUSES = [
  "Plan to Read", "Currently Reading", "Completed", "On Hold", "Dropped",
  "Waiting for Updates", "Re-reading"
];
export const ALL_STATUSES = [...READING_STATUSES, ...ANIME_STATUSES];

export function statusesForType(type) {
  return type === "Anime" ? [...ANIME_STATUSES, ...READING_STATUSES] : READING_STATUSES;
}

export function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `sekai-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function normalizeSeriesTitle(value = "") {
  return String(value)
    .normalize("NFKC")
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function seriesKeys(title) {
  return [...new Set([title?.title, title?.alternativeTitle]
    .map(normalizeSeriesTitle)
    .filter(Boolean))];
}

export function findDuplicateSeries(candidate, titles = [], excludedId = "") {
  const candidateKeys = new Set(seriesKeys(candidate));
  if (!candidateKeys.size) return null;
  return (titles || []).find((title) =>
    title.id !== excludedId
    && (seriesKeys(title).some((key) => candidateKeys.has(key)))
  ) || null;
}

function isValidImageData(value) {
  return typeof value === "string"
    && value.length <= 12_000_000
    && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function validateTitleRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "Each title must be an object.";
  if (typeof value.title !== "string" || !value.title.trim()) return "Each title needs a non-empty title.";
  if (!CONTENT_TYPES.includes(value.type)) return `“${value.title}” has an unsupported content type.`;
  if (!ALL_STATUSES.includes(value.status)) return `“${value.title}” has an unsupported status.`;
  if (ANIME_STATUSES.includes(value.status) && value.type !== "Anime") {
    return `“${value.title}” can only use Anime statuses for Anime titles.`;
  }
  for (const key of ["chapterCurrent", "chapterTotal", "volumeCurrent", "volumeTotal", "rating"]) {
    if (value[key] !== undefined && value[key] !== null && (!Number.isFinite(Number(value[key])) || Number(value[key]) < 0)) {
      return `“${value.title}” has an invalid ${key} value.`;
    }
  }
  if (value.genres !== undefined && !Array.isArray(value.genres)) return `“${value.title}” has invalid genres.`;
  if (value.tags !== undefined && !Array.isArray(value.tags)) return `“${value.title}” has invalid tags.`;
  if (value.coverData !== undefined && value.coverData !== "" && typeof value.coverData !== "string") {
    return `“${value.title}” has an invalid cover image.`;
  }
  if (value.coverData && !isValidImageData(value.coverData)) {
    return `“${value.title}” has an unsupported or oversized cover image.`;
  }
  for (const key of ["characterImages", "highlightImages"]) {
    if (value[key] !== undefined && !Array.isArray(value[key])) return `“${value.title}” has invalid ${key}.`;
    if ((value[key] || []).some((image) => !isValidImageData(image))) {
      return `“${value.title}” has an unsupported or oversized image in ${key}.`;
    }
  }
  return null;
}

export async function readBackupFile(file) {
  const raw = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  const titles = Array.isArray(parsed) ? parsed : parsed?.version === 1 && Array.isArray(parsed.titles) ? parsed.titles : null;
  if (!titles) throw new Error("This file is not a Sekai Library backup.");
  const ids = new Set();
  const series = [];
  for (const item of titles) {
    const validationError = validateTitleRecord(item);
    if (validationError) throw new Error(validationError);
    if (typeof item.id !== "string" || !item.id.trim()) throw new Error(`“${item.title}” is missing its record ID.`);
    if (ids.has(item.id)) throw new Error(`The backup contains a duplicate ID for “${item.title}”.`);
    const duplicate = findDuplicateSeries(item, series);
    if (duplicate) throw new Error(`The backup contains duplicate series entries: “${duplicate.title}” and “${item.title}”.`);
    ids.add(item.id);
    series.push(item);
  }
  return titles;
}

export function downloadBackup(titles) {
  const backup = { app: "Sekai Library", version: 1, exportedAt: new Date().toISOString(), titles };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `sekai-library-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
