// Local datums match the existing tangent plots in future-city.js and volcano.js.
// Everything is evaluated from world time: pausing/hiding a cell never queues work.
import {Color} from '../phase1/vendor/three.module.js';

const {PI, sin, cos, atan2, hypot} = Math;
const ease = (t, a, b) => {
  const p = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
// Both districts face the southern fill light. Match volcano.js's painted
// bounce light in linear RGB, no emissive shader or additional light source.
const tint = (hex, gain=2.15) => new Color(hex).multiplyScalar(gain);
const ivory = tint(0xfff3d5), ink = tint(0x264463), brass = tint(0xffbd40, 2.95);
const flame = tint(0xff622e, 3.47), glass = tint(0x00a6bb), frost = tint(0xabffed);
const steel = tint(0x537487), smithy = tint(0x8a462d);
const basalt = tint(0x574450, 2.32), ashstone = tint(0x725c63, 2.18);
const rust = tint(0xa8613d, 2.45), rustLight = tint(0xc68653, 2.17);
const forgeWood = tint(0x85634f, 1.88), sootyMetal = tint(0x4d6476, 2.33);
const charcoal = tint(0x413954), copper = tint(0xfc9044), jade = tint(0x65cfc8);

// Rooftop charging stations on the residential crescent, south of the eastbound
// air lane. An upper express lane would cross the needle and obscure its pickup.
const W = [-1.128, .716, .136], E = [.766, .854, .752];
function relay(rig, time, lod) {
  const t = time % 20;
  const go = ease(t, 3.35, 7.85), back = ease(t, 12.25, 17.68), p = go - back;
  const lift = ease(t, 2.3, 4.18) - ease(t, 7.12, 8.68)
    + ease(t, 10.95, 13.3) - ease(t, 16.86, 18.64);
  const x = W[0] + p * (E[0] - W[0]);
  const y = W[1] + p * (E[1] - W[1]) + lift * (.744 + .21 * sin(PI * p));
  const z = W[2] + p * (E[2] - W[2]) + (t < 10 ? .818 : .58) * sin(PI * p);
  const turn = ease(t, 9.6, 11.74) + ease(t, 18.65, 19.95);
  const yaw = -.315 - PI * turn - (t < 10 ? .58 : .44) * cos(PI * p) * lift;
  const charging = t > 18.66 || t < 2.22;
  for (let i = 0; i < 2; i++) {
    const [px, py, pz] = i ? E : W;
    const sign = i ? 1 : -1;
    rig.frame(px, py, pz);
    rig.box(ink, 0, -.183, -.045, .15, .326, .164);
    rig.box(ivory, 0, -.069, 0, .482, .068, .399);
    rig.box(glass, 0, -.018, 0, .428, .035, .342);
    if (lod) {
      const lit = i ? t > 6 && t < 11 : charging;
      for (const s of [-1, 1]) {
        rig.box(lit ? brass : frost, 0, .004, s * .133, .346, .009, .029);
        rig.box(ink, s * .17, -.018, 0, .031, .029, .17);
      }
      // Paired hydraulic doors slide apart before the parcel rises / lowers.
      const open = i ? ease(t, 8.75, 9.21) - ease(t, 10.58, 11.03)
                     : ease(t, .1, .56) - ease(t, 2.56, 3.1);
      for (const s of [-1,1])
        rig.box(ivory, s * (.053 + open * .093), .006, 0, .099, .012, .184);
      rig.box(ink, sign * .208, .04, .16, .041, .143, .048);
      rig.box(lit ? brass : glass, sign * .208, .126, .16, .054, .036, .061);
    }
  }
  const parcel = ease(t, .59, 1.86) - ease(t, 9.24, 10.55);
  if (parcel > 0) {
    rig.frame(x, y + .012 + .06 * parcel, z, -.315 * lift);
    rig.box(flame, 0, 0, 0, .143, .12 * parcel, .122);
    if (lod) rig.box(brass, 0, 0, 0, .034, .124 * parcel, .125);
  }
  rig.frame(x, y + .199, z, yaw);
  rig.box(ivory, 0, 0, 0, .297, .13, .172);
  rig.box(ink, .112, .025, 0, .122, .079, .145);
  rig.box(flame, -.114, .053, 0, .083, .046, .171);
  rig.box(lift ? frost : brass, .169, -.019, 0, .026, .027, .102);
  for (const s of [-1, 1]) {
    rig.box(steel, 0, .018, 0, .491, .037, .047, 0, s * .772);
    if (lod) {
      rig.box(ink, 0, -.12, .1*s, .036, .148, .018, .1*s);
      rig.box(ivory, 0, -.182, .107*s, .157, .026, .036);
    }
    for (const h of [-1, 1]) {
      rig.box(s === 1 ? glass : flame, s*.174, .04, h*.17, .085, .06, .085);
      rig.box(ink, s*.174, .085, h*.17, .219, .014, .039, 0, time * 9 * s * h);
      if (lod === 2) rig.box(frost, s*.174, .084, h*.17, .034, .012, .205, 0, time * 9 * s * h);
    }
  }
  return charging ? 'charge' : t < 8.68 ? 'outbound' : t < 11 ? 'deliver' : 'return';
}

// Ore travels downslope along the eastern buttress, clear of the central
// geyser, the west-side airstrip and the south rim's lookout boardwalk.
const AX = 1.785, AZ = -.53, BX = 1.075, BZ = 1.83;
const length = hypot(BX - AX, BZ - AZ), heading = atan2(AZ - BZ, BX - AX);
const hi = 1.717, lo = 1.045;
function operator(rig, x, y, z, reach, wave) {
  // Stand on the outer side of the two decks, clear of the diagonal brace.
  const u = .183, v = -.24;
  rig.person(x + u*cos(heading) + v*sin(heading), y, z - u*sin(heading) + v*cos(heading),
    heading - 2.24, jade, brass, {size:.91, reach:reach*.77, lean:reach*.24, wave});
}
function smelter(rig, time, lod) {
  const t = (time + 3) % 25;
  const p = ease(t, 2.57, 9.29) - ease(t, 14.15, 22.25);
  const tip = ease(t, 9.6, 10.56) - ease(t, 12.56, 13.76);
  const ore = ease(t, .26, 1.91) - ease(t, 10.27, 11.18);
  const heat = ease(t, 10.95, 11.96) - ease(t, 19.4, 22);
  const head = (ease(t, 12.7, 13.06) - ease(t, 13.11, 14))
             + (ease(t, 15.12, 15.48) - ease(t, 15.55, 16.43));
  rig.frame(AX, 0, AZ, heading);
  // Work is a warm accent; the scaffold itself should disappear into the cape.
  // Keep the mine's narrow iron rails well below the orange lava's brightness.
  const tilt = atan2(lo - hi, length);
  for (const s of [-1,1])
    rig.box(s < 0 ? sootyMetal : rustLight,length/2,(hi+lo)/2,s*.107,hypot(length,hi-lo),.025,.023,0,0,tilt);
  for (const i of [0,1]) {
    const d = i * length, h = i ? lo : hi;
    const deck = h - .83;
    // Wellheads built in dark, irregular strata; cooler toe and chamfered
    // working lip instead of a broad square sheet of painted metal.
    rig.box(basalt,d-.047,deck-.173,0,i?.62:.61,.299,i?.54:.58,0,.07);
    rig.box(ashstone,d+.01,deck-.071,0,i?.723:.67,.115,.623,0,-.033);
    for(const s of [-1,1]) {
      rig.box(basalt,d+.015*s,deck-.346,s*.186,.367,.44,.156,0,s*.28);
      rig.box(forgeWood,d+.02,deck,s*.217,i?.66:.563,.038,.226);
      // Slim slightly splayed trestles with bolted knees. Distinguish the
      // uphill loading gantry (open bracing) from the forge portal (thick rib).
      rig.box(i?rust:sootyMetal,d,h-.407,s*.211,i?.059:.065,.82,.054,-s*.112);
      if(lod) {
        rig.box(i?charcoal:rust,d-.116,h-.527,s*.234,.034,.539,.041,0,0,-.422);
        rig.box(rustLight,d,h-.207,s*.195,.088,.057,.081);
        rig.box(ashstone,d+.15,deck-.01,s*.259,.111,.105,.108);
      }
    }
    rig.box(i?sootyMetal:rust,d,h+.043,0,i?.136:.113,.127,.523);
    rig.box(rustLight,d,h+.116,0,.096,.031,.462);
    if(i===1) {
      // Low furnace cowl + chimney, clear of the moving counterweight.
      rig.box(charcoal,d+.292,h-.303,-.173,.087,.347,.088,0,0,-.067);
      rig.box(ashstone,d+.278,h-.125,-.173,.108,.034,.105);
    } else {
      rig.box(rust,d-.146,h+.015,.018,.265,.036,.512,0,0,.113);
    }
    rig.box(i ? (heat>.1 ? flame : rustLight) : (ore>.5 ? brass : rustLight),d,h+.164,0,.061,.058,.066);
  }
  // Ore hopper and funnel; the lower station consumes the load with two blows.
  rig.box(smithy, -.243,hi-.535, 0,.197,.56,.277);
  rig.box(rustLight,-.243,hi-.255,0,.233,.062,.309);
  rig.box(charcoal,-.243,hi-.177,0,.145,.116,.251);
  // The feeder extends while the bucket is parked. Retract before departure.
  const feed = ease(t, 0, .4) - ease(t, 1.94, 2.44);
  rig.box(rustLight,-.171+.063*feed,hi-.139,0,.142+.126*feed,.042,.109,0,0,-.17);
  rig.box(ink,length+.122,lo-.683,0,.426,.26,.364);
  rig.box(heat>.04 ? flame : smithy,length+.122,lo-.534,0,.34,.055,.271);
  rig.box(charcoal,length+.275,lo-.349-.119*head,0,.081,.122,.326);
  rig.box(rustLight,length+.275,lo-.261-.119*head,0,.046,.093,.099);
  if(lod){
    rig.box(ink,length+.275,lo-.191,0,.052,.324,.063);
    rig.box(steel,length+.138,lo-.037,0,.319,.042,.052);
    for(let j=0;j<4;j++)rig.box(heat>j/4 ? brass : smithy, length+.26-.092*j,lo-.657,.186,.051,.117,.024);
    for (const s of [-1,1])rig.box(rust,length+.122,lo-.507,s*.16,.425,.058,.038);
  }
  const d = p * length, h = hi+(lo-hi)*p;
  rig.box(ink,d,h-.008,0,.246,.067,.265,0,0,tilt);
  for(const s of [-1,1]) {
    rig.box(sootyMetal,d,h-.169,s*.148,.042,.32,.025);
    if (lod) rig.box(ink,d,h-.332,s*.148,.085,.065,.046);
  }
  // Carry the ore down, tip it at the furnace and climb back empty.
  const a=-tip*1.08;
  rig.box(copper,d,h-.332,0,.246,.178,.258,0,0,a);
  rig.box(rustLight,d+.066*tip,h-.332+.082*cos(a),0,.275,.041,.274,0,0,a);
  if(ore>0) {
    const fall=ease(t,10.26,11.18);
    rig.box(brass,d+.136*tip,h-.21-.266*fall,0,.152*ore,.078*ore,.174*ore);
    if(lod)for(const s of [-1,1])
      rig.box(flame,d+.136*tip+s*.045*ore,h-.166-.266*fall,s*.028,.078*ore,.082*ore,.084*ore,0,.32,s*.41);
  }
  if(lod===2) {
    operator(rig, AX, hi-.811, AZ, feed, 0);
    operator(rig, BX, lo-.811, BZ, heat, head);
  }
  return t<2.57 ? 'load' : t<9.6 ? 'descend' : t<14.15 ? 'tip' : t<22.25 ? 'return' : 'idle';
}

export const industryScenes = [
  {id:'future-relay',anchor:[73,-31,10.18],radius:2.7,capacity:52,step:relay},
  {id:'ember-cable',anchor:[-168,-32,10.18],radius:3.1,capacity:98,step:smelter}
];
