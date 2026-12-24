import {hasReward,clockUnlocked,award,reset,storageOK} from './progress.js?v=3';
const $=id=>document.getElementById(id);
const shapes=[['△','Triangle'],['○','Circle'],['□','Square'],['◇','Diamond']];
const windShapeColors=['orange','purple','blue','green'];
// Story countdown only. The homepage announcement calendar is independent.
const VALENTINE_SIGNAL_TARGET=Date.parse('2027-02-14T00:00:00-05:00');
let signalInterval=null;
const places={
 pumpkin:{name:'Pumpkin Patch',reward:'Geometric Crystal',icon:'🎃',description:'Whirl keeps changing the pumpkins! Use repeating shape patterns to help the Shape Citizen.',story:'pumpkin-story.webp',alt:'Four scenes: Olivia and Trevor arrive in the pumpkin village, meet a Shape Citizen, watch the pumpkins change into geometric solids, and encounter Whirl.',caption:'The twins find a Shape Citizen moving pumpkins. When Whirl arrives, the pumpkins change into impossible forms. Can you restore the pattern?'},
 forest:{name:'Reversed Forest',reward:'Seasonal Leaf',icon:'🍃',description:'The trees are changing in reverse. Help this storybook forest remember the order of the four seasons.',story:'forest-story.webp',alt:'Four scenes in the enchanted forest as the twins investigate the changing leaves and Whirl’s magic.',caption:'The leaves are changing in reverse. Olivia and Trevor need to put the tree’s story back in order.'},
 windmill:{name:'Wandering Windmill',reward:'Golden Gear',icon:'⚙️',description:'The windmill is behaving strangely. Match the shapes on the sails to set it right.',story:'windmill-story.webp',alt:'Four scenes of the twins exploring a magical autumn windmill and its changing shapes.',caption:'Whirl has scrambled the windmill’s shapes. The twins discover that matching shapes can steady its sails.'},
 clock:{name:'Great Seasonal Clock',icon:'🕰️',description:'The three treasures can restore the clock. Install them, arrange the seasons, and activate the golden dial.',story:'clock-story.webp',alt:'Four scenes of the twins visiting the Great Seasonal Clock and discovering its secret.',caption:'The collected treasures fit the clock. Its seasonal face holds the secret to the changing seasons.'}
};
// Existing storyboard art is presented as individual comic panels, not a tiny production sheet.
// Crop boxes are percentages of the original asset. Captions provide the visual context in text.
const comicLayouts={
 pumpkin:[[.3,.3,49.1,49],[50.6,.3,49.1,49],[.3,50.6,49.1,49],[50.6,50.6,49.1,49]],
 forest:[[.3,9.3,24.6,28.1],[26,9.3,24,28.1],[51,9.3,24,28.1],[76,9.3,23.7,28.1]],
 windmill:[[.3,9.1,24.6,25],[26,9.1,24,25],[51,9.1,24,25],[76,9.1,23.7,25]],
 clock:[[.3,8,24.5,25],[25.8,8,26.3,25],[53,8,21.7,25],[75.6,8,24.1,25]]
};
const comicCaptions={
 pumpkin:[
  'Olivia and Trevor walk into Pumpkin Patch, a village full of autumn decorations.',
  'A Shape Citizen is moving pumpkins. “Look at all these pumpkins!” says Trevor.',
  'Suddenly, the pumpkins change into unusual shapes. The twins stare in surprise.',
  'Whirl appears in a swirl of leaves. “Yesterday is boring!” Help the twins find the shape that comes next in each pattern.'
 ],
 forest:[
  'The twins reach Reversed Forest. Something feels strange about the trees.',
  'A Shape Citizen points to a tree covered in snow, green leaves and blossoms. “The seasons are all mixed up!”',
  'Whirl circles the forest. “Let’s mix up the seasons and see what happens!”',
  'The Shape Citizen asks for help. Put the four seasons in order, beginning with spring.'
 ],
 windmill:[
  'Olivia and Trevor arrive at the Wandering Windmill, high above the valley.',
  'A Shape Citizen explains that the windmill’s sails have fallen out of their pattern.',
  'Whirl twirls around the windmill. The sails have shapes that no longer match.',
  '“Can you help?” Tap each sail until its two shapes match. A matching sail will glow and lock.'
 ],
 clock:[
  'The twins reach the Great Seasonal Clock with their three treasures.',
  'The Shape Citizen explains how the Geometric Crystal, Seasonal Leaf and Golden Gear fit into the clock.',
  'Whirl appears for one last challenge. “Can you solve the final equation?”',
  'Olivia and Trevor are ready! Install the treasures in their matching slots, arrange the seasons clockwise, and turn the golden dial to the star.'
 ]
};
function storyImageSource(id,i){return 'assets/comics/'+id+'-'+(i+1)+'.webp'}
const patterns=[
 [[[0,1,0,1,0],1],[[2,1,0,2,1],0]],
 [[[0,0,1,0,0],1],[[2,1,1,2,1],1],[[3,0,1,3,0],1]],
 [[[0,1,2,0,1],2],[[0,1,1,2,2,2,0,1],1],[[3,2,1,0,3,2],1]]
];
const stages=[['🌷','Spring'],['☀️','Summer'],['🍁','Autumn'],['❄️','Winter']];
let active=null,lastFocus=null,level=0,step=0,order=[],sailValues=[],sailLocks=[],installed=new Set(),selectedTreasure=null,clockStage=0,clockOrder=[],dialAngle=90,challengeStarted=false;
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function button(text,onClick,cls){const n=node('button',text,cls);n.type='button';n.addEventListener('click',onClick);return n}
function updateStorageWarning(){$('storage-warning').hidden=storageOK()}
function showFeedback(text){stopReading();$('feedback').textContent=text;updateStorageWarning()}
function animateGame(el,frames,options){if(el?.animate&&typeof matchMedia==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate(frames,options)}
function renderValley(){
 updateStorageWarning();
 $('treasures').replaceChildren();$('destinations').replaceChildren();
 let count=0;
 for(const [id,p] of Object.entries(places)){
  const earned=hasReward(id);if(p.reward){if(earned)count++; const t=node('span',(earned?'✓ ':'◇ ')+p.reward,'treasure'+(earned?' earned':''));$('treasures').append(t)}
  const locked=id==='clock'&&!clockUnlocked();
  const b=button((locked?'🔒':p.icon)+' '+p.name+(earned?' ✓':''),()=>visit(id,b));b.dataset.destination=id;
  if(locked)b.setAttribute('aria-describedby','clock-lock-hint');
  $('destinations').append(b);
 }
 const hint=node('p',count+' of 3 treasures collected. '+(clockUnlocked()?'The clock is unlocked!':'Collect all three to unlock the clock.'),'progress-note');
 hint.id='clock-lock-hint';$('treasures').prepend(hint);
 for(const b of document.querySelectorAll('[data-place]')){
  const id=b.dataset.place, locked=id==='clock'&&!clockUnlocked();
  b.textContent=locked?'🔒':hasReward(id)?'✓':places[id].icon;
  b.setAttribute('aria-label',(locked?'Locked: ':'Visit ')+places[id].name+(hasReward(id)?', restored':''));
 }
}
function valley(){
 stopReading();stopSignalTimer();
 $('location').hidden=true;$('ending').hidden=true;$('valley').hidden=false;
 $('reset-confirm').hidden=true;renderValley();
 const target=lastFocus?.dataset?.place?document.querySelector('[data-place="'+lastFocus.dataset.place+'"]'):
 lastFocus?.dataset?.destination?document.querySelector('[data-destination="'+lastFocus.dataset.destination+'"]'):$('valley-title');
 target?.focus();
}
function visit(id,b){
 if(id==='clock'&&!clockUnlocked()){$('notice').textContent='Collect all three treasures to unlock the Great Seasonal Clock.';return}
 lastFocus=b;active=id;level=Number($('level').value);step=0;order=[];resetWind();installed=new Set();selectedTreasure=null;clockStage=0;clockOrder=[];dialAngle=[270,180,90][level];challengeStarted=false;
 $('notice').textContent='';$('valley').hidden=true;$('ending').hidden=true;$('location').hidden=false;
 const p=places[id];$('location-title').textContent=p.name;$('location-description').textContent=p.description;
 $('challenge').replaceChildren();showFeedback('');renderComic(id);showComic(false);$('location-title').focus();
}
function renderComic(id){
 const container=$('comic-panels');container.replaceChildren();
 comicLayouts[id].forEach(([x,y,w,h],i)=>{
  const panel=node('figure',undefined,'comic-panel');
  const crop=node('div',undefined,'comic-art');crop.style.aspectRatio=String((w*1672)/(h*941));
  const image=node('img');image.alt='';image.src=storyImageSource(id,i);
  image.style.width='100%';image.style.height='100%';image.style.left='0';image.style.top='0';
  crop.append(image);panel.append(crop,node('figcaption',comicCaptions[id][i]));container.append(panel);
 });
}
function showComic(focus=true){
 stopReading();stopSignalTimer();
 $('comic-intro').hidden=false;$('play-area').hidden=true;
 $('start-challenge').textContent=challengeStarted?'Continue challenge →':'Start challenge →';
 if(focus)$('comic-title').focus();
}
function startChallenge(){
 stopReading(); $('comic-intro').hidden=true;$('play-area').hidden=false;
 if(!challengeStarted){challengeStarted=true;render()}else if(active==='clock'&&clockStage===3)startSignalTimer();
 $('challenge-title').focus();
}
function complete(){
 award(active);
 const p=places[active], board=$('challenge');
 showFeedback(active==='clock'?'The Great Seasonal Clock is restored!':'Well done! You earned the '+p.reward+'.');
 const panel=node('div',undefined,'completion');panel.append(node('span',active==='clock'?'✦':p.icon,'reward-icon'),node('h3',active==='clock'?'Clock restored!':p.reward+' earned!'));
 panel.append(button(active==='clock'?'Reveal the clock’s secret':'Return to Autumn Valley',active==='clock'?ending:valley));
 board.replaceChildren(panel);panel.querySelector('button').focus();
}
function ending(){stopReading();$('location').hidden=true;$('ending').hidden=false;$('ending-title').focus()}
function render(){
 stopReading();stopSignalTimer();
 const board=$('challenge');board.replaceChildren();board.className='';
 if(active==='pumpkin')renderPumpkin(board);
 else if(active==='forest')renderForest(board);
 else if(active==='windmill')renderWindmill(board);
 else if(active==='clock')renderClock(board);
}
function renderPumpkin(board){
 const [seq,answer]=patterns[level][step];
 board.append(node('h3','What shape comes next?'),node('p','Pattern '+(step+1)+' of '+patterns[level].length));
 const row=node('div',undefined,'pattern');row.setAttribute('aria-label','Pattern: '+seq.map(i=>shapes[i][1]).join(', ')+', what comes next?');
 seq.forEach(i=>{const tile=node('span',shapes[i][0],'pumpkin-tile');tile.setAttribute('aria-hidden','true');row.append(tile)});
 row.append(node('span','?','pumpkin-tile unknown'));board.append(row);
 const choices=node('div',undefined,'choices');
 shapes.forEach(([symbol,label],i)=>choices.append(button(symbol+' '+label,()=>{
  if(i!==answer){showFeedback('Look for the part that repeats, or the way the groups grow. Try again!');return}
  if(++step===patterns[level].length){complete();return}showFeedback('Correct! Try the next pattern.');render();$('challenge').querySelector('button').focus();
 })));board.append(choices);
}
function renderForest(board){
 board.append(node('h3','Put the seasons in order.'),node('p','Start with spring, then choose the next season. The four-season cycle repeats. Seasonal changes look different in different places.'));
 const row=node('div',undefined,'forest-sequence');for(let i=0;i<4;i++){const tile=node('span',order[i]===undefined?'?':stages[order[i]][1],'forest-tile');row.append(tile)}board.append(row);
 const choices=node('div',undefined,'choices');[2,0,3,1].filter(i=>!order.includes(i)).forEach(i=>choices.append(button(stages[i][0]+' '+stages[i][1],()=>{
  if(i!==order.length){showFeedback('Think about which season comes next. Try again.');return}
  order.push(i);if(order.length===4){complete();return}showFeedback('Correct! Choose the next stage.');render();$('challenge').querySelector('button').focus();
 })));board.append(choices);
}
const windTargets=[[1,0,2,3],[3,1,0,2],[2,3,1,0]];
const sailPositions=['Top','Right','Bottom','Left'];
function resetWind(){
 const targets=windTargets[step];
 sailValues=targets.map((value,i)=>(value+1+(i+step+level)%Math.min(3,level+1))%4);
 sailLocks=targets.map(()=>false);
}
function renderWindmill(board){
 const targets=windTargets[step], matched=sailLocks.filter(Boolean).length, allMatched=matched===4;
 board.classList.toggle('windmill-challenge',true);
 board.append(node('h3','Mechanism '+(step+1)+' of 3','wind-heading'),node('p','Tap a sail to match its two shapes.','puzzle-instruction'));
 const wind=node('div',undefined,'windmill-puzzle');
 const sails=node('div',undefined,'sails');
 for (let i=0;i<4;i++){
  const tree=node('span',undefined,'wind-tree tree-'+i);tree.setAttribute('aria-hidden','true');sails.append(tree);
 }
 const positions=['north','east','south','west'];
 targets.forEach((target,i)=>{
  const locked=sailLocks[i];
  const b=button('',()=>{
   if(sailLocks[i])return;
   sailValues[i]=(sailValues[i]+1)%shapes.length;
   sailLocks[i]=sailValues[i]===targets[i];
   const count=sailLocks.filter(Boolean).length;
   if(count===4&&step===2)award('windmill');
   showFeedback(count===4?(step===2?'Windmill restored! Golden Gear earned!':'Perfect alignment!'):sailLocks[i]?'Matched! That sail is locked.':'Keep tapping to match the two shapes.');
   render();
   const next=count===4?$('advance-wind'):$('sail-'+(sailLocks[i]?sailLocks.findIndex(v=>!v):i));
   next?.focus();
  },'sail sail--'+positions[i]+' shape-color-'+windShapeColors[sailValues[i]]+(locked?' matched':''));
  b.id='sail-'+i;b.disabled=locked;
  b.setAttribute('aria-label',sailPositions[i]+' sail. Target '+shapes[target][1]+', changing shape '+shapes[sailValues[i]][1]+(locked?'. Matched and locked.':'. Tap to change.'));
  const fixed=node('span',shapes[target][0],'sail-shape fixed-shape shape-color-'+windShapeColors[target]);
  const moving=node('span',shapes[sailValues[i]][0],'sail-shape moving-shape shape-color-'+windShapeColors[sailValues[i]]);
  fixed.setAttribute('aria-hidden','true');moving.setAttribute('aria-hidden','true');
  b.append(fixed,moving);
  if(locked){const mark=node('span','✓','sail-check');mark.setAttribute('aria-hidden','true');b.append(mark)}
  sails.append(b);
 });
 const hub=node('div',allMatched?'✓':'✦','wind-hub'+(allMatched?' restored':''));
 hub.setAttribute('aria-hidden','true');sails.append(hub);wind.append(sails);board.append(wind);
 board.append(node('p',matched+' of 4 sails matched','wind-count'));
 if(allMatched){
  board.append(node('h3',step===2?'Windmill restored! ⚙️':'✨ Perfect alignment!','puzzle-success'));
  if(step===2)board.append(node('p','Golden Gear earned!'));
  const b=button(step===2?'Return to Autumn Valley':'Next mechanism',()=>{
   if(step===2){valley();return}
   step++;resetWind();showFeedback('Match the four new pairs.');render();$('sail-0').focus();
  },'puzzle-next');b.id='advance-wind';board.append(b);
 }
 const restart=button('Restart windmill',()=>{step=0;resetWind();showFeedback('Windmill restarted.');render();$('sail-0')?.focus()},'puzzle-restart secondary');restart.id='restart-windmill';board.append(restart);
}
const treasures=[
 {id:'pumpkin',name:'Geometric Crystal',icon:'◆',color:'crystal'},
 {id:'forest',name:'Seasonal Leaf',icon:'🍃',color:'leaf'},
 {id:'windmill',name:'Golden Gear',icon:'⚙',color:'gear'}
];
function clockSteps(board){
 const steps=node('ol',undefined,'clock-steps');
 ['Components','Seasons','Activation'].forEach((label,i)=>{
  const item=node('li',undefined,i<clockStage?'done':i===clockStage?'current':'');
  if(i===clockStage)item.setAttribute('aria-current','step');
  const number=node('span',i<clockStage?'✓':String(i+1),'step-num');
  item.append(number,node('span',label));steps.append(item);
 });
 board.append(steps);
}
function advanceClock(stage){
 clockStage=stage;showFeedback('');render();$('clock-stage-title')?.focus();
}
function clockTitle(board,label,description){
 const h=node('h3',label);h.id='clock-stage-title';h.setAttribute('tabindex','-1');board.append(h,node('p',description,'puzzle-instruction'));
}
function treasureSymbol(t){const s=node('span',t.icon,'treasure-symbol '+t.color);s.setAttribute('aria-hidden','true');return s}
function renderClock(board){
 board.classList.toggle('seasonal-clock-challenge',true);
 clockSteps(board);
 if(clockStage===0){
  clockTitle(board,'Add the components','Choose a treasure, then tap its matching clock slot.');
  const cabinet=node('div',undefined,'clock-cabinet');
  const arch=node('div',undefined,'cabinet-arch');
  const smallClock=node('span','🕒','cabinet-clock');smallClock.setAttribute('aria-hidden','true');arch.append(node('span','✦ ✧','cabinet-stars'),smallClock,node('span','✧ ✦','cabinet-stars'));cabinet.append(arch);
  const slots=node('div',undefined,'component-slots');
  treasures.forEach(t=>{
   const done=installed.has(t.id);
   const slot=button('',()=>{
    if(done)return;
    if(!selectedTreasure){showFeedback('Choose a treasure from below first.');$('treasure-'+treasures.find(x=>!installed.has(x.id)).id)?.focus();return}
    if(selectedTreasure!==t.id){showFeedback('That treasure does not fit here. Find its matching symbol.');return}
    installed.add(t.id);selectedTreasure=null;showFeedback(installed.size===3?'All three components are installed!':t.name+' installed!');
    render();
    animateGame($('slot-'+t.id)?.querySelector('.treasure-symbol'),[{transform:'scale(.35)',opacity:.3},{transform:'scale(1.22)',opacity:1},{transform:'scale(1)',opacity:1}],{duration:360,easing:'ease-out'});
    if(installed.size===3)$('clock-next')?.focus();else $('treasure-'+treasures.find(x=>!installed.has(x.id)).id)?.focus();
   },'component-slot'+(done?' installed':''));
   slot.id='slot-'+t.id;slot.disabled=done;
   slot.setAttribute('aria-label',t.name+' slot: '+(done?'Installed':'Empty'));
   slot.append(treasureSymbol(t),node('span',done?'✓ Installed':'Empty','slot-state'));
   slots.append(slot);
  });
  cabinet.append(slots,node('p',installed.size+'/3 components installed','component-count'));board.append(cabinet);
  const tray=node('div',undefined,'treasure-tray');
  treasures.forEach(t=>{
   const done=installed.has(t.id),selected=selectedTreasure===t.id;
   const b=button('',()=>{
    if(done)return;
    selectedTreasure=t.id;showFeedback(t.name+' selected. Tap its matching clock slot.');render();$('treasure-'+t.id)?.focus();
   },'treasure-card'+(selected?' selected':'')+(done?' used':''));
   b.id='treasure-'+t.id;b.disabled=done;b.setAttribute('aria-pressed',String(selected));
   b.setAttribute('aria-label',t.name+(done?', installed':selected?', selected':''));
   b.append(treasureSymbol(t),node('span',t.name),node('span',done?'✓ Installed':selected?'Selected':'Tap to select','treasure-state'));
   tray.append(b);
  });
  board.append(tray);
  if(installed.size===3){const b=button('Arrange the seasons',()=>advanceClock(1),'puzzle-next');b.id='clock-next';board.append(b)}
  else if(!selectedTreasure)board.append(node('p','Your treasures are ready!','puzzle-hint'));
 }else if(clockStage===1){
  clockTitle(board,'Arrange the seasons','Begin with spring and complete the cycle clockwise.');
  const face=node('div',undefined,'season-quadrants');
  for(let i=0;i<4;i++){
   const matched=clockOrder.includes(i);
   const cell=node('div',undefined,'season-quadrant q-'+i+(matched?' season-'+i:''));cell.setAttribute('aria-label','Position '+(i+1)+': '+(matched?stages[i][1]:'Empty'));
   const icon=node('span',matched?stages[i][0]:'?','season-icon');icon.setAttribute('aria-hidden','true');
   cell.append(icon,node('span',matched?stages[i][1]:String(i+1)));face.append(cell);
  }
  board.append(face);
  const options=node('div',undefined,'season-options');
  [2,0,3,1].forEach(i=>{
   const b=button(stages[i][0]+' '+stages[i][1],()=>{
    if(i!==clockOrder.length){showFeedback('Not quite. Which season comes next? Try again.');return}
    clockOrder.push(i);showFeedback(clockOrder.length===4?'The four seasons are in order!':'That’s right! What comes next?');render();
    if(clockOrder.length===4)$('clock-next')?.focus();else $('season-choice-'+[2,0,3,1].find(x=>!clockOrder.includes(x)))?.focus();
   },'season-option');b.id='season-choice-'+i;b.disabled=clockOrder.includes(i);options.append(b);
  });
  board.append(options);
  if(clockOrder.length===4){const b=button('Activate the clock',()=>advanceClock(2),'puzzle-next');b.id='clock-next';board.append(b)}
 }else if(clockStage===2){
  clockTitle(board,'Activate the clock','Tap the golden dial until its arrow meets the star.');
  const aligned=dialAngle===0;
  const frame=node('div',undefined,'activation-face'+(aligned?' aligned':''));
  for(let i=0;i<4;i++){
   const quadrant=node('div',undefined,'activation-season q-'+i+' season-'+i);
   quadrant.append(node('span',stages[i][0],'activation-icon'),node('span',stages[i][1],'activation-label'));frame.append(quadrant);
  }
  const star=node('span','★','activation-star');star.setAttribute('aria-label','Target star at the top');frame.append(star);
  const directions=['up','right','down','left'];
  const dial=button('',()=>{
   const previousAngle=dialAngle;dialAngle=(dialAngle+90)%360;
   if(dialAngle===0){award('clock');showFeedback('Dial aligned. The seasons are restored!')}
   else showFeedback('Keep turning the dial until the arrow points to the star.');
   render();
   animateGame($('clock-dial')?.querySelector('.dial-arrow'),[{transform:'rotate('+previousAngle+'deg)'},{transform:'rotate('+(previousAngle+90)+'deg)'}],{duration:230,easing:'ease-out'});
   if(dialAngle===0)$('investigate-chime')?.focus();else $('clock-dial')?.focus();
  },'golden-dial');dial.id='clock-dial';dial.disabled=aligned;
  dial.setAttribute('aria-label','Golden dial, arrow points '+directions[dialAngle/90]+(aligned?', aligned':'. Tap to rotate clockwise'));
  const arrow=node('span',undefined,'dial-arrow');arrow.setAttribute('aria-hidden','true');arrow.style.transform='rotate('+dialAngle+'deg)';dial.append(arrow);frame.append(dial);board.append(frame);
  board.append(node('p',aligned?'✓ Dial aligned':'Arrow points '+directions[dialAngle/90]+'.','puzzle-hint'));
  if(aligned){board.append(node('h3','✨ The seasons are restored!','puzzle-success'));const b=button('Investigate the mysterious chime',()=>{clockStage=3;showFeedback('');render();$('breach-heading')?.focus()},'puzzle-next');b.id='investigate-chime';board.append(b)}
 }else{
  const panel=node('div',undefined,'breach-panel');
  const portal=node('div',undefined,'portal-art');portal.setAttribute('aria-hidden','true');for(let i=0;i<4;i++)portal.append(node('span',undefined,'portal-ring portal-'+i));portal.append(node('span','ϟ','portal-crack'));panel.append(portal);
  panel.append(node('p','UNKNOWN DIMENSIONAL SIGNAL','signal-label'));
  const timer=node('div',undefined,'signal-time');timer.id='signal-countdown';timer.setAttribute('role','timer');timer.setAttribute('aria-live','off');
  panel.append(node('p','Valentine’s Day · February 14, 2027','signal-date'),timer);
  const heading=node('h3','Second dimensional breach detected');heading.id='breach-heading';heading.setAttribute('tabindex','-1');panel.append(heading,node('p','“Trevor… I don’t think this clock was only counting the seasons.” — Olivia','breach-quote'),node('p','The adventure continues…','puzzle-success'));
  board.append(panel,button('Return to Autumn Valley',valley,'puzzle-next'));startSignalTimer();
 }
 const restart=button('Restart clock challenge',()=>{installed=new Set();selectedTreasure=null;clockOrder=[];dialAngle=[270,180,90][level];advanceClock(0)},'puzzle-restart secondary');restart.id='restart-clock';board.append(restart);
}
function stopSignalTimer(){
 if(signalInterval!==null){clearInterval(signalInterval);signalInterval=null}
}
function signalRemaining(now=Date.now()){
 const seconds=Math.max(0,Math.ceil((VALENTINE_SIGNAL_TARGET-now)/1000));
 const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
 return {seconds,values};
}
function updateSignalTimer(){
 const timer=$('signal-countdown');if(!timer){stopSignalTimer();return false}
 const {seconds,values}=signalRemaining();
 if(!seconds){timer.textContent='Valentine’s Day has arrived!';timer.setAttribute('aria-label','Valentine’s Day has arrived.');stopSignalTimer();return false}
 const labels=['days','hours','minutes','seconds'];
 timer.replaceChildren();
 values.forEach((value,i)=>{
  const unit=node('span',undefined,'signal-unit');
  unit.append(node('span',String(value).padStart(2,'0'),'signal-number'),node('span',labels[i],'signal-unit-label'));timer.append(unit);
 });
 timer.setAttribute('aria-label',values.map((v,i)=>v+' '+labels[i]).join(', ')+' until Valentine’s Day');
 return true;
}
function startSignalTimer(){
 stopSignalTimer();
 if(updateSignalTimer())signalInterval=setInterval(updateSignalTimer,1000);
}
// Isla is the default, user-initiated local recording. A separate installed-device
// reader retains dynamic puzzle details; no online speech service is contacted.
let reading=false, readingRun=0, currentSpeech=null,currentAudio=null,readingKind=null;
function readingAudioSource(key){return 'assets/reading/'+key+'.mp3?v=isla-20261224'}
function readingAudioKey(){
 if(!$('valley').hidden)return 'valley';
 if(!$('ending').hidden)return null;
 if(!$('comic-intro').hidden)return 'comic-'+active;
 if($('challenge').querySelector('.completion'))return 'complete-'+active;
 if(active==='clock')return 'clock-'+clockStage;
 if(active==='windmill'&&sailLocks.every(Boolean)&&step===2)return 'complete-windmill';
 return active;
}
function playRecorded(){
 const key=readingAudioKey();
 if(!key){startDeviceReading();return}
 if(typeof Audio==='undefined'){readerUI('Isla’s recording is unavailable. Try Read current details or your device’s reading tools.');return}
 let media;
 try{
  media=new Audio(readingAudioSource(key));currentAudio=media;
  media.preservesPitch=true;media.webkitPreservesPitch=true;
  media.playbackRate=Number($('level').value)===0?.85:1;
  reading=true;readingKind='recorded';readerUI();const run=++readingRun;
  const failed=()=>{if(run===readingRun){stopReading();readerUI('Isla’s recording could not play. Tap Read aloud to retry or Read current details.')}};
  media.onended=()=>{if(run===readingRun){reading=false;readingKind=null;currentAudio=null;readerUI()}};
  media.onerror=failed;
  const result=media.play();if(result?.catch)result.catch(failed);
 }catch{stopReading();readerUI('Isla’s recording could not play. Tap Read aloud to retry or Read current details.')}
}
function readerUI(message=''){
 const b=$('read-aloud'), d=$('read-details');
 const r=reading&&readingKind==='recorded', c=reading&&readingKind==='device';
 b.textContent=r?'■ Stop reading':'🔊 Read aloud';
 b.setAttribute('aria-pressed',String(r));
 d.textContent=c?'■ Stop details':'Read current details';
 d.setAttribute('aria-pressed',String(c));
 $('reader-status').textContent=message;
}
function stopReading(){
 const wasDevice=reading&&readingKind==='device';reading=false;readingKind=null;readingRun++;currentSpeech=null;
 if(currentAudio){currentAudio.pause();currentAudio=null}
 if(wasDevice&&typeof speechSynthesis!=='undefined')speechSynthesis.cancel();
 readerUI();
}
function narration(){
 if(!$('valley').hidden)return ['Explore Autumn Valley. Olivia and Trevor have arrived in an enchanted valley. Whirl, the Season Spinner, has scrambled the seasons!','Visit Pumpkin Patch, Reversed Forest, or Wandering Windmill in any order. Read the comics and solve the puzzles. Collect three treasures to unlock the Great Seasonal Clock.','Yesterday is boring. Let’s try tomorrow! says Whirl.', $('treasures').querySelector('.progress-note')?.textContent||'Choose a location to begin.'];
 if(!$('ending').hidden)return ['The valley is restored! Whirl watches the clock settle. Perhaps patterns aren’t so boring after all.','A hidden compartment opens. The clock reveals a countdown to a second dimensional breach. The adventure continues.'];
 if(!active)return [];
 if(!$('comic-intro').hidden)return [places[active].name,...comicCaptions[active],'When you are ready, tap Start challenge.'];
 const feedback=$('feedback').textContent.trim();
 let lines=[places[active].name];
 if($('challenge').querySelector('.completion')){
  lines.push(places[active].reward+' earned! Return to Autumn Valley.');
 }else if(active==='pumpkin'){
  const [seq]=patterns[level][step];
  lines.push('What shape comes next? Pattern '+(step+1)+' of '+patterns[level].length+'.', seq.map(i=>shapes[i][1]).join(', ')+'. What comes next?', 'Choose triangle, circle, square, or diamond.');
 }else if(active==='forest'){
  lines.push('Put the seasons in order. Start with spring, then choose the next season. The four-season cycle repeats. Seasonal changes look different in different places.');
  if(order.length)lines.push('You have placed '+order.map(i=>stages[i][1]).join(', ')+'.');
 }else if(active==='windmill'){
  lines.push('Mechanism '+(step+1)+' of 3. Tap a sail to match its two shapes.');
  windTargets[step].forEach((target,i)=>lines.push(sailPositions[i]+' sail: '+shapes[target][1]+' and '+shapes[sailValues[i]][1]+(sailLocks[i]?', matched.':'.')));
  const count=sailLocks.filter(Boolean).length;lines.push(count+' of 4 sails matched.');
  if(count===4)lines.push(step===2?'Windmill restored! Golden Gear earned. Return to Autumn Valley.':'Perfect alignment! Tap Next mechanism.');
 }else if(clockStage===0){
  lines.push('Add the components. Choose a treasure, then tap its matching clock slot.',installed.size+' of 3 components installed.');
  if(installed.size===3)lines.push('Tap Arrange the seasons.');
  else lines.push(...treasures.filter(t=>!installed.has(t.id)).map(t=>t.name+(selectedTreasure===t.id?', selected.':'.')));
 }else if(clockStage===1){
  lines.push('Arrange the seasons. Begin with spring and complete the cycle clockwise.');
  if(clockOrder.length)lines.push('You have placed '+clockOrder.map(i=>stages[i][1]).join(', ')+'.');
  if(clockOrder.length===4)lines.push('Tap Activate the clock.');
 }else if(clockStage===2){
  lines.push('Activate the clock. Tap the golden dial until its arrow meets the star.',dialAngle===0?'Dial aligned. The seasons are restored! Tap Investigate the mysterious chime.':'The arrow points '+['up','right','down','left'][dialAngle/90]+'.');
 }else{
  lines.push('Unknown dimensional signal. Valentine’s Day, February fourteenth, twenty twenty-seven.');
  const {seconds,values}=signalRemaining();
  lines.push(seconds?values[0]+' days, '+values[1]+' hours, and '+values[2]+' minutes remaining.':'Valentine’s Day has arrived!');
  lines.push('Second dimensional breach detected. Trevor, I don’t think this clock was only counting the seasons, says Olivia. The adventure continues.');
 }
 if(feedback)lines.push(feedback);
 return lines.filter(Boolean);
}
function startReading(){
 if(reading&&readingKind==='recorded'){stopReading();return}
 if(reading)stopReading();
 playRecorded();
}
function startDeviceReading(){
 if(reading&&readingKind==='device'){stopReading();return}
 if(reading)stopReading();
 const unavailable='A local device voice is unavailable. Use Read aloud for Isla or your device’s screen reader for current details.';
 if(typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined'){readerUI(unavailable);return}
 let voices;
 try{voices=speechSynthesis.getVoices().filter(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang))}
 catch{readerUI(unavailable);return}
 const voice=voices.find(v=>/^en[-_]US$/i.test(v.lang)&&v.default)||voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices[0];
 if(!voice){readerUI(unavailable);return}
 const lines=narration();if(!lines.length)return;
 reading=true;readingKind='device';readerUI();const run=++readingRun;
 const rate=[.82,.9,.98][Number($('level').value)]||.9;
 function next(i){
  if(!reading||run!==readingRun)return;
  if(i>=lines.length){reading=false;readingKind=null;currentSpeech=null;readerUI();return}
  const speech=new SpeechSynthesisUtterance(lines[i]);currentSpeech=speech;
  speech.voice=voice;speech.lang=voice.lang;speech.rate=rate;
  speech.onend=()=>next(i+1);
  speech.onerror=()=>{if(run===readingRun){stopReading();readerUI('The device reader could not play. Try Read aloud or your device’s screen reader.')}};
  try{speechSynthesis.speak(speech)}catch{if(run===readingRun){stopReading();readerUI('The device reader could not play. Try Read aloud or your device’s screen reader.')}}
 }
 next(0);
}
$('read-aloud').addEventListener('click',startReading);
$('read-details').addEventListener('click',startDeviceReading);
$('level').addEventListener('change',stopReading);
if(typeof speechSynthesis!=='undefined')try{speechSynthesis.getVoices()}catch{}
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReading()});
$('return').addEventListener('click',valley);$('ending-back').addEventListener('click',valley);
$('start-challenge').addEventListener('click',startChallenge);$('read-comic').addEventListener('click',()=>showComic());
$('restart').addEventListener('click',()=>{stopReading();$('reset-confirm').hidden=false;$('reset-yes').focus()});
$('reset-no').addEventListener('click',()=>{$('reset-confirm').hidden=true;$('restart').focus()});
$('reset-yes').addEventListener('click',()=>{reset();$('notice').textContent='A new adventure begins!';lastFocus=null;valley()});
document.querySelectorAll('[data-place]').forEach(b=>b.addEventListener('click',()=>visit(b.dataset.place,b)));
renderValley();
$('notice').textContent='';
