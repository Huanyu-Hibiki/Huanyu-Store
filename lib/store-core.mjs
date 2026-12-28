/** 商品注册/目录的纯逻辑（无 DB/运行时依赖），供 node:test 直接单测与 lib/store.ts 复用。
 *  契约基线 = CLI test/fixture.js 的 PUT products 参考实现（字段白名单/合并语义/配对冲突判定）；
 *  二期演进：支持双版本展示字段（category/listed/license/free_highlights/pro_highlights/included_skills）、
 *  显式 null 清空与单方案删除（prices[plan] = null），以及纯 Pro 商品一步创建。 */
import { Buffer } from 'node:buffer';

// —— 增长上限（防误配/滥用撑爆行与目录载荷）——
export const PRICE_PLAN_MAX_LENGTH=32;
export const PRICE_PLANS_MAX=16;
export const PRICES_MAX_BYTES=16384;
export const HIGHLIGHTS_MAX=10;
export const HIGHLIGHT_ITEM_MAX=160;
export const INCLUDED_SKILLS_MAX=16;

// Windows 保留设备名不能作安装目录，CLI 全链拒绝，服务端同一规则收口
const RESERVED=/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const CANONICAL=/^[a-z0-9][a-z0-9-]*$/;
const PRICE_PLAN=/^[a-z][a-z0-9_-]*$/;
const PRICE_KEYS=new Set(['amount','currency','interval']);
const TEXT_MAX=500;
const SHORT_TEXT_MAX=64;

// 文本字段拒绝 C0/C1 控制字符、ANSI 转义及不可见/双向欺骗字符，仅豁免 \n \t
export const CONTROL=/[\u0000-\u0008\u000b\u000c\u000d-\u001f\u007f-\u009f\u00ad\u180e\u200b-\u200f\u202a-\u202e\u2028\u2029\u2066-\u2069\u061c\ufeff]/;
const PAGE_SHAPE=/^\/(?!\/)/;
const isHttpUrl=(value)=>{ try { const url=new URL(value); return url.protocol==='http:'||url.protocol==='https:'; } catch { return false; } };

const priceShape=(price)=>price&&typeof price==='object'&&!Array.isArray(price)
  &&Number.isSafeInteger(price.amount)&&price.amount>0
  &&typeof price.currency==='string'&&/^[a-z]{3}$/i.test(price.currency)
  &&(price.interval===undefined||price.interval===null
    ||(typeof price.interval==='string'&&price.interval.trim()&&price.interval.length<=24));

/** @param {unknown} value @returns {boolean} */
export function isCanonicalSkillName(value){
  return typeof value==='string'&&CANONICAL.test(value)&&!RESERVED.test(value);
}

/** @typedef {{skill:string}} SkillRef
 *  @typedef {{amount:number,currency:string,interval?:string|null}} Price
 *  @typedef {{id:string,name:string,summary:string,repo:string|null,page:string|null,
 *             free:SkillRef|null,paid:SkillRef|null,prices:Record<string,Price>,
 *             category:string,listed:boolean,license:string|null,
 *             free_highlights:string[],pro_highlights:string[],included_skills:string[]}} Product
 *  @typedef {{ok:true,product:Product}} Applied
 *  @typedef {{ok:false,error:'invalid_field',message:string}} Rejected */

/** prices 方案表校验（allowNullDelete=true 时允许单方案值为 null 表示删除该方案）。
 *  @param {unknown} value @param {{allowNullDelete?:boolean}} [opts] @returns {string|null} */
function pricesProblem(value,{allowNullDelete=false}={}){
  if (!value||typeof value!=='object'||Array.isArray(value)) return 'prices 无效。';
  const entries=Object.entries(value);
  if (entries.length>PRICE_PLANS_MAX) return 'prices 无效。';
  for (const [plan,price] of entries){
    if (!PRICE_PLAN.test(plan)||plan.length>PRICE_PLAN_MAX_LENGTH) return 'prices 无效。';
    if (price===null && allowNullDelete) continue;
    if (!priceShape(price)||!Object.keys(price).every((key)=>PRICE_KEYS.has(key))) return 'prices 无效。';
  }
  if (Buffer.byteLength(JSON.stringify(value))>PRICES_MAX_BYTES) return 'prices 无效。';
  return null;
}

/** @param {unknown} value @param {string} key @returns {string|null} */
function highlightsProblem(value,key){
  if (!Array.isArray(value)||value.length>HIGHLIGHTS_MAX) return `${key} 无效。`;
  for (const item of value){
    if (typeof item!=='string'||!item.trim()||item.length>HIGHLIGHT_ITEM_MAX||CONTROL.test(item)) return `${key} 无效。`;
  }
  return null;
}

/** @param {unknown} value @returns {string|null} */
function includedSkillsProblem(value){
  if (!Array.isArray(value)||value.length>INCLUDED_SKILLS_MAX) return 'included_skills 无效。';
  const seen=new Set();
  for (const item of value){
    if (!isCanonicalSkillName(item)||seen.has(item)) return 'included_skills 无效。';
    seen.add(item);
  }
  return null;
}

