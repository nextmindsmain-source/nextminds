// Canvas artwork for the business-area cards. Brand colours only, no text, and each frame is a
// pure function of time so a still frame (reduced motion) is a complete picture.
export type Draw = (ctx: CanvasRenderingContext2D, width: number, height: number, seconds: number) => void;

const ACCENT = "#00a1d6";
const LIGHT = "#c9f4ff";
const blue = (alpha: number) => `rgba(0, 161, 214, ${alpha})`;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = "rgba(11, 33, 48, 0.9)";
  ctx.fill();
  ctx.strokeStyle = blue(0.35);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(w, h) / 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, glow = 0) {
  ctx.shadowColor = ACCENT;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

/** Business software: a live dashboard with a flowing chart, filling bars and rows being checked off. */
export const drawDashboard: Draw = (ctx, width, height, t) => {
  // Designed on a 600 x 440 board, then scaled to fit the card.
  const scale = Math.min(width / 640, height / 480);
  ctx.translate((width - 600 * scale) / 2, (height - 440 * scale) / 2 + Math.sin(t * 0.7) * 4);
  ctx.scale(scale, scale);

  panel(ctx, 0, 0, 600, 440, 20);
  for (let i = 0; i < 3; i++) dot(ctx, 24 + i * 16, 22, 4, blue(0.9 - i * 0.28));
  bar(ctx, 90, 17, 150, 10, blue(0.18));

  const active = Math.floor(t / 1.8) % 5;
  for (let i = 0; i < 5; i++) {
    if (i === active) bar(ctx, 18, 56 + i * 40, 76, 28, blue(0.25));
    dot(ctx, 33, 70 + i * 40, 5, i === active ? LIGHT : blue(0.5));
    bar(ctx, 46, 67 + i * 40, 36, 6, blue(0.35));
  }

  for (let i = 0; i < 3; i++) {
    const x = 112 + i * 160;
    panel(ctx, x, 50, 148, 78);
    bar(ctx, x + 16, 66, 56, 7, blue(0.35));
    bar(ctx, x + 16, 86, 62 + Math.sin(t * 0.8 + i * 2) * 18, 14, LIGHT);
    bar(ctx, x + 16, 110, 116, 5, blue(0.15));
    bar(ctx, x + 16, 110, 116 * (0.55 + Math.sin(t * 0.6 + i) * 0.3), 5, ACCENT);
  }

  panel(ctx, 112, 142, 468, 150);
  const value = (i: number) => 232 - i * 1.6 - Math.sin(i * 0.42 + t) * 24 - Math.sin(i * 0.17 - t * 0.6) * 14;
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const x = 128 + i * 9.9;
    if (i === 0) ctx.moveTo(x, value(i));
    else ctx.lineTo(x, value(i));
  }
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineTo(128 + 44 * 9.9, 278);
  ctx.lineTo(128, 278);
  const fill = ctx.createLinearGradient(0, 160, 0, 278);
  fill.addColorStop(0, blue(0.35));
  fill.addColorStop(1, blue(0));
  ctx.fillStyle = fill;
  ctx.fill();
  dot(ctx, 128 + 44 * 9.9, value(44), 6, LIGHT, 18);

  panel(ctx, 112, 306, 228, 116);
  for (let i = 0; i < 9; i++) {
    const h = 24 + (Math.sin(t * 1.1 + i * 0.8) * 0.5 + 0.5) * 62;
    bar(ctx, 128 + i * 23, 408 - h, 13, h, i % 3 === 2 ? LIGHT : blue(0.75));
  }

  panel(ctx, 352, 306, 228, 116);
  const step = (t * 0.9) % 4.5;
  for (let i = 0; i < 3; i++) {
    const y = 330 + i * 32;
    const done = step > i + 0.6;
    dot(ctx, 374, y + 3, 8, done ? ACCENT : blue(0.18));
    if (done) {
      ctx.beginPath();
      ctx.moveTo(370, y + 3);
      ctx.lineTo(373, y + 6);
      ctx.lineTo(378, y);
      ctx.strokeStyle = "#04121b";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    bar(ctx, 392, y, 168 - i * 24, 6, blue(done ? 0.6 : 0.22));
  }
};

/** Learning: an open book turning pages, lessons rising from it and lighting a path to a graduation cap. */
export const drawLearning: Draw = (ctx, width, height, t) => {
  const scale = Math.min(width / 620, height / 480);
  ctx.translate((width - 600 * scale) / 2, (height - 440 * scale) / 2);
  ctx.scale(scale, scale);

  // Rising sparks.
  for (let i = 0; i < 38; i++) {
    const p = (t * (0.05 + (i % 7) * 0.011) + i * 0.137) % 1;
    const x = 300 + Math.sin(i * 12.9) * (60 + p * 210);
    dot(ctx, x, 350 - p * 300, 1.4 + (i % 3), `rgba(127, 214, 240, ${Math.sin(p * Math.PI) * 0.7})`);
  }

  // The path of lessons, lit one after another.
  const lessons: [number, number][] = [
    [112, 270],
    [172, 168],
    [300, 214],
    [412, 138],
    [300, 76],
  ];
  const reached = (t * 0.8) % (lessons.length + 1.5);
  lessons.slice(1).forEach(([x, y], i) => {
    const [px, py] = lessons[i]!;
    const p = smooth(reached - i);
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = blue(0.3);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (x - px) * p, py + (y - py) * p);
    ctx.stroke();
  });
  lessons.slice(0, -1).forEach(([x, y], i) => {
    const lit = reached >= i;
    dot(ctx, x, y, 13, "#0b2130", lit ? 22 : 0);
    ctx.strokeStyle = lit ? ACCENT : blue(0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
    dot(ctx, x, y, 5, lit ? LIGHT : blue(0.35));
  });

  // Graduation cap at the end of the path.
  const done = smooth(reached - 3.4);
  ctx.save();
  ctx.translate(300, 70 + Math.sin(t * 1.2) * 5);
  ctx.shadowColor = ACCENT;
  ctx.shadowBlur = 10 + done * 30;
  ctx.fillStyle = done > 0.5 ? ACCENT : "#0f3348";
  ctx.strokeStyle = LIGHT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(70, -6);
  ctx.lineTo(0, 18);
  ctx.lineTo(-70, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-36, 7);
  ctx.lineTo(-36, 30);
  ctx.quadraticCurveTo(0, 50, 36, 30);
  ctx.lineTo(36, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(70, -6);
  ctx.lineTo(70 + Math.sin(t * 2) * 4, 30);
  ctx.stroke();
  ctx.restore();

  // Open book.
  const page = (side: number, lift: number, alpha: number) => {
    ctx.beginPath();
    ctx.moveTo(300, 398);
    ctx.bezierCurveTo(300 + side * 60, 366 - lift, 300 + side * 130, 362 - lift, 300 + side * 196, 382 - lift * 0.4);
    ctx.lineTo(300 + side * 196, 322 - lift * 0.4);
    ctx.bezierCurveTo(300 + side * 130, 300 - lift, 300 + side * 60, 304 - lift, 300, 338);
    ctx.closePath();
    ctx.fillStyle = `rgba(15, 51, 72, ${alpha})`;
    ctx.fill();
    ctx.strokeStyle = blue(0.8);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  page(-1, 0, 0.95);
  page(1, 0, 0.95);
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(300 + side * 24, 348 + i * 13);
      ctx.quadraticCurveTo(300 + side * 95, 316 + i * 14, 300 + side * 172, 336 + i * 13);
      ctx.strokeStyle = blue(0.3);
      ctx.stroke();
    }
  }
  const turn = (t * 0.45) % 1;
  page(Math.cos(turn * Math.PI), Math.sin(turn * Math.PI) * 58, 0.55);
};

/** The property being photographed: a modern home at dusk on a 600 x 340 canvas area. */
function property(ctx: CanvasRenderingContext2D, t: number) {
  const box = (x: number, y: number, w: number, h: number, color: string | CanvasGradient, radius = 0) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  };

  const sky = ctx.createLinearGradient(0, 0, 0, 270);
  sky.addColorStop(0, "#071a29");
  sky.addColorStop(1, "#14597a");
  box(0, 0, 600, 340, sky);
  for (let i = 0; i < 26; i++) {
    const twinkle = 0.25 + (Math.sin(t * 1.4 + i * 2.3) + 1) * 0.25;
    dot(ctx, (i * 97) % 590, 14 + ((i * 53) % 110), 1.2, `rgba(201, 244, 255, ${twinkle})`);
  }

  // Distant hills, lawn and trees.
  ctx.beginPath();
  ctx.moveTo(0, 270);
  ctx.bezierCurveTo(120, 190, 220, 250, 330, 225);
  ctx.bezierCurveTo(450, 196, 520, 236, 600, 210);
  ctx.lineTo(600, 270);
  ctx.fillStyle = "#0d3a52";
  ctx.fill();
  box(0, 270, 600, 70, "#082030");
  for (const [x, h] of [[62, 108], [92, 74], [512, 118], [545, 82]] as const) {
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(t * 0.8 + x) * 1.5, 270 - h / 2, h * 0.17, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#06202f";
    ctx.fill();
  }

  // Glass that lights up, with mullions.
  const glass = (x: number, y: number, w: number, h: number, panes: number, offset: number) => {
    const lit = 0.55 + smooth(Math.sin(t * 0.8 - offset) * 1.4 + 0.5) * 0.45;
    const glow = ctx.createLinearGradient(0, y, 0, y + h);
    glow.addColorStop(0, `rgba(201, 244, 255, ${lit})`);
    glow.addColorStop(1, `rgba(0, 161, 214, ${lit})`);
    ctx.shadowColor = ACCENT;
    ctx.shadowBlur = 18 * lit;
    box(x, y, w, h, glow, 2);
    ctx.shadowBlur = 0;
    for (let i = 1; i < panes; i++) box(x + (w / panes) * i - 1, y, 2, h, "#0b2a3d");
  };

  box(132, 186, 200, 84, "#123a52");
  box(326, 190, 138, 80, "#0f3247");
  box(226, 112, 250, 78, "#1a4a66");
  box(118, 180, 222, 8, "#8fc9e0", 2);
  box(214, 104, 274, 9, "#c9f4ff", 2);
  glass(244, 126, 138, 52, 4, 0);
  glass(398, 126, 62, 52, 2, 1.4);
  glass(148, 200, 112, 70, 3, 2.6);
  glass(342, 204, 104, 66, 3, 3.8);
  box(278, 208, 30, 62, "#0a2436", 2);
  dot(ctx, 301, 240, 2.2, LIGHT);

  // Walkway and pool with a rippling reflection.
  ctx.beginPath();
  ctx.moveTo(280, 270);
  ctx.lineTo(306, 270);
  ctx.lineTo(336, 340);
  ctx.lineTo(250, 340);
  ctx.fillStyle = "#12384f";
  ctx.fill();
  box(354, 288, 150, 34, "#0e4662", 6);
  for (let i = 0; i < 4; i++) {
    const drift = Math.sin(t * 1.3 + i * 1.7) * 14;
    box(386 + drift + (i % 2) * 18, 294 + i * 7, 56 - i * 6, 2, "rgba(201, 244, 255, 0.45)", 1);
  }
}

