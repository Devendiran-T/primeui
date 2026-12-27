import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from 'framer-motion';
import { EarthRim, RIM_LAYER, updateRim } from './EarthRim';
import { EarthShatter, getShatterProgress } from './earthShatter';

const CAMERA_Z = 24;
const CAMERA_FOV = 16;
const IDLE_ROTATION_SPEED = 0.042;
const CLOUD_DRIFT_SPEED = 0.009;
const MAX_SCROLL_PITCH_BOOST = 0.12;
const MAX_DRAG_YAW_VELOCITY = 2.4;

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface InteractionState {
  isDragging: boolean;
  dragMode: 'idle' | 'pending' | 'horizontal';
  pointerId: number | null;
  pointerType: string;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  pendingYawDelta: number;
  yawVelocity: number;
  scrollPitchVelocity: number;
  lastScrollY: number;
  /** 0 = the Earth is whole, 1 = it has flown apart. */
  shatter: number;
}

function isPointOverEarthHorizon(clientX: number, clientY: number): boolean {
  if (typeof window === 'undefined') return false;
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const u = (clientX - w * 0.5) / (w * 0.5);
  const horizonTopY = h * (1 - 0.14 * Math.max(0, 1 - u * u));
  return clientY >= horizonTopY - 18;
}

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('a, button, input, textarea, select, [role="button"], [data-no-earth-drag]')
  );
}

interface EarthSceneProps {
  prefersReducedMotion: boolean;
  isTabVisible: boolean;
  interactionRef: React.RefObject<InteractionState>;
  shatterStageRef?: React.RefObject<HTMLElement | null>;
}

