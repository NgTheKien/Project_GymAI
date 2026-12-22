import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  OneEuroFilter3D,
  lerpVec3,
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
  /** Optional external .glb model URL (reserved for future Draco athlete asset; never auto-fetched) */
  modelUrl?: string;
  /** Callback if WebGL is unsupported or context is lost */
  onWebGLFallback?: () => void;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: Vec3; target: Vec3 }> = {
  front: { pos: [0, 1.32, 3.45], target: [0, 0.92, 0] },
  side: { pos: [4.35, 1.38, 0.1], target: [0, 1.0, -0.04] },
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
            <meshStandardMaterial color="#23262E" roughness={0.82} metalness={0.1} />
          </mesh>
          <mesh position={[0, offsetY > 0 ? 0.055 : -0.055, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.185, 0.185, 0.036, 24]} />
            <meshStandardMaterial color="#2E323C" roughness={0.78} metalness={0.12} />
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
function GymStudioEnvironment({
  exercise,
  cameraPreset,
}: {
  exercise: StudioExercise;
  cameraPreset: CameraPresetId;
}) {
  const fadeNearSideRack = cameraPreset === "side";
  return (
    <group>
      {/* Matte rubber gym floor (Graphite #181A1F for clear silhouette separation) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#181A1F" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Subtle calibration distance grid */}
      <gridHelper args={[10, 20, "#343945", "#232730"]} position={[0, 0.002, 0]} />

      {/* Lifting platform mat */}
      <mesh position={[0, 0.008, 0]} receiveShadow>
        <boxGeometry args={[2.5, 0.016, 2.0]} />
        <meshStandardMaterial color="#22252D" roughness={0.88} metalness={0.06} />
      </mesh>

      {/* Matte steel Squat Rack (for Squat & Bench) */}
      {(exercise === "squat" || exercise === "bench") && (
        <group position={[0, 0, exercise === "bench" ? -0.35 : -0.22]}>
          {/* 4 uprights (hide near-side +X uprights in 90° Side View so hip/torso stay 100% unobstructed) */}
          {[
            [-0.64, 1.12, -0.45],
            [0.64, 1.12, -0.45],
            [-0.64, 1.12, 0.25],
            [0.64, 1.12, 0.25],
          ].map((pos, idx) => {
            if (fadeNearSideRack && pos[0] > 0) return null;
            return (
              <mesh key={idx} position={pos as Vec3} castShadow receiveShadow>
                <boxGeometry args={[0.065, 2.24, 0.065]} />
                <meshStandardMaterial color="#323742" metalness={0.52} roughness={0.46} />
              </mesh>
            );
          })}
          {/* Top crossbars */}
          <mesh position={[0, 2.21, -0.45]} castShadow>
            <boxGeometry args={[1.34, 0.06, 0.06]} />
            <meshStandardMaterial color="#323742" metalness={0.52} roughness={0.46} />
          </mesh>
          <mesh position={[0, 2.21, 0.25]} castShadow>
            <boxGeometry args={[1.34, 0.06, 0.06]} />
            <meshStandardMaterial color="#323742" metalness={0.52} roughness={0.46} />
          </mesh>
          {/* Safety spotter arms */}
          {[-0.64, 0.64].map((x) => {
            if (fadeNearSideRack && x > 0) return null;
            return (
              <mesh key={x} position={[x, 0.68, -0.1]} castShadow>
                <boxGeometry args={[0.05, 0.05, 0.72]} />
                <meshStandardMaterial color="#3B414E" metalness={0.55} roughness={0.44} />
              </mesh>
            );
          })}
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

/** Draws crisp transparent "GymAI" chest/back logo texture and disposes it on unmount */
function useGymAiLogoTexture(): THREE.CanvasTexture | null {
  const texture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "700 104px Inter, system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const gymText = "Gym";
    const aiText = "AI";
    const gymWidth = ctx.measureText(gymText).width;
    const aiWidth = ctx.measureText(aiText).width;
    const startX = (canvas.width - (gymWidth + aiWidth)) / 2;
    const centerY = canvas.height / 2 + 4;

    ctx.fillStyle = "#F5F5F4";
    ctx.fillText(gymText, startX, centerY);
    ctx.fillStyle = "#22C55E";
    ctx.fillText(aiText, startX + gymWidth, centerY);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return texture;
}

/** Computes orthonormal torso frame (position + quaternion + forward/up) for logos & hair cap */
function computeTorsoFrame(pose: Pose3D) {
  const lSh = new THREE.Vector3(...pose.lShoulder);
  const rSh = new THREE.Vector3(...pose.rShoulder);
  const spine = new THREE.Vector3(...pose.spineMid);
  const neck = new THREE.Vector3(...pose.neck);

  const rawRight = new THREE.Vector3().subVectors(rSh, lSh);
  const right = rawRight.lengthSq() > 1e-5 ? rawRight.normalize() : new THREE.Vector3(1, 0, 0);

  const rawUp = new THREE.Vector3().subVectors(neck, spine);
  const up = rawUp.lengthSq() > 1e-5 ? rawUp.normalize() : new THREE.Vector3(0, 1, 0);

  const forward = new THREE.Vector3().crossVectors(right, up);
  if (forward.lengthSq() < 1e-5) forward.set(0, 0, 1);
  forward.normalize();

  const orthoRight = new THREE.Vector3().crossVectors(up, forward).normalize();
  const basis = new THREE.Matrix4().makeBasis(orthoRight, up, forward);
  const frontQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
  const backFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  const backQuat = frontQuat.clone().multiply(backFlip);

  const chestCenter = new THREE.Vector3().lerpVectors(spine, neck, 0.56);
  const frontPos = chestCenter.clone().addScaledVector(forward, 0.158);
  const backPos = chestCenter.clone().addScaledVector(forward, -0.158);

  const hairPos: Vec3 = [
    pose.head[0] + up.x * 0.026 - forward.x * 0.022,
    pose.head[1] + up.y * 0.026 - forward.y * 0.022,
    pose.head[2] + up.z * 0.026 - forward.z * 0.022,
  ];

  return { frontPos, frontQuat, backPos, backQuat, hairPos };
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
  const logoTexture = useGymAiLogoTexture();

  const skinColor = "#C89B7B";
  const hairColor = "#1A1B1E";
  const topColor = "#4B515C";
  const shortsColor = "#252A34";
  const shoeColor = "#2C313B";
  const soleColor = "#3D434E";

  const lSleeveEnd = useMemo(() => lerpVec3(pose.lShoulder, pose.lElbow, 0.42), [pose.lShoulder, pose.lElbow]);
  const rSleeveEnd = useMemo(() => lerpVec3(pose.rShoulder, pose.rElbow, 0.42), [pose.rShoulder, pose.rElbow]);
  const lShortEnd = useMemo(() => lerpVec3(pose.lHip, pose.lKnee, 0.62), [pose.lHip, pose.lKnee]);
  const rShortEnd = useMemo(() => lerpVec3(pose.rHip, pose.rKnee, 0.62), [pose.rHip, pose.rKnee]);
  const torsoFrame = useMemo(() => computeTorsoFrame(pose), [pose]);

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
      {/* Head, Sculpted Dark Hair & Neck */}
      <mesh position={pose.head} castShadow>
        <sphereGeometry args={[0.102, 20, 20]} />
        <meshStandardMaterial color={skinColor} roughness={0.76} metalness={0.04} />
      </mesh>
      <mesh position={torsoFrame.hairPos} castShadow>
        <sphereGeometry args={[0.094, 18, 18]} />
        <meshStandardMaterial color={hairColor} roughness={0.88} metalness={0.04} />
      </mesh>
      <AnatomicalLimb start={pose.neck} end={pose.head} radiusTop={0.052} radiusBottom={0.058} color={skinColor} />

      {/* Sculpted Upper Torso & Lower Core/Lumbar (Charcoal Compression Tee) */}
      <AnatomicalLimb
        start={pose.spineMid}
        end={pose.neck}
        radiusTop={0.146}
        radiusBottom={0.162}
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

      {/* Crisp GymAI Chest & Back Branding Decals */}
      {logoTexture && (
        <>
          <mesh position={torsoFrame.frontPos} quaternion={torsoFrame.frontQuat}>
            <planeGeometry args={[0.21, 0.08]} />
            <meshStandardMaterial
              map={logoTexture}
              transparent
              roughness={0.65}
              metalness={0.05}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
          <mesh position={torsoFrame.backPos} quaternion={torsoFrame.backQuat}>
            <planeGeometry args={[0.21, 0.08]} />
            <meshStandardMaterial
              map={logoTexture}
              transparent
              roughness={0.65}
              metalness={0.05}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </>
      )}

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

      {/* Short-Sleeve Compression Upper Arms + Bare Athletic Arms */}
      <AnatomicalLimb start={pose.lShoulder} end={lSleeveEnd} radiusTop={0.064} radiusBottom={0.058} color={topColor} />
      <AnatomicalLimb start={lSleeveEnd} end={pose.lElbow} radiusTop={0.052} radiusBottom={0.046} color={skinColor} />
      <AnatomicalLimb start={pose.rShoulder} end={rSleeveEnd} radiusTop={0.064} radiusBottom={0.058} color={topColor} />
      <AnatomicalLimb start={rSleeveEnd} end={pose.rElbow} radiusTop={0.052} radiusBottom={0.046} color={skinColor} />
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

      {/* Black Compression Shorts (62% thigh) + Bare Lower Quads, Knees, Calves & Shoes */}
      <AnatomicalLimb start={pose.lHip} end={lShortEnd} radiusTop={0.102} radiusBottom={0.084} color={shortsColor} />
      <AnatomicalLimb start={lShortEnd} end={pose.lKnee} radiusTop={0.078} radiusBottom={0.068} color={skinColor} />
      <AnatomicalLimb start={pose.rHip} end={rShortEnd} radiusTop={0.102} radiusBottom={0.084} color={shortsColor} />
      <AnatomicalLimb start={rShortEnd} end={pose.rKnee} radiusTop={0.078} radiusBottom={0.068} color={skinColor} />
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

      {/* Athletic Shoes + Sole */}
      {[pose.lAnkle, pose.rAnkle].map((ankle, i) => (
        <group key={i} position={[ankle[0], 0.04, ankle[2] + 0.05]}>
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.056, 0.24]} />
            <meshStandardMaterial color={shoeColor} roughness={0.85} metalness={0.06} />
          </mesh>
          <mesh position={[0, -0.022, 0]} receiveShadow>
            <boxGeometry args={[0.104, 0.02, 0.248]} />
            <meshStandardMaterial color={soleColor} roughness={0.9} metalness={0.04} />
          </mesh>
        </group>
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

      {/* 3-Point Soft Studio Lighting + Hemisphere + Boosted Rim for Silhouette Separation */}
      <ambientLight intensity={0.48} />
      <hemisphereLight args={["#E2E8F0", "#1E2026", 0.4]} />
      <directionalLight
        position={[3.5, 5.2, 3.8]}
        intensity={1.65}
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
      <directionalLight position={[-3.2, 2.8, 2.2]} intensity={0.72} color="#CBD5E1" />
      {/* Boosted Rim Light separating silhouette from #0A0A0A */}
      <directionalLight position={[0, 3.4, -3.6]} intensity={1.55} color="#F1F5F9" />

      <GymStudioEnvironment exercise={props.exercise} cameraPreset={props.cameraPreset} />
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
