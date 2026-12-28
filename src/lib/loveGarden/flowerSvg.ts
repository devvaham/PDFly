// The four flowers drawn flat, as SVG markup, so the page and the downloaded game file share them.

const turns = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => (i * 360) / n + offset);
/** A petal pointing up from the middle, round-ended or pointed. */
const petal = (len: number, wide: number, point: boolean) =>
  point
    ? `M0 0Q${wide * 1.4} ${-len * 0.55} 0 ${-len}Q${-wide * 1.4} ${-len * 0.55} 0 0Z`
    : `M0 0C${wide} ${-len * 0.25} ${wide * 1.25} ${-len} 0 ${-len}C${-wide * 1.25} ${-len} ${-wide} ${-len * 0.25} 0 0Z`;
/** A ring of petals, each with a paler middle so it looks curved. */
const ring = (angles: number[], len: number, wide: number, fill: string, point: boolean, pale = 0.28) =>
  angles
    .map((a) => `<g transform="rotate(${a})"><path d="${petal(len, wide, point)}" fill="${fill}" stroke="#7a1f3d" stroke-opacity=".18" stroke-width=".5"/><path d="${petal(len * 0.72, wide * 0.5, point)}" fill="#fff" opacity="${pale}"/></g>`)
    .join("");

const eye = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2.1" fill="#3A2430"/><circle cx="${x + 0.55}" cy="${y - 0.8}" r=".65" fill="#fff"/>`;
const blush = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="1.1" fill="#FF6F96" opacity=".65"/>`;

/** Inner markup for an svg with viewBox "-20 -20 40 40". `hex` comes from PETALS, `kind` follows KINDS. */
export function flowerSvg(hex: string, kind: number, open: boolean) {
  if (!open)
    return (
      `<path d="M0 -15C9 -11 12 -1 10 5C8 12 -8 12 -10 5C-12 -1 -9 -11 0 -15Z" fill="${hex}"/>` +
      `<path d="M-3 -11C-8 -5 -8 2 -6 6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M-5.6 0q2 -2.4 4 0M1.6 0q2 -2.4 4 0" fill="none" stroke="#3A2430" stroke-width="1.2" stroke-linecap="round"/>` +
      blush(-6, 3) + blush(6, 3) +
      `<path d="M0 18C-13 17 -15 6 -12 0C-8 8 -3 9 0 7C3 9 8 8 12 0C15 6 13 17 0 18Z" fill="#63B56A"/>`
    );
  const face = (y: number, scale = 1) =>
    `<g transform="translate(0 ${y}) scale(${scale})">` +
    eye(-3.1, -1) + eye(3.1, -1) + blush(-5.4, 2.2) + blush(5.4, 2.2) +
    `<path d="M-2.4 2.4Q0 5.8 2.4 2.4" fill="none" stroke="#3A2430" stroke-width="1.2" stroke-linecap="round"/></g>`;
  // A tulip is a cup with three points; its face sits right on the petals.
  if (kind === 1)
    return (
      `<path d="M-13 -13C-18 5 -10 17 0 17C10 17 18 5 13 -13C9 -11 6 -8 5 -5C4 -11 2 -15 0 -18C-2 -15 -4 -11 -5 -5C-6 -8 -9 -11 -13 -13Z" fill="${hex}" stroke="#7a1f3d" stroke-opacity=".18" stroke-width=".5"/>` +
      `<path d="M-10.5 -7C-12 3 -9 10 -4 13.5M0 -14C-2 -10 -3.5 -7 -4 -3" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>` +
      face(4, 1.1)
    );
  const petals =
    kind === 2
      ? ring(turns(13), 19, 3.6, hex, true) + ring(turns(13, 13.8), 15, 3.4, hex, true, 0.45)
      : kind === 3
        ? ring(turns(14), 19, 3, hex, false) + ring(turns(10, 18), 14, 2.8, hex, false, 0.45)
        : ring(turns(6), 18, 8.5, hex, false, 0.1) + ring(turns(5, 30), 13.5, 7, hex, false, 0.35) + ring(turns(5, 66), 9.5, 5.5, hex, false, 0.55);
  const disc = kind === 2 ? "#C98A4B" : kind === 3 ? "#FFCF3F" : "#FFF0EA";
  const r = kind === 2 ? 8.6 : kind === 3 ? 8 : 6.4;
  const seeds = kind === 2 || kind === 3 ? turns(14).map((a) => `<circle cy="${0.6 - r}" r="1" fill="${kind === 2 ? "#7A4A24" : "#F2A92E"}" transform="rotate(${a})"/>`).join("") : "";
  return petals + `<circle r="${r}" fill="${disc}"/>` + seeds + face(0, r / 8.6);
}
