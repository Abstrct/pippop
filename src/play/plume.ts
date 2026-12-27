import * as T from 'three';
import { cord } from '../world/craft';
import { felt, part } from '../world/kit';
import { orb } from './network-kit';

// Two felt pieces stitched to a bent quill, shared by tickles and the toy chest.
export function plume(parent: T.Group, pink=false) {
  const blade = new T.Shape();
  blade.moveTo(-.044,-.519);
  blade.bezierCurveTo(.17,-.463,.437,-.292,.462,.022);
  blade.lineTo(.301,-.026);
  blade.bezierCurveTo(.465,.107,.504,.28,.461,.465);
  blade.lineTo(.226,.302);
  blade.bezierCurveTo(.457,.642,.421,.689,.358,.96);
  blade.lineTo(.243,.818);
  blade.bezierCurveTo(.337,1.069,.247,1.349,.032,1.605);
  blade.bezierCurveTo(.025,1.076,-.033,.514,-.044,-.519);
  const geometry = new T.ExtrudeGeometry(blade,{depth:.084,bevelSize:.036,bevelThickness:.053,bevelSegments:3,curveSegments:6});
  const pos=geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i);
    pos.setZ(i,pos.getZ(i)-.31*x*x+.049*Math.sin(2*y));
  }
  geometry.computeVertexNormals();
  const left=part(geometry,felt(pink?0xea4993:0x00b294));
  left.scale.x=-1;
  parent.add(left,part(geometry,felt(pink?0xff87bb:0x34e5d5)));
  parent.add(cord(0xffcc61,.041,[
    [-.03,-1.139,.063], [0,-.49,.111], [.034,.42,.177], [.026,1.369,.157],
  ],19));
  orb(parent,0xffb913,-.029,-1.13,.064,.064);
  for(const side of [-1,1])for(let j=0;j<3;j++) {
    const c=pink?0xffc3df:0x92f2de;
    orb(parent,c,.174*side,j*.434-.234,.133+.04*Math.sin(j*1.5),.024,.156-j*.016,.029).rotation.z=-side*.804;
  }
}
