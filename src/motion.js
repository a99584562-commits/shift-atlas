import {fmt} from './model.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function setLighting() {
  const hour = new Date().getHours();
  document.querySelector('.banner').dataset.light =
    hour < 6 || hour >= 21 ? 'night' : hour < 10 ? 'morning' : hour < 17 ? 'day' : 'evening';
}

export function selectPanorama(index) {
  const photos = document.querySelectorAll('#landscape img');
  photos.forEach((image,i)=>image.classList.toggle('current',i===index));
}

export function followSelection(group) {
  function position() {
    const active = group.querySelector('[aria-pressed=true]');
    if (!active || !group.offsetWidth) return;
    group.style.setProperty('--left',active.offsetLeft+'px');
    group.style.setProperty('--width',active.offsetWidth+'px');
    group.style.setProperty('--top',active.offsetTop+'px');
    group.style.setProperty('--height',active.offsetHeight+'px');
  }
  new ResizeObserver(position).observe(group);
  new MutationObserver(position).observe(group,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
  document.fonts.ready.then(position);
  position();
}

const counters = new WeakMap();

export function updateNumber(node,value) {
  const previous = Number(node.dataset.value);
  if (previous===value) return;
  cancelAnimationFrame(counters.get(node));
  node.dataset.value = String(value);
  node.textContent = fmt(value);
  if (!Number.isFinite(previous) || reduced.matches || !node.closest('#metrics')) return;
  const start = performance.now();
  function count(time) {
    const progress = Math.min(1,Math.max(0,(time-start)/270));
    if (reduced.matches || progress===1) {
      node.textContent=fmt(value);
      counters.delete(node);
      return;
    }
    const current=value+(previous-value)*(1-progress)**3;
    node.textContent=fmt(Math.round(current));
    counters.set(node,requestAnimationFrame(count));
  }
  count(start);
}

export function trackGrid(grid) {
  let column = null;
  let previous;
  function highlight(cell) {
    const index = cell?.cellIndex ?? null;
    if (column===index) return;
    grid.querySelectorAll('.lit').forEach(node=>node.classList.remove('lit'));
    column=index;
    if (index!==null) {
      grid.querySelectorAll('tr > :nth-child('+(index+1)+')').forEach(node=>node.classList.add('lit'));
    }
  }
  function focused() {
    return grid.querySelector('.entry:focus')?.parentElement;
  }
  grid.addEventListener('pointerover',event=>{
    if (event.pointerType==='touch') return;
    highlight(event.target.closest('[data-column]') || focused());
  });
  grid.addEventListener('pointerleave',()=>highlight(focused()));
  grid.addEventListener('focusin',event=>{
    const input=event.target;
    if (!input.matches('.entry')) return;
    highlight(input.parentElement);
    const field=input.getBoundingClientRect();
    const area=grid.getBoundingClientRect();
    const left=area.left+grid.querySelector('thead th').offsetWidth;
    const right=area.right-grid.querySelector('th.hours').offsetWidth;
    if (field.right>right) grid.scrollLeft+=field.right-right+6;
    if (field.left<left) grid.scrollLeft-=left-field.left+6;
    const top=area.top+grid.querySelector('thead').offsetHeight;
    if (field.top<top) grid.scrollTop-=top-field.top+6;
    if (previous?.isConnected && previous!==input && !reduced.matches) {
      const start=previous.getBoundingClientRect();
      const end=input.getBoundingClientRect();
      const dx=start.left-end.left, dy=start.top-end.top;
      if (Math.hypot(dx,dy)<180) {
        input.parentElement.animate([
          {transform:'translate('+dx+'px,'+dy+'px)'},
          {transform:'translate(0,0)'}
        ],{duration:145,easing:'ease-out',pseudoElement:'::before'});
      }
    }
    previous=input;
  });
  grid.addEventListener('focusout',event=>{
    if (!event.relatedTarget?.matches('.entry')) {
      previous=null;
      highlight(null);
    }
  });
  return ()=>{previous=null;column=null;};
}
