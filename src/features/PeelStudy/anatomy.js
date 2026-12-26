import * as THREE from 'three';
import { shellGeometry, sectionGeometry, SHELL_THICKNESS } from './geometry.js';

class ChalazaStrand extends THREE.Curve {
  constructor(end, strand) { super(); this.end = end; this.strand = strand; }
  getPoint(t, target = new THREE.Vector3()) {
    const upper = this.end === 'upper', angle = t * Math.PI * 5.4 + this.strand * Math.PI;
    const taper = Math.sin(Math.PI * t) * .014 + .004;
    const y = upper ? .43 + t * .97 : -.70 - t * .78;
    const x = (upper ? -.10 : .055) + Math.sin(t * Math.PI) * (upper ? -.045 : .06) + Math.cos(angle) * taper;
    const z = .22 * (1 - t) + .045 + Math.sin(angle) * taper;
    return target.set(x, y, z);
  }
}

export function createRawInterior(materials) {
  const group = new THREE.Group(); group.name = 'raw-interior';
  const lining = new THREE.Mesh(shellGeometry(true, SHELL_THICKNESS + .003), materials.lining); group.add(lining);
  const rim = new THREE.Mesh(sectionGeometry({ rim: true }), materials.rim); group.add(rim);
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(.635, 64, 48), materials.yolk);
  yolk.position.set(.025, -.13, -.045); yolk.scale.set(1, 1.03, .94); yolk.name = 'intact-raw-yolk'; group.add(yolk);
  for (const end of ['upper', 'lower']) {
    const chalaza = new THREE.Group(); chalaza.name = `chalaza-${end}`;
    for (let strand = 0; strand < 2; strand++) {
      const curve = new ChalazaStrand(end, strand), geometry = new THREE.TubeGeometry(curve, 64, .020, 8, false);
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const t = Math.floor(i / 9) / 64, center = curve.getPoint(t);
        const scale = .45 + .55 * Math.sin(Math.PI * (t * .85 + .075));
        const p = new THREE.Vector3().fromBufferAttribute(position, i).sub(center).multiplyScalar(scale).add(center);
        position.setXYZ(i, p.x, p.y, p.z);
      }
      geometry.computeVertexNormals(); chalaza.add(new THREE.Mesh(geometry, materials.chalaza));
    }
    group.add(chalaza);
  }
  const white = new THREE.Mesh(sectionGeometry({ depth: .70 }), materials.white); white.renderOrder = 1; group.add(white);
  return group;
}
