/* Mind Curator World — the Client: Slop New York's coded main character itself.
   js/client/person.js is their pedestrians.js character ported line for line
   (mrdoob/slop-newyork, MIT, credited in README): the 15-bone rig, lofted
   skinned body/clothing/face/hair, seeded appearance (their player: seed 4.2,
   girth 1.02, hair 0.18) and PersonRig planted-footstep gait + two-bone IK.
   This file is the conversion layer only: their TSL material (GPU skinning +
   procedural clothes/face, pedestrians.js createPersonMaterial near LOD)
   rewritten as GLSL injected into MeshStandardMaterial, their pose buffer
   uploaded as bone uniforms, and the rig driven from our controller's state
   (walk/run in a virtual ground plane, seated/drive/ride poses solved with
   their own IK limb()). CEO unchanged; no model file. */
import * as THREE from 'three';
import { BONE, BIND, LIMB, SIDES, PART, TOP, SLEEVE_END, buildPersonGeometry, personAppearance, PersonRig }
  from './person.js?v=235';

/* their packed colour (packColor) back to linear rgb, on the CPU */
function unpackColor(f) {
  const b = Math.floor(f / 65536), rg = f - b * 65536, g = Math.floor(rg / 256);
  const c = [(rg - g * 256) / 255, g / 255, b / 255];
  return new THREE.Vector3(c[0] * c[0], c[1] * c[1], c[2] * c[2]);
}
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();

/* ---- their TSL material as GLSL (createPersonMaterial, detail = 1) ----
   Same vertex morphs (girth/female/hair/bare limbs), same two-bone skinning,
   same contact shading, same fragment painting of clothes cut and face.
   TSL smoothstep allows reversed edges; GLSL does not, so ss() is theirs. */
