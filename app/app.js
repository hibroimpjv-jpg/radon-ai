/* Radon AI — the app. A mockup with real tools: obfuscate, HttpGet, Git, a code check and settings. No AI. */

/* ---------- the demo scripts (same as the website) ---------- */
const SCRIPTS = [
  { key:'aim', label:'Aimbot', icon:'aim', file:'aim.lua', ask:'Make an aimbot',
    code:`local Run = game:GetService("RunService")
local camera = workspace.CurrentCamera
local targets = workspace.Targets

local function nearest(eye)
  local best, range = nil, 120
  for _, dummy in targets:GetChildren() do
    local spot = dummy:GetPivot().Position
    local away = (spot - eye).Magnitude
    if away < range then
      best, range = spot, away
    end
  end
  return best
end

Run.RenderStepped:Connect(function()
  local eye = camera.CFrame.Position
  local spot = nearest(eye)
  if not spot then return end
  camera.CFrame = CFrame.lookAt(eye, spot)
end)` },
  { key:'esp', label:'ESP', icon:'eye', file:'esp.lua', ask:'Make an ESP',
    code:`local Players = game:GetService("Players")
local me = Players.LocalPlayer

local function outline(character)
  local glow = Instance.new("Highlight")
  glow.FillTransparency = 1
  glow.OutlineColor = Color3.new(1, 1, 1)
  glow.Parent = character
end

local function watch(player)
  if player == me then return end
  player.CharacterAdded:Connect(outline)
  if player.Character then
    outline(player.Character)
  end
end

for _, player in Players:GetPlayers() do
  watch(player)
end
Players.PlayerAdded:Connect(watch)` },
  { key:'fly', label:'Fly', icon:'fly', file:'fly.lua', ask:'Make me fly',
    code:`-- press F to fly
local me = game.Players.LocalPlayer
local Input = game.UserInputService
local camera = workspace.CurrentCamera
local root = me.Character.HumanoidRootPart

local go = Instance.new("LinearVelocity")
go.Attachment0 = root.RootAttachment
go.MaxForce = math.huge
go.Enabled = false
go.Parent = root

Input.InputBegan:Connect(function(key)
  if key.KeyCode == Enum.KeyCode.F then
    go.Enabled = not go.Enabled
  end
end)

while task.wait() do
  local way = camera.CFrame.LookVector
  go.VectorVelocity = way * 60
end` },
  { key:'farm', label:'Auto farm', icon:'loop', file:'farm.lua', ask:'Make an auto farm',
    code:`local me = game.Players.LocalPlayer
local body = me.Character.Humanoid
local coins = workspace.Coins

local function nearest()
  local best, range = nil, 500
  for _, coin in coins:GetChildren() do
    local p = coin.Position
    local d = me:DistanceFromCharacter(p)
    if d < range then
      best, range = p, d
    end
  end
  return best
end

while task.wait(.1) do
  local spot = nearest()
  if not spot then break end
  body:MoveTo(spot)
  body.MoveToFinished:Wait()
end` },
]

