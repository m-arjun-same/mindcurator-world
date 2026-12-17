/* Pure guided-journey logic, shared by js/tour.js and qa/tour.test.mjs.
   The order is the studio process order, matching SITE.STOPS in js/city.js:
   every building visited one by one, in procedure.
   Strict gates per step (Jai, 2026-12-14): arriving is not enough. The
   visitor must (1) go to the building, (2) go INTO it, (3) speak with its
   manager — only then does the step complete and the next building open.
   Free roam stays free; it just does not advance the journey out of order. */
export const TOUR_STEPS = [
  { id: 'studio', name: 'Studio', task: 'Start here — meet the studio and see how a website gets made.' },
  { id: 'understand', name: 'Understand', task: 'First conversation: tell us about your business and what the site must do.' },
  { id: 'free-sample', name: 'Free Sample', task: 'See a free sample of your site before you commit to anything.' },
  { id: 'quote', name: 'Quote', task: 'Get the written quote and agreement — everything in writing.' },
  { id: 'papers', name: 'Papers', task: 'Read the four documents that protect both sides.' },
  { id: 'build', name: 'Build', task: 'Watch your site being built, mobile-first.' },
  { id: 'approval', name: 'Approval', task: 'Review the build and ask for your revision rounds.' },
  { id: 'showroom', name: 'Showroom', task: 'Browse live websites the studio has shipped.' },
  { id: 'packages', name: 'Packages', task: 'Compare the three package sizes and the care plan.' },
  { id: 'go-live', name: 'Go-Live', task: 'Invoice settled, site launched — launch day.' },
  { id: 'handover', name: 'Handover', task: 'The site, files and access are handed over. It is yours.' },
  { id: 'after-care', name: 'After-Care', task: 'Optional after-care, only if you want it.' },
  { id: 'contact', name: 'Contact', task: 'Finish here — talk to the studio and start your project.' },
];
/* the three gates of one step, in order */
export const STAGES = ['go', 'enter', 'speak'];
export const cleanDone = (done) => {
  const ids = new Set(TOUR_STEPS.map((s) => s.id));
  const out = [];
  for (const id of Array.isArray(done) ? done : []) if (ids.has(id) && !out.includes(id)) out.push(id);
  /* progress is a prefix of the journey: anything past a gap does not count yet */
  const prefix = [];
  for (const s of TOUR_STEPS) { if (!out.includes(s.id)) break; prefix.push(s.id); }
  return prefix;
};
/* saved progress: { done: [...], stage }. The v196 save was a bare done
   array (arrival completed a step); it migrates with its done kept and the
   current step back at its first gate, so every step from here is strict. */
export function cleanState(raw) {
  if (Array.isArray(raw)) return { done: cleanDone(raw), stage: 'go' };
  const done = cleanDone(raw && raw.done);
  const stage = raw && STAGES.includes(raw.stage) ? raw.stage : 'go';
  const out = { done, stage: done.length >= TOUR_STEPS.length ? 'go' : stage };
  /* a manager explanation in progress, kept across reloads so it can always
     be finished or skipped; only valid at the speak gate of its own step */
  const t = raw && raw.talk, cur = done.length < TOUR_STEPS.length ? TOUR_STEPS[done.length] : null;
  if (out.stage === 'speak' && cur && t && t.id === cur.id && Number.isFinite(t.startedAt)) {
    out.talk = { id: t.id, startedAt: t.startedAt,
      cap: Math.min(120, Math.max(8, +t.cap || talkCap(t.id))),
      parts: Math.min(4, Math.max(1, Math.round(+t.parts || 4))) };
  }
  return out;
}
/* journey-mode manager talk is short by design (Jai, 2026-12-15: Step 1 took
   too long): Studio about 28 s, every other building about 38 s, hard-capped
   by the objective card even if voice, brain or the manager's path stalls */
export const talkCap = () => 25;
export function startTalk(state, id, now, parts, capOverride) {
  const s = cleanState(state), cur = currentStep(s);
  if (!cur || cur.id !== id || s.stage !== 'speak') return { state: s, started: false };
  if (s.talk && s.talk.id === id) return { state: s, started: true };
  return { state: { done: s.done, stage: 'speak',
    talk: { id, startedAt: now, cap: capOverride ? Math.min(120, Math.max(8, capOverride)) : talkCap(id), parts: Math.min(4, Math.max(1, Math.round(parts || 4))) } },
    started: true };
}
export function talkStatus(state, now) {
  const s = cleanState(state); if (!s.talk) return null;
  const elapsed = Math.max(0, (now - s.talk.startedAt) / 1000);
  const part = Math.min(s.talk.parts, 1 + Math.floor(elapsed / s.talk.cap * s.talk.parts));
  return { id: s.talk.id, elapsed, cap: s.talk.cap, parts: s.talk.parts, part,
    remaining: Math.max(0, Math.ceil(s.talk.cap - elapsed)), done: elapsed >= s.talk.cap };
}
/* finish/skip a started explanation, or let its cap finish it. A greeting
   alone (no started talk) completes nothing. Advances exactly once: the
   talk record is cleared with the step. */
