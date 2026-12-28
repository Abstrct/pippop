// A single mould per hatchling. No need to load the Fridge at the cart.
import { cast, oval } from './craft';
import { P } from './kit';

export const glaze = [0xf52958,0xffb20b,0x18c997,0x157afa,0xa149e8,0xff7539,0xda4ba4,0x52bc28,0x1abbec];
const plumage = [0xffce05,0x43caff,0xfd739a,0xff8643,0x55dc93,0xbf93fe,0x1fdcdc,0xffac16,0xffe234];
export function chick(i:number) {
  const paint=plumage[i];
  return cast('hatchling-'+i,g=>{
    g.add(oval(paint,0,.02,0,.546,.487,.477,24),
      oval(paint,0,-.423,-.045,.514,.488,.437),
      oval(P.cream,0,-.383,.299,.318,.337,.121),
      oval(0xf86b14,0,-.121,.48,.144,.062,.114,12),
      oval(0xff9d12,0,-.061,.497,.163,.066,.143,12));
    for (const d of [-1,1]) {
      g.add(oval(P.ink,d*.222,.065,.432,.068,.092,.058,12),
        oval(P.white,d*.222-.016,.1,.483,.021,.026,.012,8),
        oval(0xff7793,d*.349,-.055,.364,.092,.055,.035,10).rotateY(d*.72),
        oval(paint,d*.481,-.328,.031,.151,.264,.241,14).rotateZ(d*.61));
    }
    // Everyone has different hair when the shell pops up.
    const trim = glaze[i];
    switch(i%3){
      case 0:
        for(const d of [-1,0,1])
          g.add(oval(trim,d*.109,.485,0,.079,d?.103:.166,.088,10).rotateZ(-d*.44));
        break;
      case 1:
        g.add(oval(paint,-.099,.478,0,.087,.147,.087,12).rotateZ(.654),
          oval(paint,.074,.469,0,.074,.133,.079,12).rotateZ(-.418));
        break;
      case 2:
        for(const d of [-1,1])
          g.add(oval(trim,.198+d*.113,.431-d*.034,.197,.117,.098,.083,12).rotateZ(-d*.243));
        g.add(oval(0xffde53,.197,.428,.242,.068,.067,.069,10));
    }
  });
}
