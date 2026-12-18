import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  OneEuroFilter3D,
  retargetLandmarksToPose3D,
  sampleExercisePose3D,
  type Pose3D,
  type StudioExercise,
  type Vec3,
  type WorldLandmark,
} from "./gymLab3dKinematics";

export type CameraPresetId = "front" | "side" | "threeQuarter";

export interface GymLab3DProps {
  exercise: StudioExercise;
  /** 0..100 rep cycle phase */
  repPhase: number;
  aiEnabled: boolean;
  /** Selected metric/joint id (e.g. 'hip', 'knee', 'elbow', 'spine', 'tempo') */
  selectedJointId?: string;
  /** Active fault flags (from MediaPipe/Rule Engine or sample rep peak) */
  faults?: {
    kneeValgus?: boolean;
    backRounding?: boolean;
    shallowDepth?: boolean;
    asymmetry?: boolean;
    elbowFlare?: boolean;
  };
  /** Optional real MediaPipe 33 poseWorldLandmarks or 2D frame keypoints */
  landmarks?: WorldLandmark[];
  /** Active camera preset */
  cameraPreset: CameraPresetId;
  /** Triggered when camera preset button is clicked to smoothly animate camera */
  cameraPresetNonce: number;
  /** Callback if WebGL is unsupported or context is lost */
  onWebGLFallback?: () => void;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: Vec3; target: Vec3 }> = {
  front: { pos: [0, 1.32, 3.45], target: [0, 0.92, 0] },
  side: { pos: [3.45, 1.28, 0.08], target: [0, 0.9, 0] },
  threeQuarter: { pos: [2.45, 1.52, 2.55], target: [0, 0.92, 0] },
};

const UP_VEC = new THREE.Vector3(0, 1, 0);

/** Helper that computes position, quaternion, and length to orient a limb mesh between two 3D points */
function computeSegmentTransform(a: Vec3, b: Vec3) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const length = Math.max(0.02, dir.length());
  const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir.normalize());
  return { mid, quat, length };
}

/** Sculpted anatomical limb segment (tapered capsule/cylinder + matte studio finish, NOT a stick) */
function AnatomicalLimb({
  start,
  end,
  radiusTop,
  radiusBottom,
  color,
  emissive = "#000000",
  emissiveIntensity = 0,
}: {
  start: Vec3;
  end: Vec3;
  radiusTop: number;
  radiusBottom: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  const { mid, quat, length } = useMemo(
    () => computeSegmentTransform(start, end),
    [start[0], start[1], start[2], end[0], end[1], end[2]]
  );
  return (
    <mesh position={mid} quaternion={quat} castShadow receiveShadow>
      <cylinderGeometry args={[radiusTop, radiusBottom, length, 16]} />
      <meshStandardMaterial
        color={color}
        roughness={0.78}
        metalness={0.05}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

/** Sculpted anatomical joint cap */
function JointCap({
  position,
  radius,
  color,
  emissive = "#000000",
  emissiveIntensity = 0,
}: {
  position: Vec3;
  radius: number;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[radius, 16, 16]} />
      <meshStandardMaterial
        color={color}
        roughness={0.75}
        metalness={0.05}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

/** 3D AI Angle Measurement Ring directly at a target joint */
function JointAngleRing({
  position,
  color,
  selected,
}: {
  position: Vec3;
  color: string;
  selected: boolean;
}) {
  const ringRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ringRef.current && selected) {
      ringRef.current.rotation.z += delta * 1.1;
    }
  });
  return (
    <group ref={ringRef} position={position}>
      <mesh rotation={[0, Math.PI / 4, 0]}>
        <torusGeometry args={[selected ? 0.13 : 0.095, selected ? 0.012 : 0.008, 12, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 1.45 : 0.95}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      {selected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.165, 0.006, 10, 36]} />
          <meshStandardMaterial
            color="#0099FF"
            emissive="#0099FF"
            emissiveIntensity={1.2}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}
    </group>
  );
}

