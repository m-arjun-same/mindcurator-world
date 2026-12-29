/* Mind Curator World — the people of Handover (js/in/handover.js, same local metres). The manager stands in the limestone
   lobby inside the timber entrance; her tour: the step on the wall, the note by the bench at the back, and the stair up
   to the hall and the bridge. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 0.1;
export default (ctx) => hostScene(ctx, { id: 'handover', far: 10, fy: FY, room: [12.1, 18.7, -10, 6.4],
  manager: { model: 'manager-woman', post: [13.7, 1.7], door: [12.1, 1.0], height: 1.68 }, back: [[14.2, 1.5]],
  stops: [
    { key: 't1', path: [[16.7, 1.3]], at: [18.7, 0.2], lookY: 1.8 },
    { key: 't2', path: [[14.4, 1.2]], at: [13.6, -10], lookY: 1.75 },
    { key: 't3', path: [[15.6, 1.0]], at: [16.2, -4.4], lookY: 2.4 }] });
