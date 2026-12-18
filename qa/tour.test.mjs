/* Pure tests for the guided journey's strict gates: node qa/tour.test.mjs
   Per building: go to it -> go INTO it -> speak with its manager -> only
   then the next building opens. Arrival alone completes nothing. */
import assert from 'node:assert';
import { TOUR_STEPS, STAGES, cleanDone, cleanState, currentStep, currentIndex, gate, isComplete,
  talkCap, startTalk, talkStatus, finishTalk, createAuto, autoEvent, AUTO_PHASES, AUTO_TALK_CAP,
  AUTO_PATHS, autoPathWorld, walkStep, autoRoute, createDriver, parkReady, autoResume, MANAGER_TALK, managerTalk, MANAGER_TOUR, managerTour }
  from '../js/tour-logic.js';

assert.equal(TOUR_STEPS.length, 13);
assert.deepEqual(TOUR_STEPS.map((s) => s.id),
  ['studio', 'understand', 'free-sample', 'quote', 'papers', 'build', 'approval',
   'showroom', 'packages', 'go-live', 'handover', 'after-care', 'contact']);
assert.deepEqual(STAGES, ['go', 'enter', 'speak']);
assert.equal(currentStep(null).id, 'studio');
assert.equal(currentIndex(null), 0);

/* arrival alone does NOT complete the step or open the next building */
let s = cleanState(null);
let r = gate(s, 'reach', 'studio');
assert.equal(r.advanced, false); assert.equal(r.stageChanged, true);
assert.deepEqual(r.state, { done: [], stage: 'enter' });
s = r.state;
/* speaking before entering opens nothing */
r = gate(s, 'speak', 'studio');
assert.equal(r.advanced, false); assert.deepEqual(r.state, s);
/* entering moves to the speak gate, still not complete */
r = gate(s, 'enter', 'studio');
assert.equal(r.advanced, false); assert.deepEqual(r.state, { done: [], stage: 'speak' });
s = r.state;
/* re-reaching / re-entering at the speak gate changes nothing */
assert.equal(gate(s, 'reach', 'studio').stageChanged, false);
assert.equal(gate(s, 'enter', 'studio').stageChanged, false);
/* speaking with the manager completes the step and opens the next */
r = gate(s, 'speak', 'studio');
assert.equal(r.advanced, true); assert.equal(r.complete, false);
assert.deepEqual(r.state, { done: ['studio'], stage: 'go' });
assert.equal(currentStep(r.state).id, 'understand');

/* out of order: gates at other buildings never advance the journey */
s = cleanState(null);
for (const kind of ['reach', 'enter', 'speak']) {
  const g = gate(s, kind, 'build');
  assert.equal(g.advanced, false, kind); assert.equal(g.stageChanged, false, kind);
  assert.deepEqual(g.state, s);
}
/* teleporting straight inside passes reach+enter in order, speak still owed */
r = gate(cleanState(null), 'enter', 'studio');
assert.deepEqual(r.state, { done: [], stage: 'speak' }); assert.equal(r.advanced, false);

/* the whole journey, gate by gate */
s = cleanState(null);
for (const step of TOUR_STEPS) {
  assert.equal(currentStep(s).id, step.id);
  s = gate(s, 'reach', step.id).state; assert.equal(s.stage, 'enter');
  s = gate(s, 'enter', step.id).state; assert.equal(s.stage, 'speak');
  const g = gate(s, 'speak', step.id); s = g.state;
  assert.equal(g.advanced, true, step.id); assert.equal(s.stage, 'go');
}
assert.equal(isComplete(s), true);
assert.equal(currentStep(s), null);
assert.equal(currentIndex(s), -1);
assert.equal(gate(s, 'speak', 'studio').advanced, false);

