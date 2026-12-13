/* ===================== SITE DO CLIENTE · LOTUZZ · upgrade "Comanda" (paleta menta + ameixa) =====================
   Monta uma marmita por vez e põe na comanda. Ordem de leitura do topo: 1 prato do dia · 2 horário · 3 preço · 4 botão. */
let D=clone(BASE);   /* o cardápio vem só do banco (ou do exemplo, na prévia); nunca do link */
const dia=()=>D.sem[HOJE]||{carnes:[],acomp:[]};
const MAXM=15;
const novaM=()=>({nome:"",tam:"",tipo:"",carnes:[],adic:[],obs:"",tira:[]});
const acompDe=m=>dia().acomp.filter(a=>!a.s||a.s==m.tipo).map(a=>a.n);
const comDe=m=>acompDe(m).filter(n=>!m.tira.includes(n));
let M=[],cur=novaM(),editI=-1,beb={},PREVIA=false,avisou=false;
const calmo=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function lixo(fn,rot){const x=document.createElement("button");x.className="x";x.innerHTML=ico("lixo");x.setAttribute("aria-label",rot||"Remover");x.onclick=fn;return x}
/* desenho da marmita pequena e da grande (botões de tamanho) */
const MARM={P:"<svg viewBox='0 0 40 40' aria-hidden='true'><rect x='9' y='16' width='22' height='14' rx='3'/><path d='M7 16h26'/></svg>",G:"<svg viewBox='0 0 40 40' aria-hidden='true'><rect x='4' y='13' width='32' height='19' rx='3.5'/><path d='M2 13h36M20 13v19'/></svg>"};
const ICO={h:"<circle cx='12' cy='12' r='8.5'/><path d='M12 7.5V12l3 2'/>",p:"<rect x='3' y='6' width='18' height='12' rx='2.5'/><path d='M3 10h18M6.5 14.5h4'/>"};
const selo=(i,t,s,off)=>"<div class='ip"+(off?" off":"")+"'><svg viewBox='0 0 24 24' aria-hidden='true'>"+i+"</svg><div><b>"+esc(t)+"</b><span>"+esc(s)+"</span></div></div>";
const urlOk=u=>typeof u=="string"&&(/^https:\/\//.test(u)||/^fotos-exemplo\/[\w-]+\.webp$/.test(u));
const foto=(u,alt)=>{if(!urlOk(u))return null;const i=new Image();i.alt=alt||"";i.decoding="async";i.src=u;return i};
/* número que gira até o valor novo (preço e total) */
function rolar(el,t){if(!el||el.dataset.v===t)return;const ch=[...t],dig=c=>/\d/.test(c),sp=c=>c==" "?"\u00a0":c;
 const a=[...el.querySelectorAll(":scope>span:not(.sr)")],igual=a.length==ch.length&&ch.every((c,i)=>dig(c)==a[i].classList.contains("dig"));
 if(!igual){el.innerHTML="";el.classList.add("rola");ch.forEach(c=>{const s=document.createElement("span");s.setAttribute("aria-hidden","true");
   if(dig(c)){s.className="dig";s.innerHTML="<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>"}else s.textContent=sp(c);el.append(s)});
  const r=document.createElement("span");r.className="sr";el.append(r)}
 const s=[...el.querySelectorAll(":scope>span:not(.sr)")];ch.forEach((c,i)=>{if(dig(c))s[i].style.transform="translateY(-"+(+c*1.2)+"em)";else s[i].textContent=sp(c)});
 el.querySelector(".sr").textContent=t;el.dataset.v=t}
/* ---------- TOPO: o prato do dia é o protagonista ---------- */
function rHero(tem,ab){const nm=nomeRest(D);$("nomeTopo").textContent=nm;document.title=nm+" · Pedidos";$("logoIc").alt="Logo de "+nm;
 const u=D.logo&&/^https:\/\//.test(D.logo)?D.logo:"logo-64.png",L=$("logoIc");if(L.getAttribute("src")!=u){L.onerror=()=>{L.onerror=null;L.src="logo-64.png"};L.src=u}
 const on=dia().carnes.filter(c=>c.on),p1=on.find(c=>urlOk(c.f))||on[0],F=$("heroF"),I=$("heroImg");
 const ft=p1&&urlOk(p1.f)?p1.f:"";F.classList.toggle("sem",!ft);if(ft){if(I.getAttribute("src")!=ft)I.src=ft;I.alt=p1.n}else I.removeAttribute("src");
 const H=$("hNome"),dt=DIASL[HOJE][0].toUpperCase()+DIASL[HOJE].slice(1)+", "+dataDe(HOJE);
 if(!tem){$("hSub").textContent=dt;H.textContent="Sem cardápio hoje";$("hInfo").textContent="Volte no próximo dia útil.";$("hBtn").classList.add("hid");return}
 const outros=on.filter(c=>c!==p1).length;
 $("hSub").textContent="Hoje tem · "+dt;H.textContent=p1?p1.n:"Cardápio do dia";
 const em=document.createElement("em");em.textContent=outros?"e mais "+outros+(outros>1?" pratos":" prato")+" para escolher":(p1&&p1.d)||"Monte do seu jeito";H.append(em);
 $("hInfo").innerHTML=ab?"<span>Peça até <b>"+esc(hh(D.ate))+"</b></span><span>a partir de <b>"+esc(R(Math.min(D.P,D.G)))+"</b></span>":"<span>Pedidos encerrados às <b>"+esc(hh(D.ate))+"</b></span>";
 $("hBtn").classList.toggle("hid",!ab)}
function render(){
 const d=dia(),tem=d.carnes.some(c=>c.on)||d.acomp.length>0,ab=aberto(D);rHero(tem,ab);
 $("avisoCanc").textContent=taxaCanc(D)?txtCanc(D):"";
 $("cancSide").textContent=taxaCanc(D)?txtCanc(D):"";
 $("aviso5").textContent="Segundo prato ou adicional (carne, frango, ovo): + "+R(D.ad)+" cada.";
 $("info").innerHTML=tem?selo(ICO.h,(ab?"Peça até ":"Pedidos encerrados às ")+hh(D.ate),"retirada no balcão",!ab)+selo(ICO.p,"Pagamento",PG.ativo?(PG.entrega!==false?"online ou na retirada":"online, com "+txtOnline()):"na retirada"):"";
 const S=$("st");S.innerHTML="<i></i>";S.append(!tem?"Sem cardápio":ab?"Aberto até "+hh(D.ate):"Encerrado");S.className="st"+(ab&&tem?"":" off");
 $("closedW").textContent="Os pedidos de hoje foram encerrados às "+hh(D.ate)+". Volte no próximo dia útil.";
 $("closedW").classList.toggle("hid",ab||!tem);$("semW").classList.toggle("hid",tem);$("cliGrid").classList.toggle("hid",!tem||!ab);$("mob").classList.toggle("hid",!tem||!ab);
 montar();
 rBeb("oSuco",D.sucos,"Suco de ",D.suco);rBeb("oRef",D.refs,"",D.ref);
 rBag()}
/* ---------- MONTAR: o DOM é feito uma vez; cada toque só troca classes (para as animações correrem) ---------- */
let UI={};
function parte(t,s){const e=document.createElement("div");e.className="parte";e.innerHTML="<div class='pT'><h3>"+t+"</h3>"+(s?"<small>"+s+"</small>":"")+"</div>";return e}
function seg(lista,cl,pick){const g=document.createElement("div");g.className="seg"+(cl?" "+cl:"");g.setAttribute("role","radiogroup");
 const s=document.createElement("span");s.className="seta";s.setAttribute("aria-hidden","true");g.append(s);
 lista.forEach(([v,h,rot])=>{const b=document.createElement("button");b.type="button";b.dataset.v=v;b.setAttribute("role","radio");b.setAttribute("aria-label",rot);b.innerHTML=h;b.onclick=()=>pick(v);g.append(b)});
 g.marcar=v=>{let a=null;g.querySelectorAll("button").forEach(b=>{const on=b.dataset.v==v;b.classList.toggle("on",on);b.setAttribute("aria-checked",String(on));if(on)a=b});
  g.classList.toggle("tem",!!a);if(a){s.style.width=a.offsetWidth+"px";s.style.transform="translateX("+(a.offsetLeft-4)+"px)"}};return g}
function montar(){const W=$("mcs"),d=dia();W.innerHTML="";UI={};
 const h=document.createElement("div");h.className="montH";h.innerHTML="<b id='mNum' class='rotulo'></b>";const lp=document.createElement("button");lp.className="lnk";lp.type="button";lp.textContent="Limpar";lp.onclick=()=>{cur=novaM();editI=-1;atualizar();rAcomp()};h.append(lp);UI.limpar=lp;
 const ps=document.createElement("div");ps.className="passos";ps.setAttribute("aria-hidden","true");ps.innerHTML="<i></i><i></i><i></i>";UI.passos=ps;W.append(h,ps);
 /* 1 · prato: cartões que param inteiros; tocar abre o prato */
 const P=parte("Escolha o prato","até 2 · o segundo soma "+esc(R(D.ad)));const C=document.createElement("div");C.className="carrossel";UI.pratos=[];
 d.carnes.forEach(cn=>{const b=document.createElement("button");b.type="button";b.className="prato"+(cn.on?"":" esg");const fx=document.createElement("span");fx.className="pf";
  const i=foto(cn.f,"");if(i){i.loading="lazy";i.onerror=()=>{i.remove();b.classList.add("semF");fx.innerHTML=ico("foto")};fx.append(i)}else{b.classList.add("semF");fx.innerHTML=ico("foto")}
  const t=document.createElement("span");t.className="pd";t.innerHTML="<b>"+esc(cn.n)+"</b><small>"+(cn.on?esc(cn.d||"Prato do dia"):"Esgotou")+"</small>";
  const ok=document.createElement("span");ok.className="ok";ok.innerHTML=ico("ok");b.append(fx,t,ok);b.cn=cn;
  if(cn.on)b.onclick=()=>abrirPrato(cn,b);else{b.disabled=true;b.setAttribute("aria-label",cn.n+", esgotou")}
  UI.pratos.push(b);C.append(b)});
 if(!d.carnes.length)C.innerHTML="<p class='mut'>Hoje é só com os acompanhamentos.</p>";P.append(C);W.append(P);
 /* 2 · tamanho e 3 · tipo: seletores com marcador que desliza */
 const T=parte("Tamanho","obrigatório");UI.tam=seg([["P",MARM.P+"Pequena<small>"+esc(R(D.P))+"</small>","Pequena, "+R(D.P)],["G",MARM.G+"Grande<small>"+esc(R(D.G))+"</small>","Grande, "+R(D.G)]],"",v=>{cur.tam=v;atualizar()});T.append(UI.tam);W.append(T);
 const Y=parte("Tipo","obrigatório");UI.tipo=seg([["Normal","Normal","Normal"],["FIT","FIT","FIT"]],"lin",v=>{if(cur.tipo!=v){cur.tipo=v;cur.tira=[]}atualizar();rAcomp()});Y.append(UI.tipo);W.append(Y);
 /* 4 · acompanhamentos: toque risca · 5 · extras: toque liga */
 const A=parte("Acompanha","toque para riscar o que não quer");UI.acomp=document.createElement("div");UI.acomp.className="chips risca";A.append(UI.acomp);W.append(A);
 if(D.adics.length){const E=parte("Extras","+ "+esc(R(D.ad))+" cada");const g=document.createElement("div");g.className="chips liga";UI.extras=[];
  D.adics.forEach(n=>{const b=document.createElement("button");b.type="button";b.className="chip";b.innerHTML=ico("mais")+"<span>"+esc(n)+"</span>";b.n=n;
   b.onclick=()=>{const i=cur.adic.indexOf(n);i>=0?cur.adic.splice(i,1):cur.adic.push(n);atualizar()};UI.extras.push(b);g.append(b)});E.append(g);W.append(E)}
 /* para quem é e observação: escondidos até pedir */
 const X=document.createElement("details");X.className="parte det";X.innerHTML="<summary class='mais'>"+ico("mais")+"Nome de quem vai comer ou observação</summary>";
 const nm=document.createElement("input");nm.className="i";nm.maxLength=40;nm.placeholder="Para quem é (opcional)";nm.setAttribute("aria-label","Nome de quem vai comer");nm.autocomplete="off";nm.oninput=e=>{cur.nome=e.target.value};
 const ob=document.createElement("input");ob.className="i";ob.maxLength=120;ob.placeholder="Observação (ex.: carne bem passada)";ob.setAttribute("aria-label","Observação da marmita");ob.oninput=e=>{cur.obs=e.target.value};
 const xw=document.createElement("div");xw.className="extrasM";xw.append(nm,ob);X.append(xw);UI.nm=nm;UI.ob=ob;UI.det=X;W.append(X);
 /* pôr na comanda */
 const add=document.createElement("button");add.type="button";add.className="btn addM";add.innerHTML="<span id='addTx'>Pôr na comanda</span><span class='ps' id='addP'></span>";add.onclick=porNaComanda;UI.add=add;W.append(add);
 rAcomp();atualizar()}
function rAcomp(){const g=UI.acomp;if(!g)return;g.innerHTML="";
 if(!cur.tipo){g.innerHTML="<p class='mut'>Escolha Normal ou FIT para ver o que acompanha.</p>";return}
 const l=acompDe(cur);if(!l.length){g.innerHTML="<p class='mut'>Sem acompanhamentos hoje.</p>";return}
 l.forEach(n=>{const b=document.createElement("button");b.type="button";b.className="chip"+(cur.tira.includes(n)?" off":"");b.innerHTML="<i class='bol' aria-hidden='true'></i><span>"+esc(n)+"</span>";
  b.setAttribute("aria-pressed",String(!cur.tira.includes(n)));
  b.onclick=()=>{const i=cur.tira.indexOf(n);i>=0?cur.tira.splice(i,1):cur.tira.push(n);const on=!cur.tira.includes(n);b.classList.toggle("off",!on);b.setAttribute("aria-pressed",String(on));atualizar()};g.append(b)})}
function atualizar(){if(!UI.add)return;const c=cur;
 $("mNum").textContent=editI>=0?"Editando a marmita "+(editI+1):"Marmita "+(M.length+1);
 UI.limpar.classList.toggle("hid",!(c.tam||c.tipo||c.carnes.length||c.adic.length)&&editI<0);
 UI.pratos.forEach(b=>{const on=c.carnes.includes(b.cn.n);b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));b.classList.toggle("cheio",!on&&c.carnes.length>=2&&b.cn.on)});
 requestAnimationFrame(()=>{UI.tam&&UI.tam.marcar(c.tam);UI.tipo&&UI.tipo.marcar(c.tipo)});
 (UI.extras||[]).forEach(b=>{const on=c.adic.includes(b.n);b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))});
 if(UI.nm.value!=c.nome)UI.nm.value=c.nome;if(UI.ob.value!=c.obs)UI.ob.value=c.obs;
 const p=UI.passos.children,okA=c.tipo&&(acompDe(c).length?comDe(c).length>0:c.carnes.length>0);
 p[0].classList.toggle("ok",!!c.tam);p[1].classList.toggle("ok",!!c.tipo);p[2].classList.toggle("ok",!!okA);
 $("addTx").textContent=editI>=0?"Salvar na comanda":"Pôr na comanda";rolar($("addP"),R(precoM(D,c)))}
