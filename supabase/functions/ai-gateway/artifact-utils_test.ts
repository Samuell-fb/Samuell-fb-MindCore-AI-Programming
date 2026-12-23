import {
  parseGeneratedArtifacts,
  wantsGeneratedFiles
} from "./artifact-utils.ts";

function block(name:string,content:string):string {
  return ':::mindcore-file filename="'+name+'"\n'+content+'\n:::end-mindcore-file';
}

Deno.test("file intent requires an explicit creation action and file type",()=>{
  if(!wantsGeneratedFiles([{role:"user",content:"Crea un archivo HTML para una landing"}]))throw new Error("Expected file intent to match");
  if(wantsGeneratedFiles([{role:"user",content:"Explícame cómo funciona HTML"}]))throw new Error("Explanation alone must not request an artifact");
});

Deno.test("parses a valid HTML file and removes its marker block from visible text",()=>{
  const raw="Aquí está el archivo:\n\n"+block("index.html","<!doctype html><h1>Hola</h1>")+"\n\nListo.";
  const result=parseGeneratedArtifacts(raw);
  if(result.artifacts.length!==1)throw new Error("Expected exactly one artifact");
  if(result.artifacts[0].name!=="index.html")throw new Error("Filename was not preserved");
  if(result.artifacts[0].kind!=="html")throw new Error("HTML kind not detected");
  if(!result.artifacts[0].mimeType.startsWith("text/html"))throw new Error("Incorrect MIME type");
  if(result.text.includes(":::mindcore-file"))throw new Error("Artifact markers leaked into user message");
  if(!result.text.includes("Aquí está")||!result.text.includes("Listo."))throw new Error("Surrounding text was lost");
});

Deno.test("strips path components from filenames before storage",()=>{
  const result=parseGeneratedArtifacts(block("../../src/../index.html","<h1>Seguro</h1>"));
  if(result.artifacts[0]?.name!=="index.html")throw new Error("Path components were not removed");
});

Deno.test("unsupported binary extensions are kept visible instead of faked",()=>{
  const raw=block("project.zip","not a real ZIP binary");
  const result=parseGeneratedArtifacts(raw);
  if(result.artifacts.length!==0)throw new Error("ZIP text must not be stored as a real ZIP");
  if(!result.text.includes("project.zip")||!result.text.includes("not a real ZIP binary"))throw new Error("Unsupported block content must remain visible");
  if(result.skipped!==1)throw new Error("Skipped artifact count should be one");
});

Deno.test("rejects oversized files and keeps the content in the response",()=>{
  const content="x".repeat(256*1024+1);
  const raw=block("large.txt",content);
  const result=parseGeneratedArtifacts(raw);
  if(result.artifacts.length!==0)throw new Error("Oversized file must be rejected");
  if(!result.text.includes("large.txt")||!result.text.includes(content.slice(0,100)))throw new Error("Rejected file content should remain visible");
});

Deno.test("limits each response to four generated files",()=>{
  const raw=Array.from({length:5},(_,i)=>block("file"+i+".txt","contenido "+i)).join("\n\n");
  const result=parseGeneratedArtifacts(raw);
  if(result.artifacts.length!==4)throw new Error("Expected four saved artifacts");
  if(result.skipped!==1)throw new Error("The fifth artifact must be skipped");
  if(!result.text.includes("file4.txt"))throw new Error("The fifth artifact must remain visible");
});
