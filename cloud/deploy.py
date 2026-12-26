#!/usr/bin/env python3
"""Deploy Sh.M-SubWatch cloud (Worker shm-subwatch + D1 shm-subwatch-db)."""
import base64,gzip,json,pathlib,subprocess,sys
ROOT=pathlib.Path(__file__).resolve().parent
update="--update" in sys.argv
payload=base64.b64encode(gzip.compress(json.dumps({
 "indexJs":(ROOT/"src/index.js").read_text(),
 "uiJs":(ROOT/"src/ui.js").read_text(),
 "statements":[s.strip() for s in (ROOT/"schema.sql").read_text().split(";\n") if s.strip()]
}).encode(),compresslevel=9)).decode()
code=f"""
async () => {{
 const update={str(update).lower()};
 const b=Uint8Array.from(atob("{payload}"),c=>c.charCodeAt(0));
 const {{indexJs,uiJs,statements}}=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
 const zoneId="ebf4ad98a0c9b48031f7dfcd8a5b014b",hostname="subwatch.shayanmonavari.ir",out={{}};
 const workers=await cloudflare.request({{method:"GET",path:`/accounts/${{accountId}}/workers/scripts`}});
 if((workers.result||[]).some(w=>w.id==="shm-subwatch")&&!update)throw new Error("Worker shm-subwatch exists; use --update");
 const dbs=await cloudflare.request({{method:"GET",path:`/accounts/${{accountId}}/d1/database`}});
 let db=(dbs.result||[]).find(d=>d.name==="shm-subwatch-db");
 if(db&&!update)throw new Error("D1 shm-subwatch-db exists; use --update");
 if(!db)db=(await cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/d1/database`,body:{{name:"shm-subwatch-db"}}}})).result;
 out.database={{name:db.name,id:db.uuid||db.id}};
 for(const sql of statements)await cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/d1/database/${{out.database.id}}/query`,body:{{sql}}}});
 out.schema="applied";
 const metadata={{main_module:"index.js",compatibility_date:"2026-12-26",bindings:[{{type:"d1",name:"DB",id:out.database.id}},{{type:"service",name:"SHM_PORTAL",service:"shm-portal"}}],keep_bindings:["secret_text"]}};
 const form=new FormData();
 form.append("metadata",new Blob([JSON.stringify(metadata)],{{type:"application/json"}}));
 form.append("index.js",new Blob([indexJs],{{type:"application/javascript+module"}}),"index.js");
 form.append("ui.js",new Blob([uiJs],{{type:"application/javascript+module"}}),"ui.js");
 const up=await cloudflare.request({{method:"PUT",path:`/accounts/${{accountId}}/workers/scripts/shm-subwatch`,body:form}});
 out.worker={{name:"shm-subwatch",id:up.result&&up.result.id}};
 try{{out.workersDev=(await cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/workers/scripts/shm-subwatch/subdomain`,body:{{enabled:true}}}})).result}}catch(e){{out.workersDevError=e.message}}
 out.accountSubdomain=(await cloudflare.request({{method:"GET",path:`/accounts/${{accountId}}/workers/subdomain`}})).result?.subdomain;
 const dns=await cloudflare.request({{method:"GET",path:`/zones/${{zoneId}}/dns_records?name=${{encodeURIComponent(hostname)}}`}});
 out.existingDns=(dns.result||[]).map(r=>({{type:r.type,name:r.name,content:r.content}}));
 const domains=await cloudflare.request({{method:"GET",path:`/accounts/${{accountId}}/workers/domains`}});
 const ex=(domains.result||[]).find(d=>d.hostname===hostname);
 if(!out.existingDns.length&&!ex){{
   try{{out.customDomain=(await cloudflare.request({{method:"PUT",path:`/accounts/${{accountId}}/workers/domains`,body:{{hostname,service:"shm-subwatch",zone_id:zoneId}}}})).result}}catch(e){{out.customDomainError=e.message}}
 }}else if(ex&&ex.service==="shm-subwatch")out.customDomain=ex;else out.customDomainSkipped="hostname in use";
 return out;
}}
"""
arg=json.dumps({"code":code})
proc=subprocess.run(["/opt/hatch/bin/cloudflare","execute","--arguments-json",arg],capture_output=True,text=True,timeout=300)
print(proc.stdout);print(proc.stderr,file=sys.stderr);sys.exit(proc.returncode)
