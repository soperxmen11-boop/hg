(()=>{
  // ---------- Helpers ----------
  const $=id=>document.getElementById(id);
  const show = id => { document.querySelectorAll('.page').forEach(p=>p.classList.remove('active')); $(id).classList.add('active'); };

  function toast(t){ const x=document.createElement('div'); x.className='toast'; x.textContent=t; document.getElementById('toasts').appendChild(x); setTimeout(()=>x.remove(),2200); }

  // ---------- Navigation (isolated) ----------
  document.addEventListener('click', e=>{
    const btn=e.target.closest('[data-nav]');
    if(!btn) return;
    const page=btn.getAttribute('data-nav');
    show(page);
    if(page==='colorPage'){ start('color'); }
    if(page==='mascotPage'){ start('mascot'); }
  });
  show('homePage'); // default

  // ---------- Audio ----------
  let musicVol=parseFloat(localStorage.getItem('cm_music')||'0.18');
  let sfxVol=parseFloat(localStorage.getItem('cm_sfx')||'0.5');
  $('volMusic').value=musicVol; $('volSfx').value=sfxVol;
  $('volMusic').oninput=e=>{ musicVol=parseFloat(e.target.value); localStorage.setItem('cm_music',musicVol); setBg(); };
  $('volSfx').oninput=e=>{ sfxVol=parseFloat(e.target.value); localStorage.setItem('cm_sfx',sfxVol); };
  let muted=false; $('btnMute').onclick=()=>{ muted=!muted; $('btnMute').textContent=muted?'🔇':'🔊'; setBg(); };

  const sfx={};
  ['bg_menu','bg_game','click','coin','yay','error','switch'].forEach(n=>{ const a=new Audio('audio/'+n+'.wav'); a.loop=(n==='bg_menu'||n==='bg_game'); sfx[n]=a; });
  function play(n){ if(muted||!sfx[n]) return; try{ sfx[n].currentTime=0; sfx[n].volume = (n.startsWith('bg')?musicVol:sfxVol); sfx[n].play(); }catch(_){} }
  function stopBg(){ ['bg_menu','bg_game'].forEach(k=>{ try{sfx[k].pause()}catch(_){}}); }
  function setBg(){ ['bg_menu','bg_game'].forEach(k=>{ if(sfx[k]) sfx[k].volume=muted?0:musicVol; }); }
  addEventListener('pointerdown', ()=>{ stopBg(); play('bg_menu'); }, {once:true});

  // ---------- Settings & Theme ----------
  const durationSel=$('duration'), diffSel=$('difficulty'), themeSel=$('theme'), voiceSel=$('voice');
  themeSel.value = localStorage.getItem('cm_theme') || 'blue';
  themeSel.onchange = () => { localStorage.setItem('cm_theme', themeSel.value); toast('Theme: '+themeSel.value); play('switch'); };
  voiceSel.value = localStorage.getItem('cm_voice') || 'en';
  voiceSel.onchange = () => localStorage.setItem('cm_voice', voiceSel.value);

  // ---------- Shop ----------
  let coins = Number(localStorage.getItem('cm_coins')||0); const coinsEl=$('coins'); function setCoins(v){ coins=v; localStorage.setItem('cm_coins',coins); coinsEl.textContent=coins; } setCoins(coins);
  const SHOP=[
    {id:'th_purple', name:'Theme: Purple', emoji:'🟪', type:'theme', value:'purple', price:15},
    {id:'th_teal', name:'Theme: Teal', emoji:'🟩', type:'theme', value:'teal', price:15},
    {id:'m_panda', name:'Mascot: Panda', emoji:'🐼', type:'mascot', value:'🐼', price:12},
    {id:'m_peng', name:'Mascot: Penguin', emoji:'🐧', type:'mascot', value:'🐧', price:12}
  ];
  const unlocked = JSON.parse(localStorage.getItem('cm_unlocked')||'{}');
  function renderShop(){
    const g=$('shopGrid'); g.innerHTML='';
    SHOP.forEach(it=>{
      const el=document.createElement('div'); el.className='shop-item'+(unlocked[it.id]?' unlocked':'');
      el.innerHTML=`<div class="emoji">${it.emoji}</div><b>${it.name}</b><div class="price">🪙 ${it.price}</div><button class="btn">${unlocked[it.id]?'Use':'Unlock'}</button>`;
      el.querySelector('button').onclick=()=>{
        if(unlocked[it.id]){
          if(it.type==='theme'){ themeSel.value=it.value; themeSel.dispatchEvent(new Event('change')); }
          if(it.type==='mascot'){ localStorage.setItem('cm_def_mascot_txt', it.value); toast('Mascot set '+it.value); }
        }else{
          if(coins>=it.price){ setCoins(coins-it.price); unlocked[it.id]=true; localStorage.setItem('cm_unlocked', JSON.stringify(unlocked)); renderShop(); toast('Unlocked!'); play('coin'); }
          else { toast('Not enough coins'); play('error'); }
        }
      };
      g.appendChild(el);
    });
  }
  renderShop();

  // ---------- Game Data ----------
  const COLORS=[{en:'Red',hex:'#ef4444'},{en:'Green',hex:'#22c55e'},{en:'Blue',hex:'#3b82f6'},{en:'Yellow',hex:'#facc15'},{en:'Purple',hex:'#8b5cf6'},{en:'Orange',hex:'#f97316'},{en:'Pink',hex:'#fb7185'},{en:'Cyan',hex:'#06b6d4'},{en:'Lime',hex:'#84cc16'},{en:'Teal',hex:'#14b8a6'}];
  const MASCOTS=[{en:'Lion',emoji:'🦁'},{en:'Monkey',emoji:'🐵'},{en:'Cat',emoji:'🐱'},{en:'Dog',emoji:'🐶'},{en:'Panda',emoji:'🐼'},{en:'Owl',emoji:'🦉'},{en:'Penguin',emoji:'🐧'},{en:'Bunny',emoji:'🐇'}];

  // ---------- Game Core ----------
  let mode='color', time=60, level=1, score=0, best=Number(localStorage.getItem('cm_best_en')||0), pair=null, timer=null, paused=true;
  function hud(){ if(mode==='color'){ $('level').textContent=level; $('time').textContent=Math.ceil(time); $('score').textContent=score; $('best').textContent=best; } else { $('levelM').textContent=level; $('timeM').textContent=Math.ceil(time); $('scoreM').textContent=score; } }

  function speak(name){
    const lang=localStorage.getItem('cm_voice')||'en'; if(lang==='off') return;
    if('speechSynthesis' in window){ const u=new SpeechSynthesisUtterance(name); u.lang=(lang==='ar'?'ar-SA':'en-US'); window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }
  }

  function nextRound(){
    if(mode==='color'){
      const w=COLORS[Math.floor(Math.random()*COLORS.length)];
      const match=Math.random()<0.55;
      const c= match ? w : COLORS[Math.floor(Math.random()*COLORS.length)];
      pair={word:w,color:c};
      $('promptWord').textContent=w.en.toUpperCase();
      $('colorBox').style.background=c.hex;
      speak(c.en);
    } else {
      const w=MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      const match=Math.random()<0.55;
      const m= match ? w : MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      pair={word:w,mascot:m};
      $('promptMascot').textContent=w.en.toUpperCase();
      $('emojiBox').textContent=m.emoji;
      speak(w.en);
    }
  }

  function tick(){ if(paused) return; time-=1; hud(); if(time<=0){ endGame(); } }

  function endGame(){
    paused=true; clearInterval(timer); play('bg_menu');
    best=Math.max(best,score); localStorage.setItem('cm_best_en', best);
    toast('Time up! Score: '+score); show('homePage');
  }

  function answer(isMatch){
    if(paused||time<=0) return;
    let ok=false;
    if(mode==='color'){ ok = (pair.word.en===pair.color.en); }
    else { ok = (pair.word.emoji===pair.mascot.emoji); }
    const fb = mode==='color' ? $('feedback') : $('feedbackM');
    if(isMatch===ok){ score++; setCoins(coins+1); play('coin'); fb.textContent='Correct!'; fb.style.color='#22c55e'; }
    else { fb.textContent='Wrong!'; fb.style.color='#ef4444'; play('error'); }
    setTimeout(()=>fb.textContent='', 600);
    hud(); nextRound();
  }

  $('btnYes').onclick=()=>answer(true);
  $('btnNo').onclick=()=>answer(false);
  $('btnYesM').onclick=()=>answer(true);
  $('btnNoM').onclick=()=>answer(false);
  $('btnRestart').onclick=()=>start('color');
  $('btnRestartM').onclick=()=>start('mascot');
  window.addEventListener('keydown', e=>{ if(e.code==='ArrowRight'||e.code==='Enter'){answer(true)} if(e.code==='ArrowLeft'){answer(false)} });

  function start(which){
    mode=which; time=parseInt($('duration').value)||60; level=1; score=0; hud(); nextRound();
    paused=false; clearInterval(timer); timer=setInterval(tick, 1000);
    stopBg(); play('bg_game');
  }

  // ---------- Leaderboard (local) ----------
  function renderLB(){ const lb=JSON.parse(localStorage.getItem('cm_lb')||'[]'); const ol=$('lbList'); ol.innerHTML=''; lb.forEach(e=>{ const li=document.createElement('li'); li.textContent=`[${e.mode}] Score ${e.score} • L${e.level} • ${new Date(e.ts).toLocaleDateString()}`; ol.appendChild(li); }); }
  function addLB(entry){ const lb=JSON.parse(localStorage.getItem('cm_lb')||'[]'); lb.push(entry); lb.sort((a,b)=>b.score-a.score); if(lb.length>10) lb.pop(); localStorage.setItem('cm_lb', JSON.stringify(lb)); renderLB(); }
})();

