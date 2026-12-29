/* Mind Curator World — the people of the Studio (js/interior-studio.js, same local metres). The manager stands in the hall
   inside the doors; his tour: the live work under the deck, the packages, how to reach the studio, the stair up to the
   lounge and the process. Someone works seated at the curved reception desk; another at the long table up on the deck. */
import { hostScene } from './_host.js?v=221roadclear1';

const UP = 4.6;
export default (ctx) => hostScene(ctx, { id: 'studio', far: 11, ask: 4.5, fy: 0.02, room: [-14, 20, -12, 13.2],
  manager: { model: 'manager-m', post: [3.0, 9.4], door: [3.0, 13.2], height: 1.78 },
  stops: [
    { key: 't1', path: [[4.8, 8.6], [4.8, -5.0], [1.2, -6.2]], at: [-0.8, -12], lookY: 2.0 },
    { key: 't2', path: [[4.8, -5.2], [12.4, -4.5]], at: [20, -4.2], lookY: 2.2 },
    { key: 't3', path: [[16.6, 3.0], [16.8, 9.4]], at: [15.3, 13.2], lookY: 2.2 }  /* east of the aquarium stair */,
    { key: 't4', path: [[5.0, 9.6]], at: [-13, 3.5], lookY: 2.4 }],
  desks: [
    { model: 'office-staff-man-30', chair: [-6.7, 2.95], face: 0, top: 1.1, reach: 0.78, see: 6, height: 1.76 }  /* seated behind the curved reception island, laptop on its top */,
    { model: 'office-staff-woman-28', far: 2.6, fy: UP + 0.022, chair: [11, -8.3], face: Math.PI, top: UP + 0.755, reach: 0.62, height: 1.66 }] });