/* saved progress: cleaned to a valid prefix, stage kept, old save migrates */
assert.deepEqual(cleanDone(['studio', 'understand', 'quote']), ['studio', 'understand']);
assert.deepEqual(cleanDone(['nope', 'studio', 'studio']), ['studio']);
assert.deepEqual(cleanDone(null), []);
assert.deepEqual(cleanState(['studio']), { done: ['studio'], stage: 'go' });   /* v196 bare array */
assert.deepEqual(cleanState({ done: ['studio'], stage: 'speak' }), { done: ['studio'], stage: 'speak' });
assert.deepEqual(cleanState({ done: ['studio', 'quote'], stage: 'bogus' }), { done: ['studio'], stage: 'go' });
assert.deepEqual(cleanState(null), { done: [], stage: 'go' });
assert.equal(currentStep({ done: ['studio'], stage: 'speak' }).id, 'understand');

/* ---- v211: short manager talk, progress, skip, cap, reload recovery ---- */
assert.equal(talkCap('studio'), 55);
assert.equal(talkCap('build'), 55);
assert.equal(AUTO_TALK_CAP, 120); /* greet + 3-stop manager tour */
const T0 = 1_700_000_000_000;
const atSpeak = (id) => {
  let st = cleanState(null);
  for (const step of TOUR_STEPS) {
    if (step.id === id) break;
    st = gate(gate(gate(st, 'reach', step.id).state, 'enter', step.id).state, 'speak', step.id).state;
  }
  return gate(gate(st, 'reach', id).state, 'enter', id).state;
};
/* greeting alone (no started talk) completes nothing */
s = atSpeak('studio');
assert.equal(finishTalk(s, 'studio', T0 + 60000, true).advanced, false);
assert.equal(talkStatus(s, T0), null);
/* Step 1: progress parts, skip finishes, advances exactly once */
let started = startTalk(s, 'studio', T0, 4);
assert.equal(started.started, true); s = started.state;
assert.deepEqual(talkStatus(s, T0 + 1000), { id: 'studio', elapsed: 1, cap: 55, parts: 4, part: 1, remaining: 54, done: false });
assert.equal(talkStatus(s, T0 + 15000).part, 2);
assert.equal(finishTalk(s, 'studio', T0 + 5000, false).advanced, false);   /* not yet, no force */
r = finishTalk(s, 'studio', T0 + 5000, true);                              /* Finish / Skip */
assert.equal(r.advanced, true); assert.deepEqual(r.state, { done: ['studio'], stage: 'go' });
assert.equal(finishTalk(r.state, 'studio', T0 + 6000, true).advanced, false);
assert.equal(currentStep(r.state).id, 'understand');
/* cap finishes it even if voice/brain/manager stall, later building too */
s = startTalk(atSpeak('build'), 'build', T0, 4).state;
assert.equal(talkStatus(s, T0 + 24999).done, false);
r = finishTalk(s, 'build', T0 + 55000, false);
assert.equal(r.advanced, true); assert.equal(currentStep(r.state).id, 'approval');
/* reload during speak gate: talk record survives, cap already passed -> finish */
s = startTalk(atSpeak('studio'), 'studio', T0, 4).state;
const reloaded = cleanState(JSON.parse(JSON.stringify(s)));
assert.equal(reloaded.talk.id, 'studio');
assert.equal(finishTalk(reloaded, 'studio', T0 + 120000, false).advanced, true);
/* saved stuck speak state without talk: still at speak gate, can start+skip */
s = cleanState({ done: [], stage: 'speak' });
s = startTalk(s, 'studio', T0, 4).state;
assert.equal(finishTalk(s, 'studio', T0, true).advanced, true);
/* auto talk cap is short */
s = startTalk(atSpeak('studio'), 'studio', T0, 4, AUTO_TALK_CAP).state;
assert.equal(talkStatus(s, T0).cap, 120);
assert.equal(finishTalk(s, 'studio', T0 + 120000, false).advanced, true);

/* clear manager talk: 4 structured parts for all 13, simple short lines */
for (const step of TOUR_STEPS) {
  const lines = managerTalk(step.id);
  assert.equal(lines.length, 4, step.id + ' four parts');
  assert.match(lines[0], /^Welcome to /, step.id + ' welcome/what');
  assert.match(lines[3], /^(Next,|Thank you)/, step.id + ' what next');
  for (const line of lines) {
    const words = line.split(' ').length;
    assert.ok(words >= 14 && words <= 42, step.id + ' proper part: ' + line);
    assert.equal(line.split('.').filter(Boolean).length, 2, step.id + ' two clear sentences');
    assert.ok(line.endsWith('.'), step.id + ' sentence');
  }
}
assert.deepEqual(Object.keys(MANAGER_TALK).sort(), TOUR_STEPS.map((x) => x.id).sort());

