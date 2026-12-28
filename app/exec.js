/* ---------- the executor and the game. This page asks the Windows part of the app, and that talks to the executor's MCP ---------- */
const exec=(()=>{
  const host=window.chrome?.webview,waiting=new Map()
  let n=0,on=null,saved={} // on = {name, tools, run, log} while an executor is attached
  host?.addEventListener('message',e=>{const w=waiting.get(e.data?.id);if(!w)return;waiting.delete(e.data.id);e.data.error?w[1](new Error(e.data.error)):w[0](e.data)})
  const ask=(op,o)=>new Promise((ok,no)=>{if(!host)return no(new Error('This only works in the Radon AI app.'));waiting.set(++n,[ok,no]);host.postMessage({...o,id:n,op})})

  const MADE={
    potassium:{name:'Potassium',url:'http://127.0.0.1:8225/mcp',how:'Open the MCP part of Potassium. Copy its token, or copy the whole agent config and paste it in the address box.'},
    wave:{name:'Wave',url:'',how:'In Wave’s settings, turn on “Let AI apps use Wave”. Then copy its address and access token.'},
    volt:{name:'Volt',url:'',how:'Turn on Volt’s MCP server and copy its address. Add a token if it gives you one.'},
    other:{name:'Executor',url:'',how:'Any executor with an MCP that has an http address works. Copy its address, and its token if it has one.'},
  }

  /* Every executor names its tools differently, so find the one that runs a script and the one that reads the console. */
  const props=t=>t.schema?.properties??{},need=t=>t.schema?.required??[],isText=p=>!p?.type||[].concat(p.type).includes('string')
  const codeOf=t=>{const p=Object.keys(props(t)).filter(k=>isText(props(t)[k]));return p.find(k=>/^(code|script|source|src|lua|luau|content|text|body|input|chunk)$/i.test(k))??(p.length===1?p[0]:null)}
  const flat=s=>s.replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase().replace(/[^a-z]+/g,'_')
  const runs=t=>{const s=flat(t.name);if(!codeOf(t)||/file|status|history|list|decompile|search|find|get_|read|save|write|format|check|lint|obfus/.test(s))return 0;return/^(execute|run)(_(lua|luau|script|code))?$/.test(s)?5:/execute/.test(s)?4:/(^|_)(run|exec|eval)/.test(s)?3:/inject|load_?string/.test(s)?2:0}
  const logs=t=>{const s=flat(t.name);return need(t).length||/clear|write|send|set|remote|spy|watch|execut/.test(s)?0:/console/.test(s)?3:/output/.test(s)?2:/(^|_)logs?(_|$)/.test(s)?1:0}
  const best=(list,f)=>list.map(t=>[f(t),t]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0])[0]?.[1]??null

  async function attach(o){
    const r=await ask('connect',o),mine=settings.tools?.[o.url]
    on={name:o.name||'Your executor',url:o.url,tools:r.tools,run:r.tools.find(t=>t.name===mine&&codeOf(t))??best(r.tools,runs),log:best(r.tools,logs)}
    gate.ask('exec/attach',{name:on.name}).catch(()=>{}) // tell Radon which executor, for the owner's payout tracking
    saved={name:o.name,url:o.url,token:!!o.token||saved.token};draw();return on
  }
  const tail=(s,most)=>s.length>most?'…'+s.slice(-most):s
  async function read(){if(!on?.log)throw new Error('This executor has no way to read the console.');return(await ask('call',{tool:on.log.name,args:{}})).text}
  /* Run it, wait a moment, and give back only what's new in the console. */
  async function run(code){
    if(!on)throw new Error('Attach your executor first.');const t=on.run,me=on
    if(!t)throw new Error(`Radon can’t tell how ${on.name} runs scripts. Pick it in Settings.`)
    const args={[codeOf(t)]:code};for(const k of need(t))if(!(k in args)){const p=props(t)[k]??{},v=p.default??p.enum?.[0];if(v===undefined)throw new Error(`${on.name} also wants “${k}”, and Radon can’t fill that in yet.`);args[k]=v}
    const before=me.log?await read().catch(()=>null):null,r=await ask('call',{tool:t.name,args});let fresh=''
    if(me.log){await new Promise(ok=>setTimeout(ok,1300));const after=await read().catch(()=>null);if(after!==null)fresh=before&&after.startsWith(before)?after.slice(before.length).trim():after===before?'':after}
    return{bad:r.bad,text:tail(r.text,2500),fresh:tail(fresh,3500),log:!!me.log}
  }

  /* ---------- the button at the top and the card in Settings ---------- */
  let pick='potassium'
  const say=(t,good)=>{const p=$('ex-say');p.textContent=t||'';p.classList.toggle('good',!!good)}
  function draw(){
    const p=$('plug');p.classList.remove('go');p.classList.toggle('ok',!!on);$('plugt').textContent=on?on.name+' attached':'Attach executor'
    $('ex-off').hidden=!on;$('ex-forget').hidden=!saved.url;$('ex-toolrow').hidden=!on
    if(on){const l=on.tools.filter(codeOf),s=$('ex-tool');s.replaceChildren(...(on.run?[]:[new Option('Pick one','')]),...l.map(t=>new Option(t.name,t.name)));s.value=on.run?.name??'';$('ex-log').textContent=on.log?`Radon can read the console with ${on.log.name}.`:'This executor can’t show Radon the console, so Radon can’t see errors by itself.'}
  }
  function choose(k,keep){
    pick=k;for(const b of $('ex-pick').children)b.setAttribute('aria-pressed',String(b.dataset.ex===k))
    $('ex-how').textContent=MADE[k].how;if(!keep){$('ex-url').value=saved.name===MADE[k].name?saved.url:MADE[k].url;$('ex-token').value=''}
    $('ex-token').placeholder=saved.token&&saved.name===MADE[k].name?'Saved. Leave empty to keep it':'Token';say('')
  }
  /* People can paste the whole agent config. The address and the token are in there somewhere. */
  $('ex-url').addEventListener('input',()=>{
    const v=$('ex-url').value;if(!/[{\s=]/.test(v.trim()))return
    const u=/https?:\/\/[^\s"'\\,}]+/.exec(v)?.[0],t=(/Bearer\s+([^\s"'\\,}]+)/i.exec(v)??/token"?\s*[:=]\s*"?([^\s"'\\,}]+)/i.exec(v))?.[1]
    if(u){$('ex-url').value=u;if(t)$('ex-token').value=t;say(t?'Found the address and the token.':'Found the address.',true)}else if(/"command"/.test(v))say('This executor’s MCP starts a program instead of using an address. Radon can’t use that kind yet.')
  })
  const go=async(o,quiet)=>{
    const b=$('ex-go');if(b.disabled)return;b.disabled=true;$('plug').classList.add('go');$('plugt').textContent='Connecting…';say('')
    try{await attach(o);$('ex-token').value='';choose(pick,true);say(on.run?`Attached. ${on.name} runs scripts with ${on.run.name}.`:'Attached, but Radon can’t tell which tool runs scripts. Pick it below.',!!on.run);toast(on.name+' attached')}
    catch(e){on=null;draw();if(quiet){choose(Object.keys(MADE).find(k=>MADE[k].name===saved.name)??'other');showView('settings')}say(e.message)}
    finally{b.disabled=false}
  }
  $('ex-pick').addEventListener('click',e=>{const k=e.target.closest('[data-ex]')?.dataset.ex;if(k)choose(k)})
  $('ex-form').addEventListener('submit',e=>{e.preventDefault();const url=$('ex-url').value.trim();if(!url)return say('Paste the address first.');go({name:MADE[pick].name,url,token:$('ex-token').value.trim()})})
  $('ex-tool').addEventListener('change',e=>{on.run=on.tools.find(t=>t.name===e.target.value)??null;settings.tools={...settings.tools,[on.url]:e.target.value};saveSettings();say(on.run?`Radon runs scripts with ${on.run.name} now.`:'',true)})
  const off=async()=>{on=null;draw();say('');await ask('off').catch(()=>{})}
  $('ex-off').addEventListener('click',off)
  $('ex-forget').addEventListener('click',async()=>{on=null;await ask('forget').catch(()=>{});saved={};draw();choose(pick);toast('Executor forgotten')})
  $('plug').addEventListener('click',()=>{if(on)return off();if(saved.url)return go({name:saved.name,url:saved.url,token:''},true);showView('settings');$('ex-token').focus()})

  async function start(){try{saved=await ask('info')}catch{}choose(Object.keys(MADE).find(k=>MADE[k].name===saved.name)??'potassium');draw()}
  return{start,run,read,shot:()=>ask('shot'),get on(){return on},
    can:()=>[...(host&&settings.see?['screenshot']:[]),...(on?.run?['run_script']:[]),...(on?.log?['read_console']:[])]}
})()
