import { WebGLRenderer, PerspectiveCamera, Scene, BufferGeometry, Float32BufferAttribute,
  Points, PointsMaterial, CanvasTexture, AdditiveBlending } from 'three';

function glowTexture() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext('2d');
  const gradient = ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#fff');
  gradient.addColorStop(.2,'#ffecb8bf');
  gradient.addColorStop(1,'#ffbd6800');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,64,64);
  return new CanvasTexture(sprite);
}

export function landscape(canvas) {
  const box = canvas.closest('.banner');
  const layer = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = new PerspectiveCamera(35,1,.1,100);
  camera.position.z = 10;
  const scene = new Scene();
  const context = canvas.getContext('webgl2',{alpha:true});
  const renderer = context && new WebGLRenderer({canvas,context,alpha:true});
  if (renderer) {
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
    const positions = [];
    for (let i=0;i<110;i++) positions.push(Math.random()*22-5,Math.random()*7-3.5,Math.random()*5+1);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
    const lights = new Points(geometry,new PointsMaterial({
      map:glowTexture(), blending:AdditiveBlending, size:.125, transparent:true, opacity:.7,depthWrite:false
    }));
    scene.add(lights);
  }

  let frame,visible=false,aimX=0,aimY=0,last=0;
  function draw(time) {
    if (!visible || reduced.matches || document.hidden) return;
    frame=requestAnimationFrame(draw);
    if(time-last<32) return;
    last=time;
    camera.position.x+=(aimX-camera.position.x)*.1;
    camera.position.y+=(aimY-camera.position.y)*.1;
    layer.style.transform='translate3d('+(-camera.position.x*24)+'px,'+(camera.position.y*25)+'px,0)';
    if (renderer) {
      scene.position.y=Math.sin(time*.0003)*.65;
      scene.position.x=Math.sin(time*.00021)*1.3;
      renderer.render(scene,camera);
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    canvas.hidden=reduced.matches;
    if (reduced.matches) layer.style.transform='';
    frame=requestAnimationFrame(draw);
  }
  new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=layer;
    renderer?.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    resume();
  }).observe(box);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();}).observe(box);
  box.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch') return;
    const rect=box.getBoundingClientRect();
    aimX=((event.clientX-rect.left)/rect.width-.5)*.62;
    aimY=(.5-(event.clientY-rect.top)/rect.height)*.32;
  });
  box.addEventListener('pointerleave',()=>{aimX=0;aimY=0;});
  document.addEventListener('visibilitychange',resume);
  reduced.addEventListener('change',resume);
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;});
}