// === KidsPro Expanded2 Auto-append ===
if(typeof colors!=="undefined"){ colors.push(
  {name:"Red", emoji:"🟥", sound:"red.mp3"},
  {name:"Blue", emoji:"🟦", sound:"blue.mp3"},
  {name:"Yellow", emoji:"🟨", sound:"yellow.mp3"},
  {name:"Green", emoji:"🟩", sound:"green.mp3"},
  {name:"Orange", emoji:"🟧", sound:"orange.mp3"},
  {name:"Purple", emoji:"🟪", sound:"purple.mp3"},
  {name:"Pink", emoji:"🌸", sound:"pink.mp3"},
  {name:"Brown", emoji:"🟫", sound:"brown.mp3"},
  {name:"Black", emoji:"⚫", sound:"black.mp3"},
  {name:"White", emoji:"⚪", sound:"white.mp3"},
  {name:"Gray", emoji:"⬜", sound:"gray.mp3"},
  {name:"Cyan", emoji:"💧", sound:"cyan.mp3"},
  {name:"Magenta", emoji:"💟", sound:"magenta.mp3"},
  {name:"Turquoise", emoji:"🧼", sound:"turquoise.mp3"},
  {name:"Beige", emoji:"📜", sound:"beige.mp3"},
  {name:"Gold", emoji:"🥇", sound:"gold.mp3"},
  {name:"Silver", emoji:"🥈", sound:"silver.mp3"},
  {name:"Maroon", emoji:"🧣", sound:"maroon.mp3"},
  {name:"Olive", emoji:"🫒", sound:"olive.mp3"},
  {name:"Navy", emoji:"🧢", sound:"navy.mp3"},
  {name:"Lime", emoji:"🍋", sound:"lime.mp3"},
  {name:"Teal", emoji:"🦚", sound:"teal.mp3"},
  {name:"Indigo", emoji:"🔮", sound:"indigo.mp3"},
  {name:"Violet", emoji:"💜", sound:"violet.mp3"},
  {name:"Peach", emoji:"🍑", sound:"peach.mp3"}
); }
if(typeof mascots!=="undefined"){ mascots.push(
  {name:"Cat", emoji:"🐱", sound:"cat.mp3"},
  {name:"Dog", emoji:"🐶", sound:"dog.mp3"},
  {name:"Rabbit", emoji:"🐰", sound:"rabbit.mp3"},
  {name:"Hamster", emoji:"🐹", sound:"hamster.mp3"},
  {name:"Parrot", emoji:"🦜", sound:"parrot.mp3"},
  {name:"Goldfish", emoji:"🐠", sound:"goldfish.mp3"},
  {name:"Lion", emoji:"🦁", sound:"lion.mp3"},
  {name:"Tiger", emoji:"🐯", sound:"tiger.mp3"},
  {name:"Elephant", emoji:"🐘", sound:"elephant.mp3"},
  {name:"Giraffe", emoji:"🦒", sound:"giraffe.mp3"},
  {name:"Zebra", emoji:"🦓", sound:"zebra.mp3"},
  {name:"Bear", emoji:"🐻", sound:"bear.mp3"},
  {name:"Fox", emoji:"🦊", sound:"fox.mp3"},
  {name:"Wolf", emoji:"🐺", sound:"wolf.mp3"},
  {name:"Monkey", emoji:"🐵", sound:"monkey.mp3"},
  {name:"Panda", emoji:"🐼", sound:"panda.mp3"},
  {name:"Penguin", emoji:"🐧", sound:"penguin.mp3"},
  {name:"Dolphin", emoji:"🐬", sound:"dolphin.mp3"},
  {name:"Whale", emoji:"🐳", sound:"whale.mp3"},
  {name:"Shark", emoji:"🦈", sound:"shark.mp3"},
  {name:"Turtle", emoji:"🐢", sound:"turtle.mp3"},
  {name:"Octopus", emoji:"🐙", sound:"octopus.mp3"},
  {name:"Seal", emoji:"🦭", sound:"seal.mp3"},
  {name:"Frog", emoji:"🐸", sound:"frog.mp3"},
  {name:"Crocodile", emoji:"🐊", sound:"crocodile.mp3"},
  {name:"Eagle", emoji:"🦅", sound:"eagle.mp3"},
  {name:"Owl", emoji:"🦉", sound:"owl.mp3"},
  {name:"Falcon", emoji:"🦅", sound:"falcon.mp3"},
  {name:"Peacock", emoji:"🦚", sound:"peacock.mp3"},
  {name:"Flamingo", emoji:"🦩", sound:"flamingo.mp3"},
  {name:"Duck", emoji:"🦆", sound:"duck.mp3"},
  {name:"Goose", emoji:"🪿", sound:"goose.mp3"},
  {name:"Chicken", emoji:"🐔", sound:"chicken.mp3"},
  {name:"Rooster", emoji:"🐓", sound:"rooster.mp3"},
  {name:"Horse", emoji:"🐴", sound:"horse.mp3"},
  {name:"Cow", emoji:"🐮", sound:"cow.mp3"},
  {name:"Sheep", emoji:"🐑", sound:"sheep.mp3"},
  {name:"Goat", emoji:"🐐", sound:"goat.mp3"},
  {name:"Pig", emoji:"🐷", sound:"pig.mp3"},
  {name:"Deer", emoji:"🦌", sound:"deer.mp3"},
  {name:"Hippopotamus", emoji:"🦛", sound:"hippopotamus.mp3"},
  {name:"Rhinoceros", emoji:"🦏", sound:"rhinoceros.mp3"},
  {name:"Kangaroo", emoji:"🦘", sound:"kangaroo.mp3"},
  {name:"Koala", emoji:"🐨", sound:"koala.mp3"},
  {name:"Camel", emoji:"🐪", sound:"camel.mp3"},
  {name:"Leopard", emoji:"🐆", sound:"leopard.mp3"},
  {name:"Cheetah", emoji:"🐆", sound:"cheetah.mp3"},
  {name:"Squirrel", emoji:"🐿️", sound:"squirrel.mp3"},
  {name:"Bat", emoji:"🦇", sound:"bat.mp3"},
  {name:"Bee", emoji:"🐝", sound:"bee.mp3"},
  {name:"Butterfly", emoji:"🦋", sound:"butterfly.mp3"},
  {name:"Ant", emoji:"🐜", sound:"ant.mp3"},
  {name:"Ladybug", emoji:"🐞", sound:"ladybug.mp3"},
  {name:"Mouse", emoji:"🐭", sound:"mouse.mp3"},
  {name:"Rat", emoji:"🐀", sound:"rat.mp3"},
  {name:"Hedgehog", emoji:"🦔", sound:"hedgehog.mp3"},
  {name:"Lizard", emoji:"🦎", sound:"lizard.mp3"},
  {name:"Snake", emoji:"🐍", sound:"snake.mp3"},
  {name:"Chameleon", emoji:"🦎", sound:"chameleon.mp3"},
  {name:"Crab", emoji:"🦀", sound:"crab.mp3"},
  {name:"Lobster", emoji:"🦞", sound:"lobster.mp3"},
  {name:"Jellyfish", emoji:"🎐", sound:"jellyfish.mp3"},
  {name:"Starfish", emoji:"⭐", sound:"starfish.mp3"}
); }
