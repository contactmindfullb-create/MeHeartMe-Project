const KEY='meheartme.autumnEquation.v1';
const allowed=['pumpkin','forest','windmill'];
let earned=[];
try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(saved))earned=allowed.filter(id=>saved.includes(id));}catch{}
export function hasReward(id){return earned.includes(id)}
export function clockUnlocked(){return allowed.every(hasReward)}
// Call only after a challenge has been successfully completed.
export function award(id){if(!allowed.includes(id))return false;if(!hasReward(id))earned.push(id);try{localStorage.setItem(KEY,JSON.stringify(earned))}catch{}return true}