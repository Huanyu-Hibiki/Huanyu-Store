import test from 'node:test';
import assert from 'node:assert/strict';
// 商品注册/合并更新的纯逻辑（对齐 CLI 端契约：skills.js isSkillName 规范名 + test/fixture.js 的
// PUT products 参考实现——字段白名单、合并语义、配对冲突判定逐条同构）。
import { applyProductUpdate, isCanonicalSkillName, PRICE_PLAN_MAX_LENGTH, PRICE_PLANS_MAX, PRICES_MAX_BYTES } from '../lib/store-core.mjs';

test('isCanonicalSkillName：^[a-z0-9][a-z0-9-]*$ 且排除 Windows 保留名（对齐 CLI skills.js）', () => {
  for (const good of ['a', 'demo-skill', 'a-b2', '0start', 'com-tail', 'connect']) assert.equal(isCanonicalSkillName(good), true, good);
  for (const bad of ['', 'A', 'Demo', '-a', 'a_b', 'a.b', 'a b', '中文', 42, null, undefined,
    'con', 'prn', 'aux', 'nul', 'com1', 'lpt9', 'CON', 'Com3', 'con.x']) assert.equal(isCanonicalSkillName(bad), false, String(bad));
});

test('applyProductUpdate：非法规范名 400 语义（Skill 名无效）', () => {
  for (const bad of ['Bad', 'a_b', 'con']) {
    const result = applyProductUpdate(bad, {}, null, []);
    assert.equal(result.ok, false);
    assert.equal(result.error, 'invalid_field');
    assert.match(result.message, /Skill 名无效/);
  }
});

test('applyProductUpdate：请求体须为对象，未知字段拒绝', () => {
  for (const body of [null, 'text', 42, [], true]) {
    const result = applyProductUpdate('a-skill', body, null, []);
    assert.equal(result.ok, false, String(body));
    assert.equal(result.error, 'invalid_field');
  }
  const unknown = applyProductUpdate('a-skill', { bogus: 'x' }, null, []);
  assert.equal(unknown.ok, false);
  assert.match(unknown.message, /未知字段 bogus/);
});

test('applyProductUpdate：name 文本字段校验（必填非空 trim、≤500）；summary/repo/page 校验非法值与 null 清空', () => {
  const long = 'x'.repeat(501);
  const valid = { name: '合法文本', summary: '合法文本', repo: 'https://example.com/repo', page: '/store/a-skill/' };
  for (const bad of ['', '   ', long, 42, null]) {
    const result = applyProductUpdate('a-skill', { name: bad }, null, []);
    assert.equal(result.ok, false, `name=${JSON.stringify(bad)}`);
    assert.match(result.message, /name 无效/);
  }
  for (const field of ['summary', 'repo', 'page']) {
    for (const bad of ['', '   ', long, 42]) {
      const result = applyProductUpdate('a-skill', { [field]: bad }, null, []);
      assert.equal(result.ok, false, `${field}=${JSON.stringify(bad)}`);
      assert.match(result.message, new RegExp(`${field} 无效`));
    }
    assert.equal(applyProductUpdate('a-skill', { [field]: valid[field] }, null, []).ok, true, field);
    const cleared = applyProductUpdate('a-skill', { [field]: null }, null, []);
    assert.equal(cleared.ok, true, `${field}=null 应允许清空`);
    assert.equal(cleared.product[field], field === 'summary' ? '' : null);
  }
});

test('applyProductUpdate：free/paid 须为合法规范名或 null 解绑（双双为空时终审拒绝）', () => {
  for (const field of ['free', 'paid']) {
    for (const bad of ['', 'Bad', 'a_b', 'con', 42, { skill: 'a-skill' }]) {
      const result = applyProductUpdate('a-skill', { [field]: bad }, null, []);
      assert.equal(result.ok, false, `${field}=${JSON.stringify(bad)}`);
      assert.match(result.message, new RegExp(`${field} 无效`));
    }
    assert.equal(applyProductUpdate('a-skill', { [field]: 'good-name' }, null, []).ok, true, field);
  }
  const existing = {
    id: 'a-skill', name: 'A', summary: '', repo: null, page: null,
    free: { skill: 'a-skill' }, paid: { skill: 'a-pro' }, prices: {},
    category: '未分类', listed: true, license: null, free_highlights: [], pro_highlights: [], included_skills: [],
  };
  const unbindPaid = applyProductUpdate('a-skill', { paid: null }, existing, []);
  assert.equal(unbindPaid.ok, true);
  assert.equal(unbindPaid.product.paid, null);
  const unbindBoth = applyProductUpdate('a-skill', { free: null, paid: null }, existing, []);
  assert.equal(unbindBoth.ok, false);
  assert.match(unbindBoth.message, /缺少 free\/paid/);
});

