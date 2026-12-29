import test from 'node:test';
import assert from 'node:assert/strict';
import {products,aggregate,matches} from '../docs/results.js';
const p=products[0];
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