/* ---- Auto Tour state machine: proper procedure by car, per building ---- */
assert.deepEqual(AUTO_PHASES, ['getcar', 'drive', 'park', 'enter', 'manager', 'speak', 'exit', 'return', 'done']);
let a = createAuto(); assert.equal(a.on, false);                 /* Manual default */
const seq = [];
a = autoEvent(a, 'start'); seq.push(a.phase);
for (const ev of ['in-car', 'at-parking', 'parked', 'inside', 'at-manager']) { a = autoEvent(a, ev); seq.push(a.phase); }
a = autoEvent({ ...a, stepId: 'studio' }, 'step-done'); seq.push(a.phase);
a = autoEvent(a, 'exited'); seq.push(a.phase);                   /* back to the car */
a = autoEvent(a, 'in-car'); seq.push(a.phase);                   /* drive to next building */
assert.deepEqual(seq, ['getcar', 'drive', 'park', 'enter', 'manager', 'speak', 'exit', 'return', 'drive']);
/* stuck recovery counts, moving resets */
a = autoEvent(a, 'stuck'); a = autoEvent(a, 'stuck');
assert.deepEqual([a.stuck, a.recoveries], [2, 2]);
a = autoEvent(a, 'moving'); assert.equal(a.stuck, 0);
/* manual input / cancel while driving / reload all return to Manual */
assert.equal(autoEvent(a, 'manual-input').on, false);
assert.equal(autoEvent(a, 'cancel').on, false);
assert.equal(autoEvent(a, 'reload').on, false);
/* final building: task done + exit auto-cancels to Manual (no return leg) */
a = autoEvent(createAuto(), 'start');
for (const ev of ['in-car', 'at-parking', 'parked', 'inside', 'at-manager']) a = autoEvent(a, ev);
a = autoEvent({ ...a, stepId: 'contact' }, 'step-done');
assert.equal(a.phase, 'exit');
a = autoEvent(a, 'exited');
assert.deepEqual([a.on, a.phase], [false, 'done']);
/* ---- v216: audited paths + simulated Auto Tour legs ---- */
/* stops as in js/city.js (bay, arm, landmark transform) */
const ARM = { W: { u: [-1, 0], th: -Math.PI / 2, rot: Math.PI },
  E: { u: [1, 0], th: Math.PI / 2, rot: 0 }, S: { u: [0, 1], th: 0, rot: -Math.PI / 2 } };
const mkStop = (id, arm, along, d, grow, lm) => { const u = ARM[arm].u, l = [u[1], -u[0]];
  const back = 6.5 + 5 + Math.round(d * grow * 10) / 10 / 2;
  return { id, arm, along, grow, th: ARM[arm].th, x: u[0] * along + l[0] * 4.9, z: u[1] * along + l[1] * 4.9,
    lm: lm || { x: u[0] * along + l[0] * back, z: u[1] * along + l[1] * back, rot: ARM[arm].rot } }; };
const STOPS = [{ id: 'studio', arm: 'N', along: 52, th: Math.PI, x: 0, z: -52 },
  mkStop('understand', 'W', 80, 26, 1.2), mkStop('free-sample', 'W', 138, 26, 1.2),
  mkStop('quote', 'W', 198, 30, 1.16), mkStop('papers', 'W', 254, 20, 1.28),
  mkStop('build', 'E', 80, 26, 1.2), mkStop('approval', 'E', 124, 40, 1.12, { x: 150, z: 0, rot: -Math.PI / 2 }),
  mkStop('showroom', 'E', 206, 22, 1.18), mkStop('packages', 'E', 268, 30, 1.16),
  mkStop('go-live', 'S', 110, 74, 1.1), mkStop('handover', 'S', 196, 30, 1.14),
  mkStop('after-care', 'S', 258, 28, 1.16), mkStop('contact', 'S', 310, 20, 1.3)];