/* ---------- obfuscator (verified against real Luau) ---------- */
const KW = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while continue export type'.split(' '))
function tokens(src){
  const t=[],n=src.length;let i=0
  const long=()=>{let j=i+1,eq=0;while(src[j]==='='){eq++;j++}if(src[j]!=='[')return -1;const close=']'+'='.repeat(eq)+']';const end=src.indexOf(close,j+1);return end<0?n:end+close.length}
  while(i<n){const c=src[i]
    if(c===' '||c==='\t'||c==='\r'||c==='\n'){let j=i+1;while(j<n&&' \t\r\n'.includes(src[j]))j++;t.push({k:'sp',v:src.slice(i,j)});i=j;continue}
    if(c==='-'&&src[i+1]==='-'){if(src[i+2]==='['){const save=i;i+=2;const e=long();if(e>0){t.push({k:'cm',v:src.slice(save,e)});i=e;continue}i=save}let j=i+2;while(j<n&&src[j]!=='\n')j++;t.push({k:'cm',v:src.slice(i,j)});i=j;continue}
    if(c==='['&&(src[i+1]==='['||src[i+1]==='=')){const e=long();if(e>0){t.push({k:'str',v:src.slice(i,e),closed:e<=n&&src.slice(i,e).endsWith(']')});i=e;continue}}
    if(c==='"'||c==="'"){let j=i+1,cl=false;while(j<n){if(src[j]==='\\'){j+=2;continue}if(src[j]===c){j++;cl=true;break}if(src[j]==='\n')break;j++}t.push({k:'str',v:src.slice(i,j),closed:cl});i=j;continue}
    if(c==='`'){let j=i+1,cl=false;while(j<n){if(src[j]==='\\'){j+=2;continue}if(src[j]==='`'){j++;cl=true;break}j++}t.push({k:'str',v:src.slice(i,j),closed:cl});i=j;continue}
    if(c>='0'&&c<='9'||(c==='.'&&src[i+1]>='0'&&src[i+1]<='9')){let j=i;const hex=c==='0'&&(src[i+1]==='x'||src[i+1]==='X');const set=hex?'0123456789abcdefABCDEF.xXpP+-':'0123456789.eE+-';j=i+(hex?2:0);while(j<n&&(set.includes(src[j])&&!((src[j]==='+'||src[j]==='-')&&!'eEpP'.includes(src[j-1]))))j++;t.push({k:'num',v:src.slice(i,j)});i=j;continue}
    if(/[A-Za-z_]/.test(c)){let j=i+1;while(j<n&&/[A-Za-z0-9_]/.test(src[j]))j++;const v=src.slice(i,j);t.push({k:KW.has(v)?'kw':'name',v});i=j;continue}
    const three=src.substr(i,3),two=src.substr(i,2)
    if(three==='...'||three==='..='){t.push({k:'sym',v:three});i+=3;continue}
    if(['==','~=','<=','>=','..','::','+=','-=','*=','/=','%=','^=','//'].includes(two)){t.push({k:'sym',v:two});i+=2;continue}
    t.push({k:'sym',v:c});i++}
  return t
}
function minify(src){
  const t=tokens(src).filter(x=>x.k!=='cm');let out=''
  const word=s=>/[A-Za-z0-9_]/.test(s)
  for(const x of t){if(x.k==='sp')continue;const last=out[out.length-1]||'',first=x.v[0]
    if(last&&((word(last)&&word(first))||(last==='-'&&first==='-')||(last==='.'&&first==='.')||(/[0-9]/.test(last)&&first==='.')||(last==='['&&first==='[')||(last===':'&&first===':')))out+=' '
    out+=x.v}
  return out
}
const RAND=(seed=>()=>(seed=seed*16807%2147483647)/2147483647)(Date.now()%2147483647||7)
function junkName(used){const ch='Il1';for(;;){let s='Il'[Math.floor(RAND()*2)];const len=3+Math.floor(RAND()*6);for(let i=0;i<len;i++)s+=ch[Math.floor(RAND()*3)];if(!used.has(s)){used.add(s);return s}}}
function obfuscate(src,{minify:doMin=true}={}){
  const body=doMin?minify(src):src,bytes=[...new TextEncoder().encode(body)] // real bytes, so emoji and accents survive
  const key=1+Math.floor(RAND()*254),used=new Set(KW)
  const [D,K,T,S,I,F]=[0,0,0,0,0,0].map(()=>junkName(used))
  const enc=bytes.map(b=>b^key),rows=[]
  for(let i=0;i<enc.length;i+=20)rows.push(enc.slice(i,i+20).join(','))
  const junk=`local ${junkName(used)}=bit32.bxor(0x${Math.floor(RAND()*65535).toString(16).toUpperCase()},${Math.floor(RAND()*255)})`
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
// Real HttpGet links are made by the server (see makeLink): the code is obfuscated and each link locks to one device.

/* ---------- a real check on your code ---------- */
function checkLua(src){
  const t=tokens(src),issues=[]
  let open=0,end=0,rep=0,unt=0,par=0,cur=0,sq=0
  for(const x of t){
    if(x.k==='str'&&x.closed===false)issues.push("A string isn’t closed.")
    if(x.k==='kw'){if(x.v==='function'||x.v==='if'||x.v==='do')open++;else if(x.v==='end')end++;else if(x.v==='repeat')rep++;else if(x.v==='until')unt++}
    if(x.k==='sym'){if(x.v==='(')par++;else if(x.v===')')par--;else if(x.v==='{')cur++;else if(x.v==='}')cur--;else if(x.v==='[')sq++;else if(x.v===']')sq--}
  }
  if(open>end)issues.push(`A block isn’t closed — missing ${open-end} \u201cend\u201d.`)
  if(end>open)issues.push(`There ${end-open===1?'is':'are'} ${end-open} extra \u201cend\u201d.`)
  if(rep>unt)issues.push("A \u201crepeat\u201d has no \u201cuntil\u201d.")
  if(par!==0)issues.push(par>0?"A \u201c(\u201d isn’t closed.":"An extra \u201c)\u201d.")
  if(cur!==0)issues.push(cur>0?"A \u201c{\u201d isn’t closed.":"An extra \u201c}\u201d.")
  if(sq!==0)issues.push(sq>0?"A \u201c[\u201d isn’t closed.":"An extra \u201c]\u201d.")
  return {ok:issues.length===0,issues:[...new Set(issues)]}
}

/* ---------- small helpers ---------- */
const store={
  get(k,d){try{const v=localStorage.getItem('radon.'+k);return v==null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem('radon.'+k,JSON.stringify(v))}catch{}},
}
let repo=store.get('repo',[])
let settings=Object.assign({min:true,calm:false,model:'',auto:false,see:true,learn:true},store.get('settings',{}))
const saveSettings=()=>store.set('settings',settings)

const toast=(()=>{let tm;return msg=>{$('toastt').textContent=msg;$('toast').classList.add('on');clearTimeout(tm);tm=setTimeout(()=>$('toast').classList.remove('on'),2200)}})()
const copy=async txt=>{try{await navigator.clipboard.writeText(txt)}catch{const a=document.createElement('textarea');a.value=txt;document.body.append(a);a.select();try{document.execCommand('copy')}catch{}a.remove()}}

/* ---------- chat ---------- */
const feed=$('feed'),scroll=$('scroll'),box=$('box')
const byKey=k=>SCRIPTS.find(s=>s.key===k)
const bottom=()=>{scroll.scrollTop=scroll.scrollHeight}
let menuTarget=null

function chips(){
  const c=document.createElement('div');c.id='chips'
  c.innerHTML=SCRIPTS.map(s=>`<button data-k="${s.key}">${use(s.icon)}${s.label}</button>`).join('')
  return c
}
function freshHello(){
  feed.innerHTML=`<div id="hello"><h2>What should we make?</h2><p>Pick one, or ask for your own. Radon writes it and you can test it.</p></div>`
  $('hello').append(chips())
}
function addUser(text){
  const hello=$('hello');if(hello)hello.remove()
  const d=document.createElement('div');d.className='msg';d.innerHTML=`<div class="me"></div>`
  d.firstChild.textContent=text;feed.append(d);bottom()
}
function addAI(nodes){
  const d=document.createElement('div');d.className='msg'
  const row=document.createElement('div');row.className='ai'
  row.innerHTML=`<svg class="mk"><use href="#mark"/></svg><div class="body"></div>`
  const body=row.querySelector('.body')
  for(const n of nodes)body.append(n)
  d.append(row);feed.append(d);bottom();return body
}
function para(text){const p=document.createElement('p');p.textContent=text;return p}

function codeBlock(file,code){
  const el=document.createElement('div');el.className='code'
  el.innerHTML=`<div class="hd">${use('file')}<b>${esc(file)}</b><span class="lang">Luau</span><span class="sp"></span>
    <button class="tool" data-a="check">${use('ok')}Check</button>
    <button class="tool" data-a="execute">${use('play')}Execute</button>
    <button class="tool" data-a="more" aria-label="More">⋯</button></div>
    <pre><code>${hl(code)}</code></pre>`
  el._code=code;el._file=file
  el.addEventListener('contextmenu',e=>{e.preventDefault();openMenu(e.clientX,e.clientY,el)})
  el.querySelector('[data-a=more]').addEventListener('click',e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();openMenu(r.right-210,r.bottom+6,el)})
  el.querySelector('[data-a=check]').addEventListener('click',()=>runCheck(el))
  el.querySelector('[data-a=execute]').addEventListener('click',()=>runExecute(el))
  return el
}
function noteUnder(el,cls,text){
  let nt=el.nextSibling
  if(!nt||!nt.classList||!nt.classList.contains('note')){nt=document.createElement('div');nt.className='note';el.after(nt)}
  nt.className='note '+cls
  nt.innerHTML=use(cls==='bad'?'no':cls==='good'?'ok':'plugi')+'<span></span>'
  nt.querySelector('span').textContent=text
  bottom()
}