test('applyProductUpdate：prices 形状校验（方案名/amount/currency/interval）与单方案 null 删除', () => {
  const good = (prices) => applyProductUpdate('a-skill', { prices }, null, []);
  assert.equal(good({}).ok, true);
  assert.equal(good({ lifetime: { amount: 9900, currency: 'cny', interval: null } }).ok, true);
  assert.equal(good({ yearly: { amount: 12000, currency: 'CNY' } }).ok, true, '大写币种按 CLI fixture 的 /i 容忍');
  assert.equal(good({ monthly: { amount: 1, currency: 'cny', interval: 'month' } }).ok, true);
  const withTwo = {
    id: 'a-skill', name: 'A', summary: '', repo: null, page: null,
    free: { skill: 'a-skill' }, paid: { skill: 'a-pro' },
    prices: { lifetime: { amount: 9900, currency: 'cny', interval: null }, monthly: { amount: 1900, currency: 'cny', interval: 'month' } },
    category: '未分类', listed: true, license: null, free_highlights: [], pro_highlights: [], included_skills: [],
  };
  const removedPlan = applyProductUpdate('a-skill', { prices: { monthly: null } }, withTwo, []);
  assert.equal(removedPlan.ok, true, '传 prices[plan]=null 应删除该方案');
  assert.deepEqual(Object.keys(removedPlan.product.prices), ['lifetime']);
  for (const bad of [null, 'x', [], 42,
    { Bad: { amount: 1, currency: 'cny' } }, { '-x': { amount: 1, currency: 'cny' } },
    { lifetime: 'x' }, { lifetime: [] },
    { lifetime: { amount: 'x', currency: 'cny' } }, { lifetime: { amount: 0, currency: 'cny' } },
    { lifetime: { amount: -1, currency: 'cny' } }, { lifetime: { amount: 1.5, currency: 'cny' } },
    { lifetime: { currency: 'cny' } }, { lifetime: { amount: 1, currency: 'cn' } },
    { lifetime: { amount: 1, currency: 'cnyx' } }, { lifetime: { amount: 1, currency: 42 } },
    { lifetime: { amount: 1, currency: 'cny', interval: 42 } },
  ]) {
    const result = good(bad);
    assert.equal(result.ok, false, `prices=${JSON.stringify(bad)}`);
    assert.match(result.message, /prices 无效/);
  }
});

test('applyProductUpdate：创建缺省与 CLI fixture 一致——id 取 URL 规范名、name 兜底同名、free 指向自身；纯 Pro 创建默认 free=null', () => {
  const result = applyProductUpdate('new-skill', { summary: '预告。' }, null, []);
  assert.equal(result.ok, true);
  assert.deepEqual(result.product, {
    id: 'new-skill', name: 'new-skill', summary: '预告。', repo: null, page: null,
    free: { skill: 'new-skill' }, paid: null, prices: {},
    category: '未分类', listed: true, license: null,
    free_highlights: [], pro_highlights: [], included_skills: [],
  });
  const purePro = applyProductUpdate('sigil-pro', { name: 'sigil-pro', paid: 'sigil-pro' }, null, []);
  assert.equal(purePro.ok, true, '仅提供 paid 创建纯 Pro 商品时不应因默认 free===paid 撞车');
  assert.equal(purePro.product.free, null);
  assert.deepEqual(purePro.product.paid, { skill: 'sigil-pro' });
  const full = applyProductUpdate('new-skill', {
    name: '新技能', free: 'new-skill', paid: 'new-skill-pro',
    prices: { lifetime: { amount: 1900, currency: 'cny', interval: null } },
  }, null, []);
  assert.equal(full.product.name, '新技能');
  assert.deepEqual(full.product.paid, { skill: 'new-skill-pro' });
});