export function finishTalk(state, id, now, force) {
  const s = cleanState(state), st = talkStatus(s, now);
  if (!st || st.id !== id || (!force && !st.done))
    return { state: s, advanced: false, stageChanged: false, complete: isComplete(s) };
  return gate(s, 'speak', id);
}
export const currentStep = (state) => {
  const d = cleanState(state).done;
  return d.length >= TOUR_STEPS.length ? null : TOUR_STEPS[d.length];
};
export const currentIndex = (state) => {
  const d = cleanState(state).done;
  return d.length >= TOUR_STEPS.length ? -1 : d.length;
};
export const isComplete = (state) => cleanState(state).done.length >= TOUR_STEPS.length;
/* one gate event for one building: 'reach' (arrived at it), 'enter' (went
   inside it), 'speak' (spoke with its manager, interaction completed).
   Only the current step's next gate opens; anything else — arriving,
   entering or speaking anywhere else, or speaking before entering —
   changes nothing. Entering implies reaching, so a teleport straight
   inside still passes gates 1 and 2 in order. */
export function gate(state, kind, id) {
  const s = cleanState(state), cur = currentStep(s);
  const no = { state: s, advanced: false, stageChanged: false, complete: !cur };
  if (!cur || cur.id !== id) return no;
  if (kind === 'reach') {
    if (s.stage !== 'go') return no;
    return { state: { done: s.done, stage: 'enter' }, advanced: false, stageChanged: true, complete: false };
  }
  if (kind === 'enter') {
    if (s.stage === 'speak') return no;
    return { state: { done: s.done, stage: 'speak' }, advanced: false, stageChanged: true, complete: false };
  }
  if (kind === 'speak') {
    if (s.stage !== 'speak') return no;   /* must be inside first */
    const done = s.done.concat(id);
    return { state: { done, stage: 'go' }, advanced: true, stageChanged: true,
      complete: done.length >= TOUR_STEPS.length };
  }
  return no;
}

/* ---- Auto Tour (Client only): pure phase machine. Manual is the default;
   auto is never persisted, so a reload always resumes in Manual.
   Proper procedure per building (Jai, 2026-12-16): get the car, drive on
   the roads to its parking bay, park, get out, enter, speak with the
   manager, exit, walk back to the car, drive to the next building. ---- */
export const AUTO_PHASES = ['getcar', 'drive', 'park', 'enter', 'manager', 'speak', 'exit', 'return', 'done'];
export const createAuto = () => ({ on: false, phase: 'getcar', stepId: null, stuck: 0, recoveries: 0 });
export function autoEvent(auto, ev) {
  const a = { ...createAuto(), ...(auto || {}) };
  if (ev === 'start') return { ...a, on: true, phase: 'getcar', stuck: 0, recoveries: 0 };
  if (ev === 'cancel' || ev === 'manual-input' || ev === 'reload') return { ...a, on: false, phase: 'getcar', stuck: 0 };
  if (!a.on) return a;
  if (ev === 'in-car') return { ...a, phase: 'drive', stuck: 0 };
  if (ev === 'at-parking') return { ...a, phase: 'park' };
  if (ev === 'parked') return { ...a, phase: 'enter', stuck: 0 };
  if (ev === 'inside') return { ...a, phase: 'manager' };
  if (ev === 'at-manager') return { ...a, phase: 'speak' };
  if (ev === 'step-done') return { ...a, phase: 'exit', stuck: 0 };
  if (ev === 'exited') return a.stepId === 'contact'
    ? { ...a, on: false, phase: 'done', stuck: 0 }
    : { ...a, phase: 'return', stuck: 0 };
  if (ev === 'stuck') return { ...a, stuck: a.stuck + 1, recoveries: a.recoveries + 1 };
  if (ev === 'moving') return { ...a, stuck: 0 };
  return a;
}
/* Auto resume (Jai bug: Auto -> Manual, finish work manually, Auto again
   drove back and repeated the same building). Auto must start from the
   saved journey step + sub-gate and where the client actually is:
   completed sub-gates never repeat. ctx: {insideId, atId, inCar,
   carAtBayId} — inside a building, at a building on foot, seated, car
   parked at a bay. Manual gate/talk completion saves state at once
   (js/tour.js), so this also holds after reload. */
export function autoResume(state,ctx){
  const s=cleanState(state),cur=currentStep(s);
  if(!cur)return{phase:'done'};
  const c=ctx||{};
  if(c.insideId&&s.done.includes(c.insideId))
    return{phase:'exit',exitStepId:c.insideId};      /* manager done: exit -> car -> next */
  if(c.insideId===cur.id)
    return{phase:s.talk?'speak':'manager'};          /* already inside: no drive/park/enter */
  if(s.stage==='speak'&&s.talk)return{phase:'speak'}; /* talk running: let it finish */
  if(c.atId===cur.id&&!c.inCar)return{phase:'enter'}; /* at the door on foot: walk in */
  if(c.inCar)return{phase:'drive'};                   /* seated (at its bay: just park) */
  const prev=s.done[s.done.length-1];
  if(prev&&c.atId===prev)return{phase:'return'};      /* outside finished building: to car */
  return{phase:'getcar'};
}
/* ---- v216 Auto Tour controllers (pure, simulated in qa/tour.test.mjs).
   Root causes of "all bad" in v212: invented radial door points (walked at
   walls), 2.2 m waypoint acceptance (cut corners through doors), full-speed
   walking with no slowing, raw 8 m route points with saturated steering at
   11 m/s through turns, parking accepted 1.6 m out at any heading then
   hard-stopped, camera yaw snapped/frame-dependent, and visible teleports
   on every timeout. Below: audited real door/manager paths, precise slowing
   walk, smoothed route with curvature speed profile + rate-limited pedals
   and steering, heading-aligned parking. ---- */
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const easeAngle=(cur,want,k,dt)=>cur+angDiff(want,cur)*(1-Math.exp(-k*dt));

