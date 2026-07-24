import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Character } from "../../types/case";
import type { Backdrop } from "./SceneBackdrop";
import { PLAYER_EYE } from "./seating";

/**
 * The courtroom as a juror actually sees it — a warm, daylit volume viewed from a FIXED seat in
 * the jury box. The player does not walk and does not steer the camera: they are the thirteenth
 * juror, seated, watching. All the player ever does is click the 2D controls in the caption
 * console; that never moves the view.
 *
 * The camera turns on its own. Whenever a character takes the floor (StageFocus → activeSpeakerId)
 * the view pans to face them and their line comes up in the 2D dialogue box. When no one is
 * speaking the gaze rests on the centre of the well. See `walkable-3d-direction` — the earlier
 * walkable first-person build was deliberately reversed.
 *
 * PALETTE — warm oak courtroom under daylight. Bright enough to read at a glance; the register is
 * a real, lived-in courthouse, not a noir set. Every surface is warm timber, plaster and brass;
 * the windows pour warm daylight across the well. No figure is ever tinted by which side it
 * serves, and the accused alone reads as unfilled negative space.
 */

/* ---- palette: warm oak, daylit ------------------------------------------------------------------ */
const C = {
  ground: "#2b2117", // warm base / fog — lifted well off black
  floor: "#5a4632",
  floorLit: "#7c6142",
  stone: "#6f6252", // the well's polished band
  wall: "#7c6a4f", // warm plaster upper wall
  wallLit: "#9a8768",
  panel: "#5a4531", // oak wainscot
  panelLit: "#7a5c3d",
  wood: "#6b4f34", // furniture timber
  woodLit: "#9a7550",
  woodHot: "#c39a68",
  brass: "#b8935a",
  glass: "#f2e3bf", // daylight through the windows
  hair: "#2b2018",
  robe: "#211a18", // the judge, warm near-black
  cream: "#efe6d4", // paper, collars, flag field
} as const;

/** Cloth tones — warm, lit, a few points apart in value; a side reads by position, not hue. */
const SIDE_TONE: Record<Character["side"], string> = {
  bench: C.robe,
  prosecution: "#4d453b",
  defense: "#463f37",
  witness: "#544a3d",
  jury: "#4a4238",
  court: "#4f463a",
};

const SKINS = ["#d8b596", "#c89b78", "#a5764f", "#8a5a38", "#e0c1a2", "#77492c"] as const;
const HAIRS = ["#2b2018", "#4a382a", "#6b5642", "#9a9488", "#141210", "#5a3a22"] as const;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type Vec3 = [number, number, number];

export interface Placed {
  id: string;
  name: string;
  role: string;
  side: Character["side"];
  position: Vec3;
  /** Facing, radians about Y. */
  facing: number;
  seated: boolean;
}

/* ---- the camera: a fixed seat in the jury box that turns to face whoever is speaking --------- */

/**
 * The player's eye. Fixed. It only ever pans its gaze — never dollies, never accepts input.
 * `look` chases `desired` (the speaker's head, or the resting point on the well) so the turn is a
 * smooth head-turn, not a cut. A whisper of idle sway keeps a static camera from feeling dead.
 */
/** The vertical world span (in metres) the zoom lens tries to keep the framed speaker inside of.
 *  Smaller = tighter close-up. Sized so a seated witness fills the upper frame with a little
 *  breathing room for their nameplate. */
const FRAME_SPAN = 4.4;
/** Zoom-lens bounds. A speaker across the room clamps to the tighter end; the resting-on-the-well
 *  gaze and the near jury box clamp to the wider end. FOV_MIN was 26°, which filled the frame with
 *  a single low-poly face — the register these figures read worst in. Held wider now so even the
 *  tightest shot frames head-and-shoulders with a little room, never a face alone. */
const FOV_MIN = 33;
const FOV_MAX = 50;
/** Where the gaze rests when the floor is quiet — a wide read of the whole well. */
const FOV_IDLE = 52;

function JurorCamera({
  eye,
  base,
  focus,
  reduced,
}: {
  eye: Vec3;
  base: THREE.Vector3;
  focus: { aim: Vec3; dist: number } | null;
  reduced: boolean;
}) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());
  const desired = useRef(new THREE.Vector3());
  const inited = useRef(false);

  useFrame((state) => {
    if (!inited.current) {
      look.current.copy(base);
      inited.current = true;
    }
    const t = state.clock.elapsedTime;

    if (focus) desired.current.set(focus.aim[0], focus.aim[1], focus.aim[2]);
    else desired.current.copy(base);

    // Idle sway on the aim point, not the eye — the gaze drifts a hair, the body stays put.
    if (!reduced) {
      desired.current.x += Math.sin(t * 0.32) * 0.08;
      desired.current.y += Math.sin(t * 0.5) * 0.03;
    }

    // Snappier when turning to a new speaker, slower when merely resting on the well.
    look.current.lerp(desired.current, focus ? 0.06 : 0.03);

    const bob = reduced ? 0 : Math.sin(t * 0.9) * 0.005;
    camera.position.set(eye[0], eye[1] + bob, eye[2]);
    camera.lookAt(look.current);

    // The zoom lens: keep a speaker a consistent, prominent size regardless of how far across
    // the room their seat is, so the camera reads as a juror leaning in — not a fixed wide shot
    // that leaves distant speakers tiny. Rest wide when no one holds the floor.
    const cam = camera as THREE.PerspectiveCamera;
    const targetFov = focus
      ? THREE.MathUtils.clamp(
          THREE.MathUtils.radToDeg(2 * Math.atan(FRAME_SPAN / 2 / focus.dist)),
          FOV_MIN,
          FOV_MAX,
        )
      : FOV_IDLE;
    cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 0.05);
    cam.updateProjectionMatrix();
  });

  return null;
}

