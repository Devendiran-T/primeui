import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/** The glow has a layer of its own, so that it can be drawn without the globe. */
export const RIM_LAYER = 1;

/** Overall strength of the white line around the Earth. Kept low on purpose: 0 = off. */
const RIM_STRENGTH = 0.8;

const vertexShader = /* glsl */ `
varying vec3 vRay;
varying vec3 vCenter;
varying float vRadius;

void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
  vRay = (inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0)).xyz;
  vCenter = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vRadius = length(modelViewMatrix[0].xyz);
}
`;

const fragmentShader = /* glsl */ `
uniform float uStrength;
uniform float uViewHeight;
varying vec3 vRay;
varying vec3 vCenter;
varying float vRadius;

void main() {
  // Distance to the edge of the globe on screen, as a share of the screen height; negative = inside
  float reach = length(cross(vCenter, normalize(vRay)));
  float slope = max(length(vec2(dFdx(reach), dFdy(reach))), 1e-6);
  float edge = (reach - vRadius) / slope / uViewHeight;

  float outside = max(edge, 0.0);
  float inside = max(-edge, 0.0);
  float line = exp(-outside / 0.003) * exp(-inside / 0.004);
  float haze = exp(-outside / 0.024) * exp(-inside / 0.009);
  float glow = (line * 0.75 + haze * 0.5) * uStrength;
  if (glow < 0.003) discard;

  vec3 tint = mix(vec3(0.80, 0.80, 1.0), vec3(1.0), clamp(line * 1.4, 0.0, 1.0));
  gl_FragColor = vec4(tint * glow, glow);
}
`;

/** Thin, soft white light along the edge of the Earth. Place it inside the group of the globe. */
export const EarthRim: React.FC<{ materialRef: React.RefObject<THREE.ShaderMaterial | null> }> = ({
  materialRef,
}) => {
  const [mesh, material] = useMemo(() => {
    const rimMaterial = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { uStrength: { value: RIM_STRENGTH }, uViewHeight: { value: 1 } },
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), rimMaterial);
    rim.frustumCulled = false;
    rim.renderOrder = 10;
    rim.layers.set(RIM_LAYER);
    return [rim, rimMaterial] as const;
  }, []);

  useEffect(() => {
    materialRef.current = material;
    return () => {
      materialRef.current = null;
    };
  }, [material, materialRef]);

  return <primitive object={mesh} />;
};

/** Sets the glow for the current frame; it goes out as the Earth starts to crack. */
export function updateRim(material: THREE.ShaderMaterial, viewHeight: number, shatter: number) {
  const fade = 1 - THREE.MathUtils.smoothstep(shatter, 0, 0.16);
  material.uniforms.uStrength.value = RIM_STRENGTH * fade;
  material.uniforms.uViewHeight.value = viewHeight;
  return fade;
}