/* Audited walking path per building in its own local metres (the landmark
   group's metres; Studio's are offset from its centre at z=-98): street ->
   real door -> manager stand point. Sources: js/lm/*.js door constants and
   js/npc/at/*.js manager posts. Tags: 'slow' (stairs), 'lift1'/'lift0'
   (board the lift here, ride to that floor). Approval's manager is up in
   the viewing room, reached by the right-leg lift; Understand's door is up
   the deck stair. */
export const AUTO_PATHS={
  'studio':[[3,23],[3,19.6],[3,15],[3,12.6],[3,11.3]],
  'understand':[[1.4,11.8,'slow'],[1.4,8.8,'slow'],[1.4,6.2,'slow'],[1.4,3.4],[0.5,0.8],[-0.2,-0.3],[-0.2,-1.65],[-0.2,-2.7],[0,-3.2]],
  'free-sample':[[-0.65,2.4],[-0.65,0.7],[-0.65,-0.5],[-0.5,-1.5],[-0.4,-2.2]],
  'quote':[[0,6.2],[0,4.2],[0,3.1],[-1,2.3],[-1.2,1.2]],
  'papers':[[-0.58,3.4],[-0.58,1.3],[-0.58,0.1],[-0.45,-0.8],[-0.3,-1.35]],
  'build':[[-1.39,6.8],[-1.39,4.7],[-1.39,3.3],[-1.39,2.4],[-1.5,1.4]],
  'approval':[[9.25,13],[9.25,7],[9.25,4.3],[9.25,1.6],[9.7,-1],[10.2,-2.4,'lift1'],[9.8,-0.8],[8.8,1.2],[8.8,2.4],[-4.2,2.45]],
  'showroom':[[-11.6,7.2],[-11.6,4.7],[-11.6,3.4],[-10.6,2.9]],
  'packages':[[13,14.5],[17.2,3],[18.2,-5],[18.2,-10.5],[15.7,-10.5],[14.7,-10.3],[14.7,-9.2]],
  'go-live':[[0,30.5],[0,26.8],[0,24.2],[1.2,23],[2.2,22.4]],
  'handover':[[7,12.5],[13,11],[15.4,9.8],[15.4,6.7],[15.4,4.3],[14.7,3.3],[13.9,3.1]],
  'after-care':[[-2.3,12.8],[-2.3,9.8],[-2.3,8.3],[-2.3,5.1]],
  'contact':[[-0.9,6.4],[-0.9,3.7],[-0.9,2.3],[-0.9,0.7]],
};
/* local path -> world points, using the landmark transform of
   js/landmarks.js (position, rot, grow) */
export function autoPathWorld(stop){
  const path=AUTO_PATHS[stop.id]||[];
  if(!stop.lm) return path.map(([x,z,tag])=>({x,z:z-98,tag}));
  const c=Math.cos(stop.lm.rot),sn=Math.sin(stop.lm.rot),g=stop.grow||1;
  return path.map(([x,z,tag])=>({x:stop.lm.x+(x*c+z*sn)*g,z:stop.lm.z+(-x*sn+z*c)*g,tag}));
}
/* walking step towards one waypoint: precise acceptance at doors/final,
   speed eases down as he arrives instead of charging and orbiting */
export function walkStep(pos,target,final){
  const dx=target.x-pos.x,dz=target.z-pos.z,dist=Math.hypot(dx,dz);
  const done=dist<(final?0.22:0.38);
  /* brisk walk (not a run): up to about 2.55 m/s in the clear, easing to a
     careful pace at doors and the manager. factor is speed / 1.75 m/s. */
  const speed=done?0:final?clamp(0.55+dist*0.95,0.65,2.35):clamp(1.05+dist*0.72,1.3,2.55);
  return {dir:dist>1e-6?{x:dx/dist,z:dz/dist}:{x:0,z:0},factor:speed/1.75,speed,dist,done};
}

/* the road route from where the car is to a stop (moved here from
   js/drive.js so the exact route is simulated in tests): down the street
   in the left lane, clockwise round the island, out along the stop's
   street to its bay */
const ARMS={S:{u:[0,1],a:0},W:{u:[-1,0],a:Math.PI/2},N:{u:[0,-1],a:Math.PI},E:{u:[1,0],a:Math.PI*1.5}};
const RING=(12+23)/2+2.2,LANE=3.25;
const lanePt=(arm,along,off)=>{const u=ARMS[arm].u;return{x:u[0]*along+u[1]*off,z:u[1]*along-u[0]*off};};
const ringPt=(a)=>({x:-RING*Math.sin(a),z:RING*Math.cos(a)});
const laneOff=(arm)=>(arm==='N'?1.3:LANE);
/* final approach: line up on the bay's own heading well before it, so he
   rolls in straight and aligned instead of arriving diagonally */
