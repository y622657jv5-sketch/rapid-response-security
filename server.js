const express = require("express");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK = process.env.DISCORD_WEBHOOK_URL;
app.use(express.json({limit:"20kb"}));
app.use(express.static(path.join(__dirname,"public")));
const hits = new Map();
app.post("/api/contact", async (req,res)=>{
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  const now = Date.now(), recent = (hits.get(ip)||[]).filter(t=>now-t<10*60*1000);
  if(recent.length>=5) return res.status(429).json({error:"Too many submissions. Please wait and try again."});
  recent.push(now); hits.set(ip,recent);
  const {name,discord,email,subject,message}=req.body||{};
  if(!name || !subject || !message) return res.status(400).json({error:"Please complete the required fields."});
  if(!WEBHOOK) return res.status(503).json({error:"Contact service is not configured yet."});
  const safe = v => String(v||"Not provided").slice(0,1500).replace(/@/g,"＠");
  const payload={username:"Rapid Response Website",allowed_mentions:{parse:[]},embeds:[{title:"New Website Contact",color:0xD6AD55,fields:[
    {name:"Name / Callsign",value:safe(name),inline:true},
    {name:"Discord",value:safe(discord),inline:true},
    {name:"Email",value:safe(email),inline:true},
    {name:"Subject",value:safe(subject),inline:false},
    {name:"Message",value:safe(message),inline:false}
  ],timestamp:new Date().toISOString()}]};
  try { const r=await fetch(WEBHOOK,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}); if(!r.ok) throw new Error("Discord webhook returned "+r.status); res.json({ok:true}); }
  catch(e){ console.error("Discord delivery failed:",e.message); res.status(502).json({error:"Message could not be delivered. Please try again later."}); }
});
app.listen(PORT,()=>console.log(`Rapid Response Security listening on ${PORT}`));
