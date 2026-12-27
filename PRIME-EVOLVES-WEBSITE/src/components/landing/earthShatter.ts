import * as THREE from 'three';
import { EARTH_ARC_HEIGHT_RATIO } from '../../camel-story/horizonSequence';

/** How far the page has come through the stretch in which the Earth breaks: 0 = whole, 1 = gone. */
export function getShatterProgress(stageTop: number, stageHeight: number, viewportHeight: number) {
  if (stageHeight <= 0 || viewportHeight <= 0) return 0;
  // Starts once the broker cards and session times have left, ends as the next section comes in
  const start = viewportHeight * 0.72;
  const distance = stageHeight - viewportHeight * 0.68 + start;
  if (distance <= 0) return stageTop < start ? 1 : 0;
  return Math.min(1, Math.max(0, (start - stageTop) / distance));
}

const noise = (i: number, salt: number) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Pieces are wider than high, because only a thin slice of the globe is visible. */
const PIECE_STRETCH = 1.3;

const vertexShader = /* glsl */ `
uniform float uProgress;
uniform vec2 uSize;
uniform float uCell;
uniform sampler2D uEarth;
attribute vec2 aCenter;
attribute vec2 aChunk;
attribute vec4 aSeed;
attribute vec2 aOther;
varying vec2 vUv;
varying vec2 vCorner;
varying float vGlow;
varying float vAlpha;
varying float vCrack;
varying float vTone;
varying vec2 vPlace;
varying vec2 vChunk;
varying vec2 vOther;

mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }

void main() {
  vec2 corner = position.xy;
  vCorner = corner * 2.0;

  // The break starts in the middle and runs out to both sides
  float side = abs(aChunk.x / uSize.x - 0.5) * 2.0;
  float delay = side * 0.2 + aSeed.w * 0.08;
  float e = clamp((uProgress - delay) / (1.0 - 0.28), 0.0, 1.0);

  // First the crust cracks into pieces that lift off and tip over ...
  float lift = smoothstep(0.03, 0.5, e);
  // ... then every piece crumbles into lights
  float fly = clamp((e - 0.2 - aSeed.x * 0.22) / 0.58, 0.0, 1.0);

  vCrack = smoothstep(0.0, 0.07, e);
  vChunk = aChunk;
  vOther = aOther;
  vPlace = aCenter + corner * uCell;
  vGlow = smoothstep(0.0, 0.3, fly);
  vTone = aSeed.z;

  float angle = (aSeed.w - 0.5) * 1.5 * lift;
  vec2 arm = aCenter - aChunk;
  vec2 pos = aChunk + turn(angle) * arm;
  vec2 away = normalize(aChunk - vec2(uSize.x * 0.5, -uSize.y * 0.45));
  pos += away * lift * uSize.y * (0.05 + 0.1 * aSeed.w);

  // The lights rise in a swirl and rush past the visitor, like the ones in the sky
  float rise = pow(fly, 1.35);
  pos.y += rise * uSize.y * (0.18 + 0.75 * aSeed.y);
  pos.x += sin(fly * 5.0 + aSeed.x * 6.283) * uSize.y * 0.05 * fly;
  float near = 1.0 + rise * rise * (0.3 + 2.2 * aSeed.z * aSeed.z);
  pos = uSize * 0.5 + (pos - uSize * 0.5) * near;

  // Most crumbs burn out quickly, the rest travel on
  float stays = step(0.62, aSeed.y * 0.5 + aSeed.x * 0.5 + aSeed.z * 0.12);
  float life = mix(1.0 - smoothstep(0.15, 0.55, fly), 1.0 - smoothstep(0.68, 1.0, fly), stays);
  float glowSize = (5.0 + 11.0 * aSeed.z * aSeed.z) * near;
  float size = mix(uCell, glowSize, vGlow);

  // Fades towards the upper edge of the picture, which is not the edge of the screen
  float top = 1.0 - smoothstep(uSize.y * 0.82, uSize.y * 0.97, pos.y);
  float solid = texture2D(uEarth, aCenter / uSize).a;
  vAlpha = life * top * mix(1.0, solid, vGlow);

  vUv = (aCenter + corner * uCell) / uSize;
  vec2 p = pos + turn(angle) * corner * size;
  gl_Position = vec4(p / uSize * 2.0 - 1.0, 0.0, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uEarth;
varying vec2 vUv;
varying vec2 vCorner;
varying float vGlow;
varying float vAlpha;
varying float vCrack;
varying float vTone;
varying vec2 vPlace;
varying vec2 vChunk;
varying vec2 vOther;

void main() {
  vec4 tex = texture2D(uEarth, vUv);
  gl_FragColor = vec4(tex.a > 0.0 ? tex.rgb / tex.a : vec3(0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 ground = gl_FragColor.rgb;

  vec3 violet = vec3(0.60, 0.24, 1.0);
  vec3 lilac = vec3(0.86, 0.70, 1.0);
  vec3 gold = vec3(1.0, 0.72, 0.26);
  vec3 light = vTone > 0.84 ? gold : mix(violet, lilac, fract(vTone * 7.0));

  // Glowing cracks between the pieces
  vec2 stretch = vec2(1.0, ${PIECE_STRETCH.toFixed(2)});
  vec2 a = (vPlace - vChunk) * stretch;
  vec2 b = (vPlace - vOther) * stretch;
  // Distance in pixels to the line between this piece and its neighbour; negative = outside
  float inner = (dot(b, b) - dot(a, a)) / (2.0 * max(1.0, length((vChunk - vOther) * stretch)));
  // Until it cracks, neighbours overlap by a pixel so that no line shows
  float own = smoothstep(-0.5, 0.5, inner + (1.0 - vCrack) * 1.2);
  ground = mix(ground, violet + 0.25, vCrack * exp(-max(0.0, inner) / 1.8) * 0.9);

  float d = length(vCorner);
  float halo = pow(max(0.0, 1.0 - d), 2.2);
  float core = smoothstep(0.42, 0.0, d);
  vec3 spark = light * halo * 0.9 + mix(light, vec3(1.0), 0.6) * core;

  float cover = tex.a * own * vAlpha * (1.0 - vGlow);
  // Colour without cover adds light to the page behind
  gl_FragColor = vec4(ground * cover + spark * vGlow * vAlpha, cover + core * vGlow * vAlpha * 0.6);
}
`;

