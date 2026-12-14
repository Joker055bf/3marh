export type IconPoint = readonly [cx: number, cy: number, radius: number];

/** Original 3marh drawings: a 24px grid, open arches and one consistent line weight. */
export type IconDefinition = {
  paths: readonly string[];
  accent?: readonly string[];
  solid?: readonly string[];
  circles?: readonly IconPoint[];
  dots?: readonly IconPoint[];
};

const draw = (
  paths: readonly string[],
  details: Omit<IconDefinition, "paths"> = {},
): IconDefinition => ({ paths, ...details });

export const iconSet = {
  building: draw(
    ["M4 20h16", "M5 20V7.5L10 4v16", "M10 9h6.5a2.5 2.5 0 0 1 2.5 2.5V20", "M7.5 9h.01", "M7.5 12.5h.01", "M7.5 16h.01", "M13 20v-4a1.5 1.5 0 0 1 3 0v4"],
    { accent: ["M10 9h6.5a2.5 2.5 0 0 1 2.5 2.5V20h-9Z"] },
  ),
  buildingMark: draw(
    ["M4 20h16", "M6 20V5.5L12 3l6 2.5V20", "M9 8h.01", "M15 8h.01", "M9 11.5h.01", "M15 11.5h.01", "M10 20v-4a2 2 0 0 1 4 0v4"],
    { accent: ["M10 20v-4a2 2 0 0 1 4 0v4Z"] },
  ),
  money: draw(
    ["M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z", "M6 9a2 2 0 0 0 2-2", "M18 15a2 2 0 0 0-2 2", "M9.5 12a2.5 2.5 0 0 1 5 0a2.5 2.5 0 0 1-5 0Z"],
    { accent: ["M9.5 12a2.5 2.5 0 0 1 5 0a2.5 2.5 0 0 1-5 0Z"] },
  ),
  receipt: draw(
    ["M6 3.5h12v17l-3-1.7-3 1.7-3-1.7-3 1.7Z", "M9 8h6", "M9 11.5h6", "M10 16v-1a2 2 0 0 1 4 0v1"],
    { accent: ["M10 16v-1a2 2 0 0 1 4 0v1Z"] },
  ),
  note: draw(
    ["M5 3.5h9l5 5V20H5Z", "M14 3.5V9h5", "M8.5 13h4", "M8.5 16h2", "M14.5 16.5l4.8-4.8 1.2 1.2-4.8 4.8-2 .8Z"],
    { accent: ["M5 3.5h9l5 5V20H5Z"] },
  ),
  clipboard: draw(
    ["M8 5H6a2 2 0 0 0-2 2v13h16V7a2 2 0 0 0-2-2h-2", "M9 3.5h6V7H9Z", "M8 11h8", "M8 15h5", "M10.5 20v-1a1.5 1.5 0 0 1 3 0v1"],
    { accent: ["M9 3.5h6V7H9Z"] },
  ),
  users: draw(
    ["M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z", "M3 20v-2a5.5 5.5 0 0 1 11 0v2", "M15 5a3 3 0 0 1 0 6", "M16 14a5 5 0 0 1 5 5v1"],
    { accent: ["M3 20v-2a5.5 5.5 0 0 1 11 0v2Z"] },
  ),
  bell: draw(
    ["M5 16h14l-2-3V9a5 5 0 0 0-10 0v4Z", "M10 19a2 2 0 0 0 4 0", "M12 2v1"],
    { accent: ["M7 13V9a5 5 0 0 1 10 0v4l2 3H5Z"] },
  ),
  search: draw(
    ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z", "M15.2 15.2 21 21", "M8 10.5h5"],
    { accent: ["M10.5 15.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"] },
  ),
  report: draw(
    ["M4 20V5", "M4 20h16", "M7 16v-3h3v3Z", "M12 16V8h3v8Z", "M17 16V4h3v16"],
    { accent: ["M12 16V8h3v8Z", "M17 16V4h3v16Z"] },
  ),
  warning: draw(
    ["M10.2 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.8 4.2a2 2 0 0 0-3.6 0Z", "M12 9v4"],
    { dots: [[12, 16.5, 1]], accent: ["M10.2 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.8 4.2a2 2 0 0 0-3.6 0Z"] },
  ),
  download: draw(
    ["M12 3v11", "M8 10l4 4 4-4", "M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"],
    { accent: ["M8 10l4 4 4-4-4 1Z"] },
  ),
  chevronLeft: draw(["m14.5 5-7 7 7 7"]),
  plus: draw(["M12 5v14", "M5 12h14"], { accent: ["M10 5h4v14h-4Z"] }),
  edit: draw(
    ["m14.5 5.5 4 4", "M4 20l1-5L16 4a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L9 19Z", "M5 15l4 4"],
    { accent: ["M5 15l4 4-5 1Z"] },
  ),
  cancelled: draw(
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m9 9 6 6", "m15 9-6 6"],
    { accent: ["M12 18.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z"] },
  ),
  complete: draw(
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m7.5 12 3 3 6-6"],
    { accent: ["M12 18.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z"] },
  ),
  partial: draw(
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3 2", "M12 3v2"],
    { accent: ["M12 12V3a9 9 0 0 0 0 18Z"] },
  ),
  undo: draw(["M9 7 4 12l5 5", "M5 12h8a6 6 0 0 1 6 6v1"]),
  trash: draw(
    ["M4 7h16", "M9 3.5h6V7H9Z", "m6 7 1 13h10l1-13", "M10 11v5", "M14 11v5"],
    { accent: ["m7 9 1 9h8l1-9Z"] },
  ),
  user: draw(
    ["M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"],
    { accent: ["M4.5 21v-2a7.5 7.5 0 0 1 15 0v2Z"] },
  ),
  dot: draw([], { dots: [[12, 12, 2.25]] }),
  home: draw(
    ["m3 11 9-8 9 8", "M5.5 9.5V21h13V9.5", "M10 21v-5a2 2 0 0 1 4 0v5"],
    { accent: ["M10 21v-5a2 2 0 0 1 4 0v5Z"] },
  ),
  settings: draw(
    ["M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z", "M12 2.5v2", "M12 19.5v2", "m4.6 4.6 1.4 1.4", "m18 18 1.4 1.4", "M2.5 12h2", "M19.5 12h2", "m4.6 19.4 1.4-1.4", "m18 6 1.4-1.4", "M8 3.8 9 5.5", "m15 18.5 1 1.7", "m3.8 16 1.7-1", "m18.5 9 1.7-1", "M3.8 8l1.7 1", "m18.5 15 1.7 1", "M8 20.2l1-1.7", "M15 5.5l1-1.7"],
    { circles: [[12, 12, 7.25]] },
  ),
  message: draw(
    ["M4 4h16v12a4 4 0 0 1-4 4H9l-5 2Z", "M8 9h8", "M8 13h5"],
    { accent: ["M4 4h16v12a4 4 0 0 1-4 4H9l-5 2Z"] },
  ),
  logout: draw(["M10 4H5v16h5", "M14 8l4 4-4 4", "M8 12h10"]),
  arrowLeft: draw(["M20 12H4", "m10 6-6 6 6 6"]),
  calendar: draw(
    ["M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z", "M7 2v4", "M17 2v4", "M3 9h18", "M7 13h.01", "M12 13h.01", "M17 13h.01", "M7 17h.01", "M12 17h.01"],
    { accent: ["M3 9h18v11H3Z"] },
  ),
  lock: draw(
    ["M5 10h14v11H5Z", "M8 10V7a4 4 0 0 1 8 0v3", "M10.5 21v-3a1.5 1.5 0 0 1 3 0v3"],
    { accent: ["M5 10h14v11H5Z"] },
  ),
  chevronDown: draw(["m5 8.5 7 7 7-7"]),
  chevronRight: draw(["m9.5 5 7 7-7 7"]),
  close: draw(["m6 6 12 12", "m18 6-12 12"]),
  sun: draw(
    ["M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M12 2v2", "M12 20v2", "M2 12h2", "M20 12h2", "m5 5 1.4 1.4", "m17.6 17.6 1.4 1.4", "m5 19 1.4-1.4", "m17.6 6.4 1.4-1.4"],
    { accent: ["M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"] },
  ),
  moon: draw(
    ["M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z", "M16 4v3", "M14.5 5.5h3"],
    { accent: ["M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"] },
  ),
  database: draw(
    ["M4 6c0-2 16-2 16 0s-16 2-16 0Z", "M4 6v6c0 2 16 2 16 0V6", "M4 12v6c0 2 16 2 16 0v-6", "M8 10h.01", "M8 16h.01"],
    { accent: ["M4 12v6c0 2 16 2 16 0v-6c0 2-16 2-16 0Z"] },
  ),
  phone: draw(
    ["M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z", "M9 4h6", "M10 19v-1a2 2 0 0 1 4 0v1"],
    { accent: ["M10 19v-1a2 2 0 0 1 4 0v1Z"] },
  ),
  mail: draw(
    ["M4 5h16a1 1 0 0 1 1 1v13H3V6a1 1 0 0 1 1-1Z", "m4 7 8 6 8-6", "M10 19v-2a2 2 0 0 1 4 0v2"],
    { accent: ["M10 19v-2a2 2 0 0 1 4 0v2Z"] },
  ),
  upload: draw(["M12 15V4", "m8 8 4-4 4 4", "M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"]),
  units: draw(
    ["M4 3h7v7H4Z", "M13 3h7v7h-7Z", "M4 13h7v8H4Z", "M13 13h7v8h-7Z"],
    { accent: ["M13 3h7v7h-7Z", "M4 13h7v8H4Z"] },
  ),
  share: draw(
    ["M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "m8.7 10.7 6.6-3.4", "m8.7 13.3 6.6 3.4"],
    { dots: [[18, 5, 1], [6, 12, 1], [18, 19, 1]] },
  ),
  alert: draw(
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v6"],
    { dots: [[12, 16.5, 1]] },
  ),
  send: draw(
    ["m3 3 18 9-18 9 3-9Z", "M6 12h15"],
    { accent: ["m3 3 18 9-18 9 3-9Z"] },
  ),
  info: draw(
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 11v6"],
    { dots: [[12, 7.5, 1]], accent: ["M12 18.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z"] },
  ),
  income: draw(["M8 3v17", "m4 16 4 4 4-4", "M16 21V4", "m12 8 4-4 4 4"]),
  identity: draw(
    ["M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z", "M9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M5.5 17v-1a3.5 3.5 0 0 1 7 0v1", "M15 9h3", "M15 13h3", "M15 17h2"],
    { accent: ["M5.5 17v-1a3.5 3.5 0 0 1 7 0v1Z"] },
  ),
  camera: draw(
    ["M8 6 9.5 3h5L16 6h4a1 1 0 0 1 1 1v13H3V7a1 1 0 0 1 1-1Z", "M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
    { accent: ["M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"] },
  ),
  image: draw(
    ["M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z", "m3 17 5-5 4 4 3-3 6 6", "M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"],
    { accent: ["m3 17 5-5 4 4 3-3 6 6v2H3Z"] },
  ),
  userEdit: draw(
    ["M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M2.5 21v-2a7.5 7.5 0 0 1 11-6.7", "m14 20 1-4 5-5 2 2-5 5Z", "m15 16 2 2"],
    { accent: ["m14 20 1-4 2 2Z"] },
  ),
  check: draw(["m5 12 4 4L19 6"]),
  arrowUpLeft: draw(["M17 17 7 7", "M17 7H7v10"]),
  help: draw(
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4"],
    { dots: [[12, 16.5, 1]] },
  ),
  layers: draw(
    ["m12 3 9 5-9 5-9-5Z", "m3 12 9 5 9-5", "m3 16 9 5 9-5"],
    { accent: ["m12 3 9 5-9 5-9-5Z"] },
  ),
  sliders: draw(["M4 7h6", "M14 7h6", "M4 17h10", "M18 17h2"], { circles: [[12, 7, 2], [16, 17, 2]] }),
  sparkles: draw(
    ["m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z", "m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"],
    { accent: ["m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z"] },
  ),

  // Same style, drawn for spots the pack has no drawing for.
  eye: draw(
    ["M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
    { accent: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"] },
  ),
  eyeOff: draw(
    ["M10.6 5.1A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-2.4 3.3", "M6.6 6.6C3.9 8.4 2.5 12 2.5 12s3.5 7 9.5 7a9.3 9.3 0 0 0 5.4-1.6", "M9.9 9.9a3 3 0 0 0 4.2 4.2", "m3 3 18 18"],
  ),
  document: draw(
    ["M5 3.5h9l5 5V20H5Z", "M14 3.5V9h5", "M8.5 13h7", "M8.5 16h5"],
    { accent: ["M5 3.5h9l5 5V20H5Z"] },
  ),
  shield: draw(
    ["M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6Z", "m9 12 2 2 4-4"],
    { accent: ["M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6Z"] },
  ),
} satisfies Record<string, IconDefinition>;