/* ---------- talking to the AI ---------- */
let talk=[],now=null // what was said in this chat, and the answer that's being written
// Turn the AI's text into paragraphs, lists and code blocks. It always goes in as text, never as HTML.
function rich(el,text){
  for(const bit of text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/)){if(!bit)continue
    const t=bit[0]==='`'&&bit.length>2?'code':bit.startsWith('**')&&bit.length>4?'b':null
    if(t){const e=document.createElement(t);e.textContent=t==='b'?bit.slice(2,-2):bit.slice(1,-1);el.append(e)}else el.append(bit)}
  return el
}
function pieces(text){
  const out=[]
  text.split(/^[ \t]*```/m).forEach((part,i)=>{
    if(i%2){const nl=part.indexOf('\n'),head=(nl<0?'':part.slice(0,nl)).trim(),code=(nl<0?part:part.slice(nl+1)).replace(/\s+$/,'');if(!code)return
      const name=/([\w-]{1,40})\.luau?\b/.exec(head);return out.push(codeBlock(name?name[1]+'.lua':'script.lua',code))}
    let list=null
    for(const line of part.split('\n')){const t=line.trim(),li=/^(?:[-*•]|\d+[.)])\s+(.*)/.exec(t);if(!t){list=null;continue}
      if(li){if(!list)out.push(list=document.createElement('ul'));list.append(rich(document.createElement('li'),li[1]))}else{list=null;out.push(rich(document.createElement('p'),t.replace(/^#{1,4}\s+/,'')))}}
  })
  return out
}
const working=on=>{const b=$('send');b.classList.toggle('stop',on);b.setAttribute('aria-label',on?'Stop':'Send');b.firstElementChild.firstElementChild.setAttribute('href',on?'#stop':'#up');b.disabled=on?false:!box.value.trim()}
/* What Radon asked for. The app does it and hands back what happened. */
const halt=signal=>new Promise((_,no)=>{const f=()=>no(Object.assign(new Error('Stopped.'),{name:'AbortError'}));signal.aborted?f():signal.addEventListener('abort',f,{once:true})})
const step=(icon,text)=>{const d=document.createElement('div');d.className='note';d.innerHTML=use(icon)+'<span></span>';d.lastChild.textContent=text;return d}
function allow(el){
  const d=document.createElement('div');d.className='allow';d.innerHTML='<span>Run this in your game?</span><button class="btn" data-y="1">Run it</button><button class="btn ghost" data-y="2">Always run</button><button class="btn ghost" data-y="0">Don’t run</button>'
  el.after(d);bottom()
  return{d,yes:new Promise(ok=>d.addEventListener('click',e=>{const y=e.target.closest('[data-y]')?.dataset.y;if(!y)return;if(y==='2'){settings.auto=true;saveSettings();syncSettings()}ok(y!=='0')}))}
}
async function useTool(c,wait,job){
  const back=(content,image)=>({role:'tool',id:c.id,content,...(image?{image}:{})}),put=n=>{wait.before(n);bottom()},stop=halt(job.stop.signal),quit=e=>{if(e.name==='AbortError')throw e}
  let a={};try{a=JSON.parse(c.args)??{}}catch{}
  if(c.name==='screenshot'){
    job.show('Looking at your game')
    if(!settings.see)return back('The person turned pictures off in Settings.')
    try{const r=await Promise.race([exec.shot(),stop]),im=new Image();im.className='shot';im.alt='What Radon saw';im.src=r.image;im.addEventListener('click',()=>im.classList.toggle('big'));put(step('eye','Looked at your game'));put(im);im.decode().then(bottom,()=>{});return back(`Got it: a picture of the Roblox window, ${r.w} by ${r.h}.`,r.image)}
    catch(e){quit(e);put(step('no','Couldn’t look at your game. '+e.message));return back('No picture. '+e.message)}
  }
  if(c.name==='read_console'){
    job.show('Reading the console')
    try{const t=await Promise.race([exec.read(),stop]);put(step('eye','Read the console'));return back(t.slice(-6000)||'The console is empty.')}
    catch(e){quit(e);put(step('no','Couldn’t read the console. '+e.message));return back('Couldn’t read it. '+e.message)}
  }
  // The server fills in what a skill says. The app only shows that Radon read it.
  if(c.name==='use_skill'||c.name==='find_skills'){job.show('Looking at skills');put(step('eye',c.name==='use_skill'?`Read a skill: ${String(a.name??'').slice(0,60)}`:'Looked for a skill'));return back('ok')}
  if(c.name==='suggest_skill'){if(c.ok)put(step('ok',`Saved an idea for a new skill: ${String(a.name??'').slice(0,60)}`));return back(c.say||'Not saved.')}
  const code=String(a.code??''),file=/^[\w-]{1,40}/.exec(String(a.file??''))?.[0]??'script';if(!code.trim())return back('There was no code to run.')
  const el=codeBlock(file+'.lua',code);put(el)
  if(!settings.auto){
    job.show('Waiting for you');const q=allow(el);let yes;try{yes=await Promise.race([q.yes,stop])}finally{q.d.remove()}
    if(!yes){noteUnder(el,'','You didn’t run this one.');return back('The person chose not to run this script. Don’t run it again unless they ask.')}
  }
  job.show('Running it')
  try{const r=await Promise.race([inject(el),stop]);return back(`${r.bad?'The executor said it failed':'It was sent to the game'}. ${r.text}\n${r.log?r.fresh?'New console lines:\n'+r.fresh:'Nothing new in the console after 1 second.':'This executor can’t show the console, so you don’t know if it worked. Ask the person.'}`)}
  catch(e){quit(e);return back('It didn’t run. '+e.message)}
}
/* Send one script to the game and write under it what happened. */
// What a run did, as a color and a line of text.
const told=r=>{const line=r.fresh.split('\n').filter(l=>l.trim()).at(-1);return r.bad?['bad',(r.text||'The executor said it failed.').slice(0,240)]:[/\berror\b|attempt to|expected|:\d+: /i.test(r.fresh)?'bad':'good',line?`Console: ${line.slice(0,240)}`:r.log?'Sent to the game. Nothing new in the console.':'Sent to the game.']}
async function inject(el){
  noteUnder(el,'','Running…')
  try{
    const r=await exec.run(el._code),[kind,text]=told(r);noteUnder(el,kind,text)
    if(kind==='good'&&world&&world.boom){const b=el.getBoundingClientRect();world.boom(b.left+b.width/2,b.top+b.height/2,.8)}
    return r
  }catch(e){noteUnder(el,'bad',e.message);throw e}
}
/* The newest part of the chat. The server doesn't need all of a very long one. */
function recent(){
  let room=1200000,from=talk.length
  for(let i=talk.length-1;i>=0;i--){const m=talk[i];room-=m.content.length+(m.calls??[]).reduce((n,c)=>n+c.args.length,0);if(m.role!=='user')continue;if(room<0&&from<talk.length)break;from=i}
  return talk.slice(from)
}
const oldPics=()=>{for(const m of talk)if(m.image){delete m.image;m.content='(An older picture. Take a new one to see the game now.)'}}
async function ask(text){
  if(now)return
  addUser(text);const from=talk.length;talk.push({role:'user',content:text})
  const wait=document.createElement('div');wait.className='think';wait.innerHTML=`${use('mark','mk spin')}<span>Writing it…</span>`
  const body=addAI([wait]),job=now={stop:new AbortController(),doing:'Writing it',show(t){job.doing=t;wait.lastChild.textContent=t+'…'}},t0=Date.now(),model=settings.model
  const clock=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);wait.lastChild.textContent=job.doing+'…'+(s>2&&job.doing!=='Waiting for you'?s<100?` ${s} s`:` ${Math.floor(s/60)} min`:'')},500)
  working(true)
  try{
    for(let i=0;i<14;i++){
      job.show(i?'Thinking':'Writing it')
      const a=await gate.chat({model,can:[...exec.can(),'find_skills','use_skill',...(settings.learn?['suggest_skill']:[])],messages:recent()},job.stop.signal)
      if(now!==job)return
      const nodes=pieces(a.text);wait.before(...nodes)
      if(!a.calls){
        talk.push({role:'assistant',content:a.text});wait.remove();if(!i&&!still){body.classList.add('fresh');body.addEventListener('animationend',()=>body.classList.remove('fresh'),{once:true})}
        if(a.cut){const last=nodes.at(-1);if(last)noteUnder(last,'bad','This got too long and was cut off. Ask for a smaller script.')}
        if(i)bottom();else body.closest('.msg').scrollIntoView({block:'start',behavior:still?'auto':'smooth'})
        return
      }
      const did=[];for(const c of a.calls){did.push(await useTool(c,wait,job));if(now!==job)return}
      oldPics();talk.push({role:'assistant',content:a.text,calls:a.calls,lock:a.lock},...did)
    }
    throw new Error('Radon tried a lot of things and got stuck. Tell it what to do next.')
  }catch(e){
    if(now!==job)return
    const msg=Object.assign(para(e.name==='AbortError'?'Stopped.':e.message),{className:'oops'})
    // If nothing happened yet, take the message out again so the next try starts clean. Otherwise Radon should remember what it did.
    if(talk.length===from+1){talk.length=from;if(!box.value){box.value=text;grow()}body.replaceChildren(msg)}
    else{talk.push({role:'assistant',content:'(I stopped before I was finished.)'});wait.replaceWith(msg)}
  }finally{clearInterval(clock);if(now===job){oldPics();now=null;working(false);if(!$('gate').classList.contains('on'))box.focus()}gate.refresh()}
}
const stopAsk=()=>now?.stop.abort()
function newChat(){const j=now;now=null;j?.stop.abort();talk=[];working(false);freshHello()}

/* ---------- code actions ---------- */
function runCheck(el){
  const r=checkLua(el._code)
  if(r.ok)noteUnder(el,'good','Checked with Radon’s Luau reader — no obvious problems.')
  else noteUnder(el,'bad',r.issues.join('  '))
}
async function runExecute(el){
  if(!exec.on){toast('Attach your executor first');return}
  if(el._busy)return;el._busy=true
  try{await inject(el)}catch{}finally{el._busy=false}
}
function doAction(act,el){
  const code=el._code,file=el._file
  if(act==='copy'){copy(code);toast('Code copied')}
  else if(act==='git'){saveToGit(file,code);toast('Saved to your Git')}
  else if(act==='httpget')makeLink(file,code)
  else if(act==='obfuscate')showModal('lock','Obfuscated',`Scrambled with a key${settings.min?' and minified':''}. It still runs exactly the same.`,obfuscate(code,{minify:settings.min}))
}

/* ---------- real HttpGet links + the account dashboard (same view as the website) ---------- */
const PLANS={pro:'Pro',max:'Max',ultra:'Ultra',owner:'Owner'}
let linksData=[]
const fmtDate=t=>new Date(t).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})
const soon=ms=>{const m=Math.max(1,Math.ceil(ms/6e4)),dd=Math.floor(m/1440),k=Math.floor(m%1440/60);return dd?`${dd}d ${k}h`:k?`${k}h ${m%60}m`:`${m}m`}
async function makeLink(file,code){
  showModal('link','HttpGet','Making your link…','')
  try{
    const obf=obfuscate(code,{minify:settings.min})
    const saved=store.get('links',{}),r=await gate.ask('script/save',{id:saved[file],file,code:obf})
    saved[r.file]=r.id;if(r.file!==file)delete saved[file];store.set('links',saved)
    showModal('link','HttpGet',`Paste this one line into your executor. It loads ${r.file} from Radon — the code is obfuscated, and the link runs only on the first device that uses it. Reset the device from your dashboard if you switch computers.`,r.link)
  }catch(e){showModal('link','HttpGet',e.status===402?'Add a key to your account first — links need an active plan.':(e.message||'Couldn’t make the link. Try again.'),'')}
}
async function renderDashboard(){
  const dash=$('dash');if(!dash)return
  dash.innerHTML='<p class="hi">Loading your account…</p>'
  let me,d
  try{[me,d]=await Promise.all([gate.ask('me'),gate.ask('script/mine')])}
  catch(e){dash.innerHTML='';dash.append(para(e.message||'Couldn’t load your account right now.'));return}
  linksData=d.scripts
  const days=Math.max(0,Math.ceil((me.until-me.now)/864e5)),pct=b=>b.used>=1?0:Math.max(1,Math.floor((1-b.used)*100))
  let h='<h2>Your account</h2><p class="hi">Hi, '+esc(me.name)+'</p>'
  if(me.owner)h+='<div><p class="plan">Radon Owner</p><p class="when">No time limit, no usage limits.</p></div>'
  else if(me.active){
    const when=me.next&&me.next.length?`${PLANS[me.plan]} until ${fmtDate(me.planUntil)}, then ${me.next.map(n=>`${n.days} day${n.days===1?'':'s'} of ${PLANS[n.plan]}`).join(', then ')}.`:`Radon works until ${fmtDate(me.until)}.`
    h+=`<div><p class="plan">Radon ${PLANS[me.plan]}</p><p class="big">${days}<small>${days===1?'day left':'days left'}</small></p><p class="when">${esc(when)}</p></div>`
  }else h+='<div><p class="plan">Your plan ended</p><p class="when">Add a key below to keep using Radon.</p></div>'
  if(me.owner)h+='<div class="set g" style="--r:18px"><div class="t"><b>No limits on your account</b><span>Make and run as much as you want.</span></div></div>'
  else if(me.active&&me.bars&&me.bars.length)h+='<div class="uses">'+me.bars.map(b=>{const p=pct(b);return `<div class="urow"><p><b>${b.w==='week'?'This week':'These 5 hours'}</b><span>${p}% left${b.resets?`, resets in ${soon(b.resets-me.now)}`:''}</span></p><div class="bar${p<15?' low':''}"><i style="width:${p}%"></i></div></div>`}).join('')+'</div>'
  h+='<hr><div class="side-h">Your scripts</div>'
  h+=d.scripts.length?`<p class="when">${d.combined} run${d.combined===1?'':'s'} across all your links.</p><div class="links">`+d.scripts.map((s,i)=>`<div class="item" data-link="${i}" title="Show the loadstring line">${use('link')}<b>${esc(s.file)}</b><span class="runs">${plural(s.execs+(s.post?s.post.runs:0),'run')}</span>${s.taken?'<span class="runs">Taken down by Radon</span>':`<button class="postb${s.post?' on':''}" data-post="${i}" aria-expanded="false">${s.post?'Posted':'Post'}</button>`}<button class="x" data-dellink="${i}" aria-label="Delete this link">${use('trash')}</button></div><div class="postf" id="postf-${i}" hidden></div>`).join('')+'</div>':'<div class="empty">No links yet. Open a script in chat and use “Make HttpGet”.</div>'
  const hw=d.hwid?`Locked to device ${d.hwid.short}.`+(d.owner?'':' Reset it on the Radon website if you switch computers.'):'Locks to the first device that runs one of your links.'
  h+=`<div class="set g" style="--r:18px"><div class="t"><b>This device</b><span>${esc(hw)}</span></div>${d.owner&&d.hwid?'<button class="btn ghost" data-act="reset">Reset device</button>':''}</div>`
  h+=`<hr><div class="side-h">Add a key</div><input class="key-in" id="dash-key" placeholder="RADON-XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off" spellcheck="false" maxlength="60"><p class="note" id="dash-say" role="status"></p><div class="row-btns"><button class="btn" data-act="redeem">Use key</button><a class="btn ghost" href="${DISCORD}" target="_blank" rel="noopener">Get a key</a></div>`
  dash.innerHTML=h
}
// The Post form under a script: puts it on radonai.xyz/scripts with a line anyone can run. The private link stays locked.
// Any picture becomes a 160-pixel square, cut from its middle.
async function shrink(file){
  const p=await createImageBitmap(file).catch(()=>null);if(!p)throw new Error('Use a PNG, JPG or WebP picture.')
  const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),s=Math.min(p.width,p.height);x.imageSmoothingQuality='high';x.drawImage(p,(p.width-s)/2,(p.height-s)/2,s,s,0,0,160,160)
  for(const[t,q]of[['image/webp',.86],['image/png'],['image/jpeg',.85]]){const u=c.toDataURL(t,q);if(u.startsWith('data:'+t)&&u.length<78000)return u}throw new Error('That picture is too heavy. Try another one.')
}
function postForm(i,b){
  const s=linksData[i],box=$('postf-'+i);if(!s||!box)return
  if(!box.hidden){box.hidden=true;b.setAttribute('aria-expanded','false');return}
  const t=s.post,f=(k,label,max,ph)=>`<label>${label}<input id="pf-${k}-${i}" maxlength="${max}" placeholder="${ph}" autocomplete="off"></label>`
  box.innerHTML=(t?`<p class="when">It’s on the script hub, with ${plural(t.likes??0,'like')} and ${plural(t.comments??0,'comment')}. Anyone can run this line, so you can share it anywhere.</p><code class="pline">${esc(t.line)}</code><div class="row-btns"><button class="btn" data-pf="copy">${use('copy')}Copy line</button><a class="btn ghost" href="${SITE}/scripts#${t.id}" target="_blank" rel="noopener">See it</a><button class="btn ghost" data-pf="down">Take down</button></div>`:'')
    +f('t','Name',60,'What is it called?')+f('g','Game (you can skip this)',40,'Which game is it for?')+`<label>Description (you can skip this)<textarea id="pf-a-${i}" maxlength="1000" rows="4" placeholder="What does it do? Which keys do people press?"></textarea></label><div class="pick"><span class="logo"></span><button type="button" class="btn ghost" data-pf="pic">${t?.logo?'Change logo':'Add a logo'}</button><button type="button" class="btn ghost" data-pf="nopic" hidden>Remove</button><input type="file" id="pf-l-${i}" accept="image/png,image/jpeg,image/webp" hidden></div>`
    +(t?'':'<p class="when">It goes on the script hub with your username, and anyone can run it. Your own link stays locked to your device.</p>')
    +`<p class="note bad" role="status"></p><div class="row-btns"><button class="btn${t?' ghost':''}" data-pf="post">${t?'Save changes':'Post it'}</button></div>`
  if(t){$('pf-t-'+i).value=t.title;$('pf-g-'+i).value=t.game;$('pf-a-'+i).value=t.about}
  const say=box.querySelector('.note'),val=k=>$(`pf-${k}-${i}`).value
  // The logo. undefined = leave it like it is, '' = take it off.
  let pic;const face=box.querySelector('.logo'),file=$('pf-l-'+i),none=box.querySelector('[data-pf=nopic]')
  const face1=u=>{none.hidden=!u;face.replaceChildren();if(u){const m=new Image();m.alt='';m.src=u;face.append(m)}else face.textContent=([...val('t').trim()][0]??'?').toUpperCase()}
  box.querySelector('[data-pf=pic]').onclick=()=>file.click();none.onclick=()=>{pic='';file.value='';face1('')}
  file.onchange=async()=>{const f=file.files[0];if(!f)return;say.textContent='';try{face1(pic=await shrink(f))}catch(x){file.value='';say.textContent=x.message}}
  $('pf-t-'+i).addEventListener('input',()=>{if(!face.querySelector('img'))face1('')});face1(t?.logo?SITE+t.logo:'')
  const job=async(btn,go)=>{if(btn.disabled)return;btn.disabled=true;say.textContent='';try{await go()}catch(x){btn.disabled=false;say.textContent=x.message||'That didn’t work. Try again.'}}
  const send=btn=>job(btn,async()=>{const r=await gate.ask('script/post',{id:s.id,title:val('t'),game:val('g'),about:val('a'),...(pic===undefined?{}:{logo:pic})});toast(t?'Saved':'Posted');await renderDashboard();const n=linksData.findIndex(x=>x.post&&x.post.id===r.id),nb=$('dash').querySelector(`[data-post="${n}"]`);if(nb)postForm(n,nb)})
  const main=box.querySelector('[data-pf=post]');main.onclick=()=>send(main)
  box.querySelectorAll('input').forEach(x=>x.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)send(main)})
  if(t){box.querySelector('[data-pf=copy]').onclick=()=>{copy(t.line);toast('Copied')}
    const dn=box.querySelector('[data-pf=down]');dn.onclick=()=>{if(!dn.classList.contains('sure')){dn.classList.add('sure');dn.textContent='Sure?';setTimeout(()=>{if(!dn.disabled){dn.classList.remove('sure');dn.textContent='Take down'}},3500);return}job(dn,async()=>{await gate.ask('script/unpost',{id:t.id});toast('Taken down');renderDashboard()})}}
  box.hidden=false;b.setAttribute('aria-expanded','true');if(!t)$('pf-t-'+i).focus()
}
const renderLinks=renderDashboard // nav still points at the "links" view id
$('dash')?.addEventListener('click',async e=>{
  const hit=e.target.closest('[data-act]'),act=hit?.dataset.act
  if(act==='reset'){hit.disabled=true;try{await gate.ask('hwid/reset',{});toast('Device reset');renderDashboard()}catch(x){toast(x.message||'Couldn’t reset');hit.disabled=false}return}
  if(act==='redeem'){const inp=$('dash-key'),say=$('dash-say'),v=inp.value.trim();if(!v)return;hit.disabled=true;try{const me=await gate.ask('redeem',{key:v});inp.value='';toast(`Key accepted. You got 30 days of ${PLANS[me.got]}.`);gate.refresh();renderDashboard()}catch(x){hit.disabled=false;say.textContent=x.message||'That key didn’t work.';say.classList.add('bad')}return}
  const pb=e.target.closest('[data-post]');if(pb)return postForm(+pb.dataset.post,pb)
  if(e.target.closest('.postf'))return
  const del=e.target.closest('[data-dellink]')
  if(del){const s=linksData[+del.dataset.dellink];if(!s)return;try{await gate.ask('script/del',{id:s.id});const saved=store.get('links',{});delete saved[s.file];store.set('links',saved);toast('Link deleted');renderDashboard()}catch(x){toast(x.message||'Couldn’t delete it')}return}
  const open=e.target.closest('[data-link]');if(!open)return
  const s=linksData[+open.dataset.link];if(s)showModal('link',s.file,'Paste this into your executor. The code is obfuscated and the link is locked to one device.',s.link)
})

/* ---------- the owner dashboard (same as the website): subscriptions, usage, executor payouts, pause, keys ---------- */
const money=x=>(x<0?'-$':'$')+Math.abs(x).toLocaleString('en-US',x<100&&x%1?{minimumFractionDigits:2,maximumFractionDigits:2}:{maximumFractionDigits:0})
const tokn=n=>n>=999500?+(n/1e6).toFixed(n<1e7?2:1)+'M':n>=1000?Math.round(n/1000)+'K':String(Math.round(n))
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`
const dl=(name,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const OWORD={new:'Unused',used:'Used',expired:'Expired',off:'Cancelled'}
let ownerBatches=[],ownerFilter='used',ownerPaused=false,ownerShop=false
const ownerPick=new Set()
async function renderOwner(){
  const box=$('admin');if(!box)return
  box.innerHTML='<p class="fine">Loading…</p>';ownerPick.clear()
  let st,kd
  try{[st,kd]=await Promise.all([gate.ask('owner/stats'),gate.ask('owner/keys?from=0')])}
  catch(e){box.innerHTML='';box.append(para(e.message||'Couldn’t load the dashboard.'));return}
  ownerPaused=st.paused;ownerShop=!!st.shop;ownerBatches=kd.batches
  const card=(b,s)=>`<div><b>${esc(String(b))}</b><span>${esc(s)}</span></div>`
  const execRows=st.execs.length
    ? st.execs.map(e=>`<div class="r"><b>${esc(e.name)}</b><span class="v">${plural(e.active,'active user')}${e.users>e.active?` · ${e.users} total`:''}</span><span class="pay">${money(e.pay)}/mo</span></div>`).join('')+`<div class="r"><b>Total to pay</b><span class="pay">${money(st.payout)}/mo</span></div>`
    : '<p class="fine">No executors have connected yet. When a customer attaches one in the app, it shows up here.</p>'
  const chips=[['used','Active'],['new','Unused'],['expired','Expired'],['off','Cancelled'],['all','All']].map(([k,t])=>`<button data-filter="${k}"${k===ownerFilter?' class="on"':''}>${t}</button>`).join('')
  box.innerHTML=`<h1>Dashboard</h1>
    <div class="sec"><b>Your full admin is on the website</b><p class="fine">Every number, customer, script and setting is there. Log in with your owner name.</p><div><a class="btn" href="${SITE}/admin" target="_blank" rel="noopener">Open the full admin</a></div></div>
    <div class="cards">${card(st.active,`active ${st.active===1?'sub':'subs'} of ${st.users}`)}${card(money(st.mrr),'a month')}${card(tokn(st.totalExecs),'script runs')}${card(money(st.payout),'owed to executors')}${card(money(st.totalSpend),'your AI cost')}${card(`${st.byPlan.pro} · ${st.byPlan.max} · ${st.byPlan.ultra}`,'Pro · Max · Ultra')}</div>
    <div class="sec"><b>${st.shop?'Buying is open':'Buying is locked'}</b><p class="fine">${st.shop?'Anyone can buy a key on your site.':'People can look at the plans, but nobody can buy. Keys you make still work.'}</p><div><button class="btn${st.shop?' ghost':''}" data-act="shop">${st.shop?'Lock buying':'Unlock buying'}</button></div></div>
    <div class="sec"><b>Executor payouts</b><p class="fine">15% of each customer’s plan goes to the executor they use. Pay the ones you have a deal with.</p>${execRows}</div>
    <div class="sec"><b>${st.paused?'Paused':'Live'}</b><p class="fine">${st.paused?'No customer can use Radon right now.':'Stop every customer at once. You still work while it’s paused.'}</p><div><button class="btn${st.paused?'':' ghost'}" data-act="pause">${st.paused?'Resume Radon':'Pause all plans'}</button></div></div>
    <hr><h2>Keys</h2>
    <div class="mk-form"><select id="mk-plan"><option value="pro">Pro</option><option value="max">Max</option><option value="ultra">Ultra</option></select><input id="mk-count" type="number" min="1" max="100" value="10" inputmode="numeric"><button class="btn" data-act="make">Make keys</button></div>
    <div class="chips">${chips}</div>
    <div class="bulk" id="admin-bulk" hidden><b id="admin-cnt"></b><button class="btn ghost" data-act="dl">Download</button><button class="btn" data-act="del">Delete</button></div>
    <div id="admin-keys"></div>`
  drawOwnerKeys()
}
function drawOwnerKeys(){
  const wrap=$('admin-keys');if(!wrap)return
  const show=k=>ownerFilter==='all'||k.s===ownerFilter
  wrap.innerHTML=ownerBatches.map(b=>{
    const vis=b.keys.filter(show);if(!vis.length)return ''
    const rows=vis.map(k=>`<div class="krow"><input type="checkbox" data-pick="${k.k}"${ownerPick.has(k.k)?' checked':''}><code>${k.k}</code>${k.at?`<span class="when">${fmtDate(k.at)}</span>`:''}<span class="st ${k.s}">${OWORD[k.s]}</span></div>`).join('')
    return `<div class="bhead"><b>${PLANS[b.plan]||esc(b.plan)}</b>${b.note?' · '+esc(b.note):''} · made ${fmtDate(b.at)}</div>${rows}`
  }).join('')||'<p class="fine">No keys here. Make some above, or switch the filter.</p>'
  ownerBulk()
}
function ownerBulk(){const bar=$('admin-bulk');if(!bar)return;bar.hidden=!ownerPick.size;$('admin-cnt').textContent=plural(ownerPick.size,'key')+' selected'}
$('admin')?.addEventListener('click',async e=>{
  const hit=e.target.closest('[data-act]'),act=hit?.dataset.act
  if(act==='shop'){if(hit.dataset.sure!=='1'){const was=hit.textContent;hit.dataset.sure='1';hit.textContent='Sure?';setTimeout(()=>{hit.dataset.sure='0';hit.textContent=was},3500);return}hit.disabled=true;try{const r=await gate.ask('owner/shop',{open:!ownerShop});toast(r.shop?'Buying is open':'Buying is locked');renderOwner()}catch(x){hit.disabled=false;toast(x.message||'Couldn’t change it')}return}
  if(act==='pause'){hit.disabled=true;try{await gate.ask('owner/pause',{on:!ownerPaused});toast(ownerPaused?'Radon is running again':'All plans paused');renderOwner()}catch(x){hit.disabled=false;toast(x.message||'Couldn’t change it')}return}
  if(act==='make'){const count=+$('mk-count').value;hit.disabled=true;try{await gate.ask('owner/make',{plan:$('mk-plan').value,count,note:''});ownerFilter='new';toast(`Made ${plural(count,'key')}`);renderOwner()}catch(x){hit.disabled=false;toast(x.message||'Couldn’t make keys')}return}
  if(act==='dl'){if(ownerPick.size)dl(`radon-keys-${new Date().toISOString().slice(0,10)}.txt`,[...ownerPick].join('\r\n'));return}
  if(act==='del'){if(!ownerPick.size)return;if(hit.dataset.sure!=='1'){hit.dataset.sure='1';hit.textContent='Sure?';setTimeout(()=>{if(hit){hit.dataset.sure='0';hit.textContent='Delete'}},3500);return}hit.disabled=true;try{const r=await gate.ask('owner/keys/del',{keys:[...ownerPick]});ownerPick.clear();toast(`Deleted ${plural(r.removed,'key')}`);renderOwner()}catch(x){hit.disabled=false;toast(x.message||'Couldn’t delete')}return}
  const chip=e.target.closest('[data-filter]');if(chip){ownerFilter=chip.dataset.filter;document.querySelectorAll('#admin .chips button').forEach(c=>c.classList.toggle('on',c.dataset.filter===ownerFilter));drawOwnerKeys()}
})
$('admin')?.addEventListener('change',e=>{const cb=e.target.closest('[data-pick]');if(!cb)return;cb.checked?ownerPick.add(cb.dataset.pick):ownerPick.delete(cb.dataset.pick);ownerBulk()})

/* ---------- git (saved scripts) ---------- */
function renderRepo(){
  const r=$('repo')
  if(!repo.length){r.innerHTML=`<div class="empty">Nothing saved yet. Use “Make Git” on a script to keep it here.</div>`;return}
  r.innerHTML=repo.map((s,i)=>`<div class="item" data-i="${i}" title="Open ${esc(s.file)}">${use('file')}<b>${esc(s.file)}</b><button class="x" data-del="${i}" aria-label="Delete">${use('trash')}</button></div>`).join('')
}
function saveToGit(file,code){
  const name=uniqueName(file)
  repo.unshift({file:name,code,when:Date.now()});store.set('repo',repo);renderRepo()
}
function uniqueName(file){
  if(!repo.some(s=>s.file===file))return file
  const base=file.replace(/\.lua$/,''),n=repo.filter(s=>s.file.startsWith(base)).length+1
  return `${base}-${n}.lua`
}
function openSaved(i){
  const s=repo[i];if(!s)return
  showView('chat')
  const block=codeBlock(s.file,s.code)
  $('hello')?.remove();addAI([para(`From your Git: ${s.file}`),block])
  talk.push({role:'user',content:`This is my script ${s.file}:\n\`\`\`lua\n${s.code.slice(0,20000)}\n\`\`\``}) // so you can ask Radon to change it
}

/* ---------- context menu ---------- */
const menu=$('menu')
function openMenu(x,y,el){
  menuTarget=el;menu.classList.add('on')
  const w=menu.offsetWidth,h=menu.offsetHeight
  menu.style.left=Math.min(x,innerWidth-w-8)+'px'
  menu.style.top=Math.min(y,innerHeight-h-8)+'px'
}
function closeMenu(){menu.classList.remove('on');menuTarget=null}
menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!menuTarget)return;const el=menuTarget;closeMenu();doAction(b.dataset.act,el)})
addEventListener('click',e=>{if(!menu.contains(e.target)&&menu.classList.contains('on'))closeMenu()})
addEventListener('scroll',closeMenu,true)
addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();hideModal()}})

