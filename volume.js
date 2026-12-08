import * as T from './vendor/three.module.min.js';
import {masks} from './shapes.js';
const cache=new Map(),loader=new T.TextureLoader(),N=48;
let weave;
function pelt(){
 if(weave)return weave;
 const c=document.createElement('canvas');c.width=c.height=64;
 const x=c.getContext('2d'),z=x.createImageData(64,64);let seed=127;
 for(let j=0;j<4096;j++){seed=(seed*1664525+1013904223)>>>0;const v=125+(seed%95)+10*Math.cos(j*.98);z.data.set([v,v,v,255],j*4)}
 x.putImageData(z,0,0);weave=new T.CanvasTexture(c);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,5);return weave;
}
function sculpt(d){
 const bits=Uint8Array.from(atob(masks[d.id]),c=>c.charCodeAt(0));
 const front=[],back=[],sides=[],pos=[],uv=[];
 for(let p=0;p<2;p++){for(let i=0;i<N*N;i++){
  const x=i%N,y=i/N|0;const u=x/(N-1),v=y/(N-1),h=bits[i]/11;
  pos.push((u-.5)*.76,(.5-v)*.79+.065,(p?-.242:.255)*Math.sqrt(Math.min(h,1.38)));
  uv.push(u,1-v);
 }}
 const K=N*N, occupied=(x,y)=>x>=0&&x<N-1&&y>=0&&y<N-1&&(bits[y*N+x]+bits[y*N+x+1]+bits[(y+1)*N+x]+bits[(y+1)*N+x+1])>=3;
 const wall=(a,b)=>sides.push(a,a+K,b,b,a+K,b+K);
 for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){
  if(!occupied(x,y))continue;
  const a=y*N+x,b=a+1,c=a+N,e=c+1;
  front.push(a,c,b,b,c,e);back.push(a+K,b+K,c+K,b+K,e+K,c+K);
  if(!occupied(x,y-1))wall(b,a);
  if(!occupied(x+1,y))wall(e,b);
  if(!occupied(x,y+1))wall(c,e);
  if(!occupied(x-1,y))wall(a,c);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(front.concat(back,sides));geo.addGroup(0,front.length,0);geo.addGroup(front.length,back.length+sides.length,1);geo.computeVertexNormals();
 const tex=loader.load(d.image);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const material=[
  new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.14,roughness:.98,alphaTest:.12,bumpMap:pelt(),bumpScale:.006,side:T.DoubleSide}),
  new T.MeshStandardMaterial({color:d.color,roughness:1,bumpMap:pelt(),bumpScale:.018,side:T.DoubleSide})
 ];
 cache.set(d.id,[geo,material]);return [geo,material];
}
export function volumePlush(data,fallback){
 const [geo,mats]=cache.get(data.id)||sculpt(data);
 const mesh=new T.Mesh(geo,mats);mesh.castShadow=true;mesh.receiveShadow=true;
 // Independent fallback geometry is useful if an atlas fails to decode.
 const root=new T.Group();root.add(mesh);
 root.userData.dispose=()=>{};
 return root;
}
