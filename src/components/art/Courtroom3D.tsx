import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Backdrop } from "./SceneBackdrop";

/**
 * The set, in real 3D. This is the noir courtroom and jury room the flat SVG in SceneBackdrop
 * used to draw, rebuilt as an actual lit volume the camera moves through — same composition
 * intent (one hard cold key from the window bank, black masses with a single lit edge, the
 * whole room crushed into the dark toward the frame), but now with genuine depth: the near rail
 * really sits in front of the bench, and the twelve jurors are figures in a box rather than
 * silhouettes painted on a plane.
 *
 * It obeys the same two rules the SVG stage did, so it is a drop-in replacement:
 *
 *   1. It is a SET. Purely decorative, aria-hidden, and pointer-transparent — it sits at
 *      z-index 0 behind the reading column and never takes an event away from the UI. The noir
 *      look (no figure is verdict-coded by color; semantic color belongs to the player's acts)
 *      is preserved: everything here is value, not hue.
 *   2. The camera does the same two motions — a pointer-driven drift so the player looks around
 *      the room a little, and a held dolly-in on every scene change. Reduced motion stills both.
 *
 * Fog carries the value crush: masses dissolve into the near-black ground toward the back of the
 * room, which is what keeps the architecture off the type without a per-room gradient.
 */

/* The palette, pulled straight from the noir tokens in styles.css so the room re-skins with the
   rest of the app. Names match --paper / --ink roles: ground is dark, the mark on it is light. */
// NOTE ON VALUES: these are the LIT-surface albedos, not the near-black of the flat SVG. In a
// physically-based renderer a ~4%-reflectance surface stays black no matter how hard you light
// it, so the noir look here comes from the lighting and the fog crushing distance into the
// ground — not from black paint. The masses are mid-value slate; the key and the fog do the rest.
const C = {
  ground: "#06080a", // the floor and the fog colour: distance dissolves into this
  mass: "#2a3138", // benches, rail, figures — mid slate so the key actually reads on them
  raised: "#3a424b", // a lit plane
  wall: "#232a30",
  glaze: "#9fb2c4",
  keyCold: "#cfdae4",
  edgeWarm: "#7a756b",
  seal: "#5b5750",
} as const;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type Pointer = { x: number; y: number };

/**
 * The camera. Drifts toward where the pointer is looking and dollies in from slightly back on
 * every scene change (replayed by resetting the clock when sceneId changes). Reduced motion
 * snaps to the composed shot and holds it.
 */
function Rig({
  pointer,
  sceneId,
  reduced,
  look,
}: {
  pointer: React.RefObject<Pointer>;
  sceneId: string;
  reduced: boolean;
  look: [number, number, number];
}) {
  const { camera } = useThree();
  const started = useRef(performance.now());
  const base = useMemo(() => new THREE.Vector3(0, 1.65, 9.4), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(...look), [look]);

  useEffect(() => {
    started.current = performance.now();
  }, [sceneId]);

  useFrame(() => {
    const t = reduced ? 1 : Math.min(1, (performance.now() - started.current) / 1300);
    const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out: a held camera creep, not a snap
    const p = pointer.current ?? { x: 0, y: 0 };
    const px = reduced ? 0 : p.x;
    const py = reduced ? 0 : p.y;

    target.set(
      base.x + px * 1.05,
      base.y - py * 0.55,
      base.z + (1 - ease) * 1.7, // dolly: start 1.7 back, settle to base
    );
    camera.position.lerp(target, reduced ? 1 : 0.09);
    camera.lookAt(lookAt);
  });

  return null;
}

/* --- reusable masses ------------------------------------------------------------------------ */

/** A dark box with one hard lit edge — the whole noir vocabulary of the set in one primitive. */
function Mass({
  position,
  size,
  color = C.mass,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.85} metalness={0.05} />
    </mesh>
  );
}

/** A juror: capsule body, sphere head, unlit-dark so the key only ever rims them. No figure is
 *  colored — they are all the same mass, exactly as the bible requires. */
