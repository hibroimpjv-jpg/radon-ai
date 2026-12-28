const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a))
const io=k=>k<.5?4*k*k*k:1-(2-2*k)**3/2,out=k=>1-(1-k)**3
const use=(n,c='i')=>`<svg class="${c}"><use href="#${n}"/></svg>`
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))
const hl=s=>esc(s).replace(/("[^"]*"?)|(--.*)|\b(local|function|end|if|then|return|for|in|do)\b|\b(\d[\d.]*)\b/g,(m,q,c,k)=>`<i class="${q?'q':c?'c':k?'k':'n'}">${m}</i>`)