/* ---- one floating nameplate, drawn to a canvas — shown for the speaker alone ----------------- */

const labelCache = new Map<string, THREE.CanvasTexture>();

function labelTexture(name: string, sub: string): THREE.CanvasTexture {
  const key = `${name}|${sub}`;
  const hit = labelCache.get(key);
  if (hit) return hit;

  const w = 512;
  const h = 168;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  const pad = 20;
  const bw = w - pad * 2;
  const bh = h - pad * 2;

  ctx.fillStyle = "rgba(28,22,16,0.9)";
  ctx.beginPath();
  ctx.roundRect(pad, pad, bw, bh, 16);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(184,147,90,0.6)";
  ctx.stroke();
  ctx.fillStyle = "#c39a68";
  ctx.fillRect(pad, pad + 14, 4, bh - 28);

  ctx.textAlign = "left";
  ctx.fillStyle = "#f4ecdd";
  ctx.font = "700 46px 'Nunito Sans', 'Avenir Next', system-ui, sans-serif";
  ctx.fillText(name, pad + 22, 78);
  ctx.fillStyle = "rgba(214,196,168,0.9)";
  ctx.font = "500 26px 'IBM Plex Mono', ui-monospace, Menlo, monospace";
  ctx.fillText(sub.toUpperCase(), pad + 22, 116);

  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  labelCache.set(key, tex);
  return tex;
}

function Nameplate({ position, name, sub }: { position: Vec3; name: string; sub: string }) {
  const tex = useMemo(() => labelTexture(name, sub), [name, sub]);
  const ref = useRef<THREE.Sprite>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const m = ref.current.material as THREE.SpriteMaterial;
    m.opacity = THREE.MathUtils.lerp(m.opacity, 1, 0.12);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, position[1], 0.12);
    ref.current.position.y += Math.sin(state.clock.elapsedTime * 1.4) * 0.006;
  });
  return (
    <sprite ref={ref} position={[position[0], position[1] - 0.18, position[2]]} scale={[1.5, 0.49, 1]}>
      <spriteMaterial map={tex} transparent opacity={0} depthTest={false} depthWrite={false} />
    </sprite>
  );
}

/* ---- a person: an articulated body — head, hair, face, tapered torso, jointed arms & legs ----- */

/**
 * Local layout, measured from the hip (local y = 0). A seated figure's group sits at the seat
 * height, a standing figure's group sits on the floor and lifts the whole body by STAND_LIFT so
 * the legs reach the ground. Everything above the hip is shared between the two poses.
 */
const STAND_LIFT = 0.9;
const HEAD_Y = 0.82; // head centre above the hip
const SHOULDER_Y = 0.58;