const EarthScene: React.FC<EarthSceneProps> = ({
  prefersReducedMotion,
  isTabVisible,
  interactionRef,
  shatterStageRef,
}) => {
  const { size, gl } = useThree();
  const globeGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const tempPitchQuat = useMemo(() => new THREE.Quaternion(), []);
  const tempYawQuat = useMemo(() => new THREE.Quaternion(), []);
  const bufferSize = useMemo(() => new THREE.Vector2(), []);
  const initializedRef = useRef(false);

  const [colorMap, normalMap, specularMap, cloudsMap] = useLoader(THREE.TextureLoader, [
    '/assets/earth/earth_day_4096.jpg',
    '/assets/earth/earth_normal_2048.jpg',
    '/assets/earth/earth_specular_2048.jpg',
    '/assets/earth/earth_clouds_2048.jpg',
  ]);

  useEffect(() => {
    const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    colorMap.colorSpace = THREE.SRGBColorSpace;

    [colorMap, normalMap, specularMap, cloudsMap].forEach((tex) => {
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
    });
  }, [gl, colorMap, normalMap, specularMap, cloudsMap]);

  const normalScale = useMemo(() => new THREE.Vector2(1.05, 1.05), []);
  const specularColor = useMemo(() => new THREE.Color('#163861'), []);

  const aspect = size.width / Math.max(1, size.height);
  const visibleHeight = 2 * Math.tan((CAMERA_FOV * Math.PI) / 360) * CAMERA_Z;
  const visibleWidth = visibleHeight * aspect;
  const halfWidth = visibleWidth * 0.5;
  const bottomEdgeY = -visibleHeight * 0.5;

  // Preserve exact edge-to-edge horizon arc and vertical placement
  const arcHeight = visibleHeight * 0.14;
  const earthRadius = (halfWidth * halfWidth + arcHeight * arcHeight) / (2 * arcHeight);
  const earthY = bottomEdgeY + arcHeight - earthRadius;

  useEffect(() => {
    const globe = globeGroupRef.current;
    if (!globe || initializedRef.current) return;
    initializedRef.current = true;
    // Frame India, Arabian Peninsula, Asia, Africa & Indian Ocean sharply at the horizon
    const euler = new THREE.Euler(-0.08, -Math.PI * 0.86, -0.04, 'ZYX');
    globe.quaternion.setFromEuler(euler);
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const globe = globeGroupRef.current;
    const clouds = cloudsRef.current;
    const state = interactionRef.current;
    if (!globe || !state) return;

    const motionScale = prefersReducedMotion ? 0.45 : 1;

    // 1. Direct horizontal drag input (mouse or touch) takes priority
    let yawStep = 0;
    if (state.pendingYawDelta !== 0) {
      yawStep += state.pendingYawDelta;
      state.pendingYawDelta = 0;
    }

    // 2. Smooth momentum after release
    if (!state.isDragging && Math.abs(state.yawVelocity) > 0.0005) {
      yawStep += state.yawVelocity * delta;
      state.yawVelocity *= Math.exp(-delta * 4.2);
    } else if (!state.isDragging) {
      state.yawVelocity = 0;
    }

    if (yawStep !== 0) {
      tempYawQuat.setFromAxisAngle(AXIS_Y, yawStep);
      globe.quaternion.premultiply(tempYawQuat);
    }

    // 3. Smooth scroll response (never interrupts continuous rotation or manual drag)
    const scrollEffect = state.isDragging ? 0 : state.scrollPitchVelocity;
    state.scrollPitchVelocity *= Math.exp(-delta * 3.4);

    if (isTabVisible) {
      const basePitchSpeed = IDLE_ROTATION_SPEED * motionScale;
      const totalPitchSpeed = basePitchSpeed + scrollEffect * motionScale;
      tempPitchQuat.setFromAxisAngle(AXIS_X, -totalPitchSpeed * delta);
      globe.quaternion.premultiply(tempPitchQuat);

      if (clouds) {
        clouds.rotation.x -= delta * CLOUD_DRIFT_SPEED * motionScale;
      }
    }

    globe.quaternion.normalize();
  });

  const shatterRef = useRef<EarthShatter | null>(null);
  const shatterStartedRef = useRef(false);
  const framesRef = useRef(0);
  const rimRef = useRef<THREE.ShaderMaterial | null>(null);
  useEffect(
    () => () => {
      shatterRef.current?.dispose();
      shatterRef.current = null;
    },
    []
  );

  // Takes over the drawing: a whole Earth, an Earth flying apart, or nothing at all
  useFrame((root, rawDelta) => {
    const state = interactionRef.current;
    const stage = shatterStageRef?.current?.getBoundingClientRect();
    const target = stage ? getShatterProgress(stage.top, stage.height, window.innerHeight) : 0;
    // Page opened further down: show that moment directly
    const follow = shatterStartedRef.current ? 1 - Math.exp(-Math.min(rawDelta, 0.1) * 10) : 1;
    shatterStartedRef.current = true;
    state.shatter += (target - state.shatter) * follow;
    if (Math.abs(target - state.shatter) < 0.0005) state.shatter = target;

    root.gl.getDrawingBufferSize(bufferSize);
    const rimFade = rimRef.current ? updateRim(rimRef.current, bufferSize.y, state.shatter) : 0;

    if (state.shatter <= 0) {
      root.camera.layers.enable(RIM_LAYER);
      root.gl.render(root.scene, root.camera);
      framesRef.current += 1;
      if (stage && framesRef.current === 90) {
        shatterRef.current ??= new EarthShatter();
        shatterRef.current.prepare(root.gl, root.size.width, root.size.height);
      }
    } else if (state.shatter >= 1) {
      root.gl.clear();
    } else {
      shatterRef.current ??= new EarthShatter();
      const { width, height } = root.size;
      root.camera.layers.set(0);
      shatterRef.current.render(root.gl, root.scene, root.camera, width, height, state.shatter);
      if (rimFade > 0) {
        // The glow stays in place on top of the first cracks and goes out
        root.camera.layers.set(RIM_LAYER);
        root.gl.autoClear = false;
        root.gl.render(root.scene, root.camera);
        root.gl.autoClear = true;
        root.camera.layers.set(0);
      }
    }
  }, 1);

  return (
    <>
      {/* Balanced NASA-style daylight illumination: highlights crisp continents, coastlines & blue oceans */}
      <ambientLight intensity={0.46} color="#e2ecff" />
      <hemisphereLight args={['#d8e8ff', '#090e1c', 0.48]} />
      <directionalLight position={[6, 12, 14]} intensity={2.5} color="#fffaf2" />

      <group position={[0, earthY, 0]} scale={earthRadius}>
        <group ref={globeGroupRef}>
          {/* High-Resolution 4K Earth Surface */}
          <mesh>
            <sphereGeometry args={[1, 192, 128]} />
            <meshPhongMaterial
              map={colorMap}
              normalMap={normalMap}
              normalScale={normalScale}
              specularMap={specularMap}
              specular={specularColor}
              shininess={10}
            />
          </mesh>

          {/* Minimal, Subtle Cloud Layer — discards light haze via alphaTest so all 7 continents remain crisp */}
          <mesh ref={cloudsRef}>
            <sphereGeometry args={[1.003, 128, 96]} />
            <meshPhongMaterial
              map={cloudsMap}
              alphaMap={cloudsMap}
              alphaTest={0.22}
              color="#f4f8ff"
              transparent
              opacity={0.07}
              depthWrite={false}
            />
          </mesh>
        </group>
        <EarthRim materialRef={rimRef} />
      </group>
    </>
  );
};