/** 字段白名单校验。 @param {Record<string,unknown>} fields @returns {string|null} */
function validateFields(fields){
  for (const [key,value] of Object.entries(fields)){
    if (key==='name'){
      if (typeof value!=='string'||!value.trim()||value.length>TEXT_MAX||CONTROL.test(value)) return 'name 无效。';
    } else if (key==='summary'){
      if (value!==null&&(typeof value!=='string'||!value.trim()||value.length>TEXT_MAX||CONTROL.test(value))) return 'summary 无效。';
    } else if (key==='repo'){
      if (value!==null&&(typeof value!=='string'||!value.trim()||value.length>TEXT_MAX||CONTROL.test(value)||!isHttpUrl(value))) return 'repo 无效。';
    } else if (key==='page'){
      if (value!==null&&(typeof value!=='string'||value.length>TEXT_MAX||CONTROL.test(value)||!PAGE_SHAPE.test(value))) return 'page 无效。';
    } else if (key==='free'||key==='paid'){
      if (value!==null&&!isCanonicalSkillName(value)) return `${key} 无效。`;
    } else if (key==='prices'){
      const problem=pricesProblem(value,{allowNullDelete:true});
      if (problem) return problem;
    } else if (key==='category'){
      if (typeof value!=='string'||!value.trim()||value.length>SHORT_TEXT_MAX||CONTROL.test(value)) return 'category 无效。';
    } else if (key==='listed'){
      if (typeof value!=='boolean') return 'listed 无效。';
    } else if (key==='license'){
      if (value!==null&&(typeof value!=='string'||!value.trim()||value.length>SHORT_TEXT_MAX||CONTROL.test(value))) return 'license 无效。';
    } else if (key==='free_highlights'||key==='pro_highlights'){
      const problem=highlightsProblem(value,key);
      if (problem) return problem;
    } else if (key==='included_skills'){
      const problem=includedSkillsProblem(value);
      if (problem) return problem;
    } else return `未知字段 ${key}。`;
  }
  return null;
}

/** 合并 prices：同方案覆盖、值为 null 的方案删除。 */
function mergePrices(basePrices,patchPrices){
  const merged={...basePrices};
  for (const [plan,price] of Object.entries(patchPrices)){
    if (price===null) delete merged[plan];
    else merged[plan]=price;
  }
  return merged;
}

/** 商品更新终审：定位语义由调用方完成（existing 已按 id/free/paid 命中或为 null=创建）。
 *  创建缺省与 CLI 参考服务一致：id 取 URL 规范名、name 兜底同名；仅提供 paid 且未提供 free 时
 *  自动按纯 Pro 创建（free=null），其余默认 free 指向自身。
 *  @param {string} skill @param {unknown} fields @param {Product|null} existing @param {Product[]} others
 *  @returns {Applied|Rejected} */
export function applyProductUpdate(skill,fields,existing,others){
  const reject=(message)=>({ok:false,error:'invalid_field',message});
  if (!isCanonicalSkillName(skill)) return reject('Skill 名无效。');
  if (!fields||typeof fields!=='object'||Array.isArray(fields)) return reject('请求体须为 JSON 对象。');
  const invalid=validateFields(fields);
  if (invalid) return reject(invalid);
  const pureProCreate=!existing && fields.free===undefined && typeof fields.paid==='string';
  const base=existing
    ? {
        category:'未分类',listed:true,license:null,free_highlights:[],pro_highlights:[],included_skills:[],
        ...existing,
      }
    : {
        id:skill,name:skill,summary:'',repo:null,page:null,
        free:pureProCreate?null:{skill},paid:null,prices:{},
        category:'未分类',listed:true,license:null,
        free_highlights:[],pro_highlights:[],included_skills:[],
      };
  const next={
    ...base,
    ...(fields.name!==undefined?{name:fields.name}:{}),
    ...(fields.summary!==undefined?{summary:fields.summary===null?'':fields.summary}:{}),
    ...(fields.repo!==undefined?{repo:fields.repo}:{}),
    ...(fields.page!==undefined?{page:fields.page}:{}),
    ...(fields.free!==undefined?{free:fields.free===null?null:{skill:fields.free}}:{}),
    ...(fields.paid!==undefined?{paid:fields.paid===null?null:{skill:fields.paid}}:{}),
    ...(fields.prices!==undefined?{prices:mergePrices(base.prices,fields.prices)}:{}),
    ...(fields.category!==undefined?{category:fields.category.trim()}:{}),
    ...(fields.listed!==undefined?{listed:fields.listed}:{}),
    ...(fields.license!==undefined?{license:fields.license===null?null:fields.license.trim()}:{}),
    ...(fields.free_highlights!==undefined?{free_highlights:fields.free_highlights.map((s)=>s.trim())}:{}),
    ...(fields.pro_highlights!==undefined?{pro_highlights:fields.pro_highlights.map((s)=>s.trim())}:{}),
    ...(fields.included_skills!==undefined?{included_skills:[...fields.included_skills]}:{}),
  };
  const mergedProblem=pricesProblem(next.prices,{allowNullDelete:false});
  if (mergedProblem) return reject(mergedProblem);
  if (next.free&&next.paid&&next.free.skill===next.paid.skill) return reject('free 与 paid 不能相同。');
  if (!next.free&&!next.paid) return reject('商品缺少 free/paid。');
  const primarySet=new Set([next.free?.skill,next.paid?.skill].filter(Boolean));
  for (const included of next.included_skills){
    if (primarySet.has(included)) return reject('included_skills 不能与自身 free/paid 重复。');
  }
  for (const skillName of [next.free?.skill,next.paid?.skill]){
    if (skillName&&others.some((item)=>[item.id,item.free?.skill,item.paid?.skill].includes(skillName)))
      return reject(`${skillName} 已属于其他商品。`);
  }
  return {ok:true,product:next};
}