/** Hair as a hemispherical shell over the crown, with a per-style flourish. Skipped for the accused. */
function Hair({ style, color }: { style: number; color: string }) {
  return (
    <group>
      {/* the crown cap — a close-fitting shell just over the skull. It used to be markedly LARGER
          than the head (0.152 vs a 0.116 skull), which is what turned every figure into a
          helmet-headed ball; sized down to hug the crown so the hair reads as hair, not a dome. */}
      <mesh position={[0, 0.028, -0.006]} castShadow>
        <sphereGeometry args={[0.126, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial color={color} roughness={0.96} />
      </mesh>
      {/* a soft fringe at the brow for parted / short hair */}
      {(style === 0 || style === 1) && (
        <mesh position={[style === 1 ? -0.03 : 0, 0.07, 0.11]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[0.24, 0.05, 0.04]} />
          <meshStandardMaterial color={color} roughness={0.96} />
        </mesh>
      )}
      {/* a low bun gathered behind */}
      {style === 2 && (
        <mesh position={[0, 0.0, -0.14]} castShadow>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color={color} roughness={0.96} />
        </mesh>
      )}
    </group>
  );
}

function Figure({ place, talking, hot }: { place: Placed; talking: boolean; hot: boolean }) {
  const head = useRef<THREE.Group>(null);
  const h = useMemo(() => hash(place.id), [place.id]);
  const seed = (h % 10) * 0.7;
  const tone = SIDE_TONE[place.side];
  const skin = SKINS[h % SKINS.length];
  const hairColor = HAIRS[(h >> 3) % HAIRS.length];
  const heightScale = 0.95 + ((h >> 5) % 6) * 0.017;
  const isAccused = place.role === "defendant";
  const isJudge = place.side === "bench";
  const seated = place.seated;
  const hairStyle = h % 4;
  const tieColor = h % 2 ? "#6b3f3a" : "#33465e";
  const lift = seated ? 0 : STAND_LIFT;

  useFrame((state) => {
    if (!head.current) return;
    const t = state.clock.elapsedTime + seed;
    // A talking head nods and swings a little; a listening head barely drifts.
    const talk = talking ? Math.abs(Math.sin(t * 4.6)) * 0.02 : 0;
    head.current.position.y = HEAD_Y + talk;
    head.current.rotation.x = talking ? Math.sin(t * 6) * 0.05 : Math.sin(t * 0.7) * 0.02;
    head.current.rotation.y = talking ? Math.sin(t * 1.3) * 0.06 : Math.sin(t * 0.5 + seed) * 0.05;
  });

  // The accused is drawn as unfilled negative space: a single, clean, featureless bone-white
  // mannequin — no face, no hair, no side colour — so nothing about their body can read as a
  // verdict. (Translucency was tried and read as a muddy blob in 3D; a blank matte figure is the
  // legible way to say "identity withheld".)
  const ghost = "#cabd9c";
  const cloth = (extra?: Partial<THREE.MeshStandardMaterialParameters>) => (
    <meshStandardMaterial
      color={isAccused ? ghost : tone}
      roughness={isAccused ? 0.98 : 0.85}
      metalness={isAccused ? 0 : 0.03}
      {...extra}
    />
  );
  const skinMat = () => (
    <meshStandardMaterial color={isAccused ? ghost : skin} roughness={isAccused ? 0.98 : 0.55} />
  );

  const arm = (side: number) =>
    seated ? (
      <group key={side} position={[side * 0.25, SHOULDER_Y, 0]}>
        {/* upper arm angled down-and-forward */}
        <mesh position={[side * 0.02, -0.12, 0.05]} rotation={[0.6, 0, side * 0.12]} castShadow>
          <capsuleGeometry args={[0.07, 0.2, 6, 10]} />
          {cloth()}
        </mesh>
        {/* forearm resting forward, toward the table / lap */}
        <mesh position={[side * 0.02, -0.22, 0.28]} rotation={[1.3, 0, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.22, 6, 10]} />
          {cloth()}
        </mesh>
        <mesh position={[side * 0.02, -0.24, 0.42]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          {skinMat()}
        </mesh>
      </group>
    ) : (
      <group key={side} position={[side * 0.26, SHOULDER_Y, 0]}>
        <mesh position={[side * 0.02, -0.18, 0]} rotation={[0, 0, side * 0.06]} castShadow>
          <capsuleGeometry args={[0.07, 0.22, 6, 10]} />
          {cloth()}
        </mesh>
        <mesh position={[side * 0.03, -0.46, 0.02]} rotation={[0.06, 0, side * 0.04]} castShadow>
          <capsuleGeometry args={[0.06, 0.22, 6, 10]} />
          {cloth()}
        </mesh>
        <mesh position={[side * 0.03, -0.62, 0.03]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          {skinMat()}
        </mesh>
      </group>
    );

  const leg = (side: number) =>
    seated ? (
      <group key={side} position={[side * 0.12, 0, 0]}>
        {/* thigh forward from the hip */}
        <mesh position={[0, -0.06, 0.17]} rotation={[1.42, 0, 0]} castShadow>
          <capsuleGeometry args={[0.09, 0.24, 6, 10]} />
          {cloth({ color: isAccused ? ghost : "#3a352d" })}
        </mesh>
        {/* shin dropping straight to the floor */}
        <mesh position={[0, -0.32, 0.32]} castShadow>
          <capsuleGeometry args={[0.08, 0.28, 6, 10]} />
          {cloth({ color: isAccused ? ghost : "#3a352d" })}
        </mesh>
        <mesh position={[0, -0.47, 0.4]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.13, 0.09, 0.24]} />
          <meshStandardMaterial color={isAccused ? ghost : "#1c1712"} roughness={0.7} />
        </mesh>
      </group>
    ) : (
      <group key={side} position={[side * 0.12, 0, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <capsuleGeometry args={[0.1, 0.34, 6, 10]} />
          {cloth({ color: isAccused ? ghost : "#3a352d" })}
        </mesh>
        <mesh position={[0, -0.62, 0.01]} castShadow>
          <capsuleGeometry args={[0.085, 0.32, 6, 10]} />
          {cloth({ color: isAccused ? ghost : "#3a352d" })}
        </mesh>
        {!isAccused && (
          <mesh position={[0, -0.86, 0.06]}>
            <boxGeometry args={[0.14, 0.1, 0.28]} />
            <meshStandardMaterial color="#1c1712" roughness={0.6} />
          </mesh>
        )}
      </group>
    );

  return (
    <group position={place.position} rotation={[0, place.facing, 0]}>
      {/* contact shadow on the floor beneath the figure */}
      <mesh position={[0, -place.position[1] + 0.02, seated ? 0.2 : 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.4, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.24} depthWrite={false} />
      </mesh>

      {/* a chair for anyone seated */}
      {seated && !isAccused && (
        <group position={[0, 0, -0.28]}>
          <mesh position={[0, -0.06, 0]} castShadow>
            <boxGeometry args={[0.52, 0.08, 0.46]} />
            <meshStandardMaterial color={C.wood} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.24, -0.22]} castShadow>
            <boxGeometry args={[0.5, 0.56, 0.07]} />
            <meshStandardMaterial color={C.wood} roughness={0.6} />
          </mesh>
        </group>
      )}

      <group position={[0, lift, 0]} scale={[heightScale, heightScale, heightScale]}>
        {leg(-1)}
        {leg(1)}

        {/* pelvis */}
        <mesh position={[0, -0.02, 0]} castShadow>
          <boxGeometry args={[0.34, 0.22, 0.26]} />
          {cloth()}
        </mesh>

        {/* torso — a tapered trunk, chest wider than waist */}
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.16, 0.52, 18]} />
          {cloth()}
        </mesh>

        {/* collar + tie for civilians; a cream jabot band for the judge's robe */}
        {isJudge ? (
          <mesh position={[0, 0.46, 0.16]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.16, 0.2, 0.03]} />
            <meshStandardMaterial color={C.cream} roughness={0.7} />
          </mesh>
        ) : (
          !isAccused && (
            <>
              <mesh position={[0, 0.44, 0.16]} rotation={[0.15, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.1, 0.3, 3]} />
                <meshStandardMaterial color={C.cream} roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.36, 0.19]} rotation={[0.15, 0, 0]}>
                <boxGeometry args={[0.05, 0.28, 0.02]} />
                <meshStandardMaterial color={tieColor} roughness={0.6} />
              </mesh>
            </>
          )
        )}

        {/* shoulders — widened so the head no longer competes with them for width; a broader
            yoke is most of what makes the figure read as an adult body rather than a lollipop. */}
        <mesh position={[0, SHOULDER_Y, 0]} castShadow>
          <boxGeometry args={[0.6, 0.15, 0.27]} />
          {cloth()}
        </mesh>
        {/* trapezius — a soft ramp from neck to shoulder so the neck doesn't spring from a flat bar */}
        <mesh position={[0, SHOULDER_Y + 0.05, -0.01]} castShadow>
          <cylinderGeometry args={[0.09, 0.2, 0.12, 16]} />
          {cloth()}
        </mesh>

        {arm(-1)}
        {arm(1)}

        {/* neck — longer and a touch thinner, lifting the head clear of the shoulders so there is
            visible neck between the two instead of a head sitting straight on the yoke. */}
        <mesh position={[0, 0.69, 0]}>
          <cylinderGeometry args={[0.052, 0.07, 0.17, 14]} />
          {skinMat()}
        </mesh>

        {/* head + face + hair — a touch smaller and more oval than a bald sphere, so the figure
            reads as a person rather than a mannequin */}
        <group ref={head} position={[0, HEAD_Y, 0]}>
          {/* cranium — an egg, taller than it is wide and narrowed front-to-back, so it reads as
              a head rather than a bald ball. */}
          <mesh castShadow scale={[0.9, 1.2, 0.92]}>
            <sphereGeometry args={[0.116, 32, 32]} />
            {skinMat()}
          </mesh>
          {/* jaw + chin — a narrower mass tucked under the cranium, tapering to a chin so the
              lower face comes to a point instead of bulging into a second sphere. */}
          {!isAccused && (
            <mesh position={[0, -0.092, 0.014]} scale={[0.78, 0.9, 0.84]}>
              <sphereGeometry args={[0.104, 20, 20]} />
              {skinMat()}
            </mesh>
          )}

          {!isAccused && (
            <>
              {/* ears */}
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.135, 0, 0]}>
                  <sphereGeometry args={[0.03, 8, 8]} />
                  {skinMat()}
                </mesh>
              ))}
              {/* eyes */}
              {[-1, 1].map((s) => (
                <mesh key={`e${s}`} position={[s * 0.05, 0.02, 0.108]}>
                  <sphereGeometry args={[0.02, 10, 10]} />
                  <meshStandardMaterial color="#1b1512" roughness={0.4} />
                </mesh>
              ))}
              {/* brows */}
              {[-1, 1].map((s) => (
                <mesh key={`b${s}`} position={[s * 0.05, 0.056, 0.112]}>
                  <boxGeometry args={[0.052, 0.012, 0.02]} />
                  <meshStandardMaterial color={isJudge ? "#b9b3a6" : hairColor} roughness={0.9} />
                </mesh>
              ))}
              {/* nose */}
              <mesh position={[0, -0.008, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.024, 0.066, 8]} />
                {skinMat()}
              </mesh>
              {/* mouth */}
              <mesh position={[0, -0.07, 0.108]}>
                <boxGeometry args={[0.056, 0.011, 0.01]} />
                <meshStandardMaterial color="#6b4a3a" roughness={0.7} />
              </mesh>
              <Hair style={hairStyle} color={isJudge ? "#b9b3a6" : hairColor} />
            </>
          )}
        </group>
      </group>

      {hot && <Nameplate position={[0, lift + HEAD_Y + 0.45, 0]} name={place.name} sub={place.role} />}
    </group>
  );
}