function Figure({ position, seed = 0 }: { position: [number, number, number]; seed?: number }) {
  const lean = Math.sin(seed * 12.9898) * 0.06;
  return (
    <group position={position} rotation={[0, -Math.PI / 2 + lean, 0]}>
      <mesh position={[0, 0.55, 0]}>
        <capsuleGeometry args={[0.2, 0.5, 6, 12]} />
        <meshStandardMaterial color={C.mass} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color={C.raised} roughness={0.9} />
      </mesh>
    </group>
  );
}

/* --- the courtroom -------------------------------------------------------------------------- */

function WindowBank() {
  // Three tall windows on the back wall: the room's only light source. The glaze is emissive so
  // it reads as the source; dark mullions and venetian slats bar the light before it enters.
  return (
    <group position={[-3.4, 3.1, -8.85]}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[i * 2.5, 0, 0]}>
          <mesh>
            <planeGeometry args={[2, 3.4]} />
            <meshStandardMaterial
              color={C.glaze}
              emissive={C.keyCold}
              emissiveIntensity={2.2}
              roughness={1}
            />
          </mesh>
          {/* vertical mullion */}
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.08, 3.4, 0.06]} />
            <meshStandardMaterial color={C.ground} />
          </mesh>
          {/* venetian slats */}
          {Array.from({ length: 8 }, (_, s) => (
            <mesh key={s} position={[0, 1.5 - s * 0.42, 0.05]}>
              <boxGeometry args={[2, 0.16, 0.05]} />
              <meshStandardMaterial color={C.ground} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Seal() {
  // The great seal on the back wall, catching only a rim of the key.
  return (
    <group position={[4.2, 3.2, -8.7]}>
      <mesh>
        <ringGeometry args={[0.7, 0.95, 48]} />
        <meshStandardMaterial color={C.seal} emissive={C.keyCold} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <circleGeometry args={[0.72, 48]} />
        <meshStandardMaterial color={C.ground} />
      </mesh>
    </group>
  );
}

function CourtroomSet() {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={C.ground} roughness={1} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 4, -9]}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color={C.wall} roughness={1} />
      </mesh>

      <WindowBank />
      <Seal />

      {/* judge's bench — a raised black mass, lit hard on its left face by the window key */}
      <Mass position={[0, 1.15, -6.2]} size={[5.2, 2.3, 1.3]} />
      <Mass position={[0, 2.45, -6.4]} size={[3, 0.5, 0.4]} color={C.raised} />

      {/* the well: prosecution and defense tables facing the bench */}
      <Mass position={[-2.6, 0.5, -3.6]} size={[2.2, 0.12, 1.1]} color={C.raised} />
      <Mass position={[2.6, 0.5, -3.6]} size={[2.2, 0.12, 1.1]} color={C.raised} />

      {/* gallery benches receding toward the camera, each lower into the dark */}
      {[0, 1, 2, 3].map((r) => (
        <Mass
          key={r}
          position={[0, 0.5 - r * 0.02, -1.4 + r * 1.7]}
          size={[9 + r * 1.2, 0.5, 0.5]}
        />
      ))}

      {/* jury box on the right — twelve figures in two rows, the reason the player is here */}
      <group position={[5.4, 0, -4.2]} rotation={[0, -0.32, 0]}>
        <Mass position={[0, 0.55, 0.9]} size={[0.35, 1.1, 5]} />
        <Mass position={[0, 0.35, -0.4]} size={[1.6, 0.7, 5]} color={C.raised} />
        {Array.from({ length: 6 }, (_, i) => (
          <Figure key={`f${i}`} position={[0.2, 0.45, -1.9 + i * 0.78]} seed={i + 1} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <Figure key={`b${i}`} position={[0.9, 0.55, -1.9 + i * 0.78]} seed={i + 7} />
        ))}
      </group>

      {/* the near rail the player sits behind — closest, darkest */}
      <Mass position={[0, 0.55, 6]} size={[16, 1.1, 0.4]} />
    </group>
  );
}