/* ---------- O PRATO ABERTO: o cartão cresce e vira uma janela ---------- */
let abertoEl=null;
function fecharPrato(){if(!abertoEl)return;const {s,v,b}=abertoEl;abertoEl=null;s.remove();v.remove();document.removeEventListener("keydown",escPrato);b&&b.focus()}
const escPrato=e=>{if(e.key=="Escape")fecharPrato()};
function abrirPrato(cn,card){fecharPrato();const v=document.createElement("div");v.className="veuC";v.onclick=fecharPrato;
 const s=document.createElement("div");s.className="pratoA";s.setAttribute("role","dialog");s.setAttribute("aria-modal","true");s.setAttribute("aria-labelledby","paN");
 const f=document.createElement("span");f.className="pf";const i=foto(cn.f,"");if(i)f.append(i);else f.classList.add("sem");
 const esc2=cur.carnes.includes(cn.n),cheio=!esc2&&cur.carnes.length>=2,extra=!esc2&&cur.carnes.length==1;
 const tx=document.createElement("div");tx.className="tx";
 tx.innerHTML="<h2 id='paN'>"+esc(cn.n)+"</h2><p>"+esc(cn.d||"Prato do dia")+"</p>"+(cheio?"<p class='falta'>Você já escolheu 2 pratos. Tire um para pôr este.</p>":"");
 const b=document.createElement("button");b.type="button";b.className="btn"+(esc2?" o":"");b.disabled=cheio;
 b.innerHTML=esc2?"Tirar da marmita":"Escolher este prato"+(extra?" <span class='mono'>+ "+esc(R(D.ad))+"</span>":"");
 b.onclick=()=>{const k=cur.carnes.indexOf(cn.n);k>=0?cur.carnes.splice(k,1):cur.carnes.length<2&&cur.carnes.push(cn.n);fecharPrato();atualizar()};
 tx.append(b);const x=document.createElement("button");x.type="button";x.className="fecha";x.setAttribute("aria-label","Fechar");x.innerHTML=ico("x");x.onclick=fecharPrato;
 s.append(f,tx,x);document.body.append(v,s);abertoEl={s,v,b:card};document.addEventListener("keydown",escPrato);x.focus();
 if(!calmo()&&s.animate&&card){const a=card.getBoundingClientRect(),z=s.getBoundingClientRect(),k=a.width/z.width;
  s.animate([{transform:"translate("+(a.left+a.width/2-(z.left+z.width/2))+"px,"+(a.top+a.height/2-(z.top+z.height/2))+"px) scale("+k+")",opacity:.5},{transform:"none",opacity:1}],{duration:320,easing:"cubic-bezier(.2,.8,.2,1)",composite:"add"});
  v.animate([{opacity:0},{opacity:1}],{duration:200})}}
