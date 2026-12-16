const screens = [...document.querySelectorAll(".screen")];
const scoreEl = document.querySelector("#score");
const stationDialog = document.querySelector("#stationDialog");
const infoDialog = document.querySelector("#infoDialog");
const blenderDialog = document.querySelector("#blenderDialog");
let score = 0;
let soundOn = true;
let recipeConfirmed = false;
document.addEventListener("pointerdown", () => {
  if (soundOn && audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
}, { once: true });
let audioContext;
let microwaveHumOsc=null, microwaveHumGain=null;
let doorAudioOsc=null, doorAudioGain=null, blenderNoise=null, blenderNoiseGain=null;
let waterNoise=null, waterNoiseGain=null, mixerNoise=null, mixerNoiseGain=null, mixerScrapeOsc=null, mixerScrapeGain=null;

const stations = {
  pantry:{emoji:"🗄️",title:"Despensa",description:"Escolha farinha, açúcar, óleo e outros mantimentos.",actions:[],ideas:[]},
  sink:{emoji:"🚰",title:"Pia",description:"Lave frutas, verduras e utensílios antes de preparar os alimentos.",actions:["Abrir torneira","Lavar ingrediente","Enxaguar utensílio"],ideas:["Laranja","Maçã","Tomate","Cenoura"]},
  counter:{emoji:"🔪",title:"Bancada de preparo",description:"Prepare os ingredientes: corte, descasque, pique e organize tudo.",actions:["Cortar","Descascar","Picar","Separar porções"],ideas:["Tomate","Cenoura","Batata","Laranja"]},
  blender:{emoji:"🥤",title:"Liquidificador",description:"Combine ingredientes, feche a tampa e escolha uma velocidade para bater.",actions:["Adicionar ingredientes","Colocar tampa","Bater — velocidade baixa","Bater — velocidade alta"],ideas:["Banana","Leite","Morango","Laranja"]},
  mixer:{emoji:"🥣",title:"Batedeira",description:"Bata manualmente fazendo movimentos circulares com o mouse.",actions:[],ideas:[]},
  microwave:{emoji:"📟",title:"Micro-ondas",description:"Aqueça preparações em recipientes adequados e escolha o tempo.",actions:["Colocar recipiente","Definir 30 segundos","Definir 1 minuto","Iniciar aquecimento"],ideas:["Leite","Legumes cozidos","Refeição pronta"]},
  oven:{emoji:"♨️",title:"Forno",description:"Prepare assados, pães e bolos. Temperatura e tempo serão controles interativos.",actions:["Preparar assadeira","Preaquecer","Assar","Conferir preparo"],ideas:["Farinha","Ovo","Batata","Queijo"]},
  juicer:{emoji:"🍊",title:"Espremedor",description:"Corte frutas e pressione para extrair o suco. O minigame de espremer chega na próxima etapa!",actions:["Cortar fruta","Posicionar metade","Espremer","Servir suco"],ideas:["Laranja","Limão"]}
};

function showScreen(id){
  screens.forEach(s=>s.classList.toggle("active",s.id===id));
  window.scrollTo({top:0,behavior:"smooth"});
}

function playNoiseTexture(kind,duration=1.8){
  if(!soundOn)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==="suspended")audioContext.resume();
    const now=audioContext.currentTime;

    const makeNoise=(start,len,cutoff,volume,shape="lowpass")=>{
      const count=Math.max(1,Math.floor(audioContext.sampleRate*len));
      const buffer=audioContext.createBuffer(1,count,audioContext.sampleRate);
      const data=buffer.getChannelData(0);

      for(let i=0;i<count;i++)data[i]=(Math.random()*2-1)*(1-i/count);

      const src=audioContext.createBufferSource();
      const filter=audioContext.createBiquadFilter();
      const gain=audioContext.createGain();

      src.buffer=buffer;
      filter.type=shape;
      filter.frequency.value=cutoff;

      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(volume,start+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,start+len);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioContext.destination);
      src.start(start);
      src.stop(start+len);
    };

    if(kind==="cut"){
      for(let t=0;t<duration;t+=.24){
        makeNoise(now+t,.055,1800,.16,"highpass");
        makeNoise(now+t+.025,.035,850,.10);
      }
    }else if(kind==="juicer"){
      const osc=audioContext.createOscillator();
      const gain=audioContext.createGain();
      const filter=audioContext.createBiquadFilter();

      osc.type="sawtooth";
      osc.frequency.setValueAtTime(105,now);
      osc.frequency.linearRampToValueAtTime(132,now+.35);
      osc.frequency.setValueAtTime(125,now+duration-.2);

      filter.type="lowpass";
      filter.frequency.value=520;

      gain.gain.setValueAtTime(.0001,now);
      gain.gain.linearRampToValueAtTime(.075,now+.12);
      gain.gain.setValueAtTime(.075,now+duration-.18);
      gain.gain.linearRampToValueAtTime(.0001,now+duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioContext.destination);
      osc.start(now);
      osc.stop(now+duration);

      makeNoise(now,duration,420,.055);

    }else if(kind==="stir"){
      for(let t=0;t<duration;t+=.19){
        makeNoise(now+t,.13,950,.075);
        makeNoise(now+t+.07,.07,1500,.035,"highpass");
      }

    }else if(kind==="celebration"){
      const notes=[
        [523.25,0],
        [659.25,.18],
        [783.99,.36],
        [1046.50,.60],
        [783.99,.88],
        [1046.50,1.12],
        [1318.51,1.40]
      ];

      notes.forEach(([freq,delay])=>{
        const osc=audioContext.createOscillator();
        const gain=audioContext.createGain();

        osc.type="triangle";
        osc.frequency.setValueAtTime(freq,now+delay);

        gain.gain.setValueAtTime(.0001,now+delay);
        gain.gain.linearRampToValueAtTime(.16,now+delay+.025);
        gain.gain.exponentialRampToValueAtTime(.001,now+delay+.35);

        osc.connect(gain);
        gain.connect(audioContext.destination);

        osc.start(now+delay);
        osc.stop(now+delay+.36);
      });
    }
  }catch(e){
    console.info("Efeito sonoro indisponível",e);
  }
}

