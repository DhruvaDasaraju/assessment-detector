# Overlap: Similarity Checker

A browser-only tool that helps teachers spot shared wording between student submissions.

Load a folder or a set of files, and Overlap compares every pair, ranks them from most to least alike, and highlights the shared passages side by side. You decide what a match means.

## Features

- Reads `.txt`, `.docx`, PDF, `.md`, `.rtf`, `.odt` and common code files
- Ranks every pair by similarity, with matching passages highlighted
- Sets aside empty and very short files so they never raise false alarms
- Ignores starter text and wording shared by more than half the class
- Record a decision for each pair (not reviewed, cleared, follow up) and add notes
- Light and dark themes, keyboard shortcuts

## Privacy

Everything runs in the browser. Files are never uploaded; there is no server. Notes, decisions and settings are saved in the browser's local storage.

## Project structure

```
index.html          Page structure
css/style.css       Styles, light and dark themes
js/theme-init.js    Applies the saved theme before the page paints
js/app.js           File reading, comparison, results, notes and decisions
```

## Run it

Open `index.html` in a browser, or visit the GitHub Pages site. No build step and no install.

Reading Word and PDF files loads two libraries (JSZip and PDF.js) from a public CDN, so those need an internet connection.
