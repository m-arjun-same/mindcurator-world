/* Mind Curator World — the player's cars. The CEO car and the yellow taxi share one driving system:
   whichever he gets into becomes the active car (a delegating proxy is what drive/foot/NPC code sees),
   the other stays parked where he left it. After Slop New York's switchable entities, kept in place. */
import { buildCar } from './car.js?v=227';
import { solids } from './solids.js?v=227';

export const TAXI_HOME = { x: 5.3, z: 66, th: Math.PI };   // at the kerb on the south street, near where he starts

export function createVehicles(env) {
  const ceo = buildCar(env, { lambo: true, color: 0xf2c200, plate: 'CEO LAMBO' });
  const taxi = buildCar(env, { taxi: true, color: 0xf2b705, plate: 'TS 09 TX 0101' });
  env.scene.add(ceo.group, taxi.group);
  const cars = {
    ceo: { car: ceo, name: 'your car', x: 0, z: 0, th: 0, solid: solids.box(0, 0, 1.02, 2.45, 0) },
    taxi: { car: taxi, name: 'the taxi', x: TAXI_HOME.x, z: TAXI_HOME.z, th: TAXI_HOME.th, solid: solids.box(TAXI_HOME.x, TAXI_HOME.z, 1.02, 2.45, TAXI_HOME.th) }
  };
  let active = 'ceo';
  taxi.group.position.set(TAXI_HOME.x, 0, TAXI_HOME.z); taxi.group.rotation.y = TAXI_HOME.th;
  cars.ceo.solid.off = true;
  const cur = () => cars[active].car;
  /* what the rest of the world sees as "the car" */
  const proxy = {
    get group() { return cur().group; },
    pose: (o, dt) => cur().pose(o, dt),
    door: (k) => cur().door(k), door2: (k) => cur().door2(k),
    see: (on, who) => cur().see(on, who),
    get doorOpen() { return cur().doorOpen; },
    length: ceo.length, wheelR: ceo.wheelR
  };
  function parkInactive() {
    for (const [k, v] of Object.entries(cars)) {
      v.solid.off = k === active;
      if (k !== active) solids.setBox(v.solid, v.x, v.z, v.th);
    }
  }
  /* he is on foot beside the other car: make it the active one and put the driving state on it.
     Returns true when a swap happened, so the same F press can then get him in. */
  const gapTo = (foot, x, z, th) => { const dx = foot.st.x - x, dz = foot.st.z - z;
    const lx = dx * Math.cos(th) - dz * Math.sin(th), lz = dx * Math.sin(th) + dz * Math.cos(th);
    return Math.hypot(Math.max(0, Math.abs(lx) - 1.02), Math.max(0, Math.abs(lz) - 2.45)); };
  function trySwap(foot, drive) {
    if (!foot.active || foot.mode !== 'walk') return false;
    const other = active === 'ceo' ? 'taxi' : 'ceo', v = cars[other];
    if (gapTo(foot, v.x, v.z, v.th) > 1.6) return false;
    if (gapTo(foot, drive.st.x, drive.st.z, drive.st.th) < gapTo(foot, v.x, v.z, v.th)) return false;   // nearer his own car: that one
    const curV = cars[active]; curV.x = drive.st.x; curV.z = drive.st.z; curV.th = drive.st.th;
    cur().door(0); cur().door2(0); cur().see(false, 'me'); cur().see(false, 'npc');
    active = other; parkInactive();
    drive.teleport(v.x, v.z, v.th); drive.park(true);
    return true;
  }
  function hint(foot) {
    if (!foot.active || foot.mode !== 'walk') return '';
    const other = active === 'ceo' ? 'taxi' : 'ceo', v = cars[other];
    return gapTo(foot, v.x, v.z, v.th) <= 1.6 ? 'Get in ' + v.name : '';
  }
  /* the parked car's sign and lights follow the night; the active car is posed by drive */
  function update(dt, night) {
    const v = cars[active === 'ceo' ? 'taxi' : 'ceo'];
    v.car.pose({ lights: night > 0.25, brake: false, steer: 0, spin: 0, pitch: 0, roll: 0, heave: 0 }, dt);
  }
  /* resume: which car he was in, and where the other one stands */
  function snap(drive) {
    const other = active === 'ceo' ? 'taxi' : 'ceo', v = cars[other];
    const parked = active === 'ceo' ? [v.x, v.z, v.th] : [cars.ceo.x, cars.ceo.z, cars.ceo.th];
    return { veh: active, parked };
  }
  function restore(saved, drive) {
    if (!saved || !cars[saved.veh]) return false;
    active = saved.veh;
    const other = active === 'ceo' ? 'taxi' : 'ceo';
    if (Array.isArray(saved.parked)) { const v = cars[other]; v.x = saved.parked[0]; v.z = saved.parked[1]; v.th = saved.parked[2];
      v.car.group.position.set(v.x, 0, v.z); v.car.group.rotation.y = v.th; }
    parkInactive();
    return true;
  }
  /* make a named car the active one (the mode bar's Drive picks the nearer of the two);
     the car he leaves stays parked where it stands */
  function activate(k, drive) {
    if (!cars[k] || k === active) return false;
    const curV = cars[active]; curV.x = drive.st.x; curV.z = drive.st.z; curV.th = drive.st.th;
    cur().door(0); cur().door2(0); cur().see(false, 'me'); cur().see(false, 'npc');
    active = k; parkInactive();
    const v = cars[k]; drive.teleport(v.x, v.z, v.th); drive.park(true);
    return true;
  }
  return { proxy, ceo, taxi, trySwap, hint, update, snap, restore, activate, get active() { return active; },
    pos: (k) => ({ x: cars[k].x, z: cars[k].z, th: cars[k].th }) };
}
