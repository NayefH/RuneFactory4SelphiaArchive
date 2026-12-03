const paths = {
  shipping:
    '<path d="m3 7 9-4 9 4v13l-9 3-9-3Z"/><path d="m3 7 9 4 9-4M12 11v12M7 5l9 4"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>',
  item: '<path d="m12 3 9 9-9 9-9-9Z"/><path d="M3 12h18M12 3l-4 9 4 9 4-9Z"/>',
  recipe:
    '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
  monster:
    '<ellipse cx="7" cy="6" rx="2" ry="3"/><ellipse cx="17" cy="6" rx="2" ry="3"/><ellipse cx="3.5" cy="12" rx="1.5" ry="2.5"/><ellipse cx="20.5" cy="12" rx="1.5" ry="2.5"/><path d="M6 19c0-3 3-7 6-7s6 4 6 7c0 3-4 1-6 1s-6 2-6-1Z"/>',
  saved:
    '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  fishing:
    '<path d="M15 3v12a6 6 0 0 1-12 0v-3l4 4"/><circle cx="15" cy="5" r="2"/><path d="M17 5h4"/>',
  crafting:
    '<path d="m14 4 6 6-3 3-6-6Zm-1 5L3 19l2 2L15 11M14 4l2-2 6 6-2 2"/>',
  bosses: '<path d="m3 6 4 4 5-7 5 7 4-4-2 13H5Z"/><path d="M5 16h14"/>',
  map: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  characters:
    '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 3a4 4 0 0 1 0 8m2 3a6 6 0 0 1 3 5v2"/>',
};

export function navigationIcon(tab) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[tab] || paths.item}</svg>`;
}
