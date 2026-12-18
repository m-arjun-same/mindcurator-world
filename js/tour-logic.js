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
export const talkCap = () => 55;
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
export const AUTO_TALK_CAP = 120;   /* Auto manager tour: greet + 3 stops, timer-owned cap */

/* Manager explanations (Jai, 2026-12-18: not good — rewrite proper).
   Every building tells one connected story in the same three beats:
   Stop 1 screen: what this stage is + the problem it solves.
   Stop 2 work area/screen: exactly what the team does, the process
   steps, and what the client gives or approves.
   Stop 3 screen: the result and benefit, cost clarity where a real
   number exists (js/data.js), and the next building and why.
   Simple clear English, short sentences, no generic filler. The screen
   title + 3 bullets shown at each stop match the spoken sentences.
   Manual talk (MANAGER_TALK) is the same quality in four parts. */
export const MANAGER_TALK = {
  studio: [
    'Welcome to Mind Curator Studio, our web studio in Hyderabad. This building is the start of the road: here you see who we are before you trust us with your website.',
    'We make custom websites for businesses: landing pages, portfolio sites, business sites and interactive sites. Every project starts the same safe way, with a free sample homepage.',
    'On the screens here you can open real websites we have built and judge the quality yourself. Nothing is asked from you at this stage: no payment, no commitment.',
    'Next, we go to Understand. That is where we first learn about your business, because the design must fit your customers, not the other way round.'],
  understand: [
    'Welcome to Understand, the first real step of your project. Most bad websites fail here: they are built before anyone asks what the business actually needs.',
    'We sit with you and ask simple questions: what you sell, who your customers are, and what the website must make them do. You only talk; we take the notes and shape the plan.',
    'Because of this, your website is made for one business only: yours. The pages, the words and the buttons all point at your customers and your goal.',
    'Next, we go to Free Sample. There you will see a first homepage for your business, made from what we learn here, before any bill.'],
  'free-sample': [
    'Welcome to Free Sample. The problem this step solves is trust: you should not pay for a website you have never seen.',
    'From the Understand conversation, we design a sample homepage for your business. We build it only after your reply or your yes, never cold, and nothing is asked upfront.',
    'You receive the sample and look at it calmly on your own phone. If you do not love it, you simply stop, and it has cost you nothing.',
    'Next, we go to Quote. Only if you like the sample do we write the price and the agreement on paper.'],
  quote: [
    'Welcome to Quote. This step solves the oldest problem in website work: a price spoken today and changed tomorrow.',
    'Here the quote comes in writing, with the work listed clearly. Two documents belong to this step: the Project Brief and Proposal Acceptance, and the Sales Agreement.',
    'You read exactly what will be built and what it costs, then you accept it in writing. Nothing is left to memory, for you or for us.',
    'Next, we go to Papers. There we explain all four project documents, so you know what protects you at every stage.'],
  papers: [
    'Welcome to Papers. Four documents carry your whole project, and this building explains each one before you sign anything.',
    'Document one is the brief: what will be built, accepted by you. Document two is the agreement between you and the studio for the work.',
    'Document three is the invoice at Go-Live, itemised, fifty percent advance and fifty percent balance. Document four is the transfer at Handover, with files, access and your domain.',
    'Next, we go to Build. With the papers clear, the team starts making your website, phone first.'],
  build: [
    'Welcome to Build, where your website is actually made. The problem we solve here is simple: most of your customers will open your site on a phone, not a computer.',
    'So we build mobile-first and responsive, custom-made for your business, not copied from a template. You give us your text, photos and details, and we shape them into pages.',
    'The result opens fast and reads clearly on every screen. Your customers can read, enquire, book and contact you without struggling.',
    'Next, we go to Approval. There you review the finished website and ask for changes before anything goes public.'],
  approval: [
    'Welcome to Approval. This step protects you from the biggest fear: a website going live before you are happy with it.',
    'You review the finished website page by page and tell us what to change. Revision rounds are part of your package: one in Basic, two in Advance.',
    'We revise, you review again, and only your final yes moves the project forward. The website cannot go live without your approval.',
    'Next, we go to Showroom. There you can open more live websites we have shipped, and check the standard with your own eyes.'],
  showroom: [
    'Welcome to Showroom. Words are easy, so this building shows proof: real websites, live on the internet, built by this studio.',
    'Each screen is a different business with different customers, so no two websites look or work the same. Open any of them on your phone and test them like a customer.',
    'This is the quality your website will be judged against. If a site here feels slow or confusing, you can ask us why before you spend anything.',
    'Next, we go to Packages. There you compare Basic, Advance and Premium, with the prices written clearly.'],
  packages: [
    'Welcome to Packages. The problem here is paying for features your business does not need, so the three choices are kept simple and separate.',
    'Basic is a static website up to two pages, with one revision, for five thousand rupees. Advance adds an enquiry or booking form, up to five pages and two revisions, for ten thousand rupees.',
    'Premium is the interactive website, pages as required with a booking system, for twenty thousand rupees. You choose only the size your business needs today.',
    'Next, we go to Go-Live. That is where your approved website is launched and becomes public.'],
  'go-live': [
    'Welcome to Go-Live, launch day. This step solves the last technical worry: payment, domain and launch all handled in the open, in order.',
    'First the itemised invoice: fifty percent advance and fifty percent balance, by bank transfer or UPI in India. Then we connect your domain, registered in your name at actual cost.',
    'After that, your website is public and customers can open it from anywhere. The domain is yours, not ours, so nobody can hold your website hostage.',
    'Next, we go to Handover. There the files, the access and full control pass to you, in writing.'],
  handover: [
    'Welcome to Handover. Many studios keep the keys to a client website; this step exists so that never happens to you.',
    'You receive the website files and the access, and the domain stays registered in your name. It is all recorded in the Transfer Document, document four of four.',
    'From this day the website is fully yours, and seven days of support follow the handover. If anything small troubles you in that week, we fix it with you.',
    'Next, we go to After-Care. There we explain the optional care plan, only if you want long-term help.'],
  'after-care': [
    'Welcome to After-Care. A launched website still needs small edits and care, and this step is for owners who do not want to manage that alone.',
    'The care plan covers edits, maintenance, SEO, hosting, and domain control and management. It is optional, separate from the build price, and quoted for each client.',
    'With it, your website stays updated and working while you run your business. Without it, the website is still fully yours; you simply manage it yourself.',
    'Next, we go to Contact, the final building. There you can start your project with one message.'],
  contact: [
    'Welcome to Contact, the final step of the tour. You have seen the whole road, so this building answers one question: how you actually start.',
    'Message us on WhatsApp, email or Instagram and tell us about your business. We first understand your business, then we make your free sample homepage.',
    'You pay nothing to begin, and the sample decides everything. Only after you receive it and love it do we talk about quote and build.',
    'Thank you for visiting all thirteen places. When you are ready, please say hello, and we will start with your free sample.'],
};
export const managerTalk = (id) => (MANAGER_TALK[id] || []).slice();

