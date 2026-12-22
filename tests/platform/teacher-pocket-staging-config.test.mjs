import test from "node:test";
import assert from "node:assert/strict";
import { generateTeacherPocketStagingConfig } from "../../platform/integrations/cloudflare/teacher-pocket-staging-config.mjs";
const input={
 origin:"https://pocket-staging.example.org",authDatabaseId:"11111111-1111-1111-1111-111111111111",
 notesDatabaseId:"22222222-2222-2222-2222-222222222222",excludedProductionDatabaseIds:["33333333-3333-3333-3333-333333333333"],
 googleClientId:"fictional-test.apps.googleusercontent.com",fictionalDataOnly:true,separateResourcesConfirmed:true
};
test("staging configuration is isolated and disabled by default",()=>{
 const {auth,identity,pages}=generateTeacherPocketStagingConfig(input);
 assert.equal(auth.vars.POCKET_CLASS_LIST_ENABLED,"false");
 assert.equal(identity.vars.POCKET_INBOX_READ_ENABLED,"false");
 assert.equal(identity.vars.POCKET_INBOX_REPLY_ENABLED,"false");
 assert.equal(auth.vars.POCKET_INBOX_REPLY_ENABLED,"false");
 assert.equal(identity.vars.STUDENT_ACCESS_ENABLED,"false");
 assert.equal(identity.vars.ALLOWED_TEACHER_EMAILS,"");
 assert.equal(auth.vars.POCKET_ACCESS_CLEANUP_ENABLED,"false");
 assert.equal(auth.vars.AUDIT_POLICY_APPROVED,"false");
 assert.equal(auth.observability.enabled,false);
 assert.equal(identity.observability.enabled,false);
 assert.match(pages.name,/teacher-pocket-staging/);
 assert.equal(pages.d1_databases[0].database_id,auth.d1_databases[1].database_id);
 assert.notEqual(auth.d1_databases[0].database_id,pages.d1_databases[0].database_id);
 assert.equal(identity.services[0].service,auth.name);
 assert.equal(pages.services[0].service,identity.name);
});
test("staging configuration rejects shared, known production, and non-staging origins",()=>{
 for (const changes of [
   {origin:"https://thinkamigbob-platform.pages.dev"},
   {origin:"https://bobiscool.thinkamigbob.com"},
   {origin:"https://user@pocket-staging.example.org"},
   {notesDatabaseId:input.authDatabaseId},
   {notesDatabaseId:"3e56a5de-90ad-4a85-b310-2ef4049256e1"},
   {notesDatabaseId:input.excludedProductionDatabaseIds[0]},
   {excludedProductionDatabaseIds:[]},
   {fictionalDataOnly:false},{separateResourcesConfirmed:false}
 ]) assert.throws(()=>generateTeacherPocketStagingConfig({...input,...changes}));
});