/* ---------- PÔR NA COMANDA: a foto voa até a comanda, que dá uma apertadinha ---------- */
function faltaM(m){if(!m.tam)return [UI.tam,"o tamanho"];if(!m.tipo)return [UI.tipo,"o tipo (Normal ou FIT)"];if(!okM(m))return [UI.acomp,acompDe(m).length?"pelo menos 1 acompanhamento":"um prato"];return null}
function voar(){const alvo=getComputedStyle($("mob")).display!="none"?$("mob"):$("sac");
 const pr=UI.pratos.find(b=>b.classList.contains("on")),img=pr&&pr.querySelector("img");
 const fim=()=>{alvo.classList.remove("apertou");void alvo.offsetWidth;alvo.classList.add("apertou")};
 if(calmo()||!img||!img.animate)return fim();
 const a=img.getBoundingClientRect(),z=alvo.getBoundingClientRect(),c=img.cloneNode();c.className="voando";
 Object.assign(c.style,{left:a.left+"px",top:a.top+"px",width:a.width+"px",height:a.height+"px"});document.body.append(c);
 const dx=z.left+Math.min(z.width,200)/2-a.left-a.width/2,dy=z.top+24-a.top-a.height/2;
 c.animate([{transform:"none",opacity:1},{transform:"translate("+dx*.6+"px,"+(dy*.6-80)+"px) scale(.5)",opacity:.9,offset:.6},{transform:"translate("+dx+"px,"+dy+"px) scale(.12)",opacity:.2}],{duration:620,easing:"cubic-bezier(.5,0,.6,1)"}).onfinish=()=>{c.remove();fim()}}
