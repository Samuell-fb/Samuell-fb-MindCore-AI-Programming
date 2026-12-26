import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SPACES = {
  "microsoft/TRELLIS.2": {
    title:"Microsoft TRELLIS.2",
    host:"microsoft-trellis-2.hf.space",
    page:"https://huggingface.co/spaces/microsoft/TRELLIS.2",
    modes:["image"]
  },
  "tencent/Hunyuan3D-2.1": {
    title:"Tencent Hunyuan3D 2.1",
    host:"tencent-hunyuan3d-2-1.hf.space",
    page:"https://huggingface.co/spaces/tencent/Hunyuan3D-2.1",
    modes:["text","image"]
  }
} as const;

const BASE_HEADERS:Record<string,string> = {
  "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Content-Type":"application/json; charset=utf-8",
  "Cache-Control":"no-store"
};
const ALLOWED_ORIGINS = new Set([
  "https://mincoreaistudio.samugithub.workers.dev",
  "https://feature-mindcore-next-phase-mincoreaistudio.samugithub.workers.dev",
  "https://57ad8468-mincoreaistudio.samugithub.workers.dev",
  "http://localhost:5500",
  "http://127.0.0.1:5500"
]);
function cors(request:Request):Record<string,string>{
  const headers:Record<string,string>={...BASE_HEADERS,"Vary":"Origin"};
  const origin=request.headers.get("Origin")||"";
  const isPreview=/^https:\/\/[a-f0-9]{8}-mincoreaistudio\.samugithub\.workers\.dev$/i.test(origin);
  if(origin&&(ALLOWED_ORIGINS.has(origin)||isPreview))headers["Access-Control-Allow-Origin"]=origin;
  return headers;
}
function reply(request:Request,body:Record<string,unknown>,status=200):Response{
  return new Response(JSON.stringify(body),{status,headers:cors(request)});
}
function publishableKey():string|null{
  const raw=Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if(!raw)return null;
  try{
    const parsed=JSON.parse(raw);
    return typeof parsed.default==="string"&&parsed.default?parsed.default:null;
  }catch{return null;}
}
async function authenticate(request:Request):Promise<{userId:string;client:ReturnType<typeof createClient>}|null>{
  const authorization=request.headers.get("Authorization")||"";
  const token=authorization.startsWith("Bearer ")?authorization.slice(7):"";
  const url=Deno.env.get("SUPABASE_URL");
  const key=publishableKey();
  if(!token||!url||!key)return null;
  const client=createClient(url,key,{
    global:{headers:{Authorization:"Bearer "+token}},
    auth:{persistSession:false,autoRefreshToken:false}
  });
  const {data,error}=await client.auth.getUser(token);
  if(error||!data.user)return null;
  return {userId:data.user.id,client:client as ReturnType<typeof createClient>};
}
function safeParam(parameter:unknown):Record<string,unknown>{
  if(!parameter||typeof parameter!=="object")return {description:String(parameter||"")};
  const value=parameter as Record<string,unknown>;
  const safe:Record<string,unknown>={};
  for(const key of ["parameter_name","label","type","python_type","component","optional","default"]){
    const field=value[key];
    if(field===undefined||field===null)continue;
    if(typeof field==="string"||typeof field==="number"||typeof field==="boolean")safe[key]=String(field).slice(0,240);
    else if(key==="type"||key==="component")safe[key]=JSON.stringify(field).slice(0,400);
  }
  return safe;
}
async function readSpace(spaceId:keyof typeof SPACES,token:string){
  const space=SPACES[spaceId];
  const headers={"X-HF-Authorization":"Bearer "+token,"Accept":"application/json"};
  const [guideResponse,infoResponse,configResponse]=await Promise.all([
    fetch(space.page+"/agents.md",{headers:{"Accept":"text/plain"}}),
    fetch("https://"+space.host+"/gradio_api/info",{headers}),
    fetch("https://"+space.host+"/config",{headers})
  ]);
  if(!infoResponse.ok)throw new Error("Space API info devolvió HTTP "+infoResponse.status+". Comprueba el Space y la cuota de Hugging Face.");
  if(!configResponse.ok)throw new Error("Space config devolvió HTTP "+configResponse.status+".");
  const [guide,info,config]=await Promise.all([
    guideResponse.ok?guideResponse.text():Promise.resolve(""),
    infoResponse.json(),
    configResponse.json()
  ]);
  const named=info&&typeof info==="object"?(info.named_endpoints||{}):{};
  const dependencies=Array.isArray(config?.dependencies)?config.dependencies:[];
  const components=Array.isArray(config?.components)?config.components:[];
  const endpoints=Object.entries(named).map(([apiName,raw])=>{
    const endpoint=(raw&&typeof raw==="object"?raw:{}) as Record<string,unknown>;
    const dep=dependencies.find((item:Record<string,unknown>)=>item?.api_name===apiName);
    const params=Array.isArray(endpoint.parameters)?endpoint.parameters:[];
    const returns=Array.isArray(endpoint.returns)?endpoint.returns:[];
    const componentIds=Array.isArray(dep?.inputs)?dep.inputs:[];
    const inputComponents=componentIds.map((id:unknown)=>{
      const component=components.find((item:Record<string,unknown>)=>item?.id===id);
      if(!component)return null;
      const props=component.props&&typeof component.props==="object"?component.props as Record<string,unknown>:{};
      return {
        id:String(id),
        type:String(component.type||""),
        label:String(props.label||props.name||"").slice(0,120),
        value:String(props.value??"").slice(0,80)
      };
    });
    return {
      apiName,
      fnIndex:typeof dep?.id==="number"?dep.id:null,
      parameters:params.map(safeParam),
      returns:returns.map(safeParam),
      inputs:inputComponents.filter(Boolean)
    };
  });
  const guideAuth=guide.match(/Auth:\s*(.+)/i)?.[1]?.trim().slice(0,300)||"No se encontró la guía de autenticación.";
  const quota=guide.match(/ZeroGPU:\s*(.+)/i)?.[1]?.trim().slice(0,400)||"Consulta la cuota vigente del Space antes de generar.";
  return {
    id:spaceId,
    title:space.title,
    page:space.page,
    host:space.host,
    modes:space.modes,
    reachable:true,
    guideAvailable:guideResponse.ok,
    authHint:guideAuth,
    quotaHint:quota,
    endpoints
  };
}

