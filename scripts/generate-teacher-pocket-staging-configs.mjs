#!/usr/bin/env node
// Writes disabled local configs only. No deployment, secrets, migrations or billing.
import { mkdir,readFile,writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { generateTeacherPocketStagingConfig } from "../platform/integrations/cloudflare/teacher-pocket-staging-config.mjs";
const path=process.argv.find(a=>a.startsWith("--config="))?.slice(9);
if(!path) {console.error("Provide --config=/path/to/private-staging-input.json");process.exit(1);}
try {
  const configs=generateTeacherPocketStagingConfig(JSON.parse(await readFile(resolve(path),"utf8")));
  const out=resolve(import.meta.dirname,"../platform/integrations/cloudflare/.generated/teacher-pocket-staging");
  await mkdir(out,{recursive:true,mode:0o700});
  for(const [key,data] of Object.entries(configs)) {
    // Fail rather than overwrite an already reviewed configuration.
    await writeFile(resolve(out,key+".wrangler.jsonc"),JSON.stringify(data,null,2)+"\n",{flag:"wx",mode:0o600});
  }
  console.log("Generated disabled Teacher Pocket staging configuration. No resources created or changed.");
} catch(error){console.error("Staging configuration not generated: "+error.message);process.exitCode=1;}
