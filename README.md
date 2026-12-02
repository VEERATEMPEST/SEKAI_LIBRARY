# Sekai Library

A browser-based personal collection manager for anime, manga, manhwa, manhua, webtoons, light novels, and novels. The app runs without a backend, account, or paid API. Titles, cover images, and Anime character/highlight pictures are stored in IndexedDB; theme, view, and custom genre preferences are stored in LocalStorage.

## Project layout

```text
index.html
css/        Shared, dashboard, library, and responsive styles
js/         App shell, IndexedDB, preferences, library, filters, and statistics
assets/     Local default cover artwork and app mark
```

## Run in VS Code

1. Open this folder in VS Code.
2. Install the **Live Server** extension if it is not already installed.
3. Open `index.html`, then choose **Open with Live Server** from the editor context menu (or click **Go Live** in the status bar).
4. Use the local URL opened by Live Server. Keep using the same browser profile to access the same library.

The app uses ES modules, so open it through a local web server rather than directly as a `file://` URL. The Google Font is an enhancement; system font fallbacks are included.

## Included features

- Dashboard summaries, recently added/updated/viewed titles, favorites, continue reading, and a random title picker.
- Create, edit, view, delete, rate, favorite, and organize library records.
- Duplicate-series detection prevents re-entry by matching normalized primary and alternative titles, including imports and repeated form submissions.
- Anime entries with multiple character and highlight picture galleries.
- JPG, PNG, and WebP cover and Anime picture uploads (up to 8 MB per image).
- Reading chapter/volume progress, status updates, progress limits, and completion prompts.
- Anime-only **Watching** and **Plan to Watch** statuses, alongside the reading statuses used by other formats.
- Installable as a browser app, with the app shell and local library available offline after the first visit.
- Combined search, genre/type/status filters, sorting, and grid/list views.
- Collection statistics with content-type, status, genre, and progress breakdowns.
- JSON backup export and validated merge/replace import.
- Custom genres, dark/light themes, responsive navigation, and keyboard shortcuts (`Ctrl/Cmd+K` to search, `Ctrl/Cmd+N` to add a title).

## Data and backups

Your collection is stored in this browser's IndexedDB and does not leave your device. Clearing site data or changing browser profiles can remove access to it, so export a JSON backup periodically from **Settings**. Backups include title records and uploaded cover images. Import offers a merge or replace operation; replace is performed as one database transaction. Existing collections created under the previous app name remain available.

The service worker caches the app shell for offline use; open the app once while online before disconnecting. When changing the cached app files, increment `CACHE_NAME` in `sw.js` so installed copies receive the update. Browser installation and offline support require a secure context, such as HTTPS or `localhost` (VS Code Live Server works). Your collection remains local to the same browser profile and does not sync between devices.

No separate build, package installation, or database setup is required.