/* ---- fixed set dressing ---------------------------------------------------------------------- */

function Desk({ position, size, color = C.wood }: { position: Vec3; size: Vec3; color?: string }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, size[1] / 2, 0]}>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
      </mesh>
      {/* lit top */}
      <mesh position={[0, size[1] + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size[0] * 0.98, size[2] * 0.92]} />
        <meshStandardMaterial color={C.woodLit} roughness={0.38} metalness={0.08} />
      </mesh>
    </group>
  );
}

function WindowBank() {
  return (
    <group position={[-6.4, 3.2, -8.82]}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[i * 2.5, 0, 0]}>
          {/* bright warm daylight through the glass */}
          <mesh>
            <planeGeometry args={[2.0, 3.7]} />
            <meshStandardMaterial color={C.glass} emissive={C.glass} emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          {/* arched timber frame */}
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[2.2, 3.9, 0.08]} />
            <meshStandardMaterial color={C.panel} roughness={0.7} />
          </mesh>
          <mesh position={[-0.66, 0, 0.06]}>
            <boxGeometry args={[0.06, 3.7, 0.06]} />
            <meshStandardMaterial color={C.panelLit} />
          </mesh>
          <mesh position={[0.66, 0, 0.06]}>
            <boxGeometry args={[0.06, 3.7, 0.06]} />
            <meshStandardMaterial color={C.panelLit} />
          </mesh>
          {[-1.1, 0, 1.1].map((y) => (
            <mesh key={y} position={[0, y, 0.06]}>
              <boxGeometry args={[2.0, 0.07, 0.05]} />
              <meshStandardMaterial color={C.panelLit} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Warm wall pilasters + a chair-rail, so the walls read as panelled joinery, not flat planes. */
function WallJoinery() {
  return (
    <group>
      {[-8.2, -3.2, 3.2, 8.2].map((x) => (
        <mesh key={x} position={[x, 3.4, -8.78]} castShadow>
          <boxGeometry args={[0.5, 6.6, 0.18]} />
          <meshStandardMaterial color={C.panel} roughness={0.7} />
        </mesh>
      ))}
      {/* cornice + chair rail across the back wall */}
      <mesh position={[0, 6.0, -8.8]}>
        <boxGeometry args={[24, 0.3, 0.22]} />
        <meshStandardMaterial color={C.woodLit} roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.2, -8.8]}>
        <boxGeometry args={[24, 0.14, 0.2]} />
        <meshStandardMaterial color={C.woodLit} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** The flag on its pole beside the bench — warm cream field, a real vertical accent. */
function Flag({ x }: { x: number }) {
  return (
    <group position={[x, 0, -8.2]}>
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 4.8, 10]} />
        <meshStandardMaterial color={C.brass} metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.85, 0]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color={C.brass} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0.55, 4.0, 0]} rotation={[0, 0, 0]}>
        <planeGeometry args={[1.1, 0.72]} />
        <meshStandardMaterial color={C.cream} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ---- set dressing: the props that make the room lived-in rather than a showroom -------------- */