/** Barbell + bumper plates automatically locked onto lWrist & rWrist */
function TrackedBarbell({ lWrist, rWrist }: { lWrist: Vec3; rWrist: Vec3 }) {
  const { mid, quat } = useMemo(
    () => computeSegmentTransform(lWrist, rWrist),
    [lWrist[0], lWrist[1], lWrist[2], rWrist[0], rWrist[1], rWrist[2]]
  );
  return (
    <group position={mid} quaternion={quat}>
      {/* Olympic barbell shaft (oriented along local Y by computeSegmentTransform) */}
      <mesh castShadow>
        <cylinderGeometry args={[0.015, 0.015, 2.08, 16]} />
        <meshStandardMaterial color="#8E939C" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Left & right sleeves + matte rubber bumper plates */}
      {[-0.74, 0.74].map((offsetY) => (
        <group key={offsetY} position={[0, offsetY, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.215, 0.215, 0.048, 28]} />
            <meshStandardMaterial color="#18191D" roughness={0.86} metalness={0.08} />
          </mesh>
          <mesh position={[0, offsetY > 0 ? 0.055 : -0.055, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.185, 0.185, 0.036, 24]} />
            <meshStandardMaterial color="#23262C" roughness={0.82} metalness={0.1} />
          </mesh>
          {/* Steel collar */}
          <mesh position={[0, offsetY > 0 ? 0.095 : -0.095, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.03, 14]} />
            <meshStandardMaterial color="#737882" metalness={0.72} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Minimal matte #0A0A0A Studio Gym environment: rubber floor, subtle grid, Squat Rack & Bench */
function GymStudioEnvironment({ exercise }: { exercise: StudioExercise }) {
  return (
    <group>
      {/* Matte rubber gym floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#101114" roughness={0.94} metalness={0.04} />
      </mesh>

      {/* Subtle calibration distance grid */}
      <gridHelper args={[10, 20, "#262930", "#181A1F"]} position={[0, 0.002, 0]} />

      {/* Lifting platform mat */}
      <mesh position={[0, 0.008, 0]} receiveShadow>
        <boxGeometry args={[2.5, 0.016, 2.0]} />
        <meshStandardMaterial color="#15171B" roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Matte steel Squat Rack (for Squat & Bench) */}
      {(exercise === "squat" || exercise === "bench") && (
        <group position={[0, 0, exercise === "bench" ? -0.35 : -0.22]}>
          {/* 4 uprights */}
          {[
            [-0.64, 1.12, -0.45],
            [0.64, 1.12, -0.45],
            [-0.64, 1.12, 0.25],
            [0.64, 1.12, 0.25],
          ].map((pos, idx) => (
            <mesh key={idx} position={pos as Vec3} castShadow receiveShadow>
              <boxGeometry args={[0.065, 2.24, 0.065]} />
              <meshStandardMaterial color="#1F2228" metalness={0.55} roughness={0.58} />
            </mesh>
          ))}
          {/* Top crossbars */}
          <mesh position={[0, 2.21, -0.45]} castShadow>
            <boxGeometry args={[1.34, 0.06, 0.06]} />
            <meshStandardMaterial color="#1F2228" metalness={0.55} roughness={0.58} />
          </mesh>
          <mesh position={[0, 2.21, 0.25]} castShadow>
            <boxGeometry args={[1.34, 0.06, 0.06]} />
            <meshStandardMaterial color="#1F2228" metalness={0.55} roughness={0.58} />
          </mesh>
          {/* Safety spotter arms */}
          {[-0.64, 0.64].map((x) => (
            <mesh key={x} position={[x, 0.68, -0.1]} castShadow>
              <boxGeometry args={[0.05, 0.05, 0.72]} />
              <meshStandardMaterial color="#2A2E36" metalness={0.6} roughness={0.52} />
            </mesh>
          ))}
        </group>
      )}

      {/* Matte flat gym bench (for Bench Press) */}
      {exercise === "bench" && (
        <group position={[0, 0, -0.02]}>
          {/* Cushion */}
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.32, 0.075, 1.24]} />
            <meshStandardMaterial color="#1B1D22" roughness={0.84} metalness={0.08} />
          </mesh>
          {/* Front & rear legs */}
          <mesh position={[0, 0.21, -0.46]} castShadow>
            <boxGeometry args={[0.07, 0.42, 0.07]} />
            <meshStandardMaterial color="#252830" metalness={0.58} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.21, 0.46]} castShadow>
            <boxGeometry args={[0.07, 0.42, 0.07]} />
            <meshStandardMaterial color="#252830" metalness={0.58} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.03, 0.46]} receiveShadow>
            <boxGeometry args={[0.42, 0.04, 0.08]} />
            <meshStandardMaterial color="#252830" metalness={0.58} roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Anatomical 3D Lifter + AI Joint Overlays */
function AnatomicalLifter({
  pose,
  aiEnabled,
  selectedJointId,
  faults,
}: {
  pose: Pose3D;
  aiEnabled: boolean;
  selectedJointId?: string;
  faults?: GymLab3DProps["faults"];
}) {
  const skinColor = "#B8B2A8";
  const topColor = "#24272D";
  const shortsColor = "#1B1E24";
  const shoeColor = "#2E323A";

  const kneeSelected = selectedJointId === "knee";
  const hipSelected = selectedJointId === "hip" || selectedJointId === "depth";
  const spineSelected = selectedJointId === "spine" || selectedJointId === "tempo";
  const elbowSelected = selectedJointId === "elbow";

  const kneeColor = kneeSelected
    ? "#0099FF"
    : faults?.kneeValgus
      ? "#F87171"
      : "#B8F22C";
  const hipColor = hipSelected
    ? "#0099FF"
    : faults?.shallowDepth
      ? "#FBBF24"
      : "#B8F22C";
  const spineColor = spineSelected
    ? "#0099FF"
    : faults?.backRounding
      ? "#F87171"
      : "#B8F22C";
  const elbowColor = elbowSelected
    ? "#0099FF"
    : faults?.elbowFlare
      ? "#F87171"
      : "#B8F22C";

  return (
    <group>
      {/* Head & Neck */}
      <mesh position={pose.head} castShadow>
        <sphereGeometry args={[0.105, 20, 20]} />
        <meshStandardMaterial color={skinColor} roughness={0.78} metalness={0.04} />
      </mesh>
      <AnatomicalLimb start={pose.neck} end={pose.head} radiusTop={0.052} radiusBottom={0.058} color={skinColor} />

      {/* Sculpted Upper Torso & Lower Core/Lumbar */}
      <AnatomicalLimb
        start={pose.spineMid}
        end={pose.neck}
        radiusTop={0.145}
        radiusBottom={0.165}
        color={topColor}
        emissive={aiEnabled && (spineSelected || faults?.backRounding) ? spineColor : "#000000"}
        emissiveIntensity={aiEnabled && (spineSelected || faults?.backRounding) ? 0.35 : 0}
      />
      <AnatomicalLimb
        start={pose.pelvis}
        end={pose.spineMid}
        radiusTop={0.14}
        radiusBottom={0.132}
        color={topColor}
        emissive={aiEnabled && (spineSelected || faults?.backRounding) ? spineColor : "#000000"}
        emissiveIntensity={aiEnabled && (spineSelected || faults?.backRounding) ? 0.45 : 0}
      />

      {/* Pelvis / Glute Block */}
      <AnatomicalLimb
        start={pose.lHip}
        end={pose.rHip}
        radiusTop={0.108}
        radiusBottom={0.108}
        color={shortsColor}
        emissive={aiEnabled && (hipSelected || faults?.shallowDepth) ? hipColor : "#000000"}
        emissiveIntensity={aiEnabled && (hipSelected || faults?.shallowDepth) ? 0.3 : 0}
      />

      {/* Shoulders / Deltoid Caps */}
      <AnatomicalLimb start={pose.lShoulder} end={pose.rShoulder} radiusTop={0.072} radiusBottom={0.072} color={topColor} />
      <JointCap position={pose.lShoulder} radius={0.078} color={topColor} />
      <JointCap position={pose.rShoulder} radius={0.078} color={topColor} />

      {/* Upper Arms & Forearms */}
      <AnatomicalLimb start={pose.lShoulder} end={pose.lElbow} radiusTop={0.056} radiusBottom={0.048} color={skinColor} />
      <AnatomicalLimb start={pose.rShoulder} end={pose.rElbow} radiusTop={0.056} radiusBottom={0.048} color={skinColor} />
      <JointCap
        position={pose.lElbow}
        radius={0.048}
        color={skinColor}
        emissive={aiEnabled && (elbowSelected || faults?.elbowFlare) ? elbowColor : "#000000"}
        emissiveIntensity={aiEnabled && (elbowSelected || faults?.elbowFlare) ? 0.6 : 0}
      />
      <JointCap
        position={pose.rElbow}
        radius={0.048}
        color={skinColor}
        emissive={aiEnabled && (elbowSelected || faults?.elbowFlare) ? elbowColor : "#000000"}
        emissiveIntensity={aiEnabled && (elbowSelected || faults?.elbowFlare) ? 0.6 : 0}
      />
      <AnatomicalLimb start={pose.lElbow} end={pose.lWrist} radiusTop={0.045} radiusBottom={0.036} color={skinColor} />
      <AnatomicalLimb start={pose.rElbow} end={pose.rWrist} radiusTop={0.045} radiusBottom={0.036} color={skinColor} />
      <JointCap position={pose.lWrist} radius={0.042} color={skinColor} />
      <JointCap position={pose.rWrist} radius={0.042} color={skinColor} />

      {/* Thighs (Quads/Hamstrings), Knees, Calves & Shoes */}
      <AnatomicalLimb start={pose.lHip} end={pose.lKnee} radiusTop={0.095} radiusBottom={0.072} color={shortsColor} />
      <AnatomicalLimb start={pose.rHip} end={pose.rKnee} radiusTop={0.095} radiusBottom={0.072} color={shortsColor} />
      <JointCap
        position={pose.lKnee}
        radius={0.068}
        color={skinColor}
        emissive={aiEnabled && (kneeSelected || faults?.kneeValgus) ? kneeColor : "#000000"}
        emissiveIntensity={aiEnabled && (kneeSelected || faults?.kneeValgus) ? 0.65 : 0}
      />
      <JointCap
        position={pose.rKnee}
        radius={0.068}
        color={skinColor}
        emissive={aiEnabled && (kneeSelected || faults?.kneeValgus) ? kneeColor : "#000000"}
        emissiveIntensity={aiEnabled && (kneeSelected || faults?.kneeValgus) ? 0.65 : 0}
      />
      <AnatomicalLimb start={pose.lKnee} end={pose.lAnkle} radiusTop={0.062} radiusBottom={0.044} color={skinColor} />
      <AnatomicalLimb start={pose.rKnee} end={pose.rAnkle} radiusTop={0.062} radiusBottom={0.044} color={skinColor} />

      {/* Athletic Shoes */}
      {[pose.lAnkle, pose.rAnkle].map((ankle, i) => (
        <mesh key={i} position={[ankle[0], 0.045, ankle[2] + 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 0.07, 0.24]} />
          <meshStandardMaterial color={shoeColor} roughness={0.85} metalness={0.06} />
        </mesh>
      ))}

      {/* Tracked Barbell */}
      <TrackedBarbell lWrist={pose.lWrist} rWrist={pose.rWrist} />

      {/* 3D AI Angle Measurement Rings (Only when AI Analysis is ON) */}
      {aiEnabled && (
        <group>
          <JointAngleRing position={pose.pelvis} color={hipColor} selected={hipSelected} />
          <JointAngleRing position={pose.lKnee} color={kneeColor} selected={kneeSelected} />
          <JointAngleRing position={pose.rKnee} color={kneeColor} selected={kneeSelected} />
          <JointAngleRing position={pose.spineMid} color={spineColor} selected={spineSelected} />
          {(elbowSelected || faults?.elbowFlare) && (
            <>
              <JointAngleRing position={pose.lElbow} color={elbowColor} selected={elbowSelected} />
              <JointAngleRing position={pose.rElbow} color={elbowColor} selected={elbowSelected} />
            </>
          )}
        </group>
      )}
    </group>
  );
}

/** Smooth Camera Preset Controller + OrbitControls clamped above floor */
function StudioCameraRig({
  preset,
  presetNonce,
}: {
  preset: CameraPresetId;
  presetNonce: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const animatingRef = useRef<boolean>(false);
  const targetPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].pos));
  const targetLook = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].target));

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    targetPos.current.set(...cfg.pos);
    targetLook.current.set(...cfg.target);
    animatingRef.current = true;
  }, [preset, presetNonce]);

  useFrame((_, delta) => {
    if (!animatingRef.current) return;
    const t = Math.min(1, delta * 6.5);
    camera.position.lerp(targetPos.current, t);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLook.current, t);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(targetPos.current) < 0.02) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={1.9}
      maxDistance={6.2}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minPolarAngle={0.22}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