/* ---------- modal ---------- */
function showModal(ico,title,sub,body){
  $('m-ico').firstElementChild.setAttribute('href','#'+ico)
  $('m-title').textContent=title;$('m-sub').textContent=sub;$('m-body').textContent=body
  $('m-copy').onclick=()=>{copy(body);toast('Copied')}
  $('veil').classList.add('on')
}
function hideModal(){$('veil').classList.remove('on')}
$('m-close').onclick=hideModal
$('veil').addEventListener('click',e=>{if(e.target===$('veil'))hideModal()})

/* ---------- views / nav ---------- */
function showView(v){
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id===v))
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.view===v))
  if(v==='links')renderLinks()
  if(v==='owner')renderOwner()
  if(v==='hub')hub.load()
}
document.querySelectorAll('.nav button').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)))
$('new').addEventListener('click',()=>{showView('chat');newChat();box.focus()})

/* ---------- composer ---------- */
function grow(){box.style.height='auto';box.style.height=Math.min(box.scrollHeight,140)+'px'}
box.addEventListener('input',()=>{grow();if(!now)$('send').disabled=!box.value.trim()})
box.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit()}})
$('send').addEventListener('click',()=>now?stopAsk():submit())
function submit(){const v=box.value.trim();if(!v||now)return;box.value='';grow();ask(v)}

