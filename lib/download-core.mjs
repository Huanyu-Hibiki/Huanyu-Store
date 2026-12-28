/** 下载裁决与限频的纯逻辑（无 DB/运行时依赖），供 node:test 直测与下载路由复用。
 *  二期 Fail-Closed 白名单契约：
 *  - 仅登记于 products.free_skill 的包允许匿名下载；
 *  - 登记于 products.paid_skill 的包仅当 entitled=true（有效权益或发布者自测）放行，否则 402 inactive；
 *  - 未登记的孤儿 release 一律 404 not_found，杜绝先 publish 后配置期间的闭源泄露。 */
import { latestOf } from './publish-core.mjs';

export const DOWNLOAD_WINDOW_MS=60_000;
export const DOWNLOAD_WINDOW_MAX=60;
export const DOWNLOAD_MAP_KEY_MAX=10_000;

/** 滑动窗口限频判定。
 *  @param {Map<string, number[]>} hits
 *  @param {string} key @param {number} now
 *  @param {{windowMs?:number,max?:number}} [limits] @returns {boolean} */
export function slidingWindowAllow(hits,key,now,{windowMs=DOWNLOAD_WINDOW_MS,max=DOWNLOAD_WINDOW_MAX}={}){
  if (hits.size>DOWNLOAD_MAP_KEY_MAX) hits.clear();
  const existing=hits.get(key);
  const fresh=(existing??[]).filter((at)=>now-at<windowMs);
  if (!fresh.length&&existing) hits.delete(key);
  if (fresh.length>=max) return false;
  fresh.push(now);
  hits.set(key,fresh);
  return true;
}

/** @typedef {{version:string,sha256:string,size:number,blob_path:string,yanked:boolean}} ReleaseRowLike
 *  @typedef {{ok:true,row:{version:string,sha256:string,size:number,blob_path:string}}} DownloadTarget
 *  @typedef {{ok:false,status:402|404,error:string,message:string}} DownloadRefusal */

/** 白名单 Fail-Closed 下载裁决：
 *  1. paidSkills 命中 → 未授权恒 402 inactive（先于版本存在性，不泄版本态）；已授权继续解析版本；
 *  2. 非 freeSkills（含孤儿 release 与未知 skill）→ 恒 404 not_found；
 *  3. 缺省版本 = 最高未 yank；指定版本须存在且未 yank；全部 yank 404。
 *  @param {{skill:string,version:string|null,rows:ReleaseRowLike[],freeSkills:Set<string>,paidSkills:Set<string>,entitled?:boolean}} input
 *  @returns {DownloadTarget|DownloadRefusal} */
export function resolveDownload({skill,version,rows,freeSkills,paidSkills,entitled=false}){
  if (paidSkills.has(skill)){
    if (!entitled) return {ok:false,status:402,error:'inactive',message:'该 Skill 需要有效授权后安装。'};
  } else if (!freeSkills.has(skill)){
    return {ok:false,status:404,error:'not_found',message:'未找到该 Skill。'};
  }
  const standing=rows.filter((row)=>!row.yanked);
  const target=version==null
    ?(standing.length?latestOf(standing):null)
    :(standing.find((row)=>row.version===version)?.version??null);
  if (!target) return {ok:false,status:404,error:'not_found',message:'未找到可用版本。'};
  const row=standing.find((item)=>item.version===target);
  return {ok:true,row:{version:row.version,sha256:row.sha256,size:row.size,blob_path:row.blob_path}};
}