function porNaComanda(){const f=faltaM(cur);
 if(f){toast("Falta escolher "+f[1]);f[0]&&f[0].scrollIntoView({behavior:calmo()?"auto":"smooth",block:"center"});return false}
 if(editI<0&&M.length>=MAXM){toast("Limite de "+MAXM+" marmitas por pedido");return false}
 const m={...cur,nome:limpo(cur.nome).slice(0,40),obs:limpo(cur.obs).slice(0,120),carnes:[...cur.carnes],adic:[...cur.adic],tira:[...cur.tira]};
 voar();const n=editI>=0?editI+1:M.length+1;if(editI>=0)M[editI]=m;else M.push(m);
 toast(editI>=0?"Marmita "+n+" atualizada":"Marmita "+n+" na comanda");
 cur=novaM();editI=-1;avisou=false;UI.det.open=false;atualizar();rAcomp();rBag();return true}
function editar(k){cur={...M[k],carnes:[...M[k].carnes],adic:[...M[k].adic],tira:[...M[k].tira]};editI=k;fecharComanda();atualizar();rAcomp();
 if(cur.nome||cur.obs)UI.det.open=true;$("montar").scrollIntoView({behavior:calmo()?"auto":"smooth",block:"start"})}
function rBeb(id,lista,pre,p){const E=$(id);E.innerHTML="";lista.filter(s=>s.on).forEach(s=>{const k=pre+s.n,q=beb[k]?.q||0;const r=document.createElement("div");r.className="bev"+(q?" on":"");
 r.innerHTML="<div><b>"+esc(s.n)+"</b><small>"+esc(R(p))+"</small></div>";const qq=document.createElement("div");qq.className="qty";
 qq.innerHTML="<button type='button' aria-label='Tirar um "+esc(s.n)+"'"+(q?"":" disabled")+">−</button><b aria-live='polite'>"+q+"</b><button type='button' aria-label='Pôr mais um "+esc(s.n)+"'"+(q>=20?" disabled":"")+">+</button>";
 qq.children[0].onclick=()=>{if(q>0){beb[k]={q:q-1,p};if(!beb[k].q)delete beb[k];rBeb(id,lista,pre,p);rBag()}};
 qq.children[2].onclick=()=>{if(q<20){beb[k]={q:q+1,p};rBeb(id,lista,pre,p);rBag();const a=$("mob");a.classList.remove("apertou");void a.offsetWidth;a.classList.add("apertou")}};r.append(qq);E.append(r)})}
/* obrigatório: tamanho, tipo e pelo menos 1 complemento (carne é opcional; se o dia não tem complemento, pede 1 carne) */
const okM=m=>!!(m.tam&&m.tipo&&(acompDe(m).length?comDe(m).length>0:m.carnes.length>0));
/* linhas da comanda (lateral, revisão e conclusão) */
function linhasM(m,k){return {t:(m.tam?(m.tam=="P"?"Pequena":"Grande"):"Marmita "+(k+1))+(m.tipo?" "+m.tipo:"")+(m.nome.trim()?" · "+m.nome.trim():""),
 s:[m.carnes.length?m.carnes.join(" + "):(okM(m)?"Sem carne":""),m.tipo&&m.tira.length?"sem "+m.tira.join(", "):"",m.adic.length?"+ "+m.adic.join(", "):"",m.obs].filter(Boolean).join(" · ")}}
function rBag(){const I=$("itens");I.innerHTML="";let t=0;
 M.forEach((m,k)=>{const p=precoM(D,m),l=linhasM(m,k);t+=p;const r=document.createElement("div");r.className="row";
  r.innerHTML="<div><b>"+esc(l.t)+"</b><div class='mut'>"+esc(l.s)+"</div></div><span class='v'>"+esc(R(p))+"</span>";
  const e=document.createElement("button");e.type="button";e.className="x";e.innerHTML="<svg class='ic' viewBox='0 0 24 24' aria-hidden='true'><path d='M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4'/></svg>";e.setAttribute("aria-label","Editar a marmita "+(k+1));e.onclick=()=>editar(k);
  r.append(e,lixo(()=>{M.splice(k,1);if(editI==k){editI=-1;cur=novaM();rAcomp()}else if(editI>k)editI--;atualizar();rBag()},"Tirar a marmita "+(k+1)));I.append(r)});
 Object.entries(beb).forEach(([nm,b])=>{t+=b.q*b.p;const r=document.createElement("div");r.className="row";r.innerHTML="<div><b>"+b.q+"× "+esc(nm)+"</b></div><span class='v'>"+esc(R(b.q*b.p))+"</span>";I.append(r)});
 if(!I.children.length)I.innerHTML="<p class='vazio'>Sua comanda está vazia. Monte a marmita e toque em “Pôr na comanda”.</p>";
 rolar($("tot"),R(t));rolar($("mTot"),R(t));const n=M.length;
 $("mQtd").textContent=n?"Comanda · "+n+(n>1?" marmitas":" marmita"):"Comanda";
 $("mob").classList.toggle("vazia",!n&&!Object.keys(beb).length);
 $("falta").textContent=n?"":"Ponha pelo menos 1 marmita na comanda para fechar o pedido."}
/* comanda no celular: abre como uma folha que sobe */
function verComanda(){const S=$("sac");if(S.classList.contains("aberta"))return fecharComanda();
 const v=document.createElement("div");v.className="veuC";v.id="veuC";v.onclick=fecharComanda;document.body.append(v);S.classList.add("aberta");$("fechaC").focus()}
