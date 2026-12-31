import {products,matches,validScore,scoreRange,visibleBrands,dimensions,idSet,scoreTone} from './results.js';
import {art} from './art.js';

const $=s=>document.querySelector(s);
const form=$('#query'), drawer=$('#drawer'), viewer=$('#viewer');
const fixed=v=>v.toFixed(2);
const labels=['文字','图形','组合'];
const types={text:'文字标',image:'图形标',text_image:'图文组合标',brand_design:'品牌设计元素'};
const size=6;
let applied={}, list=products, item, brand, photos, index, active, scale;
const thumb=im=>`<span class="thumb">${art(im)}</span>`;
const score=v=>`<span class="metric">${fixed(v)}<span aria-hidden="true" class="track ${scoreTone(v)}"><i style="width:${v*100}%"></i></span></span>`;
const trio=(values,sources)=>`<span class="trio">${values.map((v,i)=>`<span>${labels[i]}${score(v)}${sources?`来自框 ${sources[i].id}`:''}</span>`).join('')}</span>`;

function pager(target,total,current,go,unit){
  const count=Math.ceil(total/size);
  target.replaceChildren();
  if(!total)return;
  target.append(`共 ${total} ${unit}　${size} ${unit} / 页 `);
  function add(text,n,disabled=false){
    const button=document.createElement('button');
    button.textContent=text;
    button.disabled=disabled;
    button.ariaLabel=typeof text==='number'?`第 ${n} 页`:text;
    if(n===current) button.setAttribute('aria-current','page');
    button.onclick=()=>go(n);
    target.append(button);
  }
  add('上一页',current-1,current===1);
  let prev=0;
  for(let n=1;n<=count;n++){
    if(n===1||n===count||Math.abs(n-current)<=1){
      if(n-prev>1) target.append('…');
      add(n,n);
      prev=n;
    }
  }
  add('下一页',current+1,current===count);
}

const ocrDetail=im=>'<span class="ocr">OCR 问题 · '+(im.ocr.join('、')||'无')+'</span>';

function copyId(label,value,exportTask=false){
  return `<span class="id-field">${label} ID <span${exportTask?' id="task-number"':''}>${value}</span><button type="button" class="copy-id" aria-label="复制${label} ID" title="复制${label} ID">
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5.5" y="5.5" width="8.5" height="9" rx="1.5"/><path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/></svg>
    <span role="status"></span></button></span>`;
}

document.addEventListener('click',async e=>{
  const button=e.target.closest('.copy-id');
  if(!button)return;
  const source=button.previousElementSibling;
  const status=button.querySelector('[role=status]');
  try{
    await navigator.clipboard.writeText(source.textContent);
    status.textContent='已复制';
  }catch{
    window.getSelection().selectAllChildren(source);
    status.textContent='请手动复制';
  }
  clearTimeout(button.feedbackTimer);
  button.feedbackTimer=setTimeout(()=>{status.textContent=''},1800);
});