/** Warm book-spine tones for the shelves — leather-bound law reports, no two the same. */
const BOOKS = ["#6b3f2e", "#4a5a3e", "#7a5a2e", "#3e4a5c", "#5c3a3a", "#6a5a3a", "#83603a"] as const;

/** A short stack of files/paper on a desk — two leaves, slightly askew, so a table isn't bare. */
function Papers({ position, tint = "#e8dcc4" }: { position: Vec3; tint?: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.015, 0]} rotation={[0, 0.24, 0]}>
        <boxGeometry args={[0.3, 0.035, 0.4]} />
        <meshStandardMaterial color={C.cream} roughness={0.82} />
      </mesh>
      <mesh castShadow position={[0.12, 0.05, 0.05]} rotation={[0, -0.32, 0]}>
        <boxGeometry args={[0.26, 0.022, 0.34]} />
        <meshStandardMaterial color={tint} roughness={0.86} />
      </mesh>
    </group>
  );
}

/** One glazed bookcase of law reports — used to fill the empty back wall to the right of the seal. */
function BookCase({ position, width }: { position: Vec3; width: number }) {
  const cols = Math.max(4, Math.round(width / 0.2));
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, 1.42, 0.36]} />
        <meshStandardMaterial color={C.panel} roughness={0.72} />
      </mesh>
      {[-0.46, -0.02, 0.42].map((sy) => (
        <mesh key={sy} position={[0, sy, 0.17]}>
          <boxGeometry args={[width - 0.1, 0.04, 0.05]} />
          <meshStandardMaterial color={C.woodLit} roughness={0.5} />
        </mesh>
      ))}
      {[0, 1, 2].map((r) =>
        Array.from({ length: cols }, (_, i) => {
          const x = -width / 2 + 0.14 + (i * (width - 0.24)) / (cols - 1);
          const h = 0.3 + ((i * 5 + r * 3) % 4) * 0.02;
          return (
            <mesh key={`${r}_${i}`} position={[x, -0.3 + r * 0.44, 0.18]} castShadow>
              <boxGeometry args={[0.15, h, 0.22]} />
              <meshStandardMaterial color={BOOKS[(i * 3 + r * 2) % BOOKS.length]} roughness={0.84} />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

/** A gooseneck microphone — one on the bench, one on the podium in the well. */
function Microphone({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.04, 12]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, 0.02]} rotation={[0.28, 0, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.34, 8]} />
        <meshStandardMaterial color="#1f1f1f" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.32, 0.07]} rotation={[0.5, 0, 0]}>
        <capsuleGeometry args={[0.035, 0.06, 4, 10]} />
        <meshStandardMaterial color="#111" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Everything that dresses the trial set. Mounted only in the full courtroom. */
function SetDressing() {
  return (
    <group>
      {/* the back wall right of the great seal is bare — line it with law reports */}
      <BookCase position={[4.0, 3.15, -8.66]} width={3.6} />
      <BookCase position={[7.4, 3.15, -8.66]} width={2.6} />

      {/* files on the working surfaces — bench, clerk desk, both counsel tables */}
      <Papers position={[-0.9, 1.58, -6.5]} />
      <Papers position={[0.55, 0.88, -5.3]} tint="#dfe6ee" />
      <Papers position={[-2.2, 0.8, -2.7]} />
      <Papers position={[-3.5, 0.8, -3.05]} tint="#dfe6ee" />
      <Papers position={[2.6, 0.8, -2.7]} />
      <Papers position={[3.5, 0.8, -3.05]} tint="#dfe6ee" />

      {/* microphones where people speak */}
      <Microphone position={[0.5, 1.56, -6.35]} />
      <Microphone position={[0, 1.16, -3.95]} />
      <Microphone position={[4.3, 1.08, -4.95]} />

      {/* a carafe + tumbler on the bench */}
      <group position={[1.5, 1.56, -6.5]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.18, 14]} />
          <meshStandardMaterial color="#cdd6dc" roughness={0.25} metalness={0.2} transparent opacity={0.75} />
        </mesh>
        <mesh position={[0.16, -0.03, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.035, 0.1, 12]} />
          <meshStandardMaterial color="#dfe6ea" roughness={0.2} metalness={0.15} transparent opacity={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/** Coffered ceiling beams — warm timber grid, plus recessed warm downlights. */
function Ceiling() {
  return (
    <group>
      <mesh position={[0, 6.0, -1]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 26]} />
        <meshStandardMaterial color={C.wallLit} roughness={0.95} />
      </mesh>
      {[-6, -2, 2, 6].map((x) => (
        <mesh key={`bx${x}`} position={[x, 5.86, -1]} castShadow>
          <boxGeometry args={[0.3, 0.3, 26]} />
          <meshStandardMaterial color={C.panel} roughness={0.7} />
        </mesh>
      ))}
      {[-7, -3.5, 0, 3.5].map((z) => (
        <mesh key={`bz${z}`} position={[0, 5.86, z]} castShadow>
          <boxGeometry args={[24, 0.3, 0.3]} />
          <meshStandardMaterial color={C.panel} roughness={0.7} />
        </mesh>
      ))}
      {/* warm downlight fixtures */}
      {[-4, 0, 4].map((x) =>
        [-5, -1.5].map((z) => (
          <mesh key={`${x}_${z}`} position={[x, 5.82, z]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.28, 16]} />
            <meshStandardMaterial color={C.glass} emissive={C.glass} emissiveIntensity={0.7} toneMapped={false} />
          </mesh>
        )),
      )}
    </group>
  );
}

function CourtroomShell({ juryroom }: { juryroom: boolean }) {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow>
        <planeGeometry args={[24, 26]} />
        <meshStandardMaterial color={C.floor} roughness={0.72} metalness={0.04} />
      </mesh>
      {/* polished runner down the well */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -2.2]} receiveShadow>
        <planeGeometry args={[3.6, 9]} />
        <meshStandardMaterial color={C.stone} roughness={0.35} metalness={0.14} />
      </mesh>

      {/* back + side walls */}
      <mesh position={[0, 3.5, -9]} receiveShadow>
        <planeGeometry args={[24, 11]} />
        <meshStandardMaterial color={C.wall} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.1, -8.9]} receiveShadow>
        <planeGeometry args={[24, 2.2]} />
        <meshStandardMaterial color={C.panel} roughness={0.75} />
      </mesh>
      <mesh position={[-9, 3.5, -1]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[26, 11]} />
        <meshStandardMaterial color={C.wall} roughness={0.97} />
      </mesh>
      <mesh position={[9, 3.5, -1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[26, 11]} />
        <meshStandardMaterial color={C.wall} roughness={0.97} />
      </mesh>

      <Ceiling />
      {!juryroom && <WallJoinery />}
      {!juryroom && <WindowBank />}

      {/* great seal on the back wall, centred over the bench */}
      <group position={[0, 4.5, -8.86]}>
        <mesh>
          <ringGeometry args={[0.9, 1.16, 56]} />
          <meshStandardMaterial color={C.brass} metalness={0.55} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <circleGeometry args={[0.92, 48]} />
          <meshStandardMaterial color={C.panelLit} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.01]} rotation={[0, 0, Math.PI / 10]}>
          <circleGeometry args={[0.5, 5]} />
          <meshStandardMaterial color={C.brass} metalness={0.6} roughness={0.35} />
        </mesh>
      </group>

      {juryroom ? (
        <>
          <mesh position={[0, 0.92, -3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <cylinderGeometry args={[2.6, 2.6, 0.16, 48]} />
            <meshStandardMaterial color={C.woodLit} roughness={0.35} metalness={0.12} />
          </mesh>
          <group position={[0, 3.4, -3]}>
            <mesh position={[0, -0.1, 0]}>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial color={C.glass} emissive={C.glass} emissiveIntensity={1.4} toneMapped={false} />
            </mesh>
            <pointLight position={[0, -0.2, 0]} intensity={22} distance={14} color="#ffe6bd" castShadow />
          </group>
        </>
      ) : (
        <>
          {/* judge bench — raised timber mass with a panelled face, a rail, and a gavel */}
          <Desk position={[0, 0, -6.7]} size={[6.4, 1.55, 1.4]} />
          <mesh position={[0, 0.86, -5.98]} receiveShadow>
            <planeGeometry args={[6.0, 1.5]} />
            <meshStandardMaterial color={C.panelLit} roughness={0.6} />
          </mesh>
          <Desk position={[0, 1.05, -6.9]} size={[3.4, 0.55, 0.4]} color={C.panel} />
          {/* gavel + sound block on the bench */}
          <group position={[1.0, 1.6, -6.5]} rotation={[0, 0.5, 0]}>
            <mesh position={[0, 0.03, 0]}>
              <boxGeometry args={[0.34, 0.06, 0.2]} />
              <meshStandardMaterial color={C.woodHot} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.05, 0.05, 0.26, 12]} />
              <meshStandardMaterial color={C.woodHot} roughness={0.4} />
            </mesh>
            <mesh position={[0.18, 0.14, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.22, 10]} />
              <meshStandardMaterial color={C.woodHot} roughness={0.4} />
            </mesh>
          </group>

          {/* clerk desk below the bench */}
          <Desk position={[0, 0, -5.3]} size={[2.8, 0.85, 0.7]} />
          {/* witness box, raised, with a front panel */}
          <Desk position={[4.3, 0, -5.4]} size={[1.8, 1.05, 1.3]} />
          <mesh position={[4.3, 0.55, -4.78]}>
            <planeGeometry args={[1.7, 1.0]} />
            <meshStandardMaterial color={C.panelLit} roughness={0.65} />
          </mesh>
          {/* counsel tables */}
          <Desk position={[-2.85, 0, -2.8]} size={[2.8, 0.78, 1.2]} />
          <Desk position={[2.85, 0, -2.8]} size={[2.8, 0.78, 1.2]} />
          {/* podium in the well */}
          <Desk position={[0, 0, -4.1]} size={[0.9, 1.15, 0.7]} />
          {/* jury box — raised platform, a solid rail with balusters */}
          <mesh position={[7.3, 0.16, -3.5]} receiveShadow castShadow>
            <boxGeometry args={[2.4, 0.32, 5.4]} />
            <meshStandardMaterial color={C.panel} roughness={0.85} />
          </mesh>
          <Desk position={[6.25, 0, -3.5]} size={[0.18, 1.05, 5.4]} />
          {/* the bar rail across the room with a gate at centre */}
          <Desk position={[-4.5, 0, 0]} size={[7, 0.95, 0.22]} />
          <Desk position={[4.5, 0, 0]} size={[7, 0.95, 0.22]} />
          {/* gallery pews */}
          {[0, 1, 2].map((r) => (
            <group key={r}>
              <Desk position={[-4.3, 0, 1.9 + r * 1.5]} size={[6, 0.5, 0.5]} />
              <Desk position={[4.3, 0, 1.9 + r * 1.5]} size={[6, 0.5, 0.5]} />
            </group>
          ))}
          <Flag x={-2.4} />
          <Flag x={2.4} />
          <SetDressing />
        </>
      )}
    </group>
  );
}

