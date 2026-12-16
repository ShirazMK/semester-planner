import type { Module } from "../types";
import { brickColor, type BrickColor } from "./colors";
import { degreeProgress, wallCells, weightedAverage } from "./stats";

/** The light theme, so a shared picture looks the same everywhere (#63). */
export const PALETTE = {
  paper: "#f4efe6",
  surface: "#fbf8f2",
  ink: "#1b1916",
  muted: "#5f594f",
  colors: {
    tomato: "#ff6a48",
    sun: "#ffc43d",
    mint: "#2fc29b",
    sky: "#6f96ff",
    lilac: "#b59cff",
    pink: "#ff8fc2",
  } satisfies Record<BrickColor, string>,
};

export const WIDTH = 1200;
const PAD = 64;
const COLUMNS = 30;
const GAP = 6;
const CELL = (WIDTH - 2 * PAD - (COLUMNS - 1) * GAP) / COLUMNS;
const WALL_TOP = 300;

export interface WallImage {
  width: number;
  height: number;
  title: string;
  /** "54 of 180 ECTS" */
  headline: string;
  percent: number;
  /** "Grade average 1.84 (estimate)", only when asked for */
  grade: string | null;
  cells: {
    x: number;
    y: number;
    size: number;
    status: "passed" | "in-progress" | "planned" | "empty";
    color: string | null;
  }[];
  footer: string;
}

/** Everything the picture shows, worked out without drawing anything. */
export function wallImage(
  modules: Module[],
  target: number,
  includeGrade: boolean,
  today: string,
): WallImage {
  const progress = degreeProgress(modules, target);
  const average = weightedAverage(modules);
  const cells = wallCells(modules, target).map((cell, i) => ({
    x: PAD + (i % COLUMNS) * (CELL + GAP),
    y: WALL_TOP + Math.floor(i / COLUMNS) * (CELL + GAP),
    size: CELL,
    status: cell.status,
    color: cell.name ? PALETTE.colors[brickColor(cell.name)] : null,
  }));
  const rows = Math.ceil(cells.length / COLUMNS);
  const date = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return {
    width: WIDTH,
    height: WALL_TOP + rows * (CELL + GAP) - GAP + 150,
    title:
      progress.percent >= 100
        ? "Degree complete!"
        : "My degree, brick by brick",
    headline: `${formatEcts(progress.passed)} of ${target} ECTS`,
    percent: progress.percent,
    grade:
      includeGrade && average !== null
        ? `Grade average ${average.toFixed(2)} (estimate)`
        : null,
    cells,
    footer: `${date} · Semester Planner · 1 brick = 1 ECTS`,
  };
}

function formatEcts(n: number): string {
  return n.toLocaleString("en-GB", { maximumFractionDigits: 1 });
}

const FONT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Draws the picture: the same wall as in the planner, plus a stamp. */
export function drawWall(ctx: CanvasRenderingContext2D, image: WallImage) {
  const { ink, paper, surface, muted } = PALETTE;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, image.width, image.height);

  // A card with the planner's hard shadow
  const cardH = image.height - 48;
  ctx.fillStyle = ink;
  roundRect(ctx, 32, 32, image.width - 56, cardH - 8, 24);
  ctx.fill();
  ctx.fillStyle = surface;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  roundRect(ctx, 24, 24, image.width - 56, cardH - 8, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = ink;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText(image.title, PAD, 120);
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(image.headline, PAD, 190);
  if (image.grade) {
    ctx.fillStyle = muted;
    ctx.font = `600 28px ${FONT}`;
    ctx.fillText(image.grade, PAD, 240);
  }

  // The stamp
  const cx = image.width - PAD - 90;
  const cy = 150;
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(cx + 6, cy + 6, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.colors.sun;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(`${image.percent}%`, cx, cy + 8);
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText("BUILT", cx, cy + 36);
  ctx.textAlign = "left";

  for (const cell of image.cells) {
    const { x, y, size, color } = cell;
    if (cell.status === "empty" || !color) {
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "rgba(27, 25, 22, 0.28)";
      ctx.lineWidth = 2;
      roundRect(ctx, x + 1, y + 1, size - 2, size - 2, 5);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    roundRect(ctx, x + 1, y + 1, size - 2, size - 2, 5);
    if (cell.status === "planned") {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
    } else {
      ctx.fillStyle = color;
      ctx.fill();
      if (cell.status === "in-progress") {
        // Diagonal stripes, like the bricks
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "rgba(251, 248, 242, 0.65)";
        ctx.lineWidth = 4;
        for (let d = -size; d < size * 2; d += 10) {
          ctx.beginPath();
          ctx.moveTo(x + d, y);
          ctx.lineTo(x + d - size, y + size);
          ctx.stroke();
        }
        ctx.restore();
        roundRect(ctx, x + 1, y + 1, size - 2, size - 2, 5);
      }
      ctx.strokeStyle = ink;
    }
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = muted;
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText(image.footer, PAD, image.height - 70);
}

/** The picture as a PNG file, or null where the browser cannot draw it. */
export async function wallPng(image: WallImage): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  drawWall(ctx, image);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
