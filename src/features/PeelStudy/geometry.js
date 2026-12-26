import * as THREE from 'three';

export const HEIGHT = 1.58;
export const SHELL_THICKNESS = .018;
const axis = new THREE.Vector3(1, 0, 0);

export function egg(t, phi, inset = 0) {
  const theta = Math.PI * t;
  const r = (1.1 - inset) * Math.sin(theta) * (1 - .18 * Math.cos(theta));
  return new THREE.Vector3(r * Math.sin(phi), (HEIGHT - inset) * Math.cos(theta), r * Math.cos(phi) * .81);
}

export function eggNormal(t, phi) {
  if (t < .000001) return new THREE.Vector3(0, 1, 0);
  if (t > .999999) return new THREE.Vector3(0, -1, 0);
  const a = Math.PI * t, s = Math.sin(a), c = Math.cos(a);
  const r = 1.1 * s * (1 - .18 * c);
  const dr = 1.1 * Math.PI * (c * (1 - .18 * c) + .18 * s * s);
  const tangent = new THREE.Vector3(dr * Math.sin(phi), -HEIGHT * Math.PI * s, dr * Math.cos(phi) * .81);
  const lateral = new THREE.Vector3(r * Math.cos(phi), 0, -r * Math.sin(phi) * .81);
  return tangent.cross(lateral).normalize();
}

export function boundary(angle, inset = 0) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const point = egg(a <= Math.PI ? a / Math.PI : 2 - a / Math.PI, a <= Math.PI ? Math.PI / 2 : -Math.PI / 2, inset);
  point.z = 0;
  return point;
}

// Only the protein membrane bends. Every shell fragment uses a rigid pose.
export const peelCrease = progress => HEIGHT + .03 - Math.min(1, progress / .84) * 3.52;
export function foldAngle(y, progress) {
  const phase = Math.min(1, progress / .84);
  return Math.min(Math.PI * .94, Math.max(0, y - peelCrease(progress)) / (.30 + phase * .13));
}

export function fold(point, progress) {
  const crease = peelCrease(progress), phase = Math.min(1, progress / .84);
  const distance = Math.max(0, point.y - crease);
  if (!distance) return point.clone();
  const radius = .30 + phase * .13;
  const angle = foldAngle(point.y, progress);
  const tail = Math.max(0, distance - radius * Math.PI * .94);
  const lift = radius * (1 - Math.cos(angle));
  const lean = Math.max(0, phase - .32) * .25 * THREE.MathUtils.smoothstep(distance, 0, .5);
  const release = 2.1 * THREE.MathUtils.smoothstep(progress, .84, 1);
  return new THREE.Vector3(point.x + lift * .12 + tail * .30 + lean,
    crease + radius * Math.sin(angle) + tail * Math.cos(angle) - release,
    point.z + lift + tail * Math.sin(angle));
}

export function shellGeometry(back = false, inset = 0) {
  const g = new THREE.BufferGeometry(), positions = [], normals = [], uv = [], indices = [];
  const rows = 64, cols = 64;
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) {
    const t = row / rows, u = col / cols, phi = -Math.PI / 2 + u * Math.PI + (back ? Math.PI : 0);
    positions.push(...egg(t, phi, inset)); normals.push(...eggNormal(t, phi)); uv.push(u, t);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + cols + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices);
  return g;
}

// The opening, inner white and mineral rim share the shell's exact boundary.
export function sectionGeometry({ rim = false, inset = SHELL_THICKNESS, depth = .10, radius = 1 } = {}) {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], indices = [];
  const rings = rim ? 1 : 32, segments = 128;
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segments; j++) {
    const q = rim ? 1 : i / rings;
    const p = boundary(j / segments * Math.PI * 2, rim ? (i === 0 ? SHELL_THICKNESS : 0) : inset);
    p.multiplyScalar(q * radius); p.z = rim ? .001 : depth * (1 - q * q);
    pos.push(...p); uv.push(.5 + p.x / 2.3, .5 + p.y / (HEIGHT * 2));
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segments; j++) {
    const a = i * (segments + 1) + j, b = a + segments + 1;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals();
  return g;
}

const random = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };

function clip(polygon, a, b, c) {
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i], q = polygon[(i + 1) % polygon.length];
    const dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp <= 1e-10) result.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
      const t = dp / (dp - dq); result.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return result;
}

function fractureCells() {
  const seeds = [];
  for (let row = 0; row < 11; row++) for (let col = 0; col < 8; col++) {
    const y=HEIGHT-(row+.25+.5*random(col+5,row+1))/11*HEIGHT*2;
    const t=Math.acos(y/HEIGHT)/Math.PI,r=egg(t,Math.PI/2).x;
    seeds.push([((col+.2+.6*random(row+3,col+2))/8*2-1)*r,y]);
  }
  const outline=Array.from({length:256},(_,i)=>{const p=boundary(-i/256*Math.PI*2);return [p.x,p.y];});
  return seeds.map((seed, index) => {
    let polygon = outline;
    for (let i = 0; i < seeds.length && polygon.length; i++) if (i !== index) {
      const p = seeds[i]; polygon = clip(polygon, p[0] - seed[0], p[1] - seed[1], (p[0] ** 2 + p[1] ** 2 - seed[0] ** 2 - seed[1] ** 2) / 2);
    }
    return polygon;
  });
}