/** Inner 3D Scene managing One-Euro smoothing when real MediaPipe landmarks stream in */
function GymLab3DScene(props: GymLab3DProps) {
  const filtersRef = useRef<Record<keyof Pose3D, OneEuroFilter3D> | null>(null);

  const pose = useMemo(() => {
    if (props.landmarks && props.landmarks.length >= 12) {
      const raw = retargetLandmarksToPose3D(props.landmarks, props.exercise, props.repPhase / 100);
      if (!filtersRef.current) {
        const keys = Object.keys(raw) as Array<keyof Pose3D>;
        filtersRef.current = Object.fromEntries(
          keys.map((k) => [k, new OneEuroFilter3D(1.8, 0.04, 1.0)])
        ) as Record<keyof Pose3D, OneEuroFilter3D>;
      }
      const smoothed = {} as Pose3D;
      for (const k of Object.keys(raw) as Array<keyof Pose3D>) {
        smoothed[k] = filtersRef.current[k].filter(raw[k], 1 / 60);
      }
      return smoothed;
    }
    return sampleExercisePose3D(props.exercise, props.repPhase / 100);
  }, [props.exercise, props.repPhase, props.landmarks]);

  return (
    <>
      <color attach="background" args={["#0A0A0A"]} />
      <fog attach="fog" args={["#0A0A0A", 6.5, 13]} />

      {/* 3-Point Soft Studio Lighting */}
      <ambientLight intensity={0.42} />
      <directionalLight
        position={[3.5, 5.2, 3.8]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={15}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0005}
      />
      {/* Cool Fill Light */}
      <directionalLight position={[-3.2, 2.8, 2.2]} intensity={0.55} color="#CBD5E1" />
      {/* Subtle Rim Light separating silhouette from #0A0A0A */}
      <directionalLight position={[0, 3.2, -3.6]} intensity={0.85} color="#E2E8F0" />

      <GymStudioEnvironment exercise={props.exercise} />
      <AnatomicalLifter
        pose={pose}
        aiEnabled={props.aiEnabled}
        selectedJointId={props.selectedJointId}
        faults={props.faults}
      />
      <StudioCameraRig preset={props.cameraPreset} presetNonce={props.cameraPresetNonce} />
    </>
  );
}

class WebGLErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export default function GymLab3D(props: GymLab3DProps) {
  const [supported, setSupported] = useState<boolean>(() => isWebGLAvailable());
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!supported) {
      props.onWebGLFallback?.();
    }
  }, [supported, props.onWebGLFallback]);

  useEffect(() => {
    const canvas = glCanvasRef.current;
    if (!canvas) return;
    const handleLost = (e: Event) => {
      e.preventDefault();
      setSupported(false);
      props.onWebGLFallback?.();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
    };
  }, [props.onWebGLFallback]);

  if (!supported) return null;

  return (
    <WebGLErrorBoundary
      onError={() => {
        setSupported(false);
        props.onWebGLFallback?.();
      }}
    >
      <div className="w-full h-full relative" style={{ background: "#0A0A0A" }}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: CAMERA_PRESETS[props.cameraPreset].pos, fov: 40, near: 0.1, far: 30 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            glCanvasRef.current = gl.domElement;
          }}
        >
          <GymLab3DScene {...props} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