function finishRoute(P,stop,x,z){
  const fx=Math.sin(stop.th),fz=Math.cos(stop.th);
  const pre={x:stop.x-fx*16,z:stop.z-fz*16};
  if(Math.hypot(x-pre.x,z-pre.z)>18)P.push(pre,{x:stop.x-fx*7,z:stop.z-fz*7});
  P.push({x:stop.x,z:stop.z});
  return P;
}
export function autoRoute(stop,x,z,th){
  /* No U-turn arc in the route: its 4.2 m radius is tighter than the
     car's turning circle and crossed the far kerb. The driver K-turns
     (createDriver planExit) when the route leaves back down the street. */
  const P=[{x,z}],r=Math.hypot(x,z);let a0;
  if(r>26){
    const arm=Math.abs(x)>Math.abs(z)?(x>0?'E':'W'):(z>0?'S':'N'),u=ARMS[arm].u,
      along=x*u[0]+z*u[1],side=x*u[1]-z*u[0];
    const outbound=Math.atan2(u[0],u[1]);
    if(arm===stop.arm&&along<stop.along-4&&(side>-0.5||arm==='N'||
      (th!=null&&Math.abs(angDiff(th,outbound))<1.25))){ /* already facing out: keep going, merge to the lane */
      for(let d=along+6;d<stop.along-20;d+=8)P.push(lanePt(arm,d,laneOff(arm)));
      return finishRoute(P,stop,x,z);
    }
    const off=laneOff(arm);
    for(let d=along-6;d>31;d-=8)P.push(lanePt(arm,d,-off));
    a0=ARMS[arm].a+Math.asin(off/RING)+0.12;
  }else a0=Math.atan2(-x,z)+0.25;
  const off=laneOff(stop.arm);let a1=ARMS[stop.arm].a-Math.asin(off/RING)-0.12;
  while(a1<a0+0.2)a1+=Math.PI*2;
  const n=Math.max(2,Math.round((a1-a0)/0.2));
  for(let i=0;i<=n;i++)P.push(ringPt(a0+(a1-a0)*i/n));
  for(let d=31;d<stop.along-20;d+=8)P.push(lanePt(stop.arm,d,off));
  return finishRoute(P,stop,x,z);
}
/* smooth the raw route (Catmull-Rom, resampled every ~1.6 m) and give every
   point a speed limit from its curvature, with braking/acceleration
   passes so the car slows BEFORE a turn and before the bay */
export function smoothRoute(raw){
  const pts=[];
  const P=[raw[0],...raw,raw[raw.length-1]];
  for(let i=1;i<P.length-2;i++){
    const p0=P[i-1],p1=P[i],p2=P[i+1],p3=P[i+2];
    const seg=Math.hypot(p2.x-p1.x,p2.z-p1.z),n=Math.max(1,Math.round(seg/1.6));
    for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;
      pts.push({x:0.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
                z:0.5*((2*p1.z)+(-p0.z+p2.z)*t+(2*p0.z-5*p1.z+4*p2.z-p3.z)*t2+(-p0.z+3*p1.z-3*p2.z+p3.z)*t3)});}
  }
  pts.push({...raw[raw.length-1]});
  let s=0;
  for(let i=0;i<pts.length;i++){
    if(i)s+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);
    pts[i].s=s;
  }
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-2)],b=pts[Math.min(pts.length-1,i+2)];
    const h1=Math.atan2(pts[i].x-a.x,pts[i].z-a.z),h2=Math.atan2(b.x-pts[i].x,b.z-pts[i].z);
    const ds=Math.max(1.6,b.s-a.s),k=Math.abs(angDiff(h2,h1))/ds;
    pts[i].vlim=clamp(Math.sqrt(1.6/Math.max(k,0.004)),2.1,8.33); /* 30 km/h cap; tight U-turn arcs crawl */
  }
  pts[pts.length-1].vlim=0;pts[0].vlim=Math.min(pts[0].vlim,3.4);
  for(let i=pts.length-2;i>=0;i--){ /* brake in time */
    const ds=pts[i+1].s-pts[i].s;
    pts[i].vlim=Math.min(pts[i].vlim,Math.sqrt(pts[i+1].vlim**2+2*2.0*ds));
  }
  for(let i=1;i<pts.length;i++){ /* pull away gently */
    const ds=pts[i].s-pts[i-1].s;
    pts[i].vlim=Math.min(pts[i].vlim,Math.sqrt(pts[i-1].vlim**2+2*2.2*ds));
  }
  return {pts,length:s};
}
export const parkReady=(car,bay)=>
  Math.hypot(car.x-bay.x,car.z-bay.z)<0.6&&
  Math.abs(angDiff(car.th,bay.th))<0.13&&Math.abs(car.v||0)<0.35;
/* stateful driver: pure pursuit on the smoothed route, curvature speed,
   rate-limited steering and pedals, aligned creep into the bay.
   v218 (Jai screenshot: nose to the kerb, Auto unable to reverse out;
   turning not coming): the old stuck recovery reversed for 0.9 s on a
   weak brake, then recreated the same forward route and drove into the
   kerb again, forever. Steering was also capped twice (normalised cap
   in here AND the wheel-angle limit in drive.js), leaving ~7 degrees of
   wheel at speed. Now: full steering lock at low speed/reverse, one
   cap only, shorter lookahead so corners are followed not cut, and a
   real exit manoeuvre — if the car starts nose-in to the kerb or facing
   the wrong way at a bay, it reverses straight out into the road, then
   reverses in an arc (multi-point K-turn if needed) until the nose
   points along the exit heading, brakes, and only then drives forward.
   recover() runs the same manoeuvre when forward progress is blocked. */