function tone(freq=520,duration=.08){
  if(!soundOn)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type="sine";osc.frequency.value=freq;gain.gain.setValueAtTime(.06,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);
  }catch(e){console.info("Áudio indisponível",e)}
}
function playWoodDoorSound(){
  if(!soundOn)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    const now=audioContext.currentTime;
    const buffer=audioContext.createBuffer(1,Math.floor(audioContext.sampleRate*.16),audioContext.sampleRate);
    const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,2);
    const src=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
    src.buffer=buffer;filter.type="lowpass";filter.frequency.value=430;gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.18,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+.16);src.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);src.start(now);
  }catch(e){}
}
function startBlenderSound(){
  if(!soundOn)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    const length=audioContext.sampleRate*1.5,buffer=audioContext.createBuffer(1,length,audioContext.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(.55+.45*Math.sin(i/audioContext.sampleRate*24));
    blenderNoise=audioContext.createBufferSource();blenderNoise.buffer=buffer;blenderNoise.loop=true;
    const filter=audioContext.createBiquadFilter();filter.type="lowpass";filter.frequency.value=1150;
    blenderNoiseGain=audioContext.createGain();blenderNoiseGain.gain.value=.085;
    blenderNoise.connect(filter);filter.connect(blenderNoiseGain);blenderNoiseGain.connect(audioContext.destination);blenderNoise.start();
  }catch(e){}
}
function stopBlenderSound(){try{blenderNoise?.stop();}catch(e){}blenderNoise=null;blenderNoiseGain=null;}
// Sons ambientes curtos gerados pela Web Audio API: água corrente e mistura manual.
function createLoopingNoise(){
  audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
  const length=Math.floor(audioContext.sampleRate*2);
  const buffer=audioContext.createBuffer(1,length,audioContext.sampleRate);
  const data=buffer.getChannelData(0);
  let last=0;
  for(let i=0;i<length;i++){const white=Math.random()*2-1;last=(last*.72)+(white*.28);data[i]=last*2.8;}
  const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=true;return source;
}
function startWaterSound(){
  if(!soundOn||waterNoise)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==='suspended')audioContext.resume();
    const source=createLoopingNoise(),high=audioContext.createBiquadFilter(),low=audioContext.createBiquadFilter(),gain=audioContext.createGain();
    high.type='highpass';high.frequency.value=520;low.type='lowpass';low.frequency.value=5200;
    gain.gain.setValueAtTime(.0001,audioContext.currentTime);gain.gain.linearRampToValueAtTime(.12,audioContext.currentTime+.12);
    source.connect(high);high.connect(low);low.connect(gain);gain.connect(audioContext.destination);source.start();waterNoise=source;waterNoiseGain=gain;
  }catch(e){console.info('Som de água indisponível',e);}
}
function stopWaterSound(){
  if(waterNoiseGain&&audioContext){try{waterNoiseGain.gain.setTargetAtTime(.0001,audioContext.currentTime,.035);}catch(e){}}
  try{waterNoise?.stop(audioContext.currentTime+.16);}catch(e){}
  waterNoise=null;waterNoiseGain=null;
}
function startMixerSound(){
  if(!soundOn||mixerNoise)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==='suspended')audioContext.resume();
    const source=createLoopingNoise(),band=audioContext.createBiquadFilter(),low=audioContext.createBiquadFilter(),gain=audioContext.createGain();
    band.type='bandpass';band.frequency.value=620;band.Q.value=.7;low.type='lowpass';low.frequency.value=1550;
    gain.gain.setValueAtTime(.0001,audioContext.currentTime);gain.gain.linearRampToValueAtTime(.075,audioContext.currentTime+.06);
    source.connect(band);band.connect(low);low.connect(gain);gain.connect(audioContext.destination);source.start();mixerNoise=source;mixerNoiseGain=gain;
    mixerScrapeOsc=audioContext.createOscillator();mixerScrapeGain=audioContext.createGain();mixerScrapeOsc.type='triangle';mixerScrapeOsc.frequency.value=92;mixerScrapeGain.gain.value=.008;mixerScrapeOsc.connect(mixerScrapeGain);mixerScrapeGain.connect(audioContext.destination);mixerScrapeOsc.start();
  }catch(e){console.info('Som da batedeira indisponível',e);}
}
function stopMixerSound(){
  if(mixerNoiseGain&&audioContext){try{mixerNoiseGain.gain.setTargetAtTime(.0001,audioContext.currentTime,.025);}catch(e){}}
  if(mixerScrapeGain&&audioContext){try{mixerScrapeGain.gain.setTargetAtTime(.0001,audioContext.currentTime,.025);}catch(e){}}
  try{mixerNoise?.stop(audioContext.currentTime+.12);}catch(e){}
  try{mixerScrapeOsc?.stop(audioContext.currentTime+.12);}catch(e){}
  mixerNoise=null;mixerNoiseGain=null;mixerScrapeOsc=null;mixerScrapeGain=null;
}
function toast(message){
  const el=document.querySelector("#toast");el.textContent=message;el.classList.add("show");
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2100);
}
function addScore(amount=5){
  score+=amount;scoreEl.textContent=score;tone(740,.1);
}
document.querySelector("#enterKitchen").addEventListener("click",()=>{
  if(!recipeConfirmed){
    showRecipe();
    return;
  }

  showScreen("kitchenScreen");
  tone(660,.12);
});
document.querySelector("#backHome").addEventListener("click",()=>showScreen("homeScreen"));
document.querySelector("#homeButton").addEventListener("click",e=>{e.preventDefault();showScreen("homeScreen")});
document.querySelectorAll("[data-back]").forEach(b=>b.addEventListener("click",()=>showScreen("homeScreen")));

document.querySelector("#soundToggle").addEventListener("click",()=>{
  soundOn=!soundOn;
  document.querySelector("#soundToggle").textContent=soundOn?"♪":"×";
  if(!soundOn){stopMicrowaveHum();stopBlenderSound();stopWaterSound();stopMixerSound();}
  toast(soundOn?"Sons ativados!":"Sons desativados.");tone(650,.12);
});

function openStation(id){
  const s=stations[id];if(!s)return;
  document.querySelector("#stationEmoji").textContent=s.emoji;
  document.querySelector("#stationTitle").textContent=s.title;
  document.querySelector("#stationDescription").textContent=s.description;
  const actions=document.querySelector("#stationActions");actions.innerHTML="";
  s.actions.forEach((label,i)=>{
    const button=document.createElement("button");button.className="action-chip";button.textContent=label;
    button.addEventListener("click",()=>{
      if(id==="sink" && label==="Abrir torneira"){
        const sink=document.querySelector(".scene-sink");
        sink?.classList.toggle("water-running");
        toast(sink?.classList.contains("water-running")?"Torneira aberta! Água correndo na pia.":"Torneira fechada.");
        tone(520,.12);
      }else if(id==="sink" && label==="Lavar ingrediente"){
        const washable=workbenchItems.find(x=>["Maçã","Laranja","Morango","Uvas","Cenoura","Alface","Tomate"].includes(x) && !washedFoods.has(x));
        if(!washable){toast("Coloque uma fruta ou verdura ainda não lavada na bancada.");return;}
        const sink=document.querySelector(".scene-sink");
        sink?.classList.add("water-running","washing");
        startWaterSound();
        const washButton=button;
        washButton.disabled=true;
        toast(`Lavando ${washable}...`);
        tone(520,.12);
        window.setTimeout(()=>{
          washedFoods.add(washable);
          renderWorkbench();
          sink?.classList.remove("washing");
          stopWaterSound();
          washButton.disabled=false;
          toast(`${washable} lavado(a)! A gotinha indica que está limpo.`);
          addScore(2);
        },1350);
      }else if(id==="sink" && label==="Enxaguar utensílio"){
        toast("Utensílio enxaguado e pronto para usar!");addScore(2);
      }else{
        toast(label+" — preparação em desenvolvimento!");addScore(2);
      }
    });
    actions.append(button);
  });
  stationDialog.showModal();tone(560,.08);
}
document.querySelectorAll("[data-station]").forEach(button=>button.addEventListener("click",()=>{
  if(heldFood){
    toast(`Você está segurando ${heldFood}. Coloque-o na bancada antes de usar outra estação.`);
    return;
  }
  if(button.dataset.station==="fridge"){
    syncStorageButtons();
    const dialog=document.querySelector("#fridgeDialog");
    dialog.showModal();
    requestAnimationFrame(()=>dialog.classList.add("is-open"));
    playWoodDoorSound();
    tone(620,.1);
  }else if(button.dataset.station==="blender"){
    openBlender();
  }else if(button.dataset.station==="juicer"){
    openJuicer();
  }else if(button.dataset.station==="pitcher"){
    openPitcher();
  }else if(button.dataset.station==="mixer"){
    openMixer();
  }else if(button.dataset.station==="pantry"){
    openPantry();
  }else if(button.dataset.station==="microwave"){
    openMicrowave();
  }else if(button.dataset.station==="counter"){
    openCutting();
  }else if(button.dataset.station==="sink"){
    openSink();
  }else{
    openStation(button.dataset.station);
  }
}));

const workbenchItems=[];
const foodOrigins = new Map();
const washedFoods = new Set();
const washableFoods=["Maçã","Laranja","Morango","Uvas","Cenoura","Alface","Tomate","Batata"];
function requiresWashing(food){return washableFoods.includes(food);}
function ensureFoodWashed(food){
  if(requiresWashing(food)&&!washedFoods.has(food)){
    toast(`${food} precisa ser lavado na pia antes de ir para esta estação.`);
    return false;
  }
  return true;
}
const cutFoods = new Set();
const heatedFoods = new Set();

// Remove as etiquetas quando um ingrediente deixa de ser o item atual
// e é consumido por uma preparação ou substituído por um novo exemplar.
function resetFoodPreparationTags(food){
  washedFoods.delete(food);
  cutFoods.delete(food);
  heatedFoods.delete(food);
}

let heldFood=null, heldFoodGhost=null;
const foodVisuals = Object.create(null);
function foodMarkup(food){ return foodVisuals[food] || foodEmoji[food] || "🥣"; }

