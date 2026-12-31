// Lucide · see lucide-LICENSE.txt
const icons = {
  journal: '<path d="M4 4h16v16H4zM8 4v16M11 8h6M11 12h3M17 12v5M14 12v5"/>',
  "undo-2":
    '<path d="M9 14 4 9l5-5" />\n  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" />',
  "redo-2":
    '<path d="m15 14 5-5-5-5" />\n  <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13" />',
  "chevron-down": '<path d="m6 9 6 6 6-6" />',
  "chevron-left": '<path d="m15 18-6-6 6-6" />',
  "chevron-right": '<path d="m9 18 6-6-6-6" />',
  "chevrons-up-down": '<path d="m7 15 5 5 5-5" />\n  <path d="m7 9 5-5 5 5" />',
  "panels-top-left":
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M9 21V9" />',
  "layout-dashboard":
    '<rect width="7" height="9" x="3" y="3" rx="1" />\n  <rect width="7" height="5" x="14" y="3" rx="1" />\n  <rect width="7" height="9" x="14" y="12" rx="1" />\n  <rect width="7" height="5" x="3" y="16" rx="1" />',
  "layout-grid":
    '<rect width="7" height="7" x="3" y="3" rx="1" />\n  <rect width="7" height="7" x="14" y="3" rx="1" />\n  <rect width="7" height="7" x="14" y="14" rx="1" />\n  <rect width="7" height="7" x="3" y="14" rx="1" />',
  images:
    '<path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16" />\n  <path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2" />\n  <circle cx="13" cy="7" r="1" fill="currentColor" />\n  <rect x="8" y="2" width="14" height="14" rx="2" />',
  type: '<path d="M12 4v16" />\n  <path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2" />\n  <path d="M9 20h6" />',
  shapes:
    '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />\n  <circle cx="17.5" cy="17.5" r="3.5" />',
  layers:
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
  settings:
    '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />\n  <circle cx="12" cy="12" r="3" />',
  "panel-left-close":
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />\n  <path d="m16 15-3-3 3-3" />',
  "panel-right-close":
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M15 3v18" />\n  <path d="m8 9 3 3-3 3" />',
  "panel-left-open":
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />\n  <path d="m14 9 3 3-3 3" />',
  "panel-right-open":
    '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M15 3v18" />\n  <path d="m10 15-3-3 3-3" />',
  upload:
    '<path d="M12 3v12" />\n  <path d="m17 8-5-5-5 5" />\n  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />',
  "cloud-check":
    '<path d="m17 15-5.5 5.5L9 18" />\n  <path d="M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327" />',
  check: '<path d="M20 6 9 17l-5-5" />',
  "folder-open":
    '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />',
  "file-image":
    '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <circle cx="10" cy="12" r="2" />\n  <path d="m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22" />',
  download:
    '<path d="M12 15V3" />\n  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />\n  <path d="m7 10 5 5 5-5" />',
  bookmark:
    '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />',
  plus: '<path d="M5 12h14" />\n  <path d="M12 5v14" />',
  minus: '<path d="M5 12h14" />',
  search: '<path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />',
  "sliders-horizontal":
    '<path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />',
  x: '<path d="M18 6 6 18" />\n  <path d="m6 6 12 12" />',
  ellipsis:
    '<circle cx="12" cy="12" r="1" />\n  <circle cx="19" cy="12" r="1" />\n  <circle cx="5" cy="12" r="1" />',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14" />\n  <path d="M18 22V8a2 2 0 0 0-2-2H2" />',
  maximize:
    '<path d="M8 3H5a2 2 0 0 0-2 2v3" />\n  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />\n  <path d="M3 16v3a2 2 0 0 0 2 2h3" />\n  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />\n  <circle cx="12" cy="12" r="3" />',
  "eye-off":
    '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49" />\n  <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />\n  <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />\n  <path d="m2 2 20 20" />',
  "lock-keyhole":
    '<circle cx="12" cy="16" r="1" />\n  <rect x="3" y="10" width="18" height="12" rx="2" />\n  <path d="M7 10V7a5 5 0 0 1 10 0v3" />',
  "lock-keyhole-open":
    '<circle cx="12" cy="16" r="1" />\n  <rect width="18" height="12" x="3" y="10" rx="2" />\n  <path d="M7 10V7a5 5 0 0 1 9.33-2.5" />',
  "align-left": '<path d="M21 5H3" />\n  <path d="M15 12H3" />\n  <path d="M17 19H3" />',
  "align-center": '<path d="M21 5H3" />\n  <path d="M17 12H7" />\n  <path d="M19 19H5" />',
  "align-right": '<path d="M21 5H3" />\n  <path d="M21 12H9" />\n  <path d="M21 19H7" />',
  "align-justify": '<path d="M3 5h18" />\n  <path d="M3 12h18" />\n  <path d="M3 19h18" />',
  bold: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />',
  italic:
    '<line x1="19" x2="10" y1="4" y2="4" />\n  <line x1="14" x2="5" y1="20" y2="20" />\n  <line x1="15" x2="9" y1="4" y2="20" />',
  underline: '<path d="M6 4v6a6 6 0 0 0 12 0V4" />\n  <line x1="4" x2="20" y1="20" y2="20" />',
  strikethrough:
    '<path d="M16 4H9a3 3 0 0 0-2.83 4" />\n  <path d="M14 12a4 4 0 0 1 0 8H6" />\n  <line x1="4" x2="20" y1="12" y2="12" />',
  baseline: '<path d="M4 20h16" />\n  <path d="m6 16 6-12 6 12" />\n  <path d="M8 12h8" />',
  "move-horizontal": '<path d="m18 8 4 4-4 4" />\n  <path d="M2 12h20" />\n  <path d="m6 8-4 4 4 4" />',
  "move-vertical": '<path d="M12 2v20" />\n  <path d="m8 18 4 4 4-4" />\n  <path d="m8 6 4-4 4 4" />',
  "letter-text":
    '<path d="M15 5h6" />\n  <path d="M15 12h6" />\n  <path d="M3 19h18" />\n  <path d="m3 12 3.553-7.724a.5.5 0 0 1 .894 0L11 12" />\n  <path d="M3.92 10h6.16" />',
  "trash-2":
    '<path d="M10 11v6" />\n  <path d="M14 11v6" />\n  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />\n  <path d="M3 6h18" />\n  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />\n  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  "rotate-cw": '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />',
  image:
    '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <circle cx="9" cy="9" r="2" />\n  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
  replace:
    '<path d="M14 4a1 1 0 0 1 1-1" />\n  <path d="M15 10a1 1 0 0 1-1-1" />\n  <path d="M21 4a1 1 0 0 0-1-1" />\n  <path d="M21 9a1 1 0 0 1-1 1" />\n  <path d="m3 7 3 3 3-3" />\n  <path d="M6 10V5a2 2 0 0 1 2-2h2" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />',
  "refresh-cw":
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />\n  <path d="M8 16H3v5" />',
  "rotate-ccw": '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />\n  <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />\n  <path d="M7 3v4a1 1 0 0 0 1 1h7" />',
  "swatch-book":
    '<path d="M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z" />\n  <path d="M16.7 13H19a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7" />\n  <path d="M7 17h.01" />\n  <path d="m11 8 2.3-2.3a2.4 2.4 0 0 1 3.404.004L18.6 7.6a2.4 2.4 0 0 1 .026 3.434L9.9 19.8" />',
  "spell-check":
    '<path d="m20 15-5.5 5.5L12 18" />\n  <path d="m4 16 6-12 5.115 10.23" />\n  <path d="M6 12h8" />',
  "arrow-up-right": '<path d="M7 7h10v10" />\n  <path d="M7 17 17 7" />',
  "arrow-right": '<path d="M5 12h14" />\n  <path d="m12 5 7 7-7 7" />',
  "grid-2x2":
    '<path d="M12 3v18" />\n  <path d="M3 12h18" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />',
  folder:
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />',
  heart:
    '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />',
  "list-filter": '<path d="M2 5h20" />\n  <path d="M6 12h12" />\n  <path d="M9 19h6" />',
  "circle-check": '<circle cx="12" cy="12" r="10" />\n  <path d="m16 9-5.5 5.5L8 12" />',
  paintbrush:
    '<path d="m14.622 17.897-10.68-2.913" />\n  <path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z" />\n  <path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15" />',
  "square-dashed":
    '<path d="M5 3a2 2 0 0 0-2 2" />\n  <path d="M19 3a2 2 0 0 1 2 2" />\n  <path d="M21 19a2 2 0 0 1-2 2" />\n  <path d="M5 21a2 2 0 0 1-2-2" />\n  <path d="M9 3h1" />\n  <path d="M9 21h1" />\n  <path d="M14 3h1" />\n  <path d="M14 21h1" />\n  <path d="M3 9v1" />\n  <path d="M21 9v1" />\n  <path d="M3 14v1" />\n  <path d="M21 14v1" />',
  pencil:
    '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />\n  <path d="m15 5 4 4" />',
  monitor:
    '<rect width="20" height="14" x="2" y="3" rx="2" />\n  <line x1="8" x2="16" y1="21" y2="21" />\n  <line x1="12" x2="12" y1="17" y2="21" />',
  "mountain-snow":
    '<path d="m4.557 12.585 3.161 3.1a1 1 0 0 0 1.475-.082l1.835-2.248a1 1 0 0 1 1.49-.068l1.407 1.438a1 1 0 0 0 1.347.076l3.821-3.114" />\n  <path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.06.135-6 17A1 1 0 0 0 3.001 21h18a1 1 0 0 0 .941-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z" />',
  sun: '<circle cx="12" cy="12" r="4" />\n  <path d="M12 2v2" />\n  <path d="M12 20v2" />\n  <path d="m4.93 4.93 1.41 1.41" />\n  <path d="m17.66 17.66 1.41 1.41" />\n  <path d="M2 12h2" />\n  <path d="M20 12h2" />\n  <path d="m6.34 17.66-1.41 1.41" />\n  <path d="m19.07 4.93-1.41 1.41" />',
  square: '<rect width="18" height="18" x="3" y="3" rx="2" />',
};