export function createDriver(raw,bay,opts){
  let {pts,length}=smoothRoute(raw);
  let i=0;const prev={steer:0,gas:0,brake:0};
  const rate=(cur,want,maxStep)=>cur+clamp(want-cur,-maxStep,maxStep);
  const bays=(opts&&opts.bays)||[];
  /* exit manoeuvre state */
  let mode='',segFrom=null,segDist=0,segT=0,turnSign=1,exitTh=null,kerbTh=null,checked=false,escalate=0,nextMode='';
  const segLen=(car)=>segFrom?Math.max(segDist,Math.hypot(car.x-segFrom.x,car.z-segFrom.z)):0;
  const startSeg=(car)=>{segFrom={x:car.x,z:car.z};segDist=0;segT=0;};
  function planExit(car,force){
    /* Desired nose heading = direction the route travels ~20 m ahead
       (outbound lane, inbound lane, or south out of the Studio
       forecourt). Kerb direction from the nearest bay, for choosing
       reverse-straight first and K-turn swing direction. */
    let near=null,nd=1e9;
    for(const b of bays){const d=Math.hypot(car.x-b.x,car.z-b.z);if(d<nd){nd=d;near=b;}}
    kerbTh=near&&nd<14?(near.id==='studio'?Math.PI:near.th+Math.PI/2):null;
    let j=i;while(j<pts.length-1&&pts[j].s-pts[i].s<20)j++;
    exitTh=Math.atan2(pts[j].x-pts[Math.max(0,j-4)].x,pts[j].z-pts[Math.max(0,j-4)].z);
    const alpha=angDiff(exitTh,car.th);
    if(!force&&Math.abs(alpha)<1.0)return false; /* already facing the route */
    turnSign=Math.sign(alpha)||1;
    if(force&&Math.abs(alpha)<0.6){turnSign=escalate%2?-1:1;exitTh=car.th+turnSign*0.85;}
    const fwdKerb=kerbTh==null?0:Math.cos(angDiff(car.th,kerbTh));
    if(fwdKerb>0.45)mode='rev-straight';
    else if(Math.abs(alpha)>2.35&&kerbTh!=null){
      /* facing opposite the route (parked outbound, route inbound, or
         wrong-way at a bay): multi-point K-turn, forward swing towards
         the road centre first. The old forward U-turn arc (r=4.2 m) is
         tighter than the car's turning circle and crossed the kerb. */
      turnSign=Math.sign(angDiff(kerbTh+Math.PI,car.th))||1;
      mode='fwd-arc';
    }else mode='rev-arc'; /* nose to kerb: reverse out first (above) */
    startSeg(car);nextMode='';
    return true;
  }
  function maneuver(car,dt){
    const v=car.v||0,alpha=angDiff(exitTh,car.th);
    const narrow=car.z<-26&&Math.abs(car.x)<6; /* Studio forecourt */
    const arcMax=(narrow?3.4:7.0)+escalate*0.8; /* ~90deg swing across the road */
    segDist+=Math.abs(v)*dt;segT+=dt;
    let steer=0,gas=0,brake=0,targetSpeed=0;
    if(mode==='brake'){
      /* brake pedal reverses once stopped/slow: stop a reversing car
         with the gas pedal, a forward car with the brake */
      if(v<-0.15)gas=0.65;else if(v>0.15)brake=0.75;
      targetSpeed=0;steer=prev.steer*0.8;
      if(Math.abs(v)<0.15){const nx=nextMode;mode=nx;startSeg(car);nextMode='';
        if(!nx){/* route was planned from old heading/position: replan
           from here, then re-check exit (may start a K-turn) */
          const r=smoothRoute(autoRoute(bay,car.x,car.z,car.th));
          pts=r.pts;length=r.length;i=0;planExit(car,false);}}
    }else if(mode==='rev-straight'){
      targetSpeed=-1.7;steer=0;
      if(v>-1.7)brake=0.42;else if(v<-2.0)gas=0.35;
      if(segLen(car)>=(narrow?3.0:3.8)||segT>8){mode='rev-arc';startSeg(car);}
    }else if(mode==='rev-arc'||mode==='fwd-arc'){
      const rev=mode==='rev-arc';
      /* reverse: steering opposite the wanted nose rotation (bicycle
         model yaw flips with v); forward: steering with it. Full lock. */
      const want=Math.abs(alpha)>2.4?turnSign*2.6:alpha;
      steer=clamp((rev?-1:1)*want*1.5,-0.97,0.97);
      if(Math.abs(steer)<0.55)steer=0.55*(rev?-turnSign:turnSign);
      targetSpeed=rev?-1.8:1.9;
      if(rev){if(v>-1.8)brake=0.45;else if(v<-2.1)gas=0.35;}
      else{if(v<1.9)gas=0.4;else if(v>2.2)brake=0.4;}
      if(Math.abs(alpha)<0.68&&segLen(car)>2.2){mode='brake';nextMode='';}
      else if(segLen(car)>=arcMax||segT>12){mode='brake';nextMode=rev?'fwd-arc':'rev-arc';}
    }
    prev.steer=rate(prev.steer,steer,3.2*dt);
    prev.gas=rate(prev.gas,gas,2.6*dt);
    prev.brake=rate(prev.brake,brake,3.6*dt);
    const lim=0.66/(1+Math.abs(v)*0.075);
    return {steer:prev.steer,gas:prev.gas,brake:prev.brake,targetSpeed,
      remaining:Math.max(0,length-pts[i].s),distEnd:Math.hypot(car.x-bay.x,car.z-bay.z),
      headErr:angDiff(car.th,bay.th),parked:false,mode:mode||'exit',
      reversing:v<-0.15,wheel:prev.steer*lim};
  }
  return {
    length,
    get mode(){return mode;},
    /* forward progress blocked: brake, reverse out in an arc (K-turn if
       needed), then rejoin the same route — never recreate it blindly */
    recover(car){escalate++;if(!mode)planExit(car,true);
      else{turnSign=-turnSign;mode='brake';nextMode='rev-arc';}
      return mode;},
    update(car,dt){
      while(i<pts.length-2){
        const d0=(car.x-pts[i].x)**2+(car.z-pts[i].z)**2,
              d1=(car.x-pts[i+1].x)**2+(car.z-pts[i+1].z)**2;
        if(d1<d0&&d1<225)i++;else break; /* never skip ahead to a far segment */
      }
      if(parkReady(car,bay))return{steer:prev.steer,gas:0,brake:0.6,targetSpeed:0,remaining:0,
        distEnd:Math.hypot(car.x-bay.x,car.z-bay.z),headErr:angDiff(car.th,bay.th),
        parked:true,mode:'parked',reversing:false,wheel:0};
      if(!checked){checked=true;if(Math.abs(car.v||0)<1.2)planExit(car,false);}
      if(mode)return maneuver(car,dt);
      const here=pts[i],remaining=Math.max(0,length-here.s);
      const distEnd=Math.hypot(car.x-bay.x,car.z-bay.z);
      const headErr=angDiff(car.th,bay.th);
      const v=car.v||0;
      /* overshot the bay: creep back in reverse, steering to align */
      const fx=Math.sin(bay.th),fz=Math.cos(bay.th);
      const along=(car.x-bay.x)*fx+(car.z-bay.z)*fz;
      let steer,gas=0,brake=0,targetSpeed;
      if(along>0.55&&distEnd>0.6&&distEnd<6&&Math.abs(v)<0.6){
        targetSpeed=-0.9;
        steer=clamp(headErr*1.8,-0.85,0.85);
        brake=v>-0.9?0.3:0; /* brake pedal = reverse once stopped */
        if(v<-1.1)gas=0.3;
      }else{
        /* shorter lookahead: follow the corner arc, do not chord across it */
        const Ld=clamp(2.8+Math.abs(v)*0.62,3.2,8.4);
        let j=i;while(j<pts.length-1&&pts[j].s-here.s<Ld)j++;
        let tx=pts[j].x,tz=pts[j].z;
        if(remaining<7){ /* final: aim through the bay so the nose aligns,
             converging on the bay itself as he gets close */
          const ahead=clamp(distEnd*0.9,0,3.2);
          tx=bay.x+fx*ahead;tz=bay.z+fz*ahead;
        }
        const dx=tx-car.x,dz=tz-car.z,dist=Math.hypot(dx,dz)||1;
        const alpha=angDiff(Math.atan2(dx,dz),car.th);
        const delta=Math.atan2(2*2.86*Math.sin(alpha),Math.max(dist,remaining<7?1.2:2.0));
        const lim=0.66/(1+Math.abs(v)*0.075); /* same limit drive.js applies */
        /* one cap only (the wheel-angle limit): full lock is available at
           parking/reverse speed, easing naturally with speed; plus a
           lateral-acceleration cap so a turn at 30 km/h stays smooth */
        steer=clamp(delta/lim+(remaining<7?-headErr*1.1:0),-1,1);
        const latCap=Math.atan(2.86*2.15/Math.max(v*v,1))/lim;
        steer=clamp(steer,-Math.min(1,latCap),Math.min(1,latCap));
        targetSpeed=here.vlim;
        /* look ahead: never carry speed the next points forbid */
        for(let k=i;k<Math.min(pts.length,i+14);k++)
          targetSpeed=Math.min(targetSpeed,Math.sqrt(pts[k].vlim**2+2*2.0*Math.max(0,pts[k].s-here.s)));
        if(remaining<7)targetSpeed=Math.min(targetSpeed,Math.max(0.75,distEnd*0.65));
        /* heading far off the route (missed turn): slow right down and
           steer back, never carry 30 km/h across the road */
        targetSpeed=Math.min(targetSpeed,clamp(8.33-Math.abs(alpha)*7.5,2.3,8.33));
        if(distEnd<0.42)targetSpeed=0;
        const err=targetSpeed-v;
        if(err>0.12)gas=clamp(err*0.34,0,0.82);
        else if(err<-0.2)brake=clamp(-err*0.38,0,0.82);
        if(targetSpeed===0&&v>0.25)brake=0.6;
      }
      prev.steer=rate(prev.steer,steer,2.4*dt);
      prev.gas=rate(prev.gas,gas,2.4*dt);
      prev.brake=rate(prev.brake,brake,3.4*dt);
      const lim=0.66/(1+Math.abs(v)*0.075);
      return {steer:prev.steer,gas:prev.gas,brake:prev.brake,
        targetSpeed,remaining,distEnd,headErr,parked:parkReady(car,bay),
        mode:along>0.55&&distEnd<6?'reverse':'drive',reversing:v<-0.15,
        wheel:prev.steer*lim};
    },
  };
}
export const AUTO_TALK_CAP = 95;   /* Auto manager tour: greet + 3 stops, timer-owned cap */