test('applyProductUpdate：二期双版本扩展字段（category/listed/license/highlights/included_skills）校验', () => {
  const ok = applyProductUpdate('huanyu-sigil', {
    name: 'huanyu-sigil',
    category: '品牌与视觉',
    listed: true,
    license: 'MIT',
    free_highlights: ['参数化 Logo 基因生成', '黑白裸奔几何审计'],
    pro_highlights: ['多产品矩阵编排'],
    included_skills: ['huanyu-sigil-audit'],
  }, null, []);
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.equal(ok.product.category, '品牌与视觉');
  assert.equal(ok.product.listed, true);
  assert.equal(ok.product.license, 'MIT');
  assert.deepEqual(ok.product.free_highlights, ['参数化 Logo 基因生成', '黑白裸奔几何审计']);
  assert.deepEqual(ok.product.pro_highlights, ['多产品矩阵编排']);
  assert.deepEqual(ok.product.included_skills, ['huanyu-sigil-audit']);

  // 非法值拒绝
  assert.equal(applyProductUpdate('huanyu-sigil', { category: '' }, null, []).ok, false);
  assert.equal(applyProductUpdate('huanyu-sigil', { listed: 'yes' }, null, []).ok, false);
  assert.equal(applyProductUpdate('huanyu-sigil', { license: '' }, null, []).ok, false);
  assert.equal(applyProductUpdate('huanyu-sigil', { license: null }, null, []).ok, true);
  assert.equal(applyProductUpdate('huanyu-sigil', { free_highlights: Array(11).fill('x') }, null, []).ok, false);
  assert.equal(applyProductUpdate('huanyu-sigil', { pro_highlights: ['ok\u202ebad'] }, null, []).ok, false);
  assert.equal(applyProductUpdate('huanyu-sigil', { included_skills: ['BadName'] }, null, []).ok, false);
  assert.equal(applyProductUpdate('huanyu-sigil', { included_skills: ['huanyu-sigil'] }, null, []).ok, false, 'included_skills 不得与自身 free/paid 重复');
  assert.equal(applyProductUpdate('huanyu-sigil', { included_skills: ['dup', 'dup'] }, null, []).ok, false, 'included_skills 不得重复');
});

test('applyProductUpdate：合并更新只动提供的键；prices 按方案名合并、同方案覆盖', () => {
  const existing = {
    id: 'a-skill', name: '旧名', summary: '旧摘要', repo: 'https://example.com/repo', page: null,
    free: { skill: 'a-skill' }, paid: { skill: 'a-pro' }, prices: { lifetime: { amount: 6900, currency: 'cny', interval: null } },
  };
  const touched = applyProductUpdate('a-skill', { summary: '新摘要' }, existing, []);
  assert.equal(touched.ok, true);
  assert.equal(touched.product.summary, '新摘要');
  assert.equal(touched.product.name, '旧名', '未提供的键不动');
  assert.deepEqual(touched.product.prices, { lifetime: { amount: 6900, currency: 'cny', interval: null } });
  assert.deepEqual(touched.product.free, { skill: 'a-skill' });

  const added = applyProductUpdate('a-skill', { prices: { yearly: { amount: 12000, currency: 'cny' } } }, existing, []);
  assert.deepEqual(Object.keys(added.product.prices).sort(), ['lifetime', 'yearly'], 'prices 按方案合并不丢旧方案');
  const replaced = applyProductUpdate('a-skill', { prices: { lifetime: { amount: 9900, currency: 'cny' } } }, existing, []);
  assert.equal(replaced.product.prices.lifetime.amount, 9900, '同方案覆盖');

  const paired = applyProductUpdate('a-skill', { paid: 'a-pro-max' }, existing, []);
  assert.deepEqual(paired.product.paid, { skill: 'a-pro-max' }, 'free/paid 整值替换');
  assert.deepEqual(paired.product.free, { skill: 'a-skill' });
});

test('applyProductUpdate：free 与 paid 相同拒绝、双双缺失拒绝', () => {
  const same = applyProductUpdate('a-skill', { free: 'x-skill', paid: 'x-skill' }, null, []);
  assert.equal(same.ok, false);
  assert.match(same.message, /free 与 paid 不能相同/);
  const bare = {
    id: 'ghost', name: 'ghost', summary: '', repo: null, page: null, free: null, paid: null, prices: {},
  };
  const missing = applyProductUpdate('ghost', {}, bare, []);
  assert.equal(missing.ok, false);
  assert.match(missing.message, /缺少 free\/paid/);
});

