import test from 'node:test';
import assert from 'node:assert/strict';
import {products,aggregate,matches,idSet,scoreTone} from '../docs/results.js';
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