function fecharComanda(){const S=$("sac");S.classList.remove("aberta");const v=$("veuC");if(v)v.remove()}
ACOES["ver-comanda"]=verComanda;ACOES["fechar-comanda"]=fecharComanda;
ACOES["ir-montar"]=()=>$("montar").scrollIntoView({behavior:calmo()?"auto":"smooth",block:"start"});
const limpo=v=>String(v||"").trim().replace(/\s+/g," "),letras=s=>s.replace(/[^A-Za-zÀ-ÿ]/g,"").length;
const fone=d=>"("+d.slice(0,2)+") "+d.slice(2,d.length-4)+"-"+d.slice(-4);
function numPedido(){const d=agoraReal(),L="ABCDEFGHJKLMNPQRSTUVWXYZ";return horaFuso(d).replace(":","")+"-"+L[Math.floor(Math.random()*L.length)]+Math.floor(Math.random()*10)}

/* ---------- FECHAR PEDIDO: uma pergunta por vez (pagamento → nome → telefone → revisão) ---------- */
const ENT="Retirar no local";
let enviando=false,PEDIDO=null,pagSel="",CLI={nome:"",sobre:"",sec:"",tel:""},PASSOS=[],iP=0;
const totalPed=()=>PEDIDO.marm.reduce((s,m)=>s+precoM(D,m),0)+PEDIDO.bebs.reduce((s,b)=>s+b.q*b.p,0);
/* o banco só recebe as ESCOLHAS: confere cada item no cardápio do dia e calcula o preço sozinho (S3) */
const corpo=(pag,mais)=>{const P=PEDIDO;return {nome:P.c.nome,
 itens:{marmitas:P.marm.map(m=>({nome:m.nome,tam:m.tam,tipo:m.tipo,carnes:m.carnes,adic:m.adic,tira:m.tira,obs:m.obs})),
  bebidas:P.bebs.map(b=>({n:b.n,q:b.q})),cliente:{secretaria:P.c.sec,telefone:P.c.tel}},...mais}};
const msgDe=(np,pag)=>msgPedido(D,{np,dia:HOJE,nome:PEDIDO.c.nome,sec:PEDIDO.c.sec,tel:PEDIDO.c.tel,marmitas:PEDIDO.marm,bebidas:PEDIDO.bebs,ent:ENT,setor:"",pag});
/* pedidos fecham no horário do cardápio: confere de novo na hora de abrir, finalizar e pagar */
const fechado=()=>{if(aberto(D))return false;toast("Pedidos encerrados às "+hh(D.ate));render();return true};
function abrirPedido(){if(enviando||fechado())return;fecharComanda();
 const rasc=cur.tam||cur.tipo||cur.carnes.length;
 if(!M.length){if(!rasc){toast("Monte pelo menos 1 marmita");ACOES["ir-montar"]();return}if(!porNaComanda())return}
 else if(editI>=0){toast("Toque em “Salvar na comanda” para terminar a edição");UI.add.scrollIntoView({block:"center"});return}
 else if(rasc&&!avisou){avisou=true;toast("Você começou outra marmita: ponha na comanda ou toque em Fechar pedido de novo");UI.add.scrollIntoView({block:"center"});return}
 if(M.length>MAXM||M.some(m=>!okM(m))){toast("Confira as marmitas da comanda");return}
 PEDIDO={marm:M.map(m=>({...m,nome:limpo(m.nome),com:comDe(m)})),bebs:Object.entries(beb).map(([n,b])=>({n,q:b.q,p:b.p})),c:{}};
 const os=opcoesPag();if(!os.some(o=>o[0]==pagSel))pagSel=os[0][0];
 PASSOS=(os.length>1?["pag"]:[]).concat(["nome","tel","rev"]);iP=0;mostrarPasso()}
function fechar(){$("fx").classList.add("hid");document.body.style.overflow=""}
/* comanda de papel: usada na revisão (sem número) e na conclusão */
function ticket(P,o){let h="<div class='tk picoteB'><div class='cab'>"+esc(nomeRest(D))+"</div><div class='c'>"+esc(dataDe(HOJE))+" · "+esc(horaFuso(agoraReal()))+"</div>";
 if(o.np)h+="<div class='c lbl'>PEDIDO</div><div class='n'>"+esc(o.np)+"</div><div class='c'>Retire no balcão</div>";
 if(P){h+="<hr>";P.marm.forEach((m,k)=>{const l=linhasM(m,k);h+="<div class='r'><span>"+esc(l.t.toUpperCase())+"</span><span>"+R(precoM(D,m)).replace("R$ ","")+"</span></div>"+(l.s?"<div class='r s'><span>"+esc(l.s)+"</span></div>":"")});
  P.bebs.forEach(b=>{h+="<div class='r'><span>"+b.q+" "+esc(b.n.toUpperCase())+"</span><span>"+R(b.q*b.p).replace("R$ ","")+"</span></div>"});
  h+="<hr><div class='r t'><span>TOTAL</span><span>"+R(totalPed())+"</span></div>"}
 else if(o.total)h+="<hr><div class='r t'><span>TOTAL</span><span>"+R(o.total)+"</span></div>";
 if(o.sit)h+="<div class='r s'><span>"+esc(o.sit)+"</span></div>";
 if(o.stamp)h+="<span class='carimbo stamp "+(o.cor||"")+"'>"+esc(o.stamp)+"</span>";
 return h+"</div>"}
