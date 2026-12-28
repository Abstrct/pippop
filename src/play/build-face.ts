/* A magnetic face with two choices either side. Pieces swap places, so a child
 * can always get the old smile back. The centre button has a trick of its own. */
import * as T from 'three';
import { audio } from '../core/audio';
import { blob, ease, geo, heartGeo, part, plastic, reducedMotion, starGeo, P } from '../world/kit';
import { band, block, cast, cord, joint, oval, sides, turned } from '../world/craft';
import { recall, remember, favouriteColour } from './memory';
import type { Activity, PlayContext, Point, Touch } from './types';

const { sin, cos, PI, abs, min } = Math;
const clamp = T.MathUtils.clamp;
const pulse = (n: number) => sin(PI * clamp(n, 0, 1));
const ink = 0x28183f, cream = 0xfff9e6, gold = 0xffbb19, ruby = 0xff2048;
const blue = 0x0679ed, berry = 0xea3781, purple = 0x7736d4;
const rows = [4.36, 2.66, .96], colours = [purple, blue, berry];
const pegX = 3.28;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const star = (c: number, x: number, y: number, z: number, size: number) =>
  part(starGeo(), plastic(c), x, y, z, size);
const heart = (c: number, x: number, y: number, z: number, size: number) =>
  part(heartGeo(), plastic(c), x, y, z, size);

function stand(root: T.Group, s: number) {
  const stand = joint(root, s * pegX, 0, 0);
  const shadow = blob(1.06); shadow.position.y = .021; stand.add(shadow);
  stand.add(cast('face-rack', g => {
    g.add(turned(0xff922d, [[0,.022],[.845,.022],[.887,.092],[.88,.16],[.767,.287],[0,.287]], 28),
      band(cream,.176,.826,.043,28), block(0xffae41,0,2.61,-.257,.76,4.95,.51,.23),
      block(0xffd26b,0,2.64,-.008,.48,4.68,.04));
  }));
  return rows.map((y, i) => {
    const socket = joint(stand, 0, y, 0);
    socket.userData.pick = 'rack' + i + s;
    socket.add(cast('face-socket-' + i, g => {
      g.add(part(geo.cyl(.816,.792,.247,40),plastic(colours[i])).rotateX(PI / 2),
        part(geo.ring(.748,.071,36),plastic(colours[i]),0,0,.134),
        part(geo.cyl(.703,.703,.089,40),plastic(cream),0,0,.118).rotateX(PI / 2));
    }));
    return socket;
  });
}

function cap(g: T.Group, n: number) {
  if (!n) {
    g.add(cast('face-beanie', h => {
      const dome = new T.SphereGeometry(1,32,12,0,PI*2,0,PI/2);
      h.add(part(dome,plastic(blue),0,-.029,0,.96,.748,.82),
        part(new T.SphereGeometry(1,13,12,PI*.28,PI*.44,0,PI/2),plastic(0x29beff),0,-.029,0,.972,.757,.832),
        oval(ruby,0,-.069,.485,1.134,.142,.83,24),
        star(gold,0,.296,.832,.418),
        oval(gold,0,.747,0,.152,.145,.152));
    }));
    const rotor = joint(g,0,.91,0);
    rotor.add(cast('face-propeller', h => {
      for (const s of sides) {
        h.add(oval(s < 0 ? 0x04d5b4 : gold, s*.448,0,0,.467,.078,.17,16).rotateX(.24*s));
      }
      h.add(oval(ruby,0,0,0,.175,.128,.17));
    }));
    return rotor;
  }
  if (n === 1) {
    g.add(cast('face-bunny', h => {
      for (const s of sides) {
        const ear = joint(h,s*.493,.57,0);
        ear.rotation.z = -s * (s < 0 ? .42 : .23);
        ear.add(oval(cream,0,0,0,.333,.774,.202,22),
          oval(0xff7ba3,0,.045,.114,.185,.584,.108,18));
      }
      h.add(oval(berry,0,-.048,.033,1.12,.154,.66),
        oval(ruby,-.677,.095,.438,.274,.157,.108).rotateZ(-.48),
        oval(ruby,-.225,.108,.489,.259,.157,.11).rotateZ(.33),
        oval(gold,-.436,.047,.57,.134));
    }));
  } else {
    g.add(cast('face-magician', h => {
      h.add(part(geo.cyl(.704,.626,.886,30), plastic(0x43269c),0,.437),
        band(0x7354ed,.877,.685,.056,26),
        part(geo.cyl(.67,.657,.268,30),plastic(ruby),0,.198),
        oval(purple,0,0,0,1.053,.149,.866),
        star(gold,0,.282,.692,.472));
    }));
  }
}

