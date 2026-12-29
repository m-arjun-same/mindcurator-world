/* CEO BUILDING rebuilt measured from image-ed6b7e14, plan approved Jai 2026-12-27.
   Wide base, wave ribbons, sail back-left open front, warm glass under waves. */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=286';
import { places } from './places.js?v=286';
import { lawnMat } from './street.js?v=286';
export const CEO2_AT = { x: -112, z: -78, w: 120, d: 88 };
export function buildCEO2(env) {
  const M0 = materials(env), std = o => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    white: std({ color: 0x8d8471, roughness: .88, envMapIntensity: .08 }),
    white2: std({ color: 0xb3a488, roughness: .7, envMapIntensity: .15 }), /* v280 not blown */
    glass: std({ color: 0x6f8f96, roughness: .03, metalness: .55, transparent: true, opacity: .62, envMapIntensity: 2.6, depthWrite: false }), /* v285 stronger env reflection, not flat teal */
    warm: std({ color: 0x8a6844, roughness: .85, emissive: 0xff9a3c, emissiveIntensity: .5 }), /* daynight zero midday */ /* v280 no midday glow */
    dark: std({ color: 0x2b2d30, roughness: .5, metalness: .4 }),
    plaza: std({ color: 0x7a7260, roughness: .95, envMapIntensity: .18 }), grass: lawnMat(env) /* v282 one lawn material */ /* v280 */
  });
  const G = new THREE.Group(); G.position.set(CEO2_AT.x, 0, CEO2_AT.z); env.scene.add(G);
  const K = kit(M), B = (k,w,h,d,x,y,z)=>K.box(k,w,h,d,x,y,z);
  /* extruded wave band: profile points top edge L->R, thickness down, depth */
  const wave = (pts, thick, depth, z) => {
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
    for (let i=1;i<pts.length;i++) sh.quadraticCurveTo(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*.5, pts[i-1][1], pts[i][0], pts[i][1]);
    for (let i=pts.length-1;i>=0;i--) sh.lineTo(pts[i][0], pts[i][1]-thick);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:1.6,bevelSize:1.6,bevelSegments:3,curveSegments:24});
    g.translate(0,0,z-depth/2); K.add('white',g);
  };
  const disc=(k,rx,rz,x,y,z,h)=>{const g=new THREE.CylinderGeometry(1,1,h,48);g.scale(rx,1,rz);g.translate(x,y,z);K.add(k,g);};
  const glassBand=(rx,rz,x,y,z,h)=>{ disc('warm',rx-2,rz-2,x,y,z,h);
    for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const g=new THREE.BoxGeometry(4.4,h,.35);
      g.rotateY(-a+Math.PI/2);g.translate(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz);K.add('glass',g);} };
  /* plaza + stairs + ramp */
  B('grass',150,.3,125,0,.15,10); B('plaza',138,.45,108,0,.25,12);
  for(let i=0;i<8;i++){ const top=.72+i*.42; B('plaza',26-i*1.4,top,2.8,8,top/2,46-i*2.6); } /* v285 solid stringer/risers to plaza, steps not floating slabs */
  const ramp=new THREE.BoxGeometry(34,1.2,11); ramp.rotateZ(.16); ramp.translate(-30,4.4,38); K.add('white',ramp);
  B('dark',7,1.6,3.4,-30,7.6,38); B('glass',4.6,1.3,3.2,-30,8.9,38);
  /* ground lobby */
  glassBand(40,25,0,5.5,4,9);
  /* LOWER WAVE left-low to right-high, thick */
  wave([[-58,13],[-34,17],[-6,15],[22,22],[48,31],[60,27]], 5.5, 30, 10);
  /* middle glass under upper wave + curved balcony right */
  glassBand(34,21,4,26,0,9);
  disc('white',24,15,34,31.5,8,1.6); B('dark',7,1.6,3.4,38,33.4,10); B('glass',4.6,1.3,3.2,38,34.7,10);
  glassBand(27,17,-2,38,-2,8);
  /* UPPER WAVE curling, pointed right */
  wave([[-42,40],[-18,47],[10,50],[38,55],[62,50],[58,43]], 6.5, 30, 6);
  /* supports down-curved right + left */
  for(const [x,z] of [[52,18],[52,-14],[-52,16],[-52,-12]]){
    const g=new THREE.CylinderGeometry(2.2,3.6,20,14); g.translate(x,10,z); K.add('white',g); }
  /* SAIL back-left thick shell, open front */
  const sh=new THREE.Shape();
  sh.moveTo(-34,42); sh.quadraticCurveTo(-40,86,-18,112); sh.quadraticCurveTo(-8,122,0,112);
  sh.quadraticCurveTo(10,82,8,44); sh.quadraticCurveTo(-12,54,-34,42);
  const sail=new THREE.ExtrudeGeometry(sh,{depth:20,bevelEnabled:true,bevelThickness:2,bevelSize:2,bevelSegments:3,curveSegments:28});
  sail.translate(0,0,-30); K.add('white',sail);
  /* sail front glass floors + round pod */
  for(let i=0;i<5;i++){ B('warm',26,7,.6,-13,56+i*11,-7.4); B('glass',26,7,.4,-13,56+i*11,-6.8);
    for(let m=-2;m<=2;m++) B('dark',.35,6.4,.5,-13+m*5.4,56+i*11,-7.9); }
  const pod=new THREE.CylinderGeometry(6.5,6.5,5,28); pod.rotateX(Math.PI/2); pod.translate(-16,82,-6); K.add('white',pod);
  const podG=new THREE.CylinderGeometry(5.2,5.2,.6,28); podG.rotateX(Math.PI/2); podG.translate(-16,82,-3.2); K.add('glass',podG);
  const sign=plaque(env,'CEO BUILDING',15,2.1,{bg:'#f7f3e8',fg:'#1f2124',edge:0xd9a441,border:'#d9a441',glow:.2,size:.66,weight:800});
  sign.position.set(8,12.5,34); G.add(sign);
  for(const [x,z] of [[-62,36],[62,36]]) { B('dark',.5,4,.5,x,2,z); K.add('leaf',leafBlob(x,6.4,z,3.4,2.8,3.4,70,x,.5)); }
  for(const [x,z] of [[-30,-20],[-2,-20],[-16,-8]]) B('white',3.2,44,3.2,x,22,z); /* v282 fin/sail bases grounded to plaza */
  K.done(G);
  places.add({id:'ceo-building',name:'CEO Building',box:{x0:CEO2_AT.x-60,x1:CEO2_AT.x+60,z0:CEO2_AT.z-46,z1:CEO2_AT.z+46},roots:[G],yMax:124});
  return {group:G,at:CEO2_AT};
}