/** Draws the finished picture of the Earth as thousands of small tiles that can fly apart. */
export class EarthShatter {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  private readonly target: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly bufferSize = new THREE.Vector2();
  private mesh: THREE.Mesh | null = null;
  private width = 0;
  private height = 0;

  constructor() {
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uProgress: { value: 0 },
        uSize: { value: new THREE.Vector2(1, 1) },
        uCell: { value: 6 },
        uEarth: { value: this.target.texture },
      },
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
  }

  private build(width: number, height: number) {
    this.width = width;
    this.height = height;
    const cell = width < 768 ? 3.5 : Math.max(4, width / 340);
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil((height * (EARTH_ARC_HEIGHT_RATIO + 0.01)) / cell);

    // Uneven pieces: every tile belongs to the nearest of these scattered points
    const spacing = Math.min(92, Math.max(46, width / 15));
    const chunks: Array<[number, number, number]> = [];
    for (let y = -0.5; y * spacing * 0.62 < rows * cell + spacing; y += 1) {
      for (let x = -1; x * spacing < width + spacing; x += 1) {
        const id = chunks.length;
        chunks.push([
          (x + noise(id, 1)) * spacing,
          (y + noise(id, 2)) * spacing * 0.62,
          noise(id, 3),
        ]);
      }
    }
    const center: number[] = [];
    const chunk: number[] = [];
    const other: number[] = [];
    const seed: number[] = [];
    for (let i = 0; i < columns * rows; i += 1) {
      const x = ((i % columns) + 0.5) * cell;
      const y = (Math.floor(i / columns) + 0.5) * cell;
      const nearest = chunks
        .map(([cx, cy], id) => ({ id, d: Math.hypot(cx - x, (cy - y) * PIECE_STRETCH) }))
        .filter(({ d }) => d < spacing * 3)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      // A tile on the line between two pieces is drawn for both; the shader cuts it along the line
      nearest.forEach(({ id, d }, k) => {
        if (d - nearest[0].d > cell * 2) return;
        const neighbour = chunks[nearest[k === 0 ? 1 : 0].id];
        center.push(x, y);
        chunk.push(chunks[id][0], chunks[id][1]);
        other.push(neighbour[0], neighbour[1]);
        seed.push(noise(i, 5), noise(i, 6), noise(i, 7), chunks[id][2]);
      });
    }

    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)
    );
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute(
      'aCenter',
      new THREE.InstancedBufferAttribute(new Float32Array(center), 2)
    );
    geometry.setAttribute('aChunk', new THREE.InstancedBufferAttribute(new Float32Array(chunk), 2));
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
    geometry.setAttribute('aOther', new THREE.InstancedBufferAttribute(new Float32Array(other), 2));
    geometry.instanceCount = center.length / 2;

    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
    }
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    this.material.uniforms.uSize.value.set(width, height);
    this.material.uniforms.uCell.value = cell;
  }

  /** Does the slow work ahead of time, so that nothing stutters when the Earth breaks. */
  prepare(renderer: THREE.WebGLRenderer, width: number, height: number) {
    if (width !== this.width || height !== this.height || !this.mesh) this.build(width, height);
    renderer.compile(this.scene, this.camera);
  }

  render(
    renderer: THREE.WebGLRenderer,
    earth: THREE.Scene,
    earthCamera: THREE.Camera,
    width: number,
    height: number,
    progress: number
  ) {
    if (width !== this.width || height !== this.height || !this.mesh) this.build(width, height);
    renderer.getDrawingBufferSize(this.bufferSize);
    if (this.target.width !== this.bufferSize.x || this.target.height !== this.bufferSize.y) {
      this.target.setSize(this.bufferSize.x, this.bufferSize.y);
    }
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(earth, earthCamera);
    renderer.setRenderTarget(null);
    this.material.uniforms.uProgress.value = progress;
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.target.dispose();
  }
}