function spectacles(g: T.Group, n: number) {
  const pupils: T.Group[] = [], whites: T.Object3D[] = [];
  if (n === 2) {
    g.add(cast('face-hearts', h => {
      h.add(block(ruby,0,0,0,2.041,.12,.14));
      for (const s of sides) {
        const frame = joint(h,s*.621,0,0);
        frame.rotation.z = s * .096;
        frame.add(heart(ruby,0,0,0,1.025),heart(0x452371,0,.011,.079,.8),
          oval(0xffd6ed,-.18,.136,.204,.091,.046,.021).rotateZ(.59),
          oval(0xffd6ed,-.064,.195,.204,.031));
      }
    }));
  } else {
    if (n === 1) g.add(cast('face-specs', h => {
      h.add(block(0xed8128,0,.018,.017,2.193,.108,.096));
      for (const s of sides) h.add(part(geo.ring(.48,.085,32),plastic(blue),.579*s,0,.095),
        part(geo.ring(.404,.021,28),plastic(0x66f5ff),.579*s,0,.134),
        oval(gold,s*1.08,0,.17,.083));
    }));
    for (const s of sides) {
      const eye = joint(g,s*.565,0,.019);
      if (!n) g.add(oval(0x723b35,s*.632,.526,0,.206,.062,.052).rotateZ(-s*.24));
      eye.add(oval(P.white,0,0,0,.407,n ? .422 : .478,.198,20));
      const iris = joint(eye,0,0,.159);
      iris.add(cast('face-iris', h => {
        h.add(oval(ink,0,0,0,.267,.326,.1,18),
          oval(P.white,-.088,.118,.092,.071,.093,.023,12),
          oval(0x8fceff,.095,-.103,.096,.042,.045,.016,10));
      }));
      pupils.push(iris); whites.push(eye);
    }
  }
  return { pupils, whites };
}

function mouth(g: T.Group, n: number) {
  if (!n) {
    g.add(cast('face-wide-grin', h => {
      const shape = new T.Shape();
      shape.moveTo(-.786,.204);
      shape.quadraticCurveTo(0,-.036,.786,.204);
      shape.bezierCurveTo(.581,-.629,-.581,-.629,-.786,.204);
      h.add(part(new T.ExtrudeGeometry(shape, {
        depth:.073, bevelSize:.057, bevelThickness:.041, bevelSegments:3,
      }),plastic(0x611933)),
      oval(0xff5679,0,-.235,.119,.434,.167,.052));
      for (const s of sides) h.add(block(cream,s*.15,.044,.103,.296,.206,.116,.059));
    }));
  } else if (n === 1) {
    g.add(cast('face-bill', h => {
      h.add(oval(0xf4620e,0,-.163,0,.731,.188,.429),
        oval(0x922d20,0,-.052,.061,.787,.148,.526),
        oval(0xff8b0a,0,.092,.133,.915,.231,.567,24));
      for (const s of sides) h.add(oval(0xaf3911,.215*s,.212,.605,.062,.041,.06));
    }));
  } else {
    g.add(cast('face-whiskers', h => {
      h.add(part(geo.smile(),plastic(ink),0,-.137,.056,.349,.249,.273).rotateZ(PI));
      for (const s of sides) {
        h.add(oval(0x421f4b,s*.34,.079,.114,.43,.226,.236,20).rotateZ(-s*.285),
          cord(0x421f4b,.105,[[s*.469,.025,.104],[s*.831,-.045,.076],[s*.99,.103,.06],[s*.971,.194,.042]],12),
          oval(0x421f4b,s*.972,.207,.045,.106));
      }
    }));
  }
}

// Each row has exactly three real pieces, including the one on the face.
function feature(root: T.Group, row: number, n: number) {
  const g = joint(root);
  g.userData.pick = 'piece' + (3 * row + n);
  const rotor = row === 0 ? cap(g, n) : undefined;
  const eyes = row === 1 ? spectacles(g, n) : undefined;
  if (row === 2) mouth(g, n);
  return {
    g, row, n, rotor, eyes, slot: n === 1 ? -1 : n === 2 ? 1 : 0,
    from: v(), size: 1, start: -10, arrived: true,
  };
}
type Piece = ReturnType<typeof feature>;

