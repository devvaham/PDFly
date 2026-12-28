/**
 * The picture at the head of each country calendar: a sky, a landmark and the
 * month's season, all drawn as vectors so nothing is downloaded or licensed.
 */
import { clip, endPath, popGraphicsState, pushGraphicsState, rectangle, rgb, type PDFPage } from "pdf-lib";

export type SceneCountry = "US" | "UK" | "CA" | "AU" | "IN";
type Season = "winter" | "spring" | "summer" | "autumn" | "monsoon";

export const hex = (h: string) =>
  rgb(...(h.match(/\w\w/g)!.map((x) => parseInt(x, 16) / 255) as [number, number, number]));

export function season(country: SceneCountry, month: number): Season {
  if (country === "IN") {
    return (["winter", "spring", "spring", "summer", "summer", "monsoon", "monsoon", "monsoon", "monsoon", "autumn", "autumn", "winter"] as const)[month - 1];
  }
  // Australia runs half a year ahead of the other four.
  const north = country === "AU" ? ((month + 5) % 12) + 1 : month;
  return north === 12 || north <= 2 ? "winter" : north <= 5 ? "spring" : north <= 8 ? "summer" : "autumn";
}

/** Months whose sky is a night with fireworks, for the festival each country keeps. */
const NIGHTS: Record<SceneCountry, number[]> = { US: [7, 12], UK: [11, 12], CA: [7, 12], AU: [1, 12], IN: [10] };

const SKIES: Record<Season | "night", [string, string]> = {
  winter: ["#8FB6D9", "#E8F1F8"],
  spring: ["#9FD3E6", "#FDEBE3"],
  summer: ["#4FA8E0", "#FFE7B0"],
  autumn: ["#F0A35E", "#FBE3B8"],
  monsoon: ["#5F7486", "#B9C8D0"],
  night: ["#0B1433", "#3A2F66"],
};

const HILLS: Record<Season, [string, string]> = {
  winter: ["#C9DAE8", "#F4F8FB"],
  spring: ["#8CC084", "#5E9E5A"],
  summer: ["#6FAF5B", "#3F8A45"],
  autumn: ["#C9813A", "#9A5A2B"],
  monsoon: ["#4F8A62", "#2F6B48"],
};

interface Box { x: number; top: number; w: number; h: number }

