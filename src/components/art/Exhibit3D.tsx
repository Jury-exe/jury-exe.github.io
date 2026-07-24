import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { EvidenceItem } from "../../types/case";
import { ExhibitArt } from "./ExhibitArt";

/**
 * An exhibit as a thing in your hands. The dossier column reads it to you; this lets the player
 * pick the object up and turn it over — the hands-on register the jury-room ask needs. Drag to
 * spin it, let go and it keeps turning and settles. The front carries the exhibit; the back
 * carries the chain-of-custody stamp and the source reliability, so turning it over is how you
 * check where it came from.
 *
 * Everything is drawn to a 2D canvas and mapped as a texture — no external art or SVG pipeline,
 * so it can't fail to load. The look stays in the noir value palette: dark card, cold key on one
 * edge, no hue that would read as verdict-coding an exhibit.
 */

const IX = {
  ground: "#211a12",
  card: "#2e2820", // warm dark card, matched to the caption panel
  cardDark: "#1c160f",
  ink: "#f2ebdd", // warm light linework
  inkMid: "#a89a80",
  key: "#f0e2cc",
} as const;

/** Draw to an offscreen canvas and hand back an sRGB texture. */
function makeTexture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Word-wrap a title into the card. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function typeLabel(t: EvidenceItem["type"]): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** The face of the exhibit, drawn to read as its kind at a glance. */
function drawFront(ctx: CanvasRenderingContext2D, item: EvidenceItem, W: number, H: number) {
  ctx.fillStyle = IX.card;
  ctx.fillRect(0, 0, W, H);
  // cold key catching the left edge
  const g = ctx.createLinearGradient(0, 0, W * 0.6, 0);
  g.addColorStop(0, "rgba(207,218,228,0.14)");
  g.addColorStop(1, "rgba(207,218,228,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const pad = W * 0.08;
  ctx.fillStyle = IX.inkMid;
  ctx.font = `600 ${W * 0.045}px Georgia, serif`;
  ctx.fillText(typeLabel(item.type).toUpperCase(), pad, pad + W * 0.04);

  // a schematic keyed to the exhibit type, so it reads without any photo
  ctx.strokeStyle = IX.key;
  ctx.fillStyle = IX.cardDark;
  ctx.lineWidth = W * 0.006;
  const bx = pad;
  const by = pad + W * 0.09;
  const bw = W - pad * 2;
  const bh = H * 0.42;
  switch (item.type) {
    case "photo":
    case "security_footage": {
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      // horizon + figure silhouette
      ctx.strokeStyle = "rgba(151,161,172,0.7)";
      ctx.beginPath();
      ctx.moveTo(bx, by + bh * 0.7);
      ctx.lineTo(bx + bw, by + bh * 0.62);
      ctx.stroke();
      ctx.fillStyle = "#0b0e11";
      ctx.beginPath();
      ctx.ellipse(bx + bw * 0.62, by + bh * 0.55, bw * 0.05, bh * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      if (item.type === "security_footage") {
        ctx.fillStyle = "rgba(207,218,228,0.75)";
        ctx.font = `${W * 0.035}px monospace`;
        ctx.fillText("REC ● 03:14", bx + bw * 0.05, by + bh * 0.16);
      }
      break;
    }
    case "text_message": {
      const bubbles = [0.62, 0.45, 0.7];
      let yy = by + bh * 0.12;
      bubbles.forEach((frac, i) => {
        const right = i % 2 === 1;
        const w = bw * frac;
        const x = right ? bx + bw - w : bx;
        ctx.fillStyle = right ? "rgba(94,158,203,0.35)" : "#262b31";
        roundRect(ctx, x, yy, w, bh * 0.2, bh * 0.09);
        ctx.fill();
        yy += bh * 0.3;
      });
      break;
    }
    default: {
      // documents / reports / statements / physical item → ruled sheet
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.strokeStyle = "rgba(151,161,172,0.5)";
      ctx.lineWidth = W * 0.003;
      for (let i = 1; i <= 6; i++) {
        const yy = by + (bh / 7) * i;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.08, yy);
        ctx.lineTo(bx + bw * (i % 3 === 0 ? 0.6 : 0.92), yy);
        ctx.stroke();
      }
    }
  }

  // title
  ctx.fillStyle = IX.ink;
  ctx.font = `600 ${W * 0.07}px Georgia, serif`;
  const lines = wrap(ctx, item.name, bw);
  let ty = by + bh + W * 0.12;
  for (const ln of lines.slice(0, 3)) {
    ctx.fillText(ln, pad, ty);
    ty += W * 0.085;
  }
}

/** The back: the stamp and where it came from — the reason you turn it over. */
function drawBack(ctx: CanvasRenderingContext2D, item: EvidenceItem, W: number, H: number) {
  ctx.fillStyle = IX.cardDark;
  ctx.fillRect(0, 0, W, H);
  const pad = W * 0.08;

  // EXHIBIT stamp, tilted
  ctx.save();
  ctx.translate(W * 0.5, H * 0.26);
  ctx.rotate(-0.12);
  ctx.strokeStyle = "rgba(207,218,228,0.55)";
  ctx.lineWidth = W * 0.012;
  roundRect(ctx, -W * 0.34, -H * 0.09, W * 0.68, H * 0.18, W * 0.02);
  ctx.stroke();
  ctx.fillStyle = "rgba(207,218,228,0.7)";
  ctx.font = `700 ${W * 0.09}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("EXHIBIT", 0, H * 0.03);
  ctx.restore();
  ctx.textAlign = "left";

  // chain-of-custody tags
  ctx.fillStyle = IX.inkMid;
  ctx.font = `${W * 0.04}px monospace`;
  let yy = H * 0.5;
  for (const tag of item.tags.slice(0, 4)) {
    ctx.fillText(`— ${tag}`, pad, yy);
    yy += W * 0.06;
  }

  // reliability bar
  if (item.reliability !== undefined) {
    ctx.fillStyle = IX.inkMid;
    ctx.font = `${W * 0.04}px Georgia, serif`;
    ctx.fillText(`Source reliability  ${item.reliability}%`, pad, H * 0.86);
    ctx.fillStyle = "#262b31";
    ctx.fillRect(pad, H * 0.88, W - pad * 2, H * 0.02);
    ctx.fillStyle = IX.key;
    ctx.fillRect(pad, H * 0.88, (W - pad * 2) * (item.reliability / 100), H * 0.02);
  }
}

/** Dimensions by kind: a phone is tall and thin, a print is landscape, a document portrait. */
function shapeFor(type: EvidenceItem["type"]): [number, number, number] {
  switch (type) {
    case "text_message":
      return [1.5, 3, 0.14];
    case "photo":
    case "security_footage":
      return [3.2, 2.2, 0.08];
    case "physical_item":
      return [2.4, 2.4, 0.5];
    default:
      return [2.3, 3, 0.06];
  }
}

type Spin = { rx: number; ry: number; vx: number; vy: number; dragging: boolean };

function Object3D({ item, spin }: { item: EvidenceItem; spin: React.RefObject<Spin> }) {
  const group = useRef<THREE.Group>(null);
  const [w, h, d] = shapeFor(item.type);

  const [front, back, edge] = useMemo(() => {
    const aspect = h / w;
    const FW = 512;
    const FH = Math.round(FW * aspect);
    const f = makeTexture(FW, FH, (ctx) => drawFront(ctx, item, FW, FH));
    const b = makeTexture(FW, FH, (ctx) => drawBack(ctx, item, FW, FH));
    const e = new THREE.MeshStandardMaterial({ color: IX.cardDark, roughness: 0.9 });
    return [f, b, e];
  }, [item, w, h]);

  // Six box materials: +x,-x,+y,-y,+z(front),-z(back)
  const materials = useMemo(
    () => [
      edge,
      edge,
      edge,
      edge,
      new THREE.MeshStandardMaterial({ map: front, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ map: back, roughness: 0.7 }),
    ],
    [front, back, edge],
  );

  useFrame(() => {
    const s = spin.current;
    const g = group.current;
    if (!s || !g) return;
    if (!s.dragging) {
      // momentum, then a gentle pull back toward face-front so it never drifts away for good
      s.ry += s.vy;
      s.rx += s.vx;
      s.vy *= 0.94;
      s.vx *= 0.94;
      if (Math.abs(s.vy) < 0.0008 && Math.abs(s.vx) < 0.0008) {
        s.vy = 0;
        s.vx = 0;
        s.ry += (0 - s.ry) * 0.02;
        s.rx += (0 - s.rx) * 0.04;
      }
    }
    g.rotation.y = s.ry;
    g.rotation.x = s.rx;
  });

  return (
    <group ref={group}>
      <mesh material={materials}>
        <boxGeometry args={[w, h, d]} />
      </mesh>
    </group>
  );
}

export function Exhibit3D({ item }: { item: EvidenceItem }) {
  const spin = useRef<Spin>({ rx: 0, ry: 0, vx: 0, vy: 0, dragging: false });
  const last = useRef<{ x: number; y: number } | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  // A WebGL context can be lost (a machine under GPU pressure, too many live contexts). That is
  // not a React error, so no error boundary catches it and the canvas would just go blank. Fall
  // back to the flat illustration instead — the same guarantee the rest of the build makes.
  const [lost, setLost] = useState(false);

  // Pointer drag on the host div → rotation velocity. Kept on the DOM (not per-mesh) so the whole
  // stage grabs, and so a flick anywhere spins it.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const down = (e: PointerEvent) => {
      spin.current.dragging = true;
      last.current = { x: e.clientX, y: e.clientY };
      host.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!spin.current.dragging || !last.current) return;
      const dx = e.clientX - last.current.x;
      const dy = e.clientY - last.current.y;
      last.current = { x: e.clientX, y: e.clientY };
      spin.current.ry += dx * 0.01;
      spin.current.rx += dy * 0.01;
      spin.current.vy = dx * 0.01;
      spin.current.vx = dy * 0.01;
    };
    const up = (e: PointerEvent) => {
      spin.current.dragging = false;
      last.current = null;
      try {
        host.releasePointerCapture(e.pointerId);
      } catch {
        /* pointer already released */
      }
    };

    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
    return () => {
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
    };
  }, []);

  if (lost) {
    return (
      <div className="exhibit3d exhibit3d--flat">
        <ExhibitArt item={item} className="loupe-art" />
      </div>
    );
  }

  return (
    <div ref={hostRef} className="exhibit3d">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: 40, position: [0, 0, 6] }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            "webglcontextlost",
            (e) => {
              // Let the browser try to restore it; if it can't, we're already showing the plate.
              e.preventDefault();
              setLost(true);
            },
            { once: true },
          );
        }}
      >
        <ambientLight intensity={0.5} color={IX.key} />
        <directionalLight position={[-4, 5, 4]} intensity={2.2} color={IX.key} />
        <directionalLight position={[5, -2, 3]} intensity={0.4} color="#7a756b" />
        <Object3D item={item} spin={spin} />
      </Canvas>
      <p className="exhibit3d-hint" aria-hidden="true">
        Drag to turn it over
      </p>
    </div>
  );
}