export function make(ctx: PlayContext): Activity {
  const { root } = ctx;
  const racks = sides.map(s => stand(root, s));
  const shade = blob(2.84); shade.position.y = .026; root.add(shade);
  const feet = sides.map(s => {
    const shoe = joint(root,.791*s,.312,.218);
    shoe.rotation.y = s*.24;
    shoe.add(cast('face-shoe', g => {
      g.add(oval(blue,0,.31,-.234,.512,.587,.58),
        oval(cream,0,-.138,.116,.712,.173,.875),
        oval(ruby,0,.056,.105,.714,.367,.874,22),
        oval(0xff4054,0,.123,.243,.687,.32,.777,20));
      for (const z of [.56,.756]) g.add(oval(cream,0,.412-(z-.56)*.303,z,.253,.05,.071).rotateX(.3));
    }));
    return shoe;
  });
  const head = joint(root,0,2.48,0);
  head.userData.pick = 'face';
  head.add(cast('face-mango', g => {
    g.add(oval(0xffc22d,0,0,0,1.887,1.843,1.024,44));
    for (const s of sides) {
      g.add(oval(0xff9824,1.737*s,.051,-.047,.437,.522,.357,20),
        oval(0xff795a,1.865*s,.039,.193,.219,.334,.108,16));
      const cheek = joint(g,s*1.16,-.371,.789);
      cheek.rotation.y = .41*s;
      cheek.add(oval(0xff8460,0,0,0,.318,.195,.076),
        oval(0xffc796,-.078,.046,.078,.054,.034,.016,10),
        oval(0xffc796,.044,.087,.078,.027,.025,.016,8));
    }
  }));
  const button = joint(head,0,-.102,1.079);
  button.userData.pick = 'honk';
  const spring = cast('face-spring', g => {
    g.add(part(geo.cyl(.106,.133,1,20),plastic(0xff9426)),
      oval(ruby,0,-.5,0,.242,.142,.242));
    for (let i=0;i<5;i++) g.add(band(i%2 ? 0xff6338 : gold, i*.149-.309, .154-i*.008, .046, 20));
  });
  const seat = button.position.clone(), axis = v(0,1,0), offset = v();
  spring.userData.pick = 'honk';
  head.add(spring);
  const noses = [0,1,2,3].map(i => {
    const mesh = cast('face-button-' + i, g => {
      if (!i) g.add(oval(ruby,0,0,0,.395,.364,.377,26),
        oval(0xffadb6,-.108,.12,.322,.09,.058,.022).rotateZ(.55));
      else if (i === 1) g.add(heart(0xff367c,0,0,.094,.628),
        oval(0xffc9d3,-.128,.127,.19,.068,.031,.025).rotateZ(.34));
      else if (i === 2) {
        g.add(oval(0xff789d,0,0,0,.462,.288,.227,22));
        for (const s of sides) g.add(oval(0xa8215c,.162*s,.002,.207,.071,.101,.029));
      } else g.add(star(0x0daffc,0,0,.08,.67), star(0x62eeff,0,0,.153,.436));
    });
    button.add(mesh); return mesh;
  });

  const pieces = Array.from({length:9}, (_,i) => feature(root, Math.floor(i/3), i%3));
  // A squeeze of the eyes and a smile underneath the magnets, even mid-swap.
  const closed = cast('face-closed', g => {
    for (const s of sides) {
      g.add(part(geo.smile(),plastic(ink),s*.561,.54,.936,.236,.142,.212).rotateY(s*.25));
    }
  });
  const smile = part(geo.smile(),plastic(ink),0,-.811,.95,.41,.194,.273).rotateZ(PI);
  head.add(closed, smile);
  const colour = favouriteColour(0xff4098);
  const sparkles = Array.from({ length: 6 }, (_,i) => {
    const m = star(i%2 ? colour : gold,0,0,0,.25);
    m.castShadow = false; root.add(m); return m;
  });
  const worn = [v(0,1.64,.12),v(0,.54,.922),v(0,-.867,.899)];
  const target = v(), gaze = new T.Vector2(), eyes = new T.Vector2();
  const tug = new T.Vector2();
  let hand: { id: number; piece?: Piece; honk: boolean; moved: boolean; at: T.Vector3 } | null = null;
  let time = 0, lookAt = -10, nose = 0, pressed = -10, snap = -10, party = -10;
  let turns = 0;
  const changed = new Set<number>();
  // Both magnets on each rack are real choices. Restore the arrangement
  // on the racks too, so that swapping back still works on a later visit.
  const saved = recall('face');
  if (Array.isArray(saved) && saved.length === 10 &&
      Number.isInteger(saved[9]) && saved[9] >= 0 && saved[9] < noses.length &&
      [0,3,6].every(i => {
        const row = saved.slice(i,i+3);
        return row.includes(-1) && row.includes(0) && row.includes(1);
      })) {
    pieces.forEach((p,i) => { p.slot = saved[i]; });
    nose = saved[9];
    // A silent nod from the face the child already knows.
    snap = 0;
  }
  function save() {
    remember('face',[...pieces.map(p => p.slot), nose]);
  }
  function slot(row: number, s: number) { return pieces.find(piece => piece.row === row && piece.slot === s)!; }
  function next() { return slot(turns % 3, turns % 2 ? 1 : -1); }

  function pick(p: Touch) {
    if (p.key.startsWith('piece')) return pieces[Number(p.key.slice(5))];
    if (p.key === 'honk') return;
    if (p.key.startsWith('rack')) return slot(Number(p.key[4]), Number(p.key.slice(5)));
    if (abs(p.x) > 2.27 && abs(p.x) < 4.36 && p.y > -.13 && p.y < 5.42) {
      return slot(clamp(Math.round((4.36-p.y)/1.7),0,2), Math.sign(p.x));
    }
    if (abs(p.x) < .634 && abs(p.y-2.22)<.446) return;
    if (p.key === 'face') return slot(p.y > 3.52 ? 0 : p.y > 2.36 ? 1 : 2, 0);
    return next();
  }
  function look(p: Point) {
    lookAt = time;
    gaze.set(clamp(p.x/2.74,-1,1), clamp((p.y-2.73)/2.56,-1,1));
  }
  function send(piece: Piece, side: number, silent = false) {
    piece.slot = side;
    piece.from.copy(piece.g.position);
    piece.start = time;
    piece.size = piece.g.scale.x;
    piece.arrived = silent;
  }
  function swap(piece: Piece, side: number) {
    const incoming = piece.slot ? piece : slot(piece.row, side);
    const outgoing = slot(piece.row,0);
    send(outgoing,incoming.slot);
    send(incoming,0);
    turns++;
    changed.add(piece.row);
    save();
    audio.material('rubber',.43);
  }
  return {
    receive:kind=>({
      action:'bounce',size:.81,returnToPocket:true,
      to(out){button.localToWorld(out.set(0,.241,.514));},
      onLand(){
        // Honk the spring without moving a piece a child has arranged.
        pressed=party=time;
        if(!hand){tug.set(.23,-.37);look({x:0,y:1.31});}
        audio.chime(kind==='pig'?'squeak':'boing');
      },
    }),
    hover: look,
    down(p) {
      if (hand) return;
      look(p);
      const piece = pick(p);
      if (!piece) tug.set(0,0);
      hand = { id:p.id, piece, honk:!piece, moved:false, at:v() };
    },
    move(p) {
      if (!hand || p.id !== hand.id) return;
      look(p);
      if (!hand.moved && Math.hypot(p.dx,p.dy)<.26) return;
      hand.moved = true;
      if (hand.honk) tug.set(p.dx,p.dy).clampLength(0,1.18);
      else hand.at.set(clamp(p.x*.924,-3.16,3.16),clamp(p.y+.38,.81,4.6),1.79);
    },
    up(p, cancel) {
      if (!hand || p.id !== hand.id) return;
      const { piece, moved } = hand;
      hand = null;
      if (piece) {
        if (cancel || (moved && piece.slot && p.x * piece.slot > 2.55 && abs(p.y - rows[piece.row]) < .98)) {
          if (moved) send(piece, piece.slot, true);
          return;
        }
        swap(piece, moved && abs(p.x) > .53 ? Math.sign(p.x) : turns % 2 ? 1 : -1);
      } else if (cancel) tug.set(0,0);
      else {
        nose = (nose + 1) % noses.length;
        pressed = time;
        save();
        audio.chime(nose === 2 ? 'squeak' : 'boing');
      }
    },
    tick(t,dt) {
      time = t;
      const still = reducedMotion(), rest = still ? 0 : t;
      const k = still ? 1 : 1 - Math.exp(-19*dt);
      if (t - lookAt > 1.45) gaze.set(0,0);
      eyes.lerp(gaze,k);
      const jump = still ? 0 : pulse((t-party)/.72);
      const nod = still ? 0 : pulse((t-snap)/.29);
      const honk = still ? 0 : pulse((t-pressed)/.44);
      const wobble = .032*sin(rest*2.48) + .126*jump*sin(rest*9) + .073*honk;
      head.position.y = 2.48 + .34*jump - .133*nod + .042*sin(rest*1.8);
      head.rotation.set(-.049*eyes.y + .08*nod,.075*eyes.x,wobble);
      feet.forEach((shoe,i) => {
        shoe.position.y = .312 + jump * (.25 + .14*sin(rest*10+i*PI));
        shoe.rotation.z = (i ? .18 : -.18)*jump;
      });
      noses.forEach((m,i) => { m.visible = i === nose; });
      const age = t - pressed;
      const pull = hand?.honk ? 1 : still || age > .73 ? 0 : Math.exp(-7.9*age)*cos(21*age);
      offset.set(tug.x*pull,tug.y*pull,.31*tug.length()*abs(pull));
      button.position.copy(seat).add(offset);
      spring.visible = offset.lengthSq() > .027;
      if (spring.visible) {
        spring.position.copy(seat).addScaledVector(offset,.5);
        spring.scale.y = offset.length();
        spring.quaternion.setFromUnitVectors(axis,offset.normalize());
      }
      button.scale.setScalar(hand?.honk ? .84 : 1+.27*honk);
      const blink = still ? 0 : pulse(((t+.52)%3.63)/.172);
      closed.visible = smile.visible = false;
      for (const piece of pieces) {
        const { g, slot:s, n, row } = piece;
        const held = hand?.piece === piece ? hand : null;
        const active = held?.moved;
        const rack = s && racks[s<0?0:1][row];
        if (rack) rack.position.z = held ? -.079 : 0;
        const u = still ? 1 : clamp((t-piece.start)/.413,0,1);
        const tilt = !row && n===2 ? -.127 : 0;
        const inRack = s && !active;
        const size = !inRack ? 1 : row===0 ? .536 : row===1 ? .506 : .612;
        if (active && held) {
          g.position.lerp(held.at,k);
          g.scale.setScalar(g.scale.x+(.82-g.scale.x)*k);
          g.rotation.set(0,0,tilt+.05*sin(rest*7));
        } else {
          if (s) target.set(pegX*s, rows[row] - (row === 0 ? .232 : 0), held ? .258 : .33);
          else {
            target.copy(worn[row]); head.localToWorld(target); root.worldToLocal(target);
          }
          const arc = pulse(u);
          g.position.lerpVectors(piece.from,target,ease.inOut(u));
          g.position.y += (s ? -.48 : min(.67,4.91-g.position.y))*arc;
          g.position.z += (s ? .38 : 1.05)*arc;
          g.rotation.set(s?0:head.rotation.x,s?0:head.rotation.y,tilt+(s?0:wobble)+arc*.26*(s||-1));
          g.scale.setScalar((piece.size + (size - piece.size)*ease.out(u)) * (held ? .91 : 1));
          if (u===1 && !piece.arrived) {
            piece.arrived = true;
            if (!s) {
              snap = t;
              if (changed.size === 3) {
                changed.clear(); party=t; ctx.sound('giggle');
              } else if (row===2 && n===1) ctx.sound('duck');
              else audio.material('metal',.44);
            }
          }
        }
        if (!s && (active || u < .64)) {
          if (row === 1) closed.visible = true;
          if (row === 2) smile.visible = true;
        }
        if (row === 2 && !s) {
          g.scale.y *= 1 + .18*honk;
          if (n === 2) g.rotation.z += .159*(honk + jump)*sin(rest*25);
        }
        if (piece.rotor && !still) piece.rotor.rotation.y += dt*(s ? 1.2 : 3.6+23*jump+14*honk);
        if (piece.eyes) {
          for (const white of piece.eyes.whites) white.scale.y = s ? 1 : 1-.923*blink;
          for (const iris of piece.eyes.pupils) {
            iris.position.x = s ? 0 : eyes.x*.074;
            iris.position.y = s ? 0 : eyes.y*.077;
          }
        }
      }
      const cheer = t-party;
      sparkles.forEach((m,i) => {
        m.visible = cheer < (still ? .29 : 1);
        if (!m.visible) return;
        const u = still ? .34 : cheer;
        const angle = .55 + i*.409;
        m.position.set(2.84*cos(angle),3.06+(1.88+.99*u)*sin(angle),1.45);
        m.scale.setScalar(.457*(1-u*u));
        m.rotation.z = u*2.42;
      });
    },
    hint() {
      const piece = next();
      return [piece.g.position.clone(),root.worldToLocal(head.localToWorld(worn[piece.row].clone()))];
    },
  };
}
