/* Mind Curator World — the people of Go-Live (js/in/go-live.js, same local metres). The manager stands in the launch hall
   between the door and the long stone desk; her tour: the step on the stele behind the desk, the invoice, the domain,
   and the lift in the core that goes up to the terraces. Someone works behind the desk. */
import { hostScene } from './_host.js?v=221roadclear1';

const FY = 0.34;
export default (ctx) => hostScene(ctx, { id: 'go-live', far: 12, ask: 4.5, fy: FY, room: [-26, 26, -26, 26],
  manager: { model: 'manager-woman', post: [3.4, 21.4], door: [0, 26], height: 1.68 }, back: [[10.8, 17.0], [6.0, 20.2]],
  stops: [
    { key: 't1', path: [[4.6, 19.6]], at: [0, 13.2], lookY: 2.0 },
    { key: 't2', path: [[-5.5, 19.8], [-8.6, 18.3]], at: [-8.6, 15.7], lookY: 1.8 },
    { key: 't3', path: [[-5.5, 19.8], [5.5, 19.8], [8.6, 18.3]], at: [8.6, 15.7], lookY: 1.8 },
    { key: 't4', path: [[10.8, 17.0], [10.2, 13.2]], at: [0, 0], lookY: 5 }],
  desks: [{ model: 'office-staff-woman-28', chair: [-2.2, 16.72], face: 0, stand: true, top: FY + 1.092, reach: 0.5, see: 6, height: 1.66 }] });
