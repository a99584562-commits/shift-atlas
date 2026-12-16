import { WebGLRenderer, PerspectiveCamera, Scene, PlaneGeometry, Mesh, MeshBasicMaterial,
  TextureLoader, SRGBColorSpace, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial } from 'three';

export async function landscape(canvas) {
  const box = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const context = canvas.getContext('webgl2', {alpha:true,antialias:true});
  if (!context) return;
  const renderer = new WebGLRenderer({canvas,context,alpha:true});
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
  const scene = new Scene();
  const camera = new PerspectiveCamera(35,1,0.1,100);
  camera.position.z = 10;
  const photo = await new TextureLoader().loadAsync('./site.webp');
  photo.colorSpace = SRGBColorSpace;
  const skyline = new Mesh(new PlaneGeometry(3,1),new MeshBasicMaterial({map:photo}));
  scene.add(skyline);
  const positions = [];
  for (let i=0;i<60;i++) positions.push(Math.random()*27-11,Math.random()*7-3.5,Math.random()*4+1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  const lights = new Points(geometry,new PointsMaterial({color:0xffdea1,size:0.038,transparent:true,opacity:.6}));
  scene.add(lights);
  let frame,visible=false,aimX=0,aimY=0,last=0;
  function draw(time) {
    if (!visible || reduced.matches || document.hidden) return;
    frame=requestAnimationFrame(draw);
    if(time-last<32) return;
    last=time;
    camera.position.x+=(aimX-camera.position.x)*.07;
    camera.position.y+=(aimY-camera.position.y)*.07;
    lights.position.y=Math.sin(time*.0003)*.65;
    lights.position.x=Math.sin(time*.00021)*1.3;
    renderer.render(scene,camera);
  }
  function resume() {
    cancelAnimationFrame(frame);
    canvas.hidden=reduced.matches;
    frame=requestAnimationFrame(draw);
  }
  new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=box;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    const height=2*10*Math.tan(35*Math.PI/360);
    const scale=Math.max(height,height*camera.aspect/3)*1.035;
    skyline.scale.setScalar(scale);
    skyline.position.y=-(scale-height)*.09;
    resume();
  }).observe(box);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();}).observe(box);
  box.addEventListener('pointermove',event=>{
    const rect=box.getBoundingClientRect();
    aimX=((event.clientX-rect.left)/rect.width-.5)*.4;
    aimY=(.5-(event.clientY-rect.top)/rect.height)*.18;
  });
  box.addEventListener('pointerleave',()=>{aimX=0;aimY=0;});
  document.addEventListener('visibilitychange',resume);
  reduced.addEventListener('change',resume);
  canvas.addEventListener('webglcontextlost',()=>{visible=false;canvas.hidden=true;});
}
