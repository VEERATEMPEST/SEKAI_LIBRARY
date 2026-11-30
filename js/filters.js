export function filterAndSortTitles(titles, options = {}) {
  const query = (options.query || "").trim().toLocaleLowerCase();
  let results = titles.filter((title) => {
    const searchable = [title.title, title.alternativeTitle, title.author, title.artist].join(" ").toLocaleLowerCase();
    return (!query || searchable.includes(query))
      && (!options.genre || (title.genres || []).includes(options.genre))
      && (!options.type || title.type === options.type)
      && (!options.status || title.status === options.status)
      && (!options.favoritesOnly || title.favorite === true);
  });
  const sorters = {
    "title-asc": (a, b) => a.title.localeCompare(b.title),
    "title-desc": (a, b) => b.title.localeCompare(a.title),
    "newest": (a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""),
    "oldest": (a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""),
    "rating-high": (a, b) => (b.rating || 0) - (a.rating || 0),
    "rating-low": (a, b) => (a.rating || 0) - (b.rating || 0),
    "updated": (a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")
  };
  return results.sort(sorters[options.sort] || sorters.newest);
}

export function progressFor(title) {
  const current = Number(title.chapterCurrent) || 0;
  const total = Number(title.chapterTotal) || 0;
  if (!total) return null;
  return Math.min(100, Math.round((current / total) * 100));
}

export function completedChapterCount(titles) {
  return titles.reduce((sum, title) => sum + (Number(title.chapterCurrent) || 0), 0);
}

export function completedVolumeCount(titles) {
  return titles.reduce((sum, title) => sum + (Number(title.volumeCurrent) || 0), 0);
}
