import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Junta peças rígidas sem fundir articulações, acessórios animados ou materiais diferentes.
export function batchParts(parent) {
  const sets = new Map();
  for (const child of parent.children) {
    if (!child.isMesh || child.material.transparent) continue;
    if (!sets.has(child.material)) sets.set(child.material, []);
    sets.get(child.material).push(child);
  }
  for (const [material, parts] of sets) {
    if (parts.length < 2) continue;
    const geos = parts.map(m => {
      m.updateMatrix();
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return geo.applyMatrix4(m.matrix);
    });
    const mesh = new T.Mesh(mergeGeometries(geos),material);
    mesh.castShadow = parts[0].castShadow;
    mesh.receiveShadow = parts[0].receiveShadow;
    parent.remove(...parts); parent.add(mesh);
    geos.forEach(g => g.dispose());
  }
}

// O mesmo mapa de reflexos serve às duas cenas. Faixas claras desenham as bordas do metal.
export function reflections() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), fade = g.createLinearGradient(0,0,0,128);
  for (const [k,color] of [[0,'#719cc4'],[.38,'#cfe4eb'],[.48,'#fff2cc'],[.51,'#555263'],[.6,'#e6ad7a'],[1,'#77574e']])
    fade.addColorStop(k,color);
  g.fillStyle=fade;g.fillRect(0,0,256,128);
  g.fillStyle='#fff9dd';g.fillRect(50,27,16,48);g.fillRect(190,32,5,41);
  const tex=new T.CanvasTexture(c);
  tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