function mostrarPasso(){const B=$("fxC"),k=PASSOS[iP],n=PASSOS.length,liga=(id,fn)=>{const e=$(id);if(e)e.onclick=fn};
 let h="<button class='voltar' id='fxV' type='button'>"+ico("volta")+(iP?"Voltar":"Voltar ao cardápio")+"</button><div class='prog'>Passo "+(iP+1)+" de "+n+"</div>";
 if(k=="pag")h+="<h2 class='perg'>Como você vai pagar?</h2><p class='ajuda'>Total do pedido: <b>"+R(totalPed())+"</b></p><div class='opts um' id='fxP'></div><div id='fxD'></div>";
 if(k=="nome")h+="<h2 class='perg'>Qual o seu nome?</h2><p class='ajuda'>É assim que a cozinha chama você na retirada.</p>"+
  "<label class='rot' for='cNome'>Nome</label><input class='campo' id='cNome' autocomplete='given-name' maxlength='35' placeholder='Primeiro nome'>"+
  "<label class='rot' for='cSobre'>Sobrenome</label><input class='campo' id='cSobre' autocomplete='family-name' maxlength='40' placeholder='Sobrenome'>";
 if(k=="tel")h+="<h2 class='perg'>Qual o seu telefone?</h2><p class='ajuda'>A cozinha avisa por aqui quando a marmita ficar pronta.</p>"+
  "<label class='rot' for='cTel'>Telefone com DDD</label><input class='campo' id='cTel' type='tel' inputmode='tel' autocomplete='tel' maxlength='16' placeholder='(00) 00000-0000'>"+
  "<label class='rot' for='cSec'>Empresa ou setor · opcional</label><input class='campo fina' id='cSec' autocomplete='organization' maxlength='40' placeholder='Ex.: Recepção'>";
 if(k=="rev"){h+="<h2 class='perg'>Confira a comanda</h2><p class='ajuda'>Se estiver tudo certo, é só confirmar.</p>"+ticket(PEDIDO,{})+
  "<div class='quem'><div><span>Nome</span><b>"+esc(PEDIDO.c.nome)+"</b></div>"+(PEDIDO.c.sec?"<div><span>Empresa ou setor</span><b>"+esc(PEDIDO.c.sec)+"</b></div>":"")+"<div><span>Telefone</span><b>"+esc(PEDIDO.c.tel)+"</b></div><div><span>Pagamento</span><b>"+esc(nomePag())+"</b></div><div><span>Retirada</span><b>No balcão</b></div></div>"+
  (taxaCanc(D)?"<p class='mut' style='margin-top:12px'>"+esc(txtCanc(D))+"</p>":"")}
 h+="<p id='fxE' class='erroTx' role='alert'></p><div class='rodape'><button class='btn w' id='fxOk' type='button'>"+(k=="rev"?(online()?"Ir para o pagamento":"Confirmar pedido"):"Continuar")+"</button>"+
  (k=="tel"||k=="nome"?"<p class='priv'>Seus dados servem só para este pedido. <a href='privacidade.html' target='_blank' rel='noopener'>Privacidade</a></p>":"")+"</div>";
 B.innerHTML=h;$("fx").classList.remove("hid");document.body.style.overflow="hidden";$("fx").scrollTop=0;
 liga("fxV",()=>{if(enviando)return;if(iP){iP--;mostrarPasso()}else fechar()});
 if(k=="pag"){const os=opcoesPag(),des=()=>{const G=$("fxP");G.innerHTML="";os.forEach(([v,t,s])=>G.append(opt(t,s,pagSel==v,()=>{pagSel=v;des()})));
   $("fxD").innerHTML=online()?"<div class='pix on'>Você paga agora, com segurança, pelo Mercado Pago. O pedido só é registrado depois que o pagamento for confirmado.</div>":"<div class='pix on'>O pedido é registrado agora e você paga quando retirar.</div>"};des();
  liga("fxOk",()=>{iP++;mostrarPasso()})}
 if(k=="nome"){$("cNome").value=CLI.nome;$("cSobre").value=CLI.sobre;liga("fxOk",passoNome);enter(["cNome","cSobre"],passoNome);$("cNome").focus()}
 if(k=="tel"){$("cTel").value=CLI.tel;$("cSec").value=CLI.sec;$("cTel").onblur=()=>{const d=$("cTel").value.replace(/\D/g,"");if(d.length==10||d.length==11)$("cTel").value=fone(d)};liga("fxOk",passoTel);enter(["cTel","cSec"],passoTel);$("cTel").focus()}
 if(k=="rev")liga("fxOk",finalizar)}
function enter(ids,fn){ids.forEach(i=>$(i).onkeydown=e=>{if(e.key=="Enter"){e.preventDefault();fn()}});ids.forEach(i=>$(i).oninput=()=>$(i).classList.remove("ruim"))}
function erroCampo(id,msg){$(id).classList.add("ruim");$("fxE").textContent=msg;$(id).focus();return false}
function passoNome(){CLI.nome=limpo($("cNome").value);CLI.sobre=limpo($("cSobre").value);
 if(letras(CLI.nome)<2)return erroCampo("cNome","Coloque o seu nome.");
 if(letras(CLI.sobre)<2)return erroCampo("cSobre","Coloque o seu sobrenome.");
 iP++;mostrarPasso()}
function passoTel(){const d=$("cTel").value.replace(/\D/g,"");CLI.sec=limpo($("cSec").value);CLI.tel=$("cTel").value;
 if(d.length<10||d.length>11)return erroCampo("cTel","Coloque o telefone com DDD, só números (10 ou 11 dígitos).");
 CLI.tel=fone(d);PEDIDO.c={nome:CLI.nome+" "+CLI.sobre,sec:CLI.sec,tel:CLI.tel};iP++;mostrarPasso()}
const nomePag=()=>(opcoesPag().find(o=>o[0]==pagSel)||[,pagSel])[1];
/* conclusão: a comanda impressa sobre a mesa verde; o carrinho é zerado para o próximo pedido */
function concluir(fim){const B=$("pgBox"),P=PEDIDO,st=fim.previa?["Teste",""]:fim.salvo?["Recebido",""]:["Não registrado","ruim"];
 let h=ticket(P,{np:fim.np,sit:fim.previa?"Modo prévia: não foi enviado":"Pagar na retirada",stamp:st[0],cor:st[1]})+
  "<h2>"+(fim.previa?"Pedido de teste":fim.salvo?"Pedido registrado":"O pedido não entrou no sistema")+"</h2>"+
  "<p>"+(fim.previa?"Modo prévia: este pedido não foi enviado a ninguém.":fim.salvo?"Guarde o número "+esc(fim.np)+" para retirar.":"Não consegui registrar agora."+(D.w?" Mande pelo WhatsApp para o pedido valer.":" Avise o restaurante para o pedido valer."))+"</p>"+
  "<div class='acoes'>"+(D.w?"<button class='btn w' id='fxW'>"+ico("zap")+"Mandar no WhatsApp</button>":"")+"<button class='btn o w' id='fxPr'>Salvar comprovante</button><button class='btn o w' id='fxN'>Fazer outro pedido</button></div>";
 B.innerHTML=h;B.classList.remove("hid");fechar();M=[];cur=novaM();editI=-1;beb={};render();$("cliGrid").classList.add("hid");$("mob").classList.add("hid");$("info").classList.add("hid");$("hero").classList.add("hid");scrollTo(0,$("pgBox").offsetTop-10);
 const liga=(id,fn)=>{const e=$(id);if(e)e.onclick=fn};
 liga("fxW",()=>{location.href="https://wa.me/"+encodeURIComponent(D.w)+"?text="+encodeURIComponent(fim.msg)});
 liga("fxN",()=>{B.classList.add("hid");$("info").classList.remove("hid");$("hero").classList.remove("hid");render();scrollTo(0,0)});
 liga("fxPr",()=>comprovante(fim.np,totalPed(),nomePag(),fim.previa?"Modo prévia (não enviado)":fim.salvo?"Pagar na retirada":"Não registrado no sistema",P))}
