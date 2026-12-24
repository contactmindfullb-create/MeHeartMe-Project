const KEY='meheartme.autumnEquation.v1';
const allowed=['pumpkin','forest','windmill','clock'];
let earned=[],storageAvailable=true;
try {
  const saved=JSON.parse(localStorage.getItem(KEY)||'[]');
  if(Array.isArray(saved)) earned=allowed.filter(id=>saved.includes(id));
  else storageAvailable=false;
} catch {storageAvailable=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(earned));storageAvailable=true}catch{storageAvailable=false}}
if(storageAvailable)save();
export function storageOK(){return storageAvailable}
export function hasReward(id){return earned.includes(id)}
export function clockUnlocked(){return allowed.slice(0,3).every(hasReward)}
export function award(id){
  if(!allowed.includes(id)||(id==='clock'&&!clockUnlocked()))return false;
  if(!hasReward(id))earned.push(id);
  save();return true;
}
export function reset(){earned=[];save()}