export function createPeelingShell(material, membraneMaterial) {
  const group = new THREE.Group();
  const membraneGeometry = shellGeometry(false, SHELL_THICKNESS + .004);
  const membrane = new THREE.Mesh(membraneGeometry, membraneMaterial); membrane.renderOrder = 3; group.add(membrane);
  const membraneOriginal = membraneGeometry.attributes.position.array.slice();
  const positions = [], normals = [], uv = [], fragments = [];
  // Tessellate in the visible XY plane, avoiding the collapsed longitude
  // triangles that otherwise turn inside out at an egg's two poles.
  const sample = ([x, y], inner = false) => {
    const t=Math.acos(THREE.MathUtils.clamp(y/HEIGHT,-1,1))/Math.PI,r=egg(t,Math.PI/2).x;
    const phi=r>1e-10?Math.asin(THREE.MathUtils.clamp(x/r,-1,1)):0;
    return {point:egg(t,phi,inner?SHELL_THICKNESS:0),normal:eggNormal(t,phi),uv:[phi/Math.PI+.5,t]};
  };
  const push = (v, normal = v.normal) => { positions.push(...v.point); normals.push(...normal); uv.push(...v.uv); };
  const triangle = (a, b, c, inside = false) => { for (const v of [a, b, c]) push(v, inside ? v.normal.clone().negate() : v.normal); };
  for (const polygon of fractureCells()) {
    if (polygon.length < 3) continue;
    const centreUv = polygon.reduce((p, q) => [p[0] + q[0] / polygon.length, p[1] + q[1] / polygon.length], [0, 0]);
    const center = sample(centreUv).point, start = positions.length / 3;
    const border = [];
    for (let i = 0; i < polygon.length; i++) for (let j = 0; j < 3; j++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length]; border.push([a[0] + (b[0] - a[0]) * j / 3, a[1] + (b[1] - a[1]) * j / 3]);
    }
    for (let i = 0; i < border.length; i++) {
      const a = border[i], b = border[(i + 1) % border.length];
      const ma = [(a[0] + centreUv[0]) / 2, (a[1] + centreUv[1]) / 2];
      const mb = [(b[0] + centreUv[0]) / 2, (b[1] + centreUv[1]) / 2];
      for (const inner of [false, true]) {
        const triangles = [[centreUv, ma, mb], [ma, a, mb], [a, b, mb]];
        for (let vertices of triangles) {
          if (inner) vertices = [...vertices].reverse(); triangle(...vertices.map(v => sample(v, inner)), inner);
        }
      }
      const edge = [sample(a), sample(a, true), sample(b, true), sample(b)];
      const sideNormal = edge[1].point.clone().sub(edge[0].point).cross(edge[3].point.clone().sub(edge[0].point)).normalize();
      for (const j of [0, 1, 3, 1, 2, 3]) push(edge[j], sideNormal);
    }
    fragments.push({ center, start, count: positions.length / 3 - start });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const shell = new THREE.Mesh(geometry, material); group.add(shell);
  const closed = new THREE.Mesh(shellGeometry(), material); group.add(closed);
  const original = geometry.attributes.position.array.slice(), originalNormals = geometry.attributes.normal.array.slice();
  const point = new THREE.Vector3(), normal = new THREE.Vector3(), rotation = new THREE.Quaternion();
  function update(progress) {
    closed.visible=progress===0;shell.visible=progress>0;membrane.visible=progress>0;
    const out = geometry.attributes.position, norm = geometry.attributes.normal;
    for (const fragment of fragments) {
      const center = fold(fragment.center, progress);
      rotation.setFromAxisAngle(axis, foldAngle(fragment.center.y, progress));
      for (let i = fragment.start; i < fragment.start + fragment.count; i++) {
        point.fromArray(original, i * 3).sub(fragment.center).applyQuaternion(rotation).add(center);
        normal.fromArray(originalNormals, i * 3).applyQuaternion(rotation);
        out.setXYZ(i, point.x, point.y, point.z); norm.setXYZ(i, normal.x, normal.y, normal.z);
      }
    }
    out.needsUpdate = true; norm.needsUpdate = true;
    const vertices = membraneGeometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      point.fromArray(membraneOriginal, i * 3); point.copy(fold(point, progress)); vertices.setXYZ(i, point.x, point.y, point.z);
    }
    vertices.needsUpdate = true; membraneGeometry.computeVertexNormals();
    geometry.computeBoundingSphere(); membraneGeometry.computeBoundingSphere();
  }
  const gripFragment = fragments.reduce((best, fragment) => fragment.center.distanceTo(egg(.035, .12)) < best.center.distanceTo(egg(.035, .12)) ? fragment : best);
  return { group, geometry, fragments, update, tip: progress => fold(gripFragment.center, progress) };
}