/* ---------- settings wiring ---------- */
function syncSettings(){
  $('s-auto').classList.toggle('on',settings.auto)
  $('s-see').classList.toggle('on',settings.see)
  $('s-learn').classList.toggle('on',settings.learn)
  $('s-min').classList.toggle('on',settings.min)
  $('s-calm').classList.toggle('on',settings.calm)
}
const toggle=(id,key,after)=>$(id).addEventListener('click',()=>{settings[key]=!settings[key];$(id).classList.toggle('on',settings[key]);saveSettings();after&&after()})
toggle('s-auto','auto')
toggle('s-see','see')
toggle('s-learn','learn')
toggle('s-min','min')
toggle('s-calm','calm',()=>{if(world)world.aim(mood())})
$('s-clear').addEventListener('click',()=>{repo=[];store.set('repo',repo);renderRepo();toast('Saved scripts deleted')})

$('repo').addEventListener('click',e=>{
  const del=e.target.closest('[data-del]');if(del){const i=+del.dataset.del;repo.splice(i,1);store.set('repo',repo);renderRepo();return}
  const it=e.target.closest('.item');if(it)openSaved(+it.dataset.i)
})
let models=[]
function setModels(list){models=list;const m=list.find(x=>x.id===settings.model)??list[0];settings.model=m?.id??'';$('modelt').textContent=m?.name??'Radon'}
const mlist=$('models')
$('model').addEventListener('click',e=>{
  if(models.length<2)return toast(models.length?`${models[0].name} is the only model right now`:'Radon’s AI isn’t set up yet')
  e.stopPropagation();const r=$('model').getBoundingClientRect();mlist.replaceChildren(...models.map(m=>{const b=document.createElement('button');b.textContent=m.name;if(m.id===settings.model)b.insertAdjacentHTML('beforeend',use('ok'));b.addEventListener('click',()=>{settings.model=m.id;saveSettings();setModels(models)});return b}))
  mlist.style.left=r.left+'px';mlist.style.top=r.bottom+8+'px';mlist.classList.toggle('on')
})
addEventListener('click',()=>mlist.classList.remove('on'));addEventListener('keydown',e=>{if(e.key==='Escape')mlist.classList.remove('on')})

