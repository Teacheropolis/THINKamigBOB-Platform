// Generate isolated, disabled configuration only. No network / Wrangler action.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const knownLiveNotesId = "3e56a5de-90ad-4a85-b310-2ef4049256e1";
const prefix = "thinkamigbob-teacher-pocket-staging";
function validId(value) {return typeof value==="string" && uuid.test(value) && value.toLowerCase()!==knownLiveNotesId;}
export function generateTeacherPocketStagingConfig(input={}) {
  const url=new URL(input.origin || "");
  if(url.protocol!=="https:" || url.username || url.password || url.port || url.pathname!=="/" ||
     url.search || url.hash || !/^pocket-staging\.(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname))
    throw Error("dedicated-pocket-staging-https-origin-required");
  if(!validId(input.authDatabaseId) || !validId(input.notesDatabaseId) ||
     input.authDatabaseId.toLowerCase()===input.notesDatabaseId.toLowerCase())
    throw Error("two-distinct-non-live-staging-database-ids-required");
  const forbidden = Array.isArray(input.excludedProductionDatabaseIds)?input.excludedProductionDatabaseIds.map(v=>String(v).toLowerCase()):[];
  if(!forbidden.length || !forbidden.every(id=>uuid.test(id))) throw Error("explicit-production-database-exclusion-list-required");
  if([input.authDatabaseId,input.notesDatabaseId].some(id=>forbidden.includes(id.toLowerCase()))) throw Error("production-database-not-permitted");
  if(typeof input.googleClientId!=="string" || !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(input.googleClientId)) throw Error("separate-staging-google-client-id-required");
  if(input.fictionalDataOnly!==true || input.separateResourcesConfirmed!==true) throw Error("isolated-fictional-resources-confirmation-required");
  const base=(name,main)=>({name,main,compatibility_date:"2026-09-27",compatibility_flags:["nodejs_compat"],
    workers_dev:false,preview_urls:false,observability:{enabled:false}});
  const authDb={binding:"AUTH_DB",database_name:prefix+"-auth-db",database_id:input.authDatabaseId,migrations_dir:"../../auth-migrations"};
  const notesDb={binding:"BOB_NOTES",database_name:prefix+"-notes-db",database_id:input.notesDatabaseId,migrations_dir:"../../../../../messaging/staging-migrations"};
  const common={PRODUCTION_ENABLED:"false",PLATFORM_ORIGIN:url.origin,POCKET_CLASS_LIST_ENABLED:"false",POCKET_INBOX_READ_ENABLED:"false",POCKET_INBOX_REPLY_ENABLED:"false"};
  const auth={...base(prefix+"-auth","../../platform-auth-worker.mjs"),
    d1_databases:[authDb,notesDb],triggers:{crons:["17 3 * * *"]},
    vars:{...common,POCKET_ACCESS_CLEANUP_ENABLED:"false",AUDIT_POLICY_APPROVED:"false",
      AUDIT_PURPOSE:"authentication-and-classroom-security",AUDIT_AUTHORIZED_VIEWERS:"authorized-platform-security-operators",
      AUDIT_RETENTION_DAYS:"",AUDIT_DELETION_ENFORCEMENT:"unapproved"}};
  const identity={...base(prefix+"-identity","../../platform-identity-worker.mjs"),
    services:[{binding:"PLATFORM_AUTH",service:auth.name}],
    ratelimits:[{name:"STUDENT_ENTRY_RATE_LIMIT",namespace_id:"61021",simple:{limit:15,period:60}},
      {name:"POCKET_ACCESS_RATE_LIMIT",namespace_id:"61022",simple:{limit:60,period:60}}],
    vars:{...common,STUDENT_ACCESS_ENABLED:"false",GOOGLE_SIGNIN_CLIENT_ID:input.googleClientId,ALLOWED_TEACHER_EMAILS:""}};
  const pages={name:prefix,pages_build_output_dir:"../../../../../public-site",compatibility_date:"2026-09-27",
    services:[{binding:"PLATFORM_IDENTITY",service:identity.name}],d1_databases:[notesDb]};
  return {auth,identity,pages};
}
