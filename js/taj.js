/* TAJ MAHAL — sample approved by Jai 2026-12-26, built by Kai own code.
   White marble, onion dome+gold finial, 4 chhatris, 4 minarets, pishtaq arch,
   red sandstone plinth, reflecting pool+fountains, lawns/cypress. NW plot. */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=241';
import { places } from './places.js?v=241';
export const TAJ_AT = { x: -195, z: -175, w: 130, d: 170 };
export function buildTaj(env) {
  const M0 = materials(env), std = o => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    marble: std({ color: 0xf3ead8, roughness: .55, envMapIntensity: .55 }),
    marble2: std({ color: 0xe7dbc4, roughness: .65, envMapIntensity: .45 }),
    inlay: std({ color: 0x9db3a4, roughness: .7 }), dark: std({ color: 0x3a332a, roughness: .8 }),
    gold: std({ color: 0xd9a441, roughness: .3, metalness: .85, envMapIntensity: 1.2 }),
    red: std({ color: 0x9c4a38, roughness: .9 }), red2: std({ color: 0x7e3a2c, roughness: .92 }),
    water: std({ color: 0x3fa8c9, roughness: .08, metalness: .1, transparent: true, opacity: .88, envMapIntensity: 1.4 }),
    grass: std({ color: 0x5da244, roughness: 1 }), path: std({ color: 0xd9b48f, roughness: .95 }),
    cypress: std({ color: 0x2e5d33, roughness: 1 })
  });
  const G = new THREE.Group(); G.position.set(TAJ_AT.x, 0, TAJ_AT.z); env.scene.add(G);
  const K = kit(M), B = (k,w,h,d,x,y,z)=>K.box(k,w,h,d,x,y,z);
  const cyl = (k,r0,r1,h,x,y,z,seg=20)=>{ const g=new THREE.CylinderGeometry(r0,r1,h,seg); g.translate(x,y,z); K.add(k,g); };
  const dome = (x,y,z,r,h,k='marble')=>{ const pts=[]; for(let i=0;i<=14;i++){ const t=i/14, a=t*Math.PI*.62;
      pts.push(new THREE.Vector2(Math.max(.01,r*Math.sin(a)*(1+.22*Math.sin(t*Math.PI))), h*(1-Math.cos(a))/(1-Math.cos(Math.PI*.62)))); }
    const g=new THREE.LatheGeometry(pts,28); g.translate(x,y,z); K.add(k,g); };
  const arch = (x,y,z,w,h,ry=0,k='dark')=>{ const sh=new THREE.Shape();
    sh.moveTo(-w/2,0); sh.lineTo(-w/2,h*.55); sh.quadraticCurveTo(-w/2,h*.92,0,h);
    sh.quadraticCurveTo(w/2,h*.92,w/2,h*.55); sh.lineTo(w/2,0); sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth:.35,bevelEnabled:false}); g.rotateY(ry); g.translate(x,y,z); K.add(k,g); };
  /* gardens + reflecting pool (south, +z) */
  B('grass',150,.14,210,0,.07,25); B('path',16,.18,120,0,.12,72);
  B('red',13,.5,112,0,.3,72); B('water',10.5,.55,108,0,.42,72);
  for(const s of[-1,1]){ B('path',7,.18,112,s*13,.12,72); B('grass',34,.16,112,s*34,.1,72);
    for(let i=0;i<9;i++){ const z=28+i*12; cyl('cypress',.25,1.5,7,s*10.5,3.8,z,10); cyl('dark',.18,.22,1,s*10.5,.6,z,8); }
    for(const z of[30,72,114]) K.add('leaf',leafBlob(s*38,4.5,z,4.5,3.4,4.5,70,s*z,.5)); }
  for(let i=0;i<7;i++){ const z=32+i*15; cyl('marble2',.5,.7,.8,0,.9,z,12);
    const g=new THREE.ConeGeometry(1.1,2.6,12); g.translate(0,2.6,z); K.add('water',g); }
  /* plinth + main block */
  B('red',96,2.2,58,0,1.1,-18); B('marble',92,5,54,0,4.6,-18);
  for(let i=0;i<15;i++) arch(-42+i*6,2.6,9.2,3.4,4.2);
  B('marble',56,24,42,0,19,-20); B('marble2',58,1.4,44,0,31.6,-20);
  for(const s of[-1,1]){ B('marble',14,19,36,s*34,16.5,-20); B('marble2',15,1.2,37,s*34,26.6,-20); }
  /* pishtaq front + side arches */
  B('marble2',22,27,2,0,20.5,1.6); B('inlay',19,24,.4,0,20.5,2.7); arch(0,8,2.9,13,21,0,'marble');
  arch(0,8,3.3,9,16,0,'dark'); arch(0,8,3.7,4.5,8,0,'marble2');
  for(const s of[-1,1]) for(const y of[9,20]){ arch(s*20,y,1.2,8,9,0,'inlay'); arch(s*20,y,1.6,6,7.5,0,'dark');
    arch(s*34,y, -1.8,7,8,0,'inlay'); arch(s*34,y,-1.4,5,6.5,0,'dark'); }
  /* central dome + drum + finial */
  cyl('marble2',17,17,5,0,34.5,-20,28); dome(0,37,-20,16.5,19);
  cyl('gold',.35,.6,4,0,58,-20,10); const orb=new THREE.SphereGeometry(.9,14,10); orb.translate(0,59.5,-20); K.add('gold',orb);
  cyl('gold',.12,.12,3,0,61.5,-20,8);
  /* chhatris */
  for(const [x,z] of [[-24,-6],[24,-6],[-24,-34],[24,-34]]){
    for(const [dx,dz] of [[-3,-3],[3,-3],[-3,3],[3,3]]) cyl('marble',.45,.45,5,x+dx,34.5,z+dz,8);
    cyl('marble2',5.4,5.4,.8,x,37.2,z,8); dome(x,37.6,z,4.6,6); cyl('gold',.15,.3,2,x,44.5,z,8); }
  for(const x of[-40,-14,14,40]){ cyl('marble',.5,.7,7,x,35,-2,8); dome(x,38.5,-2,1.4,2.4); }
  /* minarets */
  for(const [x,z] of [[-44,6],[44,6],[-44,-42],[44,-42]]){
    B('marble2',7,6,7,x,3,z); cyl('marble',2.1,2.7,34,x,23,z,18);
    for(const y of[16,28,38]) cyl('marble2',3,3,.9,x,y,z,18);
    cyl('marble',1.7,2,5,x,42.5,z,14); cyl('marble2',3.1,3.1,.8,x,45.2,z,8);
    for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; cyl('marble',.28,.28,3.4,x+Math.cos(a)*2.2,47.2,z+Math.sin(a)*2.2,6); }
    dome(x,49,z,2.9,4.2); cyl('gold',.14,.3,2.4,x,54,z,8); }
  const sign=plaque(env,'TAJ MAHAL',11,1.7,{bg:'#f7f3e8',fg:'#1f2124',edge:0x9c4a38,border:'#9c4a38',glow:.15,size:.68,weight:800});
  sign.position.set(0,3.2,12); G.add(sign);
  K.done(G);
  places.add({ id:'taj-mahal', name:'Taj Mahal', box:{x0:TAJ_AT.x-52,x1:TAJ_AT.x+52,z0:TAJ_AT.z-52,z1:TAJ_AT.z+30}, roots:[G], yMax:64 });
  return { group:G, at:TAJ_AT };
}
