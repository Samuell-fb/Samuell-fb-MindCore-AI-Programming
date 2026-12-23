export const ARTIFACT_MIME: Record<string,string> = {
  html:"text/html; charset=utf-8",
  htm:"text/html; charset=utf-8",
  css:"text/css; charset=utf-8",
  js:"text/javascript; charset=utf-8",
  mjs:"text/javascript; charset=utf-8",
  ts:"text/plain; charset=utf-8",
  py:"text/x-python; charset=utf-8",
  json:"application/json; charset=utf-8",
  md:"text/markdown; charset=utf-8",
  txt:"text/plain; charset=utf-8",
  csv:"text/csv; charset=utf-8",
  sql:"application/sql; charset=utf-8",
  xml:"application/xml; charset=utf-8"
};

export type ParsedArtifact = {
  name:string;
  content:string;
  mimeType:string;
  kind:string;
};

export const ARTIFACT_INSTRUCTIONS = [
  "ENTREGA DE ARCHIVOS DESCARGABLES:",
  "El usuario ha pedido explícitamente un archivo descargable.",
  "Entrega cada archivo completo usando EXACTAMENTE este formato, sin añadir fences Markdown dentro del bloque:",
  ':::mindcore-file filename="index.html"',
  "CONTENIDO COMPLETO DEL ARCHIVO",
  ":::end-mindcore-file",
  "Usa un bloque por archivo. Extensiones admitidas: html, htm, css, js, mjs, ts, py, json, md, txt, csv, sql y xml.",
  "El nombre debe ser un nombre de archivo simple, sin carpetas ni rutas.",
  "No uses este marcador para explicaciones ni para código parcial. No afirmes que el archivo se guardó: el servidor lo confirmará.",
  "No simules binarios. No adjuntes ZIP, imágenes, audio o vídeo como texto.",
  "No incluyas secretos, claves API, contraseñas ni credenciales en los archivos."
].join("\n");

export function wantsGeneratedFiles(messages:Array<{role:string;content:string}>):boolean {
  const prompt=messages.filter(message=>message.role==="user").slice(-1)[0]?.content||"";
  const creation=/\b(crea|créame|crear|genera|genérame|generar|haz|hazme|hacer|prepara|prepárame|preparar|construye|escribe|exporta|exportar|adjunta|adjuntar|entrega|dame|descargar|download|create|generate|build|make|export|attach)\b/i.test(prompt);
  const fileType=/\b(archivo|file|documento|html|htm|css|javascript|js|mjs|typescript|ts|python|py|json|markdown|md|txt|csv|sql|xml)\b/i.test(prompt);
  return creation && fileType;
}

export function parseGeneratedArtifacts(rawText:string):{
  text:string;
  artifacts:ParsedArtifact[];
  skipped:number;
}{
  const expression=/:::mindcore-file filename="([^"\r\n]+)"\r?\n([\s\S]*?)\r?\n:::end-mindcore-file/g;
  const artifacts:ParsedArtifact[]=[];
  const removals:Array<{start:number;end:number}>=[];
  let skipped=0,totalBytes=0,match:RegExpExecArray|null;
  while((match=expression.exec(rawText))!==null){
    if(artifacts.length>=4){skipped++;continue;}
    const rawName=String(match[1]||"").split(/[\\/]/).pop()||"";
    const name=rawName.normalize("NFKC")
      .replace(/[^a-zA-Z0-9._-]+/g,"_")
      .replace(/^\.+/,"")
      .slice(0,100);
    const extension=name.split(".").pop()?.toLowerCase()||"";
    const mimeType=ARTIFACT_MIME[extension];
    const content=String(match[2]||"").replace(/\r\n/g,"\n");
    const size=new TextEncoder().encode(content).byteLength;
    if(!name||!mimeType||!content.trim()||size>256*1024||totalBytes+size>512*1024){
      skipped++;continue;
    }
    artifacts.push({
      name,content,mimeType,
      kind:extension==="html"||extension==="htm"?"html":"code"
    });
    totalBytes+=size;
    removals.push({start:match.index,end:expression.lastIndex});
  }
  let text=rawText;
  for(const range of removals.reverse()){
    text=text.slice(0,range.start)+text.slice(range.end);
  }
  return {text:text.trim(),artifacts,skipped};
}
