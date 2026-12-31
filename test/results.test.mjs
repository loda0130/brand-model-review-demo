import test from 'node:test';
import assert from 'node:assert/strict';
import {products,aggregate,matches,idSet,scoreTone,scoreRange,visibleBrands,ocrCounts} from '../docs/results.js';
const p=products[0];
test('批量 ID 按行去重，同字段并集、不同字段交集',()=>{
  const ids=idSet(' 83920176\r\n\n83920165\n83920176 ');
  assert.equal(ids.size,2);
  const shops=idSet('51001\n51003');
  assert.deepEqual(products.filter(x=>matches(x,{ids,shops})),[p]);
  assert(matches(p,{ids:idSet(' \n')}));
});
test('类目可选任一级，送审和审核使用各自的自然日',()=>{
  assert(products.every(item=>item.categories.length===4));
  for(const category of ['箱包','女包','手提包','帆布手提包'])assert(matches(p,{category}));
  assert(!matches(p,{category:'太阳镜'}));
  assert(matches(p,{submitted:['2026-12-27','2026-12-27'],reviewed:['2026-12-28','2026-12-28']}));
  assert(!matches(p,{submitted:['2026-12-28']}));
  assert(!matches(p,{reviewed:['','2026-12-27']}));
});
test('混合上下限必须属于同一 TOP3 品牌',()=>{
  assert(matches(p,{min:[.99],max:[1,.86,.95]}));
  assert(!matches(p,{min:[.99],max:[1,.86,.94]}));
  assert(!matches(p,{max:[0]}));
});
test('相似度色条边界',()=>{
  assert.deepEqual([0,.899,.90,.969,.97,1].map(scoreTone),['red','red','yellow','yellow','green','green']);
});
test('同一品牌按图片去重，排名按张数而非分数',()=>{
  assert.equal(p.images.length,47);
  assert.deepEqual(p.groups.map(g=>g.ids.size),[32,18,9,3]);
  assert.deepEqual(p.top.map(g=>g.brand),['DIOR','GUCCI','CHANEL']);
  assert.deepEqual(aggregate([]),[]);
});
test('三维最大值可来自不同识别框和不同图片',()=>{
  assert.deepEqual(p.images[0].groups[0].maxima,[.99,.86,.93]);
  assert.deepEqual(p.top[0].maxima,[.99,.86,.95]);
  assert.equal(p.images[0].groups[0].ids.size,1);
});
test('同一 TOP3 品牌同时满足下限，包含相等',()=>{
  assert(matches(p,{brand:'DIOR',min:[.99,.86,.95]}));
  assert(!matches(p,{min:[.99,.98,.90]}));
  assert(!matches(p,{brand:'LV'}));
  assert(!matches(p,{id:'0'}));
});
test('图片坐标在视口内，支持近百图商品',()=>{
  assert(products.some(item=>item.total>=98));
  for(const item of products) for(const im of item.images) for(const {value:r} of im.result){
    assert(r.x>=0&&r.y>=0&&r.x+r.width<=100&&r.y+r.height<=100);
  }
});

test('双框支持单侧、空值及闭区间，拒绝越界和反向输入',()=>{
  assert.deepEqual(scoreRange('0.8','0.95'),[.8,.95]);
  assert.deepEqual(scoreRange('','.9'),[0,.9]);
  assert.deepEqual(scoreRange('0.9',''),[.9,1]);
  assert.deepEqual(scoreRange('',''),[0,1]);
  assert.deepEqual(scoreRange('0','1.00'),[0,1]);
  assert.equal(scoreRange('1','0'),null);
  for(const raw of ['-1','1.1','0.9-','0-1-2','abc','.','1e0']){
    assert.equal(scoreRange(raw,''),null);
    assert.equal(scoreRange('',raw),null);
  }
  const bounds=p.top[0].maxima.map(x=>scoreRange(String(x),String(x)));
  assert(matches(p,{min:bounds.map(b=>b[0]),max:bounds.map(b=>b[1])}));
});
test('任务独立且可与商品 ID 取交集',()=>{
  assert.equal(new Set(products.map(x=>x.taskId)).size,products.length);
  const ids=idSet('83920165');
  assert.equal(products.filter(x=>matches(x,{ids})).length,2);
  assert.deepEqual(products.filter(x=>matches(x,{ids,taskIds:idSet('920014\n920001')})),[products.at(-1)]);
});
test('OCR 同图同类只计一次，包含无品牌的图片',()=>{
  assert.deepEqual([...ocrCounts([{ocr:['含中文','含中文','含网址']},{ocr:['含网址']}])],[['含中文',1],['含网址',2]]);
  assert.equal(products[1].ocr.size,0);
  assert(products[2].images.some(im=>!im.result.length && im.ocr.length));
  for(const task of products)assert.deepEqual(ocrCounts(task.images),task.ocr);
});
test('列表最多两个品牌，筛选仍可看到排名第三的命中品牌',()=>{
  assert(products.every(x=>visibleBrands(x).length<=2));
  assert(products.filter(x=>visibleBrands(x).length===1).length>products.length/2);
  assert.deepEqual(visibleBrands(p),p.top.slice(0,2));
  assert(visibleBrands(p,{brand:'CHANEL'}).includes(p.top[2]));
});

test('OCR 多选按任务取并集，无仅匹配整条任务没有问题，跨字段取交集',()=>{
  const idsFor=(ocr,other={})=>products.filter(x=>matches(x,{ocr,...other})).map(x=>x.taskId);
  assert.equal(idsFor([]).length,products.length);
  assert.deepEqual(idsFor(['无']),['920002','920005','920008','920011','920014']);
  const taskIds=idSet('920004\n920005\n920006\n920007');
  assert.deepEqual(idsFor(['含中文','含网址'],{taskIds}),['920004','920007']);
  assert.deepEqual(idsFor(['无','含马赛克'],{taskIds}),['920005','920006']);
  assert.deepEqual(idsFor(['含中文','含网址'],{brand:'DIOR',id:'83920176'}),['920001']);
  assert.deepEqual(idsFor(['无'],{id:'83920176'}),[]);
});
