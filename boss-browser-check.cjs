const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const chrome=spawn(process.env.CHROME_PATH || 'C:/Users/TempAdmin/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe', ['--headless','--no-sandbox','--disable-gpu','--remote-debugging-pipe','--user-data-dir='+require('node:path').join(require('node:os').tmpdir(),'batool-boss-check-'+Date.now())],{windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
let id=0,buffer='',session;const pending=new Map();
chrome.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const msg=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(msg.id){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.reject(msg.error):p.resolve(msg.result);}}});
function send(method,params={},sessionId=session){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});chrome.stdio[3].write(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})})+'\0');});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function load(path){await send('Page.navigate',{url:'http://127.0.0.1:5173/'+path});for(let k=0;k<100;k++){await new Promise(r=>setTimeout(r,50));if(await evaluate('document.readyState==="complete"'))return;}throw Error('Load timeout');}
const timeout=setTimeout(()=>{chrome.kill();console.error('Browser check timed out');process.exitCode=1;},60000);
(async()=>{try{
 const target=await send('Target.createTarget',{url:'about:blank'});session=(await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId;
 await send('Page.enable');
 await load('index.html');
 assert.equal(await evaluate('document.querySelector("#welcome").open'),true);
 await evaluate('document.querySelector("#enter").click()');
 assert.equal(await evaluate('document.activeElement.id'),'headline');
 assert.equal(await evaluate('document.querySelector("#progress").textContent'),'5 of 6 missions complete');
 assert((await evaluate('document.querySelector("#list").textContent')).includes('48/48 Sparks'));
 assert.equal(await evaluate('document.querySelector("#start").getAttribute("href")'),'sixth_task_plus.html');
 await load('sixth_task_plus.html');
 for(const width of [1280,360]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  for(let n=0;n<20;n++){
   await evaluate(`i=${n};show()`);
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'Overflow at '+width+' question '+(n+1));
  }
 }
 await evaluate('i=0;total=0;show()');
 for(let n=0;n<20;n++){
  const t=await evaluate('Q[i].t');
  if(t==='mc'||t==='tf')await evaluate('document.querySelectorAll(".opt")[Q[i].a].click()');
  if(t==='type')await evaluate('document.querySelector(".tin").value=Q[i].ans[0];document.querySelector("#area button").click()');
  if(t==='order')await evaluate('Q[i].steps.forEach((s,k)=>document.querySelectorAll(".chip")[Q[i].show.indexOf(k)].click())');
  if(t==='multi')await evaluate('document.querySelectorAll(".tin").forEach((b,k)=>b.value=Q[i].parts[k].ans);document.querySelector("#area button").click()');
  assert.equal(await evaluate('done'),true,'Question '+(n+1));await evaluate('document.querySelector("#next").click()');
 }
 assert.equal(await evaluate('document.querySelector("#sparks").textContent'),'63 / 63 Sparks');
 await evaluate('document.querySelector("#again").click()');assert.equal(await evaluate('total'),0);
 for(let n=0;n<20;n++){
  await evaluate(`i=${n};show();document.querySelector('#hintBtn').click();document.querySelector('#hintBtn').click()`);
  assert.equal(await evaluate('worth()'),n===19?2:1);
  if(await evaluate('!!Q[i].o')){
   await evaluate('document.querySelectorAll(".opt").forEach((b,k)=>{if(k!==Q[i].a)b.click()})');
   assert.equal(await evaluate('done'),false);
   await evaluate('document.querySelectorAll(".opt")[Q[i].a].click()');assert.equal(await evaluate('done'),true);
  }
 }
 console.log('Browser passed: homepage completion, all 20 questions, 63 Sparks, hints, wrong options, retries, replay, 360px and desktop overflow.');
}finally{clearTimeout(timeout);chrome.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