/* ---------- chips click (event delegation) ---------- */
feed.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)ask(byKey(b.dataset.k).ask)})

/* ---------- rings in the background (the global "world" comes from world.js) ---------- */
const mood=()=>({cx:0,cy:.015,S:1.12,tilt:1.16,roll:-.14,al:settings.calm?.45:1.1,sp:settings.calm?.5:1})
;(function boot(){
  if(still){/* reduced motion: draw one calm frame */
    const w=typeof makeWorld==='function'&&makeWorld();if(!w)return
    const once=()=>{if(!w.ready())return requestAnimationFrame(once);w.finish();w.jump(mood());w.tick(.001,performance.now());world=w;addEventListener('resize',()=>{w.finish();w.tick(.001,performance.now())})};once();return
  }
  const w=typeof makeWorld==='function'&&makeWorld()
  if(!w)return
  let last=performance.now()
  const loop=now=>{const dt=clamp((now-last)/1000,.001,.05);last=now;w.aim(mood());w.tick(dt,now);requestAnimationFrame(loop)}
  const start=()=>{if(!w.ready())return requestAnimationFrame(start);w.finish();w.jump(mood());world=w;requestAnimationFrame(loop)}
  start()
})()

/* ---------- go ---------- */
freshHello();renderRepo();syncSettings();exec.start()
