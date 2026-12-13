import { createHmac, randomBytes } from 'node:crypto';

export const LIMIT = 5;
const sessionName = '__Host-pd-session';
const challengeName = '__Host-pd-code';
const ttl = 300;
const id = () => randomBytes(32).toString('hex');
const hash = value => createHmac('sha256', process.env.TERMINAL_SECRET.trim()).update(value).digest('hex');

export function gmail(input) {
  if (typeof input !== 'string' || input.length > 254) return null;
  const match = /^([a-z0-9]+(?:\.[a-z0-9]+)*)(?:\+[a-z0-9._-]+)?@gmail\.com$/i.exec(input.trim());
  if (!match) return null;
  const name = match[1].toLowerCase().replaceAll('.', '');
  return name.length <= 30 ? name + '@gmail.com' : null;
}

export function nextReset(now = Date.now()) {
  const ist = 330 * 60000;
  return (Math.floor((now + ist) / 86400000) + 1) * 86400000 - ist;
}

class AccessError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const unauthorized = () => new AccessError(401, 'Verify your Gmail to use the terminal.');
const invalidCode = () => new AccessError(400, 'Invalid or expired code. Try the latest email.');
const slowDown = () => new AccessError(429, 'Too many attempts. Please try again later.');

export function failure(res, error) {
  if (error instanceof AccessError) return res.status(error.status).json({error:error.message});
  // Do not log provider payloads: they can contain addresses, tokens or codes.
  console.warn('Terminal verification service unavailable');
  return res.status(503).json({error:'Verification is unavailable. Please try again later.'});
}

export function checkRequest(req) {
  if (req.method === 'POST') {
    const origin = req.headers.origin;
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '') ||
        (origin && origin !== 'https://' + req.headers.host) ||
        req.headers['sec-fetch-site'] === 'cross-site') {
      throw new AccessError(403, 'Use the portfolio terminal to continue.');
    }
  }
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN ||
      !process.env.DESCOPE_PROJECT_ID || !(process.env.TERMINAL_SECRET?.trim().length >= 32)) {
    throw new Error('Configuration unavailable');
  }
}