/* ---- lights: warm daylight, bright, plus a soft spot that follows the speaker ---------------- */

function Lights({ juryroom, focus }: { juryroom: boolean; focus: Vec3 | null }) {
  const spot = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const cur = useRef(new THREE.Vector3(0, 1.2, -5));

  useFrame(() => {
    if (!spot.current) return;
    if (focus) cur.current.lerp(new THREE.Vector3(focus[0], focus[1] + 0.4, focus[2]), 0.08);
    target.position.copy(cur.current);
    target.updateMatrixWorld();
    spot.current.intensity = THREE.MathUtils.lerp(spot.current.intensity, focus ? 16 : 0, 0.08);
  });

  return (
    <>
      <ambientLight intensity={juryroom ? 0.85 : 1.05} color="#fff2dd" />
      <hemisphereLight args={["#ffeccb", "#4a3823", juryroom ? 0.5 : 0.85]} />
      {/* the warm daylight key, pouring in from the window bank */}
      <directionalLight position={[-6, 9, 3]} intensity={juryroom ? 1.1 : 2.5} color="#ffe3b3" castShadow>
        <orthographicCamera attach="shadow-camera" args={[-13, 13, 13, -13, 0.5, 42]} />
      </directionalLight>
      {/* soft warm fill from the gallery side */}
      <directionalLight position={[7, 6, 9]} intensity={0.7} color="#fff0d6" />
      {/* warm bounce over the well and the box */}
      <pointLight position={[0, 4.6, -3]} intensity={juryroom ? 12 : 24} distance={20} color="#ffe7c2" />
      {!juryroom && <pointLight position={[7, 3.8, -3.5]} intensity={16} distance={13} color="#ffeccb" />}
      {!juryroom && <pointLight position={[-6, 3.2, -7]} intensity={14} distance={15} color="#ffe1b0" />}
      {/* a soft, warm-white key that lifts whoever holds the floor out of the room */}
      <primitive object={target} />
      <spotLight ref={spot} position={[0, 6.0, -0.5]} angle={0.5} penumbra={0.8} distance={16} intensity={0} color="#fff1d8" target={target} />
    </>
  );
}