Deno.serve(async(request:Request):Promise<Response>=>{
  const origin=request.headers.get("Origin")||"";
  const allowed=ALLOWED_ORIGINS.has(origin)||/^https:\/\/[a-f0-9]{8}-mincoreaistudio\.samugithub\.workers\.dev$/i.test(origin);
  if(origin&&!allowed)return new Response(JSON.stringify({error:"origin_not_allowed"}),{status:403,headers:BASE_HEADERS});
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors(request)});
  if(request.method!=="POST")return reply(request,{error:"method_not_allowed"},405);

  const auth=await authenticate(request);
  if(!auth)return reply(request,{error:"unauthorized",message:"Inicia sesión para consultar la integración 3D."},401);

  let body:{action?:unknown;model?:unknown};
  try{body=await request.json();}catch{return reply(request,{error:"invalid_json"},400);}
  if(body.action!=="inspect")return reply(request,{
    error:"action_not_ready",
    message:"La inspección de esquemas está disponible. La generación y la cola 3D aún no se han activado."
  },501);

  const model=typeof body.model==="string"?body.model:"";
  if(!(model in SPACES))return reply(request,{
    error:"space_not_verified",
    message:"Este Space todavía no tiene endpoints verificados. Selecciona TRELLIS.2 o Hunyuan3D 2.1."
  },422);

  const token=Deno.env.get("HF_TOKEN")?.trim();
  if(!token)return reply(request,{
    error:"missing_hf_token",
    message:"No está configurado HF_TOKEN en Supabase Edge Function Secrets."
  },503);

  try{
    const result=await readSpace(model as keyof typeof SPACES,token);
    return reply(request,{ok:true,userId:auth.userId,inspectedAt:new Date().toISOString(),space:result});
  }catch(error){
    const message=error instanceof Error?error.message:"No se pudo consultar el Space.";
    return reply(request,{error:"space_inspection_failed",message},502);
  }
});
