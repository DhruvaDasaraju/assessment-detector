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
index.html                 Page structure

css/
  base.css                 Theme colours, fonts, buttons and panels
  hero.css                 Top section, navigation and theme toggle
  check.css                File pickers, drop zone and settings
  map.css                  Similarity map views
  pairs-list.css           Ranked pairs list and filters
  pair-view.css            Side-by-side comparison of a pair
  notes.css                Notes panel
  how.css                  "How it works" and footer
  light-theme.css          Solid light-theme colours (loaded last)

js/
  theme-init.js            Applies the saved theme before the page paints
  utils.js                 Small shared helpers
  state.js                 Settings, decisions, notes and current results
  sample-data.js           The sample class
  feedback.js              Tooltips, toasts and counters
  file-reader.js           Reading .txt, .docx, .odt, .rtf and PDF files
  compare.js               Comparing pairs and finding shared passages
  pairs-list.js            Ranked pairs list
  pair-view.js             Side-by-side view and decisions
  notes.js                 Adding, editing and deleting notes
  map-network.js           Map: network view
  map-matrix.js            Map: matrix view
  map-spread.js            Map: spread view
  map-view.js              Switching map views
  events-files.js          Drag and drop and file pickers
  events-list.js           Pairs list interactions
  events-pair-view.js      Pair view and notes interactions
  events-map.js            Map interactions and resizing
  keyboard.js              Keyboard shortcuts
  settings.js              Settings panel
  nav.js                   Hero buttons and navigation highlight
  theme-toggle.js          Light/dark button
  main.js                  Starts the app
```

The scripts are plain browser scripts that share one global scope, so `index.html` loads them in a fixed order. This keeps the app working when `index.html` is opened straight from your computer.

## Run it

Open `index.html` in a browser, or visit the GitHub Pages site. No build step and no install.

Reading Word and PDF files loads two libraries (JSZip and PDF.js) from a public CDN, so those need an internet connection.
