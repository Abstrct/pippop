// A spring clip and a little print on the roller. The print is independent
// of Duck's undo. Pressing the same red heart again takes it down.
import * as T from 'three';
import { audio } from '../core/audio';
import { P, heartGeo, part, plastic } from '../world/kit';
import { handle, mark, type Scene } from './land-kit';
import { at, box, orb, ring } from './network-kit';
import { detail } from './network-finish';
import { pinned, pinPicture } from './paper';
import type { Touch } from './types';

export function easelPin(s:Scene,sheet:HTMLCanvasElement,matched:boolean,autoOpen:boolean,
    restore:(print:HTMLCanvasElement)=>void) {
  const pin=at(s.root,0,5.76,.19,'pin');
  pin.name='easel-pin';
  handle(pin,0,.104,0,.66,.652,.282);
  detail(pin,'brass-clip',g=>{
    orb(g,0xd76121,0,-.054,-.079,.529,.502,.182);
    orb(g,P.sun,0,0,-.018,.521,.5,.178);
    ring(g,0xffeb81,0,0,.077,.422,.058);
    orb(g,P.cream,0,0,.083,.419,.414,.106);
  });
  const saved=plastic(P.red), fresh=plastic(P.pink);
  const heart=part(heartGeo(),fresh,0,0,.205,.552);
  heart.castShadow=false;
  pin.add(heart);
  const frame=at(s.root,1.443,5.726,.195,'print');
  frame.name='easel-print';
  handle(frame,0,0,0,.856,.557,.18);
  detail(frame,'snap',g=>{
    box(g,0xefa042,0,-.033,0,1.58,1.05,.105,.051);
    box(g,P.cream,0,0,.026,1.558,1.02,.116,.053);
    orb(g,P.red,0,.46,.135,.106,.083,.096);
    orb(g,P.cream,-.039,.49,.221,.024);
  });
  const photo=new T.MeshBasicMaterial();
  const picture=part(new T.PlaneGeometry(1.368,.786),photo,0,0,.091);
  picture.castShadow=picture.receiveShadow=false;
  frame.add(picture);
  pin.visible=frame.visible=false;
  let print:HTMLCanvasElement|undefined;
  let press:Touch|undefined,bounce=0;
  function hang(card?:HTMLCanvasElement) {
    print=card;
    photo.map?.dispose();
    photo.map=card?new T.CanvasTexture(card):null;
    if(photo.map)photo.map.colorSpace=T.SRGBColorSpace;
    photo.needsUpdate=true;
    frame.visible=!!print;
  }
  const stop=pinned(card=>{
    hang(card);
    if(autoOpen){restore(card);matched=true;}
  },()=>{matched=false;});
  return {
    pin,frame,
    get matched(){return matched;},
    set matched(value:boolean){matched=value;},
    down(p:Touch) {
      autoOpen=false;
      if(p.key!=='pin' && p.key!=='print')return false;
      if(!press) {
        press=p;
        audio.material('wood',.58);
      }
      return true;
    },
    up(p:Touch,cancelled:boolean,busy:boolean,painted:boolean) {
      if(p.id!==press?.id)return false;
      const key=press.key;
      press=undefined;
      if(cancelled || busy || Math.hypot(p.dx,p.dy)>.54)return true;
      stop();
      if(key==='print' && print) {
        // A tap on a matching photo should never resample the original.
        if(!painted || !matched)restore(print);
        matched=true;
        s.ctx.invite?.(55);
      } else if(key==='pin' && painted) {
        if(matched && print) {
          pinPicture();
          hang();
          matched=false;
          s.ctx.invite?.(48);
        } else {
          const card=pinPicture(sheet);
          if(!card)return true;
          hang(card);
          matched=true;
          s.ctx.invite?.(55);
        }
      }
      bounce=1;
      audio.chime(print?'make':'pop');
      return true;
    },
    hint(){return [mark(pin)];},
    tick(t:number,dt:number,still:boolean,painted:boolean) {
      if(painted && !pin.visible)bounce=1;
      pin.visible=painted;
      bounce=Math.max(0,bounce-2.25*dt);
      const spring=still?0:Math.sin(bounce*7.8)*bounce;
      pin.scale.setScalar(press?.key==='pin'?.88:1+.119*spring);
      heart.material=matched && print?saved:fresh;
      heart.scale.setScalar(.552+(still || matched?0:.044*Math.max(0,Math.sin(t*4))**4));
      frame.rotation.z=-.077+.178*spring;
      frame.scale.setScalar(press?.key==='print'?.93:1+.135*spring);
    },
    dispose(){stop();photo.map?.dispose();},
  };
}