async function finalizar(){if(enviando)return;if(!aberto(D)){fechar();fechado();return}
 if(online()){if(!db){$("fxE").textContent="Sem conexão. Tente de novo.";return}return pagarOnline()}
 enviando=true;$("fxOk").disabled=true;$("fxOk").textContent="Registrando o pedido…";$("fxE").textContent="";let np=numPedido(),salvo=false;
 if(db){try{const {data,error}=await comPrazo(db.rpc("criar_pedido",{p:corpo(pagSel)}),20000);if(error)throw error;
   const row=Array.isArray(data)?data[0]:data;if(row&&row.numero){np=String(row.numero).padStart(4,"0");salvo=true}}
  catch(e){console.warn(e);const rec=e&&!e.prazo&&/inválid|indisponível|encerrad|Escolha|Limite|Sem cardápio|só aceita|repetido|demais|desligado/i.test(e.message||"");
   if(rec){enviando=false;$("fxOk").disabled=false;$("fxOk").textContent="Confirmar pedido";$("fxE").textContent=e.message;return}
   if(e&&e.prazo){enviando=false;$("fxOk").disabled=false;$("fxOk").textContent="Confirmar pedido";$("fxE").textContent="Demorou demais para responder. O pedido pode ter sido registrado: confira com o restaurante antes de enviar de novo.";return}}}
 enviando=false;concluir({np,salvo,previa:PREVIA,msg:msgDe(np,nomePag())})}
/* ---------- ENVIO COM PRAZO e COMPROVANTE ---------- */
function comPrazo(prom,ms){let t;return Promise.race([prom,new Promise((_,rej)=>{t=setTimeout(()=>{const e=new Error("prazo");e.prazo=true;rej(e)},ms)})]).finally(()=>clearTimeout(t))}
/* abre uma página só com o comprovante e chama a impressão (dá para "Salvar como PDF") */
function comprovante(np,total,pag,situacao,P){const nm=nomeRest(D),agora=agoraReal();
 const quando=new Intl.DateTimeFormat("pt-BR",{timeZone:FUSO,dateStyle:"short",timeStyle:"short"}).format(agora);
 let itens="";if(P){P.marm.forEach((m,k)=>{itens+="<tr><td>Marmita "+(k+1)+(m.nome?" · "+esc(m.nome):"")+" ("+(m.tam=="P"?"pequena":"grande")+" "+esc(m.tipo)+")<br><small>"+esc(m.carnes.join(" + ")||"Sem carne")+" · "+esc(m.com.join(", "))+"</small></td><td>"+R(precoM(D,m))+"</td></tr>"});
  P.bebs.forEach(b=>{itens+="<tr><td>"+esc(b.q)+"× "+esc(b.n)+"</td><td>"+R(b.q*b.p)+"</td></tr>"})}
 const h="<!doctype html><html lang='pt-BR'><head><meta charset='utf-8'><title>Comprovante Nº "+esc(np)+"</title><style>body{font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;max-width:420px;margin:24px auto;padding:0 16px;color:#10271D}h1{font:800 18px system-ui,sans-serif;margin:0}table{width:100%;border-collapse:collapse;margin:12px 0}td{padding:6px 0;border-bottom:1px dashed #ccc;vertical-align:top}td+td{text-align:right;white-space:nowrap}.t{font-weight:700;font-size:16px}small{color:#5B6660}footer{margin-top:18px;color:#5B6660;font-size:12px}</style></head><body>"+
  "<h1>"+esc(nm)+"</h1><p>Comprovante do pedido <b>Nº "+esc(np)+"</b><br>"+esc(quando)+"</p>"+(itens?"<table>"+itens+"</table>":"")+
  "<p class='t'>Total: "+R(total||0)+"</p><p>Pagamento: "+esc(pag||"")+"<br>Situação: "+esc(situacao||"")+"</p><footer>Feito com Lotuzz</footer></body></html>";
 const w=window.open("","_blank");if(!w){toast("Libere as janelas (pop-up) para salvar o comprovante");return}
 w.document.open();w.document.write(h);w.document.close();w.focus();setTimeout(()=>w.print(),300)}
/* ---------- PAGAMENTO ONLINE (Mercado Pago) ---------- */
let PG={ativo:false};
const txtOnline=()=>[PG.pix&&"Pix",PG.cartao&&"cartão"].filter(Boolean).join(" ou ");
const online=()=>pagSel=="online";
const RET="Pagar na retirada";
/* Duas formas: online (só registra depois de pago) ou na retirada (registra na hora) */
function opcoesPag(){const o=[];if(PG.ativo)o.push(["online","Pagar online agora",txtOnline()+", pelo Mercado Pago"]);
 if(!PG.ativo||PG.entrega!==false)o.push([RET,"Pagar na retirada","Pix, cartão ou dinheiro quando buscar a marmita"]);return o}
