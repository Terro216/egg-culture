import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshBasicMaterial,Vector3 } from 'three';
import { egg,fold,peelCrease,boundary,createPeelingShell,shellGeometry,sectionGeometry,HEIGHT,SHELL_THICKNESS } from '../src/features/PeelStudy/geometry.js';
import { createRawInterior } from '../src/features/PeelStudy/anatomy.js';

test('the peel meets the attached shell continuously at every crease',()=>{
  for(const progress of [.1,.33,.55,.8]){
    const y=peelCrease(progress),below=new Vector3(.3,y-1e-7,.65),above=new Vector3(.3,y+1e-7,.65);
    assert.ok(fold(above,progress).distanceTo(fold(below,progress))<1e-5);
  }
});
test('mineral fragments are rigid and their lighting normals follow their faces',()=>{
  const shell=createPeelingShell(new MeshBasicMaterial(),new MeshBasicMaterial());
  const positions=shell.geometry.attributes.position;
  const pairs=[];
  for(const fragment of shell.fragments){
    const point=i=>new Vector3().fromBufferAttribute(positions,i);
    const farthest=anchor=>{
      let index=fragment.start,distance=-1;
      for(let i=fragment.start;i<fragment.start+fragment.count;i++){
        const d=point(i).distanceToSquared(point(anchor));if(d>distance){distance=d;index=i;}
      }
      return index;
    };
    const a=fragment.start,b=farthest(a),c=farthest(b);
    for(const [from,to] of [[a,b],[b,c],[c,a]]){
      const distance=point(from).distanceTo(point(to));if(distance>1e-5)pairs.push({a:from,b:to,distance});
    }
  }
  assert.ok(pairs.length>=shell.fragments.length*2,'rigidity probes must span real fragment edges');
  for(const p of [0,.05,.22,.48,.73,1,.4,0]){
    shell.update(p);
    for(const pair of pairs){
      const distance=new Vector3().fromBufferAttribute(positions,pair.a).distanceTo(new Vector3().fromBufferAttribute(positions,pair.b));
      assert.ok(Math.abs(distance-pair.distance)<8e-7,`fragment stretched at ${p}`);
    }
    const normals=shell.geometry.attributes.normal;
    for(let i=0;i<positions.count;i+=3){
      const a=new Vector3().fromBufferAttribute(positions,i),b=new Vector3().fromBufferAttribute(positions,i+1),c=new Vector3().fromBufferAttribute(positions,i+2);
      const geometric=b.sub(a).cross(c.sub(a));if(geometric.length()<1e-8)continue;
      const smoothNormal=new Vector3().fromBufferAttribute(normals,i).add(new Vector3().fromBufferAttribute(normals,i+1)).add(new Vector3().fromBufferAttribute(normals,i+2)).normalize();
      assert.ok(geometric.normalize().dot(smoothNormal)>0,`inverted lighting normal at ${p}, vertex ${i}`);
    }
  }
});
test('the cut opening and mineral rim meet the same shell contour',()=>{
  const rim=sectionGeometry({rim:true}),white=sectionGeometry();
  const r=rim.attributes.position,w=white.attributes.position;
  for(let j=0;j<=128;j++){
    const outer=boundary(j/128*Math.PI*2),inner=boundary(j/128*Math.PI*2,SHELL_THICKNESS);
    const actualOuter=new Vector3().fromBufferAttribute(r,129+j);actualOuter.z=0;
    const actualInner=new Vector3().fromBufferAttribute(w,32*129+j);
    assert.ok(actualOuter.distanceTo(outer)<2e-7);assert.ok(actualInner.distanceTo(inner)<2e-7);
  }
});
test('two finite chalazae extend above and below the intact raw yolk',()=>{
  const material=new MeshBasicMaterial(),materials=Object.fromEntries(['lining','rim','yolk','chalaza','white'].map(key=>[key,material]));
  const interior=createRawInterior(materials);
  assert.ok(interior.getObjectByName('intact-raw-yolk'));
  for(const end of ['upper','lower']){
    const cord=interior.getObjectByName(`chalaza-${end}`);assert.equal(cord.children.length,2);
    for(const mesh of cord.children){
      assert.ok(Array.from(mesh.geometry.attributes.position.array).every(Number.isFinite));
      mesh.geometry.computeBoundingBox();const box=mesh.geometry.boundingBox;
      if(end==='upper')assert.ok(box.min.y>.3&&box.max.y>1.35);else assert.ok(box.max.y<-.6&&box.min.y<-1.4);
    }
  }
});
test('the whole pose can be reversed without accumulated deformation',()=>{
  const shell=createPeelingShell(new MeshBasicMaterial(),new MeshBasicMaterial());
  shell.update(0);const initial=Array.from(shell.group.children[1].geometry.attributes.position.array);
  for(const p of [.01,.2,.47,.75,1,.38,0]){
    shell.update(p);
    for(const child of shell.group.children)for(const attribute of ['position','normal'])assert.ok(Array.from(child.geometry.attributes[attribute].array).every(Number.isFinite));
  }
  assert.deepEqual(Array.from(shell.group.children[1].geometry.attributes.position.array),initial);
  shell.group.children.forEach(child=>{child.geometry.dispose();child.material.dispose();});
});
test('static layers and both poles contain only finite coordinates',()=>{
  for(const g of [shellGeometry(),shellGeometry(true),sectionGeometry(),sectionGeometry({rim:true})]){
    assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite));assert.ok(Array.from(g.attributes.normal.array).every(Number.isFinite));g.dispose();
  }
  assert.ok(egg(0,0).distanceTo(new Vector3(0,HEIGHT,0))<1e-10);
});
