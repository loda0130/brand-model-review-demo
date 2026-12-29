// Input represents detections retained by the existing threshold service.
export const dimensions = ['text_similarity','image_similarity','combine_similarity'];

export function aggregate(images) {
  const groups = new Map();
  for (const {id, result} of images) {
    for (const hit of result) {
      const brand = hit.value.rectanglelabels;
      if (!groups.has(brand)) groups.set(brand, {brand, ids:new Set(), maxima:[0,0,0], sources:[]});
      const group = groups.get(brand);
      group.ids.add(id);
      dimensions.forEach((key, j) => {
        if (!group.sources[j] || hit[key] > group.maxima[j]) {
          group.maxima[j] = hit[key];
          group.sources[j] = hit;
        }
      });
    }
  }
  return [...groups.values()].sort((a,b)=>b.ids.size-a.ids.size);
}

export function matches(item, {id='',brand='',min=[]}) {
  return (!id || item.id===id) && item.top.some(group =>
    (!brand || brand===group.brand) && min.every((v,i)=>group.maxima[i]>=v));
}

const seeds=[
 ["刺绣帆布手提包","83920176","拾光箱包店","80",0,"10:35:12",[["DIOR",32,"0.99","0.86","0.95"],["GUCCI",18,"0.87","0.98","0.91"],["CHANEL",9,"0.76","0.82","0.88"],["LV",3,"0.99","0.99","0.99"]]],
 ["复古大框太阳镜","83920165","晴日眼镜店","46",8,"10:31:06",[["GUCCI",16,"0.96","0.93","0.94"],["PRADA",5,"0.91","0.77","0.85"]]],
 ["花漾淡香水 50 mL","83920128","栀子美妆店","23",9,"10:26:38",[["CHANEL",12,"0.97","0.83","0.92"]]],
 ["菱格纹通勤托特包","83920091","南风皮具店","62",2,"10:18:24",[["DIOR",24,"0.94","0.90","0.91"],["CELINE",10,"0.85","0.79","0.83"],["FENDI",3,"0.77","0.84","0.80"]]]
];
seeds.push(
  ["小号编织购物袋","83920073","悠然箱包店","98",6,"10:15:32",[["CELINE",76,"0.91","0.88","0.94"]]],
  ["琥珀木质香水","83920035","微风香氛","18",9,"10:09:17",[["DIOR",9,"0.95","0.89","0.94"]]],
  ["方框遮阳镜","83920026","岛屿眼镜店","35",8,"10:02:21",[["PRADA",13,"0.93","0.82","0.90"]]],
  ["印花手提包","83920016","拾光箱包店","20",4,"09:55:21",[["FENDI",10,"0.88","0.93","0.92"],["GUCCI",4,"0.88","0.90","0.95"]]],
  ["迷你旅行香氛","83920001","微风香氛","16",9,"09:51:09",[["CHANEL",6,"0.95","0.93","0.89"]]],
  ["米色通勤包","83919986","南风皮具店","22",6,"09:44:15",[["LV",11,"0.90","0.94","0.92"]]],
  ["经典黑框墨镜","83919955","晴日眼镜店","30",8,"09:33:28",[["GUCCI",17,"0.91","0.89","0.92"]]],
  ["大容量帆布袋","83919940","悠然箱包店","40",3,"09:20:16",[["CELINE",25,"0.91","0.94","0.92"]]],
  ["格纹手拎包","83919908","南风皮具店","33",5,"09:12:07",[["DIOR",12,"0.93","0.92","0.90"]]]
);

const crops = [[0,0,600,400],[112,126,316,200],[0,0,600,400],[150,55,440,280],
  [22,70,495,315],[80,122,365,233],[0,0,600,400],[116,112,334,213]];
function box(brand, values, n, rect, crop, type='text') {
  const [x,y,w,h]=rect, [left,top,width,height]=crop;
  return {id:n, logo_type:type, score:n===1?0.99:0.96,
    value:{rectanglelabels:brand, x:(x-left)*100/width,y:(y-top)*100/height,
      width:w*100/width,height:h*100/height,rotation:0},
    text_similarity:values[0],image_similarity:values[1],combine_similarity:values[2]};
}

// A multi-brand photo belongs to several brand groups but appears once in the drawer.
function sample([name,id,shop,total,style,time,plans],p) {
  const slots=Array.from({length:Number(total)},()=>[]);
  let cursor=0;
  plans.forEach(([brand,count,...max],g)=>{
    const overlap=p===0 ? [0,10,5,0][g] : 0;
    for(let i=0;i<count;i++){
      const index=i<overlap ? (g===1?8:18)+i : cursor++;
      const values=max.map((v,j)=>i===j%count ? +v : Math.round((+v-((i+j*3)%8+1)/100)*100)/100);
      slots[index].push({brand,values});
    }
  });
  const images=slots.map((hits,i)=>{
    const label=(i<5?'主图 ':i<12?'规格图 ':'详情图 ')+String(i<5?i+1:i<12?i-4:i-11).padStart(2,'0');
    if(!hits.length) return {id:i,label,result:[]};
    if(!p && !i) hits.splice(0,1,{brand:'DIOR',values:[.99,.78,.91]},{brand:'DIOR',values:[.94,.86,.93]});
    const k=style>=8?style:hits.length===2?0:1+((i+style+6)%7);
    const crop=crops[k]||crops[0];
    const rect=k===9?[219,203,162,55]:k===8?[136,175,125,43]:k===0?[142,213,188,57]:[203,215,188,57];
    const result=hits.map(({brand,values},n)=>box(brand,values,n+1,n?[418,266,114,45]:rect,crop,
      k===8?'text_image':'text'));
    const img={id:i,label,k,crop,result};
    img.groups=aggregate([img]);
    return img;
  });
  const groups=aggregate(images);
  return {name,id,shop,total,time,images:images.filter(im=>im.result.length),groups,top:groups.slice(0,3)};
}
export const products=seeds.map(sample).filter(p=>p.top.length);
