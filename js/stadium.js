/* STADIUM — Chengdu Cable Petal concept, sample approved by Jai 2026-12-26.
   Built by Kai, own three.js code. Elliptical bowl 150x110, twisted translucent
   petal roof open centre, woven silver facade, glass concourse, pitch+seats. */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=241';
import { places } from './places.js?v=241';
export const STADIUM_AT = { x: 185, z: 165, w: 150, d: 110 };
export function buildStadium(env) {
  const M0 = materials(env), std = o => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    silver: std({ color: 0xb9c0c6, roughness: .38, metalness: .65, envMapIntensity: .9 }),
    silverD: std({ color: 0x8d959d, roughness: .45, metalness: .6 }),
    petal: std({ color: 0xf2f5f6, roughness: .18, metalness: .1, transparent: true, opacity: .72, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false }),
    petal2: std({ color: 0xdfe8ec, roughness: .22, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }),
    glass: std({ color: 0x7fa8b4, roughness: .06, transparent: true, opacity: .55, envMapIntensity: 1.3, depthWrite: false }),
    warm: std({ color: 0x6b4c30, roughness: .9, emissive: 0xff9a3c, emissiveIntensity: .35 }),
    seat: std({ color: 0x3d4a63, roughness: .9 }), seat2: std({ color: 0x5a6d8f, roughness: .9 }),
    pitch: std({ color: 0x4da33f, roughness: 1 }), pitch2: std({ color: 0x5cb54c, roughness: 1 }),
    white: std({ color: 0xf4f1e8, roughness: .9 }), plaza: std({ color: 0xd8d2c4, roughness: .95 }),
    grass: std({ color: 0x74b254, roughness: 1 }), dark: std({ color: 0x2b2d30, roughness: .5, metalness: .4 })
  });
  const G = new THREE.Group(); G.position.set(STADIUM_AT.x, 0, STADIUM_AT.z); env.scene.add(G);
  const K = kit(M), B = (k,w,h,d,x,y,z)=>K.box(k,w,h,d,x,y,z);
  const ring = (k, rx, rz, y, h, seg=72, thick=1.2) => {
    for (let i=0;i<seg;i++){ const a=i/seg*Math.PI*2, a2=(i+1)/seg*Math.PI*2;
      const x=Math.cos(a)*rx, z=Math.sin(a)*rz, x2=Math.cos(a2)*rx, z2=Math.sin(a2)*rz;
      const len=Math.hypot(x2-x,z2-z)+.15, g=new THREE.BoxGeometry(len,h,thick);
      g.rotateY(-Math.atan2(z2-z,x2-x)); g.translate((x+x2)/2,y,(z+z2)/2); K.add(k,g); } };
  /* site */
  B('grass',210,.14,170,0,.07,0); B('plaza',180,.18,140,0,.1,0);
  for(let i=0;i<10;i++) B('plaza',90,.2,2.2,-20,.16,62+i*2.4);
  /* woven facade: two silver rings + diagonal lattice strips */
  ring('silver',74,54,9,18,72,1.4); ring('silverD',74.6,54.6,18.4,1.1,72,1.6); ring('silverD',74.6,54.6,.7,1.4,72,1.6);
  for(let i=0;i<72;i++){ const a=i/72*Math.PI*2, x=Math.cos(a)*75.2, z=Math.sin(a)*55.2;
    const g=new THREE.BoxGeometry(.28,17,.28); g.rotateZ(.5); g.rotateY(-a); g.translate(x,9,z); K.add('silverD',g);
    const g2=new THREE.BoxGeometry(.28,17,.28); g2.rotateZ(-.5); g2.rotateY(-a); g2.translate(x,9,z); K.add('silver',g2); }
  /* glass concourse front (south) + entrance */
  for(let i=0;i<20;i++){ const a=Math.PI*(.18+i*.032), x=Math.cos(a)*73, z=Math.sin(a)*53;
    const g=new THREE.BoxGeometry(7,7,.4); g.rotateY(-a+Math.PI/2); g.translate(x,3.8,z); K.add('warm',g);
    const g2=new THREE.BoxGeometry(7,7,.2); g2.rotateY(-a+Math.PI/2); g2.translate(x*1.01,3.8,z*1.01); K.add('glass',g2); }
  B('white',34,1,10,0,8.2,56); const sign=plaque(env,'STADIUM',10,1.6,{bg:'#f7f3e8',fg:'#1f2124',edge:0x8d959d,border:'#8d959d',glow:.15,size:.7,weight:800}); sign.position.set(0,8.2,61.2); G.add(sign);
  for(let i=0;i<5;i++) B('plaza',44-i*3,.35,2.4,0,.2+i*.32,64+i*2.2);
  /* bowl: raked seat tiers */
  for(let t=0;t<6;t++) ring(t%2?'seat2':'seat', 66-t*4.6, 47-t*3.4, 15-t*2.1, 2.2, 64, 4.8);
  ring('white',40,29,3.4,1,56,2);
  /* pitch with stripes + lines */
  for(let i=0;i<10;i++) B(i%2?'pitch2':'pitch',7.6,.25,52,-34+i*7.6,1.2,0);
  B('white',.35,.3,52,0,1.35,0); B('white',76,.3,.35,0,1.35,-26); B('white',76,.3,.35,0,1.35,26);
  const circ=new THREE.TorusGeometry(9,.18,6,40); circ.rotateX(Math.PI/2); circ.translate(0,1.4,0); K.add('white',circ);
  for(const s of[-1,1]){ B('white',.3,3,10,s*37,2.7,0); B('white',.3,.3,10,s*37,4.2,0); }
  /* twisted petal roof: overlapping translucent petals, open centre */
  for(let i=0;i<18;i++){ const a=i/18*Math.PI*2;
    const shape=new THREE.Shape(); shape.moveTo(0,0);
    shape.quadraticCurveTo(18,10,38,4); shape.quadraticCurveTo(20,-4,0,0);
    const g=new THREE.ShapeGeometry(shape,12);
    g.rotateX(-Math.PI/2+.38); g.rotateY(-a+.55);
    g.translate(Math.cos(a)*42,27+Math.sin(i*2.4)*2.2,Math.sin(a)*31);
    K.add(i%2?'petal2':'petal',g);
    const cable=new THREE.BoxGeometry(40,.16,.16); cable.rotateY(-a+.55); cable.rotateZ(.12);
    cable.translate(Math.cos(a)*56,24.5,Math.sin(a)*41); K.add('silver',cable); }
  ring('silver',73,53,20,1,72,1.2);
  /* sparse trees clear of plaza */
  for(const [x,z] of [[-92,-40],[92,-40],[-92,45],[92,45],[-70,72],[70,72]]){ B('dark',.5,4,.5,x,2,z); K.add('leaf',leafBlob(x,6,z,3,2.6,3,70,x+z,.5)); }
  K.done(G);
  places.add({ id:'stadium', name:'Stadium', box:{x0:STADIUM_AT.x-78,x1:STADIUM_AT.x+78,z0:STADIUM_AT.z-58,z1:STADIUM_AT.z+58}, roots:[G], yMax:34 });
  return { group:G, at:STADIUM_AT };
}