/* manager posts (js/npc/at/*.js): the path must end at a stand point by him */
const POSTS = { studio: [3, 9.4], understand: [1.5, -3.4], 'free-sample': [-1.7, -1.9],
  quote: [-2.3, 1.7], papers: [1, -1.35], build: [-0.25, 1.6], approval: [-5.9, 2.45],
  showroom: [-9.4, 2.7], packages: [13.5, -9], 'go-live': [3.4, 21.4],
  handover: [13.7, 1.7], 'after-care': [-2.3, 3.35], contact: [-0.9, -1.12] };
for (const stop of STOPS) {
  const path = AUTO_PATHS[stop.id];
  assert.ok(path && path.length >= 4, stop.id + ' has an audited path');
  const end = path[path.length - 1], post = POSTS[stop.id];
  const dPost = Math.hypot(end[0] - post[0], end[1] - post[1]);
  assert.ok(dPost > 0.7 && dPost < 2.3, stop.id + ' stand point by manager: ' + dPost.toFixed(2));
  /* simulated walk street -> door -> manager: reaches every waypoint with
     the slowing walk controller, no repositioning */
  const world = autoPathWorld(stop);
  const pos = { x: world[0].x + 6, z: world[0].z + 6 };
  let wi = 0, steps = 0;
  while (wi < world.length && steps < 60 * 180) {
    const w = walkStep(pos, world[wi], wi === world.length - 1);
    if (w.done) { wi++; continue; }
    const sp = 1.75 * (world[wi].tag === 'slow' ? Math.min(w.factor, 0.75) : w.factor);
    pos.x += w.dir.x * sp / 60; pos.z += w.dir.z * sp / 60; steps++;
  }
  assert.equal(wi, world.length, stop.id + ' walk reaches the manager');
}
/* Approval path uses the lift; Understand path climbs the deck stair slowly */
assert.ok(AUTO_PATHS.approval.some((p) => p[2] === 'lift1'));
assert.ok(AUTO_PATHS.understand.some((p) => p[2] === 'slow'));
/* simulated drive of every leg bay -> bay (start -> Studio first) with the
   drive.js physics model: speed, lateral acceleration and steering rate
   stay natural, parking ends aligned in the bay, never reversing */
{
  let car = { x: -3.25, z: 86, th: Math.PI, v: 0, steer: 0 };
  for (const bay of STOPS) {
    const drv = createDriver(autoRoute(bay, car.x, car.z, car.th), bay, { bays: STOPS });
    let maxv = 0, maxLat = 0, maxSteerRate = 0, prevSteer = 0, rev = 0, parked = false, t = 0;
    for (let i = 0; i < 60 * 240 && !parked; i++) {
      const dt = 1 / 60; t = i / 60;
      const c = drv.update(car, dt);
      maxSteerRate = Math.max(maxSteerRate, Math.abs(c.steer - prevSteer) / dt); prevSteer = c.steer;
      if (c.parked) { parked = true; break; }
      car.gasS = (car.gasS || 0) + (c.gas - (car.gasS || 0)) * (1 - Math.exp(-9 * dt));
      car.brkS = (car.brkS || 0) + (c.brake - (car.brkS || 0)) * (1 - Math.exp(-14 * dt));
      let acc = 0;
      if (car.gasS > 0.01) acc += Math.min(7.6, 190 / (Math.abs(car.v) + 14)) *
        (1 - Math.min(1, Math.max(car.v, 0) / 36)) * car.gasS;
      if (car.brkS > 0.01) acc -= car.v > 0.4 ? 15 * car.brkS : 4.2 * car.brkS * (1 - Math.min(1, -car.v / 8));
      acc -= car.v * 0.045 + Math.sign(car.v) * (Math.abs(car.v) > 0.05 ? 0.35 : 0);
      car.v += acc * dt; if (car.v < -0.05) rev++;
      maxv = Math.max(maxv, car.v);
      const lim = 0.66 / (1 + Math.abs(car.v) * 0.075);
      car.steer += (c.steer * lim - car.steer) * (1 - Math.exp(-8 * dt));
      let yaw = car.v / 2.86 * Math.tan(car.steer);
      const grip = 9.5 / Math.max(Math.abs(car.v), 1);
      yaw = Math.max(-grip, Math.min(grip, yaw));
      maxLat = Math.max(maxLat, Math.abs(yaw * car.v));
      car.th += yaw * dt; car.x += Math.sin(car.th) * car.v * dt; car.z += Math.cos(car.th) * car.v * dt;
    }
    assert.ok(parked, bay.id + ' parks');
    assert.ok(parkReady(car, bay), bay.id + ' parked aligned');
    assert.ok(maxv <= 8.45, bay.id + ' 30km/h cap ' + maxv.toFixed(1));
    assert.ok(maxLat <= 3.2, bay.id + ' lateral ' + maxLat.toFixed(1));
    assert.ok(maxSteerRate <= 3.21, bay.id + ' steering rate');
    /* reverse only as the K-turn swing when the route leaves back down
       the street (build, go-live); never on a straight-through leg */
    if (bay.id === 'build' || bay.id === 'go-live') assert.ok(rev > 0, bay.id + ' K-turn reverses');
    else assert.equal(rev, 0, bay.id + ' never reverses in a normal leg');
    assert.ok(t < 90, bay.id + ' leg time ' + t.toFixed(0) + 's');
    /* Studio turntable leaves the car facing out (south) */
    car = { x: bay.x, z: bay.z, th: bay.id === 'studio' ? 0 : bay.th, v: 0, steer: 0 };
  }
}