// Mantém os botões da geladeira e da despensa sincronizados com o estoque real.
// A interface nunca deve conservar o estado "PEGUEI" depois que o item é devolvido.
function syncStorageButtons(){
  document.querySelectorAll("[data-food], [data-pantry-food]").forEach(button=>{
    const food=button.dataset.food || button.dataset.pantryFood;
    const isOnWorkbench=workbenchItems.includes(food);
    const isBeingHeld=heldFood===food;
    const unavailable=isOnWorkbench || isBeingHeld;
    button.disabled=unavailable;
    button.classList.toggle("picked",unavailable);
    const action=button.querySelector(".food-action");
    if(action)action.textContent=unavailable?"PEGUEI ✓":"PEGAR";
  });
}
const foodEmoji = {"Frango congelado":"🍗","Carne congelada":"🥩","Gelo":"🧊","Água com gás":"💧","Água":"💧","Manteiga":"🧈","Farinha de trigo":"🌾","Açúcar":"🍚","Óleo":"🫗","Sal":"🧂","Feijão":"🫘","Aveia":"🥣","Leite":"🥛","Ovos":"🥚","Ovo":"🥚","Queijo":"🧀","Maçã":"🍎","Laranja":"🍊","Morango":"🍓","Uvas":"🍇","Cenoura":"🥕","Alface":"🥬","Tomate":"🍅","Banana":"🍌","Farinha":"🌾","Batata":"🥔","Arroz":"🍚","Vitamina no copo":"🥤","Vitamina na vasilha":"🥣","Mistura batida no copo":"🥤","Mistura batida na vasilha":"🥣"};
function updateHeldFoodGhost(x=window.innerWidth/2,y=window.innerHeight/2){
  if(!heldFoodGhost)return;
  heldFoodGhost.style.left=x+"px";heldFoodGhost.style.top=y+"px";
}
function pickFood(food,event){
  // Cada retirada do estoque inicia um novo exemplar sem etiquetas antigas.
  resetFoodPreparationTags(food);
  heldFood=food;
  if(heldFoodGhost)heldFoodGhost.remove();
  heldFoodGhost=document.createElement("div");
  heldFoodGhost.className="held-food-ghost";
  heldFoodGhost.innerHTML=`<b>${foodMarkup(food)}</b><small>${food}</small>`;
  document.body.append(heldFoodGhost);
  updateHeldFoodGhost(event?.clientX??window.innerWidth/2,event?.clientY??window.innerHeight/2);
  document.querySelector("#workbenchDropHint").classList.add("ready");

  closeFridge();
  const pantry=document.querySelector("#pantryDialog"); if(pantry?.open) pantry.close();
  toast(`Você pegou ${food}! Agora toque na bancada.`);
  addScore(3);
}
function isPreparedFood(food){
  return /^(Vitamina no copo|Vitamina na vasilha|Mistura batida no copo|Mistura batida na vasilha)$/.test(food) || / espremid[oa]s? no copo$/i.test(food);
}
function renderWorkbench(){
  const area=document.querySelector("#workbenchItems");
  const count=document.querySelector("#workbenchCount");
  area.innerHTML="";
  count.textContent=`${workbenchItems.length}/6`;
  if(!workbenchItems.length){
    area.innerHTML='<span class="workbench-empty">Sua bancada está livre. Pegue um alimento na geladeira!</span>';
  }
  workbenchItems.forEach(food=>{
    const item=document.createElement("button");
    item.type="button";item.className="workbench-food";item.dataset.food=food;
    const badges = `<span class="food-status-badges">${washedFoods.has(food)?'<i class="food-status-badge washed" title="Lavado" aria-label="Lavado">💧</i>':''}${cutFoods.has(food)?'<i class="food-status-badge cut" title="Cortado" aria-label="Cortado">🔪</i>':''}${heatedFoods.has(food)?'<i class="food-status-badge heated" title="Aquecido no micro-ondas" aria-label="Aquecido no micro-ondas">♨️</i>':''}</span>`;
    item.innerHTML=`<span class="workbench-food-icon"><b>${foodMarkup(food)}</b>${badges}</span><small>${food}</small>`;
    item.title=`${food}${washedFoods.has(food)?", lavado":""}${cutFoods.has(food)?", cortado":""}${heatedFoods.has(food)?", aquecido no micro-ondas":""} está na bancada`;
    item.disabled=true;
    item.setAttribute("aria-label",`${food}, ingrediente colocado na bancada`);
    area.append(item);
  });
}
renderWorkbench();
document.querySelectorAll("[data-food]").forEach(button=>{
  button.addEventListener("click",event=>{
    const food=button.dataset.food;
    if(workbenchItems.length>=6){
      toast("A bancada está cheia (6/6). Esvazie-a antes de pegar outro alimento.");
      return;
    }
    if(workbenchItems.includes(food)){
      document.querySelector("#fridgeSelection").textContent=`${food} já está na bancada.`;
      return;
    }
    button.classList.add("picked");
    button.disabled=true;
    foodOrigins.set(food, "fridge");
    foodVisuals[food]=button.querySelector("span")?.innerHTML || foodEmoji[food] || "🥣";
    button.querySelector(".food-action").textContent="PEGUEI ✓";
    document.querySelector("#fridgeSelection").textContent=`Você pegou ${food}. Agora coloque na bancada!`;
    pickFood(food,event);
  });
});
function closeFridge(){
  const dialog=document.querySelector("#fridgeDialog");
  if(dialog.open)playWoodDoorSound();
  dialog.classList.remove("is-open");
  if(dialog.open) dialog.close();
}
document.querySelector("#closeFridge").addEventListener("click",closeFridge);
document.querySelector("#fridgeDialog").addEventListener("click",e=>{if(e.target===e.currentTarget)closeFridge()});
document.querySelector("#finishFridge").addEventListener("click",()=>{
  closeFridge();
  toast(heldFood?`Você está segurando ${heldFood}. Toque na bancada para colocar.`:"Escolha um ingrediente na geladeira quando quiser!");
});

function openPantry(){
  syncStorageButtons();
  const dialog=document.querySelector("#pantryDialog");
  dialog.showModal();
  requestAnimationFrame(()=>dialog.classList.add("opening"));
  playWoodDoorSound();
  tone(600,.08);
}
function closePantry(){
  const dialog=document.querySelector("#pantryDialog");
  if(dialog.open)playWoodDoorSound();
  dialog.classList.remove("opening");
  if(dialog.open) dialog.close();
}
document.querySelector("#closePantry").addEventListener("click",closePantry);
document.querySelector("#closePantryBottom").addEventListener("click",closePantry);
document.querySelectorAll("[data-pantry-food]").forEach(button=>{
  button.addEventListener("click",event=>{
    const food=button.dataset.pantryFood;
    if(workbenchItems.length>=6){
      toast("A bancada está cheia (6/6). Esvazie-a antes de pegar outro alimento.");
      return;
    }
    if(workbenchItems.includes(food)){
      toast(`${food} já está na bancada.`);
      return;
    }
    button.classList.add("picked");
    button.disabled=true;
    foodOrigins.set(food, "pantry");
    foodVisuals[food]=button.querySelector("span")?.innerHTML || foodEmoji[food] || "🥣";
    button.querySelector(".food-action").textContent="PEGUEI ✓";
    pickFood(food,event);
  });
});
const workbenchDropzone=document.querySelector("#workbenchDropzone");
function placeHeldFood(){
  if(!heldFood)return false;
  if(!workbenchItems.includes(heldFood) && workbenchItems.length>=6){
    toast("A bancada já está cheia (6/6). Esvazie-a para continuar.");
    return false;
  }
  if(!workbenchItems.includes(heldFood))workbenchItems.push(heldFood);
  const placed=heldFood;heldFood=null;
  if(heldFoodGhost){heldFoodGhost.remove();heldFoodGhost=null;}
  document.querySelector("#workbenchDropHint").classList.remove("ready");

  renderWorkbench();syncStorageButtons();toast(`${placed} colocado na bancada!`);tone(720,.08);
  return true;
}
workbenchDropzone.addEventListener("click",placeHeldFood);

document.querySelector("#clearWorkbench").addEventListener("click",()=>{
  // Inclui também o alimento que estiver sendo segurado, mesmo antes de chegar à bancada.
  const removed=[...new Set([...workbenchItems,...(heldFood?[heldFood]:[])])];
  if(!removed.length){toast("A bancada já está vazia.");return;}
  removed.forEach(food=>{
    foodOrigins.delete(food);
    washedFoods.delete(food);
    cutFoods.delete(food);
    heatedFoods.delete(food);
  });
  workbenchItems.length=0;
  heldFood=null;
  if(heldFoodGhost){heldFoodGhost.remove();heldFoodGhost=null;}
  document.querySelector("#workbenchDropHint").classList.remove("ready");
  // Recalcula os estados a partir do conteúdo atual, em vez de confiar em classes antigas.
  syncStorageButtons();
  renderWorkbench();
  toast(`Bancada esvaziada! ${removed.length} item(ns) devolvido(s) ao local de origem.`);
  tone(620,.1);
});

