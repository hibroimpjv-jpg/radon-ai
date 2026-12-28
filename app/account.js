/* ---------- log in: Radon only opens for an account with time left. The server decides that, not this file ---------- */
let DISCORD='https://discord.gg/Z6tPHV7MvV'
const gate=(()=>{
  const el=$('gate'),form=$('g-form'),say=$('g-say'),go=$('g-go')
  let token=store.get('login',null),mode='login',timer
  const PLAN={pro:'Pro',max:'Max',ultra:'Ultra'}
  const msg=(t,good)=>{say.textContent=t||'';say.classList.toggle('good',!!good)}
  async function ask(path,body){
    let r;try{r=await fetch(SITE+'/api/'+path,{method:body?'POST':'GET',cache:'no-store',headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)})}catch{throw Object.assign(new Error('Can’t reach Radon. Check your internet and try again.'),{off:1})}
    let j;try{j=await r.json()}catch{throw Object.assign(new Error(r.status===429?'Too many tries. Wait a minute and try again.':'The login server isn’t answering. Try again in a bit.'),{off:1})}
    if(!r.ok)throw Object.assign(new Error(j.error||'Something went wrong.'),{status:r.status})
    return j
  }
  function draw(m,me){
    mode=m;el.dataset.mode=m;el.classList.add('on');$('shell').inert=true;document.body.classList.remove('owner')
    $('g-title').textContent={login:'Log in to Radon',key:me?.until?'Your time ran out':'Enter a key to start',retry:'Can’t connect',wait:'One second',paused:'Radon is paused'}[m]
    $('g-sub').textContent={login:'Use the account you made on the Radon website.',key:`Hi, ${me?.name}. One key gives you Radon for 30 days.`,retry:'',wait:'Checking your account.',paused:'We’ve paused Radon for everyone for a little while. Your days are safe and keep counting from when we’re back.'}[m]
    go.textContent={login:'Log in',key:'Use key',retry:'Try again',wait:'',paused:'Check again'}[m]
    for(const i of['g-name','g-pw'])$(i).required=m==='login';$('g-key').required=m==='key'
    msg('');setTimeout(()=>$(m==='key'?'g-key':'g-name').focus(),60)
  }
  function open(me){
    el.classList.remove('on');$('shell').inert=false;document.body.classList.toggle('owner',!!me.owner)
    const days=Math.ceil((me.until-me.now)/864e5)
    $('who').textContent=me.name;$('left').textContent=me.owner?'Owner':`${PLAN[me.plan]}, ${days} day${days===1?'':'s'}`
    setModels(me.models??[])
    // The little circle: how much is left. It shows the lower one, and a click shows both.
    const left=b=>b.used>=1?0:Math.max(1,Math.floor((1-b.used)*100)),all=(me.bars??[]).map(b=>[b.w==='week'?'Week':'5 hours',left(b)]),low=Math.min(100,...all.map(x=>x[1]))
    $('ring').style.setProperty('--left',low);$('ring').classList.toggle('low',low<15)
    $('quota').replaceChildren(...(all.length?all:[['No limits on your account','']]).map(([t,n])=>{const d=document.createElement('p');d.innerHTML='<span></span><b></b>';d.firstChild.textContent=t;d.lastChild.textContent=n===''?'':n+'% left';return d}))
    news()
    clearTimeout(timer);timer=setTimeout(check,me.owner?36e5:Math.min(36e5,me.until-me.now+1500)) // look again in an hour, or the moment the time runs out
  }
  // The owner's message, if there is one. Closing it hides that message for good.
  let told=0;const news=async()=>{if(Date.now()-told<18e5)return;told=Date.now();try{const {banner:b,discord}=await ask('hit',{});if(discord)DISCORD=discord
    $('news')?.remove();if(!b||store.get('news','')===b.text)return
    const bar=document.createElement('div'),t=document.createElement(b.link?'a':'span'),x=document.createElement('button');bar.id='news';t.textContent=b.text;if(b.link){t.href=b.link[0]==='/'?SITE+b.link:b.link;t.target='_blank';t.rel='noopener'}
    x.type='button';x.textContent='×';x.setAttribute('aria-label','Close');x.onclick=()=>{store.set('news',b.text);bar.remove()};bar.append(t,x);document.body.append(bar)}catch{}}
  const use=me=>me.active?open(me):(clearTimeout(timer),draw(me.paused?'paused':'key',me))
  async function check(){
    if(!token)return draw('login')
    try{use(await ask('me'))}catch(e){
      if(e.status===401){token=null;store.set('login',null);draw('login');return msg('You were logged out. Log in again.')}
      draw('retry');msg(e.message)
    }
  }
  // Ask the AI. The server sends a small "wait" line now and then, and the whole answer at the end.
  async function chat(body,signal){
    let r,raw;try{r=await fetch(SITE+'/api/chat',{method:'POST',signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)});raw=await r.text()}catch(e){if(e.name==='AbortError')throw e;throw new Error('Lost the connection to Radon. Check your internet and try again.')}
    if(r.status===401||r.status===402)check()
    let last={};for(const l of raw.split('\n')){if(!l)continue;try{const j=JSON.parse(l);if(j.error||j.done)last=j}catch{}}
    if(!last.done)throw new Error(last.error??(r.status===429?'Too many messages. Wait a minute and try again.':'The answer stopped halfway. Try again.'))
    return last
  }
  const refresh=async()=>{if(token&&!el.classList.contains('on'))try{use(await ask('me'))}catch{}}
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(go.disabled)return;go.disabled=true;msg('')
    try{
      if(mode==='login'){const me=await ask('login',{name:$('g-name').value,password:$('g-pw').value});token=me.token;store.set('login',token);$('g-pw').value='';use(me)}
      else if(mode==='key'){const me=await ask('redeem',{key:$('g-key').value});$('g-key').value='';use(me);toast(`Key accepted. You got 30 days of ${PLAN[me.got]}`)}
      else await check()
    }catch(x){if(x.status===401&&mode!=='login'){token=null;store.set('login',null);draw('login')}msg(x.message)}finally{go.disabled=false}
  })
  const leave=async()=>{try{await ask('logout',{})}catch{}token=null;store.set('login',null);clearTimeout(timer);newChat();draw('login')}
  const quota=$('quota'),ring=$('ring'),shut=()=>{quota.classList.remove('on');ring.setAttribute('aria-expanded','false')}
  ring.addEventListener('click',e=>{e.stopPropagation();if(quota.classList.contains('on'))return shut();quota.classList.add('on');ring.setAttribute('aria-expanded','true');const r=ring.getBoundingClientRect();quota.style.left=Math.max(8,Math.min(r.left-6,innerWidth-quota.offsetWidth-8))+'px';quota.style.top=(r.top>innerHeight/2?ring.parentElement.getBoundingClientRect().top-quota.offsetHeight-2:r.bottom+10)+'px';refresh()})
  addEventListener('click',e=>{if(!quota.contains(e.target))shut()});addEventListener('keydown',e=>{if(e.key==='Escape')shut()})
  $('leave').addEventListener('click',leave);$('g-leave').addEventListener('click',leave)
  $('g-new').href=SITE+'/login#new';$('g-buy').href=SITE+'/buy'
  draw('wait');check()
  return{ask,chat,refresh}
})()