function showList(page=1){
  $('#amount').textContent=list.length;
  $('#export').disabled=!list.length;
  $('#results').innerHTML=list.slice((page-1)*size,page*size).map(p=>{
    const shown=visibleBrands(p,applied);
    const col=fn=>`<td>${shown.map(g=>`<div class="line">${fn(g,p.top.indexOf(g))}</div>`).join('')}</td>`;
    return `<tr data-id="${p.id}" data-task="${p.taskId}">
    <td><div class="product">${thumb(p.images[0])}<div><b>${p.name}</b><small>${copyId('任务',p.taskId)}</small><small>${copyId('商品',p.id)} · ${p.total} 张图</small><small>${p.shop} · ${copyId('商家',p.shopId)}</small><small>${p.categories.join(' › ')}</small></div></div></td>
    ${col((g,i)=>`<span class="rank">${i+1}</span><button class="link" data-brand="${g.brand}">${g.brand}</button>`)}
    ${col(g=>g.ids.size)}${labels.map((_,j)=>col(g=>score(g.maxima[j]))).join('')}
    <td class="issues">${[...p.ocr].map(([issue,count])=>`<div>${issue} ${count} 张</div>`).join("")||"无"}</td>
    ${[p.submitted,p.reviewed].map(time=>`<td><small>${time.replace(' ','<br>')}</small></td>`).join('')}
    <td><button class="link" data-brand="">图片详情</button></td></tr>`;
  }).join('') || '<tr><td class="empty-state" colspan="10">没有匹配的商品，请调整条件或重置筛选</td></tr>';
  pager($('#list-pages'),list.length,page,n=>{showList(n);window.scrollTo(0,0)},'条');
}
for(const name of [...new Set(products.flatMap(p=>p.top.map(g=>g.brand)))].sort()){
  form.elements.brand.add(new Option(name,name));
}
const categories=new Map();
for(const p of products) {
  p.categories.forEach((name,level)=>categories.set(name,p.categories.slice(0,level+1).join(' › ')));
}
for(const [name,path] of [...categories].sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'))){
  form.elements.category.add(new Option(path,name));
}
const timeFields=['submitted','reviewed'];
const scoreKeys=['text','image','combine'];
for(const input of form.querySelectorAll('.compare input')){
  input.addEventListener('input',()=>{
    const value=input.value.trim();
    if(value==='' || value==='.' || validScore(value)){
      input.value=value;
      input.dataset.previous=value;
    }else{
      input.value=input.dataset.previous||'';
    }
  });
}
function validateRanges(){
  for(const key of scoreKeys){
    const lower=form.elements[key], upper=form.elements[key+'Max'];
    for(const input of [lower,upper]){
      input.setCustomValidity(input.value && !validScore(input.value)?'请输入 0 到 1 之间的数字':'');
    }
    if(lower.validity.valid && upper.validity.valid && !scoreRange(lower.value,upper.value)){
      upper.setCustomValidity('上限不能小于下限');
    }
  }
  for(const key of timeFields){
    const start=form.elements[key+'From'], end=form.elements[key+'To'];
    end.setCustomValidity(start.value && end.value && start.value>end.value?'结束日期不能早于开始日期':'');
  }
}
form.oninput=validateRanges;
form.onsubmit=e=>{
  e.preventDefault();
  validateRanges();
  if(!form.reportValidity())return;
  const data=new FormData(form);
  const filters={taskIds:idSet(data.get('task')),ids:idSet(data.get('id')), shops:idSet(data.get('shop')),category:data.get('category'),
    ocr:data.getAll('ocr'),brand:data.get('brand'),min:[],max:[]};
  for(const key of timeFields)filters[key]=[data.get(key+'From'),data.get(key+'To')];
  scoreKeys.forEach((key,i)=>{
    [filters.min[i],filters.max[i]]=scoreRange(data.get(key),data.get(key+'Max'));
  });
  applied=filters;
  list=products.filter(p=>matches(p,filters));
  showList();
};
form.onreset=()=>{
  applied={};
  for(const input of form.querySelectorAll('.compare input')){
    input.setCustomValidity('');
    delete input.dataset.previous;
  }
  for(const key of timeFields)form.elements[key+'To'].setCustomValidity('');
  list=products;
  showList();
};
let taskSeq=0;
$('#export').onclick=()=>{
  if(!list.length)return;
  $('#export-task').innerHTML=copyId('任务',`BR-${Date.now()}-${++taskSeq}`,true);
  $('#export-count').textContent=list.length;
  $('#export-result').showModal();
};
$('#results').onclick=e=>{
  const button=e.target.closest('[data-brand]');
  if(!button)return;
  item=products.find(p=>p.taskId===button.closest('tr').dataset.task);
  $('#info').innerHTML=`${thumb(item.images[0])}<div><b>${item.name}</b><small>${copyId('任务',item.taskId)} · ${copyId('商品',item.id)}　·　${item.shop} · ${copyId('商家',item.shopId)}</small></div><span>检测 ${item.total} 张　<b>命中 ${item.images.length} 张</b></span>`;
  selectBrand(button.dataset.brand);
  drawer.showModal();
};
function selectBrand(name){
  brand=name;
  photos=item.images.filter(im=>!name||im.groups.some(g=>g.brand===name));
  const tab=(v,n)=>`<button data-filter="${v}" aria-pressed="${brand===v}">${v||'全部命中'} <span>${n}</span></button>`;
  $('#brands').innerHTML=tab('',item.images.length)+item.groups.map(g=>tab(g.brand,g.ids.size)).join('');
  showImages();
}
$('#brands').onclick=e=>{
  const btn=e.target.closest('[data-filter]');
  if(btn){selectBrand(btn.dataset.filter);$('#brands [aria-pressed=true]').focus()}
};