const VERT_HEAD = `
attribute vec4 aSkin; attribute vec3 aExtra; attribute vec3 aFemale; attribute vec3 aHairD;
uniform vec4 uBoneQ[15]; uniform vec4 uBoneT[15];
uniform float uGirth; uniform float uFemale; uniform float uHair;
uniform float uIsTee; uniform float uShorts; uniform float uCuffStart; uniform float uBareBelow;
varying vec4 vLocal; varying vec4 vExtra;
float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + v * q.w); }
float isPart(float p, float id) { return step(abs(p - id), 0.25); }
vec3 personPos; vec3 personNormal;
void personSkin() {
  float partId = aSkin.w;
  float hairAmount = mix(clamp(uHair * 2.0, 0.0, 1.0), clamp(uHair * 2.0 - 1.0, 0.0, 1.0), step(6.5, partId));
  float bareArm = isPart(partId, 3.0) * uIsTee * ss(uCuffStart, uCuffStart + 0.05, aExtra.z);
  float bareLeg = isPart(partId, 1.0) * uShorts * ss(uBareBelow + 0.01, uBareBelow - 0.03, position.y);
  float calf = mix(mix(0.36, 0.1, uFemale), mix(0.1, 0.03, uFemale), ss(0.16, 0.34, position.y));
  float slim = bareArm * 0.15 + bareLeg * calf;
  vec3 p = position + vec3(aExtra.x, 0.0, aExtra.y) * (uGirth - 1.0 - slim)
    + aFemale * uFemale + aHairD * hairAmount;
  int ia = int(aSkin.x + 0.5); int ib = int(aSkin.y + 0.5); float w = aSkin.z;
  personNormal = normalize(mix(qrot(uBoneQ[ia], normal), qrot(uBoneQ[ib], normal), w));
  personPos = mix(qrot(uBoneQ[ia], p) * uBoneT[ia].w + uBoneT[ia].xyz,
                  qrot(uBoneQ[ib], p) * uBoneT[ib].w + uBoneT[ib].xyz, w);
  // contact shading, per vertex from the bind pose (their vertex stage)
  vec3 q = position; float side = sign(q.x); float gx = aExtra.x * side;
  float torso = 1.0
    - ss(0.115, 0.165, abs(q.x)) * ss(1.43, 1.33, q.y) * ss(1.1, 1.26, q.y) * 0.5
    - ss(1.565, 1.515, q.y) * step(1.49, q.y) * ss(-0.01, 0.03, q.z) * 0.45
    - ss(0.93, 0.85, q.y) * 0.3;
  float leg = 1.0
    - ss(0.01, -0.035, gx) * ss(0.62, 0.9, q.y) * 0.5
    - ss(0.0, -0.035, aExtra.y) * ss(0.06, 0.0, abs(q.y - 0.5)) * 0.25
    - ss(0.17, 0.11, q.y) * 0.25;
  float shoe = ss(0.0, 0.03, q.y) * 0.4 + 0.6;
  float arm = 1.0 - ss(0.012, -0.03, gx) * ss(0.6, 0.05, aExtra.z) * 0.5;
  float front = ss(0.05, 0.075, q.z);
  float head = 1.0
    - ss(1.0, 0.35, length(vec2((abs(q.x) - 0.031) / 0.02, (q.y - 1.629) / 0.013))) * front * 0.4
    - ss(0.012, 0.0, length(vec2(q.x * 0.6, q.y - 1.585))) * front * 0.3
    - ss(1.53, 1.5, q.y) * 0.45
    - ss(0.072, 0.085, abs(q.x)) * ss(0.0, -0.03, q.z) * ss(0.035, 0.0, abs(q.y - 1.607)) * 0.35;
  float shade = isPart(partId, 0.0) * torso + isPart(partId, 1.0) * leg + isPart(partId, 2.0) * shoe
    + isPart(partId, 3.0) * arm + isPart(partId, 4.0) + isPart(partId, 5.0) * head
    + step(5.5, partId) * 0.82;
  vLocal = vec4(position, shade);
  vExtra = vec4(aExtra, partId);
}
`;
const FRAG_HEAD = `
uniform vec3 uSkinCol; uniform vec3 uHairCol; uniform vec3 uTopCol; uniform vec3 uShirtCol;
uniform vec3 uLegsCol; uniform vec3 uAccentCol; uniform vec3 uUpperCol; uniform vec3 uSoleCol;
uniform vec3 uEyeCol; uniform vec3 uSockCol;
uniform float uHemY; uniform float uBareBelow; uniform float uCuffStart;
uniform float uTop; uniform float uJeans; uniform float uShorts; uniform float uBeard;
uniform float uGlasses; uniform float uDetail; uniform float uSneaker; uniform float uBald;
uniform float uFemale;
varying vec4 vLocal; varying vec4 vExtra;
float personNdv = 1.0;
float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float wave(float x) { return abs(fract(x) - 0.5) * 2.0; }
float isPart(float p, float id) { return step(abs(p - id), 0.25); }
vec3 linC(vec3 c) { return pow(c, vec3(2.2)); }
vec3 personColor() {
  vec3 q = vLocal.xyz; float occlusion = vLocal.w;
  float pId = vExtra.w; float along = vExtra.z; float gx = vExtra.x; float gz = vExtra.y;
  float limbSide = sign(q.x); float hemY = uHemY;
  float isTailored = isPart(uTop, 0.0); float isZip = isPart(uTop, 1.0);
  float isTee = isPart(uTop, 2.0); float isKnit = isPart(uTop, 3.0);
  float hasTie = isPart(uDetail, 1.0); float hasStripes = isPart(uDetail, 2.0); float hasPrint = isPart(uDetail, 3.0);
  float fSkin = max(isPart(pId, 4.0), isPart(pId, 5.0));
  float fHair = step(5.5, pId); float fShoe = isPart(pId, 2.0);
  float fLeg = isPart(pId, 1.0); float fArm = isPart(pId, 3.0); float fHead = isPart(pId, 5.0);
  vec3 colA = fHair > 0.5 ? uHairCol : fSkin > 0.5 ? uSkinCol
    : fShoe > 0.5 ? uUpperCol : fLeg > 0.5 ? uLegsCol : uTopCol;
  vec3 cuffPacked = isTee > 0.5 ? uSkinCol : isTailored > 0.5 ? uShirtCol : uTopCol;
  float plainCuff = fArm * (1.0 - max(isTee, isTailored));
  vec3 colB = (fHair > 0.5 ? uSkinCol : fHead > 0.5 ? uHairCol
    : fArm > 0.5 ? cuffPacked : fShoe > 0.5 ? uSoleCol
    : fLeg > 0.5 ? uSkinCol : uShirtCol) * mix(1.0, 0.8, plainCuff);
  float param0 = mix(uSneaker, uBald, max(fHead, fHair));
  float fwY = max(fwidth(q.y), 0.0004);
  float fine = ss(0.004, 0.0015, fwY);
  vec3 outCol = colA;
  if (pId < 0.5) {
    float chestFront = ss(0.035, 0.075, q.z);
    vec3 topCol = colA * (1.0 - ss(hemY + 0.035, hemY, q.y) * 0.12);
    float neckLine = 1.5; float collarTop = 1.5; float shirtCollar = 0.0;
    if (isTailored > 0.5) {
      float opening = (q.y - 1.33) * 0.42;
      float vEdge = abs(q.x) - opening;
      float shirtV = ss(1.33, 1.35, q.y) * ss(0.004, 0.0, vEdge) * chestFront;
      float lapel = ss(0.024, 0.009, abs(vEdge)) * ss(1.32, 1.37, q.y) * chestFront * (1.0 - shirtV);
      float collarEdge = ss(0.003, 0.0008, abs(vEdge + 0.013)) * step(1.43, q.y);
      float tieHalf = mix(0.0105, 0.022, ss(1.46, 1.36, q.y));
      float tie = ss(0.0012, -0.0006, abs(q.x) - tieHalf) * hasTie * step(q.y, 1.478);
      float buttonY = abs(abs(q.y - 1.282) - 0.04);
      float buttons = ss(0.0065, 0.0045, length(vec2(q.x, buttonY))) * step(q.y, 1.33) * chestFront;
      topCol *= 1.0 - lapel * 0.25 - buttons * 0.55;
      vec3 shirt = mix(colB * (1.0 - collarEdge * 0.3), uAccentCol * mix(1.0, 0.82, step(1.448, q.y)), tie);
      topCol = mix(topCol, shirt, shirtV);
      neckLine = 1.49; collarTop = 1.512; shirtCollar = ss(1.49, 1.494, q.y);
    } else if (isZip > 0.5) {
      float zip = ss(0.006, 0.0025, abs(q.x)) * chestFront;
      float collarBand = ss(1.455, 1.48, q.y);
      topCol *= 1.0 - zip * 0.4 - collarBand * 0.15;
    } else {
      neckLine = 1.492 - chestFront * 0.02; collarTop = neckLine;
      float crewRib = ss(neckLine - 0.016, neckLine - 0.012, q.y);
      topCol *= 1.0 - crewRib * 0.14;
      if (isKnit > 0.5) {
        float knitRib = ss(hemY + 0.05, hemY + 0.045, q.y);
        float ribLines = mix(0.5, wave(atan(q.x, q.z) * 24.0), fine);
        topCol *= 1.0 - knitRib * (ribLines * 0.1 + 0.06);
      } else if (hasStripes > 0.5) {
        float stripe = ss(0.45, 0.55, fract(q.y * 15.0)) * step(q.y, 1.44);
        topCol = mix(topCol, uAccentCol, stripe * 0.92);
      } else if (hasPrint > 0.5) {
        float print = ss(0.003, 0.0, max(abs(q.x) - 0.06, abs(q.y - 1.31) - 0.045)) * chestFront;
        float ink = mix(0.55, ss(0.3, 0.7, wave(q.x * 25.0) * wave(q.y * 21.0) * 1.6), fine);
        topCol = mix(topCol, uAccentCol * (ink * 0.35 + 0.75), print);
      }
    }
    outCol = topCol;
    if (q.y < hemY + 0.005) {
      vec3 trousers = uLegsCol;
      float fly = ss(0.003, 0.001, abs(q.x - 0.012)) * ss(0.05, 0.08, q.z) * step(0.87, q.y) * step(q.y, 0.965);
      trousers *= 1.0 - fly * 0.25;
      if (uJeans > 0.5) {
        float pocketEdge = max(abs(abs(q.x) - 0.08) - 0.045, abs(q.y - 0.912) - 0.042);
        float pocket = ss(0.0028, 0.0008, abs(pocketEdge)) * ss(-0.03, -0.06, q.z);
        trousers *= 1.0 - pocket * 0.3;
      }
      if (hemY > 0.97) {
        float belt = ss(hemY - 0.036, hemY - 0.032, q.y);
        float buckle = ss(0.02, 0.016, abs(q.x)) * ss(0.04, 0.07, q.z) * belt;
        trousers = mix(mix(trousers, linC(vec3(0.165, 0.114, 0.082)), belt), linC(vec3(0.561, 0.541, 0.502)), buckle);
      }
      outCol = mix(trousers, topCol, ss(hemY - 0.004, hemY + 0.004, q.y));
    }
    if (q.y > neckLine - 0.005) {
      float neck = ss(collarTop - 0.004, collarTop + 0.004, q.y);
      outCol = mix(mix(outCol, colB * 0.96, shirtCollar), uSkinCol, neck);
    }
  } else if (pId < 1.5) {
    float front = ss(0.0, 0.04, gz);
    vec3 legCol = colA;
    if (uJeans > 0.5) {
      float fade = front * (ss(0.55, 0.7, q.y) * ss(0.9, 0.76, q.y) + ss(0.06, 0.0, abs(q.y - 0.49)) * 0.6);
      float seam = ss(0.003, 0.001, abs(gz)) * step(0.0, gx * limbSide) * fine;
      legCol *= fade * 0.22 + 1.0;
      legCol = mix(legCol, legCol * linC(vec3(0.847, 0.659, 0.408)) * 1.6, seam * 0.5);
    } else {
      float crease = ss(0.004, 0.0, abs(abs(q.x) - 0.09)) * step(0.0, q.z);
      legCol *= 1.0 - crease * 0.08;
    }
    float kneeFolds = ss(0.0, -0.03, gz) * ss(0.05, 0.0, abs(q.y - 0.5)) * wave(q.y * 41.0);
    legCol *= 1.0 - kneeFolds * 0.1;
    if (uShorts > 0.5) {
      float bare = ss(uBareBelow + 0.003, uBareBelow - 0.003, q.y);
      float hemBand = ss(uBareBelow, uBareBelow + 0.004, q.y) * ss(uBareBelow + 0.022, uBareBelow + 0.018, q.y);
      float sock = ss(0.152, 0.146, q.y);
      float knee = ss(0.035, 0.0, abs(q.y - 0.5)) * front;
      vec3 bareCol = mix(colB * (1.0 - knee * 0.08), uSockCol, sock);
      outCol = mix(legCol * (1.0 - hemBand * 0.18), bareCol, bare);
    } else {
      float breakFolds = ss(0.26, 0.2, q.y) * wave(q.y * 27.0 + gx * 9.5);
      outCol = legCol * (1.0 - breakFolds * 0.09);
    }
  } else if (pId < 2.5) {
    float sole = ss(0.024, 0.016, q.y);
    float laces = ss(0.6, 0.75, fract(q.z * 80.0))
      * step(abs(abs(q.x) - 0.09), 0.016) * step(0.0, q.z) * step(q.z, 0.09)
      * step(0.075, q.y) * param0;
    outCol = mix(mix(colA, colB, sole), linC(vec3(0.722, 0.706, 0.667)), laces * 0.6);
  } else if (pId < 3.5) {
    float cuff = ss(uCuffStart, uCuffStart + 0.015, along);
    float teeHem = ss(uCuffStart - 0.03, uCuffStart - 0.025, along) * (1.0 - cuff) * isTee;
    float ribCuff = ss(0.86, 0.87, along) * isKnit;
    float elbow = ss(0.0, 0.03, gz) * ss(0.08, 0.0, abs(along - 0.56));
    float folds = elbow * wave(along * 24.0) * (1.0 - isTee);
    vec3 sleeve = colA * (1.0 - teeHem * 0.16 - ribCuff * 0.12 - folds * 0.12);
    outCol = mix(sleeve, colB, cuff);
  } else if (pId > 5.5) {
    float isLong = step(6.5, pId);
    float az = atan(q.x, q.z + mix(0.012, 0.03, isLong));
    float strands = wave(az * 11.0 + wave(az * 1.4) * 0.25) * 2.0 - 1.0;
    float clumps = wave(az * 2.1 + q.y * 5.6) * 2.0 - 1.0;
    float hairShade = mix(0.0, strands, fine) * 0.06 + clumps * 0.07 + 0.97;
    outCol = mix(colA * hairShade, colB, param0 * step(q.y, 1.755));
  } else if (pId > 4.5) {
    vec2 hd = normalize(vec2(q.x, q.z + 0.01));
    float hairline = hd.y * 0.055 + 1.62 - (hd.x * hd.x - hd.y * hd.y) * 0.005 + param0 * 0.3;
    float hairMask = ss(hairline - 0.004, hairline + 0.004, q.y);
    vec3 skinCol = colA;
    vec3 beardCol = colB * 0.85;
    if (q.z > 0.035) {
      float front = ss(0.05, 0.075, q.z);
      float ex = abs(q.x) - 0.031;
      float ey = q.y - 1.627;
      float eyeR = length(vec2(ex / 0.0122, (ey + ex * ex * 4.0) / 0.0056));
      float eyeOpen = ss(1.0, 0.82, eyeR) * front;
      float iris = ss(0.0056, 0.0044, length(vec2(ex + 0.001, ey))) * eyeOpen;
      float lash = ss(1.4, 1.02, eyeR) * (1.0 - eyeOpen) * ss(-0.002, 0.0015, ey) * front;
      float bx = (ex + 0.002) / 0.018;
      float browY = 1.6455 + 0.0032 * (1.0 - bx * bx);
      float brow = ss(mix(0.0034, 0.0022, uFemale), mix(0.0012, 0.0008, uFemale), abs(q.y - browY))
        * ss(0.021, 0.015, abs(ex + 0.002)) * front;
      float nostril = ss(0.0042, 0.0022, length(vec2(abs(q.x) - 0.0085, (q.y - 1.5865) * 1.4))) * front;
      float mx = abs(q.x) / 0.0215;
      float curve = max(1.0 - mx * mx, 0.2);
      float dy = q.y - 1.549;
      float below = 1.549 - q.y;
      float upperLip = ss(0.0, 0.001, dy) * ss(0.006, 0.004, dy / curve);
      float lowerLip = ss(0.0, 0.001, below) * ss(0.008, 0.0055, below / curve);
      float lips = max(upperLip * 0.9, lowerLip) * ss(1.0, 0.8, mx) * front;
      float mouthLine = ss(0.0013, 0.0003, abs(dy)) * ss(1.0, 0.85, mx) * front;
      float cheek = ss(0.024, 0.0, length(vec2(abs(q.x) - 0.047, q.y - 1.586)));
      skinCol *= mix(vec3(1.0), vec3(1.08, 0.9, 0.88), cheek * 0.6);
      skinCol = mix(skinCol, skinCol * vec3(0.92, 0.62, 0.6), lips * mix(0.65, 0.9, uFemale));
      skinCol *= 1.0 - nostril * 0.55 - mouthLine * 0.45;
      if (uBeard > 0.5) {
        float jaw = ss(1.594, 1.575, q.y) * (1.0 - lips);
        float moustache = ss(1.553, 1.556, q.y) * ss(1.57, 1.566, q.y) * ss(0.026, 0.02, abs(q.x)) * front;
        float grain = mix(0.5, wave(atan(q.x, q.z) * 14.0 + q.y * 22.0), fine);
        float amount = max(jaw, moustache) * (1.0 - eyeOpen)
          * mix(0.3, grain * 0.12 + 0.86, step(1.5, uBeard));
        skinCol = mix(skinCol, beardCol, amount);
      }
      vec3 eyes = mix(mix(skinCol, linC(vec3(0.812, 0.776, 0.725)), eyeOpen * 0.85), uEyeCol, iris);
      skinCol = mix(mix(eyes, linC(vec3(0.11, 0.082, 0.071)), lash * 0.7), colB * 0.55, brow * 0.85);
      if (uGlasses > 0.5) {
        float lens = ss(0.0015, 0.0, max(abs(ex + 0.001) - 0.019, abs(ey + 0.001) - 0.011)) * ss(0.045, 0.065, q.z);
        float bridge = ss(0.0022, 0.0012, abs(q.y - 1.632)) * step(abs(q.x), 0.014) * front;
        skinCol = mix(skinCol, linC(vec3(0.047, 0.051, 0.059)), max(lens, bridge));
      }
    } else {
      float ear = ss(0.075, 0.085, abs(q.x)) * ss(0.04, 0.02, abs(q.y - 1.607));
      skinCol *= mix(vec3(1.0), vec3(1.08, 0.9, 0.88), ear * 0.6);
      if (uBeard > 0.5) {
        float jaw = ss(1.594, 1.575, q.y) * ss(-0.035, -0.005, q.z);
        float sideburn = ss(0.066, 0.074, abs(q.x)) * ss(1.625, 1.615, q.y) * ss(-0.03, -0.012, q.z);
        skinCol = mix(skinCol, beardCol, max(jaw, sideburn) * mix(0.3, 0.9, step(1.5, uBeard)));
      }
      if (uGlasses > 0.5) {
        float temple = ss(0.0024, 0.0014, abs(q.y - 1.633)) * ss(0.05, 0.06, abs(q.x)) * ss(-0.05, -0.03, q.z);
        skinCol = mix(skinCol, linC(vec3(0.047, 0.051, 0.059)), temple);
      }
    }
    outCol = mix(skinCol, colB, hairMask);
  }
  float cloth = 1.0 - max(fSkin, fHair);
  float ndv = personNdv;
  float grazing = 1.0 - ndv;
  float sheen = grazing * grazing * grazing * 0.28 * cloth;
  vec3 warm = mix(vec3(1.0), vec3(1.07, 0.97, 0.9), fSkin);
  return outCol * warm * (sheen + 1.0) * (occlusion * 0.45 + 0.55);
}
float personRoughness() {
  float pId = vExtra.w;
  float fragSkin = max(isPart(pId, 4.0), isPart(pId, 5.0));
  return mix(mix(mix(0.86, 0.55, fragSkin), 0.74, step(5.5, pId)),
             0.38, isPart(pId, 2.0) * (1.0 - uSneaker));
}
`;