export function drawScene(page: PDFPage, box: Box, country: SceneCountry, month: number) {
  const { x, w, h } = box;
  const top = page.getHeight() - box.top;
  const when = season(country, month);
  const night = NIGHTS[country].includes(month);
  // Everything below is laid out on a 531 x 200 canvas and scaled to the box.
  const k = w / 531;
  const H = h / k;
  const path = (d: string, color: string, opacity = 1) =>
    page.drawSvgPath(d, { x, y: top, scale: k, color: hex(color), opacity });
  const dot = (cx: number, cy: number, r: number, color: string, opacity = 1) =>
    page.drawCircle({ x: x + cx * k, y: top - cy * k, size: r * k, color: hex(color), opacity });
  const box2 = (l: number, t: number, bw: number, bh: number, color: string, opacity = 1) =>
    path(`M${l} ${t} h${bw} v${bh} h${-bw} Z`, color, opacity);
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, thickness: number, opacity = 1) =>
    page.drawLine({
      start: { x: x + x1 * k, y: top - y1 * k }, end: { x: x + x2 * k, y: top - y2 * k },
      thickness: thickness * k, color: hex(color), opacity,
    });
  // Repeatable scatter, so the same month always draws the same picture.
  let seed = month * 97 + country.charCodeAt(0);
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

  page.pushOperators(pushGraphicsState(), rectangle(x, top - h, w, h), clip(), endPath());

  // Sky, as thin bands blending one colour into the other.
  const [from, to] = SKIES[night ? "night" : when];
  const mix = (a: string, b: string, t: number) =>
    "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
  for (let i = 0; i < 40; i++) box2(0, (i * H) / 40, 531, H / 40 + 1, mix(from, to, i / 39));

  if (night) {
    for (let i = 0; i < 70; i++) dot(rand() * 531, rand() * H * 0.6, 0.5 + rand(), "#FFFFFF", 0.7);
    dot(470, 34, 17, "#F6F1D5");
    dot(478, 29, 15, mix(from, to, 0.15));
    const bursts: [number, number, number, string][] = [[110, 58, 40, "#FFC857"], [235, 40, 30, "#FF6B8A"], [360, 66, 34, "#7FD4E8"]];
    // The greeting card's sky is tall: a second volley fills it.
    if (H > 260) bursts.push([180, H * 0.4, 46, "#FF6B8A"], [400, H * 0.34, 32, "#FFC857"], [290, H * 0.55, 26, "#7FD4E8"]);
    for (const [cx, cy, r, c] of bursts) {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const len = i % 2 ? r : r * 0.68;
        line(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25, cx + Math.cos(a) * len, cy + Math.sin(a) * len, c, 1.4);
        dot(cx + Math.cos(a) * len, cy + Math.sin(a) * len, 1.9, c);
      }
    }
  } else if (when !== "monsoon") {
    const sun = when === "winter" ? "#FFF6DA" : when === "autumn" ? "#FFD27A" : "#FFDD57";
    dot(440, 52, 40, sun, 0.3);
    dot(440, 52, 25, sun);
  }
  if (!night && when !== "winter") {
    for (const [cx, cy, s] of [[90, 40, 1], [300, 28, 0.7]]) {
      const c = when === "monsoon" ? "#44566B" : "#FFFFFF";
      for (const [dx, dy, r] of [[0, 0, 16], [18, -7, 19], [38, 0, 15], [20, 4, 18]]) dot(cx + dx * s, cy + dy * s, r * s, c, when === "monsoon" ? 0.9 : 0.85);
    }
  }

  const ground = H - 46;
  const [far, near] = HILLS[when];
  const shade = (c: string) => (night ? mix(c, "#101A38", 0.55) : c);
  const hill = (base: number, lift: number, color: string) =>
    path(`M0 ${H} L0 ${base} C90 ${base - lift} 170 ${base + lift * 0.4} 270 ${base - lift * 0.3} C370 ${base - lift} 450 ${base + lift * 0.5} 531 ${base - lift * 0.4} L531 ${H} Z`, shade(color));
  const pine = (px: number, base: number, size: number, color: string) => {
    path(`M${px - size * 0.45} ${base} L${px} ${base - size * 0.65} L${px + size * 0.45} ${base} Z`, shade(color));
    path(`M${px - size * 0.34} ${base - size * 0.35} L${px} ${base - size} L${px + size * 0.34} ${base - size * 0.35} Z`, shade(color));
    if (when === "winter") path(`M${px - size * 0.12} ${base - size * 0.78} L${px} ${base - size} L${px + size * 0.12} ${base - size * 0.78} Z`, "#FFFFFF");
  };
  const tree = (px: number, base: number, size: number) => {
    const crown = { winter: "#DCE8F0", spring: "#F3A7C0", summer: "#2F7A3D", autumn: "#D9601E", monsoon: "#2E7D46" }[when];
    box2(px - size * 0.07, base - size * 0.6, size * 0.14, size * 0.6, shade("#6B4A33"));
    for (const [dx, dy, r] of [[0, -0.85, 0.3], [-0.24, -0.66, 0.24], [0.24, -0.66, 0.24]]) dot(px + dx * size, base + dy * size, r * size, shade(crown));
  };
  const window_ = (l: number, t: number) => box2(l, t, 4, 6, night ? "#FFD76A" : "#EAF4FB", night ? 1 : 0.7);

  if (country === "US") {
    hill(ground - 6, 26, far);
    for (const [l, bw, bh] of [[250, 26, 62], [280, 20, 94], [303, 30, 74], [337, 18, 112], [358, 28, 86], [390, 22, 58], [415, 32, 78]]) {
      box2(l, ground - bh + 14, bw, bh, shade(night ? "#27324F" : "#4A5D7A"));
      for (let wy = ground - bh + 22; wy < ground; wy += 13) for (let wx = l + 5; wx < l + bw - 6; wx += 9) if (rand() > 0.35) window_(wx, wy);
    }
    box2(345, ground - 108, 2, 12, shade("#4A5D7A"));
    hill(ground + 24, 14, near);
    for (const px of [40, 68, 100, 190]) tree(px, ground + 30 + rand() * 8, 30 + rand() * 14);
  } else if (country === "UK") {
    hill(ground - 8, 34, far);
    // Clock tower and cottages.
    const t = ground - 100;
    box2(372, t + 22, 30, 96, shade("#B79A63"));
    box2(368, t + 20, 38, 34, shade("#C9AE76"));
    path(`M368 ${t + 20} L387 ${t - 14} L406 ${t + 20} Z`, shade("#3E4F5E"));
    dot(387, t + 37, 12, night ? "#FFE9A8" : "#FFFDF4");
    line(387, t + 37, 387, t + 29, "#222222", 1.6);
    line(387, t + 37, 393, t + 39, "#222222", 1.6);
    for (const [l, c] of [[300, "#E9DCC3"], [418, "#D9C7A5"], [460, "#E9DCC3"]] as const) {
      box2(l, ground - 4, 34, 24, shade(c));
      path(`M${l - 4} ${ground - 4} L${l + 17} ${ground - 24} L${l + 38} ${ground - 4} Z`, shade("#8C3B2E"));
      window_(l + 7, ground + 4);
      window_(l + 22, ground + 4);
    }
    hill(ground + 26, 16, near);
    for (const px of [56, 92, 150, 250]) tree(px, ground + 30 + rand() * 10, 28 + rand() * 18);
  } else if (country === "CA") {
    for (const [px, ph, pw] of [[110, 108, 120], [230, 84, 100], [360, 122, 130], [470, 90, 100]]) {
      path(`M${px - pw} ${ground + 16} L${px} ${ground - ph} L${px + pw} ${ground + 16} Z`, shade("#5B7391"));
      path(`M${px - pw * 0.24} ${ground - ph * 0.72} L${px} ${ground - ph} L${px + pw * 0.24} ${ground - ph * 0.72} L${px + 6} ${ground - ph * 0.62} L${px - 8} ${ground - ph * 0.74} Z`, "#FFFFFF");
    }
    box2(0, ground + 12, 531, H, shade(when === "winter" ? "#BFD9EA" : "#3D7FA6"));
    for (let i = 0; i < 9; i++) line(60 + rand() * 400, ground + 20 + rand() * 20, 90 + rand() * 400, ground + 20 + rand() * 20, "#FFFFFF", 1, 0.45);
    hill(ground + 36, 10, near);
    for (let px = 8; px < 180; px += 17) pine(px + rand() * 6, ground + 42, 26 + rand() * 30, "#2F5D45");
    for (let px = 392; px < 531; px += 17) pine(px + rand() * 6, ground + 42, 24 + rand() * 28, "#2F5D45");
  } else if (country === "AU") {
    path(`M200 ${ground + 14} L222 ${ground - 34} C240 ${ground - 56} 262 ${ground - 48} 286 ${ground - 58} C316 ${ground - 68} 340 ${ground - 52} 368 ${ground - 60} C398 ${ground - 68} 424 ${ground - 50} 444 ${ground - 36} L478 ${ground + 14} Z`, shade("#B5532B"));
    for (const px of [250, 290, 335, 385, 425]) line(px, ground - 44, px - 6, ground + 6, shade("#8F3D1F"), 2.4, 0.6);
    hill(ground + 14, 8, when === "winter" ? "#C98F52" : "#D9984F");
    hill(ground + 32, 12, when === "spring" ? "#8E9E4E" : "#B5712F");
    // A gum tree.
    path(`M62 ${ground + 36} C70 ${ground} 58 ${ground - 30} 74 ${ground - 62} L80 ${ground - 60} C68 ${ground - 30} 82 ${ground} 74 ${ground + 36} Z`, shade("#EDE0CC"));
    line(72, ground - 26, 104, ground - 56, shade("#EDE0CC"), 4);
    line(70, ground - 40, 40, ground - 66, shade("#EDE0CC"), 3);
    for (const [cx, cy, r] of [[78, -76, 24], [108, -62, 20], [38, -72, 19], [58, -84, 17], [96, -82, 15]]) dot(cx, ground + cy, r, shade("#6E8F6A"), 0.95);
    for (let i = 0; i < 26; i++) dot(150 + rand() * 370, ground + 20 + rand() * 24, 3 + rand() * 4, shade("#6E7F4A"));
  } else {
    hill(ground - 4, 22, far);
    // A domed monument with four minarets.
    const c = shade(night ? "#C9BFD9" : "#FBF6EE");
    const base = ground + 22;
    box2(278, base - 14, 188, 16, c);
    box2(322, base - 62, 100, 50, c);
    path(`M344 ${base - 62} C326 ${base - 92} 352 ${base - 112} 372 ${base - 124} C392 ${base - 112} 418 ${base - 92} 400 ${base - 62} Z`, c);
    line(372, base - 124, 372, base - 140, "#D4A017", 2.4);
    for (const cx of [330, 414]) {
      dot(cx, base - 68, 11, c);
      box2(cx - 11, base - 68, 22, 8, c);
    }
    for (const cx of [290, 310, 434, 454]) {
      box2(cx - 4, base - 92, 8, 80, c);
      dot(cx, base - 94, 6.5, c);
    }
    path(`M360 ${base - 12} L360 ${base - 38} C360 ${base - 52} 384 ${base - 52} 384 ${base - 38} L384 ${base - 12} Z`, shade("#8A6A8F"));
    hill(ground + 30, 10, near);
    for (const px of [44, 84, 128, 220, 500]) tree(px, ground + 34 + rand() * 8, 30 + rand() * 16);
    if (month === 1 || month === 8) {
      // Kites: Makar Sankranti and Independence Day.
      for (const [kx, ky, kc] of [[90, 40, "#FF9933"], [180, 66, "#E23D6D"], [250, 30, "#138808"]] as const) {
        path(`M${kx} ${ky - 18} L${kx + 14} ${ky} L${kx} ${ky + 18} L${kx - 14} ${ky} Z`, kc);
        line(kx, ky + 18, kx - 26, ky + 70, "#333333", 0.8, 0.6);
      }
    }
    if (month === 3) {
      // Holi.
      for (let i = 0; i < 90; i++) {
        const cx = [90, 180, 250][i % 3];
        dot(cx + (rand() - 0.5) * 90, 55 + (rand() - 0.5) * 70, 1.5 + rand() * 6, ["#E91E63", "#FFC107", "#00BCD4"][i % 3], 0.75);
      }
    }
    if (month === 10) {
      // Diyas for Diwali.
      for (let px = 24; px < 531; px += 46) {
        path(`M${px - 11} ${H - 14} C${px - 8} ${H - 4} ${px + 8} ${H - 4} ${px + 11} ${H - 14} Z`, "#B5562B");
        path(`M${px} ${H - 32} C${px + 7} ${H - 21} ${px + 4} ${H - 15} ${px} ${H - 15} C${px - 4} ${H - 15} ${px - 7} ${H - 21} ${px} ${H - 32} Z`, "#FFC857");
      }
    }
  }

  // The season, falling over everything.
  if (when === "winter" && country !== "AU" && country !== "IN") {
    for (let i = 0; i < 110; i++) dot(rand() * 531, rand() * H, 0.8 + rand() * 1.8, "#FFFFFF", 0.9);
  } else if (when === "monsoon" && month !== 8) {
    for (let i = 0; i < 90; i++) {
      const rx = rand() * 560;
      const ry = 20 + rand() * (H - 30);
      line(rx, ry, rx - 5, ry + 13, "#E3F0F8", 0.9, 0.75);
    }
  } else if ((when === "spring" || when === "autumn") && !night && month !== 3) {
    const colors = when === "spring" ? ["#F48FB1", "#FFFFFF"] : ["#C0392B", "#E67E22", "#B9770E"];
    for (let i = 0; i < 34; i++) {
      const px = rand() * 531;
      const py = rand() * H * 0.8;
      const c = colors[i % colors.length];
      if (when === "spring") dot(px, py, 2 + rand() * 2, c, 0.9);
      else path(`M${px} ${py} C${px + 7} ${py - 5} ${px + 11} ${py + 2} ${px + 8} ${py + 7} C${px + 3} ${py + 7} ${px - 1} ${py + 5} ${px} ${py} Z`, c, 0.9);
    }
  }

  page.pushOperators(popGraphicsState());
}
