/* ---------- the gas: radon's 86 electrons and their dust. It makes a little room for your mouse; clicks and Execute send a wave through it ---------- */
const ptr={x:innerWidth/2,y:innerHeight/2,on:0,at:0}
const seen=(x,y)=>{ptr.x=x;ptr.y=y;ptr.on=1;ptr.at=performance.now()}
addEventListener('pointermove',e=>seen(e.clientX,e.clientY),{passive:true})
addEventListener('touchmove',e=>seen(e.touches[0].clientX,e.touches[0].clientY),{passive:true})
document.documentElement.addEventListener('pointerleave',()=>ptr.on=0)
const SHELL=[2,8,18,32,18,8]
let world={ok:0,boom(){},aim(){},pane(){},line(){},hush(){},tick(){}}
const makeWorld=()=>{
  const cv=$('gas'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)return null
  const inf=gl.getExtension('WEBGL_debug_renderer_info'),weak=/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gl.getParameter(inf?inf.UNMASKED_RENDERER_WEBGL:gl.RENDERER)),small=weak||matchMedia('(pointer:coarse)').matches||innerWidth<700
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);return x}
  const par=gl.getExtension('KHR_parallel_shader_compile'),progs=[]
  const prog=(v,f)=>{const p=gl.createProgram(),a=sh(gl.VERTEX_SHADER,v),b=sh(gl.FRAGMENT_SHADER,f);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);const m={p,a,b};progs.push(m);return m}
  const link=()=>{for(const m of progs){const p=m.p;if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(m.a)+gl.getShaderInfoLog(m.b)+gl.getProgramInfoLog(p))
    for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name.replace('[0]','');m[n]=gl.getUniformLocation(p,n)}}}
  const sky=prog('out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}',`in vec2 u;out vec4 o;uniform float A,al,on;uniform vec2 C,m;
    void main(){vec2 p=(u-.5)*vec2(A,1.),q=(p-C)*vec2(.62,1.);float v=.056*exp(-dot(q,q)*5.);q=p-m;v+=on*.018*exp(-dot(q,q)*7.);
      o=vec4(vec3(v*al+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/170.),1);}`)
  const dots=prog(`layout(location=0) in vec4 a;layout(location=1) in vec4 b;
    uniform mat3 R[6];uniform float Q[6];uniform float A,T,S,DP,al,on;uniform vec2 C,m,G[4];uniform vec4 B[4],J[3];uniform float Y[3];uniform vec3 N;uniform float g,gd,H;out float z;out float bl;
    const float RR[6]=float[6](.3,.45,.62,.8,.97,1.13);
    float side(vec2 p,vec2 a,vec2 b){vec2 e=normalize(b-a),q=p-a;return e.y*q.x-e.x*q.y;}
    void main(){vec2 s;float d=0.,sz=b.x;z=b.y;
      if(b.w>1.5){s=(fract(a.xy+vec2(T*.004*a.z,T*.002))-.5)*vec2(A,1.)*1.15;z*=.6+.4*sin(T*a.w+a.x*40.);}
      else{int k=int(a.x);float t=a.y+Q[k]-(b.w>.5?b.z*sign(Q[k]+1e-6)*.62:0.),r=(RR[k]+a.z)*S;vec3 p=R[k]*vec3(cos(t)*r,a.w*S,sin(t)*r);float c=3./(3.-p.z);s=p.xy*c+C;d=p.z/max(S,.01);sz*=.75+.5*smoothstep(-1.,1.,d)+(b.w>.5?.5*max(d,0.):0.);z*=.4+.75*smoothstep(-1.1,.9,d);}
      /* the rings breathe, and open up softly around the mouse */
      s+=.0075*vec2(sin(s.y*6.3+T*.5)+.6*sin(s.y*11.-T*.37),cos(s.x*5.1-T*.43)+.5*sin(s.x*9.+T*.31));
      float z0=z;vec2 e=s-m;float l2=dot(e,e);s+=e*on*.3*exp(-l2*34.);z*=1.+on*.7*exp(-l2*15.);
      for(int i=0;i<4;i++){if(B[i].z<=0.)continue;vec2 q=s-B[i].xy;float l=length(q)+1e-4,e=B[i].w,w=exp(-pow((l-e*1.35)/(.05+e*.07),2.))*exp(-e*1.5)*B[i].z;s+=q/l*w*.12;z*=1.+w*3.;}
      z*=1.+N.z*5.*exp(-pow((s.x-N.x)*16.,2.))*step(abs(s.y),N.y);
      for(int i=0;i<3;i++)if(Y[i]>0.)z*=1.-.9*Y[i]*smoothstep(1.25,.72,length((s-J[i].xy)/J[i].zw));
      bl=0.;if(g>0.){float w=min(min(side(s,G[0],G[1]),side(s,G[1],G[2])),min(side(s,G[2],G[3]),side(s,G[3],G[0])));if(w>0.){bl=smoothstep(0.,.012,w)*g;z=mix(z,min(z,z0*1.25),bl);
        /* fewer, bigger, softer specks. The light stays even all the way while the glass fades in or out */
        float f=1.-smoothstep(0.,.5,bl),n=sz+bl*17.*H;if(fract(a.y*91.7+a.x*7.3+b.z*13.1)>.16)z*=f;z*=mix(6.,1.,f)*sz*sz/(n*n)*mix(1.,4.8*gd*H*H*H,bl*bl);sz=n;}}
      z*=al;float w=max(sz*DP,1.25);z*=min(1.,sz*DP/1.25);gl_PointSize=w;gl_Position=z<.002?vec4(9.):vec4(s*2./vec2(A,1.),0,1);}`,
    `in float z;in float bl;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;o=vec4(vec3(min(z,2.)*mix(smoothstep(1.,.25,d),(1.-d*d)*(1.-d*d),bl)),1);}`)

  /* specks: comet tails first, so slower machines can skip the rest */
  let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,gs=()=>(rnd()+rnd()+rnd()+rnd()-2)*.87
  const TL=small?46:84,far=small?500:1500,dust=weak?14000:small?26000:76000,total=86*TL+far+dust,arr=new Float32Array(total*8);let ai=0
  const add=(a,b,c,d,e,f,g,h)=>{arr[ai]=a;arr[ai+1]=b;arr[ai+2]=c;arr[ai+3]=d;arr[ai+4]=e;arr[ai+5]=f;arr[ai+6]=g;arr[ai+7]=h;ai+=8},R0=[.3,.45,.62,.8,.97,1.13]
  SHELL.forEach((n,k)=>{for(let i=0;i<n;i++){const a=(i/n+k*.07)*2*Math.PI;for(let j=0;j<TL;j++){const q=j/TL;add(k,a,gs()*.004*q*3,gs()*.003*q*3,j?2.6*(1-q)+.7:6.4,j?.62*(1-q)**2:1.2,q,1)}}})
  for(let i=0;i<far;i++)add(rnd(),rnd(),.2+rnd()*1.4,.3+rnd()*1.3,.8+rnd()*rnd()*2.4,.1+rnd()*.42,rnd(),2)
  const pick=()=>{let x=rnd()*4.27;for(let k=0;k<6;k++)if((x-=R0[k])<0)return k;return 5}
  for(let i=0;i<dust;i++){const w=rnd();add(pick(),rnd()*6.2832,w<.55?gs()*.014:gs()*.085,w<.55?gs()*.006:gs()*.03,.9+rnd()*.9,w<.55?.12+rnd()*.36:.05+rnd()*.2,rnd(),0)}
  const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW)
  for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}gl.bindVertexArray(null)

  let w=0,h=0,A=1,q=weak?.5:1,n=total
  const fit=()=>{const cw=cv.clientWidth,ch=cv.clientHeight,k=Math.min(devicePixelRatio||1,1.5)*q;if(cw===w&&ch===h&&cv.width===Math.round(cw*k))return
    w=cw;h=ch;A=w/h;cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
  let dt=.016,T=20,slow=0,fr=0,born=0,set=0,was=null,bi=0,on=0,mx=0,my=0,tx=0,ty=0
  const B=new Float32Array(16),G=new Float32Array(8),Q=new Float32Array(6),R=new Float32Array(54),now0={cx:0,cy:0,S:.9,tilt:1.22,roll:-.2,al:1,sp:1},to0={...now0},N=[0,0,0],J=new Float32Array(12),Y1=new Float32Array(3);let gk=0,gd=1
  const SP=[.42,-.3,.24,-.18,.15,-.12],IX=[0,-.12,.15,-.06,.09,-.04],IZ=[.1,.16,-.13,.08,-.07,.05]
  const mul=(a,b)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return o}
  const rx=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,-s,0,s,c]},ry=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0,1,0,-s,0,c]},rz=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,s,c,0,0,0,1]}
  gl.disable(gl.DEPTH_TEST)
  const tick=(d,now)=>{
    fit();if(!w||!h)return;dt=clamp(d,.001,.05);T+=dt
    /* slow machine: fewer specks, softer picture */
    if(!born)born=now||1;if(!set&&now-born>1500){slow+=d;fr++;if(slow>.8){const avg=slow/fr;slow=fr=0
      if(was&&avg>was.avg*.92){q=was.q;n=was.n;set=1}else if(avg<.021||q<.4)was=null;else{was={avg,q,n};const k=clamp(.0165/avg,.4,.8);q*=Math.sqrt(k);n=Math.round(n*k)}}}
    const e=1-Math.exp(-dt*3.2);for(const k in now0)now0[k]+=(to0[k]-now0[k])*e
    /* the mouse, smoothed, so it feels the same on every screen */
    const live=ptr.on&&now-ptr.at<4000,px=ptr.x/h-A/2,py=.5-ptr.y/h,f=on<.02?1:1-Math.exp(-dt*8);mx+=(px-mx)*f;my+=(py-my)*f
    on+=((live?1:0)-on)*(1-Math.exp(-dt*(live?4:1.8)));tx+=((live?ptr.x/w-.5:0)-tx)*e*.6;ty+=((live?ptr.y/h-.5:0)-ty)*e*.6
    const cx=now0.cx*A,cy=now0.cy
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.BLEND);gl.bindVertexArray(null)
    gl.useProgram(sky.p);gl.uniform1f(sky.A,A);gl.uniform2f(sky.C,cx,cy);gl.uniform2f(sky.m,mx,my);gl.uniform1f(sky.al,now0.al);gl.uniform1f(sky.on,on);gl.drawArrays(gl.TRIANGLES,0,3)
    const base=mul(rz(now0.roll-tx*.06),mul(rx(now0.tilt+ty*.12),ry(tx*.08)))
    for(let k=0;k<6;k++){Q[k]+=SP[k]*dt*now0.sp;const r=mul(base,mul(rx(IX[k]),rz(IZ[k])));for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[k*9+j*3+i]=r[i*3+j]}
    for(let i=0;i<4;i++)if(B[i*4+2]>0&&(B[i*4+3]+=dt)>2.4)B[i*4+2]=0
    gl.useProgram(dots.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(va)
    gl.uniformMatrix3fv(dots.R,false,R);gl.uniform1fv(dots.Q,Q);gl.uniform4fv(dots.B,B);gl.uniform2fv(dots.G,G);gl.uniform1f(dots.g,gk);gl.uniform1f(dots.gd,gd);gl.uniform1f(dots.H,clamp(h/1000,.55,1.1))
    gl.uniform1f(dots.A,A);gl.uniform1f(dots.T,T);gl.uniform1f(dots.S,now0.S);gl.uniform1f(dots.DP,cv.height/h);gl.uniform1f(dots.al,now0.al);gl.uniform1f(dots.on,on);gl.uniform2f(dots.C,cx,cy);gl.uniform2f(dots.m,mx,my);gl.uniform3f(dots.N,...N);gl.uniform4fv(dots.J,J);gl.uniform1fv(dots.Y,Y1)
    gl.drawArrays(gl.POINTS,0,n)
  }
  const ux=x=>x/h-A/2,uy=y=>.5-y/h
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();world={...world,ok:0,tick(){},boom(){}}},{once:true})
  return{ok:1,tick,weak,ready:()=>!par||progs.every(m=>gl.getProgramParameter(m.p,par.COMPLETION_STATUS_KHR)),finish(){link();fit()},
    boom(x,y,p=1){B.set([ux(x),uy(y),p,0],bi*4);bi=(bi+1)%4},
    aim(o){Object.assign(to0,o)},jump(o){Object.assign(to0,o);Object.assign(now0,o)},
    pane(c,k=1,d=1){gk=k;gd=d;if(k)for(let i=0;i<4;i++){G[i*2]=ux(c[i*2]);G[i*2+1]=uy(c[i*2+1])}},
    hush(l){Y1.fill(0);l.slice(0,3).forEach(([r,k],i)=>{J.set([ux(r.left+r.width/2),uy(r.top+r.height/2),r.width/h*.62+.02,r.height/h*.8+.03],i*4);Y1[i]=k})},line(x,hh,k){N[0]=ux(x);N[1]=hh/h;N[2]=k},
    get info(){return{q,n,w:cv.width,h:cv.height}}}
}
