// Radon's built-in Luau obfuscator. Real, no AI.
// It minifies the code, scrambles every byte with a key, and wraps it in a small loader.
// The loader puts the real code back together and runs it, so the script still works the same.

const KW = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while continue export type'.split(' '))

/* Break Lua/Luau into pieces so we never change what's inside a string or a comment. */
export function tokens(src) {
  const t = [], n = src.length
  let i = 0
  const long = () => { // long bracket [[ ]] / [==[ ]==], used after [ or --[
    let j = i + 1, eq = 0
    while (src[j] === '=') { eq++; j++ }
    if (src[j] !== '[') return -1
    const close = ']' + '='.repeat(eq) + ']'
    const end = src.indexOf(close, j + 1)
    return end < 0 ? n : end + close.length
  }
  while (i < n) {
    const c = src[i]
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { let j = i + 1; while (j < n && ' \t\r\n'.includes(src[j])) j++; t.push({ k: 'sp', v: src.slice(i, j) }); i = j; continue }
    if (c === '-' && src[i + 1] === '-') { // comment
      if (src[i + 2] === '[') { const save = i; i += 2; const e = long(); if (e > 0) { t.push({ k: 'cm', v: src.slice(save, e) }); i = e; continue } i = save }
      let j = i + 2; while (j < n && src[j] !== '\n') j++; t.push({ k: 'cm', v: src.slice(i, j) }); i = j; continue
    }
    if (c === '[' && (src[i + 1] === '[' || src[i + 1] === '=')) { const e = long(); if (e > 0) { t.push({ k: 'str', v: src.slice(i, e) }); i = e; continue } }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n) { if (src[j] === '\\') { j += 2; continue } if (src[j] === c) { j++; break } if (src[j] === '\n') break; j++ } t.push({ k: 'str', v: src.slice(i, j) }); i = j; continue }
    if (c === '`') { let j = i + 1; while (j < n) { if (src[j] === '\\') { j += 2; continue } if (src[j] === '`') { j++; break } j++ } t.push({ k: 'str', v: src.slice(i, j) }); i = j; continue }
    if (c >= '0' && c <= '9' || (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) { let j = i; const hex = c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X'); const set = hex ? '0123456789abcdefABCDEF.xXpP+-' : '0123456789.eE+-'; j = i + (hex ? 2 : 0); while (j < n && (set.includes(src[j]) && !((src[j] === '+' || src[j] === '-') && !'eEpP'.includes(src[j - 1])))) j++; t.push({ k: 'num', v: src.slice(i, j) }); i = j; continue }
    if (/[A-Za-z_]/.test(c)) { let j = i + 1; while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++; const v = src.slice(i, j); t.push({ k: KW.has(v) ? 'kw' : 'name', v }); i = j; continue }
    // multi-char symbols
    const three = src.substr(i, 3), two = src.substr(i, 2)
    if (three === '...' || three === '..=') { t.push({ k: 'sym', v: three }); i += 3; continue }
    if (['==', '~=', '<=', '>=', '..', '::', '+=', '-=', '*=', '/=', '%=', '^=', '//'].includes(two)) { t.push({ k: 'sym', v: two }); i += 2; continue }
    t.push({ k: 'sym', v: c }); i++
  }
  return t
}

/* Drop comments and spare spaces, but keep the code valid. */
export function minify(src) {
  const t = tokens(src).filter(x => x.k !== 'cm')
  let out = ''
  const word = s => /[A-Za-z0-9_]/.test(s)
  for (const x of t) {
    if (x.k === 'sp') continue
    const last = out[out.length - 1] || ''
    const first = x.v[0]
    // keep a gap so two tokens don't fuse into one (names, numbers, -- , .. , etc.)
    if (last && ((word(last) && word(first)) || (last === '-' && first === '-') || (last === '.' && first === '.') || (/[0-9]/.test(last) && first === '.') || (last === '[' && first === '[') || (last === ':' && first === ':')))
      out += ' '
    out += x.v
  }
  return out
}

const RAND = (seed => () => (seed = seed * 16807 % 2147483647) / 2147483647)(Date.now() % 2147483647 || 7)
/* Confusing names made of I, l, 1. */
function junkName(used) {
  const ch = 'Il1'
  for (;;) { let s = 'Il'[Math.floor(RAND() * 2)]; const len = 3 + Math.floor(RAND() * 6); for (let i = 0; i < len; i++) s += ch[Math.floor(RAND() * 3)]; if (!used.has(s)) { used.add(s); return s } }
}

/* The real thing. Give it Luau source, get back obfuscated Luau that runs the same. */
export function obfuscate(src, { minify: doMin = true } = {}) {
  const body = doMin ? minify(src) : src
  const bytes = []
  for (let i = 0; i < body.length; i++) bytes.push(body.charCodeAt(i) & 0xff)
  const key = 1 + Math.floor(RAND() * 254)
  const used = new Set(KW)
  const [D, K, T, S, I, F] = [0, 0, 0, 0, 0, 0].map(() => junkName(used))
  const enc = bytes.map(b => b ^ key)
  // wrap the number list so it doesn't become one giant line
  const rows = []
  for (let i = 0; i < enc.length; i += 20) rows.push(enc.slice(i, i + 20).join(','))
  const junk = `local ${junkName(used)}=bit32.bxor(0x${Math.floor(RAND() * 65535).toString(16).toUpperCase()},${Math.floor(RAND() * 255)})`
  return `-- Obfuscated by Radon
${junk}
local ${D}=string.char
local ${K}=${key}
local ${T}={
${rows.join(',\n')}
}
local ${S}={}
for ${I}=1,#${T} do ${S}[${I}]=${D}(bit32.bxor(${T}[${I}],${K})) end
local ${F}=(loadstring or load)(table.concat(${S}),"=radon")
return ${F}()`
}

/* The decoder on its own, so a test can prove the bytes turn back into the exact code. */
export function decoderProgram(src, { minify: doMin = true } = {}) {
  const body = doMin ? minify(src) : src
  const bytes = []
  for (let i = 0; i < body.length; i++) bytes.push(body.charCodeAt(i) & 0xff)
  const key = 1 + Math.floor(RAND() * 254)
  const enc = bytes.map(b => b ^ key)
  return { prog: `local t={${enc.join(',')}}
local s={}
for i=1,#t do s[i]=string.char(bit32.bxor(t[i],${key})) end
return table.concat(s)`, expect: body }
}

/* HttpGet links are made by the server now (radonai.xyz/s/<id>): the stored code is obfuscated and each link
   is locked to one device. The app builds its loader from what POST /api/script/save returns, not from here. */