/* Clear manager explanation for every building, used in Manual and Auto.
   Four parts in the same order: welcome/what this place is, what we do
   here, the benefit to the client, and what happens next. Simple English,
   short sentences, one idea per subtitle. */
export const MANAGER_TALK = {
  studio: [
    'Welcome to Mind Curator Studio. This is our main studio building.',
    'Here, we design and build custom websites for businesses.',
    'You can see real websites we have made, so you can judge our work.',
    'Next, we go to Understand, where we first learn about your business.'],
  understand: [
    'Welcome to Understand. This is the first step of your project.',
    'Here, we listen to you and learn about your business and customers.',
    'This helps us build the right website, not just a beautiful website.',
    'Next, we go to Free Sample, where you see a first homepage.'],
  'free-sample': [
    'Welcome to Free Sample. Here, you see a sample homepage first.',
    'We make this sample before you pay anything for the full website.',
    'You can check the design and decide calmly, without pressure.',
    'Next, we go to Quote, where the price and work are written clearly.'],
  quote: [
    'Welcome to Quote. This is where we discuss the price clearly.',
    'Here, we write the full work, the price, and the agreement on paper.',
    'You know everything before the work starts, so there are no surprises.',
    'Next, we go to Papers, where we explain the four documents.'],
  papers: [
    'Welcome to Papers. This building explains the four project documents.',
    'They cover the brief, the agreement, the invoice, and the final transfer.',
    'These papers protect you and the studio, and everything stays clear.',
    'Next, we go to Build, where we start making your website.'],
  build: [
    'Welcome to Build. This is where we make your website.',
    'We build it mobile-first, so it works well on phones and computers.',
    'Your customers can read, enquire, book, and contact you easily.',
    'Next, we go to Approval, where you review the finished website.'],
  approval: [
    'Welcome to Approval. Here, you check the website before it goes live.',
    'You tell us what to change, and we complete your revision rounds.',
    'The website goes live only after you are happy and approve it.',
    'Next, we go to Showroom, where you can see more live websites.'],
  showroom: [
    'Welcome to Showroom. Here, you can see websites we have already made.',
    'Each website is custom-made for a different business and different customers.',
    'You can open real websites and check the quality yourself.',
    'Next, we go to Packages, where you compare the three choices.'],
  packages: [
    'Welcome to Packages. Here, you compare Basic, Advance, and Premium.',
    'Basic is simple, Advance adds forms, and Premium adds interactive features.',
    'You can choose only what your business needs, without paying for extra.',
    'Next, we go to Go-Live, where your approved website is launched.'],
  'go-live': [
    'Welcome to Go-Live. This is where your website becomes public.',
    'Here, the final payment is completed and the domain is connected.',
    'Your customers can then open your website from anywhere.',
    'Next, we go to Handover, where everything becomes fully yours.'],
  handover: [
    'Welcome to Handover. Here, we give you full control of your website.',
    'You receive the files, the access, and the domain in your name.',
    'You also get seven days of support after the handover.',
    'Next, we go to After-Care, where we explain optional long-term support.'],
  'after-care': [
    'Welcome to After-Care. This support is optional after your website launches.',
    'We can help with edits, maintenance, hosting, domain, and basic SEO.',
    'Your website stays updated and working, without you managing everything alone.',
    'Next, we go to Contact, where you can start your project.'],
  contact: [
    'Welcome to Contact. This is the final step of the tour.',
    'Here, you can contact us on WhatsApp, email, or Instagram.',
    'We will first understand your business and make a free sample homepage.',
    'Thank you for visiting. When you are ready, please say hello.'],
};
export const managerTalk = (id) => (MANAGER_TALK[id] || []).slice();