const FallbackHorizon: React.FC = () => (
  <div
    className="pointer-events-none fixed inset-x-0 bottom-0 z-10 overflow-hidden"
    style={{ height: 'clamp(140px, 22vh, 240px)' }}
    aria-hidden="true"
  >
    <img
      src="/assets/earth/earth-horizon.jpg"
      alt=""
      className="h-full w-full scale-[1.03] object-cover object-top select-none"
      style={{ filter: 'brightness(0.84) contrast(1.05) saturate(0.96)' }}
    />
  </div>
);

interface EarthHorizonProps {
  /** Stretch of page in which the Earth breaks into flying lights. */
  shatterStageRef?: React.RefObject<HTMLElement | null>;
}

export const EarthHorizon: React.FC<EarthHorizonProps> = ({ shatterStageRef }) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [canRenderWebGL, setCanRenderWebGL] = useState(false);

  const interactionRef = useRef<InteractionState>({
    isDragging: false,
    dragMode: 'idle',
    pointerId: null,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    pendingYawDelta: 0,
    yawVelocity: 0,
    scrollPitchVelocity: 0,
    lastScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    shatter: 0,
  });

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      setCanRenderWebGL(Boolean(gl));
    } catch {
      setCanRenderWebGL(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const state = interactionRef.current;
    let lastMoveTime = performance.now();

    const updateHoverCursor = (clientX: number, clientY: number, target: EventTarget | null) => {
      if (state.isDragging) {
        document.body.style.cursor = 'grabbing';
        return;
      }
      if (state.shatter === 0 && !isInteractiveElement(target) && isPointOverEarthHorizon(clientX, clientY)) {
        document.body.style.cursor = 'grab';
      } else if (document.body.style.cursor === 'grab' || document.body.style.cursor === 'grabbing') {
        document.body.style.cursor = '';
      }
    };

    const setDraggingSelectionLock = (locked: boolean) => {
      if (locked) {
        document.body.style.userSelect = 'none';
        window.getSelection()?.removeAllRanges();
      } else if (document.body.style.userSelect === 'none') {
        document.body.style.userSelect = '';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (state.shatter > 0 || isInteractiveElement(e.target)) return;
      if (!isPointOverEarthHorizon(e.clientX, e.clientY)) return;

      state.pointerId = e.pointerId;
      state.pointerType = e.pointerType;
      state.startX = e.clientX;
      state.startY = e.clientY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.dragMode = e.pointerType === 'touch' ? 'pending' : 'horizontal';
      state.isDragging = state.dragMode === 'horizontal';
      state.yawVelocity = 0;
      lastMoveTime = performance.now();

      if (e.pointerType === 'mouse') {
        document.body.style.cursor = 'grabbing';
        setDraggingSelectionLock(true);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (state.pointerId !== e.pointerId) {
        if (e.pointerType === 'mouse') {
          updateHoverCursor(e.clientX, e.clientY, e.target);
        }
        return;
      }

      const now = performance.now();
      const dt = Math.max(0.004, (now - lastMoveTime) / 1000);
      lastMoveTime = now;

      const totalDx = e.clientX - state.startX;
      const totalDy = e.clientY - state.startY;
      const dx = e.clientX - state.lastX;
      state.lastX = e.clientX;
      state.lastY = e.clientY;

      // On touch, preserve vertical page scrolling unless the gesture is clearly horizontal
      if (state.dragMode === 'pending') {
        if (Math.abs(totalDy) > 10 && Math.abs(totalDy) > Math.abs(totalDx) * 1.2) {
          state.pointerId = null;
          state.dragMode = 'idle';
          state.isDragging = false;
          return;
        }
        if (Math.abs(totalDx) >= 6 && Math.abs(totalDx) >= Math.abs(totalDy)) {
          state.dragMode = 'horizontal';
          state.isDragging = true;
          setDraggingSelectionLock(true);
        } else {
          return;
        }
      }

      if (state.dragMode !== 'horizontal') return;

      const viewportW = Math.max(320, window.innerWidth);
      const sensitivity = 1.9 / viewportW;
      const yawDelta = dx * sensitivity;

      state.pendingYawDelta += yawDelta;
      const instantVelocity = THREE.MathUtils.clamp(
        yawDelta / dt,
        -MAX_DRAG_YAW_VELOCITY,
        MAX_DRAG_YAW_VELOCITY
      );
      state.yawVelocity = state.yawVelocity * 0.45 + instantVelocity * 0.55;
    };

    const endDrag = (e: PointerEvent) => {
      if (state.pointerId !== e.pointerId) return;
      state.pointerId = null;
      state.dragMode = 'idle';
      state.isDragging = false;
      setDraggingSelectionLock(false);
      updateHoverCursor(e.clientX, e.clientY, e.target);
    };

    const onScroll = () => {
      const currentY = window.scrollY;
      const deltaY = currentY - state.lastScrollY;
      state.lastScrollY = currentY;
      if (Math.abs(deltaY) < 0.5) return;

      const impulse = THREE.MathUtils.clamp(deltaY * 0.0014, -0.055, 0.055);
      state.scrollPitchVelocity = THREE.MathUtils.clamp(
        state.scrollPitchVelocity + impulse,
        -MAX_SCROLL_PITCH_BOOST * 0.65,
        MAX_SCROLL_PITCH_BOOST
      );
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) >= 0.5) {
        const impulse = THREE.MathUtils.clamp(e.deltaY * 0.00055, -0.04, 0.04);
        state.scrollPitchVelocity = THREE.MathUtils.clamp(
          state.scrollPitchVelocity + impulse,
          -MAX_SCROLL_PITCH_BOOST * 0.65,
          MAX_SCROLL_PITCH_BOOST
        );
      }
      if (Math.abs(e.deltaX) >= 0.5 && !state.isDragging) {
        const yawImpulse = THREE.MathUtils.clamp(-e.deltaX * 0.0018, -0.6, 0.6);
        state.yawVelocity = THREE.MathUtils.clamp(
          state.yawVelocity + yawImpulse,
          -MAX_DRAG_YAW_VELOCITY * 0.5,
          MAX_DRAG_YAW_VELOCITY * 0.5
        );
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag, { passive: true });
    window.addEventListener('pointercancel', endDrag, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      if (document.body.style.cursor === 'grab' || document.body.style.cursor === 'grabbing') {
        document.body.style.cursor = '';
      }
      setDraggingSelectionLock(false);
    };
  }, []);

  if (!canRenderWebGL) {
    return <FallbackHorizon />;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      <WebGLErrorBoundary fallback={<FallbackHorizon />}>
        <Canvas
          frameloop={isTabVisible ? 'always' : 'never'}
          camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV, near: 0.1, far: 120 }}
          dpr={[1, 1.5]}
          resize={{ scroll: false }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          style={{ background: 'transparent' }}
        >
          <Suspense fallback={null}>
            <EarthScene
              prefersReducedMotion={prefersReducedMotion}
              isTabVisible={isTabVisible}
              interactionRef={interactionRef}
              shatterStageRef={shatterStageRef}
            />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
