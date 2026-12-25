const reply = data => Response.json(data,{headers:{"cache-control":"no-store"}});
export async function onRequestPost({request,env}) {
  const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(request.headers.get("x-check")||""));
  if (Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")!=="a74f2ec577b67dd4a8daaa302ee99f05993bf207347ba31546f4f53552f0c53a") return new Response(null,{status:404});
  const {p,name,args}=await request.json();
  const d=p==="didi";
  const key=(d?(env.DIDI_API_KEY||env.DIDI_MCP_KEY):env.FLYAI_API_KEY)?.trim();
  if(!key)return reply({configured:false,provider:d?"didi":"flyai"});
  
  if(!d || !["maps_textsearch","maps_direction_driving","maps_direction_transit","maps_direction_walking","taxi_estimate","taxi_generate_ride_app_link"].includes(name))return reply({denied:true});
  if(!d && name && !/^fliggy[-_](hotel|flight|poi|fast|flights|hotels|ticket)[-_]search$/i.test(name))return reply({denied:true});
  let session,stage;
  async function rpc(method,params,id){
    stage=method;
    const headers={Authorization:'Bearer '+key,Accept:'application/json, text/event-stream','Content-Type':'application/json'};
    if(session)headers['Mcp-Session-Id']=session;
    if(d)delete headers.Authorization;
    const r=await fetch(d?"https://mcp.didichuxing.com/mcp-servers?key="+encodeURIComponent(key):"https://flyai.open.fliggy.com/mcp",{method:"POST",headers,redirect:"manual",signal:AbortSignal.timeout(15000),body:JSON.stringify({jsonrpc:"2.0",id,method,params})});
    session=r.headers.get("mcp-session-id")||session;
    const t=await r.text();
    if(!id&&r.ok)return;
    let j;
    try{j=JSON.parse(t.startsWith('event:')||t.startsWith('data:')?t.split('\n').find(l=>l.startsWith('data:')).slice(5):t)}catch{throw {status:r.status,code:t.includes("Missing KEY")?"missing_key":"non_json"}}
    if(j.error||!r.ok)throw {status:r.status,code:j.error?.code,message:String(j.error?.message||'').slice(0,160)};
    return j.result;
  }
  let out;
  try{
    await rpc("initialize",{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"zhutu-check",version:"1.0"}},1);
    await rpc("notifications/initialized",{});
    if(!name)out=(await rpc("tools/list",{},2)).tools.map(t=>[t.name,t.inputSchema]);
    else out=await rpc("tools/call",{name,arguments:args},3);
  }catch(e){out={stage,status:e.status,code:e.code,message:d?undefined:e.message}}
  return reply({configured:true,out:JSON.parse(JSON.stringify(out??null).replaceAll(key,'REDACTED'))});
}