/* --- the jury room -------------------------------------------------------------------------- */

function JuryRoomSet() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={C.ground} roughness={1} />
      </mesh>
      <mesh position={[0, 4, -9]}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color={C.wall} roughness={1} />
      </mesh>

      {/* the blinded window at the back, shut — deliberation happens sealed off */}
      <group position={[0, 3.6, -8.85]}>
        <mesh>
          <planeGeometry args={[3, 1.9]} />
          <meshStandardMaterial color={C.raised} />
        </mesh>
        {Array.from({ length: 9 }, (_, s) => (
          <mesh key={s} position={[0, 0.8 - s * 0.2, 0.03]}>
            <boxGeometry args={[3, 0.09, 0.04]} />
            <meshStandardMaterial color={C.wall} />
          </mesh>
        ))}
      </group>

      {/* the low hanging lamp — the only light in the room, man-made and interrogative */}
      <group position={[0, 3.4, -3]}>
        <mesh>
          <coneGeometry args={[0.4, 0.5, 24, 1, true]} />
          <meshStandardMaterial color={C.raised} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color={C.keyCold} emissive={C.keyCold} emissiveIntensity={1.4} />
        </mesh>
        <pointLight position={[0, -0.2, 0]} intensity={14} distance={12} color={C.keyCold} />
      </group>

      {/* the round table — the one lit surface, brightest under the lamp */}
      <mesh position={[0, 0.9, -3]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.6, 2.6, 0.16, 48]} />
        <meshStandardMaterial color={C.raised} roughness={0.6} metalness={0.1} />
      </mesh>

      {/* twelve chairs around it, the two nearest the lamp catching a rim */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const x = Math.sin(a) * 3.4;
        const z = -3 + Math.cos(a) * 3.4;
        return <Figure key={i} position={[x, 0.45, z]} seed={i + 1} />;
      })}
    </group>
  );
}

/* --- lights --------------------------------------------------------------------------------- */

function Lights({ kind }: { kind: Backdrop }) {
  if (kind === "juryroom") {
    // The lamp point-light does the work, but the room still has to READ behind the scrim.
    return (
      <>
        <ambientLight intensity={0.28} color={C.keyCold} />
        <directionalLight position={[-4, 8, 5]} intensity={1.1} color={C.keyCold} />
      </>
    );
  }
  // Courtroom: one hard cold key from the window side, upper-left, plus fill so the black masses
  // catch enough light to read as architecture rather than dissolving into the ground.
  return (
    <>
      <ambientLight intensity={0.3} color={C.keyCold} />
      <directionalLight position={[-7, 9, 3]} intensity={2.4} color={C.keyCold} />
      <directionalLight position={[6, 3, 8]} intensity={0.5} color={C.edgeWarm} />
      {/* a soft fill riding with the camera so the near rail and gallery aren't pure void */}
      <pointLight position={[0, 4, 7]} intensity={11} distance={22} color={C.keyCold} />
    </>
  );
}

/* --- the mounted stage ---------------------------------------------------------------------- */

export function Courtroom3D({ kind, sceneId }: { kind: Backdrop; sceneId: string }) {
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  if (kind === "none") return null;

  const look: [number, number, number] = kind === "juryroom" ? [0, 1.2, -3] : [0, 1.4, -5];

  return (
    <div className="stage3d" aria-hidden="true">
      <Canvas
        flat
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        camera={{ fov: 42, position: [0, 1.65, 9.4], near: 0.1, far: 60 }}
        onCreated={({ scene }) => {
          scene.background = new THREE.Color(C.ground);
          // Fog carries the value-crush into the back of the room, but pulled far enough back that
          // the bench and jury box stay legible — only the deep wall dissolves.
          scene.fog = new THREE.Fog(C.ground, 14, 52);
        }}
      >
        <Rig pointer={pointer} sceneId={sceneId} reduced={reduced} look={look} />
        <Lights kind={kind} />
        {kind === "courtroom" ? <CourtroomSet /> : <JuryRoomSet />}
      </Canvas>
    </div>
  );
}