/* ---- the mounted, seated stage --------------------------------------------------------------- */

export function WalkableCourtroom({
  kind,
  people,
  activeSpeakerId,
}: {
  kind: Backdrop;
  people: Placed[];
  activeSpeakerId: string | null;
}) {
  const reduced = prefersReducedMotion();
  const juryroom = kind === "juryroom";

  // Nudge the renderer to lay down its first frame immediately on mount, so the room is painted
  // before anything else settles.
  useEffect(() => {
    const id = setTimeout(() => window.dispatchEvent(new Event("resize")), 50);
    return () => clearTimeout(id);
  }, []);

  // The seat the camera sits in, and where its gaze rests when the floor is quiet. In the
  // deliberation room the player sits at the round table instead of the (absent) jury box.
  const eye = useMemo<Vec3>(() => (juryroom ? [2.4, 1.55, -1.0] : PLAYER_EYE), [juryroom]);
  const base = useMemo(
    () => (juryroom ? new THREE.Vector3(-0.2, 1.05, -3.2) : new THREE.Vector3(0.4, 0.7, -4.7)),
    [juryroom],
  );

  // Where the camera aims when someone holds the floor, and how far away they are — both derived
  // from the speaker's seat. The AIM sits low on the body (chest/waist), deliberately BELOW the
  // head, so the figure rides high in the frame and clears the caption console beneath it; the
  // DISTANCE drives a zoom lens (below) so a speaker across the room is framed as large as one
  // in the box next to the player, instead of a distant speck.
  const focus = useMemo<{ aim: Vec3; dist: number } | null>(() => {
    const p = people.find((q) => q.id === activeSpeakerId);
    if (!p) return null;
    const aimY = p.position[1] + (p.seated ? 0.5 : 1.15);
    const aim: Vec3 = [p.position[0], aimY, p.position[2]];
    const dist = Math.hypot(aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]);
    return { aim, dist };
  }, [people, activeSpeakerId, eye]);
  const focusAim = focus?.aim ?? null;

  return (
    <div className="walk3d walk3d--seated">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        camera={{ fov: 54, position: eye, near: 0.05, far: 60 }}
        onCreated={({ scene, gl }) => {
          scene.background = new THREE.Color(C.ground);
          scene.fog = new THREE.Fog(C.ground, 24, 54);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.16;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <Lights juryroom={juryroom} focus={focusAim} />
        <CourtroomShell juryroom={juryroom} />
        {people.map((p) => (
          <Figure key={p.id} place={p} talking={p.id === activeSpeakerId} hot={p.id === activeSpeakerId} />
        ))}
        <JurorCamera eye={eye} base={base} focus={focus} reduced={reduced} />
      </Canvas>
    </div>
  );
}
