import * as THREE from 'three';

function noise(x, y) {
  const hash = (a, b) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), u), THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
}

function shellTexture(bump = false) {
  const size = 512, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'), data = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = noise(x * .43, y * .43), fine = noise(x * 1.8, y * 1.8), cloud = noise(x * .027, y * .027);
    const pore = Math.pow(Math.max(0, (n - .58) / .42), 2), shade = cloud * 2 + fine - pore * 7;
    const i = (y * size + x) * 4;
    data.data[i] = bump ? 155 - pore * 80 + fine * 10 : 249 + shade;
    data.data[i + 1] = bump ? data.data[i] : 245 + shade;
    data.data[i + 2] = bump ? data.data[i] : 234 + shade; data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = bump ? THREE.NoColorSpace : THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

export function studioEnvironment(renderer) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d'), gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#fffdf6'); gradient.addColorStop(.5, '#e3dfd5'); gradient.addColorStop(1, '#9b968c');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 256);
  const window = ctx.createRadialGradient(125, 85, 5, 125, 85, 85);
  window.addColorStop(0, '#ffffff'); window.addColorStop(.45, '#ffffff'); window.addColorStop(1, '#ffffff00');
  ctx.fillStyle = window; ctx.fillRect(0, 0, 512, 256);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.mapping = THREE.EquirectangularReflectionMapping;
  const generator = new THREE.PMREMGenerator(renderer), result = generator.fromEquirectangular(texture);
  generator.dispose(); texture.dispose(); return result;
}

export function createMaterials() {
  const shell = new THREE.MeshStandardMaterial({ map: shellTexture(), bumpMap: shellTexture(true), bumpScale: .004, roughness: .78, metalness: 0, side: THREE.FrontSide, envMapIntensity: .25 });
  return {
    shell,
    back: shell.clone(),
    lining: new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: .58, side: THREE.BackSide, envMapIntensity: .2 }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xfff9e9, roughness: .18, metalness: 0, transparent: true, opacity: .15, clearcoat: .4, clearcoatRoughness: .16, ior: 1.333, side: THREE.FrontSide, depthWrite: false, envMapIntensity: .45 }),
    yolk: new THREE.MeshPhysicalMaterial({ color: 0xf9ad12, roughness: .24, metalness: 0, clearcoat: .65, clearcoatRoughness: .16, ior: 1.4, envMapIntensity: .5 }),
    chalaza: new THREE.MeshPhysicalMaterial({ color: 0xfffcf0, roughness: .38, clearcoat: .22, clearcoatRoughness: .3, envMapIntensity: .4 }),
    membrane: new THREE.MeshPhysicalMaterial({ color: 0xfff8e7, transparent: true, opacity: .23, roughness: .52, clearcoat: .15, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: .25 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xf8f1df, roughness: .82, side: THREE.DoubleSide, envMapIntensity: .25 }),
  };
}
