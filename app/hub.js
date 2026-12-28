/* ---------- the script hub: the same scripts as radonai.xyz/scripts, with a Run button ---------- */
const hub=(()=>{
  const list=$('hub-list'),more=$('hub-more'),q=$('hub-q')
  let sort='new',next=null,turn=0,typing
  // Text from people always goes in as text, never as code.
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
  const btn=(cls,icon,text,go)=>{const b=el('button',cls);b.type='button';b.innerHTML=(icon?use(icon):'')+'<span></span>';b.lastChild.textContent=text;b.onclick=go;return b}
  const few=n=>n>=1e6?+(n/1e6).toFixed(1)+'M':n>=1000?+(n/1000).toFixed(n<1e4?1:0)+'K':String(n)
  function card(p,can){
    const c=el('article','hc g'),face=el('span','logo',[...p.title][0].toUpperCase()),t=el('div','t'),foot=el('div','foot'),say=el('p','note')
    c.dataset.id=p.id;say.hidden=true;say.setAttribute('role','status')
    if(p.logo){const i=new Image();i.alt='';i.loading='lazy';i.onerror=()=>i.remove();i.src=SITE+p.logo;face.append(i)}
    t.append(el('b','',p.title),el('span','by',[p.pin?'Pinned':'',p.game,'by '+p.by].filter(Boolean).join(' · ')));if(p.about)t.append(el('p','',p.about.replace(/\n\s*\n/g,'\n')))
    const tell=(kind,text)=>{say.hidden=!text;say.className='note '+kind;say.textContent=text}
    // The heart changes right away and goes back if the server says no.
    if(can.likes){
      const h=btn('num','heart','',async()=>{if(h.disabled)return;h.disabled=true;const was=[p.liked,p.likes];p.liked=!p.liked;p.likes+=p.liked?1:-1;draw();try{const r=await gate.ask('like',{id:p.id,on:p.liked});p.liked=r.liked;p.likes=r.likes}catch(e){[p.liked,p.likes]=was;toast(e.message)}h.disabled=false;draw()})
      const draw=()=>{h.setAttribute('aria-pressed',String(!!p.liked));h.lastChild.textContent=few(p.likes);h.setAttribute('aria-label',`Like, ${p.likes} so far`)};draw();foot.append(h)
    }
    if(can.comments){const a=el('a','num');a.href=SITE+'/scripts#'+p.id;a.target='_blank';a.rel='noopener';a.title='Read the comments on the website';a.setAttribute('aria-label',`${p.comments} comments, open on the website`);a.innerHTML=use('bubble')+'<span></span>';a.lastChild.textContent=few(p.comments);foot.append(a)}
    const r=el('span','num');r.title='Runs';r.innerHTML=use('play')+'<span></span>';r.lastChild.textContent=few(p.runs);foot.append(r)
    // Only the owner ever gets "live". A script that's hidden from people can't be run from here either.
    if(p.live===false||p.hide)foot.append(el('span','shut',p.hide?'You hid this':p.check==='steals'?'Hidden: the AI says it steals':'Hidden until it’s checked'))
    else{
      const run=btn('btn','play','Run',()=>{
        if(!exec.on)return tell('','Attach your executor first. The button is at the top right.')
        // Somebody else made this, so Radon always asks, even when it may run its own scripts without asking.
        const ask=el('div','allow'),stop=()=>{ask.remove();foot.hidden=false}
        ask.append(el('span','',`Run this in your game? ${p.by} made it, not Radon.`),btn('btn','','Run it',async()=>{stop();run.disabled=true;tell('','Running…');try{tell(...told(await exec.run(p.line)))}catch(e){tell('bad',e.message)}run.disabled=false}),btn('btn ghost','','Don’t run',stop))
        tell('','');foot.hidden=true;c.append(ask);ask.querySelector('button').focus()
      })
      foot.append(btn('btn ghost','copy','Copy line',()=>{copy(p.line);toast('Copied')}),run)
    }
    c.append(face,t,foot,say);return c
  }
  const empty=(a,b)=>{const d=el('div','none');d.append(el('b','',a),el('p','',b));list.replaceChildren(d)}
  async function load(add){
    const mine=++turn,find=q.value.trim();more.hidden=true;if(!add&&!list.children.length)empty('Loading scripts…','')
    let d;try{d=await gate.ask(`posts?sort=${sort}&q=${encodeURIComponent(find)}&from=${add?next:0}`)}catch(e){if(mine===turn&&!add)empty('Couldn’t load the scripts.',e.message);else if(mine===turn){more.hidden=false;toast(e.message)}return}
    if(mine!==turn)return // someone typed on, so this answer is old
    next=d.next;const have=add?new Set([...list.children].map(c=>c.dataset.id)):new Set(),cards=d.posts.filter(p=>!have.has(p.id)).map(p=>card(p,d))
    if(add)list.append(...cards);else if(cards.length){list.replaceChildren(...cards);$('hub').querySelector('.pad').scrollTop=0}
    else if(!d.open)empty('The script hub is closed right now.','Come back later.');else if(find)empty('Nothing found.','Try fewer words, or the name of the game.');else empty('No scripts yet.','Be the first: press “Post yours”.')
    more.hidden=next==null
  }
  q.addEventListener('input',()=>{clearTimeout(typing);typing=setTimeout(load,280)})
  $('hub-sorts').addEventListener('click',e=>{const b=e.target.closest('[data-sort]');if(!b)return;sort=b.dataset.sort;for(const x of $('hub-sorts').children)x.setAttribute('aria-pressed',String(x===b));load()})
  more.addEventListener('click',()=>load(true));$('hub-post').addEventListener('click',()=>showView('links'));$('hub-web').href=SITE+'/scripts'
  return{load}
})()