test('applyProductUpdate：配对值与他商品冲突（id/free/paid 任一命中）拒绝并指名', () => {
  const otherA = { id: 'demo', name: '演示', summary: '', repo: null, page: null, free: { skill: 'demo-free' }, paid: { skill: 'demo-pro' }, prices: {} };
  const otherB = { id: 'solo', name: 'solo', summary: '', repo: null, page: null, free: null, paid: { skill: 'solo-pro' }, prices: {} };
  const existing = { id: 'a-skill', name: 'A', summary: '', repo: null, page: null, free: { skill: 'a-skill' }, paid: null, prices: {} };
  // 新商品 free 撞他商品 paid / free / id
  for (const value of ['demo-pro', 'demo-free', 'demo']) {
    const result = applyProductUpdate('b-skill', { free: value }, null, [otherA, otherB]);
    assert.equal(result.ok, false, value);
    assert.equal(result.error, 'invalid_field');
    assert.match(result.message, new RegExp(`${value} 已属于其他商品`));
  }
  // 更新时新配对值撞他商品
  const clash = applyProductUpdate('a-skill', { paid: 'solo-pro' }, existing, [otherA, otherB]);
  assert.equal(clash.ok, false);
  assert.match(clash.message, /solo-pro 已属于其他商品/);
  // 与自身 id/free/paid 相同不算冲突；不与他商品重叠的值放行
  const self = applyProductUpdate('a-skill', { paid: 'a-skill' }, existing, [otherA, otherB]);
  assert.equal(self.ok, false, 'free 与 paid 相同仍拒绝');
  const ok = applyProductUpdate('a-skill', { paid: 'a-pro' }, existing, [otherA, otherB]);
  assert.equal(ok.ok, true);
});

// —— 审查修复（security M-1 / quality M2 M3 / L-1）：写入端收紧项 ——

test('增长上限常量导出（方案名 32 / 方案数 16 / 序列化 16KB）', () => {
  assert.equal(PRICE_PLAN_MAX_LENGTH,32);
  assert.equal(PRICE_PLANS_MAX,16);
  assert.equal(PRICES_MAX_BYTES,16384);
});

test('prices 增长上限：方案名 ≤32、方案数 ≤16、序列化字节 ≤16KB，超限 400 语义', () => {
  const plans=(n)=>Object.fromEntries(Array.from({length:n},(_,i)=>[`p${i}`,{amount:1,currency:'cny'}]));
  // 方案名长度 33：正则合法但超长
  const longPlan=applyProductUpdate('a-skill',{prices:{['p'.repeat(33)]:{amount:1,currency:'cny'}}},null,[]);
  assert.equal(longPlan.ok,false);
  assert.match(longPlan.message,/prices 无效/);
  // 方案数 17：直接给足
  const tooMany=applyProductUpdate('a-skill',{prices:plans(PRICE_PLANS_MAX+1)},null,[]);
  assert.equal(tooMany.ok,false);
  assert.match(tooMany.message,/prices 无效/);
  // 合法边界：16 方案放行
  assert.equal(applyProductUpdate('a-skill',{prices:plans(PRICE_PLANS_MAX)},null,[]).ok,true);
  // 合并结果越限：既有 16 方案 + 新增 1 → 合并后 17 拒（即使本次只加方案没动别的）
  const fatBase={id:'fat',name:'fat',summary:'',repo:null,page:null,free:{skill:'fat'},paid:null,prices:plans(PRICE_PLANS_MAX)};
  const overflow=applyProductUpdate('fat',{prices:{extra:{amount:1,currency:'cny'}}},fatBase,[]);
  assert.equal(overflow.ok,false);
  assert.match(overflow.message,/prices 无效/);
  // 既有 16 方案、本次不碰 prices → 不误伤
  assert.equal(applyProductUpdate('fat',{summary:'x'},fatBase,[]).ok,true);
  // 序列化字节超 16KB 的载荷整体拒绝（形状/字节任一分支，行为都是 400 prices 无效）
  const huge=applyProductUpdate('a-skill',{prices:{big:{amount:1,currency:'cny',interval:'x'.repeat(20000)}}},null,[]);
  assert.equal(huge.ok,false);
  assert.match(huge.message,/prices 无效/);
});