function readKey(req, name) {
  const pair = req.headers.cookie?.split(/;\s*/).find(c => c.startsWith(name + '='));
  const token = pair?.slice(name.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? name + ':' + hash(token) : null;
}
function cookie(name, token = '', lifetime = 0) {
  return name + '=' + token + '; Max-Age=' + lifetime + '; Path=/; HttpOnly; Secure; SameSite=Strict';
}

async function redis(...args) {
  const response = await fetch(process.env.KV_REST_API_URL.trim(), {
    method:'POST', headers:{Authorization:'Bearer ' + process.env.KV_REST_API_TOKEN.trim(), 'Content-Type':'application/json'},
    body:JSON.stringify(args), signal:AbortSignal.timeout(4500)
  });
  if (!response.ok) throw new Error('Store unavailable');
  const data = await response.json();
  if (data.error || !Object.hasOwn(data,'result')) throw new Error('Store error');
  return data.result;
}

// Check and increment in a single transaction, including simultaneous tabs or devices.
const counter = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
if current >= tonumber(ARGV[1]) then return -1 end
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIREAT', KEYS[1], ARGV[2]) end
return count`;

async function increment(key, max, until) {
  const used = await redis('EVAL',counter,1,key,max,Math.ceil(until / 1000));
  if (!Number.isInteger(used)) throw new Error('Invalid count');
  return used;
}

export async function quota(req, consume = false) {
  const key = readKey(req,sessionName);
  const identity = key && await redis('GET',key);
  if (!identity || !/^[a-f0-9]{64}$/.test(identity)) throw unauthorized();
  const resetAt = nextReset();
  const daily = 'daily:' + resetAt + ':' + identity;
  const used = consume ? await increment(daily,LIMIT,resetAt) : Number(await redis('GET',daily));
  if (!Number.isInteger(used)) throw new Error('Invalid count');
  return {remaining:used < 0 ? 0 : Math.max(0,LIMIT-used), resetAt, blocked:used < 0};
}

async function descope(action, email, code) {
  const origin = (process.env.NEXT_PUBLIC_DESCOPE_BASE_URL || 'https://api.descope.com').trim().replace(/\/$/,'');
  if (!/^https:\/\/[a-z0-9.-]+\.descope\.com$/i.test(origin)) throw new Error('Invalid issuer');
  const response = await fetch(origin + '/v1/auth/otp/' + action + '/email', {
    method:'POST', headers:{Authorization:'Bearer ' + process.env.DESCOPE_PROJECT_ID.trim(),'Content-Type':'application/json'},
    body:JSON.stringify({loginId:email,code}), signal:AbortSignal.timeout(9000)
  });
  if (response.status === 429) throw slowDown();
  if (!response.ok) {
    console.warn('Email verification service', action, response.status);
    if (code && response.status < 500) throw invalidCode();
    throw new Error('Email service unavailable');
  }
  if (code) {
    const data = await response.json();
    if (!data.sessionJwt || data.user?.verifiedEmail !== true || gmail(data.user.email) !== email) throw invalidCode();
  }
}

async function send(req,res,email,identity) {
  const ip = req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.socket?.remoteAddress;
  const hour = Date.now() + 3600000;
  if (await increment('ip:' + hash('ip:' + ip),20,hour) < 0) throw slowDown();
  if (!await redis('SET','resend:' + identity,'1','EX',60,'NX')) {
    throw new AccessError(429,'Wait a minute before requesting another code.');
  }
  if (await increment('send:' + identity,5,hour) < 0) throw slowDown();
  await descope('signup-in',email);
  const token = id();
  await redis('SET',challengeName + ':' + hash(token),identity,'EX',ttl);
  res.setHeader('Set-Cookie',cookie(challengeName,token,ttl));
  return res.status(200).json({sent:true});
}

async function verify(req,res,email,identity,code) {
  const challenge = readKey(req,challengeName);
  if (!challenge || typeof code !== 'string' || !/^\d{6}$/.test(code)) throw invalidCode();
  if (await redis('GET',challenge) !== identity) throw invalidCode();
  if (await increment('attempts:' + challenge,5,Date.now()+ttl*1000) < 0) throw slowDown();
  await descope('verify',email,code);
  if (await redis('GETDEL',challenge) !== identity) throw invalidCode();
  const token = id();
  const resetAt = nextReset();
  const used = Number(await redis('GET','daily:' + resetAt + ':' + identity));
  if (!Number.isInteger(used)) throw new Error('Invalid count');
  await redis('SET',sessionName + ':' + hash(token),identity,'EXAT', resetAt / 1000);
  res.setHeader('Set-Cookie',[cookie(challengeName),cookie(sessionName,token,Math.ceil((resetAt-Date.now())/1000))]);
  return res.status(200).json({authenticated:true,remaining:Math.max(0,LIMIT-used),resetAt});
}

export async function access(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
    checkRequest(req);
    if (req.method === 'GET') {
      try {
        const {remaining,resetAt} = await quota(req);
        return res.status(200).json({authenticated:true,remaining,resetAt});
      } catch (error) {
        if (error.status === 401) return res.status(200).json({authenticated:false});
        throw error;
      }
    }
    if (req.method !== 'POST') return res.status(405).end();
    const {action, email:address, code} = req.body || {};
    if (action === 'logout') {
      res.setHeader('Set-Cookie',[cookie(challengeName),cookie(sessionName)]);
      const keys = [readKey(req,sessionName),readKey(req,challengeName)].filter(Boolean);
      if (keys.length) await redis('DEL',...keys);
      return res.status(200).json({authenticated:false});
    }
    const email = gmail(address);
    if (!email) throw new AccessError(400,'Enter a valid @gmail.com address.');
    const identity = hash('gmail:' + email);
    if (action === 'send') return await send(req,res,email,identity);
    if (action === 'verify') return await verify(req,res,email,identity,code);
    throw new AccessError(400,'Unknown request.');
  } catch (error) {
    return failure(res,error);
  }
}