const mem={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
async function linkPagamento(numero,token){const {data,error}=await db.functions.invoke("pagamento",{body:{acao:"criar",numero,token,volta:location.href}});
 if(error||!data||(!data.link&&data.status!="aprovado"))throw error||new Error(data&&data.erro||"sem link");return data}
async function pagarOnline(){enviando=true;$("fxOk").disabled=true;$("fxOk").textContent="Preparando o pagamento…";
 try{const {data,error}=await comPrazo(db.rpc("criar_pedido",{p:corpo("online",{online:true})}),20000);
  if(error)throw error;const row=Array.isArray(data)?data[0]:data;if(!row||!row.token)throw new Error("Rode o banco-lotuzz.sql");
  mem.set(chave("pg_")+row.numero,msgDe(String(row.numero).padStart(4,"0"),"PAGO PELO SITE ✅"));
  const r=await comPrazo(linkPagamento(row.numero,row.token),20000);
  location.href=r.link||(location.pathname+"?pedido="+encodeURIComponent(row.numero)+"&t="+encodeURIComponent(row.token))}
 catch(e){console.warn(e);enviando=false;$("fxOk").disabled=false;$("fxOk").textContent="Ir para o pagamento";
  $("fxE").textContent=e&&e.prazo?"Demorou demais. Confira sua internet e tente de novo.":"O pagamento online não abriu. Tente de novo ou escolha outra forma de pagamento."}}
/* O cliente volta do Mercado Pago com ?pedido=N&t=senha: mostra se pagou */
let tVer=null,nVer=0;
function voltouDoPagamento(){const q=new URLSearchParams(location.search),n=q.get("pedido"),t=q.get("t");if(!n||!/^\d+$/.test(n)||!t||!db)return;
 $("cliGrid").classList.add("hid");$("mob").classList.add("hid");$("info").classList.add("hid");$("hero").classList.add("hid");
 caixaPg(n,"pendente","Conferindo o pagamento…");scrollTo(0,0);verificar(n,t)}
async function verificar(n,t){clearTimeout(tVer);
 try{const {data,error}=await db.functions.invoke("pagamento",{body:{acao:"verificar",numero:+n,token:t}});if(error)throw error;
  caixaPg(n,data.status,null,t,data.total);
  if(data.status=="pendente"&&++nVer<40)tVer=setTimeout(()=>verificar(n,t),5000)}
 catch(e){console.warn(e);caixaPg(n,"erro",null,t)}}
function caixaPg(n,st,txt,t,total){const B=$("pgBox"),np=String(n).padStart(4,"0");B.classList.remove("hid");
 const msg=mem.get(chave("pg_")+n)||("*PEDIDO Nº "+np+"*\n"+"💳 PAGO PELO SITE ✅"+(total?"\nTotal: "+R(total):""));
 const tk=(stamp,cor,sit)=>ticket(null,{np,total,sit,stamp,cor});
 let h="";
 if(st=="aprovado")h=tk("Pago","","Pago pelo site")+"<h2>Pagamento aprovado</h2><p>Pedido "+np+" confirmado."+(D.w?" Agora é só avisar o restaurante no WhatsApp.":"")+"</p>"+(taxaCanc(D)?"<p>"+esc(txtCanc(D))+"</p>":"")+"<div class='acoes'>"+(D.w?"<button class='btn w' id='pgW'>"+ico("zap")+"Mandar no WhatsApp</button>":"")+"<button class='btn o w' id='pgPr'>Salvar comprovante</button><button class='btn o w' id='pgN'>Fazer outro pedido</button></div>";
 else if(st=="recusado")h=tk("Recusado","ruim","Pagamento não aprovado")+"<h2>Pagamento não aprovado</h2><p>O pedido "+np+" ainda não foi pago. Tente de novo com outra forma de pagamento.</p><div class='acoes'><button class='btn w' id='pgR'>Tentar pagar de novo</button><button class='btn o w' id='pgN'>Voltar ao cardápio</button></div>";
 else if(st=="erro")h=tk("Conferir","esp","")+"<h2>Não consegui conferir agora</h2><p>Pedido "+np+". Verifique a internet e toque em conferir.</p><div class='acoes'><button class='btn w' id='pgC'>Conferir de novo</button><button class='btn o w' id='pgN'>Voltar ao cardápio</button></div>";
 else h=tk("Aguardando","esp","")+"<h2>"+esc(txt||"Aguardando o pagamento")+"</h2><p>Pedido "+np+". Se você pagou com Pix, a confirmação chega em alguns segundos. Esta tela atualiza sozinha.</p>"+(txt?"":"<div class='acoes'><button class='btn w' id='pgC'>Já paguei, conferir</button><button class='btn o w' id='pgR'>Abrir o pagamento de novo</button><button class='btn o w' id='pgN'>Voltar ao cardápio</button></div>");
 B.innerHTML=h;
 const on=(id,fn)=>{const e=$(id);if(e)e.onclick=fn};
 on("pgW",()=>{location.href="https://wa.me/"+encodeURIComponent(D.w)+"?text="+encodeURIComponent(msg)});
 on("pgN",()=>{location.href=location.pathname});
 on("pgPr",()=>comprovante(np,total,"Online","Pago (aprovado)",null));
 on("pgC",()=>{nVer=0;caixaPg(n,"pendente","Conferindo o pagamento…");verificar(n,t)});
 on("pgR",async()=>{try{const r=await linkPagamento(+n,t);if(r.link)location.href=r.link;else verificar(n,t)}catch(e){toast("Não consegui abrir o pagamento")}})}
ACOES["fechar-pedido"]=abrirPedido;
document.addEventListener("keydown",e=>{if(e.key!="Escape")return;if(!$("fx").classList.contains("hid")&&!enviando)fechar();else fecharComanda()});
addEventListener("resize",()=>{UI.tam&&UI.tam.marcar(cur.tam);UI.tipo&&UI.tipo.marcar(cur.tipo)});
async function carregar(){
 await acertarRelogio();setInterval(acertarRelogio,600000);
 const MODO=modoDoSite(CONFIG_OK,LIB_OK);
 if(MODO=="previa"){PREVIA=true;$("previa").classList.remove("hid");D=cardapioExemplo(D);aplicarRestaurante(D);eraAberto=aberto(D);render();return}
 if(MODO=="erro"){$("closedW").textContent="Não consegui carregar o sistema de pedidos. Verifique a internet e recarregue a página.";$("closedW").classList.remove("hid");$("cliGrid").classList.add("hid");$("mob").classList.add("hid");return}
 $("st").textContent="Carregando…";
 try{const {data,error}=await db.from("cardapio").select("dados").eq("id",1).maybeSingle();if(error)throw error;
  if(data&&data.dados&&data.dados.sem)D=data.dados;else{D=clone(BASE);Object.keys(D.sem).forEach(k=>D.sem[k]={carnes:[],acomp:[]})}}
 catch(e){console.warn("Cardápio offline",e)}
 try{const r=await db.rpc("pagamento_publico");if(!r.error&&r.data)PG=r.data}catch(e){}
 aplicarRestaurante(D);eraAberto=aberto(D);render();voltouDoPagamento()}
/* se o horário passar com a página aberta, bloqueia o pedido sozinho */
let eraAberto=aberto(D);setInterval(()=>{if(new URLSearchParams(location.search).get("pedido"))return;const a=aberto(D);if(a!=eraAberto){eraAberto=a;if(!a&&!$("fx").classList.contains("hid"))fechar();render()}},20000);
carregar();