// Tábua de corte: estação visual com animação de faca e retorno do ingrediente à bancada.
const cuttingDialog=document.querySelector("#cuttingDialog");
const cuttingStage=document.querySelector("#cuttingStage");
let cuttingTimer=null;
const nonCuttableFoods=["Água","Leite","Óleo","Sal","Açúcar","Farinha","Farinha de trigo","Arroz","Feijão","Aveia","Manteiga","Ovos","Ovo","Vitamina no copo","Vitamina na vasilha","Mistura batida no copo","Mistura batida na vasilha"];
function openCutting(){
  renderCuttingFoods();
  document.querySelector("#cuttingFood").textContent="🥕";
  document.querySelector("#cuttingStatus").textContent="Selecione um alimento abaixo.";
  document.querySelector("#cuttingProgress").style.width="0%";
  cuttingStage.classList.remove("is-cutting","is-done");
  cuttingDialog.showModal();
  tone(560,.08);
}
function renderCuttingFoods(){
  const list=document.querySelector("#cuttingFoodList");
  list.innerHTML="";
  const candidates=workbenchItems.filter(food=>(!requiresWashing(food)||washedFoods.has(food))&&!cutFoods.has(food)&&!nonCuttableFoods.includes(food)&&!isPreparedFood(food));
  if(!candidates.length){
    list.innerHTML='<span class="prep-empty">Nenhum alimento disponível para cortar. Coloque frutas, verduras ou carnes na bancada.</span>';
    return;
  }
  candidates.forEach(food=>{
    const button=document.createElement("button");
    button.type="button";button.className="prep-food-choice";
    button.innerHTML=`<span>${foodMarkup(food)}</span><small>${food}</small>`;
    button.addEventListener("click",()=>startCutting(food));
    list.append(button);
  });
}
function startCutting(food){
  if(!ensureFoodWashed(food))return;
  if(isPreparedFood(food) || nonCuttableFoods.includes(food)){
    toast("Essa preparação não precisa ser cortada.");
    return;
  }
  if(cuttingTimer)clearTimeout(cuttingTimer);
  document.querySelector("#cuttingFood").textContent=foodMarkup(food);
  document.querySelector("#cuttingStatus").textContent=`Preparando ${food}...`;
  document.querySelector("#cuttingProgress").style.width="0%";
  cuttingStage.classList.remove("is-done");
  cuttingStage.classList.add("is-cutting");
  playNoiseTexture("cut",1.85);
  requestAnimationFrame(()=>{document.querySelector("#cuttingProgress").style.width="100%";});
  cuttingTimer=window.setTimeout(()=>{
    cutFoods.add(food);
    cuttingStage.classList.remove("is-cutting");
    cuttingStage.classList.add("is-done");
    document.querySelector("#cuttingStatus").textContent=`${food} cortado! Devolvido à bancada.`;
    renderWorkbench();
    renderCuttingFoods();
    addScore(3);
  },1850);
}
function closeCuttingDialog(){
  if(cuttingTimer){clearTimeout(cuttingTimer);cuttingTimer=null;cuttingStage.classList.remove("is-cutting");}
  cuttingDialog.close();
}
document.querySelector("#closeCutting").addEventListener("click",closeCuttingDialog);
document.querySelector("#finishCutting").addEventListener("click",closeCuttingDialog);

// Pia: seleção direta do ingrediente, fluxo de água visível e ciclo de lavagem animado.
const sinkDialog=document.querySelector("#sinkDialog");
const sinkVisual=document.querySelector("#sinkVisual");
let washingTimer=null;
function openSink(){
  renderSinkFoods();
  document.querySelector("#sinkFood").textContent="🥬";
  document.querySelector("#sinkStatus").textContent="A pia está pronta. Escolha um alimento.";
  document.querySelector("#sinkProgress").style.width="0%";
  sinkVisual.classList.remove("is-washing","is-clean");
  sinkDialog.showModal();
  tone(520,.08);
}
function renderSinkFoods(){
  const list=document.querySelector("#sinkFoodList");
  list.innerHTML="";
  const candidates=workbenchItems.filter(food=>washableFoods.includes(food)&&!washedFoods.has(food));
  if(!candidates.length){
    list.innerHTML='<span class="prep-empty">Não há frutas ou verduras para lavar. Coloque um alimento na bancada.</span>';
    return;
  }
  candidates.forEach(food=>{
    const button=document.createElement("button");
    button.type="button";button.className="prep-food-choice";
    button.innerHTML=`<span>${foodMarkup(food)}</span><small>${food}</small>`;
    button.addEventListener("click",()=>washFood(food));
    list.append(button);
  });
}
function washFood(food){
  if(washingTimer)clearTimeout(washingTimer);
  stopWaterSound();
  document.querySelector("#sinkFood").textContent=foodMarkup(food);
  document.querySelector("#sinkStatus").textContent=`Lavando ${food}...`;
  document.querySelector("#sinkProgress").style.width="0%";
  sinkVisual.classList.remove("is-clean");
  sinkVisual.classList.add("is-washing");
  startWaterSound();
  tone(620,.1);
  requestAnimationFrame(()=>{document.querySelector("#sinkProgress").style.width="100%";});
  washingTimer=window.setTimeout(()=>{
    washedFoods.add(food);
    stopWaterSound();
    washingTimer=null;
    sinkVisual.classList.remove("is-washing");
    sinkVisual.classList.add("is-clean");
    document.querySelector("#sinkStatus").textContent=`${food} lavado! Já está pronto para a receita.`;
    renderWorkbench();
    renderSinkFoods();
    addScore(2);
  },2100);
}
function closeSinkDialog(){
  if(washingTimer){clearTimeout(washingTimer);washingTimer=null;sinkVisual.classList.remove("is-washing");}
  stopWaterSound();
  sinkDialog.close();
}
document.querySelector("#closeSink").addEventListener("click",closeSinkDialog);
document.querySelector("#closeSinkBottom").addEventListener("click",closeSinkDialog);

document.addEventListener("pointermove",event=>updateHeldFoodGhost(event.clientX,event.clientY));
document.addEventListener("pointerdown",event=>{
  if(!heldFood)return;
  const target=event.target;
  if(target.closest("#workbenchDropzone"))return;
  if(target.closest("dialog"))return;
});


function closeStation(){stationDialog.close()}
document.querySelector("#closeStation").addEventListener("click",closeStation);
document.querySelector("#closeStationBottom").addEventListener("click",closeStation);


document.querySelectorAll("[data-info]").forEach(button=>button.addEventListener("click",()=>{
  const recipes=button.dataset.info==="recipes";

  if(recipes){
    showRecipe();
  }else{
    showInfo("🥦","Cantinho da nutrição",
      "Vamos aprender a diferença entre alimentos in natura, processados e ultraprocessados enquanto cozinhamos. A classificação depende da composição e do grau de processamento, não apenas do método de preparo."
    );
  }
}));

function showRecipe(){
  document.querySelector("#infoEmoji").textContent="📖";
  document.querySelector("#infoTitle").textContent="Refrigerante saudável de laranja";

  document.querySelector("#infoText").innerHTML=`
    <div class="recipe-content">

      <h3>🍊 Ingredientes</h3>
      <ul>
        <li>1 laranja</li>
        <li>Água com gás</li>
        <li>Gelo (opcional)</li>
      </ul>

      <h3>👩‍🍳 Modo de preparo</h3>

      <ol class="recipe-steps">
        <li>
          <strong>Pegue a laranja</strong>
          <p>Abra a geladeira, encontre uma laranja e retire-a do estoque. Depois, coloque-a na bancada.</p>
          <span>📍 Local: Geladeira e bancada</span>
        </li>

        <li>
          <strong>Lave a laranja</strong>
          <p>Abra a pia, selecione a laranja e aguarde o processo de lavagem terminar. A fruta precisa estar limpa antes de continuar.</p>
          <span>📍 Local: Pia</span>
        </li>

        <li>
          <strong>Corte a laranja</strong>
          <p>Com a fruta lavada, abra a tábua de corte, selecione a laranja e aguarde o corte ser concluído.</p>
          <span>📍 Local: Tábua de corte</span>
        </li>

        <li>
          <strong>Extraia o suco</strong>
          <p>Leve a laranja ao espremedor, selecione a fruta e pressione o botão para extrair o suco.</p>
          <span>📍 Local: Espremedor</span>
        </li>

        <li>
          <strong>Coloque o suco na bancada</strong>
          <p>Quando o suco estiver pronto, sirva-o no copo. Ele será colocado automaticamente na bancada.</p>
          <span>📍 Local: Espremedor e bancada</span>
        </li>

        <li>
          <strong>Pegue a água com gás</strong>
          <p>Abra a geladeira, retire a água com gás e coloque-a na bancada.</p>
          <span>📍 Local: Geladeira e bancada</span>
        </li>

        <li>
          <strong>Pegue o gelo</strong>
          <p>Retire o gelo da geladeira e coloque-o na bancada. Ele é opcional, mas deixa a bebida mais refrescante.</p>
          <span>📍 Local: Geladeira e bancada</span>
        </li>

        <li>
          <strong>Adicione os ingredientes à jarra</strong>
          <p>Abra a jarra e adicione o suco de laranja espremido e a água com gás. Se desejar, adicione também o gelo.</p>
          <span>📍 Local: Jarra</span>
        </li>

        <li>
          <strong>Misture a bebida</strong>
          <p>Com o suco e a água com gás na jarra, pressione o botão de misturar e aguarde a preparação terminar.</p>
          <span>📍 Local: Jarra</span>
        </li>

        <li>
          <strong>Sirva o refrigerante</strong>
          <p>Quando a mistura estiver pronta, pressione o botão para servir. O refrigerante saudável de laranja será colocado na bancada.</p>
          <span>📍 Local: Jarra e bancada</span>
        </li>

        <li class="recipe-final-step">
          <strong>🎉 Receita concluída!</strong>
          <p>Parabéns! Você preparou seu próprio refrigerante saudável de laranja utilizando ingredientes naturais. Aproveite sua criação!</p>
        </li>
      </ol>

      <p class="recipe-tip">💡 Dica: siga as etapas na ordem indicada. Lembre-se de lavar a fruta antes de utilizá-la!</p>

    </div>
  `;

  infoDialog.showModal();
  tone(580);
}