test('文本字段拒绝 C0/C1 控制字符与 ANSI 转义，仅豁免 \n \t（notes 未来同规则）', () => {
  for (const field of ['name','summary']) {
    for (const bad of ['a\x00b','a\x1b[31mb','a\rb','a\x7fb','a\u0085b','a\u009fb']) {
      const result=applyProductUpdate('a-skill',{[field]:bad},null,[]);
      assert.equal(result.ok,false,`${field}=${JSON.stringify(bad)}`);
      assert.match(result.message,new RegExp(`${field} 无效`));
    }
    // 换行/制表是合法的（说明文本要放多行）
    assert.equal(applyProductUpdate('a-skill',{[field]:'第一行\n第二行\t缩进'},null,[]).ok,true,field);
  }
});

test('文本字段拒绝零宽与方向控制符（bidi 欺骗/不可见注入，security L-5/L-2）', () => {
  // U+200B 零宽空格、U+200F/U+202E 方向覆盖（RTL 欺骗）、U+2028/2029 行/段分隔、U+2066-U+2069 隔离符；
  // L-2 补漏：U+061C ALM、U+FEFF ZWNBSP/BOM、U+00AD 软连字符、U+180E 蒙古语元音分隔符
  for (const field of ['name','summary']) {
    for (const bad of ['a\u200bb','a\u200fb','a\u202eb','a\u202ab','a\u2028b','a\u2029b','a\u2066b','a\u2069b',
      'a\u061cb','a\ufeffb','a\u00adb','a\u180eb']) {
      const result=applyProductUpdate('a-skill',{[field]:bad},null,[]);
      assert.equal(result.ok,false,`${field}=${JSON.stringify(bad)}`);
      assert.match(result.message,new RegExp(`${field} 无效`));
    }
  }
  // repo/page 收紧项共用 CONTROL，同一集合生效
  assert.equal(applyProductUpdate('a-skill',{repo:'https://example.com/a\u202eb'},null,[]).ok,false);
  assert.equal(applyProductUpdate('a-skill',{page:'/store/a\u200bb/'},null,[]).ok,false);
  // 中日韩正文与全角标点不受影响
  assert.equal(applyProductUpdate('a-skill',{summary:'说明：中文、English 与 123。'},null,[]).ok,true);
});

test('page 形状：站内绝对路径 /^\/(?!\/)/，绝对 URL/协议相对/javascript: 全拒', () => {
  const ok=applyProductUpdate('a-skill',{page:'/store/a-skill/'},null,[]);
  assert.equal(ok.ok,true);
  for (const bad of ['http://evil.example/x','//evil.example','javascript:alert(1)','store/x','','/\/evil',' /x']) {
    const result=applyProductUpdate('a-skill',{page:bad},null,[]);
    assert.equal(result.ok,false,JSON.stringify(bad));
    assert.match(result.message,/page 无效/);
  }
});

test('repo 形状：必须 http(s):// 完整 URL', () => {
  for (const good of ['https://github.com/user/repo','http://example.com/a/b?c=d']) {
    assert.equal(applyProductUpdate('a-skill',{repo:good},null,[]).ok,true,good);
  }
  for (const bad of ['ftp://example.com/x','github.com/user/repo','javascript:alert(1)','https://','http://','//example.com/x','example.com']) {
    const result=applyProductUpdate('a-skill',{repo:bad},null,[]);
    assert.equal(result.ok,false,JSON.stringify(bad));
    assert.match(result.message,/repo 无效/);
  }
});

test('price 键集闭合：键必须 ⊆ {amount, currency, interval}，未知键拒绝不透传落库', () => {
  const bad=applyProductUpdate('a-skill',{prices:{lifetime:{amount:1,currency:'cny',bogus:'x'}}},null,[]);
  assert.equal(bad.ok,false);
  assert.match(bad.message,/prices 无效/);
  const extra=applyProductUpdate('a-skill',{prices:{lifetime:{amount:1,currency:'cny',interval:null,extra:1}}},null,[]);
  assert.equal(extra.ok,false);
  assert.equal(applyProductUpdate('a-skill',{prices:{lifetime:{amount:1,currency:'cny',interval:null}}},null,[]).ok,true);
  assert.equal(applyProductUpdate('a-skill',{prices:{lifetime:{amount:1,currency:'cny'}}},null,[]).ok,true);
});
