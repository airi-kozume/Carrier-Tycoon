import type { State } from "./types.js";
export interface UI {
  s: State;
  tab: string;
  sheet: string;
  btn: (
    label: string,
    fn: () => void,
    cls?: string,
    disabled?: boolean,
  ) => string;
  open: (sheet: string) => void;
  close: () => void;
  confirm: (title: string, body: string, fn: () => void) => void;
  toast: (message: string) => void;
}
const paths: Record<string, string> = {
  tower:
    "M10 9a3 3 0 1 1 4 0L18 22M6 22l5-14M8 17h8M6 3q-4 4 0 9M18 3q4 4 0 9M9 21l6-4",
  phone: "M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2",
  users:
    "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-5 7-5t7 5v2M17 5q5 3 0 6M19 15q3 1 3 5",
  cash: "M21 9V6H4q-2 0-1-2l14-2v4M3 5v14q0 2 2 2h16v-5M22 11h-5a2 2 0 0 0 0 5h5z",
  news: "M5 20h14a2 2 0 0 0 2-2V4H7v14a2 2 0 1 1-4 0V9M11 8h6M11 12h6M11 16h3",
  research: "M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8",
  award:
    "M7 3h10v6a5 5 0 0 1-10 0zM7 5H2q0 7 6 7M17 5h5q0 7-6 7M12 15v5M7 21h10",
  settings:
    "M9 5l1-3h4l1 3 3 0 2 3-1 3 2 2-1 4-3 1-2 3h-5l-2-3-3-1-2-4 2-3-1-3 2-2zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20V7",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  arrow: "M9 6l6 6-6 6",
  plus: "M5 12h14M12 5v14",
  check: "M4 13l5 5L20 6",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7z",
  alert: "M12 3 2 21h20zM12 10v4m0 3v.3",
  calendar: "M3 6h18v15H3zM7 3v5M17 3v5M3 11h18",
  close: "M6 6l12 12M6 18 18 6",
  home: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  up: "M3 17l7-7 4 4 7-9m-6 0h6v6",
  down: "M3 6l7 7 4-4 7 9m-6 0h6v-6",
  smile: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M9 9v1M15 9v1",
  pin: "M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  bell: "M3 18h18l-2-4V9a7 7 0 0 0-14 0v5zM10 21h4",
  moon: "M21 14A10 10 0 0 1 10 2a10 10 0 1 0 11 12",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  play: "M7 4l12 8-12 8z",
  fast: "M2 5l10 7-10 7zM12 5l10 7-10 7z",
  dollar: "M12 2v20M18 7q-1-3-6-3C4 4 4 12 12 12s8 8 0 8q-5 0-6-3",
};
export function icon(name: string) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="${["play", "fast", "pause"].includes(name) ? "currentColor" : "none"}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name] || paths.news}"/></svg>`;
}