function showInfo(emoji,title,text){
  document.querySelector("#infoEmoji").textContent=emoji;
  document.querySelector("#infoTitle").textContent=title;
  document.querySelector("#infoText").textContent=text;
  infoDialog.showModal();
  tone(580);
}
document.querySelector("#closeInfo").addEventListener("click",()=>{
  infoDialog.close();
});
document.querySelector("#infoOk").addEventListener("click",()=>{
  if(!recipeConfirmed && document.querySelector("#infoTitle").textContent==="Refrigerante saudável de laranja"){
    recipeConfirmed=true;
    infoDialog.close();
    showScreen("kitchenScreen");
    toast("Receita consultada! Agora você pode começar a cozinhar.");
    tone(660,.12);
    return;
  }

  infoDialog.close();
});
infoDialog.addEventListener("click",e=>{
  if(e.target===infoDialog){
    infoDialog.close();
  }
});


// Liquidificador: ingredientes podem ser arrastados da bancada para o copo.
const blenderItems = [];
let blenderReady=false;
let draggingFood = null, dragGhost = null, blendTimer = null;
function openBlender(){
  renderBlenderTray();
  blenderDialog.showModal();
  tone(520,.08);
}
function renderBlenderTray(){
  const tray=document.querySelector("#blenderTray");
  tray.innerHTML="";
  const available=workbenchItems.filter(item=>!blenderItems.includes(item)&&(!requiresWashing(item)||washedFoods.has(item)));
  if(!available.length){
    tray.innerHTML='<span class="empty-tray">A bancada está vazia. Pegue alimentos na geladeira e coloque-os nela.</span>';
    return;
  }
  available.forEach(item=>{
    const el=document.createElement("button");
    el.className="blender-food";el.type="button";el.dataset.food=item;
    el.innerHTML=`<span>${foodMarkup(item)}</span><small>${item}</small>`;
    el.addEventListener("click",()=>addToBlender(item));
    el.addEventListener("pointerdown",startFoodDrag);
    tray.append(el);
  });
}
function addToBlender(item){
  if(!ensureFoodWashed(item))return;
  if(blenderItems.includes(item))return;
  blenderItems.push(item);
  const benchIndex=workbenchItems.indexOf(item);if(benchIndex>=0)workbenchItems.splice(benchIndex,1);
  // O ingrediente foi consumido pela preparação: não deve manter tags antigas.
  resetFoodPreparationTags(item);
  renderWorkbench();
  const contents=document.querySelector("#blenderContents");
  const piece=document.createElement("span");
  piece.className="blender-piece pop-in";piece.innerHTML=foodMarkup(item);
  contents.append(piece);
  document.querySelector("#blenderFill").style.height=Math.min(18+blenderItems.length*15,78)+"%";
  const sceneLiquid=document.querySelector(".scene-blender-liquid");
  if(sceneLiquid)sceneLiquid.style.height=Math.min(18+blenderItems.length*15,78)+"%";
  document.querySelector("#blenderStatus").textContent=item+" caiu dentro do copo! Adicione mais ou ligue.";
  document.querySelector("#blendButton").disabled=false;
  renderBlenderTray();addScore(2);tone(680,.08);
}
function startFoodDrag(event){
  if(event.button!==0)return;
  const source=event.currentTarget;
  draggingFood=source.dataset.food;
  dragGhost=source.cloneNode(true);
  dragGhost.className="drag-food";
  dragGhost.style.left=event.clientX+"px";dragGhost.style.top=event.clientY+"px";
  document.body.append(dragGhost);
  source.classList.add("being-dragged");
  source.setPointerCapture?.(event.pointerId);
}
document.addEventListener("pointermove",event=>{
  if(!dragGhost)return;
  dragGhost.style.left=event.clientX+"px";dragGhost.style.top=event.clientY+"px";
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest("#blenderDropzone");
  document.querySelector("#blenderDropzone").classList.toggle("drop-ready",!!target);
});
document.addEventListener("pointerup",event=>{
  if(!dragGhost)return;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest("#blenderDropzone");
  if(target&&draggingFood)addToBlender(draggingFood);
  dragGhost.remove();dragGhost=null;draggingFood=null;
  document.querySelector("#blenderDropzone").classList.remove("drop-ready");
  document.querySelectorAll(".being-dragged").forEach(el=>el.classList.remove("being-dragged"));
});
const ingredientColors = {
  "Morango":[220,65,78],"Laranja":[245,139,35],"Banana":[245,211,92],"Maçã":[142,184,83],
  "Uvas":[133,92,164],"Cenoura":[239,126,35],"Tomate":[213,65,55],"Alface":[111,164,87],
  "Leite":[245,244,224],"Água":[170,220,235],"Manteiga":[245,215,112],"Iogurte":[244,239,220],
  "Frango congelado":[222,190,160],"Carne congelada":[160,83,74],"Gelo":[205,235,245],"Água com gás":[165,220,238],"Beterraba":[151,52,86],
  "Couve":[74,132,73],"Pepino":[112,170,106],"Abacate":[137,169,83]
};
function smoothieColor(items){
  const colors=items.map(item=>ingredientColors[item]||[190,155,105]);
  const avg=colors.reduce((a,c)=>a.map((v,i)=>v+c[i]),[0,0,0]).map(v=>Math.round(v/colors.length));
  return `rgb(${avg[0]}, ${avg[1]}, ${avg[2]})`;
}
document.querySelector("#blendButton").addEventListener("click",()=>{
  if(!blenderItems.length)return;
  const machine=document.querySelector(".blender-machine");
  machine.classList.add("blending");
  document.querySelector("#blenderStatus").textContent="VRUUUUM! Misturando tudo...";
  startBlenderSound();
  document.querySelector("#blendButton").disabled=true;tone(300,.25);
  clearTimeout(blendTimer);
  blendTimer=setTimeout(()=>{
    machine.classList.remove("blending");stopBlenderSound();
    const resultColor=smoothieColor(blenderItems);
    document.querySelector("#blenderContents").innerHTML='<span class="smoothie" aria-label="Vitamina pronta"></span>';
    document.querySelector("#blenderContents .smoothie").style.background=resultColor;
    document.querySelector("#blenderFill").style.height="72%";
    document.querySelector("#blenderFill").style.background=resultColor;
    const sceneLiquid=document.querySelector(".scene-blender-liquid");
    if(sceneLiquid){sceneLiquid.style.height="72%";sceneLiquid.style.background=resultColor;}
    document.querySelector("#blenderStatus").textContent=`Vitamina pronta! Cor natural dos ingredientes: ${resultColor}.`;
    document.querySelector("#blendButton").textContent="🥤 VITAMINA PRONTA!";
    blenderReady=true;document.querySelector("#blenderServe").hidden=false;
    addScore(10);tone(820,.18);
  },2300);
});
document.querySelector("#emptyBlender").addEventListener("click",()=>{
  blenderItems.length=0;blenderReady=false;document.querySelector("#blenderServe").hidden=true;
  document.querySelector("#blenderContents").innerHTML="";
  document.querySelector("#blenderFill").style.height="0";
  document.querySelector("#blenderFill").style.background="";
  const sceneLiquid=document.querySelector(".scene-blender-liquid");
  if(sceneLiquid)sceneLiquid.style.height="0";
  document.querySelector("#blendButton").disabled=true;
  document.querySelector("#blendButton").textContent="⚡ LIGAR LIQUIDIFICADOR";
  document.querySelector("#blenderStatus").textContent="Copo vazio. Escolha novos ingredientes!";
  renderBlenderTray();
});
document.querySelectorAll("[data-serve]").forEach(button=>button.addEventListener("click",()=>{
  if(!blenderReady)return;
  const vessel=button.dataset.serve==="copo"?"Vitamina no copo":"Vitamina na vasilha";
  workbenchItems.push(vessel);renderWorkbench();
  blenderItems.length=0;blenderReady=false;document.querySelector("#blenderServe").hidden=true;
  document.querySelector("#blenderContents").innerHTML="";document.querySelector("#blenderFill").style.height="0";document.querySelector("#blenderFill").style.background="";
  const sceneLiquid=document.querySelector(".scene-blender-liquid");if(sceneLiquid){sceneLiquid.style.height="0";sceneLiquid.style.background="";}
  document.querySelector("#blendButton").disabled=true;document.querySelector("#blendButton").textContent="⚡ LIGAR LIQUIDIFICADOR";
  document.querySelector("#blenderStatus").textContent=`${vessel} foi colocado na bancada!`;
  renderBlenderTray();toast(`${vessel} colocado na bancada.`);tone(820,.12);blenderDialog.close();
}));
document.querySelector("#closeBlender").addEventListener("click",()=>blenderDialog.close());