/* ---- v218: reverse out, K-turn, steering, blocked recovery, resume ----
   Jai screenshot: car nose to the kerb, Auto unable to reverse out;
   turning not coming. Simulate with drive.js physics + kerb constraint. */
const sdBox=(px,pz,cx,cz,hx,hz)=>{const dx=Math.abs(px-cx)-hx,dz=Math.abs(pz-cz)-hz;
  return Math.min(Math.max(dx,dz),0)+Math.hypot(Math.max(dx,0),Math.max(dz,0));};
const roadSD=(x,z)=>{const r=Math.hypot(x,z);let d=Math.max(12-r,r-23);const L=400,m=20;
  d=Math.min(d,sdBox(x,z,0,m+L/2,6.5,L/2));d=Math.min(d,sdBox(x,z,m+L/2,0,L/2,6.5));
  d=Math.min(d,sdBox(x,z,-m-L/2,0,L/2,6.5));
  d=Math.min(d,sdBox(x,z,0,(-m-57.2)/2,4.6,(-57.2+m)/-2));return d;};
function simDrive(car,bay,opts={}){
  const drv=createDriver(opts.raw||autoRoute(bay,car.x,car.z,car.th),bay,{bays:STOPS});
  const R={parked:false,t:0,maxv:0,revT:0,maxSD:-1e9,maxWheel:0,modes:new Set(),headTurn:0};
  let prevTh=car.th,stuckT=0,last={x:car.x,z:car.z},rec=0;
  for(let i=0;i<60*240;i++){const dt=1/60;R.t=i/60;
    const c=drv.update(car,dt);R.modes.add(c.mode);
    R.maxWheel=Math.max(R.maxWheel,Math.abs(c.wheel||0));
    if(c.parked){R.parked=true;break;}
    if(opts.recoverAt&&Math.abs(R.t-opts.recoverAt)<dt/2)drv.recover(car);
    car.gasS=(car.gasS||0)+(c.gas-(car.gasS||0))*(1-Math.exp(-9*dt));
    car.brkS=(car.brkS||0)+(c.brake-(car.brkS||0))*(1-Math.exp(-14*dt));
    let acc=0;
    if(car.gasS>0.01)acc+=(car.v>=-0.2?Math.min(7.6,190/(Math.abs(car.v)+14))*
      (1-Math.min(1,Math.max(car.v,0)/36)):13)*car.gasS;
    if(car.brkS>0.01)acc-=car.v>0.4?15*car.brkS:4.2*car.brkS*(1-Math.min(1,-car.v/8));
    acc-=car.v*0.045+Math.sign(car.v)*(Math.abs(car.v)>0.05?0.35:0);
    car.v+=acc*dt;R.maxv=Math.max(R.maxv,car.v);if(car.v<-0.2)R.revT+=dt;
    const lim=0.66/(1+Math.abs(car.v)*0.075);
    car.steer=(car.steer||0)+(c.steer*lim-(car.steer||0))*(1-Math.exp(-8*dt));
    let yaw=car.v/2.86*Math.tan(car.steer);
    const grip=9.5/Math.max(Math.abs(car.v),1);yaw=Math.max(-grip,Math.min(grip,yaw));
    car.th+=yaw*dt;
    R.headTurn+=Math.abs(Math.atan2(Math.sin(car.th-prevTh),Math.cos(car.th-prevTh)));prevTh=car.th;
    car.x+=Math.sin(car.th)*car.v*dt;car.z+=Math.cos(car.th)*car.v*dt;
    const d=roadSD(car.x,car.z);R.maxSD=Math.max(R.maxSD,d);
    if(d>-1.05){const e=0.2,gx=(roadSD(car.x+e,car.z)-roadSD(car.x-e,car.z))/(2*e),
      gz=(roadSD(car.x,car.z+e)-roadSD(car.x,car.z-e))/(2*e),gl=Math.hypot(gx,gz)||1;
      car.x-=gx/gl*(d+1.05);car.z-=gz/gl*(d+1.05);
      const into=(Math.sin(car.th)*gx+Math.cos(car.th)*gz)/gl*Math.sign(car.v||1);
      if(into>0)car.v*=1-Math.min(1,into*6*dt);}
    if(R.t-stuckT>3){const moved=Math.hypot(car.x-last.x,car.z-last.z);
      last={x:car.x,z:car.z};stuckT=R.t;
      if(moved<0.6&&rec<3){rec++;drv.recover(car);}} /* tour.js stuck rule */
  }
  R.car=car;return R;
}
/* every bay exit: parked facing out, nose-in to the kerb (screenshot),
   and wrong-way — all reverse/K-turn out, never cross the kerb with the
   car centre, then drive the route and park at the next building */