/** Real estate media: a drone films a home, the camera focuses and each shot joins the listing gallery. */
export const drawHouse: Draw = (ctx, width, height, t) => {
  const scale = Math.min(width / 640, height / 480);
  ctx.translate((width - 600 * scale) / 2, (height - 440 * scale) / 2);
  ctx.scale(scale, scale);

  const cycle = 3.6;
  const phase = (t % cycle) / cycle;
  const shot = Math.floor(t / cycle) % 4;

  // Main viewfinder.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 600, 340, 18);
  ctx.clip();
  const zoom = 1.03 + Math.sin(t * 0.35) * 0.025;
  ctx.translate(300, 200);
  ctx.scale(zoom, zoom);
  ctx.translate(-300, -200);
  property(ctx, t);
  ctx.restore();

  // Drone and its camera beam.
  const dx = 300 + Math.sin(t * 0.45) * 200;
  const dy = 58 + Math.sin(t * 1.1) * 9;
  const beam = ctx.createLinearGradient(0, dy, 0, dy + 120);
  beam.addColorStop(0, blue(0.3));
  beam.addColorStop(1, blue(0));
  ctx.beginPath();
  ctx.moveTo(dx - 5, dy + 10);
  ctx.lineTo(dx + 5, dy + 10);
  ctx.lineTo(dx + 46, dy + 120);
  ctx.lineTo(dx - 46, dy + 120);
  ctx.fillStyle = beam;
  ctx.fill();
  bar(ctx, dx - 32, dy - 3, 64, 3, LIGHT);
  bar(ctx, dx - 14, dy - 5, 28, 13, LIGHT);
  for (const side of [-32, 32]) {
    bar(ctx, dx + side - 2, dy - 9, 4, 8, LIGHT);
    const spin = 6 + Math.abs(Math.sin(t * 23 + side)) * 12;
    bar(ctx, dx + side - spin, dy - 11, spin * 2, 2.5, "rgba(201, 244, 255, 0.75)");
  }
  dot(ctx, dx, dy + 10, 3.5, ACCENT, 14);

  // Focus brackets close in on the house, then the shutter fires.
  const focus = smooth(phase / 0.7);
  const pad = 30 * (1 - focus);
  const [l, tp, r, b] = [108 - pad, 92 - pad, 494 + pad, 286 + pad * 0.6];
  ctx.strokeStyle = focus > 0.98 ? ACCENT : "rgba(234, 244, 248, 0.85)";
  ctx.lineWidth = 3;
  for (const [x, y, sx, sy] of [[l, tp, 1, 1], [r, tp, -1, 1], [l, b, 1, -1], [r, b, -1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y + 22 * sy);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 22 * sx, y);
    ctx.stroke();
  }
  dot(ctx, 26, 26, 5, `rgba(0, 161, 214, ${0.5 + Math.sin(t * 4) * 0.5})`, 10);
  bar(ctx, 40, 23, 44, 6, "rgba(234, 244, 248, 0.7)");
  const flash = phase > 0.74 && phase < 0.84 ? Math.sin(((phase - 0.74) / 0.1) * Math.PI) : 0;
  ctx.beginPath();
  ctx.roundRect(0, 0, 600, 340, 18);
  ctx.fillStyle = `rgba(201, 244, 255, ${flash * 0.3})`;
  ctx.fill();
  ctx.strokeStyle = blue(0.45);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Listing gallery: four angles of the property, the latest one highlighted.
  const crops = [
    [0, 0, 600],
    [220, 90, 280],
    [120, 150, 260],
    [320, 200, 210],
  ] as const;
  crops.forEach(([cx, cy, cw], i) => {
    const x = i * 153;
    const active = i === shot;
    const lift = active ? smooth((phase - 0.78) / 0.2) * 6 : 0;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, 358 - lift, 141, 80, 10);
    ctx.clip();
    ctx.translate(x, 358 - lift);
    ctx.scale(141 / cw, 141 / cw);
    ctx.translate(-cx, -cy);
    property(ctx, t);
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(x, 358 - lift, 141, 80, 10);
    ctx.strokeStyle = active ? ACCENT : blue(0.3);
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
  });
};
