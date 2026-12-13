import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gmail, nextReset, access } from '../server/access.js';
import ask from '../api/ask.js';

test('Gmail canonicalization and IST midnight', () => {
  assert.equal(gmail(' A.Bc+audit@GMAIL.com '),'abc@gmail.com');
  for (const bad of ['a@company.org','a@gmail.com.test','a@b@gmail.com','a..b@gmail.com']) assert.equal(gmail(bad),null);
  const midnight = Date.parse('2026-12-13T18:30:00Z');
  assert.equal(nextReset(midnight-1),midnight);
  assert.equal(nextReset(midnight),midnight+86400000);
});

test('verification, expiry, sign-out, cross-device and concurrent quotas', async t => {
  Object.assign(process.env,{NVIDIA_API_KEY:'mock',DESCOPE_PROJECT_ID:'mock',NEXT_PUBLIC_DESCOPE_BASE_URL:'https://api.descope.com',
    KV_REST_API_URL:'https://redis.invalid',KV_REST_API_TOKEN:'mock',TERMINAL_SECRET:'x'.repeat(64)});
  const db = new Map();
  let now = Date.parse('2026-12-13T12:00:00Z');
  let modelCalls = 0;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',async (url,opts) => {
    const body = JSON.parse(opts.body);
    if (url.startsWith('https://api.descope.com/')) {
      if (url.includes('signup-in')) return Response.json({});
      if (body.code !== '123456') return Response.json({}, {status:400});
      return Response.json({sessionJwt:'mock',user:{email:body.loginId,verifiedEmail:true}});
    }
    if (url.startsWith('https://integrate.api.nvidia.com/')) {
      modelCalls++;
      assert(!opts.body.includes('@gmail.com'));
      return Response.json({choices:[{message:{content:'Mock reply'}}]});
    }
    assert.equal(url,process.env.KV_REST_API_URL);
    assert(!opts.body.includes('@gmail.com'));
    for (const [key,entry] of db) if (entry.expires<=now) db.delete(key);
    const [op,key,value,flag,time,option] = body;
    let result = db.get(key)?.value ?? null;
    if (op==='SET' && option==='NX' && db.has(key)) result=null;
    else if (op==='SET') {
      db.set(key,{value,expires:flag==='EXAT'?time*1000:now+time*1000});
      result='OK';
    } else if (op==='DEL' || op==='GETDEL') db.delete(key);
    else if (op==='EVAL') {
      const used = db.get(flag)?.value || 0;
      result = used >= time ? -1 : used+1;
      if (result > 0) db.set(flag,{value:result,expires:option*1000});
    }
    return Response.json({result});
  });
  async function call(fn,body,cookie='',origin='https://portfolio.test') {
    const res = {headers:{},setHeader(key,value){this.headers[key]=value;},status(status){this.code=status;return this;},json(data){this.body=data;}};
    await fn({method:body?'POST':'GET',body,headers:{host:'portfolio.test',origin,cookie,'content-type':'application/json'}},res);
    return res;
  }
  const email='tester@gmail.com';
  const send = address=>call(access,{action:'send',email:address});
  const check = (cookie,code='123456')=>call(access,{action:'verify',email,code},cookie);
  const challenge = res=>res.headers['Set-Cookie'].split(';')[0];
  const session = res=>res.headers['Set-Cookie'][1].split(';')[0];
  const question = cookie=>call(ask,{question:'Hello',email,remaining:100},cookie);
  assert.equal((await question('')).code,401);
  assert.equal((await send('tester@elsewhere.com')).code,400);
  assert.equal((await call(access,{action:'send',email},'','https://unrelated.test')).code,403);
  const first = challenge(await send(email));
  assert.equal((await send('t.ester+alias@gmail.com')).code,429);
  assert.equal((await check(first,'000000')).code,400);
  const verified = await check(first);
  assert.match(verified.headers['Set-Cookie'][1],/HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await check(first)).code,400);
  const browser1 = session(verified);
  now+=61000;
  const browser2 = session(await check(challenge(await send('t.ester+alias@gmail.com'))));
  const results = await Promise.all(Array.from({length:8},(_,i)=>question(i%2?browser1:browser2)));
  assert.equal(results.filter(r=>r.code===200).length,5);
  assert.equal(results.filter(r=>r.code===429).length,3);
  assert.equal(modelCalls,5);
  assert.equal((await call(access,null,browser2)).body.remaining,0);
  await call(access,{action:'logout'},browser1);
  assert.equal((await question(browser1)).code,401);
  now+=61000;
  assert.equal((await check(challenge(await send(email)))).body.remaining,0);
  now=nextReset(now);
  assert.equal((await question(browser2)).code,401);
  const expired = challenge(await send(email));
  now+=301000;
  assert.equal((await check(expired)).code,400);
  assert.equal((await check(challenge(await send(email)))).body.remaining,5);
});