for(let k=0;k<STOPS.length;k++){
  const from=STOPS[k],bay=STOPS[(k+1)%STOPS.length];
  const outTh=from.id==='studio'?0:from.th;
  const kerbTh=from.id==='studio'?Math.PI:from.th+Math.PI/2;
  for(const [kind,th] of [['bay',outTh],['nose-in',kerbTh],['wrong',outTh+Math.PI]]){
    const r=simDrive({x:from.x,z:from.z,th,v:0,steer:0},bay);
    assert.ok(r.parked,`${kind} ${from.id}->${bay.id} parks`);
    assert.ok(parkReady(r.car,bay),`${kind} ${from.id} parked aligned`);
    assert.ok(r.maxSD<-1.0,`${kind} ${from.id} no kerb crossing SD ${r.maxSD.toFixed(2)}`);
    assert.ok(r.maxv<=8.45,`${kind} ${from.id} 30km/h cap`);
    if(kind==='nose-in'){
      assert.ok(r.modes.has('rev-straight'),from.id+' reverses straight out first');
      assert.ok(r.revT>2,from.id+' actually reverses');
    }
    if(kind==='wrong'&&bay.arm===from.arm)
      assert.ok(r.revT>1,from.id+' wrong-way K-turn reverses');
  }
}
/* blocked forward: nose to kerb mid-route, recover() reverses out */
{
  const from=STOPS[1],bay=STOPS[2];
  const r=simDrive({x:from.x,z:5.4,th:0,v:0,steer:0},bay,{recoverAt:0.5});
  assert.ok(r.parked&&r.revT>1,'blocked forward recovers by reversing');
  assert.ok(r.maxSD<-1.0,'blocked recovery stays off kerb');
}
/* turns: left, right, U-turn (K-turn) and reverse turn all change the
   heading with visibly turned front wheels */
{
  const bayL={id:'x',arm:'W',along:80,th:-Math.PI/2,x:-80,z:4.9};
  const left=simDrive({x:-40,z:-3.25,th:-Math.PI/2,v:0,steer:0},bayL);
  assert.ok(left.parked&&left.headTurn>1.2,'left turn heading change '+left.headTurn.toFixed(2));
  assert.ok(left.maxWheel>0.25,'left turn wheel angle '+left.maxWheel.toFixed(2));
  const bayR={id:'x',arm:'E',along:80,th:Math.PI/2,x:80,z:-4.9};
  const right=simDrive({x:40,z:3.25,th:Math.PI/2,v:0,steer:0},bayR);
  assert.ok(right.parked&&right.headTurn>1.2,'right turn heading change');
  assert.ok(right.maxWheel>0.25,'right turn wheel angle');
  const from=STOPS[4],bay=STOPS[5]; /* papers -> build: route back down street */
  const ut=simDrive({x:from.x,z:from.z,th:from.th,v:0,steer:0},bay);
  assert.ok(ut.parked&&ut.headTurn>2.6,'U/K-turn heading change '+ut.headTurn.toFixed(2));
  assert.ok(ut.modes.has('rev-arc')&&ut.maxWheel>0.4,'K-turn reverse swing, full lock');
  const nose=simDrive({x:from.x,z:from.z,th:0,v:0,steer:0},STOPS[5]);
  assert.ok(nose.modes.has('rev-arc')&&nose.maxWheel>0.4,'reverse turn full lock');
}
/* resume: switch Auto->Manual at each phase, finish work manually,
   Auto again never repeats a completed sub-gate */
{
  const at=(done,stage,talk)=>({done,stage,...(talk?{talk:{id:TOUR_STEPS[done.length].id,startedAt:0,cap:20,parts:4}}:{})});
  /* nothing done, far away on foot / in car */
  assert.equal(autoResume(at([],'go'),{}).phase,'getcar');
  assert.equal(autoResume(at([],'go'),{inCar:true}).phase,'drive');
  /* drove there manually, at the door on foot (stage go or enter) */
  assert.equal(autoResume(at([],'go'),{atId:'studio'}).phase,'enter');
  assert.equal(autoResume(at([],'enter'),{atId:'studio'}).phase,'enter');
  /* entered manually: inside, manager not spoken */
  assert.equal(autoResume(at([],'speak'),{insideId:'studio',atId:'studio'}).phase,'manager');
  /* talk started manually / in Auto, still running */
  assert.equal(autoResume(at([],'speak',true),{insideId:'studio'}).phase,'speak');
  assert.equal(autoResume(at([],'speak',true),{}).phase,'speak');
  /* manager finished manually: state advanced, still inside -> exit only */
  const done1=gate(at([],'speak'),'speak','studio').state;
  assert.deepEqual(done1,{done:['studio'],stage:'go'});
  assert.deepEqual(autoResume(done1,{insideId:'studio',atId:'studio'}),
    {phase:'exit',exitStepId:'studio'});
  /* exited manually, outside finished building on foot -> car, then next */
  assert.equal(autoResume(done1,{atId:'studio'}).phase,'return');
  assert.equal(autoResume(done1,{inCar:true,carAtBayId:'studio'}).phase,'drive');
  /* parked at current building's bay in car: park/enter, not drive round */
  assert.equal(autoResume(at(['studio'],'enter'),{inCar:true,carAtBayId:'understand'}).phase,'drive');
  /* complete journey */
  assert.equal(autoResume({done:TOUR_STEPS.map(x=>x.id),stage:'go'},{}).phase,'done');
}

/* Auto manager tour data: 3 real stops per building, client stand +
   screen title + clear line at each */
for (const step of TOUR_STEPS) {
  const stops = managerTour(step.id);
  assert.equal(stops.length, 3, step.id + ' three tour stops');
  for (const st of stops) {
    assert.ok(st.title && st.client.length === 2, step.id + ' stop title/stand');
    assert.equal(st.bullets.length, 3, step.id + ' screen 3 bullets');
    assert.ok(st.bullets.every((b) => b.length > 8 && b.length < 60), step.id + ' readable bullets');
    assert.equal((st.line.match(/[^.!?]+[.!?]/g) || []).length, 3, step.id + ' three spoken sentences');
  }
}
assert.deepEqual(Object.keys(MANAGER_TOUR).sort(), TOUR_STEPS.map((x) => x.id).sort());
console.log('tour tests pass');