/* Auto manager tour: three real stops per building (screen, work area,
   benefit/next step) on each building's audited manager paths
   (js/npc/at/*.js cfg.stops). client: where the client stands at that
   stop (building local metres, beside the manager, facing the screen).
   title + bullets are the screen card shown while the manager points
   and speaks the matching three sentences. */
export const MANAGER_TOUR = {
  studio: [
    { title: 'Studio: start of the road', client: [2.6, -5.4],
      bullets: ['Web studio in Hyderabad', 'Custom websites for businesses', 'Every project starts with a free sample'],
      line: 'Look at this screen: this is Mind Curator Studio, our web studio in Hyderabad. We design and build custom websites for businesses like yours. And every project here starts safely, with a free sample homepage.' },
    { title: 'What we build', client: [11.2, -3.2],
      bullets: ['Landing pages and portfolio sites', 'Business and interactive sites', 'Mobile-first, made for your customers'],
      line: 'This screen shows what we build: landing pages, portfolio sites, business sites and interactive sites. Each one is custom-made, not copied from a template. And each is built mobile-first, because your customers will come on their phones.' },
    { title: 'Judge our work yourself', client: [12.2, 8.2],
      bullets: ['Open real live websites', 'No payment, no commitment here', 'Next: Understand your business'],
      line: 'These are real websites we have built, and you can open them and judge the quality yourself. Nothing is asked from you in this building: no payment and no commitment. Next, we go to Understand, where we first learn about your business.' }],
  understand: [
    { title: 'Understand: step one', client: [2.4, -5.6],
      bullets: ['First step of your project', 'Your business before any design', 'Stops the wrong website being built'],
      line: 'Look at this screen: Understand is the first step of your project. Your business comes before any design is drawn. This step stops the common failure: a beautiful website built for the wrong customers.' },
    { title: 'The first conversation', client: [3.6, -3.9],
      bullets: ['What do you sell?', 'Who are your customers?', 'What must the website make them do?'],
      line: 'Here we sit and talk, and I ask three simple questions. What do you sell, and who are your customers? And what must the website make those customers do: call, enquire, or book?' },
    { title: 'Made for one business: yours', client: [3.8, -2.6],
      bullets: ['Pages and words fit your goal', 'You only talk; we take notes', 'Next: your free sample homepage'],
      line: 'From your answers, the pages, words and buttons are shaped for your goal only. You just talk; we take the notes and make the plan. Next, at Free Sample, you will see a first homepage made from this conversation.' }],
  'free-sample': [
    { title: 'Free sample first', client: [-1.7, -1.2],
      bullets: ['Sample homepage before any bill', 'See the design with your own eyes', 'Solves the trust problem'],
      line: 'Look at this screen: this is a sample homepage, made before any bill. You see the design with your own eyes first. This step solves the trust problem: never pay for a website you have not seen.' },
    { title: 'How the sample is made', client: [-2.6, -1.6],
      bullets: ['Built only after your yes', 'Nothing asked upfront', 'Made from your Understand talk'],
      line: 'We build the sample only after your reply or your yes, never cold. Nothing is asked from you upfront. And it is made from your Understand conversation, so it already speaks to your customers.' },
    { title: 'Decide calmly', client: [-1.2, -1.4],
      bullets: ['Check it on your own phone', 'Do not love it? Stop, free', 'Next: Quote, only if you like it'],
      line: 'You receive the sample and check it calmly on your own phone. If you do not love it, you simply stop, and it has cost you nothing. Only if you like it do we go to Quote and write the price on paper.' }],
  quote: [
    { title: 'Quote: everything in writing', client: [-0.2, -2.8],
      bullets: ['Written quote, clear price', 'Work listed before it starts', 'No price changes later'],
      line: 'Look at this screen: Quote is where everything goes in writing. The price and the work are listed clearly before anything starts. So the price spoken today cannot quietly change tomorrow.' },
    { title: 'Two documents here', client: [-2.4, -2.9],
      bullets: ['Document 1: brief and acceptance', 'Document 2: service agreement', 'You read, then you accept'],
      line: 'Two of the four documents belong to this step. Document one is the project brief: what will be built, accepted by you. Document two is the service agreement between you and the studio.' },
    { title: 'Nothing left to memory', client: [-2.2, -0.6],
      bullets: ['You know cost before build', 'We know the work agreed', 'Next: Papers, all four documents'],
      line: 'You know the full cost before the build begins, so there are no surprises later. And we know exactly the work we promised you. Next, at Papers, I will explain all four documents that protect both sides.' }],
  papers: [
    { title: 'Document 1: the brief', client: [-4.6, -1.0],
      bullets: ['What will be built', 'Written down in full', 'Accepted by you first'],
      line: 'Look at this document: it is the project brief, document one of four. It writes down exactly what will be built for you. And the build begins only after you accept it.' },
    { title: 'Document 2: the agreement', client: [-0.7, -1.0],
      bullets: ['Agreement between you and studio', 'Work and price in writing', 'Protects both sides'],
      line: 'This is document two, the service agreement. It records the work and the price between you and the studio. If anything is ever questioned, this paper answers, not memory.' },
    { title: 'Documents 3 and 4', client: [3.7, -1.0],
      bullets: ['Invoice: 50% advance, 50% balance', 'Transfer: files, access, your domain', 'Next: Build, phone first'],
      line: 'Document three is the invoice at Go-Live: itemised, fifty percent advance and fifty percent balance. Document four is the transfer at Handover: files, access and the domain in your name. Next, at Build, the team starts making your website, phone first.' }],
  build: [
    { title: 'Build: phone comes first', client: [-0.7, -1.2],
      bullets: ['Most customers open on a phone', 'Mobile-first, then every screen', 'Fast and clear to read'],
      line: 'Look at this panel: Build is where your website is actually made. Most of your customers will open it on a phone, so we build for the phone first. Then it grows to tablet and computer, fast and clear on every screen.' },
    { title: 'Custom-made, not a template', client: [0.3, -1.8],
      bullets: ['Design-led, responsive pages', 'You give text, photos, details', 'We shape them into your site'],
      line: 'This screen plays a live website we built, custom-made for that business. You give us your text, photos and details. We shape them into pages that sound like you and sell like you.' },
    { title: 'Customers can act easily', client: [-0.4, -0.7],
      bullets: ['Read, enquire, book, contact', 'No struggling on small screens', 'Next: Approval, your review'],
      line: 'The result is simple: your customers can read, enquire, book and contact you without struggling. That is the whole point of building phone first. Next, at Approval, you review the finished website before it goes public.' }],
  approval: [
    { title: 'Approval: your say', client: [-6.0, 1.1],
      bullets: ['You review the finished site', 'Nothing public without your yes', 'Your protection step'],
      line: 'Look at this screen: Approval is where you check the finished website. Nothing goes public before your yes. This step protects you from ever seeing a half-ready site with your name on it.' },
    { title: 'Revision rounds included', client: [7.8, 1.2],
      bullets: ['Basic: 1 revision round', 'Advance: 2 revision rounds', 'You list changes; we revise'],
      line: 'You go page by page and tell us what to change. Revision rounds are part of your package: one in Basic, two in Advance. We revise, and then you review the changes again.' },
    { title: 'Live only after your yes', client: [7.7, 0.9],
      bullets: ['Final changes completed', 'You approve in your own time', 'Next: Showroom, live proof'],
      line: 'Only your final approval moves the project forward, in your own time. There is no pressure to say yes early. Next, the Showroom shows live websites we have shipped, so you can check our standard yourself.' }],
  showroom: [
    { title: 'Showroom: live proof', client: [-2.8, 1.5],
      bullets: ['Real websites, live now', 'Built by this studio', 'Proof, not promises'],
      line: 'Look at these tall screens: each one is a real website, live on the internet. Every one was built by this studio. This building is proof, not promises.' },
    { title: 'Every business is different', client: [-1.0, -0.2],
      bullets: ['Different customers, different design', 'No two sites the same', 'Custom-made each time'],
      line: 'Each website serves a different business with different customers. So no two look or work the same. That is what custom-made means in practice.' },
    { title: 'Test like a customer', client: [5.2, -0.1],
      bullets: ['Open sites on your phone', 'Check speed and clarity', 'Next: Packages and prices'],
      line: 'Open any of these on your phone and test them like a customer would. If one feels slow or confusing, ask us why before you spend anything. Next, at Packages, you compare the three choices with prices written clearly.' }],
  packages: [
    { title: 'Premium: interactive site', client: [14.3, -10.7],
      bullets: ['Premium: ₹20,000 / $300', 'Pages as required', 'Booking system included'],
      line: 'Look at this screen: Premium is our biggest package, twenty thousand rupees. It is the interactive website, with pages as required. A booking system is included for businesses that take bookings.' },
    { title: 'Basic and Advance', client: [10.4, -11.2],
      bullets: ['Basic: ₹5,000, up to 2 pages, 1 revision', 'Advance: ₹10,000, up to 5 pages, 2 revisions', 'Advance adds enquiry / booking form'],
      line: 'Basic is the static website up to two pages with one revision, for five thousand rupees. Advance is ten thousand rupees: up to five pages, two revisions, and an enquiry or booking form. The care plan beside it is optional and quoted per client.' },
    { title: 'Pay only for what you need', client: [6.3, -8.9],
      bullets: ['Choose your size today', 'No forced extra features', 'Next: Go-Live, launch day'],
      line: 'Choose only the size your business needs today, with no forced extras. You can always grow later. Next, at Go-Live, your approved website is launched and becomes public.' }],
  'go-live': [
    { title: 'Go-Live: launch day', client: [5.8, 20.6],
      bullets: ['Your website becomes public', 'Payment, domain, launch in order', 'Handled in the open'],
      line: 'Look at this screen: Go-Live is launch day, when your website becomes public. Payment, domain and launch happen in order, in the open. Nothing technical is hidden from you.' },
    { title: 'Invoice: 50 / 50', client: [-7.4, 19.3],
      bullets: ['Itemised invoice, document 3', '50% advance, 50% balance', 'Bank transfer or UPI in India'],
      line: 'Here is the invoice, document three of four, fully itemised. It is split fifty percent advance and fifty percent balance. In India, payment is by bank transfer or UPI.' },
    { title: 'Domain in your name', client: [7.4, 19.3],
      bullets: ['Registered in your name', 'Charged at actual cost', 'Next: Handover, full control'],
      line: 'Your domain is registered in your name, at actual cost, never in ours. So nobody can hold your website hostage later. Next, at Handover, the files, access and full control pass to you.' }],
  handover: [
    { title: 'Handover: it is yours', client: [15.6, 2.3],
      bullets: ['Full control passes to you', 'No studio lock-in', 'Recorded in writing'],
      line: 'Look at this screen: Handover is where full control passes to you. Many studios keep the keys to a client website; we do the opposite. And it is recorded in writing, not just promised.' },
    { title: 'Files, access, domain', client: [15.5, 2.2],
      bullets: ['Website files handed over', 'Access handed over', 'Domain stays in your name'],
      line: 'You receive the website files and the access to everything. The domain stays registered in your name. This is document four, the Transfer Document.' },
    { title: 'Seven days of support', client: [14.5, 2.1],
      bullets: ['7-day support after handover', 'Small troubles fixed with you', 'Next: After-Care, optional help'],
      line: 'Seven days of support follow the handover, so small troubles get fixed with you. After that, the website is simply yours to run. Next, After-Care explains optional long-term help, only if you want it.' }],
  'after-care': [
    { title: 'After-Care: optional help', client: [-2.2, 1.2],
      bullets: ['Only if you want it', 'Separate from the build price', 'Quoted for each client'],
      line: 'Look at this stand: After-Care is optional support after launch. It is separate from the build price. And the amount is quoted for each client, because every website needs different care.' },
    { title: 'What the care plan covers', client: [-0.4, 1.3],
      bullets: ['Edits and maintenance', 'SEO for search', 'Hosting and domain management'],
      line: 'The care plan covers edits and maintenance as your business changes. It includes SEO, so customers can find you on search. Hosting and domain control and management are handled too.' },
    { title: 'You run the business', client: [-1.3, 2.6],
      bullets: ['Site stays updated and working', 'No managing it alone', 'Next: Contact, start today'],
      line: 'With the care plan, your website stays updated while you run your business. Without it, the site is still fully yours; you manage it yourself. Next is Contact, where you can start your project with one message.' }],
  contact: [
    { title: 'Contact: say hello', client: [-1.9, 1.6],
      bullets: ['WhatsApp, email, Instagram', 'Tell us about your business', 'One message starts it'],
      line: 'Look at this plate: you can contact us on WhatsApp, email or Instagram. Tell us a little about your business. One message is enough to start.' },
    { title: 'Free sample decides', client: [0.1, 1.6],
      bullets: ['First we understand', 'Then free sample homepage', 'You pay nothing to begin'],
      line: 'We first understand your business, like you saw at step one. Then we make your free sample homepage. You pay nothing to begin, and the sample decides everything.' },
    { title: 'Thank you for visiting', client: [-0.9, 1.4],
      bullets: ['All 13 places, one road', 'Sample first, quote after', 'Ready? Please say hello'],
      line: 'Thank you for visiting all thirteen places and walking the whole road. Remember the order: sample first, quote only after you love it. When you are ready, please say hello, and we will start.' }],
};
export const managerTour = (id) => (MANAGER_TOUR[id] || []).map((s) => ({ ...s, client: s.client.slice(), bullets: (s.bullets || []).slice() }));
