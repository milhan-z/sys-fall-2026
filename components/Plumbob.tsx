"use client";

import { useEffect, useRef } from "react";

/**
 * A real 3D plumbob: a hexagonal bipyramid, rotated every frame and shaded
 * per face, drawn into SVG. Convex shape, so back-face culling is enough and
 * no depth sort is needed.
 */

type V = [number, number, number];

const TOP = 1.0;
const BOTTOM = 1.42;
const R = 0.6;
const ring: V[] = Array.from({ length: 6 }, (_, k) => {
  const a = (k * Math.PI) / 3;
  return [Math.cos(a) * R, 0, Math.sin(a) * R];
});
const apexTop: V = [0, TOP, 0];
const apexBottom: V = [0, -BOTTOM, 0];

const FACES: [V, V, V][] = [];
for (let k = 0; k < 6; k++) {
  const a = ring[k];
  const b = ring[(k + 1) % 6];
  FACES.push([apexTop, b, a]);
  FACES.push([apexBottom, a, b]);
}

const LIGHT = norm([-0.45, 0.75, 0.55]);

function norm(v: V): V {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function sub(a: V, b: V): V {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: V, b: V): V {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function rotate(v: V, ry: number, rx: number): V {
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x = v[0] * cy + v[2] * sy;
  const z = -v[0] * sy + v[2] * cy;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  return [x, v[1] * cx - z * sx, v[1] * sx + z * cx];
}

interface Props {
  size?: number;
  /** degrees per second */
  speed?: number;
  bob?: boolean;
  className?: string;
  /** spin a little faster for a moment, e.g. after an RSVP */
  burst?: number;
}

export default function Plumbob({ size = 120, speed = 70, bob = true, className, burst = 0 }: Props) {
  const polys = useRef<(SVGPolygonElement | null)[]>([]);
  const group = useRef<SVGGElement | null>(null);
  const burstAt = useRef(0);

  useEffect(() => {
    if (burst) burstAt.current = performance.now();
  }, [burst]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = 100;
    const H = 150;
    const scale = 40;
    const cx = W / 2;
    const cy = 64;
    let raf = 0;
    let angle = 0.5;
    let last = performance.now();
    let visible = true;

    const draw = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;
      const since = t - burstAt.current;
      const boost = burstAt.current && since < 1400 ? 1 + 5 * (1 - since / 1400) ** 2 : 1;
      if (!reduce) angle += ((speed * Math.PI) / 180) * (dt / 1000) * boost;

      FACES.forEach((f, i) => {
        const el = polys.current[i];
        if (!el) return;
        const p = f.map((v) => rotate(v, angle, -0.18));
        const n = norm(cross(sub(p[1], p[0]), sub(p[2], p[0])));
        if (n[2] <= 0.001) {
          el.setAttribute("visibility", "hidden");
          return;
        }
        el.setAttribute("visibility", "visible");
        const lambert = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const upper = i % 2 === 0;
        const light = (upper ? 34 : 24) + lambert * (upper ? 40 : 34);
        const sat = 62 + lambert * 14;
        el.setAttribute("fill", `hsl(128 ${sat.toFixed(0)}% ${light.toFixed(1)}%)`);
        el.setAttribute(
          "points",
          p.map((v) => `${(cx + v[0] * scale).toFixed(2)},${(cy - v[1] * scale).toFixed(2)}`).join(" ")
        );
      });

      if (group.current && bob && !reduce) {
        group.current.setAttribute("transform", `translate(0 ${(Math.sin(t / 650) * 4).toFixed(2)})`);
      }
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    });
    const svg = group.current?.ownerSVGElement;
    if (svg) io.observe(svg);

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed, bob]);

  return (
    <svg
      className={className}
      width={size}
      height={size * 1.5}
      viewBox="0 0 100 150"
      aria-hidden="true"
      style={{ overflow: "visible", filter: "drop-shadow(0 0 14px rgba(110, 255, 140, 0.55))" }}
    >
      <ellipse cx="50" cy="140" rx="16" ry="3.5" fill="rgba(4, 28, 70, 0.28)" />
      <g ref={group}>
        {FACES.map((_, i) => (
          <polygon
            key={i}
            ref={(el) => {
              polys.current[i] = el;
            }}
            stroke="rgba(220, 255, 225, 0.35)"
            strokeWidth="0.4"
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
  );
}
