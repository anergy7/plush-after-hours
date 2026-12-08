import * as T from './vendor/three.module.min.js';
// Perspective Canvas renderer for browsers where WebGL is unavailable.
// It consumes the same scene transforms and camera as WebGL.
const records=new WeakMap();
const prepare=geometry=>{
 if(records.has(geometry))return records.get(geometry);
 const p=geometry.getAttribute('position');const ix=geometry.index;
 const ids=[];for(let i=0;i<(ix?ix.count:p.count);i++)ids.push(ix?ix.getX(i):i);
 const tr=[];for(let i=0;i<ids.length;i+=3){const [a,b,c]=ids.slice(i,i+3);
  const ax=p.getX(b)-p.getX(a),ay=p.getY(b)-p.getY(a),az=p.getZ(b)-p.getZ(a);
  const bx=p.getX(c)-p.getX(a),by=p.getY(c)-p.getY(a),bz=p.getZ(c)-p.getZ(a);
  const n=new T.Vector3(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx).normalize();
  tr.push([a,b,c,n]);
 }const item={p,tr};records.set(geometry,item);return item;
};
const vp=new T.Matrix4(),m=new T.Matrix4(),normal=new T.Matrix3();
const v=new T.Vector3(),n=new T.Vector3(),light=new T.Vector3(-3,6,5).normalize();
const linear=v=>Math.round(255*Math.max(0,Math.min(1,v**(1/2.2))));
const art=new Map();
function imgFor(d){if(!art.has(d.id)){const i=new Image();i.src=d.image;art.set(d.id,i)}return art.get(d.id)}
function affine(ctx,img,a,b,c,flip=false){
 if(!img||!img.width)return;
 ctx.save();ctx.setTransform((b[0]-a[0])/img.width,(b[1]-a[1])/img.width,(c[0]-a[0])/img.height,(c[1]-a[1])/img.height,a[0],a[1]);
 if(flip){ctx.translate(img.width,0);ctx.scale(-1,1);}
 ctx.drawImage(img,0,0);ctx.restore();
}
export class CanvasRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas unavailable');this.shadowMap={};this.ratio=1;this.software=true;this.last=0;}
 setPixelRatio(p){this.ratio=Math.min(1.2,p)}
 setSize(w,h){this.domElement.width=Math.round(w*this.ratio);this.domElement.height=Math.round(h*this.ratio)}
 render(scene,cam){
  const now=performance.now();if(now-this.last<32)return;this.last=now;
  const ctx=this.ctx,W=this.domElement.width,H=this.domElement.height;if(!W||!H)return;
  const color=scene.background.getStyle();
  const grad=ctx.createRadialGradient(W*.46,H*.42,0,W*.48,H*.51,W*.73);grad.addColorStop(0,color);grad.addColorStop(1,'#171424');
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);if(scene.userData.room)ctx.drawImage(scene.userData.room,0,0,W,H);
  cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const list=[];
  const project=(x,y,z,mat=m)=>{v.set(x,y,z).applyMatrix4(mat);return [(v.x+1)*W/2,(1-v.y)*H/2,v.z]};
  const add=(depth,draw,layer=8)=>list.push({depth,draw,layer});
  scene.traverseVisible(o=>{
   if(o.userData.art){
    m.multiplyMatrices(vp,o.matrixWorld);
    const a=project(-.38,.46,.12),b=project(.38,.46,.12),c=project(-.38,-.33,.12),f=project(0,0,0);
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<8){b[0]+=4;a[0]-=4;c[0]-=4;}
    const foot=project(o.position.x,.012,o.position.z,vp),edge=project(o.position.x+.28,.012,o.position.z,vp);
    const radius=Math.max(1,Math.abs(edge[0]-foot[0])),opacity=Math.max(0,.32-o.position.y*.2);
    add(foot[2],()=>{ctx.save();ctx.translate(foot[0],foot[1]);ctx.scale(1,.31);const g=ctx.createRadialGradient(0,0,0,0,0,radius);g.addColorStop(0,'rgba(38,20,37,'+opacity+')');g.addColorStop(1,'rgba(38,20,37,0)');ctx.fillStyle=g;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore()},6.5);
    const picture=imgFor(o.userData.art);
    add(f[2],()=>affine(ctx,picture,a,b,c,b[0]<a[0]),8);
    return;
   }
   if(!o.isMesh||o.parent?.userData.art||Array.isArray(o.material))return;
   const mat=o.material;if(!mat.visible)return;
   m.multiplyMatrices(vp,o.matrixWorld);
   if(mat.map?.image instanceof HTMLCanvasElement && o.geometry.type==='PlaneGeometry'){
    const {width:w,height:h}=o.geometry.parameters;
    const a=project(-w/2,h/2,0),b=project(w/2,h/2,0),c=project(-w/2,-h/2,0);
    add((a[2]+b[2]+c[2])/3,()=>affine(ctx,mat.map.image,a,b,c),o.userData.layer??8);return;
   }
   const {p,tr}=prepare(o.geometry),vertices=[];
   for(let i=0;i<p.count;i++)vertices.push(project(p.getX(i),p.getY(i),p.getZ(i)));
   normal.getNormalMatrix(o.matrixWorld);
   const rgb=mat.color||new T.Color(0xcccccc),basic=mat.isMeshBasicMaterial,a=mat.opacity??1;
   const colors={};
   for(const [i,j,k,n0] of tr){
    const u=vertices[i],v=vertices[j],w=vertices[k];
    const area=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);if(Math.abs(area)<.06||area>0&&mat.side!==T.DoubleSide)continue;
    n.copy(n0).applyMatrix3(normal).normalize();
    const intensity=basic?1:(.65+.40*Math.max(0,n.dot(light))+.11*Math.max(0,n.y));
    const key=Math.round(intensity*24);const style=colors[key]??=(`rgba(${linear(rgb.r*intensity)},${linear(rgb.g*intensity)},${linear(rgb.b*intensity)},${a})`);
    add((u[2]+v[2]+w[2])/3,()=>{ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.lineTo(w[0],w[1]);ctx.closePath();ctx.fillStyle=style;ctx.fill();
     if(a>.95){ctx.strokeStyle=style;ctx.lineWidth=.65;ctx.stroke();}},o.userData.layer??8);
   }
  });
  list.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
  for(const item of list)item.draw();
 }
}