export async function createCodedClient(env) {
  /* their player exactly: controllers.js createPersonEntity */
  const rig = new PersonRig({ seed: 4.2, scale: 1.0, girth: 1.02, hair: 0.18, armSwing: 1.0 });
  const look = personAppearance(4.2, 0);
  const code = Math.round(look[10]), flags = Math.round(look[11]);
  const top = code % 4, bottom = Math.floor(code / 4) % 4, face = Math.floor(code / 16) % 6;
  const detail = Math.floor(code / 96) % 4;
  const isTee = top === TOP.TEE ? 1 : 0;
  const uniforms = {
    uBoneQ: { value: Array.from({ length: 15 }, () => new THREE.Vector4(0, 0, 0, 1)) },
    uBoneT: { value: Array.from({ length: 15 }, () => new THREE.Vector4()) },
    uGirth: { value: 1.02 }, uFemale: { value: 0 }, uHair: { value: 0.18 },
    uIsTee: { value: isTee }, uShorts: { value: bottom === 2 ? 1 : 0 },
    uCuffStart: { value: isTee ? SLEEVE_END.TEE : SLEEVE_END.LONG },
    uBareBelow: { value: look[9] },
    uSkinCol: { value: unpackColor(look[0]) }, uHairCol: { value: unpackColor(look[1]) },
    uTopCol: { value: unpackColor(look[2]) }, uShirtCol: { value: unpackColor(look[3]) },
    uLegsCol: { value: unpackColor(look[4]) }, uAccentCol: { value: unpackColor(look[5]) },
    uUpperCol: { value: unpackColor(look[6]) }, uSoleCol: { value: unpackColor(look[7]) },
    uEyeCol: { value: lin(flags & 4 ? 0x4a5e6c : 0x2c1c12) },
    uSockCol: { value: lin(flags & 8 ? 0x26262a : 0xe4e2dc) },
    uHemY: { value: look[8] }, uTop: { value: top }, uJeans: { value: bottom === 1 ? 1 : 0 },
    uBeard: { value: face % 3 }, uGlasses: { value: face >= 3 ? 1 : 0 }, uDetail: { value: detail },
    uSneaker: { value: flags & 1 ? 1 : 0 }, uBald: { value: flags & 2 ? 1 : 0 },
  };
  const geo = buildPersonGeometry(1);
  geo.setAttribute('aSkin', geo.attributes.skin); geo.deleteAttribute('skin');
  geo.setAttribute('aExtra', geo.attributes.extra); geo.deleteAttribute('extra');
  geo.setAttribute('aFemale', geo.attributes.femaleDelta); geo.deleteAttribute('femaleDelta');
  geo.setAttribute('aHairD', geo.attributes.hairDelta); geo.deleteAttribute('hairDelta');
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0, envMapIntensity: 0.55 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = VERT_HEAD + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'personSkin();\nvec3 objectNormal = personNormal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = personPos;');
    sh.fragmentShader = FRAG_HEAD + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n personNdv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb = personColor();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = personRoughness();');
  };
  mat.customProgramCacheKey = () => 'slop-ny-person';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'ClientSlopNY';
  const group = new THREE.Group(); group.add(mesh);

  /* ---- driving their rig from our controller ----
     The rig poses in world space; we give it a virtual ground plane that
     follows the controller's speed/heading, then upload the pose relative to
     the body (the group carries the real position/heading). */
  let vx = 0, vz = 0, th = 0, sitK = 0, act = null, actT = 0, crank = 0, clock = 0;
  const DUR = { wave: 1.6, door: 0.7, board: 1.1, alight: 1.1, sit: 0.8, stand: 0.8, handshake: 1.4 };
  const ground = () => 0;
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _v = new THREE.Vector3(),
    _w = new THREE.Vector3(), _pelvis = new THREE.Vector3(), _chest = new THREE.Vector3(),
    _sh = new THREE.Vector3(), _hip = new THREE.Vector3(), _tgt = new THREE.Vector3(),
    _pole = new THREE.Vector3(), _fwd = new THREE.Vector3();
  const qX = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
  const qY = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
  const qZ = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
  /* body-local point -> rig virtual world */
  const toWorld = (x, y, z, out) => out.set(x, y, z).applyQuaternion(qY(th)).add(_w.set(vx, 0, vz));

  /* seated pose solved with their IK: pelvis behind/below the pin (the
     controller's seat convention), feet and hands to their targets, all
     interpolated by sitK so sit/stand/board/alight are one smooth move */
  function seatedPose(s, dt) {
    const k = sitK, kind = s.kind || (s.seat === 'drive' ? 'car' : s.seat === 'sit' ? 'chair' : '');
    const drive = kind === 'car' || kind === 'heli' || kind === 'bike' || kind === 'moto';
    const lean = kind === 'bike' || kind === 'moto' ? 0.42 : drive ? 0.16 : 0.08;
    const pelvisY = 0.96 + (0.52 - 0.96) * k, pelvisZ = -0.5 * k;
    const qPelvis = qY(th).multiply(qX(0.035 + lean * k));
    toWorld(0, pelvisY, pelvisZ, _pelvis);
    rig.writeBone(BONE.PELVIS, qPelvis, _pelvis);
    const qChest = qPelvis.clone().multiply(qX(lean * 0.5 * k));
    rig.jointFrom(BONE.PELVIS, BONE.CHEST, qPelvis, _pelvis, _chest);
    rig.writeBone(BONE.CHEST, qChest, _chest);
    rig.jointFrom(BONE.CHEST, BONE.HEAD, qChest, _chest, _v);
    rig.writeBone(BONE.HEAD, qY(th).multiply(qX(-0.1 * k)), _v);
    _fwd.set(Math.sin(th), 0, Math.cos(th));
    if (kind === 'bike') crank += dt * (2 + Math.abs(s.speed || 0) * 1.6);
    for (let i = 0; i < 2; i++) {
      const side = SIDES[i];
      /* hands: wheel (given), bars, stick, or lap */
      let hx = side * 0.24, hy = 0.85, hz = 0.02;
      if (s.wheel && s.wheel[i]) {
        _v.copy(s.wheel[i]).sub(group.position).applyQuaternion(qY(-group.rotation.y));
        hx = _v.x; hy = _v.y; hz = _v.z;
      } else if (kind === 'bike' || kind === 'moto') { hx = side * 0.24; hy = 0.52; hz = 0.42; }
      else if (kind === 'heli') { hx = side * 0.1; hy = 0.55; hz = 0.28; }
      else if (kind === 'car') { hx = side * 0.2; hy = 0.72; hz = 0.42; }
      else if (k > 0.5) { hx = side * 0.16; hy = 0.62; hz = 0.18; }
      rig.jointFrom(BONE.CHEST, LIMB.upperArm[i], qChest, _chest, _sh);
      toWorld(hx, hy, hz, _tgt);
      _pole.set(side * 0.6, -1, -0.4).applyQuaternion(qY(th));
      rig.limb(LIMB.upperArm[i], LIMB.forearm[i], _sh, _tgt, 0.3, 0.325, _pole, _fwd, side * 0.14);
      /* feet: pedals, pegs, footwell, or floor */
      let fx = side * 0.074, fy = 0.08, fz = 0, pitch = 0;
      if (kind === 'bike') {
        const a = crank + (i === 0 ? 0 : Math.PI);
        fx = side * 0.1; fy = 0.2 - Math.cos(a) * 0.17; fz = 0.02 - Math.sin(a) * 0.17; pitch = 0.16;
      } else if (kind === 'moto') { fx = side * 0.17; fy = 0.16; fz = 0.08; pitch = 0.2; }
      else if (kind === 'car' || kind === 'heli') { fx = side * 0.13; fy = 0.1; fz = 0.42; pitch = 0.35; }
      else if (k > 0.5) { fx = side * 0.11; fy = 0.08; fz = 0.04; }
      fx = side * 0.074 + (fx - side * 0.074) * k; fy = 0.08 + (fy - 0.08) * k; fz *= k;
      rig.jointFrom(BONE.PELVIS, LIMB.thigh[i], qPelvis, _pelvis, _hip);
      toWorld(fx, fy, fz, _tgt);
      const ankle = rig.solveLeg(i, _hip, _tgt, th);
      rig.writeFoot(i, ankle, qY(th).multiply(qX(pitch * k)), 0);
    }
  }
  /* wave / door / handshake: right arm to a target, through their IK */
  function armAct(name, k) {
    const i = 1, side = SIDES[i];
    rig.jointFrom(BONE.CHEST, LIMB.upperArm[i], _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), th), _chest, _sh);
    /* shoulder from the pose just solved: chest joint + bind offset turned by heading */
    _sh.copy(BIND[0][LIMB.upperArm[i]]).sub(BIND[0][BONE.CHEST]).applyQuaternion(qY(th)).add(_chest);
    let tx, ty, tz;
    if (name === 'wave') { tx = side * 0.34; ty = 1.92; tz = 0.06 + Math.sin(k * Math.PI * 6) * 0.09; }
    else { tx = side * 0.2; ty = 1.08; tz = 0.55; }
    toWorld(tx, ty, tz, _tgt);
    _pole.set(side * 0.8, -0.4, -0.6).applyQuaternion(qY(th));
    _fwd.set(Math.sin(th), 0, Math.cos(th));
    rig.limb(LIMB.upperArm[i], LIMB.forearm[i], _sh, _tgt, 0.3, 0.325, _pole, _fwd, side * 0.14);
  }
  function upload() {
    _qi.copy(qY(-th));
    const a = rig.pose;
    for (let b = 0; b < 15; b++) {
      const o = b * 8;
      _q.set(a[o], a[o + 1], a[o + 2], a[o + 3]).premultiply(_qi);
      uniforms.uBoneQ.value[b].set(_q.x, _q.y, _q.z, _q.w);
      _v.set(a[o + 4] - vx, a[o + 5], a[o + 6] - vz).applyQuaternion(_qi);
      uniforms.uBoneT.value[b].set(_v.x, _v.y, _v.z, a[o + 7]);
    }
  }
  function update(dt, s = {}) {
    dt = Math.min(Math.max(dt || 0.016, 0.0001), 0.1); clock += dt;
    th = group.rotation.y;
    if (act) { actT += dt; if (actT >= (DUR[act] || 1)) act = null; }
    const wantSit = (s.seated || s.seat || act === 'board') && act !== 'alight' ? 1 : 0;
    sitK = damp(sitK, wantSit, 6, dt);
    if (sitK > 0.02 || wantSit) {
      rig.x = vx; rig.z = vz; rig.yaw = th; rig.gait = 0; rig.run = 0;
      seatedPose(s, dt);
    } else {
      const speed = Math.abs(s.speed || 0);
      vx += Math.sin(th) * speed * dt; vz += Math.cos(th) * speed * dt;
      rig.update(dt, vx, vz, th, ground);
      if (act === 'wave' || act === 'door' || act === 'handshake') {
        /* chest joint from the solved pose */
        const o = BONE.CHEST * 8, a = rig.pose;
        _q.set(a[o], a[o + 1], a[o + 2], a[o + 3]);
        _chest.copy(BIND[0][BONE.CHEST]).applyQuaternion(_q)
          .add(_v.set(a[o + 4], a[o + 5], a[o + 6]));
        armAct(act, actT / (DUR[act] || 1));
      }
    }
    upload();
  }
  update(0.016, {});
  return {
    group, height: 1.75, side: 0.95, afoot: true, motion: null, hold: null, status: 'slop-ny-coded',
    update,
    play(name) { if (!DUR[name]) return 0; act = name; actT = 0; return DUR[name]; },
    dur(name) { return DUR[name] || 0; },
    eye(v) {
      const o = BONE.HEAD * 8, a = rig.pose;
      _q.set(a[o], a[o + 1], a[o + 2], a[o + 3]);
      v.copy(BIND[0][BONE.HEAD]).applyQuaternion(_q).add(_v.set(a[o + 4], a[o + 5], a[o + 6]));
      v.sub(_w.set(vx, 0, vz)).applyQuaternion(qY(-th));
      return group.localToWorld(v);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