// Espremedor elétrico: aceita somente frutas e produz uma única opção de copo.
const juicerDialog=document.querySelector("#juicerDialog");
const juicerFruits=["Maçã","Laranja","Morango","Uvas","Banana"];
let juicerFruit=null,juicerReady=false,juicerTimer=null;
function openJuicer(){renderJuicerTray();juicerDialog.showModal();tone(560,.08);}
function renderJuicerTray(){
  const tray=document.querySelector("#juicerTray");tray.innerHTML="";
  const available=workbenchItems.filter(item=>juicerFruits.includes(item)&&(!requiresWashing(item)||washedFoods.has(item)));
  if(!available.length){tray.innerHTML='<span class="empty-tray">Nenhuma fruta disponível. Coloque maçã, laranja, morango ou uvas na bancada.</span>';return;}
  available.forEach(item=>{
    const el=document.createElement("button");el.className="blender-food";el.type="button";
    el.innerHTML=`<span>${foodMarkup(item)}</span><small>${item}</small>`;
    el.disabled=!!juicerFruit||juicerReady;
    el.addEventListener("click",()=>selectJuicerFruit(item));tray.append(el);
  });
}
function selectJuicerFruit(item){
  if(!ensureFoodWashed(item))return;
  if(!juicerFruits.includes(item)||juicerFruit||juicerReady)return;
  juicerFruit=item;
  const index=workbenchItems.indexOf(item);if(index>=0)workbenchItems.splice(index,1);
  resetFoodPreparationTags(item);renderWorkbench();
  document.querySelector("#juicerStatus").textContent=`${item} colocado no espremedor. Pressione para extrair o suco.`;
  document.querySelector("#juiceButton").disabled=false;
  document.querySelector("#juicerJuice").style.background=juiceColor(item);
  renderJuicerTray();tone(680,.08);addScore(2);
}
function juiceColor(item){return ({"Laranja":"#f49a32","Maçã":"#b7c96a","Morango":"#dc5266","Uvas":"#9465b5","Banana":"#e8d06c"})[item]||"#e9a64b";}
document.querySelector("#juiceButton").addEventListener("click",()=>{
  if(!juicerFruit||juicerReady)return;
  const machine=document.querySelector("#juicerMachine");machine.classList.add("juicing");
  document.querySelector("#juiceButton").disabled=true;
  document.querySelector("#juicerStatus").textContent=`Espremendo ${juicerFruit.toLowerCase()}...`;
  playNoiseTexture("juicer",2.1);
  juicerTimer=setTimeout(()=>{
    machine.classList.remove("juicing");juicerReady=true;
    const name=juicerFruit==="Uvas"?"Uva":juicerFruit;
    const suffix=["Maçã","Laranja","Uvas","Banana"].includes(juicerFruit)?"espremida":"espremido";
    const output=`${name} ${suffix} no copo`;
    document.querySelector("#juicerJuice").style.height="78%";
    document.querySelector("#juicerStatus").textContent=`${juicerFruit} espremida com sucesso!`;
    document.querySelector("#juicerServeLabel").textContent=`${output} pronto!`;
    document.querySelector("#serveJuice").textContent=`🥤 ${output}`;
    document.querySelector("#juicerServe").hidden=false;
    addScore(8);tone(850,.18);
  },2100);
});
document.querySelector("#serveJuice").addEventListener("click",()=>{
  if(!juicerReady||!juicerFruit)return;
  const name=juicerFruit==="Uvas"?"Uva":juicerFruit;
  const suffix=["Maçã","Laranja","Uvas","Banana"].includes(juicerFruit)?"espremida":"espremido";
  const output=`${name} ${suffix} no copo`;
  foodVisuals[output]="🥤";workbenchItems.push(output);renderWorkbench();
  document.querySelector("#juicerStatus").textContent=`${output} foi colocado na bancada.`;
  resetJuicer();toast(`${output} colocado na bancada!`);juicerDialog.close();
});
function resetJuicer(){
  if(juicerTimer)clearTimeout(juicerTimer);juicerTimer=null;juicerFruit=null;juicerReady=false;
  document.querySelector("#juicerMachine").classList.remove("juicing");
  document.querySelector("#juicerJuice").style.height="0";
  document.querySelector("#juiceButton").disabled=true;
  document.querySelector("#juicerServe").hidden=true;
  document.querySelector("#juicerStatus").textContent="Escolha uma fruta para começar.";
  renderJuicerTray();
}
document.querySelector("#clearJuicer").addEventListener("click",resetJuicer);
document.querySelector("#closeJuicer").addEventListener("click",()=>juicerDialog.close());
juicerDialog.addEventListener("close",()=>{if(!juicerReady)resetJuicer();});