/* Auto manager tour (Jai: managers must give a proper tour, showing
   screens, not stand and talk). Three real stops per building — main
   screen/display, work/feature area, benefit/next-step point — using
   each building's audited manager paths (js/npc/at/*.js cfg.stops).
   client: where the client stands at that stop (building local metres,
   beside the manager, facing the screen). Lines are spoken sentence by
   sentence as subtitles while the manager points at the screen. */
export const MANAGER_TOUR = {
  studio: [
    { title: 'Live work screen', client: [2.6, -5.4], line: 'Look at this screen. These are real websites we have designed and built.' },
    { title: 'Packages screen', client: [11.2, -3.2], line: 'This screen shows our packages. You choose only the work your business needs.' },
    { title: 'Contact screen', client: [12.2, 8.2], line: 'And here is how to reach us. Next, we go to Understand and learn about your business.' }],
  understand: [
    { title: 'Step screen', client: [2.4, -5.6], line: 'Look at this screen. Understand is the first step of your project.' },
    { title: 'Conversation sofas', client: [3.6, -3.9], line: 'Here we sit and listen. We learn about your business and your customers.' },
    { title: 'Ways to work', client: [3.8, -2.6], line: 'This helps us build the right website for you. Next, you will see a free sample homepage.' }],
  'free-sample': [
    { title: 'Sample screen', client: [-1.7, -1.2], line: 'Look at this screen. This is a sample homepage, made before you pay anything.' },
    { title: 'Free sample first', client: [-2.6, -1.6], line: 'You check the design first. You decide calmly, with no pressure.' },
    { title: 'Glass above', client: [-1.2, -1.4], line: 'If you like the sample, we go to Quote. There the price is written clearly.' }],
  quote: [
    { title: 'Step screen', client: [-0.2, -2.8], line: 'Look at this screen. Quote is where we discuss the price clearly.' },
    { title: 'Documents', client: [-2.4, -2.9], line: 'These documents write the full work and price. Everything is clear before work starts.' },
    { title: 'Quote table', client: [-2.2, -0.6], line: 'So there are no surprises later. Next, we go to Papers and explain the four documents.' }],
  papers: [
    { title: 'Document one', client: [-4.6, -1.0], line: 'Look at this document. It is the project brief, what we will build for you.' },
    { title: 'Document two', client: [-0.7, -1.0], line: 'This is the agreement. It protects you and the studio, in writing.' },
    { title: 'Document three', client: [3.7, -1.0], line: 'The invoice and transfer papers follow here. Next, we go to Build and start your website.' }],
  build: [
    { title: 'Build panel', client: [-0.7, -1.2], line: 'Look at this panel. We build mobile-first, so your site works on every phone.' },
    { title: 'Live site screen', client: [0.3, -1.8], line: 'This screen plays a live website we built. Your customers can enquire and contact you easily.' },
    { title: 'Cafe counter', client: [-0.4, -0.7], line: 'And this is our cafe counter. Next, we go to Approval, where you review the finished website.' }],
  approval: [
    { title: 'Step screen', client: [-6.0, 1.1], line: 'Look at this screen. Approval is where you check the website before it goes live.' },
    { title: 'Revision screen', client: [7.8, 1.2], line: 'You tell us what to change. We complete your revision rounds here.' },
    { title: 'Site waiting for yes', client: [7.7, 0.9], line: 'The website goes live only after your yes. Next, the Showroom has more live websites.' }],
  showroom: [
    { title: 'Tall screens', client: [-2.8, 1.5], line: 'Look at these tall screens. Each one is a website we have already made.' },
    { title: 'Framed sites', client: [-1.0, -0.2], line: 'Every website is custom-made for a different business. No two are the same.' },
    { title: 'Look-book table', client: [5.2, -0.1], line: 'You can open real websites and check quality yourself. Next, we compare Packages.' }],
  packages: [
    { title: 'Premium stele', client: [14.3, -10.7], line: 'Look at this screen. Premium is our biggest package, with interactive features.' },
    { title: 'Care plan stele', client: [10.4, -11.2], line: 'This one shows the care plan. Basic is simple, and Advance adds forms.' },
    { title: 'Live sites wall', client: [6.3, -8.9], line: 'Choose only what your business needs. Next, Go-Live launches your approved website.' }],
  'go-live': [
    { title: 'Launch stele', client: [5.8, 20.6], line: 'Look at this screen. Go-Live is where your website becomes public.' },
    { title: 'Invoice point', client: [-7.4, 19.3], line: 'Here the final payment is completed. The domain is connected in your name.' },
    { title: 'Domain point', client: [7.4, 19.3], line: 'Then customers can open your website from anywhere. Next, Handover makes it fully yours.' }],
  handover: [
    { title: 'Step screen', client: [15.6, 2.3], line: 'Look at this screen. Handover gives you full control of your website.' },
    { title: 'Handover note', client: [15.5, 2.2], line: 'You receive the files and access. The domain stays in your name.' },
    { title: 'Stair to hall', client: [14.5, 2.1], line: 'You also get seven days of support. Next, After-Care explains optional long-term help.' }],
  'after-care': [
    { title: 'Care plan stand', client: [-2.2, 1.2], line: 'Look at this stand. After-Care is optional support after launch.' },
    { title: 'Care details', client: [-0.4, 1.3], line: 'We help with edits and maintenance. Hosting, domain, and basic SEO are covered too.' },
    { title: 'Glasshouse benches', client: [-1.3, 2.6], line: 'Your website stays updated without you managing it alone. Next is Contact, to start.' }],
  contact: [
    { title: 'Contact plate one', client: [-1.9, 1.6], line: 'Look at this plate. You can contact us on WhatsApp, email, or Instagram.' },
    { title: 'Contact plate two', client: [0.1, 1.6], line: 'We first understand your business. Then we make a free sample homepage.' },
    { title: 'Reception desk', client: [-0.9, 1.4], line: 'Thank you for visiting all thirteen places. When you are ready, please say hello.' }],
};
export const managerTour = (id) => (MANAGER_TOUR[id] || []).map((s) => ({ ...s, client: s.client.slice() }));
