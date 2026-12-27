"use strict";

const MathIcons = (() => {
  const figures = {
    blocks:'<rect x="9" y="32" width="13" height="13" rx="3" fill="#ffd181"/><rect x="25" y="32" width="13" height="13" rx="3" fill="#ffd181"/><rect x="17" y="16" width="13" height="13" rx="3" fill="#ffd181"/><path d="M43 12h10m-5-5v10" stroke-linecap="round"/>',
    group:'<circle cx="17" cy="14" r="5" fill="#9cdbcf"/><path d="m31 10 5 9H26z" fill="#ffd181"/><circle cx="41" cy="14" r="5" fill="#9cdbcf"/><path d="M10 28h17v17H10zm21 0h17v17H31z" fill="#fff"/><circle cx="18.5" cy="36" r="4" fill="#9cdbcf"/><path d="m39 32 4 8h-8Z" fill="#ffd181"/>',
    order:'<circle cx="12" cy="27" r="6" fill="#fff"/><circle cx="28" cy="27" r="7" fill="#ffd181"/><circle cx="44" cy="27" r="6" fill="#fff"/><path d="M28 11v7m-3-3 3 3 3-3M8 43h41" fill="none"/>',
    combine:'<path d="M10 13h14v14H10zm22 0h14v14H32z" fill="#ffd181"/><rect x="12" y="32" width="32" height="14" rx="3" fill="#fff"/><circle cx="22" cy="39" r="3" fill="#9cdbcf"/><circle cx="34" cy="39" r="3" fill="#9cdbcf"/>',
    subtract:'<path d="M8 24h39v19H8z" fill="#fff"/><circle cx="16" cy="33" r="4" fill="#9cdbcf"/><circle cx="27" cy="33" r="4" fill="#9cdbcf"/><path d="M37 33h6m-3-10V12m-3 3 3-3 3 3" fill="none"/>',
    shape:'<path d="M8 41 22 13l14 28Z" fill="#ffd181" stroke-linejoin="round"/><rect x="32" y="27" width="18" height="18" rx="2" fill="#9cdbcf"/><circle cx="44" cy="14" r="6" fill="#e7d7fa"/>',
    solids:'<path d="m13 24 16-8 17 8v17l-17 8-16-8Z" fill="#9cdbcf"/><path d="m13 24 16 8 17-8M29 32v17" fill="none" stroke-linejoin="round"/><circle cx="43" cy="11" r="5" fill="#ffd181"/>',
    ruler:'<path d="M8 26h40v17H8z" fill="#ffd181" stroke-linejoin="round"/><path d="M14 26v9m7-9v5m7-5v9m7-9v5m7-5v9" fill="none"/><path d="M15 16h26m-24-3-3 3 3 3m22-6 3 3-3 3" fill="none" stroke-linecap="round"/>',
    clock:'<circle cx="28" cy="28" r="19" fill="#fff"/><path d="M28 13v3m15 12h-3m-12 15v-3m-15-12h3" stroke-linecap="round"/><path d="M28 20v9l9 4" fill="none" stroke="#128570" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="28" r="2" fill="#ffd181"/>',
    chart:'<path d="M11 11v34h37" fill="none" stroke-linecap="round"/><path d="M17 31h7v11h-7z" fill="#ffd181"/><path d="M28 22h7v20h-7z" fill="#9cdbcf"/><path d="M39 13h7v29h-7z" fill="#e7d7fa"/>',
    fraction:'<path d="M28 28V10a18 18 0 0 0-18 18Z" fill="#ffd181"/><path d="M28 10a18 18 0 0 1 18 18H28Zm18 18a18 18 0 0 1-18 18V28ZM28 46a18 18 0 0 1-18-18h18Z" fill="#fff"/>',
    ratio:'<path d="M12 19h31v11H12zm0 11h20v11H12z" fill="#9cdbcf"/><path d="M12 19h10v11H12zm0 11h10v11H12z" fill="#ffd181"/><path d="M31 19v11" fill="none"/>',
    water:'<path d="M13 14h30l-3 31H16z" fill="#fff" stroke-linejoin="round"/><path d="M15 29h26l-1 16H16z" fill="#9cdbcf"/><path d="M31 22h10m-7 7h7m-10 7h9" fill="none"/>',
    review:'<rect x="12" y="13" width="32" height="36" rx="5" fill="#fff"/><rect x="21" y="8" width="14" height="9" rx="3" fill="#ffd181"/><path d="m19 30 6 6 12-13" fill="none" stroke="#187966" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const actions = {
    play:'<path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none"/>',
    resume:'<path d="M6 5v14m6-14 10 7-10 7Z" fill="none"/>',
    tap:'<path d="M10 11V6a2 2 0 0 1 4 0v6l4 1a2 2 0 0 1 1.5 2.4L18 21h-7l-5-6a2 2 0 0 1 3-2l1 1" fill="none"/>',
    move:'<path d="M3 12h18m-14-4-4 4 4 4m10-8 4 4-4 4" fill="none"/>',
    again:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6" fill="none"/>',
    choose:'<path d="m9 5 7 7-7 7" fill="none"/>',
    book:'<path d="M3 5c4-2 7-1 9 1 2-2 5-3 9-1v13c-4-2-7-1-9 1-2-2-5-3-9-1zM12 6v13" fill="none"/>',
    listen:'<path d="M3 9v6h4l4 4V5L7 9Zm12-1c2 2 2 6 0 8m3-11c4 4 4 10 0 14" fill="none"/>',
  };
  const svg = (box,body) => '<svg class="math-icon" viewBox="0 0 '+box+' '+box+'" aria-hidden="true" focusable="false" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const action = id => svg(24,actions[id]);
  const grade = level => svg(36,
    '<path d="M3 11c6-3 11-2 15 1 4-3 9-4 15-1v17c-6-3-11-2-15 1-4-3-9-4-15-1z" fill="#fff"/><path d="M18 12v17" fill="none"/>'+
    Array.from({length:level},(_,i)=>'<circle cx="'+(i<3?8:22)+'" cy="'+(16+i%3*4)+'" r="1.25" stroke="none" fill="currentColor"/>').join(""));

  function kind(id, group) {
    if (/review|checkup/.test(id)) return "review";
    if (/^(group|share-equally|make-units)$/.test(id)) return "group";
    if (/ordinal|relative-place/.test(id)) return "order";
    if (/^combine$|^equation-scene$|^make-ten$/.test(id)) return "combine";
    if (/^(remain|borrow|take-ten)$/.test(id)) return "subtract";
    if (/^(half|minutes|time|time-calc|day-span)$/.test(id)) return "clock";
    if (/fraction/.test(id)) return "fraction";
    if (/ratio|proportion|speed|times-comparison/.test(id)) return "ratio";
    if (/^(water|capacity)$/.test(id)) return "water";
    if (/^box$|solid|volume|prism/.test(id)) return "solids";
    if (/length|measure|^ruler$|weight/.test(id)) return "ruler";
    if (/shape|circle|angle|tiling|tile|triangle|rectangle|congruence/.test(id)) return "shape";
    if (/graph|chart|sort|table|average|record|cases|conditions|classification|investigation|paired/.test(id)) return "chart";
    if (/図形|かたち/.test(group)) return "shape";
    return "blocks";
  }
  const unit = (id, group) => {
    const name = kind(id,group);
    return '<span class="math-illustration" data-figure="'+name+'">'+svg(56,figures[name])+'</span>';
  };

  return { action, grade, unit };
})();