// Jarra: combina suco de fruta já espremida com água com gás.
const pitcherDialog=document.querySelector("#pitcherDialog");
const pitcherJuices=["Maçã espremida no copo","Laranja espremida no copo","Morango espremido no copo","Uva espremida no copo"];
let pitcherJuice=null,pitcherWater=false,pitcherIce=false,pitcherReady=false;
function openPitcher(){renderPitcherTray();pitcherDialog.showModal();tone(560,.08);}
function renderPitcherTray(){
  const tray=document.querySelector("#pitcherTray");tray.innerHTML="";
  const available=workbenchItems.filter(x=>pitcherJuices.includes(x)||x==="Água com gás"||x==="Gelo");
  if(!available.length){tray.innerHTML='<span class="empty-tray">Coloque água com gás e uma fruta espremida na bancada.</span>';return;}
  available.forEach(item=>{const b=document.createElement("button");b.type="button";b.className="blender-food";b.innerHTML=`<span>${foodMarkup(item)}</span><small>${item}</small>`;b.disabled=pitcherReady||(item==="Água com gás"?pitcherWater:item==="Gelo"?pitcherIce:!!pitcherJuice);b.addEventListener("click",()=>addPitcherIngredient(item));tray.append(b);});
}
function addPitcherIngredient(item){
  if(pitcherReady)return;

  // A fruta já foi lavada antes de ser colocada no espremedor.
  // Portanto, o suco não precisa passar por outra lavagem.
  if(!pitcherJuices.includes(item) && item!=="Água com gás" && item!=="Gelo"){
    return;
  }

  const idx=workbenchItems.indexOf(item);
  if(idx<0)return;

  if(item==="Água com gás"){
    if(pitcherWater)return;
    pitcherWater=true;
  }else if(item==="Gelo"){
    if(pitcherIce)return;
    pitcherIce=true;
  }else if(pitcherJuices.includes(item)){
    if(pitcherJuice)return;
    pitcherJuice=item;
  }

  workbenchItems.splice(idx,1);
  renderWorkbench();
  renderPitcherTray();
  updatePitcherStatus();
  tone(700,.08);
  addScore(2);
}
function updatePitcherStatus(){
  const parts=[];if(pitcherJuice)parts.push(pitcherJuice);if(pitcherWater)parts.push("Água com gás");if(pitcherIce)parts.push("Gelo");
  document.querySelector("#pitcherSelected").textContent="Ingredientes: "+(parts.length?parts.join(" + "):"nenhum");
  const ready=!!pitcherJuice&&pitcherWater;document.querySelector("#stirPitcher").disabled=!ready;
  document.querySelector("#pitcherStatus").textContent=ready?"Tudo pronto! Mexa para combinar os ingredientes.":"Adicione uma fruta espremida e água com gás.";
  document.querySelector("#pitcherLiquid").style.background=pitcherJuice?.startsWith("Laranja")?"linear-gradient(#ffd36d,#f28b3b)":pitcherJuice?.startsWith("Morango")?"linear-gradient(#f49aaa,#c83e58)":pitcherJuice?.startsWith("Uva")?"linear-gradient(#b79ae6,#7650a8)":"linear-gradient(#d5df9a,#8da84f)";
}
document.querySelector("#stirPitcher").addEventListener("click",()=>{if(!pitcherJuice||!pitcherWater||pitcherReady)return;const machine=document.querySelector("#pitcherMachine");machine.classList.add("stirring");document.querySelector("#stirPitcher").disabled=true;document.querySelector("#pitcherStatus").textContent="Misturando a bebida...";playNoiseTexture("stir",2.2);setTimeout(()=>{machine.classList.remove("stirring");pitcherReady=true;document.querySelector("#pitcherLiquid").style.height="68%";const fruit=pitcherJuice.replace(" espremida no copo","").replace(" espremido no copo","");const output=`Refrigerante saudável de ${fruit.toLowerCase()}`;document.querySelector("#pitcherServeLabel").textContent=`${output.charAt(0).toUpperCase()+output.slice(1)} pronto!`;document.querySelector("#servePitcher").textContent=`🍹 ${output.charAt(0).toUpperCase()+output.slice(1)}`;document.querySelector("#pitcherServe").hidden=false;document.querySelector("#pitcherStatus").textContent="Mistura concluída! Sua bebida saudável está pronta.";addScore(8);tone(850,.18);},2200);});

document.querySelector("#servePitcher").addEventListener("click",()=>{
  if(!pitcherReady)return;

  const fruit=pitcherJuice.replace(" espremida no copo","").replace(" espremido no copo","");
  const output=`Refrigerante saudável de ${fruit.toLowerCase()}`;

  foodVisuals[output]="🍹";
  workbenchItems.push(output);
  renderWorkbench();

  toast(`${output} colocado na bancada!`);
  resetPitcher();
  pitcherDialog.close();

  if(fruit.toLowerCase()==="laranja"){
    playNoiseTexture("celebration");
    document.querySelector("#completionDialog").showModal();
  }
});
function resetPitcher(){pitcherJuice=null;pitcherWater=false;pitcherIce=false;pitcherReady=false;document.querySelector("#pitcherMachine").classList.remove("stirring");document.querySelector("#pitcherLiquid").style.height="0";document.querySelector("#pitcherServe").hidden=true;renderPitcherTray();updatePitcherStatus();}
document.querySelector("#clearPitcher").addEventListener("click",resetPitcher);document.querySelector("#closePitcher").addEventListener("click",()=>pitcherDialog.close());pitcherDialog.addEventListener("close",()=>{if(!pitcherReady)resetPitcher();});

// Batedeira manual: progresso é gerado pelo movimento circular do ponteiro na tigela.
const mixerDialog=document.querySelector("#mixerDialog"),mixerItems=[];
let mixerProgress=0,mixerPointer=false,lastAngle=null,angleTravel=0,mixerReady=false;
function openMixer(){renderMixerTray();mixerDialog.showModal();tone(520,.08);}
function renderMixerTray(){
 const tray=document.querySelector("#mixerTray");tray.innerHTML="";
 const available=workbenchItems.filter(x=>!mixerItems.includes(x)&&(!requiresWashing(x)||washedFoods.has(x)));
 if(!available.length){tray.innerHTML='<span class="empty-tray">Coloque ingredientes na bancada primeiro.</span>';return;}
 available.forEach(food=>{const b=document.createElement("button");b.className="blender-food";b.type="button";b.innerHTML=`<span>${foodMarkup(food)}</span><small>${food}</small>`;b.addEventListener("click",()=>{if(!ensureFoodWashed(food)||mixerItems.includes(food))return;mixerItems.push(food);const i=workbenchItems.indexOf(food);if(i>=0)workbenchItems.splice(i,1);resetFoodPreparationTags(food);renderWorkbench();renderMixerTray();document.querySelector("#mixingMixture").style.height=Math.min(18+mixerItems.length*13,75)+"%";document.querySelector("#mixerStatus").textContent=`${food} adicionado. Agora mexa em círculos para bater.`;tone(660,.07);});tray.append(b);});
}
const mixingBowl=document.querySelector("#mixingBowl");
mixingBowl.addEventListener("pointerdown",e=>{if(!mixerItems.length||mixerReady)return;mixerPointer=true;startMixerSound();mixingBowl.setPointerCapture(e.pointerId);lastAngle=Math.atan2(e.clientY-(mixingBowl.getBoundingClientRect().top+mixingBowl.clientHeight/2),e.clientX-(mixingBowl.getBoundingClientRect().left+mixingBowl.clientWidth/2));});
mixingBowl.addEventListener("pointermove",e=>{if(!mixerPointer)return;const r=mixingBowl.getBoundingClientRect(),a=Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2));if(lastAngle!==null){let d=a-lastAngle;if(d>Math.PI)d-=2*Math.PI;if(d< -Math.PI)d+=2*Math.PI;angleTravel+=Math.abs(d);if(angleTravel>=Math.PI*2){angleTravel=0;mixerProgress=Math.min(100,mixerProgress+12);document.querySelector("#mixProgress").style.width=mixerProgress+"%";document.querySelector("#mixingWhisk").classList.add("whisk-spin");document.querySelector("#mixingMixture").style.background=smoothieColor(mixerItems);document.querySelector("#mixerStatus").textContent=`Misturando... ${mixerProgress}%`;if(mixerProgress>=100){stopMixerSound();mixerPointer=false;mixerReady=true;document.querySelector("#mixerServe").hidden=false;document.querySelector("#mixerStatus").textContent="Mistura pronta! Escolha como servir.";addScore(8);tone(850,.18);}}}lastAngle=a;});
function stopMixerPointer(){mixerPointer=false;lastAngle=null;stopMixerSound();document.querySelector("#mixingWhisk").classList.remove("whisk-spin");}
mixingBowl.addEventListener("pointerup",stopMixerPointer);mixingBowl.addEventListener("pointercancel",stopMixerPointer);
document.querySelector("#clearMixer").addEventListener("click",()=>{stopMixerPointer();mixerItems.length=0;mixerProgress=0;mixerReady=false;angleTravel=0;document.querySelector("#mixProgress").style.width="0";document.querySelector("#mixingMixture").style.height="0";document.querySelector("#mixerServe").hidden=true;document.querySelector("#mixerStatus").textContent="Tigela vazia. Adicione ingredientes.";renderMixerTray();});
document.querySelectorAll("[data-mixer-serve]").forEach(b=>b.addEventListener("click",()=>{if(!mixerReady)return;const vessel=b.dataset.mixerServe==="copo"?"Mistura batida no copo":"Mistura batida na vasilha";workbenchItems.push(vessel);renderWorkbench();mixerItems.length=0;mixerProgress=0;mixerReady=false;angleTravel=0;document.querySelector("#mixProgress").style.width="0";document.querySelector("#mixingMixture").style.height="0";document.querySelector("#mixerServe").hidden=true;document.querySelector("#mixerStatus").textContent=`${vessel} colocada na bancada.`;renderMixerTray();toast("Preparação colocada na bancada!");mixerDialog.close();}));
document.querySelector("#closeMixer").addEventListener("click",()=>{stopMixerPointer();mixerDialog.close();});
mixerDialog.addEventListener("close",stopMixerPointer);

