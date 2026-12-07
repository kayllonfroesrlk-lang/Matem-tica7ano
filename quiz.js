let qList=[],qIdx=0,qScore=0,qStreak=0,qBestStreak=0,qWrongTopics=[],qPoints=+(localStorage.getItem("m7_qpts")||0),qFromChat=false,qCurrentTheme="Matemática 7º Ano";
window._savedQuizzes=[];

function updateQuizHeader(){
  const el=document.getElementById("quizStatsPill");
  if(el) el.textContent=`🔥 Sequência: ${qStreak} | ⭐ Pontos: ${qPoints}`;
}
function rand(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function buildOpts(correct,pool){
  const set=[String(correct)];
  for(const w of pool){const s=String(w);if(!set.includes(s))set.push(s);if(set.length===4)break}
  let n=1;while(set.length<4){const alt=typeof correct==="number"?String(correct+n):`${correct} (${n})`;if(!set.includes(alt))set.push(alt);n++}
  for(let i=set.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[set[i],set[j]]=[set[j],set[i]]}
  return {opts:set,ans:set.indexOf(String(correct))};
}
function genQuestion(topic){
  const topics=["inteiros","mmc_mdc","fracoes","equacao","geometria","proporcao"],t=topic==="misto"?topics[rand(0,topics.length-1)]:topic;
  if(t==="inteiros"){
    if(rand(0,1)===0){const a=rand(4,15),b=rand(2,14),res=-a+b;return {tag:"Números Inteiros",q:`Quanto é (−${a}) + (+${b})?`,hint:"Pense em dinheiro: − é dívida e + é dinheiro que você tem.",...buildOpts(res,[res+2,res-2,-(a+b),a+b]),exp:`Passo 1: −${a} é dívida e +${b} é o que pagou.\nPasso 2: Subtraia (${Math.max(a,b)} − ${Math.min(a,b)} = ${Math.abs(res)}) e mantenha o sinal do maior.\nResultado: ${res}.`}}
    const a=rand(2,8),b=rand(2,7),neg=rand(0,1),res=neg?-a*b:a*b;
    return {tag:"Números Inteiros",q:`Qual o resultado de (−${a}) × (${neg?"+":"−"}${b})?`,hint:"Sinais iguais dão + e sinais diferentes dão −.",...buildOpts(res,[-res,a+b,-(a+b),res+a]),exp:`Passo 1: ${a} × ${b} = ${a*b}.\nPasso 2: Sinais ${neg?"diferentes dão −":"iguais dão +"}.\nResultado: ${res}.`};
  }
  if(t==="mmc_mdc"){
    const pairs=[[4,6,12,2],[6,8,24,2],[8,12,24,4],[12,18,36,6],[9,15,45,3],[10,15,30,5]],[a,b,mmc,mdc]=pairs[rand(0,pairs.length-1)];
    if(rand(0,1)===0){const mA=[],mB=[];for(let i=a;i<=mmc;i+=a)mA.push(i);for(let i=b;i<=mmc;i+=b)mB.push(i);return {tag:"MMC e MDC",q:`Qual é o MMC(${a}, ${b})?`,hint:`Liste os múltiplos de ${a} e ${b} e ache o menor (>0) em comum.`,...buildOpts(mmc,[mdc,a*b,mmc+a,Math.max(a,b)]),exp:`Passo 1: Múltiplos de ${a}: ${mA.join(", ")}... | De ${b}: ${mB.join(", ")}...\nPasso 2: O menor em comum é ${mmc}.`}}
    const divs=n=>{const r=[];for(let i=1;i<=n;i++)if(n%i===0)r.push(i);return r};
    return {tag:"MMC e MDC",q:`Qual é o MDC(${a}, ${b})?`,hint:`Ache os divisores exatos de ${a} e ${b} e veja o maior em comum.`,...buildOpts(mdc,[mmc,1,mdc+1,Math.min(a,b)]),exp:`Passo 1: Divisores de ${a}: ${divs(a).join(", ")} | De ${b}: ${divs(b).join(", ")}\nPasso 2: O maior em comum é ${mdc}.`};
  }
  if(t==="fracoes"){
    const bank=[{q:"Quanto é 1/2 + 1/4?",c:"3/4",p:["2/6","1/3","2/4"],h:"Troque 1/2 por 2/4.",e:"Passo 1: 1/2 = 2/4.\nPasso 2: 2/4 + 1/4 = 3/4."},{q:"Quanto é 2/3 + 1/6?",c:"5/6",p:["3/9","3/6","1/2"],h:"Iguale o denominador para 6.",e:"Passo 1: 2/3 = 4/6.\nPasso 2: 4/6 + 1/6 = 5/6."},{q:"Qual é a forma decimal de 3/4?",c:"0,75",p:["0,34","0,5","0,25"],h:"Divida 3 por 4.",e:"Passo 1: Fração é divisão.\nPasso 2: 3 ÷ 4 = 0,75."},{q:"Quanto é 2/5 × 3/4 (simplificado)?",c:"3/10",p:["5/9","6/9","2/3"],h:"Multiplique cima × cima e baixo × baixo.",e:"Passo 1: 6/20.\nPasso 2: Simplificando por 2 → 3/10."}];
    const it=bank[rand(0,bank.length-1)];return {tag:"Frações e Racionais",q:it.q,hint:it.h,...buildOpts(it.c,it.p),exp:it.e};
  }
  if(t==="equacao"){const x=rand(2,9),a=rand(2,5),b=rand(1,9),d=a*x+b;return {tag:"Equação do 1º Grau",q:`Qual o valor de x em ${a}x + ${b} = ${d}?`,hint:`Passe o +${b} como −${b} e divida por ${a}.`,...buildOpts(x,[x+1,x-1,d-b,x+2]),exp:`Passo 1: ${a}x = ${d} − ${b} → ${a}x = ${d-b}.\nPasso 2: x = ${d-b} ÷ ${a} → x = ${x}.`}}
  if(t==="geometria"){
    if(rand(0,1)===0){const a1=rand(30,70),a2=rand(35,75),a3=180-a1-a2;return {tag:"Geometria",q:`Um triângulo tem ângulos de ${a1}° e ${a2}°. Quanto mede o 3º ângulo?`,hint:"A soma dos 3 ângulos é 180°.",...buildOpts(`${a3}°`,[`${90-a1}°`,`${a1+a2}°`,`${a3+10}°`,`${a3-10}°`]),exp:`Passo 1: ${a1}° + ${a2}° = ${a1+a2}°.\nPasso 2: 180° − ${a1+a2}° = ${a3}°.`}}
    const c=rand(3,6),l=rand(2,5),h=rand(2,4),vol=c*l*h;return {tag:"Grandezas e Medidas",q:`Volume de uma caixa de ${c} cm × ${l} cm × ${h} cm?`,hint:"Multiplique as 3 medidas.",...buildOpts(`${vol} cm³`,[`${c+l+h} cm³`,`${c*l} cm³`,`${vol+4} cm³`,`${vol*2} cm³`]),exp:`Passo 1: ${c} × ${l} = ${c*l}.\nPasso 2: ${c*l} × ${h} = ${vol} cm³.`};
  }
  const pct=[10,15,20,25][rand(0,3)],val=[80,120,200,300][rand(0,3)],res=(pct*val)/100;
  return {tag:"Porcentagem",q:`Quanto é ${pct}% de R$ ${val}?`,hint:`(${pct} × ${val}) ÷ 100.`,...buildOpts(`R$ ${res}`,[`R$ ${res+10}`,`R$ ${val-res}`,`R$ ${pct}`,`R$ ${res*2}`]),exp:`Passo 1: ${pct} × ${val} = ${pct*val}.\nPasso 2: ${pct*val} ÷ 100 = R$ ${res}.`};
}
function cleanTopicLabel(txt){return txt.replace(/^[^\wÀ-ÿ]+/,"").trim()}
function startOfflineQuiz(){const sel=document.getElementById("quizTopic");qFromChat=false;qCurrentTheme=cleanTopicLabel(sel.selectedOptions[0].textContent);document.getElementById("quizSub").textContent="Responda, veja o passo a passo e salve por tema.";qList=[];for(let i=0;i<5;i++)qList.push(genQuestion(sel.value));launchQuiz()}
async function startAiQuiz(){
  const topicTxt=cleanTopicLabel(document.getElementById("quizTopic").selectedOptions[0].textContent),book=document.getElementById("bookUrl").value.trim(),title=document.getElementById("bookTitle").value.trim();
  const useUrl=document.getElementById("useBookUrl").checked&&/^https?:\/\/.+/i.test(book),btn=document.getElementById("aiQuizBtn"),msg=document.getElementById("quizGenMsg");
  btn.disabled=true;btn.textContent="⏳ Gerando...";msg.textContent="Criando 5 questões personalizadas do livro...";
  const prompt=`Crie exatamente 5 questões inéditas de múltipla escolha de Matemática do 7º ano sobre: ${topicTxt}. ${useUrl?`Livro base (${title}): ${book}.`:""} Responda SOMENTE um JSON válido: [{"tag":"Assunto","q":"Enunciado sem LaTeX","hint":"Dica curta","opts":["A","B","C","D"],"ans":0,"exp":"Passo 1: ...\\nPasso 2: ... Explicação clara sem LaTeX"}]`;
  try{
    let res=await callBackendAI({contents:[{role:"user",parts:[{text:prompt}]}],useUrlContext:useUrl});
    if(!res.ok&&useUrl) res=await callBackendAI({contents:[{role:"user",parts:[{text:prompt}]}],useUrlContext:false});
    if(!res.ok) throw new Error(res.data?.error||"Erro na IA");
    let raw=(res.data.text||"").replace(/^```json\s*/i,"").replace(/```$/,"").trim();
    const arr=JSON.parse(raw);if(!Array.isArray(arr)||!arr.length) throw new Error("Formato inválido");
    qFromChat=true;qCurrentTheme=arr[0]?.tag||topicTxt;document.getElementById("quizSub").textContent=`🤖 Quiz do livro sobre: ${qCurrentTheme}`;
    qList=arr.slice(0,5);msg.textContent="";launchQuiz();
  }catch(e){msg.textContent="⚠️ Não foi possível gerar com IA ("+e.message+"). Tente o Quiz Rápido!"}finally{btn.disabled=false;btn.textContent="🤖 Gerar Quiz do Livro com IA"}
}
function replayCurrentOrNew(){if(qFromChat){launchQuiz()}else{startOfflineQuiz()}}
function launchQuiz(){
  qIdx=0;qScore=0;qWrongTopics=[];document.getElementById("quizSetup").classList.add("hidden");document.getElementById("quizEnd").classList.add("hidden");
  document.getElementById("quizPlay").classList.remove("hidden");document.getElementById("quizSaveBar").classList.remove("hidden");
  document.getElementById("quizSaveTheme").value=qCurrentTheme||"Matemática 7º Ano";document.getElementById("quizSaveMsg").textContent="";renderQuizQ();
}
function resetQuizSetup(){document.getElementById("quizPlay").classList.add("hidden");document.getElementById("quizEnd").classList.add("hidden");document.getElementById("quizSaveBar").classList.add("hidden");document.getElementById("quizSetup").classList.remove("hidden");loadSavedQuizzes()}
function renderQuizQ(){
  const item=qList[qIdx],letters=["A","B","C","D"];
  document.getElementById("qCounter").textContent=`Questão ${qIdx+1} de ${qList.length}`;document.getElementById("qTopicTag").textContent=item.tag||"7º Ano";
  document.getElementById("qBar").style.width=`${((qIdx+1)/qList.length)*100}%`;document.getElementById("qText").textContent=item.q;
  document.getElementById("qHint").style.display="none";document.getElementById("qHint").textContent="💡 Dica: "+item.hint;
  const exp=document.getElementById("qExp");exp.style.display="none";exp.classList.remove("wrong");
  document.getElementById("qHintBtn").classList.remove("hidden");document.getElementById("qAskBtn").classList.add("hidden");document.getElementById("qNextBtn").classList.add("hidden");
  const box=document.getElementById("qOpts");box.innerHTML="";
  item.opts.forEach((opt,i)=>{const b=document.createElement("button");b.type="button";b.className="q-opt";b.innerHTML=`<span class="q-letter">${letters[i]}</span><span>${escHtml(opt)}</span><span class="q-tag-res"></span>`;b.onclick=()=>answerQuiz(i,b);box.appendChild(b)});
}
function showQuizHint(){document.getElementById("qHint").style.display="block";document.getElementById("qHintBtn").classList.add("hidden")}
function answerQuiz(choice,btn){
  const item=qList[qIdx],letters=["A","B","C","D"],btns=[...document.querySelectorAll("#qOpts .q-opt")];btns.forEach(b=>b.disabled=true);
  const ok=choice===item.ans,correctBtn=btns[item.ans],exp=document.getElementById("qExp"),stepsHtml=escHtml(item.exp).replace(/\n/g,"<br>");
  if(ok){
    btn.classList.add("ok");btn.querySelector(".q-tag-res").textContent="✅ Certa";qScore++;qStreak++;qPoints+=10;if(qStreak>qBestStreak)qBestStreak=qStreak;localStorage.setItem("m7_qpts",qPoints);
    exp.classList.remove("wrong");exp.innerHTML=`<strong>✅ Muito bem! Resposta correta: (${letters[item.ans]}) ${escHtml(item.opts[item.ans])}</strong><div style="margin-top:6px"><strong>📝 Como se resolve:</strong><br>${stepsHtml}</div>`;
  }else{
    btn.classList.add("bad");btn.querySelector(".q-tag-res").textContent="❌ Sua escolha";
    if(correctBtn){correctBtn.classList.add("ok");correctBtn.querySelector(".q-tag-res").textContent="✅ Correta"}
    qStreak=0;if(item.tag&&!qWrongTopics.includes(item.tag))qWrongTopics.push(item.tag);
    exp.classList.add("wrong");exp.innerHTML=`<strong>❌ Você marcou (${letters[choice]}) ${escHtml(item.opts[choice])}, mas não está correta.</strong><div class="q-ans-box">✅ Resposta correta: (${letters[item.ans]}) ${escHtml(item.opts[item.ans])}</div><div><strong>📝 Como resolver essa questão:</strong><br>${stepsHtml}</div>`;
  }
  updateQuizHeader();exp.style.display="block";document.getElementById("qHintBtn").classList.add("hidden");document.getElementById("qAskBtn").classList.remove("hidden");
  const nxt=document.getElementById("qNextBtn");nxt.textContent=qIdx+1<qList.length?"Próxima Questão →":"Ver Resultado Final 🏆";nxt.classList.remove("hidden");
}
function askQuizInChat(){const item=qList[qIdx];askTopic(`Estava fazendo um quiz e fiquei com dúvida nessa questão:\n"${item.q}"\nA resposta certa é "${item.opts[item.ans]}". Pode me explicar bem devagar como faz?`)}
function nextQuizQuestion(){
  qIdx++;if(qIdx<qList.length)return renderQuizQ();
  document.getElementById("quizPlay").classList.add("hidden");document.getElementById("quizEnd").classList.remove("hidden");
  const pct=Math.round((qScore/qList.length)*100);
  document.getElementById("qEndScore").textContent=`${qScore}/${qList.length}`;document.getElementById("qEndPct").textContent=`${pct}%`;document.getElementById("qEndBest").textContent=qBestStreak;
  const rev=qWrongTopics.length?`Assuntos para revisar: <strong>${escHtml(qWrongTopics.join(", "))}</strong>. Salve esse quiz para praticar depois!`:"Você acertou tudo! Excelente domínio! 🏆";
  const endFb=document.getElementById("qEndFeedback");endFb.classList.remove("wrong");endFb.innerHTML=`<strong>Diagnóstico do seu aprendizado:</strong><br>${rev}`;
  saveMsgToSupabase("bot",`🎯 Quiz (${qCurrentTheme}): ${qScore}/${qList.length} acertos (${pct}%).`,document.getElementById("bookUrl").value.trim(),null,"quiz_"+Date.now());
}

// SALVAR, FILTRAR E REJOGAR QUIZZES POR TEMA
async function saveCurrentQuiz(){
  if(!sb) return notify("Conecte o Supabase primeiro!");if(!qList.length) return;
  const tema=document.getElementById("quizSaveTheme").value.trim()||qCurrentTheme||"Geral",titulo=`${tema} (${qList.length} questões)`;
  const btn=document.getElementById("quizSaveBtn"),msg=document.getElementById("quizSaveMsg");btn.disabled=true;msg.style.color="var(--cyan)";msg.textContent="⏳ Salvando...";
  const {error}=await sb.from("quizzes_salvos").insert([{tema,titulo,questoes:qList}]);btn.disabled=false;
  if(error){msg.style.color="var(--red)";msg.textContent="Erro: "+error.message;return}
  msg.style.color="var(--grn)";msg.textContent=`✔ Quiz salvo em "${tema}"!`;notify(`Quiz salvo em "${tema}"!`);loadSavedQuizzes();
}
async function loadSavedQuizzes(){
  const list=document.getElementById("savedQuizzesList"),sel=document.getElementById("quizThemeFilter");
  if(!sb){list.innerHTML=`<p class="help">⚪ Supabase não conectado.</p>`;return}
  const {data,error}=await sb.from("quizzes_salvos").select("*").order("id",{ascending:false}).limit(60);
  if(error){list.innerHTML=`<p class="help">⚠️ Crie a tabela <code>quizzes_salvos</code> no Supabase.</p>`;return}
  window._savedQuizzes=data||[];const prev=sel.value,temas=[...new Set(window._savedQuizzes.map(q=>q.tema))];
  sel.innerHTML=`<option value="">Todos os assuntos / temas (${window._savedQuizzes.length})</option>`;
  temas.forEach(t=>{const o=document.createElement("option");o.value=t;o.textContent=`🏷️ ${t}`;sel.appendChild(o)});
  if(temas.includes(prev)) sel.value=prev;renderSavedQuizzes();
}
function renderSavedQuizzes(){
  const list=document.getElementById("savedQuizzesList"),filter=document.getElementById("quizThemeFilter").value;
  const items=(window._savedQuizzes||[]).filter(q=>!filter||q.tema===filter);list.innerHTML="";
  if(!items.length){list.innerHTML=`<p class="help">Nenhum quiz salvo nesse tema ainda.</p>`;return}
  items.forEach(qz=>{const div=document.createElement("div");div.className="hist-item";div.innerHTML=`<div class="hist-meta"><span class="pill" style="margin:0 6px 0 0">🏷️ ${escHtml(qz.tema)}</span> ${new Date(qz.created_at).toLocaleString("pt-BR")}</div><div class="hist-txt">${escHtml(qz.titulo)}</div><div class="row"><button type="button" class="btn btn-pri btn-sm" onclick="playSavedQuiz(${qz.id})">▶ Jogar Quiz</button><button type="button" class="btn btn-red btn-sm" style="flex:0 0 auto" onclick="deleteSavedQuiz(${qz.id})">🗑️</button></div>`;list.appendChild(div)});
}
function playSavedQuiz(id){const qz=(window._savedQuizzes||[]).find(x=>x.id===id);if(!qz||!Array.isArray(qz.questoes)||!qz.questoes.length)return notify("Quiz inválido.");qList=qz.questoes;qFromChat=true;qCurrentTheme=qz.tema;document.getElementById("quizSub").textContent=`📂 Quiz salvo • Assunto: ${qz.tema}`;launchQuiz();notify(`Jogando: ${qz.tema}`)}
async function deleteSavedQuiz(id){if(!sb||!confirm("Apagar esse quiz?"))return;await sb.from("quizzes_salvos").delete().eq("id",id);notify("Quiz apagado.");loadSavedQuizzes()}

// CALCULADORAS
const fmt=n=>Number.isInteger(n)?String(n):String(Number(n.toFixed(4)));
function calcMM(){const a=Math.abs(parseInt(mmA.value,10)),b=Math.abs(parseInt(mmB.value,10));mmOut.style.display="block";if(!a||!b)return mmOut.innerHTML="Digite dois inteiros positivos.";let x=a,y=b;while(y){[x,y]=[y,x%y]}mmOut.innerHTML=`<strong>MDC(${a}, ${b}) = ${x}</strong><br><strong>MMC(${a}, ${b}) = ${(a*b)/x}</strong>`}
function calcEq(){const a=+eqA.value||0,b=+eqB.value||0,c=+eqC.value||0,d=+eqD.value||0,coef=a-c,num=d-b;eqOut.style.display="block";let h=`1) ${fmt(coef)}x = ${fmt(num)}<br>`;h+=coef===0?(num===0?"<strong>Infinitas soluções</strong>":"<strong>Sem solução</strong>"):`2) x = ${fmt(num)} ÷ ${fmt(coef)} → <strong>x = ${fmt(num/coef)}</strong>`;eqOut.innerHTML=h}
function calcR3(){const a=+r3A.value,b=+r3B.value,c=+r3C.value;r3Out.style.display="block";if([a,b,c].some(isNaN)||a===0)return r3Out.innerHTML="Preencha A, B e C (A ≠ 0).";r3Out.innerHTML=`${fmt(a)}x = ${fmt(b)} × ${fmt(c)} → <strong>x = ${fmt((b*c)/a)}</strong>`}
function calcPct(){const p=+pctP.value,v=+pctV.value;pctOut.style.display="block";if(isNaN(p)||isNaN(v))return pctOut.innerHTML="Preencha % e valor.";const r=(p*v)/100;pctOut.innerHTML=`${fmt(p)}% de ${fmt(v)} = <strong>${fmt(r)}</strong><br>Com acréscimo: ${fmt(v+r)} | Com desconto: ${fmt(v-r)}`}

window.addEventListener("DOMContentLoaded",()=>{updateQuizHeader();loadSavedQuizzes()});
// FIM DO QUIZ.JS
