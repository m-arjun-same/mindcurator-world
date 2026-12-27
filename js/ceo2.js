/* CEO BUILDING (new) — curved white reference image-ed6b7e14, sample approved
   Jai 2026-12-27, built by Kai own code. Sail tower, ribbon terraces wrapping,
   warm glass floors, entrance stairs+plaza. West plot (-112,-78). */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=241';
import { places } from './places.js?v=241';
export const CEO2_AT = { x: -112, z: -78, w: 96, d: 80 };
export function buildCEO2(env) {
  const M0 = materials(env), std = o => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    white: std({ color: 0xf2eee4, roughness: .6, envMapIntensity: .5 }),
    white2: std({ color: 0xe2dccb, roughness: .7, envMapIntensity: .4 }),
    glass: std({ color: 0x8fb4bd, roughness: .06, transparent: true, opacity: .5, envMapIntensity: 1.3, depthWrite: false }),
    warm: std({ color: 0x7a5636, roughness: .85, emissive: 0xff9a3c, emissiveIntensity: .42 }),
    dark: std({ color: 0x2b2d30, roughness: .5, metalness: .4 }),
    plaza: std({ color: 0xdcd6c6, roughness: .95 }), grass: std({ color: 0x74b254, roughness: 1 }),
    gold: std({ color: 0xd9a441, roughness: .35, metalness: .7 })
  });
  const G = new THREE.Group(); G.position.set(CEO2_AT.x, 0, CEO2_AT.z); env.scene.add(G);
  const K = kit(M), B = (k,w,h,d,x,y,z)=>K.box(k,w,h,d,x,y,z);
  const disc = (k,rx,rz,y,h,seg=56)=>{ const g=new THREE.CylinderGeometry(1,1,h,seg); g.scale(rx,1,rz); g.translate(0,y,0); K.add(k,g); };
  const ringGlass = (rx,rz,y,h)=>{ for(let i=0;i<40;i++){ const a=i/40*Math.PI*2;
      const g=new THREE.BoxGeometry(4.6,h,.35); g.rotateY(-a+Math.PI/2);
      g.translate(Math.cos(a)*rx,y,Math.sin(a)*rz); K.add('glass',g);
      const m=new THREE.BoxGeometry(.18,h,.2); m.rotateY(-a); m.translate(Math.cos(a)*(rx+.1),y,Math.sin(a)*(rz+.1)); K.add('dark',m); } };
  /* plaza + stairs front (+z south) */
  B('grass',130,.3,115,0,.15,8); B('plaza',112,.42,92,0,.24,10);
  for(let i=0;i<7;i++) B('plaza',34-i*2,.4,2.6,0,.45+i*.38,42-i*2.4);
  /* stacked ribbon terraces: each floor glass drum + white ribbon slab sweeping */
  const floors = 8;
  for(let f=0; f<floors; f++){
    const y = 4 + f*6.2, shrink = f*.055;
    const rx = 44*(1-shrink), rz = 34*(1-shrink);
    disc('warm', rx-2.5, rz-2.5, y+2.4, 4.8);
    ringGlass(rx-1.2, rz-1.2, y+2.4, 4.8);
    disc('white', rx+3.5, rz+3.5, y, 1.5);
    disc('white2', rx+4.2, rz+4.2, y-.85, .5);
    /* ribbon sweep arm alternating sides */
    const side = f%2 ? 1 : -1;
    const arm = new THREE.TorusGeometry(rx+6, 1.5, 8, 40, Math.PI*.95);
    arm.rotateX(Math.PI/2); arm.scale(1, (rz+5)/(rx+6), .55);
    arm.rotateY(side>0 ? -.4 : Math.PI+.4); arm.translate(side*4, y+.6, 0); K.add('white', arm);
    if(f%2===0) for(const a of [.6,2.4,4.2]) K.add('leaf', leafBlob(Math.cos(a+f)* (rx+1), y+2.2, Math.sin(a+f)*(rz+1), 2.4,1.5,2.4, 46, f*10+a*7, .45));
  }
  /* sail tower rising back-left */
  const sailShape = new THREE.Shape();
  sailShape.moveTo(-16,0); sailShape.quadraticCurveTo(-20,42,-4,78);
  sailShape.quadraticCurveTo(2,88,7,80); sailShape.quadraticCurveTo(14,44,16,0); sailShape.closePath();
  const sail = new THREE.ExtrudeGeometry(sailShape,{depth:7,bevelEnabled:true,bevelThickness:1.2,bevelSize:1.2,bevelSegments:2});
  sail.scale(1.55,.62,1.4); sail.translate(-8,38,-18); K.add('white', sail);
  const sailGlass = new THREE.ExtrudeGeometry(sailShape,{depth:.6,bevelEnabled:false});
  sailGlass.scale(1.15,.55,1); sailGlass.translate(-4,42,-7.4); K.add('glass', sailGlass);
  for(let i=0;i<7;i++) B('warm',20,3.8,.5,-4,48+i*5.4,-7.2);
  B('gold',1.2,6,1.2,1,94,-12);
  /* entrance */
  B('white',30,1.4,9,0,7.4,31); B('glass',24,6.4,.5,0,3.8,31.5); B('warm',24,6.4,.4,0,3.8,30.8);
  const sign = plaque(env,'CEO BUILDING',13,1.9,{bg:'#f7f3e8',fg:'#1f2124',edge:0xd9a441,border:'#d9a441',glow:.2,size:.66,weight:800});
  sign.position.set(0,9.6,35.8); G.add(sign);
  for(const [x,z] of [[-52,34],[52,34],[-52,-30],[52,-30]]){ B('dark',.5,4,.5,x,2,z); K.add('leaf',leafBlob(x,6.4,z,3.4,2.8,3.4,70,x+z,.5)); }
  K.done(G);
  places.add({ id:'ceo-building', name:'CEO Building', box:{x0:CEO2_AT.x-48,x1:CEO2_AT.x+48,z0:CEO2_AT.z-42,z1:CEO2_AT.z+42}, roots:[G], yMax:98 });
  return { group:G, at:CEO2_AT };
}