// Micro-ondas: o jogador escolhe um único alimento da bancada.
const microwaveDialog=document.querySelector("#microwaveDialog");
let microwaveTimer=null, microwaveSeconds=0, selectedMicrowaveFood=null, placedMicrowaveFood=null;
function microwaveBeep(kind="start"){
  if(!soundOn)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    const now=audioContext.currentTime;
    const notes=kind==="finish"?[880,1040,880]:[740];
    notes.forEach((freq,i)=>{
      const osc=audioContext.createOscillator(), gain=audioContext.createGain();
      const start=now+i*.16;
      osc.type="sine";osc.frequency.setValueAtTime(freq,start);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(.12,start+.02);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.13);
      osc.connect(gain);gain.connect(audioContext.destination);
      osc.start(start);osc.stop(start+.14);
    });
  }catch(e){console.info("Áudio indisponível",e)}
}
function isMicrowaveFood(food){
  // Preparações servidas em copos/vasilhas representam o recipiente, não um alimento solto.
  return !isPreparedFood(food) && !/^(copo|vasilha|tigela|prato|pote)$/i.test(food.trim());
}
function openMicrowave(){
  selectedMicrowaveFood=null;placedMicrowaveFood=null;
  document.querySelector("#microwaveFood").innerHTML="";
  document.querySelector("#microwaveDisplay").textContent="00:00";
  document.querySelector("#startMicrowave").disabled=true;
  document.querySelector("#startMicrowave").textContent="▶ AQUECER";
  document.querySelector("#placeMicrowaveFood").disabled=true;
  renderMicrowaveFood();
  microwaveDialog.showModal();
  tone(520,.08);
}
function renderMicrowaveFood(){
  const list=document.querySelector("#microwaveFoodList");
  const foods=workbenchItems.filter(food=>isMicrowaveFood(food)&&(!requiresWashing(food)||washedFoods.has(food)));
  list.innerHTML="";
  if(!foods.length){
    list.textContent="Não há alimentos disponíveis na bancada. Copos e vasilhas não podem ser aquecidos.";
    document.querySelector("#microwaveStatus").textContent="Coloque um alimento na bancada para começar.";
    return;
  }
  const prompt=document.createElement("div");
  prompt.className="microwave-select-prompt";
  prompt.textContent="Escolha somente o alimento que deseja aquecer:";
  list.append(prompt);
  const options=document.createElement("div");
  options.className="microwave-food-options";
  foods.forEach(food=>{
    const option=document.createElement("button");
    option.type="button";option.className="microwave-food-option";
    option.classList.toggle("selected",selectedMicrowaveFood===food);
    option.innerHTML=`<span>${foodMarkup(food)}</span><small>${food}</small>`;
    option.addEventListener("click",()=>{
      if(microwaveTimer)return;
      selectedMicrowaveFood=food;placedMicrowaveFood=null;
      document.querySelector("#microwaveFood").innerHTML="";
      document.querySelector("#placeMicrowaveFood").disabled=false;
      document.querySelector("#startMicrowave").disabled=true;
      document.querySelector("#microwaveStatus").textContent=`${food} selecionado. Coloque-o no micro-ondas.`;
      renderMicrowaveFood();
      tone(660,.06);
    });
    options.append(option);
  });
  list.append(options);
}
document.querySelector("#placeMicrowaveFood").addEventListener("click",()=>{
  if(!selectedMicrowaveFood||microwaveTimer)return;
  if(!ensureFoodWashed(selectedMicrowaveFood)){selectedMicrowaveFood=null;renderMicrowaveFood();return;}
  placedMicrowaveFood=selectedMicrowaveFood;
  document.querySelector("#microwaveFood").innerHTML=`<span title="${placedMicrowaveFood}">${foodMarkup(placedMicrowaveFood)}</span>`;
  document.querySelector("#microwaveStatus").textContent=`${placedMicrowaveFood} está no micro-ondas. Quando quiser, inicie o aquecimento.`;
  document.querySelector("#placeMicrowaveFood").disabled=true;
  document.querySelector("#startMicrowave").disabled=false;
  document.querySelector("#microwaveFoodList").querySelectorAll(".microwave-food-option").forEach(b=>b.disabled=true);
  tone(740,.08);
});
function startMicrowaveHum(){
  if(!soundOn)return;
  try{
    audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==="suspended") audioContext.resume();
    microwaveHumOsc=audioContext.createOscillator();
    microwaveHumGain=audioContext.createGain();
    microwaveHumOsc.type="sawtooth";
    microwaveHumOsc.frequency.value=58;
    microwaveHumGain.gain.value=.012;
    microwaveHumOsc.connect(microwaveHumGain);
    microwaveHumGain.connect(audioContext.destination);
    microwaveHumOsc.start();
  }catch(e){console.info("Áudio ambiente indisponível",e)}
}
function stopMicrowaveHum(){
  if(microwaveHumOsc){
    try{microwaveHumGain?.gain.setTargetAtTime(.0001,audioContext.currentTime,.025);microwaveHumOsc.stop(audioContext.currentTime+.12);}catch(e){}
    microwaveHumOsc=null;microwaveHumGain=null;
  }
}
function finishMicrowave(){
  if(placedMicrowaveFood)heatedFoods.add(placedMicrowaveFood);
  renderWorkbench();
  clearInterval(microwaveTimer);microwaveTimer=null;
  stopMicrowaveHum();
  document.querySelector(".microwave-scene").classList.remove("heating");
  document.querySelector("#microwaveDisplay").textContent="00:00";
  document.querySelector("#microwaveStatus").textContent=`${placedMicrowaveFood} aquecido com sucesso! O alimento continua na bancada.`;
  document.querySelector("#startMicrowave").disabled=true;
  document.querySelector("#startMicrowave").textContent="AQUECIMENTO CONCLUÍDO";
  microwaveBeep("finish");
  score+=5;scoreEl.textContent=score;
}
document.querySelector("#startMicrowave").addEventListener("click",()=>{
  if(!placedMicrowaveFood||microwaveTimer)return;
  microwaveSeconds=8;
  document.querySelector(".microwave-scene").classList.add("heating");
  document.querySelector("#startMicrowave").disabled=true;
  document.querySelector("#placeMicrowaveFood").disabled=true;
  document.querySelector("#startMicrowave").textContent="AQUECENDO...";
  document.querySelector("#microwaveStatus").textContent=`BIP! ${placedMicrowaveFood} está aquecendo.`;
  microwaveBeep("start");
  startMicrowaveHum();
  document.querySelector("#microwaveDisplay").textContent="00:08";
  microwaveTimer=setInterval(()=>{
    microwaveSeconds--;
    document.querySelector("#microwaveDisplay").textContent=`00:${String(microwaveSeconds).padStart(2,"0")}`;
    if(microwaveSeconds<=0)finishMicrowave();
  },1000);
});
function closeMicrowave(){
  if(microwaveTimer){clearInterval(microwaveTimer);microwaveTimer=null;document.querySelector(".microwave-scene").classList.remove("heating");}
  stopMicrowaveHum();
  microwaveDialog.close();
}
document.querySelector("#closeMicrowave").addEventListener("click",closeMicrowave);
microwaveDialog.addEventListener("click",e=>{if(e.target===microwaveDialog)closeMicrowave()});

// DETECÇÃO DE CELULAR E ORIENTAÇÃO
function updateMobileOrientation() {
  const userAgent = navigator.userAgent;

  const isMobile = /Android|iPhone|iPod|Mobile|Windows Phone/i.test(userAgent);

  const isPortrait = window.matchMedia(
    "(orientation: portrait)"
  ).matches;

  document.documentElement.classList.toggle(
    "mobile-portrait",
    isMobile && isPortrait
  );
}

// Verifica ao abrir o jogo
updateMobileOrientation();

// Verifica quando a tela muda de orientação ou tamanho
window.addEventListener("resize", updateMobileOrientation);
window.addEventListener("orientationchange", updateMobileOrientation);

// Viewport móvel real: acompanha a área que sobra quando as barras do
// Safari/Chrome aparecem ou desaparecem. Mantém fallback para navegadores antigos.
(function setupMobileVisualViewport() {
  const root = document.documentElement;

  function updateVisualViewport() {
    const viewport = window.visualViewport;
    const height = viewport && viewport.height
      ? viewport.height
      : window.innerHeight;
    const width = viewport && viewport.width
      ? viewport.width
      : window.innerWidth;

    root.style.setProperty("--mn-visual-height", `${Math.round(height)}px`);
    root.style.setProperty("--mn-visual-width", `${Math.round(width)}px`);
  }

  updateVisualViewport();

  window.addEventListener("resize", updateVisualViewport, { passive: true });
  window.addEventListener("orientationchange", updateVisualViewport, { passive: true });

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateVisualViewport, { passive: true });
    window.visualViewport.addEventListener("scroll", updateVisualViewport, { passive: true });
  }
})();