function frame(im,large=false){
  const rects=im.result.map(hit=>{
    if(!large && brand && hit.value.rectanglelabels!==brand)return '';
    const {x,y,width,height}=hit.value;
    const tag=large?'button':'span';
    return `<${tag} class="box" data-box="${hit.id}" aria-label="识别框 ${hit.id}" style="left:${x}%;top:${y}%;width:${width}%;height:${height}%">${large?`<span>${hit.id}</span>`:''}</${tag}>`;
  }).join('');
  return art(im)+rects;
}
function showImages(page=1){
  const start=(page-1)*size;
  $('#gallery').innerHTML=photos.slice(start,start+size).map((im,i)=>{
    const groups=im.groups.filter(g=>!brand||brand===g.brand);
    return `<button class="tile" data-photo="${start+i}">
    <span class="image"><span class="crop" style="--ratio:${im.crop[2]/im.crop[3]}">${frame(im)}</span><span class="tag">${im.label}</span></span>
    ${ocrDetail(im)}${groups.map(g=>`<span class="tile-summary"><span class="split"><b>${g.brand}</b><small>${im.result.filter(h=>h.value.rectanglelabels===g.brand).length} 处命中</small></span>${trio(g.maxima)}</span>`).join('')}</button>`;
  }).join('');
  $('.shelf').scrollTop=0;
  pager($('#photo-pages'),photos.length,page,showImages,'张');
}
$('#gallery').onclick=e=>{
  const tile=e.target.closest('.tile');
  if(!tile)return;
  $('#show').checked=true;
  viewer.showModal();
  showPhoto(+tile.dataset.photo);
};

function selectHit(id){
  active=id;
  viewer.querySelectorAll('[data-box]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.box===id));
}
function zoom(value){
  scale=Math.max(1,Math.min(3,value));
  const [,,width,height]=photos[index].crop;
  const area=$('.canvas');
  $('#picture').style.width=Math.floor(Math.min(area.clientWidth,area.clientHeight*width/height)*scale)+'px';
  $('[data-zoom="0"]').textContent=`${scale*100}%`;
  $('[data-zoom="-1"]').disabled=scale===1;
  $('[data-zoom="1"]').disabled=scale===3;
  const canvas=$('.canvas');
  canvas.scrollLeft=(canvas.scrollWidth-canvas.clientWidth)/2;
  canvas.scrollTop=(canvas.scrollHeight-canvas.clientHeight)/2;
}
function showPhoto(n){
  if(n<0||n>=photos.length)return;
  index=n;
  const im=photos[n];
  $('#photo-title').textContent=`${item.name} · ${im.label}`;
  $('#position').textContent=`${brand||'全部命中'}　${n+1} / ${photos.length}`;
  $('#picture').innerHTML=frame(im,true);
  $('#picture').classList.toggle('no-box',!$('#show').checked);
  $('.prev').disabled=!n;
  $('.next').disabled=n===photos.length-1;
  const start=Math.max(0,Math.min(n-2,photos.length-6));
  $('#film').innerHTML=photos.slice(start,start+6).map((img,i)=>`<button aria-label="${img.label}" data-jump="${i+start}" aria-pressed="${i+start===n}">${art(img)}</button>`).join('');
  $('#detections').innerHTML=`<div class="split"><h2>本图识别结果</h2><small>${im.groups.length} 个品牌 · ${im.result.length} 处</small></div>${ocrDetail(im)}`+
    im.result.map(h=>`<button class="hit" data-box="${h.id}"><span class="split"><b><i>${h.id}</i> ${h.value.rectanglelabels}</b><small>${types[h.logo_type]}</small></span>
      <small>Logo 识别分　${fixed(h.score)}</small>${trio(dimensions.map(key=>h[key]))}</button>`).join('')+
    im.groups.map(g=>`<div class="summary"><div class="split"><b>${g.brand} · 本图汇总</b><small>计 1 张</small></div>${trio(g.maxima,g.sources)}</div>`).join('');
  $('#detections').scrollTop=0;
  if(im.result.length)selectHit((im.result.find(h=>h.value.rectanglelabels===brand)||im.result[0]).id);
  zoom(1);
}
$('#show').onchange=e=>$('#picture').classList.toggle('no-box',!e.target.checked);
viewer.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const {box,step,jump,zoom:z}=b.dataset;
  if(box){
    selectHit(+box);
    $('#show').checked=true;
    $('#picture').classList.remove('no-box');
    const target=b.classList.contains('hit')?'.box':'.hit';
    viewer.querySelector(`${target}[data-box="${active}"]`).scrollIntoView({block:'nearest',inline:'nearest'});
  }
  if(step)showPhoto(index+Number(step));
  if(jump!==undefined)showPhoto(+jump);
  if(z!==undefined)zoom(+z?scale+Number(z)*.5:1);
});
window.addEventListener('resize',()=>{if(viewer.open)zoom(scale)});
viewer.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    showPhoto(index+(e.key==='ArrowRight'?1:-1));
  }
};
for(const dialog of [drawer,viewer]){
  dialog.addEventListener('click',e=>{
    if(e.target.closest('[data-close]')||e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close();
  });
}
showList();
