/* Pure ride logic, shared by js/rides.js and qa/rides.test.mjs.
   The bug this guards: while riding he is still "on foot" (pinned to the seat), and the main loop
   used to zero the drive input every frame in that state, so the cycle and motorcycle never got
   any throttle or steering. Ride input now comes from the walk controls he is actually holding.
   stepSpeed is ported from Slop New York's driveSpeed (mrdoob/slop-newyork, MIT): power-limited
   acceleration, rolling resistance, quadratic drag, coast/brake deceleration without crossing zero. */
export function rideInput(walk) {
  const mx = walk.mx || 0, my = walk.my || 0;
  return { gas: Math.max(0, my), brake: Math.max(0, -my, walk.brake ? 1 : 0), steer: -mx };
}
export function stepSpeed(drive, speed, throttle, dt) {
  if (speed * throttle < 0 && Math.abs(speed) < 0.05) speed = 0;
  const braking = speed * throttle < 0;
  const magnitude = Math.abs(speed);
  const deceleration = drive.rolling + (!throttle ? drive.coast : braking ? Math.abs(throttle) * drive.brake : 0);
  const coasting = Math.max(0, magnitude - deceleration * dt) / (1 + drive.drag * magnitude * dt);
  if (!throttle || braking) return Math.sign(speed) * coasting;
  const limit = throttle < 0 ? drive.reverseSpeed : drive.speed;
  let acceleration = drive.acceleration;
  if (drive.powerSpeed) acceleration *= drive.powerSpeed / Math.max(drive.powerSpeed, magnitude);
  return Math.sign(throttle) * Math.min(Math.max(limit, coasting), coasting + Math.abs(throttle) * acceleration * dt);
}

/* Helicopter spool + lift, pure so qa can prove it: rotors reach lift speed in
   about a second, and holding Up OR Forward lifts (arcade-simple, Jai could not
   get it off the ground with Shift-only). */
export function heliLift(spool, up, gas, dt) {
  const s = spool + (1 - spool) * (1 - Math.exp(-0.9 * dt));
  return { spool: s, lift: s > 0.55 && !!(up || gas > 0.3) };
}
