import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';

// Run the real domain, repository and API code with a local SQLite-backed D1
// adapter and an explicit test identity provider. No live service is contacted.
const runtime=path.resolve('.sites-runtime/tests');
fs.mkdirSync(runtime,{recursive:true});
function compile(file,name,replace=s=>s){
  fs.writeFileSync(path.join(runtime,name),ts.transpileModule(replace(fs.readFileSync(file,'utf8')).replaceAll('"@/lib/migrate"','"./migrate.mjs"'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText);
}
compile('lib/formations.ts','formations.mjs');
compile('lib/when.ts','when.mjs');
compile('lib/weather-keep.ts','weather-keep.mjs',s=>s.replace('import {load,commit} from "./store";','const load=null,commit=null;').replace('import {gameWeather,weatherReady} from "./weather-server";','const gameWeather=null,weatherReady=()=>false;').replace('import {searchPlaces} from "./places";','const searchPlaces=null;').replace('"./weather"','"./weather.mjs"'));
for(const n of ['d1','d2','d3','d4','d5','d6'])compile('lib/i18n/'+n+'.ts','i18n-'+n+'.mjs');
compile('lib/migrate.ts','migrate.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/model.ts','model.mjs',s=>s.replace('"./news"','"./news.mjs"').replace('"./formations"','"./formations.mjs"').replace('"./when"','"./when.mjs"'));
compile('lib/store.ts','store.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/owner-config.ts','owner-config.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;'));
compile('lib/legal.ts','legal.mjs');
compile('lib/news.ts','news.mjs');
compile('lib/weather.ts','weather.mjs');
compile('lib/calendar.ts','calendar.mjs');
compile('lib/weather-server.ts','weather-server.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"').replace('"./weather"','"./weather.mjs"'));
compile('lib/news-server.ts','news-server.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"').replace('"./news"','"./news.mjs"'));
compile('lib/kakao.ts','kakao.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/schema.ts','schema.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/mail.ts','mail.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"').replace('"./legal"','"./legal.mjs"'));
compile('lib/auth.ts','auth.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('import {sendMail,mailReady} from "./mail";','const sendMail=async(to,subject,text)=>{if(globalThis.__teamkickTestMailFail)throw new AppError("메일을 보내지 못했어요. 잠시 후 다시 시도해주세요.",503);(globalThis.__teamkickTestMail??=[]).push({to,subject,text})};const mailReady=()=>globalThis.__teamkickTestMailReady!==false;').replace('"./model"','"./model.mjs"'));
// 화면 파일 전체는 이 환경에서 돌릴 수 없다. 검색 규칙 함수만 떼어 확인한다.
{
  const src=fs.readFileSync('app/screens.tsx','utf8');
  const start=src.indexOf('export const teamMatches=');
  const end=src.indexOf('};',start)+2;
  if(start<0)throw new Error('teamMatches 를 찾지 못했다');
  fs.writeFileSync(path.join(runtime,'screens-bits.mjs'),
    ts.transpileModule(src.slice(start,end).replace('(t:Row,q:string)','(t,q)'),
      {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText);
}
compile('lib/signup-policy.ts','signup-policy.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;'));
compile('lib/social.ts','social.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/push.ts','push.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('app/api/health/route.ts','health.mjs',s=>s.replace('import {cronReady} from "@/lib/cron";','const cronReady=()=>true;').replace('import {pushReady} from "@/lib/push";','const pushReady=()=>true;').replace('import {socialReady} from "@/lib/social";','const socialReady=(p)=>p==="google";').replace('import {appleReady} from "@/lib/apple";','const appleReady=()=>false;').replace('import {newsSource} from "@/lib/news-server";','const newsSource=()=>"hub";').replace('import {weatherReady} from "@/lib/weather-server";','const weatherReady=()=>true;').replace('import {APP_VERSION} from "@/lib/version";','const APP_VERSION="9.9.9";').replace('import {schemaStatus,BUILD} from "@/lib/schema";','const schemaStatus=async()=>globalThis.__teamkickTestSchema??{db:true,tables:{},error:""};const BUILD="test";').replace('import {storageReady} from "@/lib/images";','const storageReady=()=>true;').replace('import {placeSearchReady,mapKeyName} from "@/lib/places";','const placeSearchReady=()=>true;const mapKeyName=()=>"KAKAO_JS_KEY";').replace('import {mailReady,mailAccount,fromDomain} from "@/lib/mail";','const mailReady=()=>true;const mailAccount=async()=>"ok";const fromDomain=()=>"teamkick.co.kr";').replace('import {hashPassword,currentUser} from "@/lib/auth";','const hashPassword=async()=>"";const currentUser=async()=>globalThis.__teamkickTestIdentity;').replace('import {kakaoReady,kakaoSecretSet} from "@/lib/kakao";','const kakaoReady=()=>true;const kakaoSecretSet=()=>true;').replace('import {ownerCodeFromEnv} from "@/lib/owner-config";','const ownerCodeFromEnv=()=>true;').replace('"@/lib/store"','"./store.mjs"'));
compile('lib/backup.ts','backup.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"').replace('"./schema"','"./schema.mjs"').replace('"./store"','"./store.mjs"'));
compile('app/api/backup/route.ts','backup-api.mjs',s=>s.replace('import {currentUser} from "@/lib/auth";','const currentUser=async()=>globalThis.__teamkickTestIdentity;').replace('import {ensureSchema} from "@/lib/schema";','const ensureSchema=async()=>{};').replace('"@/lib/store"','"./store.mjs"').replace('"@/lib/model"','"./model.mjs"').replace('"@/lib/backup"','"./backup.mjs"'));
compile('app/api/auth/route.ts','auth-api.mjs',s=>s.replace('"@/lib/signup-policy"','"./signup-policy.mjs"').replace('import {signUp,signIn,signOut,sessionCookie,clearedCookie,requestPasswordReset,resetPassword,limit,clientKey,verifyEmail,resendVerification,currentUser,completeSocialSignup,cancelSocialSignup,clearedSignupCookie} from "@/lib/auth";','const completeSocialSignup=async()=>({user:{userId:"u",fullName:"새 사람"},token:"t"});const cancelSocialSignup=async()=>{};const clearedSignupCookie=()=>"";const signUp=async()=>{(globalThis.__teamkickSignups??=[]).push(1);return {user:{userId:"u",fullName:"새 사람"},token:"t",verificationSent:false}};const signIn=async()=>({user:{userId:"u",fullName:"기존 사람"},token:"t"});const signOut=async()=>{};const sessionCookie=()=>"";const clearedCookie=()=>"";const requestPasswordReset=async()=>{};const resetPassword=async()=>({user:{userId:"u",fullName:"기존 사람"},token:"t"});const limit=async()=>{};const clientKey=()=>"k";const verifyEmail=async()=>{};const resendVerification=async()=>true;const currentUser=async()=>globalThis.__teamkickTestIdentity;').replace('import {ensureSchema} from "@/lib/schema";','const ensureSchema=async()=>{};').replace('import {kakaoReady} from "@/lib/kakao";','const kakaoReady=()=>!!globalThis.__teamkickSocial;').replace('import {socialReady} from "@/lib/social";','const socialReady=()=>false;').replace('"@/lib/model"','"./model.mjs"'));
compile('app/api/app/route.ts','api.mjs',s=>s.replace('"@/lib/signup-policy"','"./signup-policy.mjs"').replace('"@/lib/chat-server"','"./chat-server.mjs"').replace('import {socialReady} from "@/lib/social";','const socialReady=()=>true;').replace('import {appleReady} from "@/lib/apple";','const appleReady=()=>false;').replace('import {wakeDevices,devicesAmong,pushReady} from "@/lib/push";','const wakeDevices=async(ids)=>{(globalThis.__teamkickTestWoken??=[]).push(...ids);const hook=globalThis.__teamkickTestWake;if(hook)return hook(ids);return {sent:ids.length,failed:0,results:[]}};const devicesAmong=async(ids)=>ids.filter(x=>(globalThis.__teamkickTestDevices??[]).includes(x)).length;const pushReady=()=>true;').replace('import {currentUser,currentUserCached,accountExists,closeAccount,clearedCookie,accountStats} from "@/lib/auth";','const accountStats=async()=>globalThis.__teamkickTestUserStats??{total:0};const currentUser=async()=>globalThis.__teamkickTestIdentity;const currentUserCached=currentUser;const accountExists=async(x)=>(globalThis.__teamkickTestAccounts??[]).includes(x);const closeAccount=async()=>{};const clearedCookie=()=>"";').replace('import {storageReady} from "@/lib/images";','const storageReady=()=>true;').replace('import {placeSearchReady,mapJsKey} from "@/lib/places";','const placeSearchReady=()=>true;const mapJsKey=()=>"";').replace('import {mailReady} from "@/lib/mail";','const mailReady=()=>true;').replace('import {ensureSchema} from "@/lib/schema";','const ensureSchema=async()=>{};').replace('import {kakaoReady} from "@/lib/kakao";','const kakaoReady=()=>true;').replace('"@/lib/store"','"./store.mjs"').replace('"@/lib/model"','"./model.mjs"').replace('"@/lib/owner-config"','"./owner-config.mjs"'));
compile('lib/apple.ts','apple.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/handoff.ts','handoff.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/unlink.ts','unlink.mjs',s=>s.replace('"./social"','"./social.mjs"').replace('"./apple"','"./apple.mjs"'));
compile('lib/store-some.ts','store-some.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/chat-server.ts','chat-server.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('lib/cron.ts','cron.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;'));
compile('lib/images.ts','images.mjs',s=>s.replace('import {env} from "cloudflare:workers";','const env=globalThis.__teamkickTestEnv;').replace('"./model"','"./model.mjs"'));
compile('app/api/cron/route.ts','cron-api.mjs',s=>s.replace('"@/lib/images"','"./images.mjs"').replace('import {saveDueWeather} from "@/lib/weather-keep";','const saveDueWeather=async()=>globalThis.__teamkickTestWeather??{saved:0};').replace('import {ensureSchema} from "@/lib/schema";','const ensureSchema=async()=>{};').replace('import {wakeDevices} from "@/lib/push";','const wakeDevices=async(ids)=>{(globalThis.__teamkickTestWoken??=[]).push(...ids);return {sent:ids.length,failed:0,results:[]}};').replace('"@/lib/store"','"./store.mjs"').replace('"@/lib/model"','"./model.mjs"').replace('"@/lib/cron"','"./cron.mjs"'));
compile('app/api/migrate/route.ts','migrate-api.mjs',s=>s.replace('"@/lib/model"','"./model.mjs"').replace('import {ensureSchema} from "@/lib/schema";','const ensureSchema=async()=>{};'));
compile('app/api/chat/route.ts','chat-api.mjs',s=>s.replace('import {currentUser} from "@/lib/auth";','const currentUser=async()=>globalThis.__teamkickTestIdentity;').replace('import {ensureSchema} from "@/lib/schema";','const ensureSchema=async()=>{};').replace('"@/lib/store-some"','"./store-some.mjs"').replace('"@/lib/store"','"./store.mjs"').replace('"@/lib/model"','"./model.mjs"').replace('"@/lib/chat-server"','"./chat-server.mjs"'));
compile('lib/close.ts','close.mjs',s=>s.replace('"./store"','"./store.mjs"').replace('"./model"','"./model.mjs"').replace('"./auth"','"./auth.mjs"').replace('"./unlink"','"./unlink.mjs"'));
globalThis.__teamkickTestEnv={};
const {blank,applyCommand,visibleState,summaries,sideOf,rosterFor,attendanceDraft,approvedGuests,REGIONS,iso,prune,KEEP,PRUNE_LIMIT,ANON_NAME,FORMATS,LEVELS,DAYS,levelOf,seoulStamp,mvpView,mvpWinners,periodRange,rankRows,nationalRanking,rankPhotoOpen,canSeeGame,gameTitle,restoreExpiredTeams,teamRankings,myChem,TEAM_RANK_MIN,CHEM_MIN}=await import(path.join(runtime,'model.mjs'));
const {whenText,whenRange}=await import(path.join(runtime,'when.mjs'));
const repository=await import(path.join(runtime,'store.mjs'));
const auth=await import(path.join(runtime,'auth.mjs'));
const mail=await import(path.join(runtime,'mail.mjs'));
const legal=await import(path.join(runtime,'legal.mjs'));
const news=await import(path.join(runtime,'news.mjs'));
const weather=await import(path.join(runtime,'weather.mjs'));
const calendar=await import(path.join(runtime,'calendar.mjs'));
const weatherServer=await import(path.join(runtime,'weather-server.mjs'));
const newsServer=await import(path.join(runtime,'news-server.mjs'));
const schema=await import(path.join(runtime,'schema.mjs'));
const kakao=await import(path.join(runtime,'kakao.mjs'));
const ownerConfig=await import(path.join(runtime,'owner-config.mjs'));
const backup=await import(path.join(runtime,'backup.mjs'));
const backupApi=await import(path.join(runtime,'backup-api.mjs'));
const health=await import(path.join(runtime,'health.mjs'));
const push=await import(path.join(runtime,'push.mjs'));
const social=await import(path.join(runtime,'social.mjs'));
const screens=await import(path.join(runtime,'screens-bits.mjs'));
const api=await import(path.join(runtime,'api.mjs'));
const unlinkLib=await import(path.join(runtime,'unlink.mjs'));
const apple=await import(path.join(runtime,'apple.mjs'));
const handoff=await import(path.join(runtime,'handoff.mjs'));
const closeLib=await import(path.join(runtime,'close.mjs'));
const chatServer=await import(path.join(runtime,'chat-server.mjs'));
const modelLib=await import(path.join(runtime,'model.mjs'));
const authApi=await import(path.join(runtime,'auth-api.mjs'));
const cronApi=await import(path.join(runtime,'cron-api.mjs'));
const storeSome=await import(path.join(runtime,'store-some.mjs'));
const migrateApi=await import(path.join(runtime,'migrate-api.mjs'));
const migrateLib=await import(path.join(runtime,'migrate.mjs'));
const chatApi=await import(path.join(runtime,'chat-api.mjs'));
const NOW=Date.now(),DAY=864e5;
const owner={id:'owner',name:'운영자',ownerSetup:true},A={id:'a',name:'A 주장'},B={id:'b',name:'B 주장'},C={id:'c',name:'C 주장'},member={id:'player',name:'선수'};
function command(s,a,c,when=NOW){return applyCommand(s,a,c,when)}
function fixture(){
  const s=blank();command(s,owner,{type:'setupOwner'},NOW-40*DAY);
  const teams=[A,B,C].map((actor,i)=>{
    const {teamId}=command(s,actor,{type:'createTeam',name:'팀 '+i,region:'서울',description:'테스트 팀'},NOW-30*DAY);
    command(s,owner,{type:'approveTeam',teamId},NOW-30*DAY);return teamId;
  });return {s,a:teams[0],b:teams[1],c:teams[2]};
}
function addPlayer(s,teamId,actor=member,when=NOW-20*DAY){
  command(s,actor,{type:'joinTeam',teamId,name:actor.name,position:'MF',number:9},when);
  const m=s.members.find(x=>x.teamId===teamId&&x.userId===actor.id);
  command(s,A,{type:'approveMember',teamId,memberId:m.id},when);return m;
}
function game(s,teamId,{start=NOW+2*DAY,listing=false}={}){
  return command(s,A,{type:'createGame',teamId,start:iso(start),end:iso(start+7200e3),venue:'축구장',address:'서울 마포구',external:listing?'':'외부 FC',listing},start-DAY).gameId;
}
function matchFixture(){
  const f=fixture(),gameId=game(f.s,f.a,{listing:true,start:NOW+2*DAY});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId});
  command(f.s,A,{type:'acceptMatch',teamId:f.a,gameId,requestId:f.s.requests[0].id});
  return {...f,gameId};
}
function guestFixture(){
  const f=fixture(),gameId=game(f.s,f.a,{start:NOW+3*DAY});
  command(f.s,A,{type:'openGuests',teamId:f.a,gameId,needed:2});
  return {...f,gameId};
}
function applyGuest(s,teamId,gameId,actor){return command(s,actor,{type:'applyGuest',teamId,gameId,name:actor.name,position:'FW',number:10}).guestId}
function localDatabase(){
  const db=new DatabaseSync(':memory:');
  for(const name of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(fs.readFileSync(path.join('drizzle',name),'utf8'));
  const api={prepare(sql){return {sql,args:[],bind(...args){this.args=args;return this},async first(){return db.prepare(this.sql).get(...this.args)??null},async run(){const r=db.prepare(this.sql).run(...this.args);return {success:true,meta:{changes:Number(r.changes??0)}}},async all(){return {results:db.prepare(this.sql).all(...this.args)}}}},async batch(statements){db.exec('BEGIN IMMEDIATE');try{const out=statements.map(x=>({success:true,results:db.prepare(x.sql).all(...x.args)}));db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}};
  globalThis.__teamkickTestEnv.DB=api;return db;
}

// 알림을 누르면 그 소식이 있는 화면으로 가야 한다. 화면 이름을 teamId 자리에 잘못
// 넣으면 알림이 **아예 보이지 않게** 된다(보이는 알림은 teamId 로 걸러진다).
const VIEWS=['home','schedule','matching','records','team','admin'];
// 목적지는 "화면" 또는 "화면:탭" 이다. 매칭은 탭이 여럿이라 탭까지 적는다.
const TABS=['guest','received','mine','open','confirmed','manage'];
// chat:·modal: 은 화면 대신 창을 연다(teamkick.go 와 screens.openNotification 이 처리). 둘 다 MY(team) 위에 뜬다.
const viewPart=to=>{const v=String(to||'').split(':')[0];return v==='chat'||v==='modal'?'team':v==='game'?'schedule':v==='invite'?'matching':v};
const tabPart0=to=>String(to||'').split(':')[1]||'';
const tabPart=to=>/^(chat|modal|invite|game):/.test(String(to||''))?'':tabPart0(to);
test('모든 알림이 갈 화면을 들고 있고, 화면 이름이 teamId 자리에 섞이지 않는다',()=>{
  const {s,a,b}=fixture();
  const m=addPlayer(s,a);
  const gameId=game(s,a,{listing:true,start:NOW+2*DAY});
  command(s,B,{type:'applyMatch',teamId:b,gameId});
  command(s,A,{type:'acceptMatch',teamId:a,gameId,requestId:s.requests[0].id});
  command(s,A,{type:'createNotice',teamId:a,title:'공지',body:'내용'});
  command(s,A,{type:'openGuests',teamId:a,gameId,needed:2});
  const guestId=applyGuest(s,a,gameId,C);
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId});
  command(s,A,{type:'editMember',teamId:a,memberId:m.id,name:'선수',position:'FW',number:7});
  command(s,member,{type:'correctRequest',teamId:a,message:'기록을 고쳐주세요'});
  assert.ok(s.notifications.length>6,'알림이 여러 종류 쌓여야 한다');
  // teamId 는 실제로 있는 팀이거나 비어 있어야 한다. 화면 이름이 그 자리에 들어가면
  // 그 알림은 화면에서 걸러져 **아예 보이지 않는다**(실제로 한 번 그렇게 만들었다).
  const teamIds=new Set(s.teams.map(x=>x.id));
  for(const n of s.notifications){
    assert.ok(VIEWS.includes(viewPart(n.to)),n.title+' 알림에 갈 화면이 없다: '+n.to);
    assert.ok(!tabPart(n.to)||TABS.includes(tabPart(n.to)),n.title+' 의 탭 이름이 이상하다: '+n.to);
    assert.ok(!n.teamId||teamIds.has(n.teamId),n.title+' 의 teamId 자리에 엉뚱한 값이 들어갔다: '+n.teamId);
    assert.ok(!VIEWS.includes(n.teamId),n.title+' 의 teamId 자리에 화면 이름이 들어갔다');
  }
  // 경기가 딸린 알림은 따로 적지 않아도 일정 화면으로 간다.
  const g=s.notifications.find(n=>n.title==='새 경기 일정');
  assert.equal(g.to,'schedule');
  assert.equal(s.notifications.find(n=>n.title==='새 팀 공지').to,'home');
  assert.equal(s.notifications.find(n=>n.title==='매칭 확정').to,'matching');
  // 용병·매칭 신청은 매칭 안에서도 갈 탭이 다르다. 화면까지만 보내면 묻힌다.
  assert.match(s.notifications.find(n=>n.title==='새 매칭 신청').to,/^chat:match:/,'주장에게는 경기 대화방(1.17)');
  assert.equal(s.notifications.find(n=>n.title==='용병 모집 시작').to,'matching:guest');
  assert.equal(s.notifications.find(n=>n.title==='새 용병 신청').to,'matching:guest');
  assert.equal(s.notifications.find(n=>n.title==='기록 정정 요청').to,'records');
});

test('주장은 올린 공지의 알림을 다시 보낼 수 있고, 6시간 안에는 다시 못 보낸다',()=>{
  const {s,a}=fixture();
  addPlayer(s,a);
  const {noticeId}=command(s,A,{type:'createNotice',teamId:a,title:'이번 주 경기',body:'집합'},NOW);
  assert.ok(noticeId,'공지 id 를 돌려줘야 다시 보낼 수 있다');
  // 올린 직후에는 방금 알림이 나갔으므로 다시 보낼 수 없다.
  assert.throws(()=>command(s,A,{type:'notifyNotice',teamId:a,noticeId},NOW+60e3),/6시간/);
  const before=s.notifications.filter(n=>n.title==='팀 공지 알림').length;
  const out=command(s,A,{type:'notifyNotice',teamId:a,noticeId},NOW+7*3600e3);
  assert.equal(out.notified,1,'글쓴이 본인을 뺀 팀원 수만큼 보낸다');
  const sent=s.notifications.filter(n=>n.title==='팀 공지 알림');
  assert.equal(sent.length,before+1);
  assert.equal(sent.at(-1).to,'home');
  assert.ok(sent.every(n=>n.userId!==A.id),'글쓴이 본인에게는 보내지 않는다');
  // 주장만 보낼 수 있다.
  assert.throws(()=>command(s,member,{type:'notifyNotice',teamId:a,noticeId},NOW+20*3600e3),/권한/);
  assert.throws(()=>command(s,A,{type:'notifyNotice',teamId:a,noticeId:'없는-공지'},NOW+20*3600e3),/찾을 수 없/);
});

test('승인된 용병이 그 경기의 참여 인원에 들어간다',()=>{
  const {s,a}=fixture();
  addPlayer(s,a);
  const gameId=game(s,a,{start:NOW+3*DAY});
  command(s,A,{type:'openGuests',teamId:a,gameId,needed:2});
  const before=visibleState(s,A.id,a).sides.find(z=>z.gameId===gameId);
  assert.deepEqual(before.guestRoster,[],'승인 전에는 비어 있어야 한다');
  const guestId=applyGuest(s,a,gameId,C);
  const pending=visibleState(s,A.id,a).sides.find(z=>z.gameId===gameId);
  assert.deepEqual(pending.guestRoster,[],'신청만 해서는 들어가지 않는다');
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId});
  const after=visibleState(s,A.id,a).sides.find(z=>z.gameId===gameId);
  assert.equal(after.guestRoster.length,1,'승인하면 참여 인원에 들어간다');
  assert.equal(after.guestRoster[0].name,C.name);
  // 용병은 팀원 명단·출석에는 넣지 않는다(ASM-04).
  assert.ok(!after.roster.some(x=>x.name===C.name),'용병이 팀원 명단에 섞이면 안 된다');
  command(s,A,{type:'cancelGuest',teamId:a,gameId,guestId});
  assert.deepEqual(visibleState(s,A.id,a).sides.find(z=>z.gameId===gameId).guestRoster,[],
    '확정을 취소하면 참여 인원에서도 빠진다');
});

// T20: 새 가입은 소셜로만 받는다. 화면에서 감추는 것만으로는 부족하고 서버가 막아야 한다.
// 다만 소셜이 하나도 준비되지 않은 곳에서는 막으면 아무도 가입할 수 없게 된다.
async function authPost(body){
  const res=await authApi.POST(new Request('https://teamkick.test/api/auth',
    {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
  return {status:res.status,body:await res.json()};
}
test('기본 정책은 이메일 가입을 거절하고 기존 로그인·복구 경로는 유지한다',async()=>{
  globalThis.__teamkickSocial=true;globalThis.__teamkickSignups=[];
  const out=await authPost({action:'signup',email:'a@b.test',password:'12345678',name:'새 사람',agree:true,adult:true});
  assert.equal(out.status,403);
  assert.match(out.body.error,/카카오·네이버·구글/);
  assert.equal(globalThis.__teamkickSignups.length,0,'거절했으면 계정을 만들면 안 된다');

  // 이미 가입한 이메일 계정은 그대로 쓸 수 있어야 한다. 이게 막히면 기존 사용자가 잠긴다.
  assert.equal((await authPost({action:'login',email:'a@b.test',password:'12345678'})).status,200);
  assert.equal((await authPost({action:'forgot',email:'a@b.test'})).status,200);
  assert.equal((await authPost({action:'reset',token:'x',password:'12345678'})).status,200);
});
test('이메일 가입을 명시적으로 켠 환경에서만 가입할 수 있다',async()=>{
  globalThis.__teamkickTestEnv.EMAIL_SIGNUP_ENABLED='true';
  globalThis.__teamkickSocial=false;globalThis.__teamkickSignups=[];
  const out=await authPost({action:'signup',email:'a@b.test',password:'12345678',name:'새 사람',agree:true,adult:true});
  assert.equal(out.status,200);
  assert.equal(globalThis.__teamkickSignups.length,1);
  delete globalThis.__teamkickTestEnv.EMAIL_SIGNUP_ENABLED;
});

test('매칭 신청이 언제 확정·거절·철회됐는지 시각이 남는다',()=>{
  // 지나고 나면 되살릴 수 없는 값이다. 화면에 "확정 시각" 을 보여주려면 여기서 쌓아야 한다.
  const f=fixture(),gameId=game(f.s,f.a,{listing:true,start:NOW+2*DAY});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId});
  command(f.s,C,{type:'applyMatch',teamId:f.c,gameId});
  const req=id=>f.s.requests.find(x=>x.teamId===id&&x.gameId===gameId);
  assert.ok(!req(f.b).decidedAt,'신청만 했을 때는 결정 시각이 없다');
  const when=NOW+3600e3;
  command(f.s,A,{type:'acceptMatch',teamId:f.a,gameId,requestId:req(f.b).id},when);
  assert.equal(req(f.b).status,'accepted');
  assert.equal(req(f.b).decidedAt,iso(when),'수락한 시각이 남아야 한다');
  // 같이 밀려난 다른 신청에도 남는다
  assert.equal(req(f.c).status,'closed');
  assert.equal(req(f.c).decidedAt,iso(when));

  // 거절과 철회도 같은 자리에 남는다
  const g2=game(f.s,f.a,{listing:true,start:NOW+5*DAY});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId:g2});
  const r2=f.s.requests.find(x=>x.gameId===g2&&x.teamId===f.b);
  command(f.s,A,{type:'rejectMatch',teamId:f.a,gameId:g2,requestId:r2.id},when+60e3);
  assert.equal(r2.decidedAt,iso(when+60e3),'거절 시각');

  const g3=game(f.s,f.a,{listing:true,start:NOW+6*DAY});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId:g3});
  const r3=f.s.requests.find(x=>x.gameId===g3&&x.teamId===f.b);
  command(f.s,B,{type:'withdrawMatch',teamId:f.b,gameId:g3,requestId:r3.id},when+120e3);
  assert.equal(r3.decidedAt,iso(when+120e3),'철회 시각');
});

test('우리 팀이 낸 매칭 신청은 주장뿐 아니라 팀원에게도 보인다',()=>{
  // 사용자 요청: "내가 신청한 매칭" 을 팀원이 함께 본다. 서버는 이미 그렇게 준다 —
  // 이 테스트로 고정해 두고, 화면 이름만 바꾸면 된다.
  const f=fixture(),gameId=game(f.s,f.a,{listing:true,start:NOW+2*DAY});
  command(f.s,member,{type:'joinTeam',teamId:f.b,name:'선수',position:'MF',number:9});
  const m=f.s.members.find(x=>x.teamId===f.b&&x.userId===member.id);
  command(f.s,B,{type:'approveMember',teamId:f.b,memberId:m.id});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId});
  const asMember=visibleState(f.s,member.id,f.b).requests;
  assert.equal(asMember.length,1,'팀원도 우리 팀 신청을 본다');
  assert.equal(asMember[0].teamId,f.b);
  // 남의 팀 신청은 보이지 않는다
  assert.ok(!visibleState(f.s,member.id,f.b).requests.some(r=>r.teamId!==f.b));
  assert.ok(m);
});

// 사용자 제보: 토요일 당일인데 D-1 로 나왔다. 시간 차이를 올림해서 세고 있었다.
test('남은 날짜는 한국 날짜로 센다 — 당일이면 D-day',()=>{
  const day=ms=>Math.floor((ms+9*3600e3)/864e5);   // app/teamkick.tsx 의 seoulDay
  const dday=(start,now)=>Math.max(0,day(Date.parse(start))-day(Date.parse(now)));
  // 한국 9/19(토) 아침 9시에 본 그날 저녁 7시 경기 → 오늘이다
  assert.equal(dday('2026-09-19T10:00:00.000Z','2026-09-19T00:00:00.000Z'),0,'같은 날이면 0');
  // 예전 방식(시간 차이 올림)이라면 1 이 나온다. 그게 제보받은 증상이다.
  assert.equal(Math.ceil((Date.parse('2026-09-19T10:00:00.000Z')-Date.parse('2026-09-19T00:00:00.000Z'))/864e5),1);
  assert.equal(dday('2026-09-20T01:00:00.000Z','2026-09-19T23:00:00.000Z'),0,'두 시각 다 한국 9/20 이면 0');
  assert.equal(dday('2026-09-20T10:00:00.000Z','2026-09-19T10:00:00.000Z'),1,'하루 뒤면 1');
  // 한국에서 날짜가 넘어가는 자리: UTC 15:00 이 KST 자정이다
  assert.equal(dday('2026-09-19T15:00:00.000Z','2026-09-19T14:00:00.000Z'),1,'자정을 넘기면 1');
  assert.equal(dday('2026-09-18T00:00:00.000Z','2026-09-19T00:00:00.000Z'),0,'지난 경기는 0 으로 붙든다');
});

test('팀 공지는 고정한 것을 먼저, 그다음 최근에 쓴 것부터 보여준다',()=>{
  const {s,a}=fixture();
  command(s,A,{type:'createNotice',teamId:a,title:'가장 먼저 쓴 글',body:'1'},NOW-3*DAY);
  command(s,A,{type:'createNotice',teamId:a,title:'가운데 글',body:'2'},NOW-2*DAY);
  command(s,A,{type:'createNotice',teamId:a,title:'가장 나중에 쓴 글',body:'3'},NOW-1*DAY);
  command(s,A,{type:'createNotice',teamId:a,title:'고정한 오래된 글',body:'4',pinned:true},NOW-4*DAY);
  const titles=visibleState(s,A.id,a).notices.map(x=>x.title);
  assert.equal(titles[0],'고정한 오래된 글','고정한 공지가 맨 위여야 한다');
  assert.deepEqual(titles.slice(1),['가장 나중에 쓴 글','가운데 글','가장 먼저 쓴 글'],'나머지는 최근 순이어야 한다');
});

test('알림 문구는 UTC 원문이 아니라 Asia/Seoul 로 적힌다',()=>{
  // 이 컨테이너의 시스템 시간대는 UTC 다. 그래도 알림은 한국 시각이어야 한다.
  assert.equal(seoulStamp('2026-09-21T16:00:00.000Z'),'9월 22일 (화) 01:00'); // 날짜가 넘어가는 자리
  assert.equal(seoulStamp('2026-09-22T01:00:00.000Z'),'9월 22일 (화) 10:00');
  assert.equal(seoulStamp('2026-12-31T15:00:00.000Z'),'1월 1일 (금) 00:00'); // 해가 바뀌는 자리
  const {s,a}=fixture();
  const start=NOW+2*DAY;
  command(s,A,{type:'createGame',teamId:a,start:iso(start),end:iso(start+7200e3),venue:'난지천공원',address:'서울 마포구',external:'외부 FC'},start-DAY);
  const n=s.notifications.find(x=>x.title==='새 경기 일정');
  assert.ok(n,'경기 알림이 있어야 한다');
  assert.ok(!/\d{4}-\d{2}-\d{2}T/.test(n.body),'ISO 원문이 알림에 그대로 나가면 안 된다: '+n.body);
  assert.equal(n.body,whenRange(iso(start),iso(start+7200e3))+' 난지천공원');
});

test('1.19 날짜 표기: 10/7(수) 오전 10시~12시, 점 없이',()=>{
  assert.equal(whenText('2026-10-07T01:00:00.000Z'),'10/7(수) 오전 10시');
  assert.equal(whenRange('2026-10-07T01:00:00.000Z','2026-10-07T03:00:00.000Z'),'10/7(수) 오전 10시~12시');
  assert.equal(whenRange('2026-10-07T02:00:00.000Z','2026-10-07T04:00:00.000Z'),'10/7(수) 오전 11시~오후 1시');
  assert.equal(whenRange('2026-10-07T10:30:00.000Z','2026-10-07T12:30:00.000Z'),'10/7(수) 오후 7시 30분~9시 30분');
  assert.equal(whenText('2026-10-06T15:00:00.000Z'),'10/7(수) 오전 12시'); // 한국 자정 = 날짜가 넘어간 쪽
});

test('1.19 일정 변경 제안 알림은 UTC 원문이 아니라 한국 시간으로 적는다',()=>{
  const {s,a,b}=fixture();
  const start=NOW+3*DAY;
  const {gameId}=command(s,A,{type:'createGame',teamId:a,start:iso(start),end:iso(start+7200e3),venue:'난지천',address:'서울',listing:true},NOW);
  command(s,B,{type:'applyMatch',teamId:b,gameId,message:'hi'},NOW);
  const r=s.requests.find(x=>x.gameId===gameId);
  command(s,A,{type:'acceptMatch',teamId:a,gameId,requestId:r.id},NOW);
  const ns=start+DAY;
  command(s,A,{type:'changeGame',teamId:a,gameId,start:iso(ns),end:iso(ns+7200e3),venue:'수지체육공원',address:'용인'},NOW);
  const n=s.notifications.filter(x=>x.title==='일정 변경 제안').pop();
  assert.ok(n);
  assert.ok(!/\d{4}-\d{2}-\d{2}T/.test(n.body),'ISO 원문 금지: '+n.body);
  assert.ok(n.body.startsWith(whenRange(iso(ns),iso(ns+7200e3))+' 수지체육공원'),n.body);
  // 상대가 있는 경기는 바로 바뀌지 않고 제안으로 남는다
  const g=s.games.find(x=>x.id===gameId);
  assert.equal(g.start,iso(start));assert.ok(g.change);
});

test('1.19 투표 마감: 운영진이 지금 마감하면 더 이상 투표할 수 없고 팀에 알린다',()=>{
  const {s,a}=fixture();
  const start=NOW+3*DAY;
  const {gameId}=command(s,A,{type:'createGame',teamId:a,start:iso(start),end:iso(start+7200e3),venue:'난지천',address:'서울'},NOW);
  command(s,A,{type:'vote',teamId:a,gameId,value:'yes'},NOW);
  command(s,A,{type:'closeVote',teamId:a,gameId},NOW+1000);
  const side=s.sides.find(x=>x.gameId===gameId&&x.teamId===a);
  assert.equal(side.deadline,iso(NOW+1000));
  const n=s.notifications.find(x=>x.title==='참여 투표 마감');
  assert.ok(n&&n.body.startsWith('참여 1명으로 마감했어요.'),n?.body);
  assert.throws(()=>command(s,A,{type:'vote',teamId:a,gameId,value:'no'},NOW+2000),/마감/);
  assert.throws(()=>command(s,A,{type:'closeVote',teamId:a,gameId},NOW+3000),/이미 마감/);
});

test('팀 등록 상태 알림은 영문 상태값 대신 한국어와 사유를 보여준다',()=>{
  const s=blank();
  command(s,owner,{type:'setupOwner'},NOW-40*DAY);
  const {teamId}=command(s,A,{type:'createTeam',name:'상태팀',region:'서울',description:'테스트'},NOW-30*DAY);
  command(s,owner,{type:'approveTeam',teamId},NOW-30*DAY);
  const approved=s.notifications.filter(x=>x.title==='팀 등록 상태 변경').at(-1);
  assert.ok(!/active|rejected|suspended|pending/.test(approved.body),'영문 상태값이 그대로 나가면 안 된다: '+approved.body);
  assert.match(approved.body,/승인됐어요/);
  command(s,owner,{type:'suspendTeam',teamId,reason:'신고 확인 중'},NOW-10*DAY);
  const suspended=s.notifications.filter(x=>x.title==='팀 등록 상태 변경').at(-1);
  assert.match(suspended.body,/이용이 정지됐어요/);
  assert.match(suspended.body,/신고 확인 중/,'정지 사유를 당사자가 알 수 있어야 한다');
});

test('운영자 초기 설정은 검증된 코드가 필요하고 팀 승인 권한이 분리된다',()=>{
  const s=blank();assert.throws(()=>command(s,A,{type:'setupOwner'}),/초기 설정 코드/);
  const f=fixture();assert.throws(()=>command(f.s,A,{type:'approveTeam',teamId:f.c}),/운영자/);
  assert.throws(()=>command(f.s,owner,{type:'setupOwner'}),/이미 완료/);
  assert.equal(visibleState(f.s,'stranger').members.length,0);
  assert.equal(visibleState(f.s,'stranger').games.length,0);
});

test('주장만 가입을 승인하며 탈퇴 직후 수정 권한이 사라진다',()=>{
  const {s,a,b}=fixture();command(s,member,{type:'joinTeam',teamId:a,name:'선수'});
  const m=s.members.find(x=>x.userId===member.id);
  assert.throws(()=>command(s,B,{type:'approveMember',teamId:a,memberId:m.id}),/권한/);
  assert.equal(visibleState(s,member.id,a).teamId,'');
  command(s,A,{type:'approveMember',teamId:a,memberId:m.id});
  command(s,A,{type:'setRole',teamId:a,memberId:m.id,role:'manager'});
  assert.throws(()=>command(s,member,{type:'invite',teamId:a}),/권한/);
  assert.throws(()=>command(s,member,{type:'createNotice',teamId:b,title:'침범',body:'안됨'}),/권한/);
  command(s,member,{type:'leaveTeam',teamId:a});
  assert.throws(()=>command(s,member,{type:'editProfile',teamId:a,name:'선수',position:'FW',number:1}),/권한/);
});

test('매칭 수락은 한 팀만 가능하고 같은 경기를 양쪽 달력에 연결한다',()=>{
  const {s,a,b,c}=fixture(),g=game(s,a,{listing:true});
  command(s,B,{type:'applyMatch',teamId:b,gameId:g});command(s,C,{type:'applyMatch',teamId:c,gameId:g});
  command(s,A,{type:'acceptMatch',teamId:a,gameId:g,requestId:s.requests[0].id});
  assert.equal(s.games.length,1);assert.equal(s.sides.length,2);assert.equal(s.requests[1].status,'closed');
  assert.equal(visibleState(s,A.id,a).games[0].id,visibleState(s,B.id,b).games[0].id);
  assert.throws(()=>command(s,A,{type:'acceptMatch',teamId:a,gameId:g,requestId:s.requests[1].id}),/이미 처리/);
  assert.throws(()=>game(s,a),/같은 시간/);
});

test('서로의 출석, 공지, 초대 토큰은 상대팀에 공개되지 않는다',()=>{
  const {s,a,b,gameId}=matchFixture();
  command(s,A,{type:'sideSettings',teamId:a,gameId,note:'팀 A 비공개',meeting:'09:40'});
  command(s,A,{type:'createNotice',teamId:a,title:'팀 A 공지',body:'우리 팀만'});
  command(s,A,{type:'invite',teamId:a});
  const v=visibleState(s,B.id,b);
  assert.ok(v.sides.every(x=>x.teamId===b));assert.equal(v.notices.length,0);assert.equal(v.invites.length,0);
  assert.ok(!JSON.stringify(v).includes('팀 A 비공개'));
});

test('출석 초안은 투표에서 채우고 확정·정정해도 한 경기로 집계한다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a),g=game(s,a,{start:NOW-2*DAY}),z=sideOf(s,g,a);
  command(s,member,{type:'vote',teamId:a,gameId:g,value:'yes'},NOW-3*DAY);
  assert.throws(()=>command(s,member,{type:'vote',teamId:a,gameId:g,value:'no'}),/마감/);
  command(s,A,{type:'completeGame',teamId:a,gameId:g});
  const values=attendanceDraft(s,z,s.games[0]);assert.equal(values[m.id],true);
  command(s,A,{type:'attendance',teamId:a,gameId:g,values});command(s,A,{type:'attendance',teamId:a,gameId:g,values});
  let summary=summaries(visibleState(s,A.id,a),'1970','2100');assert.equal(summary.players.find(x=>x.id===m.id).attend,1);
  command(s,A,{type:'attendance',teamId:a,gameId:g,values:{...values,[m.id]:false}});
  summary=summaries(visibleState(s,A.id,a),'1970','2100');assert.equal(summary.players.find(x=>x.id===m.id).attend,0);
  assert.equal(summary.players.find(x=>x.id===m.id).eligible,1);
});

test('수기 득점은 출석·합계를 검증하고 정정 시 덮어쓰며 취소 경기는 제외한다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a),g=game(s,a,{start:NOW-2*DAY}),z=sideOf(s,g,a);
  command(s,A,{type:'completeGame',teamId:a,gameId:g});
  const attendance=Object.fromEntries(rosterFor(s,z,s.games[0]).map(x=>[x.id,true]));
  command(s,A,{type:'attendance',teamId:a,gameId:g,values:attendance});
  command(s,A,{type:'result',teamId:a,gameId:g,own:2,opponent:1});
  assert.throws(()=>command(s,A,{type:'records',teamId:a,gameId:g,values:{[m.id]:{goals:-1,assists:0}}}),/숫자 범위/);
  assert.throws(()=>command(s,A,{type:'records',teamId:a,gameId:g,values:{[m.id]:{goals:3,assists:0}}}),/합이/);
  const c={type:'records',teamId:a,gameId:g,values:{[m.id]:{goals:'2',assists:0}}};
  command(s,A,c);command(s,A,c);
  let stats=summaries(visibleState(s,A.id,a),'1970','2100');assert.equal(stats.players.find(x=>x.id===m.id).goals,2);assert.equal(stats.wins,1);
  // 1.20: 끝난 경기는 취소할 수 없다(기록 악용 방지). 취소된 경기가 기록에서 빠지는지는 상태를 직접 바꿔 확인한다.
  assert.throws(()=>command(s,A,{type:'cancelGame',teamId:a,gameId:g,reason:'우천 취소 정정'}),/끝난 경기는 취소/);
  assert.throws(()=>command(s,A,{type:'sideSettings',teamId:a,gameId:g,note:'x'}),/끝난 경기/);
  s.games.find(x=>x.id===g).status='cancelled';
  stats=summaries(visibleState(s,A.id,a),'1970','2100');assert.equal(stats.played,0);assert.equal(stats.winRate,null);assert.equal(stats.players.find(x=>x.id===m.id).goals,0);
});

// 경기가 끝나면 용병 모집은 저절로 닫혀야 한다. 예전에는 "용병 모집 중" 이 그대로
// 남아 지난 경기 줄에 붙어 있었다(사장님 제보).
test('경기를 완료 처리하면 용병 모집과 대기 중인 용병 신청이 닫힌다',()=>{
  const {s,a}=guestFixture(),gameId=s.games[0].id;
  const guestId=applyGuest(s,a,gameId,B);
  assert.equal(sideOf(s,gameId,a).guestStatus,'open');
  assert.equal(s.guests.find(x=>x.id===guestId).status,'pending');
  s.games[0].start=iso(NOW-2*DAY);s.games[0].end=iso(NOW-2*DAY+7200e3);
  command(s,A,{type:'completeGame',teamId:a,gameId});
  assert.equal(sideOf(s,gameId,a).guestStatus,'closed');
  assert.equal(s.guests.find(x=>x.id===guestId).status,'closed');
  // 이미 승인된 용병은 건드리지 않는다 — 그 경기에 실제로 뛴 사람이다.
  const f2=guestFixture(),g2=f2.s.games[0].id;
  const approved=applyGuest(f2.s,f2.a,g2,B);
  command(f2.s,A,{type:'approveGuest',teamId:f2.a,gameId:g2,guestId:approved});
  f2.s.games[0].start=iso(NOW-2*DAY);f2.s.games[0].end=iso(NOW-2*DAY+7200e3);
  command(f2.s,A,{type:'completeGame',teamId:f2.a,gameId:g2});
  assert.equal(f2.s.guests.find(x=>x.id===approved).status,'approved');
});

// 사장님 요청: 팀 점수를 먼저 확정해야 선수 기록을 넣을 수 있던 순서를 뒤집었다.
// 이제 우리 팀 점수는 선수 골 + 자책골 + 미상의 **합으로 구하고**, 손으로 넣는
// 숫자는 상대팀 득점뿐이다. 합이 안 맞아 저장이 막히는 일이 없어야 한다.
test('경기 기록은 선수 기록을 먼저 받고 우리 팀 점수를 합으로 구한다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a),g=game(s,a,{start:NOW-2*DAY}),z=sideOf(s,g,a);
  command(s,A,{type:'completeGame',teamId:a,gameId:g});
  // 출석 확정 전에는 받지 않는다. 누가 뛰었는지 모르면 기록할 대상이 없다.
  assert.throws(()=>command(s,A,{type:'matchRecord',teamId:a,gameId:g,values:{},opponent:0}),/출석 확정/);
  const attendance=Object.fromEntries(rosterFor(s,z,s.games[0]).map(x=>[x.id,true]));
  command(s,A,{type:'attendance',teamId:a,gameId:g,values:attendance});
  // 점수를 한 번도 넣지 않은 상태에서 바로 선수 기록부터 넣을 수 있어야 한다.
  const out=command(s,A,{type:'matchRecord',teamId:a,gameId:g,
    values:{[m.id]:{goals:2,assists:1}},ownGoals:1,unknownGoals:0,opponent:1});
  assert.equal(out.total,3);
  const game0=s.games.find(x=>x.id===g);
  assert.equal(game0.result.status,'confirmed');   // 외부 상대팀이라 바로 확정
  assert.equal(game0.home===a?game0.result.a:game0.result.b,3);
  assert.equal(game0.home===a?game0.result.b:game0.result.a,1);
  assert.equal(sideOf(s,g,a).recordsFinal,true);
  const stats=summaries(visibleState(s,A.id,a),'1970','2100');
  assert.equal(stats.players.find(x=>x.id===m.id).goals,2);
  assert.equal(stats.goals,3);assert.equal(stats.against,1);assert.equal(stats.wins,1);
  // 도움은 우리 선수가 넣은 골에만 붙는다. 자책골에는 도움이 없다.
  assert.throws(()=>command(s,A,{type:'matchRecord',teamId:a,gameId:g,
    values:{[m.id]:{goals:0,assists:2}},ownGoals:1,unknownGoals:0,opponent:0}),/도움 합계/);
  // 출석하지 않은 사람은 기록할 수 없다.
  command(s,A,{type:'attendance',teamId:a,gameId:g,values:{...attendance,[m.id]:false}});
  assert.throws(()=>command(s,A,{type:'matchRecord',teamId:a,gameId:g,
    values:{[m.id]:{goals:1,assists:0}},ownGoals:0,unknownGoals:0,opponent:0}),/출석 확정된 선수/);
});

test('경기 기록은 주장만 넣고 상대팀이 확인해야 확정된다',()=>{
  const {s,a,b,gameId}=matchFixture();
  const m=addPlayer(s,a);
  s.games[0].start=iso(NOW-2*DAY);s.games[0].end=iso(NOW-2*DAY+7200e3);
  command(s,A,{type:'completeGame',teamId:a,gameId});
  const z=sideOf(s,gameId,a),attendance=Object.fromEntries(rosterFor(s,z,s.games[0]).map(x=>[x.id,true]));
  command(s,A,{type:'attendance',teamId:a,gameId,values:attendance});
  // 매니저(일반 팀원)는 팀 점수를 정할 수 없다. 점수는 상대팀과 맞물린 값이다.
  assert.throws(()=>command(s,member,{type:'matchRecord',teamId:a,gameId,
    values:{[m.id]:{goals:1,assists:0}},ownGoals:0,unknownGoals:0,opponent:0}),/권한|주장/);
  command(s,A,{type:'matchRecord',teamId:a,gameId,values:{[m.id]:{goals:2,assists:0}},ownGoals:0,unknownGoals:0,opponent:1});
  const g0=s.games[0];
  assert.equal(g0.result.status,'pending');            // 아직 확정 아님
  assert.equal(g0.resultProposal.status,'pending');
  assert.equal(sideOf(s,gameId,a).recordsFinal,true);  // 우리 기록은 이미 저장됨
  command(s,B,{type:'confirmResult',teamId:b,gameId,revision:g0.resultProposal.revision,agree:true});
  assert.equal(s.games[0].result.status,'confirmed');
  // 확정된 점수와 우리 기록의 합이 같으므로 다시 입력하라고 하지 않는다.
  assert.equal(sideOf(s,gameId,a).recordsFinal,true);
});

test('확정된 점수가 우리 기록 합과 다르면 그 팀만 기록을 다시 받는다',()=>{
  const {s,a,b,gameId}=matchFixture();
  const m=addPlayer(s,a);
  s.games[0].start=iso(NOW-2*DAY);s.games[0].end=iso(NOW-2*DAY+7200e3);
  command(s,A,{type:'completeGame',teamId:a,gameId});
  const z=sideOf(s,gameId,a),attendance=Object.fromEntries(rosterFor(s,z,s.games[0]).map(x=>[x.id,true]));
  command(s,A,{type:'attendance',teamId:a,gameId,values:attendance});
  command(s,A,{type:'matchRecord',teamId:a,gameId,values:{[m.id]:{goals:2,assists:0}},ownGoals:0,unknownGoals:0,opponent:1});
  // 상대 주장이 다른 점수를 제안하고 우리가 받아들이면 합이 달라진다.
  command(s,B,{type:'result',teamId:b,gameId,own:1,opponent:5});
  const proposal=s.games[0].resultProposal;
  command(s,A,{type:'confirmResult',teamId:a,gameId,revision:proposal.revision,agree:true});
  assert.equal(s.games[0].result.status,'confirmed');
  assert.equal(sideOf(s,gameId,a).recordsFinal,false); // 5골인데 기록은 2골 -> 다시 받는다
});

test('수정 전 결과와 일정 제안은 승인되지 않으며 일정 변경 시 재투표한다',()=>{
  const {s,a,b,gameId}=matchFixture(),g=s.games[0];
  command(s,A,{type:'vote',teamId:a,gameId,value:'yes'});
  const change={type:'changeGame',teamId:a,gameId,start:iso(NOW+4*DAY),end:iso(NOW+4*DAY+7200e3),venue:'새 구장',address:'서울'};
  command(s,A,change);const old=g.change.proposalId;command(s,A,{...change,venue:'최종 구장'});
  assert.throws(()=>command(s,B,{type:'confirmChange',teamId:b,gameId,proposalId:old}),/최신/);
  command(s,B,{type:'confirmChange',teamId:b,gameId,proposalId:g.change.proposalId});
  assert.deepEqual(sideOf(s,gameId,a).votes,{});assert.equal(g.venue,'최종 구장');
  command(s,A,{type:'completeGame',teamId:a,gameId},NOW+5*DAY);
  command(s,A,{type:'result',teamId:a,gameId,own:1,opponent:0},NOW+5*DAY);const revision=g.resultProposal.revision;
  command(s,A,{type:'result',teamId:a,gameId,own:2,opponent:0},NOW+5*DAY);
  assert.throws(()=>command(s,B,{type:'confirmResult',teamId:b,gameId,revision}),/최신/);
  command(s,B,{type:'confirmResult',teamId:b,gameId,revision:g.resultProposal.revision},NOW+5*DAY);
  assert.equal(g.result.a,2);assert.equal(g.result.status,'confirmed');
});

test('재가입해도 선수 ID와 과거 출석 대상 이력이 유지된다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a),g=game(s,a,{start:NOW-2*DAY});
  command(s,member,{type:'leaveTeam',teamId:a},NOW-DAY);
  assert.ok(rosterFor(s,sideOf(s,g,a),s.games[0]).some(x=>x.id===m.id));
  const again=addPlayer(s,a,member,NOW);assert.equal(again.id,m.id);assert.equal(again.periods.length,2);
  assert.equal(s.members.filter(x=>x.userId===member.id&&x.teamId===a).length,1);
});

test('실제 저장 SQL은 동시 매칭 수락 중 한 건만 저장하고 나머지를 원자적으로 롤백한다',async()=>{
  const db=localDatabase(),{s,a,b,c}=fixture(),g=game(s,a,{listing:true});
  command(s,B,{type:'applyMatch',teamId:b,gameId:g});command(s,C,{type:'applyMatch',teamId:c,gameId:g});
  await repository.commit(blank(),s,0);
  const one=await repository.load(),two=await repository.load(),after1=structuredClone(one.state),after2=structuredClone(two.state);
  command(after1,A,{type:'acceptMatch',teamId:a,gameId:g,requestId:s.requests[0].id});
  command(after2,A,{type:'acceptMatch',teamId:a,gameId:g,requestId:s.requests[1].id});
  const outcomes=await Promise.allSettled([repository.commit(one.state,after1,one.version),repository.commit(two.state,after2,two.version)]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
  const final=await repository.load();assert.equal(final.state.games[0].away,b);assert.equal(final.state.sides.length,2);assert.equal(final.version,2);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM write_guards').get().n,0);db.close();
});

test('API는 서버 로그인 신원을 사용하고 중복 저장 요청을 다시 적용하지 않는다',async()=>{
  const db=localDatabase(),{s,a}=fixture();await repository.commit(blank(),s,0);
  globalThis.__teamkickTestIdentity={userId:A.id,fullName:A.name};
  const payload={type:'createGame',teamId:a,mutationId:'unique-request-1',userId:'forged-id',start:iso(NOW+8*DAY),end:iso(NOW+8*DAY+7200e3),venue:'축구장',address:'서울'};
  const req=()=>new Request('https://example.test/api/app',{method:'POST',headers:{'content-type':'application/json',origin:'https://example.test'},body:JSON.stringify(payload)});
  assert.equal((await api.POST(req())).status,200);assert.equal((await api.POST(req())).status,200);
  const final=await repository.load();assert.equal(final.state.games.length,1);assert.equal(final.state.audit.at(-1).actor,A.id);
  globalThis.__teamkickTestIdentity=null;assert.equal((await api.POST(req())).status,401);
  db.close();
});

// 저장 응답에 새 화면 상태가 들어 있어야 한다. 들어 있지 않으면 화면이 저장 뒤에
// 한 번 더 읽어와야 해서 기다리는 시간이 두 배가 된다.
test('저장 응답이 새 화면 상태를 그대로 담아 준다',async()=>{
  const db=localDatabase(),{s,a,b}=fixture();
  // A 가 두 팀에 속해야 "보던 팀"이 첫 번째 팀과 구분된다. 한 팀뿐이면 무엇을
  // 보내도 그 팀이 나와서, 보던 팀을 무시해도 테스트가 통과해 버린다.
  command(s,A,{type:'joinTeam',teamId:b,name:A.name,position:'MF',number:7},NOW-20*DAY);
  const joined=s.members.find(x=>x.teamId===b&&x.userId===A.id);
  command(s,B,{type:'approveMember',teamId:b,memberId:joined.id},NOW-20*DAY);
  await repository.commit(blank(),s,0);
  globalThis.__teamkickTestIdentity={userId:A.id,fullName:A.name};
  const send=body=>api.POST(new Request('https://example.test/api/app',{method:'POST',
    headers:{'content-type':'application/json',origin:'https://example.test'},body:JSON.stringify(body)}));

  const res=await send({type:'createGame',teamId:a,mutationId:'m-state-1',
    start:iso(NOW+8*DAY),end:iso(NOW+8*DAY+7200e3),venue:'축구장',address:'서울'});
  assert.equal(res.status,200);
  const body=await res.json();
  // 방금 만든 경기가 응답에 이미 있어야 한다. 다시 읽어올 필요가 없어야 한다.
  assert.equal(body.games.length,1,'저장 응답에 새 경기가 들어 있어야 한다');
  assert.equal(body.teamId,a,'보고 있던 팀 기준으로 와야 한다');
  for(const key of ['teams','members','mine','games','sides','notices','notifications','requests'])
    assert.ok(key in body,'저장 응답에 "'+key+'" 가 있어야 한다');

  // 팀이 없는 명령에서도 보던 팀이 유지되어야 한다. 그렇지 않으면 저장할 때마다
  // 선택한 팀이 멋대로 바뀐다.
  // 두 번째 팀을 보고 있었다면 저장 뒤에도 두 번째 팀이어야 한다.
  const kept=await send({type:'readNotifications',mutationId:'m-state-2',viewTeam:b});
  assert.equal((await kept.json()).teamId,b,'viewTeam 으로 보던 팀이 유지되어야 한다');
  // 보던 팀을 보내지 않으면 첫 번째 팀으로 돌아간다. 위와 값이 달라야 의미가 있다.
  const noView=await send({type:'readNotifications',mutationId:'m-state-2b'});
  assert.equal((await noView.json()).teamId,a);

  // 명령의 대상 팀이 보던 팀보다 앞선다. 반대로 하면 방금 바꾼 팀이 아니라
  // 엉뚱한 팀의 화면이 돌아온다.
  const targeted=await send({type:'editProfile',teamId:b,mutationId:'m-state-2c',viewTeam:a,
    name:A.name,position:'FW',number:7});
  assert.equal(targeted.status,200);
  assert.equal((await targeted.json()).teamId,b,'명령의 대상 팀이 우선이어야 한다');

  // 같은 요청을 다시 보내도(재전송) 상태를 함께 줘야 한다.
  const again=await send({type:'createGame',teamId:a,mutationId:'m-state-1',
    start:iso(NOW+8*DAY),end:iso(NOW+8*DAY+7200e3),venue:'축구장',address:'서울'});
  const repeat=await again.json();
  assert.equal(repeat.games.length,1,'재전송 응답에도 상태가 있어야 한다');

  // viewTeam 은 보는 기준일 뿐이라 권한을 넘겨주지 않는다.
  globalThis.__teamkickTestIdentity={userId:'stranger',fullName:'남'};
  const outsider=await send({type:'readNotifications',mutationId:'m-state-3',viewTeam:a});
  const seen=await outsider.json();
  assert.equal(seen.teamId,'','속하지 않은 팀을 viewTeam 으로 보내도 열리면 안 된다');
  assert.equal(seen.members.length,0,'속하지 않은 팀의 팀원이 보이면 안 된다');

  globalThis.__teamkickTestIdentity=null;db.close();
});

const G1={id:'guest-1',name:'용병1'},G2={id:'guest-2',name:'용병2'},G3={id:'용병3-id',name:'용병3'};

test('용병 모집은 정원에 도달하면 서버가 마감하고 초과 승인·추가 신청을 막는다',()=>{
  const {s,a,gameId}=guestFixture();
  const ids=[G1,G2,G3].map(u=>applyGuest(s,a,gameId,u));
  assert.equal(approvedGuests(s,gameId,a),0);
  assert.equal(sideOf(s,gameId,a).guestStatus,'open');
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:ids[0]});
  assert.equal(sideOf(s,gameId,a).guestStatus,'open');
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:ids[1]});
  assert.equal(sideOf(s,gameId,a).guestStatus,'closed');
  assert.equal(approvedGuests(s,gameId,a),2);
  assert.equal(s.guests.find(x=>x.id===ids[2]).status,'closed');
  assert.throws(()=>command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:ids[2]}),/처리된 신청|마감/);
  assert.throws(()=>applyGuest(s,a,gameId,{id:'guest-4',name:'용병4'}),/마감/);
  assert.equal(visibleState(s,'stranger').guestListings.length,0);
});

test('용병 승인은 팀 가입과 구분되고 팀 내부 정보를 노출하지 않는다',()=>{
  const {s,a,gameId}=guestFixture();
  const guestId=applyGuest(s,a,gameId,G1);
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId});
  assert.equal(s.members.filter(m=>m.userId===G1.id).length,0);
  const view=visibleState(s,G1.id);
  assert.equal(view.teamId,'');assert.equal(view.role,'');
  assert.equal(view.members.length,0);assert.equal(view.games.length,0);
  assert.equal(view.notices.length,0);assert.equal(view.sides.length,0);
  assert.equal(view.myGuests.find(x=>x.id===guestId).status,'approved');
  const open=visibleState(s,'stranger').guestListings;
  assert.equal(open.length,1);assert.equal(open[0].needed,2);assert.equal(open[0].approved,1);
  for(const leak of ['votes','attendance','records','note','meeting','roster','draft'])assert.equal(leak in open[0],false);
  addPlayer(s,a);
  assert.throws(()=>command(s,member,{type:'applyGuest',teamId:a,gameId,name:'선수'}),/소속/);
  assert.throws(()=>command(s,member,{type:'approveGuest',teamId:a,gameId,guestId}),/권한/);
  assert.throws(()=>command(s,B,{type:'approveGuest',teamId:a,gameId,guestId}),/권한/);
});

test('마지막 한 자리를 동시에 승인해도 용병 정원을 넘지 않는다',async()=>{
  const db=localDatabase(),{s,a}=fixture(),gameId=game(s,a,{start:NOW+3*DAY});
  command(s,A,{type:'openGuests',teamId:a,gameId,needed:1});
  const one=applyGuest(s,a,gameId,G1),two=applyGuest(s,a,gameId,G2);
  await repository.commit(blank(),s,0);
  const x=await repository.load(),y=await repository.load();
  const ax=structuredClone(x.state),ay=structuredClone(y.state);
  command(ax,A,{type:'approveGuest',teamId:a,gameId,guestId:one});
  command(ay,A,{type:'approveGuest',teamId:a,gameId,guestId:two});
  const outcomes=await Promise.allSettled([repository.commit(x.state,ax,x.version),repository.commit(y.state,ay,y.version)]);
  assert.equal(outcomes.filter(o=>o.status==='fulfilled').length,1);
  const final=await repository.load();
  assert.equal(approvedGuests(final.state,gameId,a),1);
  assert.equal(sideOf(final.state,gameId,a).guestStatus,'closed');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM write_guards').get().n,0);db.close();
});

test('용병 확정을 취소하면 자리가 다시 열리고 용병은 팀 선수 통계에 들어가지 않는다',()=>{
  const {s,a,gameId}=guestFixture();
  const one=applyGuest(s,a,gameId,G1),two=applyGuest(s,a,gameId,G2);
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:one});
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:two});
  assert.equal(sideOf(s,gameId,a).guestStatus,'closed');
  command(s,A,{type:'cancelGuest',teamId:a,gameId,guestId:two});
  assert.equal(sideOf(s,gameId,a).guestStatus,'open');
  assert.equal(approvedGuests(s,gameId,a),1);
  const stats=summaries(visibleState(s,A.id,a),iso(NOW-40*DAY),iso(NOW+40*DAY));
  assert.equal(stats.players.some(x=>x.name===G1.name),false);
  assert.equal(stats.players.length,1);
  command(s,A,{type:'cancelGame',teamId:a,gameId,reason:'우천 취소'});
  assert.equal(sideOf(s,gameId,a).guestStatus,'closed');
  assert.throws(()=>applyGuest(s,a,gameId,G3),/마감|신청할 수 없는/);
});

test('주장은 팀원의 선수 정보를 수정할 수 있고 그 명령으로 역할은 바뀌지 않는다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a);
  assert.equal(m.position,'MF');assert.equal(m.role,'member');
  command(s,A,{type:'editMember',teamId:a,memberId:m.id,name:'선수',number:7,position:'FW',role:'captain'});
  assert.equal(m.position,'FW');assert.equal(m.number,7);
  assert.equal(m.role,'member','선수 정보 수정으로 역할이 올라가면 안 된다');
  assert.throws(()=>command(s,member,{type:'editMember',teamId:a,memberId:m.id,name:'선수',number:1,position:'GK'}),/권한/);
  const other={id:'other',name:'다른 팀원'},om=addPlayer(s,a,other);
  assert.throws(()=>command(s,other,{type:'editMember',teamId:a,memberId:om.id,name:'다른 팀원',number:2,position:'DF'}),/권한/);
  assert.throws(()=>command(s,B,{type:'editMember',teamId:a,memberId:m.id,name:'선수',number:3,position:'DF'}),/권한/);
  command(s,A,{type:'removeMember',teamId:a,memberId:om.id});
  assert.throws(()=>command(s,A,{type:'editMember',teamId:a,memberId:om.id,name:'다른 팀원',number:2,position:'DF'}),/활동 중인 팀원/);
  assert.throws(()=>command(s,A,{type:'editMember',teamId:a,memberId:m.id,name:'선수',number:200,position:'FW'}),/숫자 범위/);
});

const register=(input)=>auth.signUp({agree:true,adult:true,...input});
const cookieRequest=token=>new Request('https://example.test/api/app',{headers:token?{cookie:'teamkick_session='+token}:{}});

test('자체 회원가입은 비밀번호를 해시로만 저장하고 세션으로 신원을 확인한다',async()=>{
  const db=localDatabase();
  const {user,token}=await register({email:' Park@Example.COM ',name:'박재연',password:'teamkick-1234'});
  assert.equal(user.fullName,'박재연');
  const row=db.prepare('SELECT email,name,password FROM accounts').get();
  assert.equal(row.email,'park@example.com','이메일은 소문자로 정규화해 저장한다');
  assert.ok(row.password.startsWith('pbkdf2$100000x6$'),'Workers 상한 안에서 OWASP 권고 작업량을 맞춘다');
  assert.equal(row.password.includes('teamkick-1234'),false,'비밀번호 원문이 저장되면 안 된다');
  const stored=db.prepare('SELECT id FROM sessions').get();
  assert.notEqual(stored.id,token,'세션 토큰 원문이 저장되면 안 된다');
  assert.deepEqual(await auth.currentUser(cookieRequest(token)),{userId:user.userId,fullName:'박재연',verified:false,provider:'local'},'확인 메일을 거치지 않은 계정은 미확인 상태다');
  assert.equal(await auth.currentUser(cookieRequest('')),null);
  assert.equal(await auth.currentUser(cookieRequest('not-a-real-token')),null);
  db.close();
});

test('로그인은 대소문자 무관하고 잘못된 입력과 중복 가입을 거부한다',async()=>{
  const db=localDatabase();
  await register({email:'a@b.com',name:'가나',password:'teamkick-1234'});
  await assert.rejects(()=>register({email:'A@B.com',name:'다른 사람',password:'teamkick-1234'}),/이미 가입된 이메일/);
  await assert.rejects(()=>register({email:'주소아님',name:'가나',password:'teamkick-1234'}),/이메일 주소/);
  await assert.rejects(()=>register({email:'c@d.com',name:'가나',password:'짧음'}),/8자 이상/);
  await assert.rejects(()=>register({email:'c@d.com',name:'',password:'teamkick-1234'}),/이름/);
  const {token}=await auth.signIn({email:'A@B.COM',password:'teamkick-1234'});
  assert.ok(token);
  await assert.rejects(()=>auth.signIn({email:'a@b.com',password:'틀린비밀번호'}),/이메일 또는 비밀번호/);
  await assert.rejects(()=>auth.signIn({email:'없는@계정.com',password:'teamkick-1234'}),/이메일 또는 비밀번호/);
  db.close();
});

test('로그인 실패가 반복되면 계정을 잠그고 로그아웃·만료 세션은 무효가 된다',async()=>{
  const db=localDatabase();
  const {token}=await register({email:'a@b.com',name:'가나',password:'teamkick-1234'});
  for(let i=0;i<10;i++)await assert.rejects(()=>auth.signIn({email:'a@b.com',password:'틀림'}),/이메일 또는 비밀번호/);
  await assert.rejects(()=>auth.signIn({email:'a@b.com',password:'teamkick-1234'}),/잠겼어요/);
  const later=Date.now()+16*60000;
  assert.ok((await auth.signIn({email:'a@b.com',password:'teamkick-1234'},later)).token,'잠금 시간이 지나면 다시 로그인된다');
  await auth.signOut(cookieRequest(token));
  assert.equal(await auth.currentUser(cookieRequest(token)),null,'로그아웃한 세션은 무효다');
  const {token:fresh}=await auth.signIn({email:'a@b.com',password:'teamkick-1234'},later);
  assert.ok(await auth.currentUser(cookieRequest(fresh),later));
  assert.equal(await auth.currentUser(cookieRequest(fresh),later+31*864e5),null,'만료된 세션은 무효다');
  db.close();
});

test('서로 다른 계정은 서로의 세션과 팀 데이터에 접근할 수 없다',async()=>{
  const db=localDatabase();
  const one=await register({email:'one@t.com',name:'첫째',password:'teamkick-1234'});
  const two=await register({email:'two@t.com',name:'둘째',password:'teamkick-1234'});
  assert.notEqual(one.user.userId,two.user.userId);
  assert.equal((await auth.currentUser(cookieRequest(one.token))).userId,one.user.userId);
  assert.equal((await auth.currentUser(cookieRequest(two.token))).userId,two.user.userId);
  const s=blank();
  command(s,{id:one.user.userId,name:'첫째'},{type:'createTeam',teamId:'',name:'첫째 팀',region:'서울',description:''});
  assert.equal(visibleState(s,two.user.userId).members.length,0);
  assert.equal(visibleState(s,two.user.userId).games.length,0);
  db.close();
});

test('운영자 재설정은 설정 코드와 기존 운영자 계정 부재를 함께 요구한다',()=>{
  const s=blank();
  command(s,owner,{type:'setupOwner'});
  assert.equal(s.settings.find(x=>x.id==='owner').userId,owner.id);
  const other={id:'other',name:'다른 사람',ownerSetup:true};
  assert.throws(()=>command(s,other,{type:'setupOwner'}),/이미 완료/,'코드를 알아도 기존 운영자가 살아 있으면 가져갈 수 없다');
  assert.throws(()=>command(s,{id:'no-code',name:'코드 없음',ownerReset:true},{type:'setupOwner'}),/초기 설정 코드/,'재설정 상황이어도 코드는 있어야 한다');
  command(s,{...other,ownerReset:true},{type:'setupOwner'});
  assert.equal(s.settings.find(x=>x.id==='owner').userId,other.id,'기존 운영자 계정이 없을 때만 재설정된다');
  assert.equal(s.settings.filter(x=>x.id==='owner').length,1,'운영자 설정은 하나만 남는다');
  assert.equal(visibleState(s,other.id).isOwner,true);
  assert.equal(visibleState(s,owner.id).isOwner,false);
});

test('팀 로고와 선수 사진은 권한과 저장 경로를 함께 검증한다',()=>{
  const {s,a,b}=fixture(),m=addPlayer(s,a);
  const logo='teams/'+a+'/'+'abc.png';
  assert.throws(()=>command(s,member,{type:'setTeamLogo',teamId:a,key:logo}),/권한/,'일반 팀원은 팀 로고를 못 바꾼다');
  assert.throws(()=>command(s,B,{type:'setTeamLogo',teamId:a,key:logo}),/권한/,'다른 팀 주장도 못 바꾼다');
  assert.throws(()=>command(s,A,{type:'setTeamLogo',teamId:a,key:'teams/'+b+'/abc.png'}),/이미지 정보/,'다른 팀 경로의 키는 거부한다');
  assert.throws(()=>command(s,A,{type:'setTeamLogo',teamId:a,key:'teams/'+a+'/../../etc/passwd'}),/이미지 정보/,'경로 조작은 거부한다');
  command(s,A,{type:'setTeamLogo',teamId:a,key:logo});
  assert.equal(s.teams.find(x=>x.id===a).logo,logo);
  command(s,A,{type:'setTeamLogo',teamId:a,key:''});
  assert.equal(s.teams.find(x=>x.id===a).logo,'','빈 값으로 지울 수 있다');

  const photo='members/'+a+'/'+m.id+'/p.png';
  assert.throws(()=>command(s,A,{type:'setMemberPhoto',teamId:a,memberId:m.id,key:'members/'+a+'/다른사람/p.png'}),/이미지 정보/,'다른 팀원 경로의 키는 거부한다');
  command(s,member,{type:'setMemberPhoto',teamId:a,memberId:m.id,key:photo});
  assert.equal(s.members.find(x=>x.id===m.id).photo,photo,'본인은 자기 사진을 바꿀 수 있다');
  command(s,A,{type:'setMemberPhoto',teamId:a,memberId:m.id,key:photo});
  const other={id:'other',name:'다른 팀원'},om=addPlayer(s,a,other);
  assert.throws(()=>command(s,other,{type:'setMemberPhoto',teamId:a,memberId:m.id,key:'members/'+a+'/'+m.id+'/x.png'}),/본인 또는 주장/,'남의 사진은 못 바꾼다');
  assert.throws(()=>command(s,B,{type:'setMemberPhoto',teamId:a,memberId:m.id,key:photo}),/권한/,'다른 팀 주장도 못 바꾼다');
  command(s,A,{type:'removeMember',teamId:a,memberId:om.id});
  assert.throws(()=>command(s,A,{type:'setMemberPhoto',teamId:a,memberId:om.id,key:'members/'+a+'/'+om.id+'/x.png'}),/활동 중인 팀원/);
});

test('경기를 만들 때 투표 마감을 정할 수 있고 범위를 벗어나면 거부한다',()=>{
  const {s,a}=fixture(),start=NOW+5*DAY;
  const make=(extra,when=NOW)=>command(s,A,{type:'createGame',teamId:a,venue:'축구장',address:'서울',external:'외부 FC',...extra},when);
  assert.throws(()=>make({start:iso(start),end:iso(start+7200e3),deadline:iso(start+3600e3)}),/투표 마감/,'경기 시작보다 늦게는 못 정한다');
  assert.throws(()=>make({start:iso(start),end:iso(start+7200e3),deadline:iso(NOW-DAY)}),/투표 마감/,'지난 시각으로는 못 정한다');
  const picked=make({start:iso(start),end:iso(start+7200e3),deadline:iso(start-2*3600e3)});
  assert.equal(sideOf(s,picked.gameId,a).deadline,iso(start-2*3600e3),'고른 마감이 그대로 저장된다');
  assert.equal(s.games.find(x=>x.id===picked.gameId).lat,null,'좌표를 안 주면 비워둔다');
  const withCoord=make({start:iso(NOW+7*DAY),end:iso(NOW+7*DAY+7200e3),lat:37.3219,lng:127.0977});
  const coordGame=s.games.find(x=>x.id===withCoord.gameId);
  assert.equal(coordGame.lat,37.3219);assert.equal(coordGame.lng,127.0977);
  const bad=make({start:iso(NOW+11*DAY),end:iso(NOW+11*DAY+7200e3),lat:'북위 어딘가',lng:999});
  const badGame=s.games.find(x=>x.id===bad.gameId);
  assert.equal(badGame.lat,null,'숫자가 아닌 좌표는 버린다');
  assert.equal(badGame.lng,null,'범위를 벗어난 좌표는 버린다');
  const later=NOW+9*DAY,blank2=make({start:iso(later),end:iso(later+7200e3)});
  assert.equal(sideOf(s,blank2.gameId,a).deadline,iso(later),'비우면 경기 시작 시각으로 마감한다');
  assert.throws(()=>command(s,A,{type:'sideSettings',teamId:a,gameId:picked.gameId,note:'',meeting:'',needed:11,deadline:iso(NOW-DAY)}),/투표 마감 시간/,'지난 시각은 조용히 무시하지 않고 거부한다');
  command(s,A,{type:'sideSettings',teamId:a,gameId:picked.gameId,note:'',meeting:'',needed:11,deadline:iso(start-3600e3)});
  assert.equal(sideOf(s,picked.gameId,a).deadline,iso(start-3600e3),'나중에 바꿀 수 있다');
});

test('참여 투표 알림은 미응답자에게만 가고 마감 뒤에는 보낼 수 없다',()=>{
  const {s,a}=fixture();
  const one={id:'p1',name:'선수1'},two={id:'p2',name:'선수2'};
  addPlayer(s,a,one);addPlayer(s,a,two);
  const gameId=game(s,a,{start:NOW+2*DAY});
  command(s,one,{type:'vote',teamId:a,gameId,value:'yes'});
  assert.throws(()=>command(s,one,{type:'remindVote',teamId:a,gameId}),/권한/,'일반 팀원은 보낼 수 없다');
  const before=s.notifications.length;
  const out=command(s,A,{type:'remindVote',teamId:a,gameId});
  const sent=s.notifications.slice(before);
  assert.equal(out.notified,sent.length);
  assert.equal(sent.some(n=>n.userId===one.id),false,'이미 응답한 사람은 제외한다');
  assert.equal(sent.some(n=>n.userId===two.id),true,'미응답자에게는 보낸다');
  assert.throws(()=>command(s,A,{type:'remindVote',teamId:a,gameId}),/6시간/,'연달아 보내지 못한다');
  const sixHours=NOW+6*3600e3+1000;
  command(s,two,{type:'vote',teamId:a,gameId,value:'no'},sixHours);
  command(s,A,{type:'vote',teamId:a,gameId,value:'yes'},sixHours);
  assert.throws(()=>command(s,A,{type:'remindVote',teamId:a,gameId},sixHours),/응답하지 않은 선수가 없어요/);
  const afterDeadline=Date.parse(sideOf(s,gameId,a).deadline)+1000;
  assert.throws(()=>command(s,A,{type:'remindVote',teamId:a,gameId},afterDeadline),/마감/);
  command(s,A,{type:'cancelGame',teamId:a,gameId,reason:'우천'});
  assert.throws(()=>command(s,A,{type:'remindVote',teamId:a,gameId}),/취소된 경기/);
});

test('가입에는 약관·개인정보 동의와 만 14세 확인이 필요하고 동의 시각을 남긴다',async()=>{
  const db=localDatabase();
  await assert.rejects(()=>auth.signUp({email:'a@b.com',name:'가나',password:'teamkick-1234',adult:true}),/동의/,'동의 없이 가입할 수 없다');
  await assert.rejects(()=>auth.signUp({email:'a@b.com',name:'가나',password:'teamkick-1234',agree:true}),/14세/,'나이 확인 없이 가입할 수 없다');
  await assert.rejects(()=>auth.signUp({email:'a@b.com',name:'가나',password:'teamkick-1234',agree:'예',adult:true}),/동의/,'체크하지 않은 값은 동의로 보지 않는다');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n,0,'거부된 가입은 계정을 만들지 않는다');
  await register({email:'a@b.com',name:'가나',password:'teamkick-1234'});
  const row=db.prepare('SELECT agreed_at FROM accounts').get();
  assert.ok(row.agreed_at&&Number.isFinite(Date.parse(row.agreed_at)),'동의 시각을 저장한다');
  db.close();
});

test('탈퇴하면 팀 활동이 정리되고 남은 기록에서 개인 식별 정보가 빠진다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a);
  const g=game(s,a,{start:NOW-2*DAY});
  command(s,member,{type:'vote',teamId:a,gameId:g,value:'yes'},NOW-3*DAY);
  command(s,A,{type:'completeGame',teamId:a,gameId:g});
  command(s,A,{type:'attendance',teamId:a,gameId:g,values:attendanceDraft(s,sideOf(s,g,a),s.games[0])});
  assert.throws(()=>command(s,A,{type:'closeAccount'}),/주장/,'주장은 인계 전에 탈퇴할 수 없다');
  assert.ok(s.users.some(x=>x.id===member.id));
  command(s,member,{type:'closeAccount'});
  assert.equal(s.members.find(x=>x.id===m.id).status,'left','팀에서 나간 상태가 된다');
  assert.equal(s.users.some(x=>x.id===member.id),false,'계정 이름 기록이 지워진다');
  assert.equal(s.notifications.some(x=>x.userId===member.id),false,'받은 알림이 지워진다');
  assert.equal(s.members.find(x=>x.id===m.id).photo,'','선수 사진 연결이 끊긴다');
  const summary=summaries(visibleState(s,A.id,a),'1970','2100');
  assert.equal(summary.players.find(x=>x.id===m.id).attend,1,'과거 출석 기록은 남는다');
  assert.equal(visibleState(s,member.id).teamId,'','탈퇴 후에는 팀 화면이 보이지 않는다');
});

test('비밀번호 재설정 링크는 한 번만, 한 시간만 쓸 수 있고 다른 기기 세션을 끊는다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  const {token:oldSession}=await register({email:'reset@t.com',name:'되찾기',password:'teamkick-1234'});
  await auth.requestPasswordReset({email:'없는@주소.com'},'https://teamkick.test');
  assert.equal(globalThis.__teamkickTestMail.length,0,'가입되지 않은 주소에는 보내지 않는다');
  await auth.requestPasswordReset({email:'RESET@T.com'},'https://teamkick.test');
  assert.equal(globalThis.__teamkickTestMail.length,1,'대소문자가 달라도 찾는다');
  const mail=globalThis.__teamkickTestMail[0];
  assert.equal(mail.to,'reset@t.com');
  const link=mail.text.match(/https:\/\/teamkick\.test\/\?reset=([^\s]+)/);
  assert.ok(link,'메일에 재설정 주소가 들어간다');
  const raw=decodeURIComponent(link[1]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM password_resets WHERE id=?').get(raw).n,0,'토큰 원문은 저장하지 않는다');

  await auth.requestPasswordReset({email:'reset@t.com'},'https://teamkick.test');
  assert.equal(globalThis.__teamkickTestMail.length,1,'연달아 요청해도 다시 보내지 않는다');

  await assert.rejects(()=>auth.resetPassword({token:raw,password:'짧음'}),/8자 이상/);
  await assert.rejects(()=>auth.resetPassword({token:'가짜토큰',password:'teamkick-9999'}),/만료|사용/);
  assert.ok(await auth.currentUser(cookieRequest(oldSession)),'아직은 기존 세션이 살아 있다');

  const done=await auth.resetPassword({token:raw,password:'teamkick-9999'});
  assert.equal(done.user.fullName,'되찾기');
  assert.equal(await auth.currentUser(cookieRequest(oldSession)),null,'재설정하면 기존 기기에서 로그아웃된다');
  assert.ok(await auth.currentUser(cookieRequest(done.token)),'새 세션으로는 들어갈 수 있다');
  await assert.rejects(()=>auth.resetPassword({token:raw,password:'teamkick-0000'}),/만료|사용/,'같은 링크를 다시 쓸 수 없다');
  await assert.rejects(()=>auth.signIn({email:'reset@t.com',password:'teamkick-1234'}),/이메일 또는 비밀번호/,'예전 비밀번호는 막힌다');
  assert.ok((await auth.signIn({email:'reset@t.com',password:'teamkick-9999'})).token,'새 비밀번호로 로그인된다');

  globalThis.__teamkickTestMail=[];
  const later=Date.now()+61*60000;
  await auth.requestPasswordReset({email:'reset@t.com'},'https://teamkick.test',later);
  const second=decodeURIComponent(globalThis.__teamkickTestMail[0].text.match(/reset=([^\s]+)/)[1]);
  await assert.rejects(()=>auth.resetPassword({token:second,password:'teamkick-1111'},later+61*60000),/만료|사용/,'한 시간이 지나면 만료된다');
  db.close();globalThis.__teamkickTestMail=[];
});

test('메일 발송이 설정되지 않으면 비밀번호 찾기를 성공한 것처럼 보이지 않는다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  await register({email:'nomail@t.com',name:'가나',password:'teamkick-1234'});
  globalThis.__teamkickTestMailReady=false;
  await assert.rejects(()=>auth.requestPasswordReset({email:'nomail@t.com'},'https://teamkick.test'),/설정되지 않았어요/);
  assert.equal(globalThis.__teamkickTestMail.length,0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM password_resets').get().n,0,'보내지 못하면 토큰도 남기지 않는다');
  globalThis.__teamkickTestMailReady=true;db.close();
});

test('보내는 주소 형식과 메일 설정 여부를 바르게 읽는다',()=>{
  assert.deepEqual(mail.parseFrom('팀킥 <no-reply@teamkick.test>'),{name:'팀킥',email:'no-reply@teamkick.test'});
  assert.deepEqual(mail.parseFrom('  no-reply@teamkick.test  '),{name:'팀킥',email:'no-reply@teamkick.test'});
  assert.deepEqual(mail.parseFrom('<a@b.com>'),{name:'팀킥',email:'a@b.com'});
  const env=globalThis.__teamkickTestEnv;
  const keep={...env};
  delete env.BREVO_API_KEY;delete env.RESEND_API_KEY;delete env.MAIL_FROM;
  assert.equal(mail.mailReady(),false,'키도 보내는 주소도 없으면 꺼진 상태다');
  env.BREVO_API_KEY='x';
  assert.equal(mail.mailReady(),false,'보내는 주소가 없으면 아직 못 쓴다');
  env.MAIL_FROM='팀킥 <a@b.com>';
  assert.equal(mail.mailReady(),true);
  delete env.BREVO_API_KEY;env.RESEND_API_KEY='y';
  assert.equal(mail.mailReady(),true,'다른 서비스 키로도 동작한다');
  for(const k of Object.keys(env))delete env[k];Object.assign(env,keep);
});

test('메일 요청 본문에 보내는 주소·받는 주소·회신 주소를 채워 보낸다',async()=>{
  const env=globalThis.__teamkickTestEnv;const keep={...env};
  const realFetch=globalThis.fetch;const calls=[];
  globalThis.fetch=async(url,init)=>{calls.push({url,init});return {ok:true,status:200}};
  try{
    for(const k of Object.keys(env))delete env[k];
    env.BREVO_API_KEY='brevo-test-key';env.MAIL_FROM='팀킥 <no-reply@teamkick.test>';
    await mail.sendMail('member@teamkick.test','비밀번호 재설정','본문 <링크>');
    assert.equal(calls.length,1,'한 번만 호출한다');
    assert.equal(calls[0].url,'https://api.brevo.com/v3/smtp/email','Brevo 키가 있으면 Brevo로 보낸다');
    assert.equal(calls[0].init.headers['api-key'],'brevo-test-key');
    const body=JSON.parse(calls[0].init.body);
    assert.deepEqual(body.sender,{name:'팀킥',email:'no-reply@teamkick.test'},'보내는 주소는 MAIL_FROM에서 온다');
    assert.deepEqual(body.to,[{email:'member@teamkick.test'}]);
    assert.equal(body.replyTo?.email,legal.CONTACT,'회신은 문의처로 받는다');
    assert.ok(body.htmlContent.includes('&lt;링크&gt;'),'본문을 HTML에 그대로 넣지 않는다');
    // 다른 서비스 키로 바꾸면 그쪽 형식으로 보낸다.
    calls.length=0;delete env.BREVO_API_KEY;env.RESEND_API_KEY='resend-test-key';
    await mail.sendMail('member@teamkick.test','비밀번호 재설정','본문');
    assert.equal(calls[0].url,'https://api.resend.com/emails');
    assert.equal(JSON.parse(calls[0].init.body).reply_to,legal.CONTACT,'회신 주소는 서비스가 달라도 붙는다');
    // 발송 서비스가 거절하면 사용자에게는 다시 시도하라고만 알린다.
    globalThis.fetch=async()=>({ok:false,status:429});
    await assert.rejects(()=>mail.sendMail('member@teamkick.test','제목','본문'),/잠시 후 다시/);
    // 그 밖의 거절은 원인을 좁힐 수 있게 상태 코드를 남긴다.
    globalThis.fetch=async()=>({ok:false,status:400});
    await assert.rejects(()=>mail.sendMail('member@teamkick.test','제목','본문'),/400/);
  }finally{
    globalThis.fetch=realFetch;
    for(const k of Object.keys(env))delete env[k];Object.assign(env,keep);
  }
});

test('같은 접속 주소에서 반복되는 가입·로그인·비밀번호 찾기를 막는다',async()=>{
  const db=localDatabase();
  const one='203.0.113.7',two='203.0.113.8';
  const allowed=auth.LIMITS.signup.max;
  for(let i=0;i<allowed;i++)await auth.limit('signup',one,NOW);
  await assert.rejects(()=>auth.limit('signup',one,NOW),/요청이 너무 잦아요/,'한 시간에 정해진 횟수를 넘기면 막는다');
  await auth.limit('signup',two,NOW); // 다른 접속 주소는 영향을 받지 않는다
  await auth.limit('login',one,NOW);  // 작업마다 따로 센다
  await auth.limit('signup',one,NOW+61*60000); // 시간이 지나면 다시 열린다
  for(let i=0;i<30;i++)await auth.limit('signup','',NOW); // 주소를 모르면 계정 단위 보호에 맡긴다
  const rows=db.prepare('SELECT id FROM rate_limits').all();
  assert.ok(rows.length>0,'기록이 남아야 제한이 동작한다');
  assert.ok(rows.every(r=>!r.id.includes('203.0.113')),'접속 주소 원문을 저장하지 않는다');
});

test('제한 기록은 시간이 지나면 지운다',async()=>{
  const db=localDatabase();
  await auth.limit('login','203.0.113.9',NOW);
  assert.equal(db.prepare('SELECT count(*) AS n FROM rate_limits').get().n,1);
  await auth.limit('login','203.0.113.10',NOW+16*60000); // 새 구간을 열 때 지난 기록을 함께 지운다
  const rows=db.prepare('SELECT id FROM rate_limits').all();
  assert.equal(rows.length,1,'만료된 기록은 남기지 않는다');
});

test('가입하면 확인 메일을 보내고, 확인 전에는 팀을 만들거나 가입 신청할 수 없다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  const {user}=await auth.signUp({email:'new@t.com',name:'새사람',password:'teamkick-1234',agree:true,adult:true},'https://teamkick.test');
  assert.equal(globalThis.__teamkickTestMail.length,1,'가입하면 확인 메일이 나간다');
  const link=globalThis.__teamkickTestMail[0].text.match(/https:\/\/teamkick\.test\/\?verify=([^\s]+)/);
  assert.ok(link,'메일에 확인 주소가 들어 있다');
  assert.equal(db.prepare('SELECT verified_at FROM accounts WHERE id=?').get(user.userId).verified_at,null,'아직 확인 전이다');

  const unverified={id:user.userId,name:'새사람',verified:false};
  assert.throws(()=>applyCommand(blank(),unverified,{type:'createTeam',name:'새 팀',region:'서울',description:'설명'}),/이메일 확인/);
  const f=fixture();
  assert.throws(()=>applyCommand(f.s,unverified,{type:'joinTeam',teamId:f.a,name:'새사람'}),/이메일 확인/);

  await auth.verifyEmail({token:decodeURIComponent(link[1])});
  assert.ok(db.prepare('SELECT verified_at FROM accounts WHERE id=?').get(user.userId).verified_at,'확인 시각이 남는다');
  applyCommand(f.s,{id:user.userId,name:'새사람',verified:true},{type:'joinTeam',teamId:f.a,name:'새사람'});
  await assert.rejects(()=>auth.verifyEmail({token:decodeURIComponent(link[1])}),/만료되었거나 이미 사용/,'한 번만 쓸 수 있다');

  // 메일 발송이 준비되지 않았으면 가입은 되되 확인 메일은 나가지 않는다.
  globalThis.__teamkickTestMailReady=false;
  await auth.signUp({email:'nomail@t.com',name:'메일없음',password:'teamkick-1234',agree:true,adult:true},'https://teamkick.test');
  globalThis.__teamkickTestMailReady=undefined;
  assert.equal(globalThis.__teamkickTestMail.length,1,'설정이 없으면 보내지 않는다');
});

test('확인 메일 재발송은 간격을 두고, 이미 확인한 계정에는 보내지 않는다',async()=>{
  localDatabase();globalThis.__teamkickTestMail=[];
  const origin='https://teamkick.test';
  const {user}=await auth.signUp({email:'again@t.com',name:'다시',password:'teamkick-1234',agree:true,adult:true},origin);
  assert.equal(await auth.resendVerification(user.userId,origin),false,'연달아 보내지 않는다');
  assert.equal(globalThis.__teamkickTestMail.length,1);
  assert.equal(await auth.resendVerification(user.userId,origin,Date.now()+4*60000),true,'간격이 지나면 다시 보낸다');
  assert.equal(globalThis.__teamkickTestMail.length,2);
  const first=globalThis.__teamkickTestMail[0].text.match(/verify=([^\s]+)/)[1];
  await assert.rejects(()=>auth.verifyEmail({token:decodeURIComponent(first)},Date.now()+25*3600e3),/만료되었거나 이미 사용/,'24시간이 지나면 못 쓴다');
  const second=globalThis.__teamkickTestMail[1].text.match(/verify=([^\s]+)/)[1];
  await auth.verifyEmail({token:decodeURIComponent(second)});
  assert.equal(await auth.resendVerification(user.userId,origin,Date.now()+60*60000),false,'이미 확인한 계정에는 보내지 않는다');
  assert.equal(globalThis.__teamkickTestMail.length,2);
});

test('migration 이 적용되지 않았으면 준비가 끝나지 않았다고 안내한다',async()=>{
  const db=localDatabase(),{s,a}=fixture();await repository.commit(blank(),s,0);
  globalThis.__teamkickTestIdentity={userId:A.id,fullName:A.name};
  db.exec('DROP TABLE entities'); // 배포 후 테이블이 없는 상태를 흉내 낸다
  const req=new Request('https://example.test/api/app',{method:'POST',headers:{'content-type':'application/json',origin:'https://example.test'},body:JSON.stringify({type:'createNotice',teamId:a,title:'제목',body:'내용',mutationId:'setup-1'})});
  const res=await api.POST(req);
  assert.equal(res.status,503);
  assert.match((await res.json()).error,/데이터베이스 준비/,'원인 모를 실패 대신 준비 미완료를 알린다');
  globalThis.__teamkickTestIdentity=null;db.close();
});

// 배포 환경에 migration 도구가 없어 앱이 표를 직접 만든다(lib/schema.ts).
// 그 문장들이 drizzle/ 의 migration 과 같은 스키마를 만드는지 실제로 비교한다.
function describe(db){
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(r=>r.name);
  const shape={};
  for(const t of tables){
    shape[t]={
      columns:db.prepare(`PRAGMA table_info(${t})`).all().map(c=>[c.name,c.type,c.notnull,c.dflt_value,c.pk].join('|')).sort(),
      indexes:db.prepare(`PRAGMA index_list(${t})`).all().map(i=>i.name+':'+i.unique+':'+db.prepare(`PRAGMA index_info(${i.name})`).all().map(x=>x.name).join(',')).sort(),
      check:/CHECK/i.test(db.prepare("SELECT sql FROM sqlite_master WHERE name=?").get(t).sql??''),
    };
  }
  return shape;
}

test('앱이 직접 만드는 표가 drizzle migration 과 같은 스키마를 만든다',()=>{
  const fromMigrations=new DatabaseSync(':memory:');
  for(const name of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())fromMigrations.exec(fs.readFileSync(path.join('drizzle',name),'utf8'));
  const fromApp=new DatabaseSync(':memory:');
  const apply=()=>{for(const sql of schema.STATEMENTS){try{fromApp.exec(sql)}catch(e){if(!/duplicate column name/i.test(String(e)))throw e}}};
  apply();
  assert.deepEqual(describe(fromApp),describe(fromMigrations),'migration 을 새로 추가하면 lib/schema.ts 도 함께 고쳐야 한다');
  apply(); // 여러 번 실행해도 안전해야 한다
  assert.deepEqual(describe(fromApp),describe(fromMigrations),'다시 실행해도 스키마가 달라지지 않는다');
  fromMigrations.close();fromApp.close();
});

test('상태 확인은 없는 표를 만들고 실제 존재 여부를 알려준다',async()=>{
  const db=localDatabase();
  for(const t of schema.TABLES)db.exec(`DROP TABLE IF EXISTS ${t}`);
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get().n,0,'표가 없는 상태에서 시작한다');
  const status=await schema.schemaStatus();
  assert.equal(status.db,true);
  assert.equal(status.error,'','준비 중 오류가 없어야 한다');
  for(const t of schema.TABLES)assert.equal(status.tables[t],true,t+' 표가 만들어져야 한다');
  db.close();
});

// Cloudflare Workers 는 PBKDF2 반복을 10만 회로 제한한다. Node 는 제한이 없어
// 이 값을 넘겨도 로컬에서는 통과한다. 그래서 상한 자체를 테스트로 고정한다.
test('비밀번호 해시는 Workers 반복 상한을 넘지 않고 작업량을 유지한다',async()=>{
  assert.equal(auth.ROUND_ITERATIONS,100000,'Workers 상한을 넘기면 배포 환경에서 거부된다');
  const stored=await auth.hashPassword('teamkick-1234');
  const [scheme,work,salt,hash]=stored.split('$');
  assert.equal(scheme,'pbkdf2');
  const [iterations,rounds]=work.split('x').map(Number);
  assert.ok(iterations<=auth.ROUND_ITERATIONS,'회차당 반복이 상한을 넘으면 안 된다');
  assert.ok(iterations*rounds>=600000,'전체 작업량은 OWASP 권고(60만) 이상을 유지한다');
  assert.ok(salt&&hash);
  assert.equal(await auth.verifyPassword('teamkick-1234',stored),true);
  assert.equal(await auth.verifyPassword('틀린비밀번호',stored),false);
  assert.equal(stored.includes('teamkick-1234'),false,'원문이 저장되면 안 된다');
});

// 발송이 조용히 실패하는 원인은 대개 보내는 주소의 도메인과 키다.
// 메일을 보내지 않고 둘을 확인할 수 있어야 한다.
test('보내는 도메인과 키 상태를 메일을 보내지 않고 확인한다',async()=>{
  const env=globalThis.__teamkickTestEnv,keep={...env};
  const realFetch=globalThis.fetch;
  try{
    for(const k of Object.keys(env))delete env[k];
    env.MAIL_FROM='팀킥 <no-reply@teamkick.co.kr>';
    assert.equal(mail.fromDomain(),'teamkick.co.kr');
    env.MAIL_FROM='팀킥 <jyp7296@naver.com>';
    assert.equal(mail.fromDomain(),'naver.com','인증하지 않은 도메인이 그대로 드러나야 한다');
    assert.equal(await mail.mailAccount(),'no-key','키가 없으면 그렇게 알린다');
    env.BREVO_API_KEY='brevo-test-key';
    let seen;
    globalThis.fetch=async(url,init)=>{seen={url,init};return {ok:true,status:200}};
    assert.equal(await mail.mailAccount(),'ok');
    assert.equal(seen.url,'https://api.brevo.com/v3/account','메일을 보내지 않고 계정만 조회한다');
    assert.equal(seen.init.headers['api-key'],'brevo-test-key');
    globalThis.fetch=async()=>({ok:false,status:401});
    assert.equal(await mail.mailAccount(),'status-401','키가 틀리면 상태 코드를 알린다');
  }finally{
    globalThis.fetch=realFetch;
    for(const k of Object.keys(env))delete env[k];Object.assign(env,keep);
  }
});

// 보내지 못한 토큰이 남으면 재발송 간격 제한에 걸려 다시 보낼 수 없게 된다.
test('확인 메일 발송이 실패하면 토큰을 남기지 않아 곧바로 다시 보낼 수 있다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  const origin='https://teamkick.test';
  const {user}=await auth.signUp({email:'fail@t.com',name:'실패',password:'teamkick-1234',agree:true,adult:true},origin);
  assert.equal(globalThis.__teamkickTestMail.length,1);
  db.exec('DELETE FROM email_verifications'); // 가입 때 만든 토큰을 치우고 실패 상황을 만든다
  const realSend=globalThis.__teamkickTestMailFail;
  globalThis.__teamkickTestMailFail=true;
  await assert.rejects(()=>auth.resendVerification(user.userId,origin),/보내지 못했어요/);
  globalThis.__teamkickTestMailFail=realSend;
  assert.equal(db.prepare('SELECT count(*) AS n FROM email_verifications').get().n,0,'실패한 토큰은 남지 않는다');
  assert.equal(await auth.resendVerification(user.userId,origin),true,'간격 제한에 걸리지 않고 바로 다시 보낸다');
  db.close();
});

test('카카오 로그인은 메일 없이 계정을 만들고 같은 사람을 다시 만들지 않는다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  const first=await auth.signInWithKakao('kakao-9001','재연');
  const row=db.prepare('SELECT id,email,password,provider,verified_at,kakao_id,name FROM accounts').get();
  assert.equal(row.provider,'kakao');
  assert.equal(row.kakao_id,'kakao-9001');
  assert.equal(row.name,'재연');
  assert.equal(row.password,'','비밀번호를 두지 않는다');
  assert.match(row.email,/@teamkick\.invalid$/,'배달되지 않는 자리표시 주소를 쓴다');
  assert.ok(row.verified_at,'카카오가 본인을 확인했으므로 확인 완료로 둔다');

  const again=await auth.signInWithKakao('kakao-9001','재연');
  assert.equal(db.prepare('SELECT count(*) AS n FROM accounts').get().n,1,'같은 사람을 다시 만들지 않는다');
  // 조회로도 막고 email 의 UNIQUE 제약으로도 막는다. 한쪽을 지워도 결과는 같다(의도한 이중 방어).
  assert.equal(db.prepare('SELECT count(*) AS n FROM accounts WHERE kakao_id=?').get('kakao-9001').n,1);
  assert.equal(again.user.userId,first.user.userId);
  assert.notEqual(again.token,first.token,'로그인할 때마다 새 세션을 만든다');

  // 비밀번호로는 들어올 수 없다.
  await assert.rejects(()=>auth.signIn({email:row.email,password:''}),/이메일 또는 비밀번호/);
  await assert.rejects(()=>auth.signIn({email:row.email,password:'teamkick-1234'}),/이메일 또는 비밀번호/);

  // 실제 주소가 아니므로 어떤 메일도 보내지 않는다.
  await auth.requestPasswordReset({email:row.email},'https://teamkick.test');
  assert.equal(await auth.resendVerification(first.user.userId,'https://teamkick.test'),false);
  assert.equal(globalThis.__teamkickTestMail.length,0,'자리표시 주소로는 메일을 보내지 않는다');

  // 확인된 상태이므로 팀 활동이 막히지 않는다.
  const f=fixture();
  applyCommand(f.s,{id:first.user.userId,name:'재연',verified:true},{type:'joinTeam',teamId:f.a,name:'재연'});
  assert.equal(f.s.members.find(m=>m.userId===first.user.userId)?.status,'pending');
  db.close();
});

test('카카오 인증 주소는 키와 콜백 주소와 상태값을 담는다',()=>{
  const env=globalThis.__teamkickTestEnv,keep={...env};
  try{
    for(const k of Object.keys(env))delete env[k];
    assert.equal(kakao.kakaoReady(),false);
    assert.throws(()=>kakao.authorizeUrl('https://teamkick.test','s1'),/설정되지 않았어요/);
    env.KAKAO_REST_KEY='kakao-test-key';
    assert.equal(kakao.kakaoReady(),true);
    assert.equal(kakao.redirectUri('https://teamkick.test'),'https://teamkick.test/api/kakao');
    const url=new URL(kakao.authorizeUrl('https://teamkick.test','s1'));
    assert.equal(url.origin+url.pathname,'https://kauth.kakao.com/oauth/authorize');
    assert.equal(url.searchParams.get('client_id'),'kakao-test-key');
    assert.equal(url.searchParams.get('redirect_uri'),'https://teamkick.test/api/kakao');
    assert.equal(url.searchParams.get('state'),'s1','우리가 시작한 요청인지 확인할 값을 함께 보낸다');
    assert.equal(url.searchParams.get('response_type'),'code');
  }finally{for(const k of Object.keys(env))delete env[k];Object.assign(env,keep)}
});

test('카카오 프로필에서 아이디와 닉네임을 읽고 없으면 기본 이름을 쓴다',async()=>{
  const realFetch=globalThis.fetch;
  try{
    globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({id:9002,kakao_account:{profile:{nickname:'박재연'}}})});
    assert.deepEqual(await kakao.profile('t'),{id:'9002',nickname:'박재연'});
    globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({id:9003})});
    assert.deepEqual(await kakao.profile('t'),{id:'9003',nickname:'팀원'},'닉네임 동의를 받지 않아도 막히지 않는다');
    globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({})});
    await assert.rejects(()=>kakao.profile('t'),/가져오지 못했어요/,'아이디가 없으면 진행하지 않는다');
    globalThis.fetch=async()=>({ok:false,status:401});
    await assert.rejects(()=>kakao.profile('t'),/가져오지 못했어요/);
  }finally{globalThis.fetch=realFetch}
});

// 카카오는 앱 생성 시 Client Secret 이 기본으로 켜져 있다. 빠뜨리면 토큰 요청이 401 이 된다.
test('카카오 토큰 요청은 설정된 client secret 을 함께 보낸다',async()=>{
  const env=globalThis.__teamkickTestEnv,keep={...env};
  const realFetch=globalThis.fetch;
  try{
    for(const k of Object.keys(env))delete env[k];
    env.KAKAO_REST_KEY='kakao-test-key';
    assert.equal(kakao.kakaoSecretSet(),false);
    let seen;
    globalThis.fetch=async(url,init)=>{seen={url,init};return {ok:true,status:200,json:async()=>({access_token:'t'})}};
    await kakao.exchange('code-1','https://teamkick.test');
    let body=new URLSearchParams(seen.init.body);
    assert.equal(seen.url,'https://kauth.kakao.com/oauth/token');
    assert.equal(body.get('grant_type'),'authorization_code');
    assert.equal(body.get('client_id'),'kakao-test-key');
    assert.equal(body.get('redirect_uri'),'https://teamkick.test/api/kakao');
    assert.equal(body.get('code'),'code-1');
    assert.equal(body.get('client_secret'),null,'설정이 없으면 보내지 않는다');

    env.KAKAO_CLIENT_SECRET='kakao-test-secret';
    assert.equal(kakao.kakaoSecretSet(),true);
    await kakao.exchange('code-2','https://teamkick.test');
    body=new URLSearchParams(seen.init.body);
    assert.equal(body.get('client_secret'),'kakao-test-secret','설정이 있으면 반드시 함께 보낸다');

    // 시크릿 없이 401 이면 원인을 짚어 안내한다.
    delete env.KAKAO_CLIENT_SECRET;
    globalThis.fetch=async()=>({ok:false,status:401});
    await assert.rejects(()=>kakao.exchange('code-3','https://teamkick.test'),/client secret 없음/);
    env.KAKAO_CLIENT_SECRET='kakao-test-secret';
    await assert.rejects(()=>kakao.exchange('code-4','https://teamkick.test'),/다시 시도해주세요/);
  }finally{
    globalThis.fetch=realFetch;
    for(const k of Object.keys(env))delete env[k];Object.assign(env,keep);
  }
});

// 저장소가 공개라 짧은 코드는 해시를 거꾸로 맞혀볼 수 있다.
// 환경변수로 코드를 직접 넣으면 저장소에 아무 흔적도 남지 않는다.
test('운영자 초기 설정 코드는 환경변수가 있으면 그것만 인정한다',async()=>{
  const env=globalThis.__teamkickTestEnv,keep={...env};
  try{
    for(const k of Object.keys(env))delete env[k];
    assert.equal(ownerConfig.ownerCodeFromEnv(),false);
    assert.equal(await ownerConfig.checkOwnerCode(""),false,'빈 값은 언제나 거부한다');
    assert.equal(await ownerConfig.checkOwnerCode("아무거나"),false);

    env.OWNER_SETUP_CODE='팀킥-운영자-코드';
    assert.equal(ownerConfig.ownerCodeFromEnv(),true);
    assert.equal(await ownerConfig.checkOwnerCode('팀킥-운영자-코드'),true);
    assert.equal(await ownerConfig.checkOwnerCode('팀킥-운영자-코'),false,'일부만 맞으면 안 된다');
    assert.equal(await ownerConfig.checkOwnerCode('팀킥-운영자-코드 '),false,'뒤에 공백이 붙어도 안 된다');
    assert.equal(await ownerConfig.checkOwnerCode(''),false);
    // 환경변수가 있으면 예전 해시 경로는 쓰지 않는다.
    assert.equal(await ownerConfig.checkOwnerCode(ownerConfig.OWNER_SETUP_HASH),false);
  }finally{for(const k of Object.keys(env))delete env[k];Object.assign(env,keep)}
});

// 자유 입력이면 "서울"과 "서울시"가 따로 놀아 매칭·검색에서 같은 지역이 갈라진다.
test('활동 지역은 목록에 있는 값만 받는다',()=>{
  const s=blank();command(s,owner,{type:'setupOwner'});
  assert.ok(REGIONS.includes('서울')&&REGIONS.includes('경기 남부')&&REGIONS.includes('인천'));
  const {teamId}=command(s,A,{type:'createTeam',name:'한강 FC',region:'서울',description:'설명'});
  assert.equal(s.teams.find(t=>t.id===teamId).region,'서울');
  assert.throws(()=>command(s,B,{type:'createTeam',name:'다른 팀',region:'서울시 마포구',description:'설명'}),/활동 지역/);
  assert.throws(()=>command(s,B,{type:'createTeam',name:'다른 팀',region:'',description:'설명'}),/활동 지역/);
  // 앞뒤 공백은 다듬은 뒤 검사한다. 사용자가 실수로 띄어 써도 막지 않는다.
  const spaced=command(s,C,{type:'createTeam',name:'공백 팀',region:' 서울 ',description:'설명'});
  assert.equal(s.teams.find(t=>t.id===spaced.teamId).region,'서울');
  command(s,owner,{type:'approveTeam',teamId});
  assert.throws(()=>command(s,A,{type:'editTeam',teamId,name:'한강 FC',region:'서울 강서구',description:'설명'}),/활동 지역/);
  command(s,A,{type:'editTeam',teamId,name:'한강 FC',region:'경기 남부',description:'설명'});
  assert.equal(s.teams.find(t=>t.id===teamId).region,'경기 남부');
});

// --- 데이터 백업 ---
// D1 이 사라지면 복구할 다른 수단이 없다. 그래서 백업 파일이 (1) 비밀값을 흘리지 않고
// (2) 손상된 파일로 기존 데이터를 지우지 않고 (3) 실제로 되살리는지 확인한다.

async function seedForBackup(){
  const db=localDatabase();
  const f=fixture();
  const {state,version}=await repository.load();
  await repository.commit(state,f.s,version);
  await auth.signUp({email:'keeper@teamkick.test',name:'보관자',password:'teamkick-1234',agree:true,adult:true});
  return {db,f};
}

test('백업 파일에는 비밀번호와 로그인 정보가 담기지 않는다',async()=>{
  const {db}=await seedForBackup();
  const file=await backup.exportAll();
  const text=JSON.stringify(file);
  assert.ok(file.data.teams.length>0,'팀이 담겨야 한다');
  assert.equal(file.accounts.length,1);
  assert.equal(file.accounts[0].email,'keeper@teamkick.test','계정을 되살리려면 이메일은 있어야 한다');
  assert.equal(file.accounts[0].password,undefined,'비밀번호 해시가 담기면 안 된다');
  assert.ok(!text.includes('pbkdf2'),'어디에도 비밀번호 해시가 남으면 안 된다');
  const stored=db.prepare('SELECT password FROM accounts').get().password;
  assert.ok(stored.startsWith('pbkdf2'),'실제 계정에는 해시가 저장되어 있다');
  assert.ok(!text.includes(stored),'저장된 해시가 파일에 새어 나가면 안 된다');
  db.close();
});

test('손상된 백업 파일은 거절하고 기존 데이터를 건드리지 않는다',async()=>{
  const {db}=await seedForBackup();
  const before=(await repository.load()).state;
  const good=await backup.exportAll();
  const bad=[
    {...good,format:99},
    {...good,data:undefined},
    {...good,data:{...good.data,teams:'팀 아님'}},
    {...good,data:{...good.data,games:[{name:'아이디 없음'}]}},
    {...good,accounts:[{id:'x'}]},
    null,
  ];
  for(const file of bad){
    await assert.rejects(()=>backup.restoreAll(file),/백업 파일|형식|손상|데이터가 없어요/,'거절해야 한다: '+JSON.stringify(file).slice(0,40));
  }
  const after=(await repository.load()).state;
  assert.deepEqual(after.teams,before.teams,'거절된 뒤에도 팀이 그대로여야 한다');
  assert.deepEqual(after.games,before.games,'거절된 뒤에도 경기가 그대로여야 한다');
  db.close();
});

test('백업 파일로 팀과 경기를 되살리고, 계정은 비밀번호 없이 되살아난다',async()=>{
  const {db,f}=await seedForBackup();
  command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW+2*DAY),end:iso(NOW+2*DAY+7200000),venue:'수지체육공원',address:'경기 용인시 수지구 포은대로 435',region:'경기 남부',format:'11인제',needed:14,cost:0});
  const {state,version}=await repository.load();
  await repository.commit(state,f.s,version);
  const file=await backup.exportAll();
  assert.equal(file.data.games.length,1);

  // 모든 것을 잃은 상황을 만든다.
  db.exec('DELETE FROM entities');db.exec('DELETE FROM accounts');
  assert.equal((await repository.load()).state.teams.length,0,'비워졌는지 확인');

  const out=await backup.restoreAll(file);
  assert.equal(out.accounts,1,'계정 1개를 되살려야 한다');
  const back=(await repository.load()).state;
  assert.equal(back.teams.length,file.data.teams.length,'팀이 돌아와야 한다');
  assert.equal(back.games.length,1,'경기가 돌아와야 한다');
  assert.equal(back.games[0].venue,'수지체육공원');
  assert.equal(back.settings.find(x=>x.id==='owner')?.userId,'owner','운영자 설정도 돌아와야 한다');

  // 비밀번호는 담기지 않았으므로 예전 비밀번호로는 못 들어간다.
  await assert.rejects(()=>auth.signIn({email:'keeper@teamkick.test',password:'teamkick-1234'}),/이메일 또는 비밀번호/,'복원된 계정으로 로그인되면 안 된다');
  db.close();
});

// 결정 ②(2026-09-24): 백업 파일은 보관 기간이 끝날 때 파기하되, 그 사이에 복원하더라도
// 백업 뒤에 탈퇴한 사람은 되살리지 않는다. 되살리면 탈퇴 요청을 어긴 것이 된다.
test('백업 뒤에 탈퇴한 사람은 복원해도 되살아나지 않는다',async()=>{
  const {db,f}=await seedForBackup();
  const m=addPlayer(f.s,f.a);
  const {state,version}=await repository.load();
  await repository.commit(state,f.s,version);
  const keeper=db.prepare('SELECT id FROM accounts').get().id;
  const file=await backup.exportAll();
  assert.ok(file.data.members.some(x=>x.userId===member.id&&x.status==='active'),'백업에는 선수가 활동 중으로 담긴다');

  // 백업 뒤 두 사람이 탈퇴한다(한 명은 로그인 계정, 한 명은 팀 선수).
  await auth.closeAccount(keeper);
  await auth.closeAccount(member.id);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM closed_accounts').get().n,2,'탈퇴한 번호만 남긴다');
  assert.deepEqual(Object.keys(db.prepare('SELECT * FROM closed_accounts').get()).sort(),['at','id'],'이름·이메일은 남기지 않는다');

  const out=await backup.restoreAll(file);
  assert.equal(out.accounts,0,'탈퇴한 계정은 되살리지 않는다');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM accounts WHERE id=?').get(keeper).n,0);
  assert.ok(out.forgotten>=1,'몇 명을 뺐는지 알려준다');
  const back=(await repository.load()).state;
  assert.ok(!back.users.some(u=>u.id===member.id),'사용자 정보가 돌아오면 안 된다');
  const row=back.members.find(x=>x.id===m.id);
  assert.equal(row.status,'left','팀 활동도 탈퇴 상태로 둔다');
  assert.equal(row.photo,'','사진도 지운다');
  assert.ok(back.teams.length===file.data.teams.length,'나머지는 그대로 되살아난다');
  db.close();
});

test('탈퇴한 번호는 1년이 지나면 지운다',async()=>{
  const db=localDatabase();
  await auth.closeAccount('old-one',NOW-400*DAY);
  await auth.closeAccount('recent',NOW-10*DAY);
  await auth.closeAccount('today',NOW);
  assert.deepEqual(db.prepare('SELECT id FROM closed_accounts ORDER BY id').all().map(r=>r.id),['recent','today'],'1년 넘은 번호는 남기지 않는다');
  db.close();
});

test('복원은 이미 있는 계정을 덮어쓰지 않는다',async()=>{
  const {db}=await seedForBackup();
  const file=await backup.exportAll();
  // 백업을 받은 뒤 비밀번호를 바꾼 상황.
  db.prepare('UPDATE accounts SET name=?').run('이름 바꿈');
  const out=await backup.restoreAll(file);
  assert.equal(out.accounts,0,'이미 있는 계정은 되살리지 않는다');
  assert.equal(db.prepare('SELECT name FROM accounts').get().name,'이름 바꿈','지금 계정을 백업 시점으로 되돌리면 안 된다');
  db.close();
});

test('백업은 서비스 운영자만 받을 수 있다',async()=>{
  const {db}=await seedForBackup();
  const url='https://teamkick.co.kr/api/backup';

  globalThis.__teamkickTestIdentity=null;
  assert.equal((await backupApi.GET(new Request(url))).status,401,'로그인하지 않으면 거절');

  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};
  assert.equal((await backupApi.GET(new Request(url))).status,403,'주장이어도 운영자가 아니면 거절');
  const stolen=await backupApi.POST(new Request(url,{method:'POST',body:JSON.stringify({confirm:'복원합니다',file:await backup.exportAll()})}));
  assert.equal(stolen.status,403,'운영자가 아니면 복원도 거절');

  globalThis.__teamkickTestIdentity={userId:'owner',fullName:'운영자'};
  const ok=await backupApi.GET(new Request(url));
  assert.equal(ok.status,200);
  assert.match(ok.headers.get('content-disposition')??'',/attachment; filename="teamkick-backup-.*\.json"/);
  assert.ok((await ok.json()).data.teams.length>0);

  // 확인 문구가 없으면 복원하지 않는다.
  const noConfirm=await backupApi.POST(new Request(url,{method:'POST',body:JSON.stringify({confirm:'네',file:await backup.exportAll()})}));
  assert.equal(noConfirm.status,400);
  assert.match((await noConfirm.json()).error,/복원합니다/);

  globalThis.__teamkickTestIdentity=null;db.close();
});

// --- 오래된 기록 정리 ---
// load() 가 매 요청마다 entities 전체를 읽으므로 끝없이 쌓이는 표가 있으면 안 된다.
// 다만 경기·출석·기록은 팀킥의 존재 이유라 한 건도 지워지면 안 된다.

test('정리는 운영 이력과 알림만 건드리고 경기 기록은 한 건도 지우지 않는다',()=>{
  const s=blank();
  const old=iso(NOW-3*365*DAY),recent=iso(NOW-DAY);
  // 3년 된 경기와 출석 — 지워지면 안 된다.
  s.games.push({id:'g1',at:old,start:old,venue:'수지체육공원',goals:[{userId:'p1'}]});
  s.sides.push({id:'s1',at:old,gameId:'g1',attended:['p1']});
  s.teams.push({id:'t1',at:old,name:'팀킥 FC'});
  s.members.push({id:'m1',at:old,teamId:'t1',userId:'p1'});
  s.users.push({id:'p1',at:old,name:'선수'});
  s.notices.push({id:'n1',at:old,title:'3년 전 공지'});
  // 지워져야 하는 것들.
  s.audit.push({id:'a-old',at:old,type:'setTeamLogo'},{id:'a-new',at:recent,type:'approveTeam'});
  s.receipts.push({id:'r-old',at:old},{id:'r-new',at:recent});
  s.notifications.push(
    {id:'read-old',at:iso(NOW-60*DAY),read:true},
    {id:'read-new',at:iso(NOW-10*DAY),read:true},
    {id:'unread-mid',at:iso(NOW-60*DAY),read:false},   // 안 읽었으면 60일은 남긴다
    {id:'unread-ancient',at:old,read:false});

  // 기준 값이 바뀌면 이 테스트가 먼저 알려주도록 묶어 둔다.
  assert.deepEqual(KEEP,{receipts:7,audit:90,readNotice:30,unreadNotice:180,inquiry:365,report:365},
    '보관 기간을 바꾸려면 이 기대값과 안내 문구도 함께 고쳐야 한다');

  const removed=prune(s,NOW);

  assert.equal(s.games.length,1,'3년 된 경기가 남아야 한다');
  assert.equal(s.games[0].goals.length,1,'골 기록이 남아야 한다');
  assert.equal(s.sides.length,1,'출석이 남아야 한다');
  assert.equal(s.teams.length,1);assert.equal(s.members.length,1);
  assert.equal(s.users.length,1);assert.equal(s.notices.length,1,'공지는 정리 대상이 아니다');

  assert.deepEqual(s.audit.map(x=>x.id),['a-new'],'90일 지난 운영 이력만 지운다');
  assert.deepEqual(s.receipts.map(x=>x.id),['r-new']);
  assert.deepEqual(s.notifications.map(x=>x.id).sort(),['read-new','unread-mid'],
    '읽은 알림은 30일, 안 읽은 알림은 180일 기준이어야 한다');
  assert.equal(removed,4,'지운 건수를 돌려줘야 한다');
});

test('날짜를 읽을 수 없는 줄은 지우지 않는다',()=>{
  const s=blank();
  s.audit.push({id:'a1',at:'날짜아님',type:'x'},{id:'a2',type:'열이없음'},{id:'a3',at:null});
  assert.equal(prune(s,NOW),0);
  assert.equal(s.audit.length,3,'판단할 수 없는 줄은 남긴다');
});

test('한 요청에서 지우는 양을 제한한다',()=>{
  const s=blank();
  const old=iso(NOW-365*DAY);
  for(let i=0;i<PRUNE_LIMIT*3;i++)s.audit.push({id:'a'+i,at:old,type:'createTeam'});
  assert.equal(prune(s,NOW),PRUNE_LIMIT,'한 번에 상한까지만 지운다');
  assert.equal(s.audit.length,PRUNE_LIMIT*2,'나머지는 다음 요청에서 지운다');
  prune(s,NOW);prune(s,NOW);
  assert.equal(s.audit.length,0,'여러 번 거치면 결국 다 지워진다');
});

test('정리는 실제 저장 경로에서 함께 돌아간다',async()=>{
  const db=localDatabase();
  const f=fixture();
  f.s.audit.push({id:'a-ancient',at:iso(NOW-365*DAY),actor:'owner',type:'setTeamLogo'});
  f.s.notifications.push({id:'n-read-old',at:iso(NOW-90*DAY),userId:'a',read:true,title:'옛 알림'});
  const seeded=(await repository.load()).version;
  await repository.commit(blank(),f.s,seeded);
  assert.ok((await repository.load()).state.audit.some(x=>x.id==='a-ancient'),'정리 전에는 남아 있다');

  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};
  const res=await api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',
    body:JSON.stringify({mutationId:'prune-1',type:'editTeam',teamId:f.a,name:'이름 바꿈',region:'서울',description:'설명'})}));
  assert.equal(res.status,200,JSON.stringify(await res.clone().json()).slice(0,200));

  const after=(await repository.load()).state;
  assert.ok(!after.audit.some(x=>x.id==='a-ancient'),'요청 한 번으로 오래된 운영 이력이 정리되어야 한다');
  assert.ok(!after.notifications.some(x=>x.id==='n-read-old'),'읽은 지 오래된 알림도 정리되어야 한다');
  assert.equal(after.teams.length,3,'팀은 그대로여야 한다');
  globalThis.__teamkickTestIdentity=null;db.close();
});

// --- 진단 경로(/api/health) 노출 범위 ---
// 공개 전환 후에는 누구나 열 수 있다. 무엇이 설정되어 있는지는 그 자체가
// 공격자에게 쓸모 있는 지도가 되므로 운영자에게만 보여준다.

const healthOf=async()=>(await health.GET(new Request('https://teamkick.co.kr/api/health'))).json();

test('운영자가 없는 처음 설치 상태에서는 진단 정보를 다 보여준다',async()=>{
  const db=localDatabase();
  globalThis.__teamkickTestIdentity=null;
  const out=await healthOf();
  assert.equal(out.ownerSetupCode,'env','운영자 등록에 필요한 정보를 볼 수 있어야 한다');
  assert.ok('mailReady' in out);
  db.close();
});

test('운영자가 정해진 뒤에는 남에게 설정 상태를 보여주지 않는다',async()=>{
  const db=localDatabase();
  const f=fixture();
  await repository.commit(blank(),f.s,(await repository.load()).version);

  globalThis.__teamkickTestIdentity=null;
  const anon=await healthOf();
  assert.deepEqual(Object.keys(anon).sort(),['build','database','version'],'배포 확인에 필요한 것만 남긴다');
  assert.equal(anon.version,'9.9.9','배포된 앱 버전을 확인할 수 있어야 한다');

  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};
  const captain=await healthOf();
  assert.deepEqual(Object.keys(captain).sort(),['build','database','version'],'주장이어도 운영자가 아니면 못 본다');

  globalThis.__teamkickTestIdentity={userId:'owner',fullName:'운영자'};
  const owner=await healthOf();
  assert.ok(owner.mailReady!==undefined&&owner.kakaoSecret!==undefined&&owner.tables!==undefined,
    '운영자는 전부 볼 수 있어야 한다');
  // 로그인 수단이 실제로 켜졌는지 배포 뒤에 확인할 방법이 있어야 한다.
  // 없으면 "키를 넣었는데 되는지 모르겠다" 상태에서 확인할 길이 없다.
  assert.equal(owner.googleReady,true,'구글 로그인 준비 여부를 볼 수 있어야 한다');
  assert.equal(owner.naverReady,false,'네이버도 따로 볼 수 있어야 한다');
  globalThis.__teamkickTestIdentity=null;db.close();
});

test('실패 응답에 내부 오류 원문을 담지 않는다',async()=>{
  const db=localDatabase();
  const secret='D1_ERROR: connection to 10.0.0.7 lost near "entities"';
  const post=(n)=>api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',
    body:JSON.stringify({mutationId:'leak-'+n,type:'createTeam',name:'팀',region:'서울',description:'설명'})}));
  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};

  // ① 표가 없는 경우 — 안내 문구로 바꿔 보여준다
  db.exec('DROP TABLE entities');
  const missing=JSON.stringify(await (await post(1)).json());
  assert.ok(!/no such table|SQLITE|SqliteError/i.test(missing),'표 이름이 새어 나가면 안 된다: '+missing);

  // ② 그 밖의 오류 — 원문이 한 글자도 나가면 안 된다
  const broken=()=>{throw new Error(secret)};
  globalThis.__teamkickTestEnv.DB={prepare(){return {bind(){return this},first:broken,all:broken,run:broken}},batch:broken};
  const other=JSON.stringify(await (await post(2)).json());
  assert.ok(!other.includes('D1_ERROR')&&!other.includes('10.0.0.7')&&!other.includes('entities'),
    '내부 오류 원문이 사용자에게 가면 안 된다: '+other);

  globalThis.__teamkickTestIdentity=null;db.close();
});

// --- 탈퇴한 사람의 표시 이름 가리기 ---
// 기본은 남긴다(팀의 공동 기록). 다만 본인이 삭제를 요구하면(개인정보보호법 제36조)
// 운영자가 이름만 가릴 수 있어야 한다. 방법이 아예 없으면 그게 문제가 된다.


test('탈퇴해도 과거 기록의 표시 이름은 그대로 남는다',()=>{
  const f=fixture();
  const quitter={id:'quitter',name:'박재연'};
  f.s.users.push({id:'quitter',name:'박재연',at:iso(NOW-20*DAY)});
  f.s.members.push({id:'m-q',teamId:f.a,userId:'quitter',name:'박재연',role:'player',status:'active',number:7,position:'FW',periods:[{start:iso(NOW-20*DAY)}],photo:'p.jpg',at:iso(NOW-20*DAY)});

  command(f.s,quitter,{type:'closeAccount'},NOW);

  assert.ok(!f.s.users.some(x=>x.id==='quitter'),'계정은 지워진다');
  assert.equal(f.s.members.find(x=>x.id==='m-q').name,'박재연','과거 기록의 이름은 남는다');
  assert.equal(f.s.members.find(x=>x.id==='m-q').photo,'','사진은 지운다');
});

test('운영자만 탈퇴한 사람의 이름을 가릴 수 있다',()=>{
  const f=fixture();
  f.s.users.push({id:'quitter',name:'박재연',at:iso(NOW-20*DAY)});
  f.s.members.push({id:'m1',teamId:f.a,userId:'quitter',name:'박재연',role:'player',status:'left',number:7,position:'FW',periods:[],at:iso(NOW-20*DAY)});
  f.s.members.push({id:'m2',teamId:f.b,userId:'quitter',name:'박재연',role:'player',status:'left',number:9,position:'MF',periods:[],at:iso(NOW-20*DAY)});

  // 아직 탈퇴하지 않았으면 못 가린다
  assert.throws(()=>command(f.s,owner,{type:'anonymizeMember',userId:'quitter'}),/탈퇴하지 않은/);

  command(f.s,{id:'quitter',name:'박재연'},{type:'closeAccount'},NOW);

  // 주장도, 남도 못 한다
  assert.throws(()=>command(f.s,A,{type:'anonymizeMember',userId:'quitter'}),/운영자/);
  assert.throws(()=>command(f.s,{id:'stranger',name:'남'},{type:'anonymizeMember',userId:'quitter'}),/운영자/);
  assert.equal(f.s.members.find(x=>x.id==='m1').name,'박재연','거절된 뒤에도 그대로여야 한다');

  // 운영자는 할 수 있고, 여러 팀의 기록이 한 번에 바뀐다
  const out=command(f.s,owner,{type:'anonymizeMember',userId:'quitter'});
  assert.equal(out.changed,2);
  assert.equal(f.s.members.find(x=>x.id==='m1').name,ANON_NAME);
  assert.equal(f.s.members.find(x=>x.id==='m2').name,ANON_NAME);

  // 두 번은 안 된다
  assert.throws(()=>command(f.s,owner,{type:'anonymizeMember',userId:'quitter'}),/찾지 못했/);
  // 대상이 없으면 거절
  assert.throws(()=>command(f.s,owner,{type:'anonymizeMember',userId:''}),/알려주세요/);
});

test('이름을 가려도 경기 기록은 한 건도 사라지지 않는다',()=>{
  const f=fixture();
  f.s.users.push({id:'quitter',name:'박재연',at:iso(NOW-20*DAY)});
  f.s.members.push({id:'m1',teamId:f.a,userId:'quitter',name:'박재연',role:'player',status:'left',number:7,position:'FW',periods:[],at:iso(NOW-20*DAY)});
  const {gameId}=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW+2*DAY),end:iso(NOW+2*DAY+7200000),venue:'수지체육공원',address:'경기 용인시 수지구 포은대로 435',region:'경기 남부',format:'11인제',needed:14,cost:0});
  const game=f.s.games.find(g=>g.id===gameId);
  game.goals=[{userId:'quitter',assist:''}];

  command(f.s,{id:'quitter',name:'박재연'},{type:'closeAccount'},NOW);
  command(f.s,owner,{type:'anonymizeMember',userId:'quitter'});

  assert.equal(f.s.games.find(g=>g.id===gameId).goals.length,1,'골 기록은 남아야 한다');
  assert.equal(f.s.games.find(g=>g.id===gameId).goals[0].userId,'quitter','누구의 골인지도 남는다');
  assert.equal(f.s.members.find(x=>x.id==='m1').name,ANON_NAME,'표시 이름만 바뀐다');
});

test('탈퇴자 목록은 운영자에게만 보낸다',()=>{
  const f=fixture();
  f.s.users.push({id:'quitter',name:'박재연',at:iso(NOW-20*DAY)});
  f.s.members.push({id:'m1',teamId:f.a,userId:'quitter',name:'박재연',role:'player',status:'left',number:7,position:'FW',periods:[],at:iso(NOW-20*DAY)});
  command(f.s,{id:'quitter',name:'박재연'},{type:'closeAccount'},NOW);

  assert.deepEqual(visibleState(f.s,'a',f.a).retired,[],'주장에게는 보내지 않는다');
  assert.deepEqual(visibleState(f.s,'stranger').retired,[],'남에게는 보내지 않는다');

  const seen=visibleState(f.s,'owner').retired;
  assert.equal(seen.length,1);
  assert.equal(seen[0].name,'박재연');
  assert.equal(seen[0].hidden,false);

  command(f.s,owner,{type:'anonymizeMember',userId:'quitter'});
  assert.equal(visibleState(f.s,'owner').retired[0].hidden,true,'가린 뒤에는 완료로 표시된다');
});

// --- MY 화면: 내 전체 기록 / 1:1 문의 / 서비스 공지 ---

test('내 전체 기록은 여러 팀을 합산한다',()=>{
  const f=fixture();
  // 같은 사람이 두 팀에서 뛴다.
  for(const [team,mid] of [[f.a,'m-a'],[f.b,'m-b']])
    f.s.members.push({id:mid,teamId:team,userId:'runner',name:'선수',role:'player',status:'active',number:9,position:'FW',periods:[{start:iso(NOW-30*DAY)}],at:iso(NOW-30*DAY)});
  f.s.users.push({id:'runner',name:'선수',at:iso(NOW-30*DAY)});
  let n=0;
  for(const [team,mid] of [[f.a,'m-a'],[f.b,'m-b']]){
    const gid='g'+(++n);
    f.s.games.push({id:gid,teamId:team,home:team,status:'completed',start:iso(NOW-10*DAY),end:iso(NOW-10*DAY+7200000),venue:'구장',at:iso(NOW-30*DAY)});
    f.s.sides.push({id:'s'+n,teamId:team,gameId:gid,attendanceFinal:true,recordsFinal:true,
      attendance:{[mid]:true},records:{[mid]:{goals:2,assists:1}},deadline:iso(NOW-11*DAY),at:iso(NOW-30*DAY)});
  }
  const t=visibleState(f.s,'runner',f.a).myTotals;
  assert.equal(t.teams,2,'두 팀이 잡혀야 한다');
  assert.equal(t.played,2,'두 경기');
  assert.equal(t.goals,4,'골이 합산되어야 한다');
  assert.equal(t.assists,2);
  assert.equal(t.rate,100,'출석률');

  // 남의 기록이 섞이면 안 된다
  assert.equal(visibleState(f.s,'a',f.a).myTotals.goals,0,'다른 사람 기록이 섞이면 안 된다');
});

test('확정되지 않은 기록은 내 전체 기록에 들어가지 않는다',()=>{
  const f=fixture();
  f.s.users.push({id:'runner',name:'선수',at:iso(NOW-30*DAY)});
  f.s.members.push({id:'m1',teamId:f.a,userId:'runner',name:'선수',role:'player',status:'active',number:9,position:'FW',periods:[{start:iso(NOW-30*DAY)}],at:iso(NOW-30*DAY)});
  f.s.games.push({id:'g1',teamId:f.a,home:f.a,status:'completed',start:iso(NOW-10*DAY),end:iso(NOW-10*DAY+7200000),venue:'구장',at:iso(NOW-30*DAY)});
  f.s.sides.push({id:'s1',teamId:f.a,gameId:'g1',attendanceFinal:false,recordsFinal:false,
    attendance:{m1:true},records:{m1:{goals:3,assists:3}},deadline:iso(NOW-11*DAY),at:iso(NOW-30*DAY)});
  const t=visibleState(f.s,'runner',f.a).myTotals;
  assert.equal(t.played,1,'경기는 센다');
  assert.equal(t.goals,0,'확정 전 골은 세지 않는다');
  assert.equal(t.rate,null,'확정 전 출석은 출석률에 넣지 않는다');
});

test('1:1 문의는 본인과 운영자만 보고, 운영자만 답변한다',()=>{
  const f=fixture();
  const out=command(f.s,A,{type:'askSupport',message:'구장 검색이 안 돼요'});
  assert.ok(out.inquiryId);
  command(f.s,B,{type:'askSupport',message:'다른 사람 문의'});

  assert.equal(visibleState(f.s,'a',f.a).inquiries.length,1,'본인 것만 보여야 한다');
  assert.equal(visibleState(f.s,'a',f.a).inquiries[0].message,'구장 검색이 안 돼요');
  assert.equal(visibleState(f.s,'owner').inquiries.length,2,'운영자는 전부 본다');
  assert.equal(visibleState(f.s,'stranger').inquiries.length,0,'남의 문의는 안 보인다');

  // 주장은 답변할 수 없다
  assert.throws(()=>command(f.s,B,{type:'replySupport',inquiryId:out.inquiryId,message:'제가 답할게요'}),/운영자/);
  assert.equal(f.s.inquiries.find(x=>x.id===out.inquiryId).status,'open');

  command(f.s,owner,{type:'replySupport',inquiryId:out.inquiryId,message:'카카오 키를 확인해주세요'});
  const row=f.s.inquiries.find(x=>x.id===out.inquiryId);
  assert.equal(row.status,'answered');
  assert.equal(row.replies[0].message,'카카오 키를 확인해주세요');
  assert.ok(f.s.notifications.some(n=>n.userId==='a'&&n.title.includes('답변')),'문의한 사람에게 알려야 한다');

  assert.throws(()=>command(f.s,owner,{type:'replySupport',inquiryId:'없음',message:'ㅇㅇ'}),/찾을 수 없어요/);
  assert.throws(()=>command(f.s,A,{type:'askSupport',message:'   '}),/입력|적어|확인/);
});

test('답변을 기다리는 문의가 쌓이면 더 받지 않는다',()=>{
  const f=fixture();
  for(let i=0;i<3;i++)command(f.s,A,{type:'askSupport',message:'문의 '+i});
  assert.throws(()=>command(f.s,A,{type:'askSupport',message:'네 번째'}),/답변을 기다리는/);
  // 답변이 오면 다시 보낼 수 있다
  command(f.s,owner,{type:'replySupport',inquiryId:f.s.inquiries[0].id,message:'답변'});
  command(f.s,A,{type:'askSupport',message:'다시 문의'});
  assert.equal(f.s.inquiries.filter(x=>x.userId==='a').length,4);
});

test('서비스 공지는 운영자만 올리고 지우며 모두에게 보인다',()=>{
  const f=fixture();
  assert.throws(()=>command(f.s,A,{type:'postAnnouncement',title:'제목',body:'내용'}),/운영자/);
  command(f.s,owner,{type:'postAnnouncement',title:'구장 검색 추가',body:'수지체육공원도 찾을 수 있어요',version:'1.1.0'});
  assert.equal(f.s.announcements.length,1);
  assert.equal(f.s.announcements[0].version,'1.1.0');

  for(const who of ['a','stranger','owner'])
    assert.equal(visibleState(f.s,who).announcements.length,1,who+' 에게도 보여야 한다');

  const nid=f.s.announcements[0].id;
  assert.throws(()=>command(f.s,A,{type:'removeAnnouncement',noticeId:nid}),/운영자/);
  assert.equal(f.s.announcements.length,1,'거절 뒤에도 남아 있어야 한다');
  command(f.s,owner,{type:'removeAnnouncement',noticeId:nid});
  assert.equal(f.s.announcements.length,0);
  assert.throws(()=>command(f.s,owner,{type:'removeAnnouncement',noticeId:nid}),/찾을 수 없어요/);
});

test('나중에 생긴 표가 없는 옛 백업도 되살릴 수 있다',async()=>{
  const db=localDatabase();
  const f=fixture();
  await repository.commit(blank(),f.s,(await repository.load()).version);
  const file=await backup.exportAll();
  // 문의·공지가 없던 시절의 파일을 흉내 낸다.
  delete file.data.inquiries;delete file.data.announcements;
  const out=await backup.restoreAll(file);
  assert.ok(out);
  assert.equal((await repository.load()).state.teams.length,3,'팀은 살아나야 한다');
  assert.deepEqual((await repository.load()).state.inquiries,[],'없던 표는 비어 있는 것으로 본다');

  // 뼈대가 빠진 파일은 받지 않는다
  const broken=await backup.exportAll();delete broken.data.teams;
  await assert.rejects(()=>backup.restoreAll(broken),/teams 항목을 찾지 못했/);
  db.close();
});

test('문의는 1년 뒤에 정리하되 답변 대기 중인 것은 남긴다',()=>{
  const s=blank();
  const old=iso(NOW-400*DAY);
  s.inquiries.push(
    {id:'q-answered-old',userId:'a',status:'answered',message:'오래된 답변 완료',at:old},
    {id:'q-answered-new',userId:'a',status:'answered',message:'최근 답변 완료',at:iso(NOW-100*DAY)},
    {id:'q-open-old',userId:'a',status:'open',message:'오래됐지만 답변 대기',at:old});
  prune(s,NOW);
  assert.deepEqual(s.inquiries.map(x=>x.id).sort(),['q-answered-new','q-open-old'],
    '답변 대기 중인 문의는 오래돼도 지우지 않는다');
});

test('탈퇴하면 내 문의도 함께 지운다',()=>{
  const f=fixture();
  f.s.users.push({id:'quitter',name:'박재연',at:iso(NOW-20*DAY)});
  command(f.s,{id:'quitter',name:'박재연'},{type:'askSupport',message:'문의합니다'});
  command(f.s,A,{type:'askSupport',message:'남의 문의'});
  assert.equal(f.s.inquiries.length,2);
  command(f.s,{id:'quitter',name:'박재연'},{type:'closeAccount'},NOW);
  assert.deepEqual(f.s.inquiries.map(x=>x.userId),['a'],'탈퇴한 사람 문의만 사라져야 한다');
});

// --- 팀 정보 수정: 경기 형식·활동 요일·실력 ---
// 팀을 만들 때만 정할 수 있고 나중에 고칠 수 없었다. 팀 사정은 바뀐다.

test('팀 정보 수정에서 경기 형식·활동 요일·실력을 고칠 수 있다',()=>{
  const f=fixture();
  const before=f.s.teams.find(t=>t.id===f.a);
  assert.equal(before.format,'11인제');
  assert.equal(before.level,'중','기본값');

  command(f.s,A,{type:'editTeam',teamId:f.a,name:'팀킥 FC',region:'경기 남부',description:'소개',
    format:'8인제',days:'토요일 저녁',level:'상급'});
  const after=f.s.teams.find(t=>t.id===f.a);
  assert.equal(after.format,'8인제');
  assert.equal(after.days,'토요일 저녁');
  assert.equal(after.level,'상','예전 이름(상급)으로 보내도 새 단계로');
  assert.equal(after.name,'팀킥 FC','기존 항목도 그대로 저장돼야 한다');
});

test('경기 형식과 실력은 목록에 있는 값만 받는다',()=>{
  const f=fixture();
  const base={type:'editTeam',teamId:f.a,name:'팀',region:'서울',description:'',days:'일요일 오전'};
  assert.throws(()=>command(f.s,A,{...base,format:'22인제',level:'상급'}),/주 경기 형식/);
  assert.throws(()=>command(f.s,A,{...base,format:'11인제',level:'신급'}),/팀 실력/);
  assert.throws(()=>command(f.s,A,{...base,format:'11인제',level:''}),/팀 실력/);
  assert.equal(f.s.teams.find(t=>t.id===f.a).format,'11인제','거절된 뒤에도 그대로여야 한다');

  // 만들 때도 마찬가지
  assert.throws(()=>command(f.s,{id:'x',name:'새 주장',verified:true},
    {type:'createTeam',name:'새 팀',region:'서울',description:'',format:'3인제'}),/주 경기 형식/);
});

test('값을 보내지 않으면 지금 값을 지킨다',()=>{
  // 배포 중에 예전 화면을 열어둔 사람이 이름만 보낼 수 있다. 그때 형식·실력이
  // 빈 값으로 덮이면 안 된다.
  const f=fixture();
  command(f.s,A,{type:'editTeam',teamId:f.a,name:'새 이름',region:'서울',description:'소개'});
  const after=f.s.teams.find(t=>t.id===f.a);
  assert.equal(after.name,'새 이름');
  assert.equal(after.format,'11인제','보내지 않은 형식은 그대로');
  assert.equal(after.level,'중','보내지 않은 실력은 그대로');
});

test('주장만 팀 정보를 고칠 수 있다',()=>{
  const f=fixture();
  const cmd={type:'editTeam',teamId:f.a,name:'바꾼 이름',region:'서울',description:'',
    format:'8인제',days:'토요일',level:'상급'};
  assert.throws(()=>command(f.s,B,cmd),/팀|권한|주장/);
  assert.throws(()=>command(f.s,owner,cmd),/팀|권한|주장/);
  assert.equal(f.s.teams.find(t=>t.id===f.a).name,'팀 0','거절된 뒤에도 그대로여야 한다');
});

test('목록을 만들기 전에 저장된 실력 값도 화면에서 다듬어 보여준다',()=>{
  assert.equal(levelOf('중급'),'중');
  assert.equal(levelOf('입문'),'최하');
  assert.equal(levelOf('선수 출신 포함'),'최상');
  assert.equal(levelOf('상'),'상','이미 맞는 값은 그대로');
  assert.equal(levelOf(''),'중','알 수 없으면 기본값');
  assert.equal(levelOf(undefined),'중');
  for(const x of LEVELS)assert.equal(levelOf(x),x);
  assert.ok(FORMATS.includes('11인제'));
});

// --- 역할: 주장 / 운영진 / 팀원 ---
// 운영진까지 경기를 만들고 참여 알림을 보낼 수 있어야 한다.
// 팀 해체급 동작(결과 확정, 일정 변경, 모집 여닫기)은 주장만 한다.

function teamWithRoles(){
  const f=fixture();
  const add=(userId,name,role)=>{
    f.s.users.push({id:userId,name,at:iso(NOW-20*DAY)});
    f.s.members.push({id:'m-'+userId,teamId:f.a,userId,name,role,status:'active',
      number:7,position:'MF',periods:[{start:iso(NOW-20*DAY)}],at:iso(NOW-20*DAY)});
  };
  add('mgr','운영진','manager');
  add('mem','팀원','member');
  return f;
}
const gameArgs=(teamId)=>({type:'createGame',teamId,start:iso(NOW+2*DAY),end:iso(NOW+2*DAY+7200000),
  venue:'수지체육공원',address:'경기 용인시 수지구 포은대로 435',region:'경기 남부',format:'11인제',needed:14,cost:0});

test('운영진은 경기를 만들 수 있고 팀원은 만들 수 없다',()=>{
  const f=teamWithRoles();
  const out=command(f.s,{id:'mgr',name:'운영진'},gameArgs(f.a));
  assert.ok(out.gameId,'운영진은 만들 수 있어야 한다');
  assert.throws(()=>command(f.s,{id:'mem',name:'팀원'},gameArgs(f.a)),/권한/);
  assert.throws(()=>command(f.s,{id:'stranger',name:'남'},gameArgs(f.a)),/권한|팀/);
});

test('운영진은 참여 알림을 보낼 수 있고 팀원은 보낼 수 없다',()=>{
  const f=teamWithRoles();
  const {gameId}=command(f.s,A,gameArgs(f.a));
  assert.throws(()=>command(f.s,{id:'mem',name:'팀원'},{type:'remindVote',teamId:f.a,gameId}),/권한/);
  command(f.s,{id:'mgr',name:'운영진'},{type:'remindVote',teamId:f.a,gameId});
  assert.ok(f.s.notifications.some(n=>n.teamId===f.a),'알림이 만들어져야 한다');
});

test('결과 확정 같은 동작은 주장만 한다',()=>{
  const f=teamWithRoles();
  const {gameId}=command(f.s,A,gameArgs(f.a));
  for(const who of [{id:'mgr',name:'운영진'},{id:'mem',name:'팀원'}])
    assert.throws(()=>command(f.s,who,{type:'openListing',teamId:f.a,gameId}),/권한/,
      who.name+' 은(는) 모집을 열 수 없어야 한다');
});

test('주장만 운영진을 임명하고 주장 자신은 바꿀 수 없다',()=>{
  const f=teamWithRoles();
  assert.throws(()=>command(f.s,{id:'mgr',name:'운영진'},{type:'setRole',teamId:f.a,memberId:'m-mem',role:'manager'}),/권한/);
  command(f.s,A,{type:'setRole',teamId:f.a,memberId:'m-mem',role:'manager'});
  assert.equal(f.s.members.find(m=>m.id==='m-mem').role,'manager');
  const captain=f.s.members.find(m=>m.teamId===f.a&&m.role==='captain');
  assert.throws(()=>command(f.s,A,{type:'setRole',teamId:f.a,memberId:captain.id,role:'member'}),/변경할 수 없어요/);
  assert.throws(()=>command(f.s,A,{type:'setRole',teamId:f.a,memberId:'m-mem',role:'captain'}),/역할을 확인/);
});

test('주로 뛰는 때는 목록에 있는 값만 받고 상관없음을 고를 수 있다',()=>{
  const f=fixture();
  assert.ok(DAYS.includes('상관없음'));
  const base={type:'editTeam',teamId:f.a,name:'팀',region:'서울',description:'',format:'11인제',level:'중급'};
  command(f.s,A,{...base,days:'상관없음'});
  assert.equal(f.s.teams.find(t=>t.id===f.a).days,'상관없음');
  assert.throws(()=>command(f.s,A,{...base,days:'아무때나'}),/주로 뛰는 때/);
  assert.equal(f.s.teams.find(t=>t.id===f.a).days,'상관없음','거절된 뒤에도 그대로');
});

// --- 기기 푸시 ---
// 실제 푸시 서버로 보내볼 수 없는 환경이다. 그래서 보내는 쪽에서 확인할 수 있는 것만
// 확인한다: 서명이 진짜 맞는지, 구독을 제대로 넣고 빼는지, 죽은 구독을 치우는지.

async function withVapid(run){
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const jwk=await crypto.subtle.exportKey('jwk',pair.privateKey);
  const raw=await crypto.subtle.exportKey('raw',pair.publicKey);
  const b64=b=>Buffer.from(b).toString('base64url');
  const env=globalThis.__teamkickTestEnv;
  env.VAPID_PUBLIC_KEY=b64(raw);
  env.VAPID_PRIVATE_KEY=jwk.d;           // 32바이트 원본(base64url)
  env.VAPID_SUBJECT='mailto:jyp7296@naver.com';
  try{return await run(pair)}finally{
    delete env.VAPID_PUBLIC_KEY;delete env.VAPID_PRIVATE_KEY;delete env.VAPID_SUBJECT;
  }
}

test('푸시 키가 없으면 켜지지 않고 아무 데도 보내지 않는다',async()=>{
  const db=localDatabase();
  assert.equal(push.pushReady(),false);
  // 구독이 있어도 키가 없으면 보내면 안 된다. 구독이 없으면 이 검사는 의미가 없다.
  await push.saveSubscription('a',{endpoint:'https://push.example/zzz',keys:{p256dh:'p',auth:'a'}});
  assert.equal((await push.subscriptionsOf('a')).length,1);
  let called=false;const real=globalThis.fetch;
  globalThis.fetch=async()=>{called=true;return new Response('',{status:201})};
  try{
    const out=await push.wakeDevices(['a']);
    assert.deepEqual({sent:out.sent,failed:out.failed},{sent:0,failed:0});
    assert.equal(called,false,'키가 없으면 요청을 보내면 안 된다');
    // 시험 발송도 같아야 한다. 여기가 뚫리면 키 없이도 요청이 나간다.
    await assert.rejects(()=>push.testWake('a'),/설정되지 않았어요/);
    assert.equal(called,false,'시험 발송도 키가 없으면 나가면 안 된다');
  }finally{globalThis.fetch=real;db.close()}
});

// 평소 알림은 만든 사람 본인에게는 가지 않는다. 그래서 혼자 쓰는 동안에는 푸시가
// 되는지 확인할 길이 없었고, 실패해도 이유가 조용히 사라졌다.
test('시험 발송은 본인 기기로 보내고, 실패하면 이유를 돌려준다',async()=>{
  const db=localDatabase();
  await withVapid(async()=>{
    const real=globalThis.fetch;
    try{
      await assert.rejects(()=>push.testWake('a'),/등록된 기기가 없어요/,'기기가 없으면 분명히 거절한다');

      await push.saveSubscription('a',{endpoint:'https://push.example/aaa',keys:{p256dh:'p',auth:'a'}});
      // 성공하는 경우
      let hit=null;
      globalThis.fetch=async(url,init)=>{hit={url:String(url),init};return new Response('',{status:201})};
      const ok=await push.testWake('a');
      assert.deepEqual({devices:ok.devices,sent:ok.sent},{devices:1,sent:1});
      assert.equal(hit.url,'https://push.example/aaa','본인 기기로 보낸다');
      assert.match(hit.init.headers.Authorization,/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/,'VAPID 헤더 모양');
      // 내용 없는 푸시라도 길이 0 인 본문을 분명히 실어야 한다(= Content-Length: 0).
      // 본문을 빼면 길이 표시가 없는 POST 가 되어 푸시 서버가 답하지 않을 수 있다.
      // 사장님 갤럭시에서 jmt17.google.com 이 "응답 없음 · 시간 초과" 로 떨어졌다(2026-09-24).
      assert.ok(hit.init.body instanceof Uint8Array,'본문을 빼면 안 된다');
      assert.equal(hit.init.body.byteLength,0,'내용은 비어 있어야 한다(암호화 안 한 내용을 싣지 않는다)');
      assert.equal(hit.init.method,'POST');
      assert.equal(hit.init.headers.TTL,'86400');
      // 사람이 볼 알림이라 high. normal 이면 안드로이드 절전 중에 FCM 이 전달을 미룬다
      // — 서버에선 "보냈어요" 인데 폰에 안 뜬다(사장님 갤럭시, 2026-09-24 2차 시험).
      assert.equal(hit.init.headers.Urgency,'high');

      // 실패하는 경우 — 이유가 그대로 올라와야 한다
      globalThis.fetch=async()=>new Response('bad key',{status:403});
      const bad=await push.testWake('a');
      assert.equal(bad.sent,0);
      assert.equal(bad.results[0].status,403);
      assert.equal(bad.results[0].detail,'bad key','푸시 서버가 준 이유를 버리지 않는다');
      assert.equal(bad.results[0].host,'push.example');

      // 닿지도 못한 경우 — 길이 뚫려 있는지 함께 본다(푸시 서버·구글 둘 다)
      const probed=[];
      globalThis.fetch=async(url,init)=>{
        if((init?.method??'GET')==='GET'){probed.push(String(url));return new Response('',{status:404})}
        throw new Error('timed out');
      };
      const dead=await push.testWake('a');
      assert.equal(dead.results[0].status,0);
      assert.match(dead.results[0].detail,/timed out/);
      assert.equal(typeof dead.results[0].ms,'number','얼마나 기다렸는지 남긴다');
      assert.deepEqual(probed.sort(),['https://fcm.googleapis.com/','https://push.example/','https://www.google.com/'],
        '닿지 못한 푸시 서버와 구글을 GET 으로 두드려 본다');
      assert.equal(dead.probe.length,3);
      assert.match(dead.probe.find(x=>x.startsWith('push.example')),/연결됨 404/,'길이 뚫려 있으면 그렇다고 적는다');
      // 성공하거나 거절(4xx)된 경우에는 두드리지 않는다 — 시간만 든다
      probed.length=0;
      globalThis.fetch=async()=>new Response('bad key',{status:403});
      const refused=await push.testWake('a');
      assert.deepEqual(refused.probe,[]);
      assert.equal(probed.length,0);

      // 410 이면 그 구독을 지운다
      globalThis.fetch=async()=>new Response('',{status:410});
      await push.testWake('a');
      assert.equal((await push.subscriptionsOf('a')).length,0,'버려진 구독은 지운다');
    }finally{globalThis.fetch=real}
  });
  db.close();
});

// 사장님 갤럭시(크롬)의 푸시 주소는 jmt17.google.com 이었고, 서버에서 보내면
// "응답 없음 · 시간 초과" 로 떨어졌다(2026-09-24). 같은 토큰을 fcm.googleapis.com 으로
// 한 번 더 보내 본다. 거절(4xx)이면 돌지 않는다 — 돌아도 같은 답이다.
test('구글 푸시 주소에 닿지 못하면 fcm.googleapis.com 으로 한 번 더 보낸다',async()=>{
  assert.equal(push.fcmAlias('https://jmt17.google.com/fcm/send/abc:DEF'),'https://fcm.googleapis.com/fcm/send/abc:DEF');
  assert.equal(push.fcmAlias('https://fcm.googleapis.com/fcm/send/abc'),'','이미 그 주소면 돌지 않는다');
  assert.equal(push.fcmAlias('https://web.push.apple.com/abc'),'','애플은 해당 없음');
  assert.equal(push.fcmAlias('https://evil.example/fcm/send/abc'),'','구글이 아닌 곳으로 새지 않는다');
  assert.equal(push.fcmAlias('https://jmt17.google.com/other/abc'),'','모양이 다르면 건드리지 않는다');
  const db=localDatabase();
  await withVapid(async()=>{
    const real=globalThis.fetch;
    try{
      await push.saveSubscription('a',{endpoint:'https://jmt17.google.com/fcm/send/tok1',keys:{p256dh:'p',auth:'a'}});
      const hits=[];
      globalThis.fetch=async(url,init)=>{
        hits.push({url:String(url),auth:init?.headers?.Authorization??''});
        if(String(url).startsWith('https://jmt17.google.com/'))throw new Error('The operation was aborted due to timeout');
        return new Response('',{status:201});
      };
      const out=await push.testWake('a');
      assert.equal(out.sent,1,'돌아서라도 보냈으면 성공이다');
      assert.equal(out.results[0].via,'fcm.googleapis.com');
      assert.deepEqual(hits.map(h=>h.url),['https://jmt17.google.com/fcm/send/tok1','https://fcm.googleapis.com/fcm/send/tok1']);
      // VAPID 토큰은 받는 곳마다 따로 서명해야 한다(aud 가 다르다).
      assert.notEqual(hits[0].auth,hits[1].auth,'돌아간 주소에 맞는 서명을 다시 만든다');
      assert.equal(out.probe.length,0,'결국 닿았으면 연결 확인은 하지 않는다');

      // 돌아간 곳이 404/410 이라도 구독을 지우지 않는다 — 그 답은 확신할 수 없다.
      globalThis.fetch=async(url)=>{if(String(url).startsWith('https://jmt17.'))throw new Error('timeout');return new Response('',{status:404})};
      const gone=await push.testWake('a');
      assert.equal(gone.sent,0);
      assert.equal((await push.subscriptionsOf('a')).length,1,'우회 주소의 404 로는 지우지 않는다');

      // 원래 주소가 거절(403)하면 돌지 않는다.
      hits.length=0;
      globalThis.fetch=async(url)=>{hits.push(String(url));return new Response('bad key',{status:403})};
      await push.testWake('a');
      assert.deepEqual(hits,['https://jmt17.google.com/fcm/send/tok1'],'거절이면 한 번만 보낸다');
    }finally{globalThis.fetch=real}
  });
  db.close();
});

// 등록된 기기가 여럿이거나 다른 브라우저에서 켰던 등록이 남아 있으면, 시험이 엉뚱한
// 곳으로 가서 "보냈어요" 만 뜬다. 화면이 알려 준 **이 기기** 로만 보낸다.
test('시험 발송은 화면이 알려 준 이 기기로만 보내고, 남의 주소는 받지 않는다',async()=>{
  const db=localDatabase();
  await withVapid(async()=>{
    const real=globalThis.fetch;
    try{
      await push.saveSubscription('a',{endpoint:'https://push.example/chrome',keys:{p256dh:'p',auth:'a'}});
      await push.saveSubscription('a',{endpoint:'https://push.example/samsung',keys:{p256dh:'p',auth:'a'}});
      await push.saveSubscription('b',{endpoint:'https://push.example/other-person',keys:{p256dh:'p',auth:'a'}});
      const hits=[];
      globalThis.fetch=async(url)=>{hits.push(String(url));return new Response('',{status:201})};
      const one=await push.testWake('a','https://push.example/samsung');
      assert.equal(one.sent,1);
      assert.deepEqual(hits,['https://push.example/samsung'],'이 기기로만 간다');
      // 남의 기기 주소를 넣으면 거절 — 내 등록 중에서만 고른다
      hits.length=0;
      await assert.rejects(()=>push.testWake('a','https://push.example/other-person'),/등록돼 있지 않아요/);
      assert.equal(hits.length,0,'남의 기기로는 한 통도 안 나간다');
      // 주소를 안 주면 예전처럼 내 기기 전부
      const all=await push.testWake('a');
      assert.equal(all.sent,2);
    }finally{globalThis.fetch=real}
  });
  db.close();
});


test('VAPID 토큰은 진짜 서명이고 받는 주소마다 다르다',async()=>{
  const db=localDatabase();
  await withVapid(async pair=>{
    assert.equal(push.pushReady(),true);
    const token=await push.vapidToken('https://fcm.googleapis.com');
    const [head,body,sig]=token.split('.');
    const dec=x=>JSON.parse(Buffer.from(x,'base64url').toString());
    assert.deepEqual(dec(head),{typ:'JWT',alg:'ES256'});
    const claims=dec(body);
    assert.equal(claims.aud,'https://fcm.googleapis.com','받는 주소가 들어가야 한다');
    assert.equal(claims.sub,'mailto:jyp7296@naver.com');
    assert.ok(claims.exp>Math.floor(Date.now()/1000),'만료가 미래여야 한다');
    assert.ok(claims.exp-Math.floor(Date.now()/1000)<=24*3600,'만료는 24시간을 넘지 않아야 한다');

    const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pair.publicKey,
      Buffer.from(sig,'base64url'),Buffer.from(head+'.'+body));
    assert.equal(ok,true,'서명이 실제로 맞아야 한다');

    const other=await push.vapidToken('https://updates.push.services.mozilla.com');
    assert.notEqual(token,other,'받는 주소가 다르면 토큰도 달라야 한다');
  });
  db.close();
});

test('구독을 넣고 빼고, 같은 기기는 하나만 남는다',async()=>{
  const db=localDatabase();
  const sub=(e)=>({endpoint:e,keys:{p256dh:'p',auth:'a'}});
  await push.saveSubscription('u1',sub('https://push.example/aaa'));
  await push.saveSubscription('u1',sub('https://push.example/bbb'));
  assert.equal((await push.subscriptionsOf('u1')).length,2);

  // 같은 기기가 다시 구독하면 늘어나지 않는다
  await push.saveSubscription('u1',sub('https://push.example/aaa'));
  assert.equal((await push.subscriptionsOf('u1')).length,2,'같은 기기가 두 번 세어지면 안 된다');

  // 기기를 물려주면 주인이 바뀐다
  await push.saveSubscription('u2',sub('https://push.example/aaa'));
  assert.equal((await push.subscriptionsOf('u1')).length,1);
  assert.equal((await push.subscriptionsOf('u2')).length,1);

  await push.removeSubscription('u1','https://push.example/bbb');
  assert.equal((await push.subscriptionsOf('u1')).length,0);

  for(const bad of [{endpoint:'http://push.example/x',keys:{p256dh:'p',auth:'a'}},
                    {endpoint:'https://push.example/y',keys:{p256dh:'',auth:'a'}},
                    {endpoint:'',keys:{p256dh:'p',auth:'a'}}])
    await assert.rejects(()=>push.saveSubscription('u3',bad),/구독 정보를 확인/);
  db.close();
});

test('죽은 구독(410)은 치우고 나머지에는 계속 보낸다',async()=>{
  const db=localDatabase();
  await withVapid(async()=>{
    await push.saveSubscription('u1',{endpoint:'https://push.example/dead',keys:{p256dh:'p',auth:'a'}});
    await push.saveSubscription('u1',{endpoint:'https://push.example/live',keys:{p256dh:'p',auth:'a'}});
    const seen=[];const real=globalThis.fetch;
    globalThis.fetch=async(url,init)=>{
      seen.push({url,auth:init.headers.Authorization,ttl:init.headers.TTL,method:init.method});
      return new Response('',{status:url.includes('dead')?410:201});
    };
    try{
      const out=await push.wakeDevices(['u1','u1']);
      assert.equal(seen.length,2,'같은 사람을 두 번 넣어도 기기 수만큼만 보낸다');
      assert.ok(seen.every(x=>x.method==='POST'&&/^vapid t=.+, k=.+/.test(x.auth)),'VAPID 헤더가 붙어야 한다');
      assert.ok(seen.every(x=>x.ttl==='86400'));
      assert.equal(out.sent,1);assert.equal(out.failed,1);
    }finally{globalThis.fetch=real}
    assert.deepEqual((await push.subscriptionsOf('u1')).map(x=>x.endpoint),['https://push.example/live'],
      '죽은 구독은 지워져야 한다');
  });
  db.close();
});

// 1.9.3 에서 만든 회귀. sendOne 에 두 번째 인자(제한 시간)를 더했는데 실제 알림 경로는
// `subs.map(sendOne)` 이라 map 이 넘기는 **순번(0,1,2…)** 이 제한 시간이 됐다. 첫 기기는 0ms 로
// 보내자마자 스스로 끊겼다. 시험 버튼은 제한 시간을 따로 넘겨서 멀쩡했다 — 사장님이 두 번째
// 계정으로 확인해 "폰 알림도 갔다고 뜨는데 안 온다" 고 알려 줬다(2026-09-24).
// 가짜 fetch 가 진짜처럼 **signal 을 지키고 조금 기다려야** 이런 걸 잡는다.
// 사장님 제보: 처음 가입해서 "가입할 팀 찾기" 를 열면 FCOZ 로고가 안 보였다(2026-09-24).
// 가입 전 사람에게는 팀 정보를 줄여서 주는데, 거기서 로고가 빠져 있었다. 이미지 서버는
// 팀 로고를 로그인한 누구에게나 주므로 주소만 넘기면 된다. 줄여 주는 건 그대로 줄여야 한다.
test('가입 전 사람도 팀 찾기에서 로고를 본다(다른 내부 정보는 여전히 숨긴다)',()=>{
  const {s,a}=fixture();
  const key='teams/'+a+'/logo-'+'x'.repeat(8)+'.png';
  s.teams.find(t=>t.id===a).logo=key;
  const stranger=visibleState(s,'new-person');
  const seen=stranger.teams.find(t=>t.id===a);
  assert.equal(seen.logo,key,'로고 주소가 있어야 한다');
  assert.equal(seen.applicant,undefined,'신청자는 숨긴다');
  // 회칙(rules)은 가입 전에 읽을 수 있게 일부러 공개한다(2026-09-26, 화면에 안내).
  // 팀 프로필(1.17): 사진·팀원 모집·월 회비·창단·팀원 수·경기 수도 가입 전 사람에게 공개한다(LEGAL 2-13).
  assert.deepEqual(Object.keys(seen).sort(),['color','days','description','fee','format','founded','gameCount','id','level','logo','memberCount','name','photos','recruitNote','recruiting','region','rules','sport','status'].sort());
  // 우리 팀 주장에게는 전부
  assert.equal(visibleState(s,A.id,a).teams.find(t=>t.id===a).logo,key);
});

test('실제 알림 경로는 제대로 된 제한 시간으로 보낸다(순번을 제한 시간으로 쓰지 않는다)',async()=>{
  const db=localDatabase();
  await withVapid(async()=>{
    const real=globalThis.fetch;
    try{
      await push.saveSubscription('m1',{endpoint:'https://push.example/first',keys:{p256dh:'p',auth:'a'}});
      await push.saveSubscription('m2',{endpoint:'https://push.example/second',keys:{p256dh:'p',auth:'a'}});
      // 진짜 푸시 서버처럼 20ms 뒤에 답하고, 그 사이 signal 이 끊기면 실패한다.
      globalThis.fetch=(url,init)=>new Promise((resolve,reject)=>{
        const sig=init?.signal;
        if(sig?.aborted)return reject(new Error('aborted before send'));
        const t=setTimeout(()=>resolve(new Response('',{status:201})),20);
        sig?.addEventListener('abort',()=>{clearTimeout(t);reject(new Error('The operation was aborted due to timeout'))});
      });
      const out=await push.wakeDevices(['m1','m2']);
      assert.deepEqual({sent:out.sent,failed:out.failed},{sent:2,failed:0},
        '두 기기 모두 가야 한다: '+JSON.stringify(out.results.map(r=>r.detail)));
    }finally{globalThis.fetch=real}
  });
  db.close();
});

// --- 알림 한 통의 길을 기록한다 (2026-09-24) ---
// 실제 알림이 안 올 때 어디서 끊겼는지 볼 방법이 없어 추측과 배포를 되풀이했다.
// 기기마다 ① 보내기 시작 ② 푸시 서버의 답 ③ 폰이 받음 ④ 화면에 띄움 을 남긴다.

test('발송마다 기기 줄에 시작·결과를 남기고, 시작할 때 지난 결과를 지운다',async()=>{
  const db=localDatabase();
  await withVapid(async()=>{
    const real=globalThis.fetch;
    const row=()=>db.prepare("SELECT last_try_at,last_status,last_detail,last_ok_at FROM push_subs WHERE endpoint=?").get('https://push.example/t1');
    try{
      await push.saveSubscription('u1',{endpoint:'https://push.example/t1',keys:{p256dh:'p',auth:'a'}});
      assert.equal(row().last_try_at,null,'처음엔 기록이 없다');
      // 성공: 시작·상태·성공 시각이 남는다
      let midFlight=null;
      globalThis.fetch=async()=>{midFlight=row();return new Response('',{status:201})};
      await push.wakeDevices(['u1']);
      assert.ok(midFlight.last_try_at,'보내는 도중에도 "시작했다" 가 이미 남아 있다');
      assert.equal(midFlight.last_status,null,'도중에는 결과가 비어 있다 — 끊기면 이 상태로 남는다');
      const ok=row();
      assert.equal(ok.last_status,201);assert.ok(ok.last_ok_at,'성공 시각');
      const firstOk=ok.last_ok_at;
      // 다음 발송이 시작되면 지난 결과는 지운다(새 시도의 결과로 착각하지 않게)
      globalThis.fetch=async()=>{midFlight=row();return new Response('bad key',{status:403})};
      await push.wakeDevices(['u1']);
      assert.equal(midFlight.last_status,null,'새 시도가 시작되면 지난 결과를 지운다');
      const bad=row();
      assert.equal(bad.last_status,403);assert.match(bad.last_detail,/bad key/);
      assert.equal(bad.last_ok_at,firstOk,'실패해도 마지막 성공 시각은 남긴다');
      // 닿지 못함: 상태 0 과 이유
      globalThis.fetch=async()=>{throw new Error('connect failed')};
      await push.wakeDevices(['u1']);
      assert.equal(row().last_status,0);assert.match(row().last_detail,/connect failed/);
      // 시험 발송도 똑같이 남긴다
      globalThis.fetch=async()=>new Response('',{status:201});
      await push.testWake('u1');
      assert.equal(row().last_status,201);
    }finally{globalThis.fetch=real}
  });
  db.close();
});

test('폰이 받았다는 기록은 자기 계정의 자기 기기에만 남고, 기록도 자기 것만 읽는다',async()=>{
  const db=localDatabase();
  try{
    await push.saveSubscription('u1',{endpoint:'https://push.example/mine',keys:{p256dh:'p',auth:'a'}});
    await push.saveSubscription('u2',{endpoint:'https://push.example/theirs',keys:{p256dh:'p',auth:'a'}});
    assert.equal(await push.recordSeen('u1','https://push.example/mine',true),true);
    assert.equal(await push.recordSeen('u1','https://push.example/theirs',true),false,'남의 기기 줄은 못 고친다');
    const theirs=db.prepare("SELECT last_seen_at FROM push_subs WHERE endpoint=?").get('https://push.example/theirs');
    assert.equal(theirs.last_seen_at,null);
    const t=await push.deviceTrace('u1','https://push.example/mine');
    assert.equal(t.registered,true);assert.ok(t.seenAt);assert.equal(t.shown,true);
    const peek=await push.deviceTrace('u1','https://push.example/theirs');
    assert.equal(peek.registered,false,'남의 기기 기록은 없는 것처럼 보인다');
    assert.equal(peek.seenAt,null);
  }finally{db.close()}
});

// 실제 알림도 시험 발송처럼 **끝까지 기다린 뒤** 응답한다. 1.9.3~1.9.6 은 응답 뒤로 넘겨
// 운영 호스트에서 지켜지는지 알 수 없었고, 실제 알림만 안 왔다.
test('알림이 걸린 저장은 푸시를 끝까지 보낸 뒤 응답하고, 결과를 숫자로 돌려준다',async()=>{
  const db=localDatabase();
  const f=teamWithRoles();
  await repository.commit(blank(),f.s,(await repository.load()).version);
  globalThis.__teamkickTestWoken=[];
  let finished=false;
  globalThis.__teamkickTestWake=async()=>{await new Promise(r=>setTimeout(r,60));finished=true;
    return {sent:1,failed:1,results:[{ok:true,status:201,host:'fcm.googleapis.com'},{ok:false,status:403,host:'fcm.googleapis.com',detail:'x'}]}};
  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};
  try{
    const res=await api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',
      body:JSON.stringify({mutationId:'wait-1',...gameArgs(f.a)})}));
    const out=await res.json();
    assert.equal(finished,true,'응답하기 전에 푸시가 끝나 있어야 한다');
    assert.equal(out.pushed.sent,1);assert.equal(out.pushed.failed,1);
    assert.equal(out.pushed.reason,'fcm.googleapis.com 403','첫 실패의 푸시 서버와 상태만(누구인지는 없다)');
  }finally{globalThis.__teamkickTestIdentity=null;globalThis.__teamkickTestWake=null;db.close()}
});

test('알림을 받은 사람만 깨우고 본인은 깨우지 않는다',async()=>{
  const db=localDatabase();
  const f=teamWithRoles();
  await repository.commit(blank(),f.s,(await repository.load()).version);
  globalThis.__teamkickTestWoken=[];
  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};
  const res=await api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',
    body:JSON.stringify({mutationId:'push-1',...gameArgs(f.a)})}));
  assert.equal(res.status,200,JSON.stringify(await res.clone().json()).slice(0,200));
  const woken=globalThis.__teamkickTestWoken;
  assert.ok(woken.includes('mgr')&&woken.includes('mem'),'팀원들을 깨워야 한다: '+JSON.stringify(woken));
  assert.ok(!woken.includes('a'),'명령을 실행한 본인은 깨우지 않는다');
  globalThis.__teamkickTestIdentity=null;db.close();
});

// 주장이 공지를 올리면 "몇 명에게 갔고 그중 몇 명이 폰 알림을 켰는지" 를 숫자로 받는다.
// 이름은 주지 않는다. 폰 알림을 켠 팀원이 없으면 알림함에만 쌓인다는 걸 알아야 권할 수 있다.
test('알림이 걸린 저장은 받은 사람 수와 폰 알림을 켠 사람 수를 돌려준다',async()=>{
  const db=localDatabase();
  const f=teamWithRoles();
  await repository.commit(blank(),f.s,(await repository.load()).version);
  globalThis.__teamkickTestWoken=[];
  globalThis.__teamkickTestDevices=['mgr'];
  globalThis.__teamkickTestIdentity={userId:'a',fullName:'A 주장'};
  try{
    const res=await api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',
      body:JSON.stringify({mutationId:'push-count-1',...gameArgs(f.a)})}));
    const out=await res.json();
    assert.equal(res.status,200);
    assert.equal(out.pushed.people,globalThis.__teamkickTestWoken.length,'깨운 사람 수와 같다');
    assert.equal(out.pushed.withDevice,1,'폰 알림을 켠 사람만 센다');
    assert.ok(!JSON.stringify(out.pushed).includes('mgr'),'누구인지는 알려주지 않는다');
    // 알림이 없는 저장에는 붙지 않는다
    const quiet=await api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',
      body:JSON.stringify({mutationId:'push-count-2',type:'readNotifications'})}));
    assert.equal((await quiet.json()).pushed,undefined);
  }finally{globalThis.__teamkickTestIdentity=null;globalThis.__teamkickTestDevices=[];db.close()}
});

test('폰 알림을 켠 사람 수는 실제 등록으로 센다(한 사람이 기기 여럿이어도 한 명)',async()=>{
  const db=localDatabase();
  try{
    await push.saveSubscription('u1',{endpoint:'https://push.example/1a',keys:{p256dh:'p',auth:'a'}});
    await push.saveSubscription('u1',{endpoint:'https://push.example/1b',keys:{p256dh:'p',auth:'a'}});
    await push.saveSubscription('u2',{endpoint:'https://push.example/2',keys:{p256dh:'p',auth:'a'}});
    assert.equal(await push.devicesAmong(['u1','u2','u3']),2);
    assert.equal(await push.devicesAmong(['u3']),0);
    assert.equal(await push.devicesAmong([]),0);
  }finally{db.close()}
});

// --- 개인정보 처리방침의 법정 기재사항 ---
// 공식 작성지침(2025.4)이 요구하는 항목이 문서에서 빠지면 바로 알아야 한다.
// 문구는 바뀌어도 되지만 항목 자체가 사라지면 안 된다.

test('처리방침에 법정 기재사항이 모두 들어 있다',()=>{
  const p=legal.PRIVACY;
  // 제목 줄로 확인한다. 본문 어딘가에 같은 낱말이 있다고 통과하면 안 된다.
  const heading=name=>new RegExp('^\\d+\\. '+name,'m').test(p);
  for(const name of ['수집하는 항목과 목적','보유와 이용 기간','파기 절차와 방법',
      '제3자 제공','처리 위탁','국외 이전','안전 조치','쿠키 등 자동 수집 장치',
      '이용자의 권리','만 14세 미만','개인정보 보호책임자','권익침해 구제방법',
      '처리방침의 변경','문의'])
    assert.ok(heading(name),'"'+name+'" 항목이 빠졌다');

  // 위탁 업체는 실명이어야 한다. "클라우드 사업자" 같은 표현으로 되돌아가면 안 된다.
  // 다른 절에 이름이 있다고 통과하면 안 되므로 위탁 절만 떼어 본다.
  const section=n=>{
    const m=p.match(new RegExp('^'+n+'\\. [\\s\\S]*?(?=^'+(n+1)+'\\. )','m'));
    return m?m[0]:'';
  };
  const 위탁=section(5);
  assert.ok(위탁.includes('처리 위탁'),'5번이 처리 위탁이어야 한다');
  for(const vendor of ['OpenAI','Cloudflare','Brevo','카카오'])
    assert.ok(위탁.includes(vendor),vendor+' 이(가) 위탁 업체로 적혀 있어야 한다');
  assert.ok(!/클라우드 사업자|메일 발송 사업자|지도 사업자/.test(위탁),
    '위탁 업체를 뭉뚱그린 표현으로 되돌아가면 안 된다');

  // 국외 이전 절에는 받는 자·항목·목적·보유 기간이 있어야 한다
  const 국외=section(10);
  for(const need of ['받는 자','이전 항목','목적','보유 기간','거부'])
    assert.ok(국외.includes(need),'국외 이전 절에 "'+need+'" 가 있어야 한다');

  // 이번에 새로 저장하기 시작한 것들이 수집 항목에 적혀 있어야 한다
  assert.ok(p.includes('1:1 문의'),'문의 내용이 수집 항목에 있어야 한다');
  assert.ok(p.includes('알림 구독'),'기기 알림 구독 정보가 수집 항목에 있어야 한다');

  // 연락처와 적용 시점
  assert.ok(p.includes(legal.CONTACT),'문의처가 있어야 한다');
  assert.ok(p.includes(legal.LEGAL_VERSION),'적용 시점이 적혀 있어야 한다');

  // 초안이라는 표기를 지우면 안 된다. 아직 변호사 검토 전이다.
  assert.match(p.split('\n')[0],/초안/,'처리방침 첫 줄에 전문가 검토 전이라는 표기를 유지해야 한다');
  assert.match(legal.TERMS.split('\n')[0],/초안/,'약관 첫 줄에도 같은 표기를 유지해야 한다');

  // 해외 사업자는 위탁 절과 국외 이전 절에 모두 있어야 한다. 한쪽만 고치면 어긋난다.
  for(const vendor of ['Cloudflare','Brevo'])
    assert.ok(국외.includes(vendor),vendor+' 은(는) 해외 사업자이므로 국외 이전에도 적어야 한다');
  // 2026-10-11 호스팅을 OpenAI(ChatGPT Sites)에서 Cloudflare 로 옮겼다. 더 이상 받는 자가 아니다.
  assert.ok(!국외.includes('OpenAI'),'옮긴 뒤에는 OpenAI 를 국외 이전 받는 자로 적지 않는다');
});

// 소셜 로그인을 늘리면 처리방침도 같이 늘어야 한다. 코드만 고치고 문서를 두면 잡는다.
test('처리방침이 구글·네이버 로그인을 함께 적는다',()=>{
  const p=legal.PRIVACY;
  const section=n=>{
    const m=p.match(new RegExp('^'+n+'\\. [\\s\\S]*?(?=^'+(n+1)+'\\. )','m'));
    return m?m[0]:'';
  };
  // 실제로 붙인 제공자가 모두 적혀 있어야 한다. lib/social.ts 의 목록이 기준이다.
  const labels={google:'구글',naver:'네이버'};
  const 수집=section(1),위탁=section(5),연동=section(4);
  assert.ok(수집.includes('수집하는 항목'),'1번이 수집 항목이어야 한다');
  assert.ok(연동.includes('제3자 제공'),'4번이 제3자 제공·연동이어야 한다');
  for(const provider of social.PROVIDERS_LIST){
    const name=labels[provider];
    assert.ok(name,'새 제공자 "'+provider+'" 의 표기를 이 테스트에 넣어야 한다');
    assert.ok(수집.includes(name),name+' 로그인이 수집 항목에 적혀 있어야 한다');
    assert.ok(위탁.includes(name)||위탁.includes(provider==='google'?'Google':'네이버'),
      name+' 이(가) 위탁 절에 적혀 있어야 한다');
    assert.ok(연동.includes(name),name+' 연결을 끊는 방법이 적혀 있어야 한다');
  }
  // 받지 않기로 한 것을 받는다고 적으면 안 되고, 받지 않는다는 사실은 남아야 한다.
  assert.ok(/이메일·비밀번호[\s\S]*?받지도, 저장하지도 않습니다/.test(수집),
    '소셜 로그인에서 이메일을 받지 않는다는 사실이 적혀 있어야 한다');
  // 구글은 해외 사업자라 국외 이전에도 있어야 한다. 푸시 서버 줄과 구분해서 확인한다.
  const 국외=section(10);
  assert.ok(/받는 자: Google \(미국\)[\s\S]*?구글 로그인/.test(국외),
    '구글 로그인이 국외 이전 절에 따로 적혀 있어야 한다');
});

test('보유 기간 숫자가 코드와 어긋나지 않는다',()=>{
  const p=legal.PRIVACY;
  assert.ok(p.includes('1년'),'문의 1년');
  assert.ok(p.includes(String(KEEP.audit)+'일'),'운영 이력 '+KEEP.audit+'일');
  assert.ok(p.includes(String(KEEP.readNotice)+'일'),'읽은 알림 '+KEEP.readNotice+'일');
  assert.ok(p.includes(String(KEEP.unreadNotice)+'일'),'읽지 않은 알림 '+KEEP.unreadNotice+'일');
});

// --- 로고와 앱 아이콘 ---
// 사용자 결정(2026-09-18): 로고는 원본 파일 하나를 쓴다. 예전에는 코드로 다시 그렸고
// (Arial Black + skewX) 글꼴이 원본과 달랐다. 다시 그리는 쪽으로 돌아가지 않도록 고정한다.
function pngSize(file){
  const b=fs.readFileSync(file);
  assert.equal(b.slice(1,4).toString('latin1'),'PNG',file+' 가 PNG 가 아니다');
  return {w:b.readUInt32BE(16),h:b.readUInt32BE(20)};
}
test('첫 화면과 머리말 로고는 원본 파일을 쓴다',()=>{
  const src=fs.readFileSync('app/splash.tsx','utf8');
  const logo=src.match(/export const LOGO="([^"]+)"/);
  assert.ok(logo,'splash.tsx 가 LOGO 파일 경로를 내보내야 한다');
  const file=path.join('public',logo[1].replace(/^\//,''));
  assert.ok(fs.existsSync(file),logo[1]+' 파일이 없다');
  const {w,h}=pngSize(file);
  assert.equal(w,512);assert.equal(h,512);
  for(const name of ['SplashMark','BrandMark']){
    const body=src.slice(src.indexOf('export function '+name),src.indexOf('export function '+name)+400);
    assert.match(body,/<img[^>]*src=\{LOGO\}/,name+' 은 원본 파일을 그대로 써야 한다');
    assert.ok(!/<text|skewX/.test(body),name+' 에서 로고를 코드로 다시 그리면 안 된다');
  }
  // 머리말은 정사각 원본을 가로 자리에 넣는다. 눌러 찌그러뜨리지 않고 잘라 써야 한다.
  const css=fs.readFileSync('app/globals.css','utf8');
  const rule=css.match(/\.brand-mark-svg\{[^}]*\}/);
  assert.ok(rule&&/object-fit:cover/.test(rule[0]),'머리말 로고는 object-fit:cover 로 잘라 써야 한다');
  // 파일을 받는 동안 첫 화면이 비지 않도록 미리 받아 둔다.
  assert.match(fs.readFileSync('app/layout.tsx','utf8'),/rel="preload"[^>]*as="image"/,
    '로고를 preload 해야 첫 화면이 빈 채로 뜨지 않는다');
});

test('앱 아이콘이 홈 화면에서 잘리지 않게 준비되어 있다',()=>{
  const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
  // 안드로이드는 홈 화면 아이콘을 원·둥근네모로 잘라낸다. 잘려도 되는 아이콘을 따로 줘야 한다.
  const maskable=manifest.icons.filter(i=>String(i.purpose||'').split(/\s+/).includes('maskable'));
  assert.ok(maskable.length>0,'maskable 아이콘이 있어야 안드로이드에서 글자가 잘리지 않는다');
  // 적어놓은 파일이 실제로 있어야 한다. 없으면 설치할 때 아이콘이 깨진다.
  for(const icon of manifest.icons){
    const file=path.join('public',icon.src.replace(/^\//,''));
    assert.ok(fs.existsSync(file),icon.src+' 파일이 없다');
    // 적어둔 크기와 실제 크기가 다르면 설치할 때 흐릿하거나 아예 안 쓰인다.
    const [w,h]=String(icon.sizes).split('x').map(Number);
    assert.deepEqual(pngSize(file),{w,h},icon.src+' 의 실제 크기가 manifest 와 다르다');
  }
  // 브라우저마다 any 와 maskable 중 고르는 쪽이 달라, 둘의 그림이 다르면 홈 화면 아이콘이
  // 브라우저마다 달라 보인다(크롬은 작은 로고, 웨일은 글자가 가장자리에 닿음 — 사장님 제보).
  // 512 크기는 두 목적이 **같은 파일 내용**이어야 한다.
  const any512=manifest.icons.find(i=>i.sizes==='512x512'&&String(i.purpose||'any').split(/\s+/).includes('any'));
  const mask512=maskable.find(i=>i.sizes==='512x512');
  const read=i=>fs.readFileSync(path.join('public',i.src.replace(/^\//,'')));
  assert.ok(any512&&mask512,'512 크기의 any·maskable 이 모두 있어야 한다');
  assert.ok(read(any512).equals(read(mask512)),'any 와 maskable 아이콘은 같은 그림이어야 한다');
});

// --- 팀 찾기 ---
// 이름을 정확히 몰라도 일부만으로 찾을 수 있어야 한다. "oz" 로 "FCOZ" 를 찾는 식이다.
test('팀 찾기는 대소문자를 가리지 않고 일부만으로도 찾는다',()=>{
  const team={id:'t1',name:'FCOZ',region:'경기 남부'};
  for(const q of ['oz','OZ','Oz','fc','FCOZ','경기','경기 남부','남부',''])
    assert.equal(screens.teamMatches(team,q),true,'"'+q+'" 로 찾혀야 한다');
  for(const q of ['서울','zzz','FCOX'])
    assert.equal(screens.teamMatches(team,q),false,'"'+q+'" 로는 찾히면 안 된다');
  // 앞뒤 공백은 무시한다
  assert.equal(screens.teamMatches(team,'  oz  '),true);
  // 값이 없는 팀에서도 터지지 않는다
  assert.equal(screens.teamMatches({id:'t2'},'oz'),false);
  assert.equal(screens.teamMatches({id:'t2'},''),true);
});

// --- 구글·네이버 로그인 ---
// 실제 제공자 서버에는 닿을 수 없다. 보내는 쪽에서 확인할 수 있는 것만 확인한다.

function withSocial(vars,run){
  const env=globalThis.__teamkickTestEnv;
  Object.assign(env,vars);
  try{return run()}finally{for(const k of Object.keys(vars))delete env[k]}
}

test('키가 둘 다 있어야 소셜 로그인이 켜진다',()=>{
  assert.equal(social.socialReady('google'),false);
  withSocial({GOOGLE_CLIENT_ID:'id'},()=>
    assert.equal(social.socialReady('google'),false,'비밀키만 빠져도 켜지면 안 된다'));
  withSocial({GOOGLE_CLIENT_SECRET:'sec'},()=>
    assert.equal(social.socialReady('google'),false,'아이디만 빠져도 켜지면 안 된다'));
  withSocial({GOOGLE_CLIENT_ID:'id',GOOGLE_CLIENT_SECRET:'sec'},()=>
    assert.equal(social.socialReady('google'),true));
  // 한쪽을 켜도 다른 쪽은 그대로다
  withSocial({GOOGLE_CLIENT_ID:'id',GOOGLE_CLIENT_SECRET:'sec'},()=>
    assert.equal(social.socialReady('naver'),false));
});

test('설정 전에는 보내는 주소를 만들지 않는다',()=>{
  for(const p of ['google','naver'])
    assert.throws(()=>social.authorizeUrl(p,'https://teamkick.co.kr','s1'),/설정되지 않았어요/);
});

test('보내는 주소에 콜백과 상태값이 들어가고 이메일은 요구하지 않는다',()=>{
  withSocial({GOOGLE_CLIENT_ID:'gid',GOOGLE_CLIENT_SECRET:'gsec',
              NAVER_CLIENT_ID:'nid',NAVER_CLIENT_SECRET:'nsec'},()=>{
    const g=new URL(social.authorizeUrl('google','https://teamkick.co.kr','state-1'));
    assert.equal(g.origin+g.pathname,'https://accounts.google.com/o/oauth2/v2/auth');
    assert.equal(g.searchParams.get('redirect_uri'),'https://teamkick.co.kr/api/google');
    assert.equal(g.searchParams.get('state'),'state-1');
    assert.equal(g.searchParams.get('client_id'),'gid');
    assert.equal(g.searchParams.get('response_type'),'code');
    assert.equal(g.searchParams.get('scope'),'openid profile');
    assert.ok(!/email/.test(g.searchParams.get('scope')),'이메일을 요구하면 안 된다');

    const n=new URL(social.authorizeUrl('naver','https://teamkick.co.kr','state-2'));
    assert.equal(n.origin+n.pathname,'https://nid.naver.com/oauth2.0/authorize');
    assert.equal(n.searchParams.get('redirect_uri'),'https://teamkick.co.kr/api/naver');
    assert.equal(n.searchParams.get('state'),'state-2');
    // 주소가 바뀌면 콜백도 따라간다
    assert.equal(new URL(social.authorizeUrl('naver','https://teamkick-jaeyeon.qkrwodus96.chatgpt.site','s'))
      .searchParams.get('redirect_uri'),'https://teamkick-jaeyeon.qkrwodus96.chatgpt.site/api/naver');
  });
});

test('제공자 응답에서 식별자와 이름만 읽는다',()=>{
  const g=social.config('google').read({sub:'google-123',name:'박재연',email:'x@y.z',picture:'p'});
  assert.deepEqual(g,{id:'google-123',nickname:'박재연'});
  const n=social.config('naver').read({response:{id:'naver-abc',name:'박재연',mobile:'010',birthyear:'1990'}});
  assert.deepEqual(n,{id:'naver-abc',nickname:'박재연'});
  // 이름을 안 주는 경우도 있다
  assert.equal(social.config('google').read({sub:'s'}).nickname,'');
  assert.equal(social.config('naver').read({}).id,'');
});

test('네이버는 200 으로 오는 실패도 실패로 본다',async()=>{
  await withSocial({NAVER_CLIENT_ID:'nid',NAVER_CLIENT_SECRET:'nsec'},async()=>{
    const real=globalThis.fetch;
    globalThis.fetch=async()=>new Response(JSON.stringify({error:'invalid_request'}),{status:200});
    try{await assert.rejects(()=>social.exchange('naver','code','https://teamkick.co.kr','s'),/실패했어요/)}
    finally{globalThis.fetch=real}
  });
});

test('제공자가 다르면 다른 계정이고, 같은 사람은 같은 계정이다',async()=>{
  const db=localDatabase();
  const a=await auth.signInWithSocial('google','same-id','구글 박재연');
  const again=await auth.signInWithSocial('google','same-id','이름 바뀜');
  assert.equal(a.user.userId,again.user.userId,'같은 제공자·같은 식별자는 같은 계정');

  const b=await auth.signInWithSocial('naver','same-id','네이버 박재연');
  assert.notEqual(a.user.userId,b.user.userId,'제공자가 다르면 다른 계정이어야 한다');

  await assert.rejects(()=>auth.signInWithSocial('google','','이름'),/로그인 정보를 가져오지 못했/);
  await assert.rejects(()=>auth.signInWithSocial('','id','이름'),/로그인 정보를 가져오지 못했/);
  db.close();
});

test('소셜 계정은 비밀번호로 들어올 수 없다',async()=>{
  const db=localDatabase();
  const {user}=await auth.signInWithSocial('naver','nv-1','박재연');
  const row=db.prepare('SELECT email,password,provider,provider_id,verified_at FROM accounts WHERE id=?').get(user.userId);
  assert.equal(row.password,'','비밀번호는 비어 있어야 한다');
  assert.equal(row.provider,'naver');
  assert.equal(row.provider_id,'nv-1');
  assert.ok(row.verified_at,'제공자가 확인했으므로 확인 완료로 둔다');
  for(const pw of ['','password',' '])
    await assert.rejects(()=>auth.signIn({email:row.email,password:pw}),/이메일 또는 비밀번호/);
  db.close();
});

test('카카오만 있던 계정도 새 열로 옮겨진다',async()=>{
  const db=localDatabase();
  db.prepare("INSERT INTO accounts(id,email,name,password,failures,agreed_at,verified_at,provider,kakao_id,at) VALUES(?,?,?,'',0,?,?, 'kakao',?,?)")
    .run('old-1','kakao-9@teamkick.invalid','옛 회원',iso(NOW),iso(NOW),'9',iso(NOW));
  await schema.backfillAccounts();
  const row=db.prepare('SELECT provider_id FROM accounts WHERE id=?').get('old-1');
  assert.equal(row.provider_id,'9','카카오 식별자가 provider_id 로 옮겨져야 한다');

  // 이미 옮긴 값을 덮어쓰지 않는다. 여러 번 돌아도 안전해야 한다.
  db.prepare('UPDATE accounts SET provider_id=? WHERE id=?').run('손으로 고침','old-1');
  await schema.backfillAccounts();
  assert.equal(db.prepare('SELECT provider_id FROM accounts WHERE id=?').get('old-1').provider_id,'손으로 고침');

  // 옮긴 뒤에는 그 계정으로 로그인이 이어진다
  db.prepare('UPDATE accounts SET provider_id=? WHERE id=?').run('9','old-1');
  const {user}=await auth.signInWithSocial('kakao','9','옛 회원');
  assert.equal(user.userId,'old-1','같은 사람이 새 계정을 만들면 안 된다');
  db.close();
});

// T20 검토 후 보완: 정책은 키 유무와 분리하고, 실제 계정·트랜잭션으로 회귀를 검사한다.
test('소셜 설정 유무·오류와 무관하게 명시적인 true만 이메일 가입을 허용한다',async()=>{
  globalThis.__teamkickTestIdentity=null;
  for(const ready of [false,true]){
    globalThis.__teamkickSocial=ready;
    for(const value of [undefined,'','false','TRUE','1','invalid','true']){
      if(value===undefined)delete globalThis.__teamkickTestEnv.EMAIL_SIGNUP_ENABLED;
      else globalThis.__teamkickTestEnv.EMAIL_SIGNUP_ENABLED=value;
      const out=await authPost({action:'signup'});
      assert.equal(out.status,value==='true'?200:403);
      const visible=await (await api.GET(new Request('https://teamkick.test/api/app'))).json();
      assert.equal(visible.emailSignupEnabled,value==='true','화면과 API가 같은 정책을 받아야 한다');
    }
  }
  delete globalThis.__teamkickTestEnv.EMAIL_SIGNUP_ENABLED;
});

const resetLink=()=>decodeURIComponent(globalThis.__teamkickTestMail.at(-1).text.match(/reset=([^\s]+)/)[1]);
async function recoveryAccount(){
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  const registered=await register({email:'recovery@teamkick.test',name:'복구 검사',password:'original-1234'});
  await auth.requestPasswordReset({email:'recovery@teamkick.test'},'https://teamkick.test',NOW);
  return {db,registered,token:resetLink()};
}

test('같은 재설정 링크의 동시 사용은 한 건만 성공하고 이전 링크·세션을 무효화한다',async()=>{
  const {db,registered,token:older}=await recoveryAccount();
  const later=NOW+4*60000;
  await auth.requestPasswordReset({email:'recovery@teamkick.test'},'https://teamkick.test',later);
  const token=resetLink();
  const results=await Promise.allSettled([
    auth.resetPassword({token,password:'concurrent-A'},later),
    auth.resetPassword({token,password:'concurrent-B'},later),
  ]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(results.filter(x=>x.status==='rejected').length,1);
  const winner=results.find(x=>x.status==='fulfilled').value;
  assert.equal(winner.user.userId,registered.user.userId);
  assert.equal(await auth.currentUser(cookieRequest(registered.token),later),null);
  assert.ok(await auth.currentUser(cookieRequest(winner.token),later));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM write_guards').get().n,0);
  await assert.rejects(()=>auth.resetPassword({token:older,password:'old-link-again'},later),/만료|사용/);
  const password=results[0].status==='fulfilled'?'concurrent-A':'concurrent-B';
  assert.ok(await auth.signIn({email:'recovery@teamkick.test',password},later));
  db.close();
});

test('서로 다른 재설정 링크를 동시에 써도 같은 계정의 비밀번호는 한 번만 바뀐다',async()=>{
  const {db,token:first}=await recoveryAccount();
  const later=NOW+4*60000;
  await auth.requestPasswordReset({email:'recovery@teamkick.test'},'https://teamkick.test',later);
  const results=await Promise.allSettled([
    auth.resetPassword({token:first,password:'first-link-123'},later),
    auth.resetPassword({token:resetLink(),password:'second-link-123'},later),
  ]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM password_resets WHERE used=0').get().n,0);
  db.close();
});

test('재설정 중 새 세션 저장이 실패하면 비밀번호·토큰·기존 세션이 모두 복구된다',async()=>{
  const {db,registered,token}=await recoveryAccount();
  const original=db.prepare('SELECT password FROM accounts').get().password;
  db.exec("CREATE TRIGGER fail_reset_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT,'injected session failure'); END;");
  await assert.rejects(()=>auth.resetPassword({token,password:'replacement-123'},NOW),/injected session failure/);
  assert.equal(db.prepare('SELECT password FROM accounts').get().password,original);
  assert.equal(db.prepare('SELECT used FROM password_resets').get().used,0);
  assert.ok(await auth.currentUser(cookieRequest(registered.token),NOW));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM write_guards').get().n,0);
  db.exec('DROP TRIGGER fail_reset_session');
  assert.ok(await auth.resetPassword({token,password:'replacement-123'},NOW));
  db.close();
});

test('재설정 메일 발송 실패 뒤 바로 다시 요청하면 실제로 재발송한다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  await register({email:'retry@teamkick.test',name:'재시도',password:'original-1234'});
  globalThis.__teamkickTestMailFail=true;
  try{await assert.rejects(()=>auth.requestPasswordReset({email:'retry@teamkick.test'},'https://teamkick.test',NOW),/메일/)}
  finally{globalThis.__teamkickTestMailFail=false}
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM password_resets').get().n,0);
  await auth.requestPasswordReset({email:'retry@teamkick.test'},'https://teamkick.test',NOW+1000);
  assert.equal(globalThis.__teamkickTestMail.length,1);
  assert.ok(await auth.resetPassword({token:resetLink(),password:'retried-1234'},NOW+1000));
  db.close();
});

test('카카오·구글·네이버의 내부 주소에는 복구·확인 메일을 발송하지 않는다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  await auth.signInWithKakao('mail-kakao','카카오');
  await auth.signInWithSocial('google','mail-google','구글');
  await auth.signInWithSocial('naver','mail-naver','네이버');
  db.exec('UPDATE accounts SET verified_at=NULL');
  for(const row of db.prepare('SELECT id,email FROM accounts').all()){
    await auth.requestPasswordReset({email:row.email},'https://teamkick.test');
    assert.equal(await auth.resendVerification(row.id,'https://teamkick.test'),false);
  }
  assert.equal(globalThis.__teamkickTestMail.length,0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM password_resets').get().n,0);
  db.close();
});

test('이메일 확인 링크도 동시에 한 건만 성공하고 새 세션을 만들지 않는다',async()=>{
  const db=localDatabase();globalThis.__teamkickTestMail=[];
  await auth.signUp({email:'verify-race@teamkick.test',name:'확인',password:'original-1234',agree:true,adult:true},'https://teamkick.test',NOW);
  const token=decodeURIComponent(globalThis.__teamkickTestMail.at(-1).text.match(/verify=([^\s]+)/)[1]);
  const before=db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n;
  const results=await Promise.allSettled([auth.verifyEmail({token},NOW),auth.verifyEmail({token},NOW)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,before);
  assert.ok(db.prepare('SELECT verified_at FROM accounts').get().verified_at);
  db.close();
});

test('백업 복원 뒤 세 소셜 로그인과 기존 이메일 복구는 원래 내부 계정으로 돌아온다',async()=>{
  let db=localDatabase();globalThis.__teamkickTestMail=[];
  const local=await register({email:'restored@teamkick.test',name:'이메일',password:'original-1234'});
  const kakao=await auth.signInWithKakao('backup-kakao','카카오');
  const google=await auth.signInWithSocial('google','backup-google','구글');
  const naver=await auth.signInWithSocial('naver','backup-naver','네이버');
  const file=await backup.exportAll();
  assert.equal(file.format,2);
  assert.equal(file.accounts.find(x=>x.provider==='google').provider_id,'backup-google');
  db.close();db=localDatabase();
  await backup.restoreAll(file);
  assert.equal((await auth.signInWithKakao('backup-kakao','다른 이름')).user.userId,kakao.user.userId);
  assert.equal((await auth.signInWithSocial('google','backup-google','다른 이름')).user.userId,google.user.userId);
  assert.equal((await auth.signInWithSocial('naver','backup-naver','다른 이름')).user.userId,naver.user.userId);
  assert.equal(db.prepare('SELECT password FROM accounts WHERE id=?').get(local.user.userId).password,'');
  await auth.requestPasswordReset({email:'restored@teamkick.test'},'https://teamkick.test');
  assert.equal((await auth.resetPassword({token:resetLink(),password:'restored-1234'})).user.userId,local.user.userId);
  db.close();
});

test('옛 소셜 백업의 식별자가 누락됐으면 데이터를 쓰기 전에 거절한다',async()=>{
  const db=localDatabase();
  await auth.signInWithSocial('google','legacy-google','구글');
  const broken=await backup.exportAll();broken.format=1;delete broken.accounts[0].provider_id;
  const before=await repository.load();
  await assert.rejects(()=>backup.restoreAll(broken),/소셜 계정 식별자/);
  assert.deepEqual(await repository.load(),before);
  const legacy=await backup.exportAll();legacy.format=1;legacy.accounts=[];
  await backup.restoreAll(legacy);
  db.close();
});

// --- 탈퇴할 때 소셜 연결 끊기 (2026-09-24) ---
// 토큰을 저장하지 않으므로 탈퇴 때 그 사업자로 한 번 더 로그인해 받은 토큰으로 끊는다.
// 여기서는 (1) 요청 모양 (2) 본인 확인 (3) 순서: 팀킥 탈퇴가 먼저, 끊기는 그다음 (4) 끊기 실패에도 탈퇴는 끝남 을 본다.
// 실제 카카오·구글·네이버 응답은 이 환경에서 확인할 수 없다(외부 접속 차단).

test('연결 끊기 요청은 사업자마다 정해진 모양으로 보낸다',async()=>{
  const calls=[],real=globalThis.fetch;
  globalThis.__teamkickTestEnv.NAVER_CLIENT_ID='nid';globalThis.__teamkickTestEnv.NAVER_CLIENT_SECRET='nsecret';
  try{
    globalThis.fetch=async(url,init)=>{calls.push({url:String(url),init});return {ok:true,status:200,json:async()=>({result:'success'})}};
    assert.equal(await unlinkLib.unlink('kakao','KTOKEN'),true);
    assert.equal(calls[0].url,'https://kapi.kakao.com/v1/user/unlink');
    assert.equal(calls[0].init.method,'POST');
    assert.equal(calls[0].init.headers.Authorization,'Bearer KTOKEN');
    assert.equal(await unlinkLib.unlink('google','GTOKEN'),true);
    assert.equal(calls[1].url,'https://oauth2.googleapis.com/revoke');
    assert.equal(new URLSearchParams(calls[1].init.body).get('token'),'GTOKEN');
    assert.equal(await unlinkLib.unlink('naver','N+TOKEN/='),true);
    const q=new URL(calls[2].url);
    assert.equal(q.origin+q.pathname,'https://nid.naver.com/oauth2.0/token');
    assert.equal(q.searchParams.get('grant_type'),'delete');
    assert.equal(q.searchParams.get('access_token'),'N+TOKEN/=','토큰은 주소에 안전하게 인코딩돼야 한다');
    assert.equal(q.searchParams.get('client_id'),'nid');
    assert.equal(q.searchParams.get('service_provider'),'NAVER');
    // 네이버는 실패해도 200 을 줄 수 있다.
    globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({error:'invalid_request'})});
    assert.equal(await unlinkLib.unlink('naver','x'),false,'본문이 success 가 아니면 실패로 본다');
    globalThis.fetch=async()=>({ok:false,status:401,json:async()=>({})});
    assert.equal(await unlinkLib.unlink('kakao','x'),false);
  }finally{globalThis.fetch=real;delete globalThis.__teamkickTestEnv.NAVER_CLIENT_ID;delete globalThis.__teamkickTestEnv.NAVER_CLIENT_SECRET}
});

async function kakaoPlayer(kakaoId){
  const db=localDatabase();
  const f=fixture();
  const acc=(await auth.signInWithKakao(kakaoId,'카카오 선수')).user.userId;
  const m=addPlayer(f.s,f.a,{id:acc,name:'카카오 선수'});
  const {state,version}=await repository.load();
  await repository.commit(state,f.s,version);
  return {db,f,acc,m};
}

test('다른 카카오 계정으로 돌아오면 탈퇴하지도, 연결을 끊지도 않는다',async()=>{
  const {db,acc}=await kakaoPlayer('k-real');
  const calls=[],real=globalThis.fetch;
  try{
    globalThis.fetch=async(url)=>{calls.push(String(url));return {ok:true,status:200}};
    await assert.rejects(()=>closeLib.finishSocialClose({userId:acc,fullName:'카카오 선수'},'kakao','k-someone-else','T'),/다른 계정/);
    assert.equal(calls.length,0,'남의 카카오 연결을 끊으면 안 된다');
    assert.equal(db.prepare('SELECT COUNT(*) n FROM accounts WHERE id=?').get(acc).n,1,'계정은 그대로');
    await assert.rejects(()=>closeLib.finishSocialClose({userId:acc},'google','k-real','T'),/다른 계정/,'사업자가 다르면 같은 번호여도 다른 사람이다');
  }finally{globalThis.fetch=real}
  db.close();
});

test('본인이 확인되면 팀킥에서 먼저 지우고 카카오 연결을 끊는다',async()=>{
  const {db,acc,m}=await kakaoPlayer('k-me');
  const order=[],real=globalThis.fetch;
  try{
    globalThis.fetch=async(url)=>{order.push({url:String(url),accountLeft:db.prepare('SELECT COUNT(*) n FROM accounts WHERE id=?').get(acc).n});return {ok:true,status:200}};
    const msg=await closeLib.finishSocialClose({userId:acc,fullName:'카카오 선수'},'kakao','k-me','T');
    assert.match(msg,/카카오 연결도 끊었어요/);
    assert.equal(order.length,1);
    assert.equal(order[0].url,'https://kapi.kakao.com/v1/user/unlink');
    assert.equal(order[0].accountLeft,0,'팀킥 쪽 삭제가 끊기보다 먼저다');
    assert.equal(db.prepare('SELECT COUNT(*) n FROM closed_accounts WHERE id=?').get(acc).n,1);
    const back=(await repository.load()).state;
    assert.equal(back.members.find(x=>x.id===m.id).status,'left');
    assert.ok(!back.users.some(u=>u.id===acc));
  }finally{globalThis.fetch=real}
  db.close();
});

test('연결 끊기가 실패해도 탈퇴는 끝나고, 직접 끊는 곳을 알려준다',async()=>{
  const {db,acc}=await kakaoPlayer('k-fail');
  const real=globalThis.fetch;
  try{
    globalThis.fetch=async()=>{throw new Error('network')};
    const msg=await closeLib.finishSocialClose({userId:acc},'kakao','k-fail','T');
    assert.match(msg,/끊지 못했어요/);assert.match(msg,/연결된 서비스 관리/);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM accounts WHERE id=?').get(acc).n,0,'탈퇴는 끝났다');
  }finally{globalThis.fetch=real}
  db.close();
});

test('주장은 소셜 탈퇴도 시작 단계에서 막고, 연결을 건드리지 않는다',async()=>{
  const db=localDatabase();
  const f=fixture();
  const acc=(await auth.signInWithKakao('k-captain','주장')).user.userId;
  const {teamId}=command(f.s,{id:acc,name:'주장'},{type:'createTeam',name:'카카오 팀',region:'서울',description:'테스트'});
  command(f.s,owner,{type:'approveTeam',teamId});
  // 다른 팀원이 있어야 막힌다(혼자인 주장은 탈퇴하면서 팀이 해산된다).
  command(f.s,member,{type:'joinTeam',teamId,name:member.name,position:'MF',number:9});
  command(f.s,{id:acc,name:'주장'},{type:'approveMember',teamId,memberId:f.s.members.find(x=>x.teamId===teamId&&x.userId===member.id).id});
  const {state,version}=await repository.load();
  await repository.commit(state,f.s,version);
  await assert.rejects(()=>closeLib.checkClosable(acc),/주장/,'카카오에 다녀오기 전에 알려준다');
  const calls=[],real=globalThis.fetch;
  try{
    globalThis.fetch=async(url)=>{calls.push(String(url));return {ok:true,status:200}};
    await assert.rejects(()=>closeLib.finishSocialClose({userId:acc},'kakao','k-captain','T'),/주장/);
    assert.equal(calls.length,0,'탈퇴가 막혔으면 연결도 그대로 둔다');
    assert.equal(db.prepare('SELECT COUNT(*) n FROM accounts WHERE id=?').get(acc).n,1);
  }finally{globalThis.fetch=real}
  db.close();
});

// --- 소셜 가입 동의 (2026-09-25) ---
// 소셜로 처음 들어오면 바로 계정을 만들던 것을, 약관 동의와 만 14세 확인 뒤에만 만들게 바꿨다.
const withCookie=(value)=>new Request('https://teamkick.test/api/auth',{headers:{cookie:auth.SIGNUP_COOKIE+'='+value}});

test('소셜로 처음 온 사람은 동의하기 전에는 계정이 생기지 않는다',async()=>{
  const db=localDatabase();
  assert.equal(await auth.socialAccountId('kakao','new-k'),null);
  const token=await auth.startSocialSignup('kakao','new-k','새 선수');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM accounts').get().n,0,'대기만 하고 계정은 없다');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM social_signups').get().n,1);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM social_signups').get()).includes(token),'쿠키 값 원문은 저장하지 않는다');
  await assert.rejects(()=>auth.completeSocialSignup(withCookie(token),{agree:false,adult:true}),/동의해주세요/);
  await assert.rejects(()=>auth.completeSocialSignup(withCookie(token),{agree:true,adult:false}),/만 14세/);
  await assert.rejects(()=>auth.completeSocialSignup(withCookie('someone-else'),{agree:true,adult:true}),/다시 시작/,'다른 쿠키로는 가입할 수 없다');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM accounts').get().n,0,'동의하지 않으면 끝까지 계정이 없다');
  const {user}=await auth.completeSocialSignup(withCookie(token),{agree:true,adult:true});
  const row=db.prepare('SELECT provider,kakao_id,agreed_at,name FROM accounts WHERE id=?').get(user.userId);
  assert.equal(row.provider,'kakao');assert.equal(row.kakao_id,'new-k');assert.ok(row.agreed_at,'동의 시각을 남긴다');assert.equal(row.name,'새 선수');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM social_signups').get().n,0,'대기 줄은 한 번 쓰면 지운다');
  await assert.rejects(()=>auth.completeSocialSignup(withCookie(token),{agree:true,adult:true}),/다시 시작/,'같은 쿠키로 두 번 가입하지 못한다');
  assert.equal(await auth.socialAccountId('kakao','new-k'),user.userId,'다음부터는 바로 로그인된다');
  db.close();
});

test('가입 대기는 10분이 지나면 쓸 수 없고, 구글·네이버도 같은 길을 쓴다',async()=>{
  const db=localDatabase();
  const old=await auth.startSocialSignup('google','g-1','구글',NOW-11*60000);
  await assert.rejects(()=>auth.completeSocialSignup(withCookie(old),{agree:true,adult:true},NOW),/10분/);
  const t=await auth.startSocialSignup('naver','n-1','네이버',NOW);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM social_signups').get().n,1,'지난 대기 줄은 새로 만들 때 지운다');
  const {user}=await auth.completeSocialSignup(withCookie(t),{agree:true,adult:true},NOW);
  assert.equal(await auth.socialAccountId('naver','n-1'),user.userId);
  await assert.rejects(()=>auth.startSocialSignup('facebook','x','x'),/로그인 정보/,'모르는 사업자는 받지 않는다');
  db.close();
});

test('예전 카카오 계정(kakao_id 만 있는 줄)도 이미 가입한 사람으로 본다',async()=>{
  const db=localDatabase();
  const {user}=await auth.signInWithKakao('legacy-k','예전');
  db.prepare('UPDATE accounts SET provider_id=NULL WHERE id=?').run(user.userId);
  assert.equal(await auth.socialAccountId('kakao','legacy-k'),user.userId,'다시 동의 화면으로 보내면 안 된다');
  db.close();
});

// --- 혼자인 주장의 탈퇴 (2026-09-25) ---
test('혼자인 주장은 탈퇴할 수 있고, 팀은 해산되며 잡힌 경기는 취소하고 상대 팀에 알린다',()=>{
  const f=fixture();
  // 팀 a 는 A 혼자, 팀 b 와 매칭된 경기가 있다.
  const gameId=game(f.s,f.a,{listing:true});
  const g=f.s.games.find(x=>x.id===gameId);
  g.away=f.b;g.listing='matched';
  const past=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW-3*DAY),end:iso(NOW-3*DAY+7200e3),venue:'지난 경기',address:'서울',external:'외부 FC'},NOW-4*DAY).gameId;
  const {invite}=command(f.s,A,{type:'invite',teamId:f.a});
  command(f.s,member,{type:'joinTeam',teamId:f.a,name:member.name,position:'MF',number:9});
  command(f.s,A,{type:'closeAccount'});
  const team=f.s.teams.find(t=>t.id===f.a);
  assert.equal(team.status,'closed','팀은 해산 상태');
  assert.equal(f.s.games.find(x=>x.id===gameId).status,'cancelled','앞으로의 경기는 취소');
  assert.notEqual(f.s.games.find(x=>x.id===past).status,'cancelled','지난 기록은 그대로');
  assert.ok(f.s.notifications.some(n=>n.teamId===f.b&&n.title==='경기 취소'),'상대 팀에 알린다');
  assert.equal(f.s.invites.find(x=>x.id===invite).active,false,'초대는 닫는다');
  assert.equal(f.s.members.find(x=>x.teamId===f.a&&x.userId===member.id).status,'left','가입 대기도 닫는다');
  assert.ok(!f.s.users.some(u=>u.id===A.id),'탈퇴한 사람 정보는 지운다');
});

test('다른 팀원이 있는 주장은 여전히 먼저 주장을 넘겨야 한다',()=>{
  const f=fixture();
  addPlayer(f.s,f.a);
  assert.throws(()=>command(f.s,A,{type:'closeAccount'}),/다른 팀원이 있어요/);
  assert.equal(f.s.teams.find(t=>t.id===f.a).status,'active');
});


// --- 1.11.0: 자체전 · MVP 투표 · 팀 회칙 ---
function intraFixture(){
  const f=fixture();
  const p1=addPlayer(f.s,f.a,{id:'p1',name:'선수1'}),p2=addPlayer(f.s,f.a,{id:'p2',name:'선수2'}),p3=addPlayer(f.s,f.a,{id:'p3',name:'선수3'});
  const start=NOW-2*DAY;
  const {gameId}=command(f.s,A,{type:'createGame',teamId:f.a,kind:'intra',squads:2,start:iso(start),end:iso(start+7200e3),venue:'축구장',address:'서울 마포구'},start-DAY);
  const cap=f.s.members.find(x=>x.teamId===f.a&&x.role==='captain');
  return {...f,gameId,p1,p2,p3,cap};
}
function attendAll(f){
  const z=sideOf(f.s,f.gameId,f.a),g=f.s.games.find(x=>x.id===f.gameId);
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:f.gameId});
  const values=Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,true]));
  command(f.s,A,{type:'attendance',teamId:f.a,gameId:f.gameId,values});
  return values;
}

test('자체전은 상대팀 없이 만들고, 상대팀 기능은 막힌다',()=>{
  const f=intraFixture(),g=f.s.games.find(x=>x.id===f.gameId);
  assert.equal(g.kind,'intra');assert.equal(g.squads,2);assert.equal(g.away,null);
  assert.throws(()=>command(f.s,A,{type:'createGame',teamId:f.a,kind:'intra',external:'외부 FC',start:iso(NOW+3*DAY),end:iso(NOW+3*DAY+7200e3),venue:'a',address:'b'}),/자체전/);
  assert.throws(()=>command(f.s,A,{type:'createGame',teamId:f.a,kind:'intra',squads:5,start:iso(NOW+4*DAY),end:iso(NOW+4*DAY+7200e3),venue:'a',address:'b'}),/숫자 범위/);
  assert.throws(()=>command(f.s,A,{type:'setOpponent',teamId:f.a,gameId:f.gameId,external:'x'}),/자체전/);
  assert.throws(()=>command(f.s,A,{type:'openListing',teamId:f.a,gameId:f.gameId}),/자체전/);
  assert.throws(()=>command(f.s,A,{type:'result',teamId:f.a,gameId:f.gameId,own:1,opponent:0}),/자체전/);
});

test('자체전 팀 나누기는 그 경기에 뛸 수 있는 사람만, 팀 번호 범위 안에서 받는다',()=>{
  const f=intraFixture();
  // 일반 팀원은 나눌 수 없다(운영진 이상)
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:0}}),/권한/);
  assert.throws(()=>command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{'남의 선수':0}}),/뛸 수 있는/);
  assert.throws(()=>command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:2}}),/숫자 범위/);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.cap.id]:0,[f.p1.id]:0,[f.p2.id]:1,[f.p3.id]:1}});
  assert.deepEqual(sideOf(f.s,f.gameId,f.a).squads,{[f.cap.id]:0,[f.p1.id]:0,[f.p2.id]:1,[f.p3.id]:1});
  // 운영진도 나눌 수 있다
  command(f.s,A,{type:'setRole',teamId:f.a,memberId:f.p1.id,role:'manager'});
  command(f.s,{id:'p1',name:'선수1'},{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:1}});
});

test('자체전 기록은 조별 점수를 선수 골로 더하고, 팀 전적에는 넣지 않고 개인 기록에는 넣는다',()=>{
  const f=intraFixture();attendAll(f);
  // 골 넣은 사람이 몇 팀인지 모르면 받지 않는다
  assert.throws(()=>command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:1,assists:0}}}),/몇 팀인지/);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.cap.id]:0,[f.p1.id]:0,[f.p2.id]:1,[f.p3.id]:1}});
  const out=command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:2,assists:0},[f.p2.id]:{goals:1,assists:0},[f.cap.id]:{goals:0,assists:2}},extra:[0,1]});
  assert.deepEqual(out.squads,[2,2]);
  const g=f.s.games.find(x=>x.id===f.gameId);assert.equal(g.result.status,'confirmed');assert.deepEqual(g.result.squads,[2,2]);
  assert.throws(()=>command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.cap.id]:{goals:0,assists:1}},extra:[0,0]}),/도움 합계/);
  const stats=summaries(visibleState(f.s,A.id,f.a),'1970','2100');
  assert.equal(stats.played,0,'자체전은 팀 경기 수에 넣지 않는다');assert.equal(stats.intra,1);
  assert.equal(stats.wins+stats.draws+stats.losses,0);
  assert.equal(stats.players.find(x=>x.id===f.p1.id).goals,2,'개인 골에는 넣는다');
  assert.equal(stats.players.find(x=>x.id===f.cap.id).assists,2);
  assert.equal(stats.players.find(x=>x.id===f.p3.id).attend,1,'출석에도 넣는다');
  // 조를 바꾸면 점수를 다시 센다
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.cap.id]:0,[f.p1.id]:1,[f.p2.id]:1,[f.p3.id]:1}});
  assert.deepEqual(f.s.games.find(x=>x.id===f.gameId).result.squads,[0,4]);
  // 운영진도 자체전 기록을 넣을 수 있다(상대 확인이 없으니)
  command(f.s,A,{type:'setRole',teamId:f.a,memberId:f.p2.id,role:'manager'});
  command(f.s,{id:'p2',name:'선수2'},{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p2.id]:{goals:1,assists:0}},extra:[0,0]});
});

test('다른 팀과의 경기도 선수 골·도움을 넣고 개인 기록에 쌓인다(기존 기능 유지)',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a),g=game(s,a,{start:NOW-2*DAY}),z=sideOf(s,g,a);
  command(s,A,{type:'completeGame',teamId:a,gameId:g});
  command(s,A,{type:'attendance',teamId:a,gameId:g,values:Object.fromEntries(rosterFor(s,z,s.games[0]).map(x=>[x.id,true]))});
  command(s,A,{type:'matchRecord',teamId:a,gameId:g,values:{[m.id]:{goals:1,assists:1}},opponent:2});
  const stats=summaries(visibleState(s,A.id,a),'1970','2100');
  assert.equal(stats.played,1);assert.equal(stats.losses,1);assert.equal(stats.players.find(x=>x.id===m.id).goals,1);
});

test('MVP 투표는 출석 확정 때 열리고, 출석한 팀원만 자기 말고 출석한 사람을 뽑는다',()=>{
  const f=intraFixture();
  const before=f.s.notifications.length;
  const values=attendAll(f);
  const z=sideOf(f.s,f.gameId,f.a);
  assert.ok(z.mvp,'출석 확정과 함께 열린다');
  const opened=f.s.notifications.slice(before).filter(n=>n.title==='MVP 투표가 열렸어요');
  assert.equal(opened.length,Object.keys(values).length,'출석한 사람 모두에게 알림');
  assert.ok(opened.every(n=>n.to==='game:'+f.gameId+':mvp'&&n.gameId===f.gameId&&n.teamId===f.a));
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p1.id}),/자기 자신/);
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:'없는 사람'}),/출석한 팀원 중/);
  command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p2.id});
  command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p3.id}); // 마감 전엔 바꿀 수 있다
  assert.equal(z.mvp.votes[f.p1.id],f.p3.id);
  // 불참으로 정정하면 그 사람의 표와 그 사람에게 간 표가 빠지고, 투표도 못 한다
  command(f.s,A,{type:'attendance',teamId:f.a,gameId:f.gameId,values:{...values,[f.p3.id]:false}});
  assert.equal(z.mvp.votes[f.p1.id],undefined);
  assert.throws(()=>command(f.s,{id:'p3',name:'선수3'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p1.id}),/출석한 팀원만/);
});

test('MVP 투표는 비밀이다 — 마감 전엔 내 표와 투표 수만, 마감 후엔 득표 수만 보인다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p2.id});
  command(f.s,{id:'p3',name:'선수3'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p2.id});
  const seen=visibleState(f.s,'p2',f.a).sides.find(x=>x.gameId===f.gameId).mvp;
  assert.equal(seen.votes,undefined,'표 자체는 보내지 않는다');
  assert.equal(seen.mine,'');assert.equal(seen.voted,2);assert.equal(seen.closed,false);assert.deepEqual(seen.tally,{});
  assert.equal(visibleState(f.s,'p1',f.a).sides.find(x=>x.gameId===f.gameId).mvp.mine,f.p2.id);
  assert.ok(!JSON.stringify(visibleState(f.s,'p2',f.a)).includes('"votes":{"'+f.p1.id),'다른 사람의 표가 응답에 섞이지 않는다');
  // 일반 팀원은 마감할 수 없고 주장·운영진은 할 수 있다
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'closeMvp',teamId:f.a,gameId:f.gameId}),/권한/);
  const before=f.s.notifications.length;
  command(f.s,A,{type:'closeMvp',teamId:f.a,gameId:f.gameId});
  assert.ok(f.s.notifications.slice(before).some(n=>n.title==='MVP 투표 결과'&&n.body.includes('선수2')));
  const after=visibleState(f.s,'p2',f.a).sides.find(x=>x.gameId===f.gameId).mvp;
  assert.equal(after.closed,true);assert.deepEqual(after.winners,[f.p2.id]);assert.deepEqual(after.tally,{[f.p2.id]:2});
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p3.id}),/마감/);
  const stats=summaries(visibleState(f.s,A.id,f.a),'1970','2100');
  assert.equal(stats.players.find(x=>x.id===f.p2.id).mvp,1);assert.equal(stats.players.find(x=>x.id===f.p1.id).mvp,0);
});

test('MVP 동률이면 공동 MVP, 48시간이 지나면 저절로 마감된다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p2.id});
  command(f.s,{id:'p2',name:'선수2'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p1.id});
  const later=NOW+49*3600e3;
  assert.throws(()=>command(f.s,{id:'p3',name:'선수3'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p1.id},later),/마감/);
  const z=sideOf(f.s,f.gameId,f.a);
  assert.equal(mvpView(z,f.cap.id,NOW).closed,false,'지금은 아직 열려 있다');
  assert.deepEqual(mvpWinners(z,NOW),[],'마감 전에는 MVP 가 없다');
  const view=mvpView(z,f.cap.id,later);
  assert.equal(view.closed,true);assert.deepEqual([...view.winners].sort(),[f.p1.id,f.p2.id].sort(),'동률은 공동 MVP');
});

test('MVP 미투표자 알림은 운영진이 보내고 6시간에 한 번이다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,{id:'p1',name:'선수1'},{type:'mvpVote',teamId:f.a,gameId:f.gameId,candidate:f.p2.id});
  const out=command(f.s,A,{type:'remindMvp',teamId:f.a,gameId:f.gameId});
  assert.equal(out.notified,3,'투표 안 한 3명(주장·선수2·선수3)');
  assert.throws(()=>command(f.s,A,{type:'remindMvp',teamId:f.a,gameId:f.gameId}),/6시간/);
});

test('팀 회칙은 주장·운영진이 쓰고, 가입 전 사람도 읽을 수 있다',()=>{
  const {s,a}=fixture(),m=addPlayer(s,a);
  assert.throws(()=>command(s,member,{type:'editRules',teamId:a,rules:'x'}),/권한/);
  command(s,A,{type:'editRules',teamId:a,rules:'[회비]\n- 월 2만원',notify:true});
  assert.equal(s.teams.find(t=>t.id===a).rules,'[회비]\n- 월 2만원');
  assert.ok(s.notifications.some(n=>n.userId===member.id&&n.title==='팀 회칙이 바뀌었어요'&&n.to==='team'));
  assert.equal(visibleState(s,'stranger').teams.find(t=>t.id===a).rules,'[회비]\n- 월 2만원');
  assert.throws(()=>command(s,A,{type:'editRules',teamId:a,rules:'x'.repeat(2001)}),/길이/);
  command(s,A,{type:'setRole',teamId:a,memberId:m.id,role:'manager'});
  command(s,member,{type:'editRules',teamId:a,rules:''});
  assert.equal(s.teams.find(t=>t.id===a).rules,'');
});

// --- 1.12.0: 랭킹 ---
test('랭킹 기간은 한국 시간 기준 — 이번 주는 월요일 0시, 이번 달은 1일, 올해는 1월 1일부터',()=>{
  // 2026-09-27(일) 23:30 KST = 14:30 UTC. 이번 주는 9/21(월) 00:00 KST 부터
  const sunNight=Date.parse('2026-09-27T14:30:00Z');
  assert.deepEqual(periodRange('week',sunNight),{from:'2026-09-20T15:00:00.000Z',to:'2026-09-27T15:00:00.000Z'});
  // 9/28(월) 00:30 KST 는 새 주
  assert.equal(periodRange('week',Date.parse('2026-09-27T15:30:00Z')).from,'2026-09-27T15:00:00.000Z');
  assert.deepEqual(periodRange('month',sunNight),{from:'2026-08-31T15:00:00.000Z',to:'2026-09-30T15:00:00.000Z'});
  assert.deepEqual(periodRange('year',sunNight),{from:'2025-12-31T15:00:00.000Z',to:'2026-12-31T15:00:00.000Z'});
});

test('같은 값은 같은 등수(1,1,3)이고 0인 사람은 빠진다',()=>{
  const rows=rankRows([{name:'가',goals:3},{name:'나',goals:3},{name:'다',goals:1},{name:'라',goals:0}],'goals');
  assert.deepEqual(rows.map(r=>[r.name,r.rank]),[['가',1],['나',1],['다',3]]);
});

test('전국 랭킹은 참여를 켠 사람만, 계정 번호 없이 이름·팀·숫자만 보인다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.cap.id]:0,[f.p1.id]:0,[f.p2.id]:1,[f.p3.id]:1}});
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:3,assists:0},[f.p2.id]:{goals:1,assists:2}},extra:[0,0]});
  // 픽스처 경기는 이틀 전이라 '올해' 기간으로 본다
  let view=visibleState(f.s,'stranger').national;
  assert.equal(view.year.attend.length,0,'아무도 참여를 켜지 않으면 비어 있다');
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  view=visibleState(f.s,'stranger').national;
  assert.deepEqual(view.year.attend.map(r=>[r.name,r.value,r.rank]),[['선수1',1,1]],'켠 사람만');
  assert.equal(view.year.goals.length,0,'1.20: 자체전 골은 전국 순위에 안 센다(우리 팀 기록에는 남음)');
  assert.equal(view.year.attend[0].team,'팀 0');
  const text=JSON.stringify(visibleState(f.s,'stranger').national);
  for(const uid of ['p1','p2','p3',A.id])assert.ok(!text.includes('"'+uid+'"'),'계정 번호가 섞이지 않는다');
  assert.equal(visibleState(f.s,'p1').national.year.attend[0].me,true,'내 줄은 표시');
  assert.equal(visibleState(f.s,'p1').rankPublic,true);
  // 끄면 빠진다(기록은 그대로)
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:false});
  assert.equal(visibleState(f.s,'stranger').national.year.attend.length,0);
  assert.equal(summaries(visibleState(f.s,A.id,f.a),'1970','2100').players.find(x=>x.id===f.p1.id).goals,3);
});

test('전국 랭킹은 정지·해산된 팀의 기록과 탈퇴한 사람을 뺀다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:0}});
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:2,assists:0}},extra:[0,0]});
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  assert.equal(nationalRanking(f.s,'x').year.attend.length,1);
  command(f.s,owner,{type:'suspendTeam',teamId:f.a,reason:'테스트'});
  assert.equal(nationalRanking(f.s,'x').year.attend.length,0,'정지된 팀');
  command(f.s,owner,{type:'restoreTeam',teamId:f.a});
  command(f.s,{id:'p1',name:'선수1'},{type:'closeAccount'});
  assert.equal(nationalRanking(f.s,'x').year.attend.length,0,'탈퇴한 사람');
});

// --- 1.12.1: 내 지역 랭킹 · 일요일 경기 ---
test('내 지역 랭킹은 참여를 켠 사람이 그 지역 팀에서 남긴 기록만 센다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:0}});
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:2,assists:0}},extra:[0,0]});
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  assert.equal(nationalRanking(f.s,'x',Date.now(),'서울').year.attend.length,1);
  assert.equal(nationalRanking(f.s,'x',Date.now(),'부산').year.attend.length,0,'다른 지역 팀 기록은 안 센다');
  const v=visibleState(f.s,'p1',f.a);
  assert.equal(v.myRegion,'서울');assert.equal(v.regional.year.attend[0].me,true);
  // 켜지 않은 사람은 지역 랭킹에도 없다
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:false});
  assert.equal(visibleState(f.s,'p1',f.a).regional.year.attend.length,0);
});

test('일요일 오전 경기는 그날 밤 "이번 주" 랭킹에 들어간다(주는 월~일)',()=>{
  const KST=h=>Date.parse('2026-09-27T00:00:00+09:00')+h*3600e3;// 일요일
  const f=fixture();const p=addPlayer(f.s,f.a,{id:'s1',name:'일요선수'},KST(-24*20));
  const {gameId}=command(f.s,A,{type:'createGame',teamId:f.a,kind:'intra',squads:2,start:iso(KST(8)),end:iso(KST(10)),venue:'v',address:'서울'},KST(-24));
  const z=sideOf(f.s,gameId,f.a),g=f.s.games.find(x=>x.id===gameId);
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId},KST(11));
  command(f.s,A,{type:'attendance',teamId:f.a,gameId,values:Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,true]))},KST(11));
  command(f.s,A,{type:'squads',teamId:f.a,gameId,assign:{[p.id]:0}},KST(11));
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId,values:{[p.id]:{goals:1,assists:0}},extra:[0,0]},KST(11));
  const {from,to}=periodRange('week',KST(21.5));
  const row=summaries(visibleState(f.s,A.id,f.a),from,to).players.find(x=>x.id===p.id);
  assert.equal(row.goals,1);assert.equal(row.attend,1);
  // 다음 날(월)이 되면 새 주라 빠진다
  const next=periodRange('week',KST(24.5));
  assert.equal(summaries(visibleState(f.s,A.id,f.a),next.from,next.to).players.find(x=>x.id===p.id).goals,0);
});

test('출석 확정은 MVP 투표 알림을 몇 명에게 보냈는지 돌려준다(본인 제외)',()=>{
  const f=intraFixture();const z=sideOf(f.s,f.gameId,f.a),g=f.s.games.find(x=>x.id===f.gameId);
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:f.gameId});
  const out=command(f.s,A,{type:'attendance',teamId:f.a,gameId:f.gameId,values:Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,true]))});
  assert.equal(out.mvpNotified,3,'주장 빼고 출석한 3명');
  // 정정(다시 확정)할 때는 투표가 이미 열려 있어 새 알림이 없다
  const again=command(f.s,A,{type:'attendance',teamId:f.a,gameId:f.gameId,values:Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,true]))});
  assert.equal(again.mvpNotified,undefined);
});

// --- 축구 소식(B안): 네이버 응답 → 제목·언론사·시간·링크만 ---
test('네이버 뉴스 응답은 태그·기호를 정리하고, 원문 주소·언론사·시간만 남긴다',()=>{
  const now=Date.parse('2026-09-27T12:30:00Z');
  const items=news.parseNaverNews({items:[
    {title:'<b>K리그1</b> &quot;한 경기&quot; &amp; 순위',originallink:'https://sports.khan.co.kr/a/1',link:'https://n.news.naver.com/1',description:'본문 요약',pubDate:'Sun, 27 Sep 2026 21:18:00 +0900'},
    {title:'원문 없음 축구 소식',originallink:'',link:'https://n.news.naver.com/2',description:'축구 소식',pubDate:'Sat, 26 Sep 2026 21:00:00 +0900'},
    {title:'모르는 곳 K리그 소식',originallink:'https://www.unknown-news.kr/3',link:'',description:'K리그 경기',pubDate:'Sun, 27 Sep 2026 20:00:00 +0900'},
    {title:'<b>K리그1</b> &quot;한 경기&quot; &amp; 순위',originallink:'https://other.kr/dup',link:'',description:'축구',pubDate:'Sun, 27 Sep 2026 21:00:00 +0900'},
    {title:'나쁜 주소',originallink:'javascript:alert(1)',link:'',description:'축구',pubDate:'Sun, 27 Sep 2026 21:00:00 +0900'},
    {title:'&lt;script&gt;',originallink:'https://x.kr/5',link:'',description:'축구',pubDate:'시간 아님'},
  ]});
  assert.deepEqual(items.map(x=>x.title),['K리그1 "한 경기" & 순위','모르는 곳 K리그 소식','원문 없음 축구 소식'],'같은 제목·잘못된 주소·시간 없는 글은 뺀다');
  assert.equal(items[0].url,'https://sports.khan.co.kr/a/1');assert.equal(items[0].press,'스포츠경향');
  assert.equal(items[1].press,'unknown-news.kr','모르는 언론사는 주소 그대로');
  assert.equal(items[2].press,'네이버 뉴스');
  assert.ok(!('description' in items[0]),'본문 요약은 쓰지 않는다');
  assert.equal(news.agoText(items[0].at,now),'12분 전');
  assert.equal(news.agoText(items[2].at,now),'1일 전');
  assert.equal(news.cleanTitle('&lt;b&gt;굵게&lt;/b&gt;'),'<b>굵게</b>','되돌린 기호는 글자로 남는다(화면에 글자로만 넣음)');
  assert.deepEqual(news.parseNaverNews(null),[]);
});

test('좋아하는 팀은 목록에 있거나 직접 추가한 검색어만, 중복 없이, 최대 8개까지 본인 것만 저장된다',()=>{
  const f=fixture();
  command(f.s,A,{type:'setNewsTeams',teams:['mu','jb','mu','없는팀','<script>']});
  assert.deepEqual(visibleState(f.s,A.id).newsTeams,['mu','jb']);
  assert.deepEqual(visibleState(f.s,B.id).newsTeams,[],'다른 사람에게는 섞이지 않는다');
  assert.throws(()=>command(f.s,A,{type:'setNewsTeams',teams:['mu','jb','tot','liv','ars','che','bar','rma','fcb']}),/8개까지/);
  // 목록에 없는 팀·선수는 검색어로 직접 추가(2~15자, 글자·숫자만)
  command(f.s,A,{type:'setNewsTeams',teams:['q:울버햄튼 원더러스','q:<b>x</b>','q:a','q:  황인범  ','mu']});
  assert.deepEqual(visibleState(f.s,A.id).newsTeams,['q:울버햄튼 원더러스','q:황인범','mu']);
  assert.equal(news.newsTopic('q:황인범').query,'황인범');assert.equal(news.newsTopic('q:<script>'),undefined);
  command(f.s,A,{type:'setNewsTeams',teams:[]});
  assert.deepEqual(visibleState(f.s,A.id).newsTeams,[]);
});

test('축구 소식 서버: 키 없으면 준비 중, 30분 캐시, 네이버 실패 시 직전 결과 또는 오류',async()=>{
  const env=globalThis.__teamkickTestEnv;const saved={id:env.NAVER_CLIENT_ID,secret:env.NAVER_CLIENT_SECRET,hid:env.NAVER_API_HUB_KEY_ID,hkey:env.NAVER_API_HUB_KEY};const realFetch=globalThis.fetch;
  newsServer.clearNewsCache();
  try{
    delete env.NAVER_CLIENT_ID;delete env.NAVER_CLIENT_SECRET;delete env.NAVER_API_HUB_KEY_ID;delete env.NAVER_API_HUB_KEY;
    await assert.rejects(newsServer.fetchNews('world'),e=>e.status===503&&/준비 중/.test(e.message));
    await assert.rejects(newsServer.fetchNews('없는것'),e=>e.status===400);
    env.NAVER_CLIENT_ID='id';env.NAVER_CLIENT_SECRET='secret';
    let calls=0,sent=null,fail=false;
    globalThis.fetch=async(url,init)=>{calls++;sent={url:String(url),headers:init.headers};if(fail)return new Response('{}',{status:500});
      return Response.json({items:[{title:'<b>맨유</b> 소식',originallink:'https://www.yna.co.kr/1',link:'',description:'맨유 감독 인터뷰',pubDate:'Sun, 27 Sep 2026 21:00:00 +0900'}]})};
    const t0=Date.parse('2026-09-27T12:00:00Z');
    const a=await newsServer.fetchNews('mu',t0);
    assert.equal(a.items[0].title,'맨유 소식');assert.equal(a.items[0].press,'연합뉴스');
    assert.ok(sent.url.includes('query='+encodeURIComponent('맨유')),'검색어만 보낸다');
    assert.equal(sent.headers['X-Naver-Client-Id'],'id');
    await newsServer.fetchNews('mu',t0+29*60e3);assert.equal(calls,1,'30분 안에는 다시 부르지 않는다');
    fail=true;
    const stale=await newsServer.fetchNews('mu',t0+31*60e3);assert.equal(stale.stale,true,'실패하면 직전 결과를 오래된 것으로 표시');assert.equal(calls,2);
    await assert.rejects(newsServer.fetchNews('jb',t0),e=>e.status===503,'직전 결과가 없으면 오류(가짜 기사로 채우지 않음)');
    // NAVER API HUB 키가 있으면 새 주소·헤더로 부른다(2026-07-31 이후 새 신청은 HUB 만 됨)
    fail=false;env.NAVER_API_HUB_KEY_ID='hid';env.NAVER_API_HUB_KEY='hkey';newsServer.clearNewsCache();
    assert.equal(newsServer.newsSource(),'hub');
    await newsServer.fetchNews('kor',t0);
    assert.ok(sent.url.startsWith('https://naverapihub.apigw.ntruss.com/search/v1/news?'),sent.url);
    assert.equal(sent.headers['X-NCP-APIGW-API-KEY-ID'],'hid');assert.equal(sent.headers['X-NCP-APIGW-API-KEY'],'hkey');
    assert.equal(sent.headers['X-Naver-Client-Id'],undefined);
  }finally{
    globalThis.fetch=realFetch;newsServer.clearNewsCache();
    if(saved.id===undefined)delete env.NAVER_CLIENT_ID;else env.NAVER_CLIENT_ID=saved.id;
    if(saved.secret===undefined)delete env.NAVER_CLIENT_SECRET;else env.NAVER_CLIENT_SECRET=saved.secret;
    if(saved.hid===undefined)delete env.NAVER_API_HUB_KEY_ID;else env.NAVER_API_HUB_KEY_ID=saved.hid;
    if(saved.hkey===undefined)delete env.NAVER_API_HUB_KEY;else env.NAVER_API_HUB_KEY=saved.hkey;
  }
});

test('오늘의 키워드는 불러온 제목에서 두 번 이상 나온 이름만, 많은 순으로 보여준다',()=>{
  const titles=['손흥민 멀티골','토트넘 손흥민 인터뷰','맨유 이적 소식','맨유 감독 발표','리버풀 승리','맨유 부상자 복귀'];
  assert.deepEqual(news.todayKeywords(titles),['맨유','손흥민']);
  assert.equal(news.teamInTitle('레알 마드리드, 결승 진출').id,'rma');
  assert.equal(news.teamInTitle('오늘의 축구 소식'),undefined);
  // 모든 소식 종류는 검색어가 있다
  for(const t of [...news.NEWS_BASE,...news.NEWS_TEAMS])assert.ok(t.query&&t.id&&t.name,t.id);
});

// --- 1.14.0: 경기 날씨 · 캘린더 ---
test('기상청 격자 변환과 발표 시각(한국 시간, 발표 15분 뒤부터)',()=>{
  assert.deepEqual(weather.toGrid(37.5665,126.9780),{nx:60,ny:127},'서울시청');
  assert.deepEqual(weather.toGrid(35.1796,129.0756),{nx:98,ny:76},'부산시청');
  // 9/27 14:10 KST → 14시 발표는 아직(15분 전) → 11시
  assert.deepEqual(weather.baseFor(Date.parse('2026-09-27T14:10:00+09:00')),{date:'20260927',time:'1100'});
  assert.deepEqual(weather.baseFor(Date.parse('2026-09-27T14:20:00+09:00')),{date:'20260927',time:'1400'});
  // 새벽 1시 → 전날 23시
  assert.deepEqual(weather.baseFor(Date.parse('2026-09-28T01:00:00+09:00')),{date:'20260927',time:'2300'});
});

test('경기 시각의 예보를 고르고, 비 예보를 알아본다',()=>{
  const it=(category,fcstValue,fcstTime='1000',fcstDate='20260928')=>({category,fcstValue,fcstTime,fcstDate});
  const items=[it('TMP','18'),it('POP','70'),it('PTY','1'),it('SKY','4'),it('WSD','3.2'),it('TMP','25','1400')];
  const f=weather.pickForecast(items,Date.parse('2026-09-28T10:30:00+09:00'));
  assert.deepEqual([f.temp,f.pop,f.label,f.rainy],[18,70,'비',true]);
  const clear=weather.pickForecast([it('TMP','20'),it('POP','10'),it('PTY','0'),it('SKY','1')],Date.parse('2026-09-28T10:00:00+09:00'));
  assert.deepEqual([clear.label,clear.rainy],['맑음',false]);
  assert.equal(weather.pickForecast(items,Date.parse('2026-10-05T10:00:00+09:00')),null,'예보 범위 밖');
});

test('대기질 예보는 경기 지역 권역의 등급만 고른다',()=>{
  assert.equal(weather.airRegion('경기 남부'),'경기남부');assert.equal(weather.airRegion('강원',128.9),'영동');assert.equal(weather.airRegion('강원',127.7),'영서');
  const items=[{informCode:'PM10',informData:'2026-09-28',informGrade:'서울 : 보통,제주 : 좋음,경기남부 : 나쁨'}];
  assert.equal(weather.pickAir(items,'PM10','2026-09-28','경기남부'),'나쁨');
  assert.equal(weather.pickAir(items,'PM10','2026-09-29','서울'),null,'그날 예보가 없으면 없음');
});

test('날씨 서버: 키 없음·키 오류·지난 경기·먼 경기·정상, 미세먼지 실패해도 날씨는 보인다',async()=>{
  const env=globalThis.__teamkickTestEnv;const saved=env.DATA_GO_KR_KEY;const realFetch=globalThis.fetch;weatherServer.clearWeatherCache();
  const now=Date.parse('2026-09-27T15:00:00+09:00'),g={lat:37.5665,lng:126.978,region:'서울',start:'2026-09-28T01:00:00.000Z'};// 9/28 10시 KST
  try{
    delete env.DATA_GO_KR_KEY;
    await assert.rejects(weatherServer.gameWeather(g,now),e=>e.status===503&&/준비 중/.test(e.message));
    assert.deepEqual(await weatherServer.gameWeather({...g,start:'2026-09-20T01:00:00.000Z'},now),{status:'past'},'지난 경기는 부르지 않는다');
    await assert.rejects(weatherServer.gameWeather({...g,lat:10},now),e=>e.status===400);
    env.DATA_GO_KR_KEY='abc%2Bdef';
    let urls=[];let mode='keyError';
    globalThis.fetch=async(url)=>{urls.push(String(url));
      if(mode==='keyError')return new Response('<OpenAPI_ServiceResponse><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></OpenAPI_ServiceResponse>',{status:200});
      if(String(url).includes('ArpltnInforInqireSvc'))return new Response('fail',{status:500});
      const item=(category,fcstValue)=>({category,fcstValue,fcstDate:'20260928',fcstTime:'1000'});
      return Response.json({response:{header:{resultCode:'00'},body:{totalCount:4,items:{item:[item('TMP','17'),item('POP','20'),item('PTY','0'),item('SKY','3')]}}}})};
    await assert.rejects(weatherServer.gameWeather(g,now),e=>/인증키/.test(e.message),'키 오류는 키 확인 안내');
    const fu=urls.find(u=>u.includes('VilageFcst'));
    assert.ok(new URL(fu).searchParams.get('serviceKey')==='abc+def','인코딩된 키는 풀어서 보낸다');
    assert.ok(fu.includes('nx=60')&&fu.includes('ny=127')&&fu.includes('base_time=1400'),fu);
    mode='ok';weatherServer.clearWeatherCache();urls=[];
    const w=await weatherServer.gameWeather(g,now);
    assert.equal(w.status,'ok');assert.equal(w.forecast.label,'구름많음');assert.equal(w.forecast.temp,17);assert.equal(w.air,null,'미세먼지 실패는 날씨를 막지 않는다');assert.equal(w.airNote,'error');
    const calls=urls.filter(u=>u.includes('VilageFcst')).length;
    await weatherServer.gameWeather(g,now+10*60e3);assert.equal(urls.filter(u=>u.includes('VilageFcst')).length,calls,'같은 발표는 다시 부르지 않는다');
    assert.deepEqual(await weatherServer.gameWeather({...g,start:'2026-10-10T01:00:00.000Z'},now),{status:'far'});
  }finally{globalThis.fetch=realFetch;weatherServer.clearWeatherCache();if(saved===undefined)delete env.DATA_GO_KR_KEY;else env.DATA_GO_KR_KEY=saved}
});

test('캘린더 파일: 기호 이스케이프, 긴 줄 접기, 3시간 전 알림, 구글 링크',()=>{
  const ics=calendar.icsFor({id:'g1',title:'[팀킥] 한강 FC vs 서강 FC',start:'2026-09-28T01:00:00.000Z',end:'2026-09-28T03:00:00.000Z',location:'난지천공원, 서울 마포구; 1번 구장',description:'11인제\n참석 투표',url:'https://teamkick.co.kr'},Date.parse('2026-09-27T00:00:00Z'));
  assert.ok(ics.includes('DTSTART:20260928T010000Z')&&ics.includes('DTEND:20260928T030000Z'));
  assert.ok(ics.includes('LOCATION:난지천공원\\, 서울 마포구\; 1번 구장'));
  assert.ok(ics.includes('DESCRIPTION:11인제\\n참석 투표'));
  assert.ok(ics.includes('TRIGGER:-PT3H'));
  for(const line of ics.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75,'한 줄 75바이트 이하: '+line);
  const g=calendar.googleCalendarUrl({id:'g1',title:'A',start:'2026-09-28T01:00:00.000Z',end:'2026-09-28T03:00:00.000Z',location:'L',description:'D',url:''});
  assert.ok(g.startsWith('https://calendar.google.com/calendar/render?')&&g.includes('dates=20260928T010000Z%2F20260928T030000Z'));
});

test('캘린더 파일은 그 경기 팀원과 승인된 용병만 받는다',()=>{
  const f=guestFixture();const z=f.s.games.find(x=>x.id===f.gameId);
  assert.ok(canSeeGame(f.s,A.id,f.gameId),'주장');
  assert.equal(canSeeGame(f.s,B.id,f.gameId),null,'다른 팀');
  const gid=applyGuest(f.s,f.a,f.gameId,G1);
  assert.equal(canSeeGame(f.s,G1.id,f.gameId),null,'신청만 한 용병은 아직');
  command(f.s,A,{type:'approveGuest',teamId:f.a,gameId:f.gameId,guestId:gid});
  assert.ok(canSeeGame(f.s,G1.id,f.gameId),'승인된 용병');
  assert.equal(gameTitle(f.s,z),'팀 0 vs 외부 FC');
});

test('다른 지역 랭킹: 참여한 선수가 있는 지역만, 그 지역 팀 기록으로',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:0}});
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:2,assists:0}},extra:[0,0]});
  assert.deepEqual(Object.keys(visibleState(f.s,'x').regions),[],'아무도 참여하지 않으면 빈 목록');
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  const v=visibleState(f.s,B.id,f.b);
  assert.deepEqual(Object.keys(v.regions),['서울']);
  assert.equal(v.regions['서울'].year.attend[0].name,'선수1','다른 팀 사람도 그 지역 랭킹을 볼 수 있다');
});

test('축구 소식은 축구 기사만 남기고, 제목에서 팀·선수·대회 태그를 뽑는다',()=>{
  assert.equal(news.isFootball('야구 대표팀, 결승 진출','국가대표 야구'),false,'다른 종목');
  assert.equal(news.isFootball('배구 대표팀 소집','대표팀'),false);
  assert.equal(news.isFootball('축구 대표팀 소집 명단 발표',''),true);
  assert.equal(news.isFootball('리버풀 시내 교통 통제','리버풀 시의회'),false,'도시 이름');
  assert.equal(news.isFootball('리버풀, 원정서 3-1 승리','프리미어리그 선두'),true);
  const items=news.parseNaverNews({items:[
    {title:'야구 대표팀 결승',originallink:'https://a.kr/1',description:'대표팀',pubDate:'Sun, 27 Sep 2026 21:00:00 +0900'},
    {title:'축구 대표팀 소집',originallink:'https://a.kr/2',description:'',pubDate:'Sun, 27 Sep 2026 21:00:00 +0900'}]});
  assert.deepEqual(items.map(x=>x.title),['축구 대표팀 소집']);
  assert.deepEqual(news.tagsFor('이강인·벨링엄 맞대결…대표팀 아시안게임 명단에도'),['이강인','벨링엄','대표팀']);
  assert.deepEqual(news.tagsFor('레알 마드리드, 챔피언스리그 결승'),['레알 마드리드','챔스']);
});

test('미세먼지: 활용신청 안 된 키·예보 없는 날은 이유를 알려주고, 날씨는 그대로 보인다',async()=>{
  const env=globalThis.__teamkickTestEnv;const saved=env.DATA_GO_KR_KEY;const realFetch=globalThis.fetch;weatherServer.clearWeatherCache();
  const now=Date.parse('2026-09-27T15:00:00+09:00'),g={lat:37.5665,lng:126.978,region:'서울',start:'2026-09-28T01:00:00.000Z'};
  const item=(category,fcstValue)=>({category,fcstValue,fcstDate:'20260928',fcstTime:'1000'});
  const kma=()=>Response.json({response:{header:{resultCode:'00'},body:{totalCount:4,items:{item:[item('TMP','17'),item('POP','20'),item('PTY','0'),item('SKY','1')]}}}});
  try{
    env.DATA_GO_KR_KEY='k';
    globalThis.fetch=async(url)=>String(url).includes('ArpltnInforInqireSvc')?new Response('<x>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</x>'):kma();
    let w=await weatherServer.gameWeather(g,now);assert.equal(w.forecast.label,'맑음');assert.equal(w.airNote,'key');
    weatherServer.clearWeatherCache();
    globalThis.fetch=async(url)=>String(url).includes('ArpltnInforInqireSvc')?Response.json({response:{header:{resultCode:'00'},body:{items:[{informCode:String(url).includes('PM25')?'PM25':'PM10',informData:'2026-09-28',informGrade:'서울 : 보통,부산 : 좋음'}]}}}):kma();
    w=await weatherServer.gameWeather(g,now);assert.deepEqual(w.air,{pm10:'보통',pm25:'보통'});assert.equal(w.airNote,'');
    weatherServer.clearWeatherCache();
    w=await weatherServer.gameWeather({...g,region:'제주'},now);assert.equal(w.air,null);assert.equal(w.airNote,'none','그 권역 예보가 없으면 none');
  }finally{globalThis.fetch=realFetch;weatherServer.clearWeatherCache();if(saved===undefined)delete env.DATA_GO_KR_KEY;else env.DATA_GO_KR_KEY=saved}
});

test('연예 기사는 빼고, 감독 이름+호(모레노호)는 대표팀 태그, 대기질은 어제 발표도 본다',async()=>{
  assert.equal(news.isFootball('전현무, 해외축구 직관 인증…인피니트 멤버와 여행','해외축구 경기장'),false,'예능·가요');
  assert.equal(news.isFootball('해외축구 소식','축구','https://m.entertain.naver.com/article/1'),false,'연예 섹션 주소');
  assert.equal(news.isFootball('손흥민, 결승골로 팀 승리 이끌어',''),true);
  assert.ok(news.tagsFor('남미 강호 우루과이 정조준 모레노호').includes('대표팀'),'감독 이름+호');
  assert.ok(news.tagsFor('홍명보호, 10월 A매치 명단').includes('대표팀'));
  assert.ok(!news.tagsFor('팬 선호도 1위는 누구').includes('대표팀'),'선호 같은 낱말은 아님');
  // 1.15 보드 메모: 정치·사회 기사, 제목에 축구 흔적이 없는 기사, 다른 나라 대표팀, 팀 다른 이름
  assert.equal(news.isFootball('이대통령, 한미 정상회담 앞두고','축구 대표팀 격려도'),false,'정치 기사');
  assert.equal(news.isFootball('부산 앞바다에 상어 출몰','부산 아이파크 경기장 인근'),false,'사회 기사');
  assert.equal(news.isFootball('돈이 원수인가','구단 재정 축구'),false,'제목에 축구 흔적이 없으면 뺀다');
  assert.equal(news.isFootball('봉준호 감독 신작 개봉','축구 장면'),false,'영화 감독');
  assert.equal(news.isFootball('첼시, 재정 위기에 선수 매각','프리미어리그 구단'),true,'팀 이름 + 요약이 축구');
  assert.equal(news.isFootball('맨체스터 유나이티드, 3-1 역전승','프리미어리그'),true);
  assert.equal(news.teamInTitle('맨체스터 유나이티드, 3-1 역전승').id,'mu','다른 이름도 같은 팀');
  assert.ok(news.tagsFor('맨체스터 시티, 홀란 멀티골').includes('맨시티'));
  assert.ok(news.tagsFor('아스날 사카 부상').includes('아스널'));
  assert.ok(!news.tagsFor('중국 대표팀, 월드컵 예선 탈락 위기').includes('대표팀'),'다른 나라 대표팀');
  assert.ok(!news.tagsFor('일본 모리야스호, 브라질과 평가전').includes('대표팀'));
  assert.ok(news.tagsFor('홍명보호, 중국 대표팀과 맞대결').includes('대표팀'),'우리 대표팀이 같이 나오면 붙인다');
  assert.ok(news.tagsFor('남미 강호 우루과이 정조준 모레노호').includes('대표팀'),'상대 나라 이름만으로는 빼지 않는다');
  // 같은 날 예보가 여러 번이면 최근 발표
  const rows=[{informCode:'PM10',informData:'2026-09-29',informGrade:'서울 : 나쁨',dataTime:'2026-09-27 17시 발표'},{informCode:'PM10',informData:'2026-09-29',informGrade:'서울 : 보통',dataTime:'2026-09-27 23시 발표'}];
  assert.equal(weather.pickAir(rows,'PM10','2026-09-29','서울'),'보통');
  // 새벽(오늘 발표 전)에는 어제 발표로 내일 경기 미세먼지를 보여준다
  const env=globalThis.__teamkickTestEnv;const saved=env.DATA_GO_KR_KEY;const realFetch=globalThis.fetch;weatherServer.clearWeatherCache();
  const now=Date.parse('2026-09-28T01:30:00+09:00'),g={lat:37.5665,lng:126.978,region:'서울',start:'2026-09-29T02:00:00.000Z'};// 9/29 11시
  const item=(category,fcstValue)=>({category,fcstValue,fcstDate:'20260929',fcstTime:'1100'});
  try{
    env.DATA_GO_KR_KEY='k';
    globalThis.fetch=async(url)=>{const u=new URL(String(url));
      if(u.pathname.includes('ArpltnInforInqireSvc')){const d=u.searchParams.get('searchDate'),code=u.searchParams.get('InformCode');
        return Response.json({response:{header:{resultCode:'00'},body:{items:d==='2026-09-27'?[{informCode:code,informData:'2026-09-29',informGrade:'서울 : 좋음',dataTime:'2026-09-27 23시 발표'}]:[]}}})}
      return Response.json({response:{header:{resultCode:'00'},body:{totalCount:4,items:{item:[item('TMP','19'),item('POP','0'),item('PTY','0'),item('SKY','1')]}}}})};
    const w=await weatherServer.gameWeather(g,now);
    assert.deepEqual(w.air,{pm10:'좋음',pm25:'좋음'},'어제(27일) 23시 발표로 29일 예보');
  }finally{globalThis.fetch=realFetch;weatherServer.clearWeatherCache();if(saved===undefined)delete env.DATA_GO_KR_KEY;else env.DATA_GO_KR_KEY=saved}
});

// --- 1.15 초대 코드 ---
test('초대 코드는 6자리이고, 코드로 팀을 찾으며, 폐기·만료된 코드는 못 쓰고, 1시간 10번까지만 넣을 수 있다',()=>{
  const f=fixture();
  assert.throws(()=>command(f.s,member,{type:'invite',teamId:f.a}),/권한/,'주장만 만든다');
  const {invite,code}=command(f.s,A,{type:'invite',teamId:f.a});
  assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/,'헷갈리는 글자(0·O·1·I) 없이 6자리');
  const found=command(f.s,member,{type:'inviteCode',code:code.toLowerCase().slice(0,3)+'-'+code.slice(3)});
  assert.deepEqual(found,{found:true,invite,teamId:f.a,teamName:'팀 0'},'소문자·하이픈을 넣어도 찾는다');
  assert.deepEqual(command(f.s,member,{type:'inviteCode',code:'ZZZZZZ'===code?'YYYYYY':'ZZZZZZ'}),{found:false});
  assert.throws(()=>command(f.s,member,{type:'inviteCode',code:'AB'}),/6자리/);
  // 폐기하면 못 쓴다
  command(f.s,A,{type:'revokeInvite',teamId:f.a,inviteId:invite});
  assert.equal(command(f.s,C,{type:'inviteCode',code}).found,false,'폐기한 코드');
  // 만료
  const second=command(f.s,A,{type:'invite',teamId:f.a},NOW-8*DAY);
  assert.equal(command(f.s,C,{type:'inviteCode',code:second.code}).found,false,'7일 지난 코드');
  // 마구 넣어보기 막기: 이미 2번 넣은 C 는 8번 더 넣으면(모두 10번) 11번째가 막힌다
  for(let i=0;i<8;i++)command(f.s,C,{type:'inviteCode',code:'WWWWW'+i%10});
  assert.throws(()=>command(f.s,C,{type:'inviteCode',code}),/1시간 뒤/);
  assert.equal(command(f.s,C,{type:'inviteCode',code:'WWWWW2'},NOW+3601e3).found,false,'1시간 지나면 다시 된다');
  // 코드는 주장에게만 보인다
  assert.ok(visibleState(f.s,A.id,f.a).invites.every(x=>x.code));
  assert.equal(visibleState(f.s,member.id).invites.length,0);
});

// --- 1.16 선수 프로필 · 용병 스펙 ---
test('선수 프로필: 세부 포지션·주발·키/몸무게·인스타·활동 지역을 검사해 저장하고, 키·몸무게는 용병 신청받은 팀 주장에게만 보인다',()=>{
  const f=fixture();
  const m=addPlayer(f.s,f.a);
  // 팀이 없어도 프로필은 고칠 수 있다
  command(f.s,C,{type:'setPlayerProfile',main:'cam',sub:'CM',foot:'오른발',height:'178',weight:72,instagram:'@kick.er_1',regions:['서울','경기 남부']});
  const u=f.s.users.find(x=>x.id===C.id).profile;
  assert.deepEqual(u,{main:'CAM',sub:'CM',foot:'오른발',height:178,weight:72,instagram:'kick.er_1',regions:['서울','경기 남부'],birthYear:null,birthMonth:null,birthDay:null,number:null});
  assert.throws(()=>command(f.s,C,{type:'setPlayerProfile',height:300}),/범위/);
  assert.throws(()=>command(f.s,C,{type:'setPlayerProfile',instagram:'bad name!'}),/인스타그램/);
  assert.throws(()=>command(f.s,C,{type:'setPlayerProfile',regions:['서울','인천','대전','부산']}),/3곳/);
  assert.throws(()=>command(f.s,C,{type:'setPlayerProfile',foot:'머리'}),/주발/);
  assert.equal(command(f.s,C,{type:'setPlayerProfile',main:'없는자리'})&&f.s.users.find(x=>x.id===C.id).profile.main,'MF','모르는 포지션은 MF');
  command(f.s,C,{type:'setPlayerProfile',main:'CAM'});
  // 팀원 프로필 수정: 팀 정보(이름·번호)와 계정 프로필을 함께, 팀 포지션은 주 포지션으로
  command(f.s,member,{type:'editProfile',teamId:f.a,name:'선수',number:7,position:'ST',profile:{main:'ST',foot:'왼발',height:170,weight:65}});
  assert.equal(m.position,'ST');assert.equal(f.s.users.find(x=>x.id===member.id).profile.foot,'왼발');
  // 팀원끼리는 키·몸무게를 못 본다
  const mate=visibleState(f.s,A.id,f.a).members.find(x=>x.userId===member.id);
  assert.equal(mate.profile.foot,'왼발');assert.ok(!('height' in mate.profile),'팀원에게 키 안 보임');
  // 용병 신청: B 팀 경기에 C 가 신청 → B 주장은 키까지, B 운영진은 키 없이, 다른 사람은 스펙 없음
  const gameId=command(f.s,B,{type:'createGame',teamId:f.b,start:iso(NOW+2*DAY),end:iso(NOW+2*DAY+7200e3),venue:'축구장',address:'서울',external:'외부'}).gameId;
  command(f.s,B,{type:'openGuests',teamId:f.b,gameId,needed:2});
  command(f.s,C,{type:'applyGuest',teamId:f.b,gameId,name:'C 용병'});
  assert.equal(f.s.guests[0].position,'CAM','포지션을 비우면 프로필 주 포지션');
  const spec=visibleState(f.s,B.id,f.b).guests[0].spec;
  assert.equal(spec.height,178);assert.equal(spec.main,'CAM');assert.equal(spec.played,0);
  const mgr={id:'mgr',name:'운영진'};command(f.s,mgr,{type:'joinTeam',teamId:f.b,name:'운영진',position:'MF',number:3});const mm=f.s.members.find(x=>x.teamId===f.b&&x.userId===mgr.id);command(f.s,B,{type:'approveMember',teamId:f.b,memberId:mm.id});
  command(f.s,B,{type:'setRole',teamId:f.b,memberId:mm.id,role:'manager'});
  const spec2=visibleState(f.s,mgr.id,f.b).guests[0].spec;
  assert.equal(spec2.main,'CAM');assert.ok(!('height' in spec2),'운영진은 키·몸무게 없이');
  assert.equal(visibleState(f.s,A.id,f.a).guests.length,0,'다른 팀은 신청을 못 본다');
});

// --- 1.17 팀 프로필 ---
test('팀 프로필: 운영진만 사진을 올리고(자기 팀 폴더만, 30장), 팀원 모집·회비·창단은 주장이 고치며, 가입 전 사람도 사진·모집을 본다',()=>{
  const f=fixture();const m=addPlayer(f.s,f.a);
  assert.throws(()=>command(f.s,member,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/x.jpg'}),/권한/,'일반 팀원은 못 올림');
  assert.throws(()=>command(f.s,A,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.b+'/x.jpg'}),/이미지/,'다른 팀 폴더');
  command(f.s,A,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/1.jpg',caption:'첫 경기'});
  command(f.s,A,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/2.jpg'});
  assert.equal(f.s.teams.find(t=>t.id===f.a).photos[0].key,'teamphotos/'+f.a+'/2.jpg','새 사진이 맨 앞');
  assert.throws(()=>command(f.s,A,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/2.jpg'}),/이미 올린/);
  for(let i=3;i<=30;i++)command(f.s,A,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/'+i+'.jpg'});
  assert.throws(()=>command(f.s,A,{type:'addTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/31.jpg'}),/30장/);
  command(f.s,A,{type:'removeTeamPhoto',teamId:f.a,key:'teamphotos/'+f.a+'/1.jpg'});
  assert.equal(f.s.teams.find(t=>t.id===f.a).photos.length,29);
  command(f.s,A,{type:'editTeam',teamId:f.a,name:'팀 0',region:'서울',recruiting:true,recruitNote:'GK 구해요',fee:'30000',founded:'2019'});
  assert.throws(()=>command(f.s,A,{type:'editTeam',teamId:f.a,name:'팀 0',region:'서울',founded:'19'}),/창단/);
  assert.throws(()=>command(f.s,member,{type:'editTeam',teamId:f.a,name:'팀 0',region:'서울',recruiting:false}),/권한/,'주장만');
  // 가입 전 사람(C)이 보는 팀 A
  const seen=visibleState(f.s,C.id).teams.find(t=>t.id===f.a);
  assert.equal(seen.recruiting,true);assert.equal(seen.recruitNote,'GK 구해요');assert.equal(seen.fee,30000);assert.equal(seen.founded,'2019');
  assert.equal(seen.photos.length,29);assert.ok(!('by' in seen.photos[0]),'올린 사람은 안 보냄');
  assert.equal(seen.memberCount,2);assert.equal(seen.gameCount,0);
  assert.ok(m);
});

// --- 1.16 채팅 ---
test('채팅방: 팀 채팅은 그 팀 활동 팀원만, 경기 대화는 매칭이 걸린 두 팀 주장·운영진만 들어간다',()=>{
  const f=matchFixture();const m=addPlayer(f.s,f.a);
  const {chatRoom,chatRooms}=modelLib;
  assert.ok(chatRoom(f.s,member.id,'team:'+f.a),'팀원은 팀 채팅');
  assert.equal(chatRoom(f.s,B.id,'team:'+f.a),null,'다른 팀은 못 들어감');
  const room='match:'+f.gameId+':'+f.b;
  assert.ok(chatRoom(f.s,A.id,room),'연 팀 주장');assert.ok(chatRoom(f.s,B.id,room),'상대 팀 주장');
  assert.equal(chatRoom(f.s,member.id,room),null,'일반 팀원은 경기 대화에 못 들어감');
  assert.equal(chatRoom(f.s,C.id,'match:'+f.gameId+':'+f.c),null,'매칭이 없는 팀');
  assert.equal(chatRoom(f.s,A.id,'match:'+f.gameId+':'+f.a),null,'자기 팀과는 방이 없다');
  command(f.s,A,{type:'setRole',teamId:f.a,memberId:m.id,role:'manager'});
  assert.ok(chatRoom(f.s,member.id,room),'운영진이 되면 들어감');
  assert.deepEqual(chatRooms(f.s,member.id).map(x=>x.room).sort(),['team:'+f.a,room].sort());
  // 신청만 한 팀(대기 중)도 방이 열리고, 철회하면 닫힌다
  const g2=game(f.s,f.a,{listing:true,start:NOW+5*DAY});
  command(f.s,C,{type:'applyMatch',teamId:f.c,gameId:g2});
  assert.ok(chatRoom(f.s,C.id,'match:'+g2+':'+f.c));
  command(f.s,C,{type:'withdrawMatch',teamId:f.c,gameId:g2,requestId:f.s.requests.find(r=>r.gameId===g2&&r.teamId===f.c).id});
  assert.equal(chatRoom(f.s,C.id,'match:'+g2+':'+f.c),null,'철회하면 닫힘');
  assert.equal(chatRoom(f.s,A.id,'team:../x'),null,'이상한 방 이름');
});
test('채팅 알림: 방 사람에게만, 보낸 사람 빼고, 읽지 않은 같은 방 알림이 10분 안에 있으면 또 만들지 않는다(내용은 싣지 않는다)',()=>{
  const f=fixture();addPlayer(f.s,f.a);
  const out=command(f.s,A,{type:'chatPing',room:'team:'+f.a});
  assert.equal(out.notified,1);
  const n=f.s.notifications.filter(x=>x.to==='chat:team:'+f.a);
  assert.equal(n.length,1);assert.equal(n[0].userId,member.id);assert.equal(n[0].teamId,f.a);assert.ok(!/비밀|계좌/.test(n[0].body));
  assert.equal(command(f.s,A,{type:'chatPing',room:'team:'+f.a},NOW+60e3).notified,0,'10분 안에는 한 번');
  assert.equal(command(f.s,A,{type:'chatPing',room:'team:'+f.a},NOW+11*60e3).notified,1,'10분 지나면 다시');
  assert.throws(()=>command(f.s,B,{type:'chatPing',room:'team:'+f.a}),/들어갈 수 없어요/);
  // 신고는 운영자에게
  command(f.s,member,{type:'chatReported',room:'team:'+f.a,excerpt:'나쁜 말'});
  assert.ok(f.s.notifications.some(x=>x.userId==='owner'&&x.title==='채팅 신고'&&x.body.includes('나쁜 말')));
});
test('채팅 저장: 보내기·이어 읽기·안 읽은 개수·내 것만 지우기·신고·도배 막기·보관 기간·탈퇴',async()=>{
  localDatabase();
  const t0=Date.parse('2026-09-28T12:00:00Z');
  const a=await chatServer.sendMessage('team:x','u1','철수','안녕',t0);
  await chatServer.sendMessage('team:x','u2','영희','반가워',t0+1000);
  await assert.rejects(()=>chatServer.sendMessage('team:x','u1','철수','   ',t0),/보낼 내용/);
  await assert.rejects(()=>chatServer.sendMessage('team:x','u1','철수','가'.repeat(1001),t0),/1,000자/);
  const all=await chatServer.listMessages('team:x');assert.deepEqual(all.map(x=>x.body),['안녕','반가워']);
  assert.deepEqual((await chatServer.listMessages('team:x',a.at)).map(x=>x.body),['반가워'],'이어 읽기');
  assert.equal((await chatServer.roomSummaries('u1',['team:x']))['team:x'].unread,1,'내가 보낸 것은 빼고');
  await chatServer.markRead('u1','team:x',all[1].at);
  assert.equal((await chatServer.roomSummaries('u1',['team:x']))['team:x'].unread,0);
  await assert.rejects(()=>chatServer.deleteMessage(all[1].id,'u1'),/내가 보낸/);
  await chatServer.deleteMessage(a.id,'u1');
  const after=await chatServer.listMessages('team:x');assert.equal(after[0].deleted,1);assert.equal(after[0].body,'');
  await chatServer.reportMessage(all[1],'u1','욕설',t0);await chatServer.reportMessage(all[1],'u1','욕설',t0);
  // 도배: 1분에 20개
  for(let i=0;i<19;i++)await chatServer.sendMessage('team:y','u3','민수','m'+i,t0+i);
  await chatServer.sendMessage('team:y','u3','민수','마지막',t0+100);
  await assert.rejects(()=>chatServer.sendMessage('team:y','u3','민수','넘침',t0+200),/너무 빨리/);
  // 보관 기간: 경기 대화 60일, 팀 채팅 1년
  await chatServer.sendMessage('match:g:t','u4','경기','계좌',t0);
  await chatServer.cleanup(t0+61*864e5);
  assert.equal((await chatServer.listMessages('match:g:t')).length,0,'경기 대화 60일 뒤 삭제');
  assert.equal((await chatServer.listMessages('team:x')).length,2,'팀 채팅은 남음');
  await chatServer.cleanup(t0+366*864e5);
  assert.equal((await chatServer.listMessages('team:x')).length,0,'팀 채팅 1년 뒤 삭제');
  await chatServer.sendMessage('team:z','gone','떠날 사람','안녕',t0+367*864e5);
  await chatServer.forgetChat('gone');
  assert.equal((await chatServer.listMessages('team:z')).length,0,'탈퇴하면 삭제');
});

test('경기 3시간 전 알림: 3시간 안에 시작하는 경기만, 팀마다 한 번, 불참이라고 한 사람은 빼고 승인된 용병은 넣는다',()=>{
  const {s,a}=fixture(),D={id:'d',name:'D 선수'},H=3600e3;
  addPlayer(s,a);addPlayer(s,a,D);
  const cancelled=game(s,a,{start:NOW+H});command(s,A,{type:'cancelGame',teamId:a,gameId:cancelled,reason:'우천 취소'},NOW-DAY);
  const soon=game(s,a,{start:NOW+2*H});game(s,a,{start:NOW+5*H});
  command(s,D,{type:'vote',teamId:a,gameId:soon,value:'no'},NOW-DAY);
  command(s,A,{type:'openGuests',teamId:a,gameId:soon,needed:2},NOW-DAY);
  const guestId=command(s,C,{type:'applyGuest',teamId:a,gameId:soon,name:'C 용병',position:'FW',number:10},NOW-DAY).guestId;
  command(s,A,{type:'approveGuest',teamId:a,gameId:soon,guestId},NOW-DAY);
  const before=s.notifications.length;
  assert.equal(modelLib.gameReminders(s,NOW).sides,1,'3시간 안의 경기 하나만');
  const made=s.notifications.slice(before);
  assert.deepEqual(made.map(x=>x.userId).sort(),['a','c','player'],'불참(D)은 빼고 용병(C)은 넣는다');
  for(const n of made){assert.match(n.title,/^오늘 \d\d:\d\d (용병 )?경기$/);assert.match(n.body,/외부 FC/);assert.match(n.body,/축구장/)}
  const guest=made.find(x=>x.userId==='c');assert.equal(guest.teamId,undefined,'용병 알림은 팀 없이(용병 알림함에 보이게)');
  assert.ok(visibleState(s,'c').notifications.some(x=>x.id===guest.id),'용병 본인 알림함에 보인다');
  assert.ok(made.filter(x=>x.userId!=='c').every(x=>x.gameId===soon&&x.to==='schedule'));
  assert.equal(modelLib.gameReminders(s,NOW+10*60e3).sides,0,'두 번 보내지 않는다');
  assert.equal(modelLib.gameReminders(s,NOW+3*H).sides,1,'나중 경기는 3시간 안에 들어왔을 때');
  assert.ok(!s.notifications.some(x=>x.gameId===cancelled&&/^오늘/.test(x.title)),'취소된 경기는 보내지 않는다');
  // 예약 실행이 멈췄다가 경기 시작 뒤에 돌아도 지난 경기 알림은 보내지 않는다
  const {s:s2,a:a2}=fixture();game(s2,a2,{start:NOW+H});
  assert.equal(modelLib.gameReminders(s2,NOW+2*H).sides,0);
});

test('예약 실행(/api/cron): 비밀값이 맞을 때만, 알림은 한 번만, 응답에는 숫자만',async()=>{
  const db=localDatabase();const {s,a}=fixture();addPlayer(s,a);game(s,a,{start:Date.now()+2*3600e3});
  await repository.commit(blank(),s,0);
  const call=(auth)=>cronApi.GET(new Request('https://teamkick.test/api/cron',{headers:auth?{authorization:auth}:{}}));
  const secret='test-cron-secret-0123456789';
  delete globalThis.__teamkickTestEnv.CRON_SECRET;
  assert.equal((await call('Bearer '+secret)).status,503,'비밀값이 없으면 돌지 않는다');
  globalThis.__teamkickTestEnv.CRON_SECRET='short';
  assert.equal((await call('Bearer short')).status,503,'16자보다 짧은 비밀값은 받지 않는다');
  globalThis.__teamkickTestEnv.CRON_SECRET=secret;
  assert.equal((await call()).status,401);
  assert.equal((await call('Bearer wrong-secret-0123456789')).status,401);
  globalThis.__teamkickTestWoken=[];
  const first=await call('Bearer '+secret);assert.equal(first.status,200);
  const body=await first.json();assert.equal(body.reminded,1);assert.equal(body.people,2);
  assert.deepEqual(Object.keys(body).sort(),['at','birthdays','failed','ok','people','purged','reminded','restored','sent','weather'],'누구에게 보냈는지는 담지 않는다(숫자만)');
  assert.deepEqual([...globalThis.__teamkickTestWoken].sort(),['a','player'],'저장 뒤 기기를 깨운다');
  // 1.25 알림은 받는 사람별 표(user_notifications)에 저장된다.
  assert.equal(db.prepare("SELECT body FROM user_notifications").all().map(r=>JSON.parse(r.body)).filter(x=>/^오늘/.test(x.title)).length,2,'DB에 저장된다');
  const again=await (await call('Bearer '+secret)).json();assert.equal(again.reminded,0,'다음 실행에서 다시 보내지 않는다');
  delete globalThis.__teamkickTestEnv.CRON_SECRET;
});

test('1.17 경기 정보 고치기: 시간·구장이 그대로면 참여 투표를 지우지 않는다(참여 인원 0명 제보)',()=>{
  const {s,a,b}=fixture(),gameId=game(s,a,{start:NOW+3*DAY});const g=s.games.find(x=>x.id===gameId);
  command(s,A,{type:'vote',teamId:a,gameId,value:'yes'});
  const same={type:'changeGame',teamId:a,gameId,start:g.start,end:g.end,venue:g.venue,address:g.address};
  command(s,A,{...same,cost:50000,opponentCost:25000});
  assert.equal(Object.keys(sideOf(s,gameId,a).votes).length,1,'구장비만 바꾸면 투표 유지');
  command(s,A,{...same,start:iso(NOW+4*DAY),end:iso(NOW+4*DAY+7200e3)});
  assert.deepEqual(sideOf(s,gameId,a).votes,{},'시간이 바뀌면 다시 투표');
  // 매칭된 경기: 상대가 수락한 제안도 같은 규칙
  const m=matchFixture(),mg=m.s.games[0];command(m.s,A,{type:'vote',teamId:m.a,gameId:m.gameId,value:'yes'});
  command(m.s,A,{type:'changeGame',teamId:m.a,gameId:m.gameId,start:mg.start,end:mg.end,venue:mg.venue,address:mg.address,cost:1000});
  command(m.s,B,{type:'confirmChange',teamId:m.b,gameId:m.gameId,proposalId:mg.change.proposalId});
  assert.equal(Object.keys(sideOf(m.s,m.gameId,m.a).votes).length,1);
  assert.ok(m.s.notifications.some(x=>x.title==='경기 정보 변경'));
});

test('1.17 1:1 문의: 운영자에게 알림이 가고 누르면 문의 창이 열린다',()=>{
  const {s}=fixture();command(s,member,{type:'askSupport',message:'가입이 안 돼요'});
  const n=s.notifications.find(x=>x.userId==='owner'&&x.title==='새 1:1 문의');
  assert.ok(n);assert.equal(n.to,'modal:support');assert.match(n.body,/가입이 안 돼요/);
  const before=s.notifications.length;command(s,owner,{type:'askSupport',message:'운영자 본인 문의'});
  assert.equal(s.notifications.length,before,'운영자 본인 문의는 알림 없음');
});

test('1.17 팀 사진 글: 운영진만 쓰고 300자까지',()=>{
  const {s,a}=fixture();const key='teamphotos/'+a+'/x.webp';
  command(s,A,{type:'addTeamPhoto',teamId:a,key});
  command(s,A,{type:'captionTeamPhoto',teamId:a,key,caption:'첫 우승!'});
  assert.equal(s.teams.find(x=>x.id===a).photos[0].caption,'첫 우승!');
  addPlayer(s,a);
  assert.throws(()=>command(s,member,{type:'captionTeamPhoto',teamId:a,key,caption:'x'}),/권한|운영진|주장/);
  assert.throws(()=>command(s,A,{type:'captionTeamPhoto',teamId:a,key,caption:'가'.repeat(301)}),/길이/);
});

test('1.17 매칭 신청은 경기 대화방으로: 주장·운영진 알림은 방으로, 방 안에 신청 카드와 수락 권한, 목록에서 숨기기',()=>{
  const f=fixture(),mem=addPlayer(f.s,f.a);const gameId=game(f.s,f.a,{listing:true,start:NOW+3*DAY});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId,message:'토요일 괜찮아요?'});
  const room='match:'+gameId+':'+f.b;
  const cap=f.s.notifications.find(x=>x.userId==='a'&&x.title==='새 매칭 신청');
  assert.equal(cap.to,'chat:'+room,'주장은 누르면 대화방');assert.match(cap.body,/토요일 괜찮아요/);
  const pl=f.s.notifications.find(x=>x.userId==='player'&&x.title==='새 매칭 신청');
  assert.equal(pl.to,'matching:received','일반 팀원은 매칭 화면(대화방에 못 들어감)');assert.doesNotMatch(pl.body,/토요일/,'신청 메시지는 운영진에게만');
  const r=modelLib.chatRoom(f.s,'a',room);
  assert.equal(r.request.message,'토요일 괜찮아요?');assert.equal(r.canDecide,true);assert.equal(r.otherTeamId,f.b);assert.equal(r.homeTeamId,f.a);
  const rb=modelLib.chatRoom(f.s,'b',room);assert.equal(rb.canDecide,false,'신청한 팀은 수락 못 함');assert.equal(rb.otherTeamId,f.a);
  const listed=modelLib.chatRooms(f.s,'a').find(x=>x.room===room);assert.equal(listed.request.pending,true);
  command(f.s,A,{type:'acceptMatch',teamId:f.a,gameId,requestId:r.request.id});
  assert.equal(modelLib.chatRoom(f.s,'a',room).canDecide,false);assert.ok(modelLib.chatRoom(f.s,'b',room),'확정 뒤에도 방 유지');
  command(f.s,A,{type:'hideChat',room});
  assert.ok(modelLib.chatRooms(f.s,'a').find(x=>x.room===room).hiddenAt,'숨긴 시각이 붙는다');
  assert.throws(()=>command(f.s,member,{type:'hideChat',room}),/들어갈 수 없어요/);
  command(f.s,A,{type:'chatPing',room});
  assert.equal(modelLib.chatRooms(f.s,'a').find(x=>x.room===room).hiddenAt,'','내가 다시 보내면 다시 보인다');
  void mem;
});

test('1.17 채팅 방 확인은 필요한 줄만 읽어도 전체와 같은 답을 낸다',async()=>{
  localDatabase();const f=matchFixture();addPlayer(f.s,f.a);await repository.commit(blank(),f.s,0);
  for(const [user,room] of [['a','team:'+f.a],['player','team:'+f.a],['b','team:'+f.a],['a','match:'+f.gameId+':'+f.b],['b','match:'+f.gameId+':'+f.b],['player','match:'+f.gameId+':'+f.b],['c','match:'+f.gameId+':'+f.c]]){
    const part=await storeSome.loadRoomState(room);
    const x=modelLib.chatRoom(part,user,room),y=modelLib.chatRoom(f.s,user,room);
    assert.equal(!!x,!!y,user+' '+room);if(x)assert.deepEqual(x.members.sort(),y.members.sort());
  }
});

test('1.17 알림 종류별 설정: 끈 종류와 밤 시간은 폰으로 보내지 않고 알림함에는 남긴다',()=>{
  const {s,a}=fixture();addPlayer(s,a);
  command(s,member,{type:'setNotifyPrefs',off:['notice','nope'],quiet:true});
  assert.deepEqual(s.users.find(x=>x.id==='player').notify,{off:['notice'],quiet:true},'모르는 종류는 버린다');
  const note={userId:'player',title:'새 팀 공지'},game={userId:'player',title:'새 경기 일정'},reply={userId:'player',title:'문의에 답변이 등록되었어요'};
  const noon=Date.parse('2026-09-29T03:00:00Z'),night=Date.parse('2026-09-29T14:00:00Z'); // 한국 12시 / 23시
  assert.deepEqual(modelLib.pushTargets(s,[note],noon),[],'끈 종류');
  assert.deepEqual(modelLib.pushTargets(s,[game],noon),['player']);
  assert.deepEqual(modelLib.pushTargets(s,[game],night),[],'밤에는 보내지 않음');
  assert.equal(modelLib.notifyKind(reply),'','문의 답변은 종류 없음(늘 보냄)');
  assert.equal(modelLib.notifyKind({title:'오늘 19:00 경기'}),'soon');
  assert.equal(modelLib.notifyKind({title:'팀 채팅'}),'chat');
  assert.deepEqual(visibleState(s,'player').myNotify,{off:['notice'],quiet:true});
});

test('1.17 용병 모집: 포지션별 인원의 합이 모집 인원, 참가비·최소 출전 보장, 남은 포지션',()=>{
  const {s,a,gameId}=guestFixture();
  command(s,A,{type:'openGuests',teamId:a,gameId,positions:{FW:1,DF:2,XX:3},fee:10000,minPlay:'2쿼터 이상'});
  const z=sideOf(s,gameId,a);assert.equal(z.guestNeeded,3);assert.deepEqual(z.guestPositions,{FW:1,DF:2});
  assert.throws(()=>command(s,A,{type:'openGuests',teamId:a,gameId,needed:2,minPlay:'아무거나'}),/최소 출전 보장/);
  const gid=command(s,C,{type:'applyGuest',teamId:a,gameId,name:'C',position:'CB',number:4}).guestId;
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:gid});
  const l=visibleState(s,'b').guestListings.find(x=>x.gameId===gameId);
  assert.equal(l.fee,10000);assert.equal(l.minPlay,'2쿼터 이상');assert.deepEqual(l.positionsLeft,{FW:1,DF:1},'CB 는 DF 자리를 채운다');
});

test('1.17 다크 모드 CSS 가 globals.css 와 맞다(글로벌 CSS 를 고치면 scripts/dark-css.mjs 를 다시 돌린다)',async()=>{
  const {execFileSync}=await import('node:child_process');
  const out=execFileSync(process.execPath,['scripts/dark-css.mjs','--check'],{encoding:'utf8'});
  assert.match(out,/dark\.css ok/);
});

test('1.18 라인업: 쿼터 수·포메이션·자리, 우리 팀 선수·확정 용병·이름만, 한 쿼터 중복 금지, 운영진만',()=>{
  const {s,a,gameId}=guestFixture();const m=addPlayer(s,a);
  const gid=command(s,C,{type:'applyGuest',teamId:a,gameId,name:'C 용병',position:'ST',number:9}).guestId;
  command(s,A,{type:'approveGuest',teamId:a,gameId,guestId:gid});
  command(s,A,{type:'setQuarters',teamId:a,gameId,quarters:3});
  command(s,A,{type:'setLineup',teamId:a,gameId,quarter:2,formation:'4-3-3',slots:{ST:{guestId:gid},CM:{memberId:m.id},GK:{name:'박재연',number:1},XX:{name:'무시'}}});
  const z=sideOf(s,gameId,a);assert.equal(z.quarters,3);assert.equal(z.lineups[0],null);
  assert.deepEqual(Object.keys(z.lineups[1].slots).sort(),['CM','GK','ST'],'없는 자리는 버린다');
  assert.equal(z.lineups[1].slots.ST.name,'C 용병');assert.equal(z.lineups[1].slots.CM.name,'선수');
  assert.throws(()=>command(s,A,{type:'setLineup',teamId:a,gameId,quarter:1,formation:'4-3-3',slots:{ST:{memberId:m.id},CM:{memberId:m.id}}}),/두 번/);
  assert.throws(()=>command(s,A,{type:'setLineup',teamId:a,gameId,quarter:4,formation:'4-3-3',slots:{}}),/숫자 범위/,'쿼터 수 밖');
  assert.throws(()=>command(s,A,{type:'setLineup',teamId:a,gameId,quarter:1,formation:'2-2-2',slots:{}}),/포메이션/);
  assert.throws(()=>command(s,member,{type:'setLineup',teamId:a,gameId,quarter:1,formation:'4-4-2',slots:{}}),/권한|운영진|주장/);
  command(s,A,{type:'setQuarters',teamId:a,gameId,quarters:1});assert.equal(sideOf(s,gameId,a).lineups.length,1,'줄이면 뒤 쿼터는 지운다');
});

test('1.18 생일: 프로필 저장·팀원에게는 월·일만, 아침 9시 이후 한 해 한 번 알림',()=>{
  const {s,a}=fixture();addPlayer(s,a);
  const nine=Date.parse('2026-10-05T01:00:00Z'); // 한국 10월 5일 10시
  command(s,member,{type:'setPlayerProfile',birthYear:1996,birthMonth:10,birthDay:5,number:7});
  assert.throws(()=>command(s,member,{type:'setPlayerProfile',birthMonth:2,birthDay:31}),/없는 날짜/);
  const view=visibleState(s,'a').members.find(x=>x.userId==='player').profile;
  assert.equal(view.birthday,'10월 5일');assert.equal(view.birthYear,undefined,'태어난 해는 팀원에게 안 보임');assert.equal(view.number,7);
  assert.equal(modelLib.birthdayNotices(s,Date.parse('2026-10-04T20:00:00Z')).people,0,'한국 새벽 5시는 아직');
  assert.equal(modelLib.birthdayNotices(s,nine).people,1);
  assert.ok(s.notifications.some(x=>x.userId==='a'&&x.title==='오늘은 선수님 생일이에요'));
  assert.ok(!s.notifications.some(x=>x.userId==='player'&&/생일/.test(x.title)),'본인에게는 안 감');
  assert.equal(modelLib.birthdayNotices(s,nine+3600e3).people,0,'한 해 한 번');
  assert.equal(modelLib.notifyKind({title:'오늘은 선수님 생일이에요'}),'birthday');
});

test('1.18 영입 소식: 가입 승인 때 HERE WE GO 공지와 팀원 알림(끌 수 있음)',()=>{
  const {s,a}=fixture();const m=addPlayer(s,a);
  const n=s.notices.find(x=>x.kind==='transfer'&&x.memberId===m.id);
  assert.ok(n);assert.equal(n.title,'HERE WE GO!');assert.match(n.body,/^선수 선수가 .+에 합류했어요/);
  assert.ok(s.notifications.some(x=>x.userId==='a'&&/영입 소식$/.test(x.title)));
  assert.ok(!s.notifications.some(x=>x.userId==='player'&&/영입 소식$/.test(x.title)),'본인에게는 안 감');
  assert.equal(modelLib.notifyKind({title:'영입 소식 · 선수 합류'}),'team');
  const D={id:'d',name:'D'};command(s,D,{type:'joinTeam',teamId:a,name:'D',position:'MF',number:5});
  const md=s.members.find(x=>x.userId==='d');command(s,A,{type:'approveMember',teamId:a,memberId:md.id,announce:false});
  assert.ok(!s.notices.some(x=>x.memberId===md.id),'announce:false 면 공지 없음');
});

test('1.18 다국어 사전: 모든 줄이 한국어+4개 언어, 비어 있는 칸 없음, 주요 화면 글자 포함',async()=>{
  const lines=[];for(const n of ['d1','d2','d3','d4','d5','d6'])lines.push(...(await import(path.join(runtime,'i18n-'+n+'.mjs'))).default.split('\n').filter(Boolean));
  const bad=lines.filter(l=>{const p=l.split('\t');return p.length!==5||p.some(x=>!x.trim())});
  assert.deepEqual(bad,[],'칸이 모자란 줄');
  const ko=new Set(lines.map(l=>l.split('\t')[0]));
  for(const must of ['홈','일정','매칭','기록','팀 채팅','모집 중','모집 완료','받은 신청','매칭 수락','거절','라인업','알림 설정','화면 모드','공유하기','팀 성향 분석','마이 케미','관심 구장','용병 가능 선수','개인 기록 입력','상대팀이 보낸 점수가 맞나요?'])assert.ok(ko.has(must),must+' 번역 없음');
  assert.ok(lines.length>=1100,'사전 크기 '+lines.length);
});

// --- 1.19 용병 대화 ---
test('1.19 용병 대화: 모집 팀 주장·운영진과 신청자만, 거절되면 닫힌다',()=>{
  const {s,a}=fixture();const m=addPlayer(s,a);
  const {chatRoom,chatRooms}=modelLib;
  const gameId=game(s,a,{start:NOW+3*DAY});
  command(s,A,{type:'openGuests',teamId:a,gameId,needed:2});
  const guestId=applyGuest(s,a,gameId,C);
  const room='guest:'+gameId+':'+guestId;
  assert.ok(chatRoom(s,A.id,room),'모집 팀 주장');
  assert.ok(chatRoom(s,C.id,room),'신청자');
  assert.equal(chatRoom(s,member.id,room),null,'일반 팀원은 못 들어감');
  assert.equal(chatRoom(s,B.id,room),null,'관계없는 사람');
  assert.equal(chatRoom(s,A.id,'guest:'+gameId+':nope'),null,'없는 신청');
  assert.ok(chatRooms(s,C.id).some(x=>x.room===room),'신청자 목록에 보임');
  assert.ok(chatRooms(s,A.id).some(x=>x.room===room),'주장 목록에 보임');
  assert.ok(!chatRooms(s,member.id).some(x=>x.room===room));
  command(s,A,{type:'setRole',teamId:a,memberId:m.id,role:'manager'});
  assert.ok(chatRoom(s,member.id,room),'운영진이 되면 들어감');
  command(s,A,{type:'rejectGuest',teamId:a,gameId,guestId});
  assert.equal(chatRoom(s,C.id,room),null,'거절되면 닫힘');
});

test('1.19 저장소 재사용: 번호가 같으면 기억한 상태를 쓰되, 복사본이라 고쳐도 새지 않고, 커밋·직접 삭제를 놓치지 않는다',async()=>{
  const db=localDatabase();const f=fixture();
  let {state,version}=await repository.load();
  await repository.commit(state,f.s,version);
  const a=await repository.load();
  assert.equal(a.state.teams.length,3);
  a.state.teams.length=0; // 부르는 쪽이 고쳐도
  const b=await repository.load();
  assert.equal(b.state.teams.length,3,'기억한 상태는 그대로');
  assert.equal(b.version,a.version);
  // 커밋하면 새 번호의 상태가 바로 보인다
  const next=structuredClone(b.state);next.teams[0].name='바뀐 이름';
  await repository.commit(b.state,next,b.version);
  const c=await repository.load();
  assert.equal(c.version,b.version+1);assert.equal(c.state.teams[0].name,'바뀐 이름');
  // 다른 서버(기억 없음)가 커밋한 것처럼 번호만 올라가도 다시 읽는다
  db.exec("UPDATE entities SET body=json_set(body,'$.name','밖에서 바꿈') WHERE kind='teams' AND id='teams:"+c.state.teams[0].id+"'");
  db.exec('UPDATE state_revision SET version=version+1 WHERE id=1');
  const d=await repository.load();
  assert.equal(d.state.teams[0].name,'밖에서 바꿈');
  // 번호를 거치지 않은 직접 삭제도 행 개수로 알아챈다
  db.exec('DELETE FROM entities');
  assert.equal((await repository.load()).state.teams.length,0);
});

test('1.19 회비 장부: 운영진만 금액·납부를 고치고, 일반 팀원은 자기 것과 인원 수만 본다',()=>{
  const {s,a}=fixture();const m=addPlayer(s,a);
  const D={id:'d',name:'D'};command(s,D,{type:'joinTeam',teamId:a,name:'D',position:'MF',number:5});
  const md=s.members.find(x=>x.userId==='d');command(s,A,{type:'approveMember',teamId:a,memberId:md.id,announce:false});
  command(s,A,{type:'setDues',teamId:a,amount:30000,note:'매달 5일까지'});
  assert.equal(s.teams.find(t=>t.id===a).dues.amount,30000);
  assert.throws(()=>command(s,member,{type:'setDues',teamId:a,amount:1}),/권한|운영진|주장/);
  assert.throws(()=>command(s,member,{type:'markDues',teamId:a,month:'2026-10',memberId:m.id}),/권한|운영진|주장/);
  assert.throws(()=>command(s,A,{type:'markDues',teamId:a,month:'2026-13',memberId:m.id}),/달/);
  command(s,A,{type:'markDues',teamId:a,month:'2026-10',memberId:m.id});
  command(s,A,{type:'markDues',teamId:a,month:'2026-10',memberId:md.id});
  const capView=visibleState(s,A.id,a).teams.find(t=>t.id===a);
  assert.equal(Object.keys(capView.duesPaid['2026-10']).length,2,'주장은 전부');
  const memView=visibleState(s,member.id,a).teams.find(t=>t.id===a);
  assert.deepEqual(Object.keys(memView.duesPaid['2026-10']),[m.id],'팀원은 자기 것만');
  assert.equal(memView.duesCount['2026-10'],2,'몇 명 냈는지는 보임');
  command(s,A,{type:'markDues',teamId:a,month:'2026-10',memberId:m.id,paid:false});
  assert.ok(!s.teams.find(t=>t.id===a).duesPaid['2026-10'][m.id],'취소');
  // 다른 팀 사람에게는 장부가 안 간다
  const other=visibleState(s,B.id).teams.find(t=>t.id===a);
  assert.ok(!('duesPaid' in other)&&!('dues' in other));
});

test('1.19 팀 공유 이미지 색: 운영진만, 색 형식 검사',()=>{
  const {s,a}=fixture();addPlayer(s,a);
  command(s,A,{type:'setKit',teamId:a,bg:'#B3121B',accent:'#ffffff',shirt:'#b3121b',stripe:''});
  assert.deepEqual({...s.teams.find(t=>t.id===a).kit,at:undefined},{bg:'#b3121b',accent:'#ffffff',shirt:'#b3121b',stripe:'',at:undefined});
  assert.throws(()=>command(s,A,{type:'setKit',teamId:a,bg:'red',accent:'#fff',shirt:'#000000'}),/색/);
  assert.throws(()=>command(s,member,{type:'setKit',teamId:a,bg:'#000000',accent:'#ffffff',shirt:'#000000'}),/권한|운영진|주장/);
});

test('1.20 회비 받을 곳·"냈어요" 알림: 형식 검사, 운영진 알림, 확인하면 알림 표시가 지워지고, 팀원은 자기 것만 본다',()=>{
  const {s,a}=fixture();const m=addPlayer(s,a);
  const D={id:'d',name:'D'};command(s,D,{type:'joinTeam',teamId:a,name:'D',position:'MF',number:5});
  const md=s.members.find(x=>x.userId==='d');command(s,A,{type:'approveMember',teamId:a,memberId:md.id,announce:false});
  assert.throws(()=>command(s,A,{type:'setDues',teamId:a,amount:30000,kakaoLink:'https://evil.example/x'}),/카카오페이/);
  assert.throws(()=>command(s,A,{type:'setDues',teamId:a,amount:30000,tossId:'한글아이디'}),/토스/);
  command(s,A,{type:'setDues',teamId:a,amount:30000,bank:'카카오뱅크',accountNo:'3333-01-1234567',holder:'김총무',tossId:'teamkick_fc',kakaoLink:'https://qr.kakaopay.com/Ej8abc123'});
  const d=s.teams.find(t=>t.id===a).dues;assert.equal(d.accountNo,'3333-01-1234567');assert.equal(d.tossId,'teamkick_fc');
  command(s,member,{type:'reportDues',teamId:a,month:'2026-10'},NOW);
  assert.ok(s.notifications.some(n=>n.userId==='a'&&n.title==='회비 납부 알림'),'주장에게 알림');
  assert.throws(()=>command(s,member,{type:'reportDues',teamId:a,month:'2026-10'},NOW+60e3),/방금/);
  command(s,D,{type:'reportDues',teamId:a,month:'2026-10'},NOW);
  const mv=visibleState(s,member.id,a).teams.find(t=>t.id===a);
  assert.deepEqual(Object.keys(mv.duesReported['2026-10']),[m.id],'팀원은 자기 알림만');
  assert.equal(mv.dues.accountNo,'3333-01-1234567','팀원은 계좌를 본다');
  command(s,A,{type:'markDues',teamId:a,month:'2026-10',memberId:m.id});
  assert.ok(!s.teams.find(t=>t.id===a).duesReported['2026-10'][m.id],'확인하면 알림 표시 지움');
  assert.throws(()=>command(s,member,{type:'reportDues',teamId:a,month:'2026-10'},NOW+2*3600e3),/이미 납부/);
  const other=visibleState(s,B.id).teams.find(t=>t.id===a);assert.ok(!('dues' in other),'다른 팀은 계좌를 못 본다');
});

test('1.20 전국·지역 순위의 골·도움은 팀킥 매칭으로 잡히고 두 팀이 점수를 확인한 경기만 센다',()=>{
  const f=matchFixture();const p=addPlayer(f.s,f.a,{id:'rk',name:'랭커'});
  command(f.s,{id:'rk',name:'랭커'},{type:'setRankPublic',on:true});
  const g=f.s.games.find(x=>x.id===f.gameId);
  // 매칭 경기: 기록을 넣고 상대가 점수를 확인해야 센다
  const later=Date.parse(g.end)+3600e3;
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:f.gameId},later);
  const z=sideOf(f.s,f.gameId,f.a);
  command(f.s,A,{type:'attendance',teamId:f.a,gameId:f.gameId,values:Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,true]))},later);
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[p.id]:{goals:2,assists:1}},ownGoals:0,unknownGoals:0,opponent:1},later);
  const year=()=>nationalRanking(f.s,'x',later).year;
  assert.equal(year().goals.length,0,'상대 확인 전에는 안 센다');
  const prop=g.resultProposal;command(f.s,B,{type:'confirmResult',teamId:f.b,gameId:f.gameId,revision:prop.revision,agree:true},later);
  assert.deepEqual(year().goals.map(r=>[r.name,r.value]),[['랭커',2]],'확인 뒤에 센다');
  assert.equal(year().assists[0].value,1);
  // 외부 팀 경기 골은 안 센다
  const ext=game(f.s,f.a,{start:NOW-5*DAY});const eg=f.s.games.find(x=>x.id===ext);
  assert.ok(!eg.away);
});

test('1.20 랭킹 프로필 카드: 따로 켠 사람만 포지션·인스타가 보이고, 랭킹에서 빠지면 같이 꺼진다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,{id:'p1',name:'선수1'},{type:'setPlayerProfile',main:'ST',foot:'왼발',instagram:'p1.goal',regions:['서울']});
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'setProfilePublic',on:true}),/먼저/);
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  let row=visibleState(f.s,'stranger').national.year.attend[0];
  assert.equal(row.card,null,'랭킹만 켜면 카드 없음');
  command(f.s,{id:'p1',name:'선수1'},{type:'setProfilePublic',on:true});
  row=visibleState(f.s,'stranger').national.year.attend[0];
  assert.deepEqual([row.card.main,row.card.foot,row.card.instagram],['ST','왼발','p1.goal']);
  assert.ok(!('height' in row.card)&&!('birthday' in row.card),'키·생일은 안 간다');
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:false});
  assert.equal(f.s.users.find(u=>u.id==='p1').profilePublic,false);
});

test('1.20 쿼터 자동 분배: 참여 인원이 고르게 뛰고, 골키퍼는 GK 자리, 포지션 맞는 자리에 들어간다',async()=>{
  const F=await import(path.join(runtime,'formations.mjs'));
  const pos=['GK','LB','CB','CB','RB','CM','CM','LM','RM','ST','ST','CDM','LW','RW','CB'];
  const ps=pos.map((p,i)=>({id:'m'+i,position:p,group:p==='GK'?'GK':/B$/.test(p)?'DF':/ST|W$/.test(p)?'FW':'MF',number:i+1}));
  const plan=F.splitQuarters('4-4-2',ps,4);
  assert.equal(plan.length,4);
  const n=new Map();for(const q of plan){assert.equal(Object.keys(q).length,11);assert.equal(q.GK.id,'m0');for(const p of Object.values(q))n.set(p.id,(n.get(p.id)??0)+1)}
  // 골키퍼(혼자)는 4쿼터, 필드 14명은 40자리를 나눠 2~3쿼터씩
  const field=[...n.entries()].filter(([id])=>id!=='m0').map(([,c])=>c);
  assert.equal(field.length,14);assert.ok(Math.max(...field)-Math.min(...field)<=1,'필드 선수 차이는 1쿼터 이내');
  assert.equal(field.reduce((a,b)=>a+b,0),40);
  const q1=plan[0];assert.equal(q1.LB.position,'LB');assert.equal(q1.RB.position,'RB');
  // 인원이 자리보다 적으면 전원 매 쿼터
  const few=F.splitQuarters('4-4-2',ps.slice(0,8),3);for(const q of few)assert.equal(Object.keys(q).length,8);
  // 같은 입력이면 같은 결과
  assert.deepEqual(F.splitQuarters('4-4-2',ps,4).map(q=>Object.keys(q).map(k=>k+q[k].id).join()),plan.map(q=>Object.keys(q).map(k=>k+q[k].id).join()));
});

test('1.21 회비 미납 알림: 운영진만, 미납자에게만, 계좌가 담기고, 하루 한 번, 팀원은 누가 알림 받았는지 모른다',()=>{
  const {s,a}=fixture();const m=addPlayer(s,a);
  const D={id:'d',name:'D'};command(s,D,{type:'joinTeam',teamId:a,name:'D',position:'MF',number:5});
  const md=s.members.find(x=>x.userId==='d');command(s,A,{type:'approveMember',teamId:a,memberId:md.id,announce:false});
  command(s,A,{type:'setDues',teamId:a,amount:30000,bank:'카카오뱅크',accountNo:'3333-01-1234567',holder:'김총무'});
  command(s,A,{type:'markDues',teamId:a,month:'2026-10',memberId:md.id});
  assert.throws(()=>command(s,member,{type:'remindDues',teamId:a,month:'2026-10'},NOW),/권한|운영진|주장/);
  const before=s.notifications.length;
  const out=command(s,A,{type:'remindDues',teamId:a,month:'2026-10'},NOW);
  const sent=s.notifications.slice(before);
  assert.ok(sent.some(n=>n.userId===member.id),'미납 팀원에게 감');
  assert.ok(!sent.some(n=>n.userId==='d'),'낸 사람에게는 안 감');
  assert.ok(sent.every(n=>/3333-01-1234567/.test(n.body)&&/자동이체/.test(n.body)&&/30,000원/.test(n.body)),'계좌·금액·안내 포함');
  assert.ok(out.notified>=1);
  assert.throws(()=>command(s,A,{type:'remindDues',teamId:a,month:'2026-10',memberId:m.id},NOW+3600e3),/오늘 이미/);
  command(s,A,{type:'remindDues',teamId:a,month:'2026-10',memberId:m.id},NOW+21*3600e3);
  assert.throws(()=>command(s,A,{type:'remindDues',teamId:a,month:'2026-10',memberId:md.id},NOW+22*3600e3),/이미 낸/);
  const dv=visibleState(s,'d',a).teams.find(t=>t.id===a);
  assert.deepEqual(Object.keys(dv.duesReminded['2026-10']),[],'낸 팀원은 누가 알림 받았는지 못 본다');
});

test('1.21 예약 실행 날씨 저장 대상: 시작 3시간 전~1시간 뒤, 취소 경기 제외, 한 시간에 한 번',async()=>{
  const {weatherDue}=await import(path.join(runtime,'weather-keep.mjs'));
  const T=Date.parse('2026-10-10T01:00:00Z');const g=(id,start,extra={})=>({id,start:new Date(start).toISOString(),status:'scheduled',...extra});
  const state={games:[g('soon',T+2*3600e3),g('far',T+5*3600e3),g('justNow',T-30*60e3),g('over',T-2*3600e3),g('cancel',T+3600e3,{status:'cancelled'}),
    g('fresh',T+3600e3,{weather:{at:new Date(T-20*60e3).toISOString()}}),g('stale',T+3600e3,{weather:{at:new Date(T-2*3600e3).toISOString()}})]};
  assert.deepEqual(weatherDue(state,T).map(x=>x.id).sort(),['justNow','soon','stale']);
});

// --- 1.23: 랭킹 사진은 나·같은 팀·프로필 공개를 켠 사람만 ---
test('지역·전국 랭킹 사진은 나, 같은 팀 팀원, 프로필 공개를 켠 사람에게만 간다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:0}});
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId:f.gameId,values:{[f.p1.id]:{goals:2,assists:0}},extra:[0,0]});
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  const m=f.s.members.find(x=>x.id===f.p1.id);m.photo='members/'+f.a+'/'+m.id+'/x.png';
  const photoFor=uid=>nationalRanking(f.s,uid).year.attend[0].photo;
  assert.equal(photoFor('p1'),m.photo,'내 사진은 나에게 보인다');
  assert.equal(photoFor('p2'),m.photo,'같은 팀 팀원에게 보인다');
  assert.equal(photoFor('stranger'),'','프로필 공개 전에는 다른 팀 이용자에게 안 보인다');
  assert.equal(rankPhotoOpen(f.s,f.a,m.id),false);
  command(f.s,{id:'p1',name:'선수1'},{type:'setProfilePublic',on:true});
  assert.equal(photoFor('stranger'),m.photo,'프로필 공개를 켜면 보인다');
  assert.equal(rankPhotoOpen(f.s,f.a,m.id),true,'이미지 주소도 같은 규칙으로 열린다');
  assert.equal(rankPhotoOpen(f.s,'other-team',m.id),false,'다른 팀 주소로 꾸민 요청은 막는다');
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:false});
  assert.equal(rankPhotoOpen(f.s,f.a,m.id),false,'랭킹 참여를 끄면 다시 닫힌다');
});

// --- 1.24: 범위별 저장 번호 — 다른 팀의 투표·읽음 처리 때문에 내 화면이 다시 읽지 않게 ---
test('저장하면 바뀐 행이 보이는 범위의 번호만 오른다(투표는 그 팀, 알림 읽음은 그 사람)',async()=>{
  const db=localDatabase(),{s,a,b}=fixture();
  const start=NOW+3*DAY;
  const {gameId}=command(s,A,{type:'createGame',teamId:a,start:iso(start),end:iso(start+7200e3),venue:'난지천',address:'서울'},NOW);
  await repository.commit(blank(),s,0);
  const all=['pub','t:'+a,'t:'+b,'u:a','u:b'];
  const before=await repository.scopeToken(all);
  // A 팀 투표 → t:a 만 오른다. B 팀·공개 번호는 그대로.
  let cur=await repository.load();let next=structuredClone(cur.state);
  command(next,A,{type:'vote',teamId:a,gameId,value:'yes'},NOW+1000);
  await repository.commit(cur.state,next,cur.version);
  const afterVote=await repository.scopeToken(all);
  const pick=(t,k)=>t.split('|').find(x=>x.startsWith(k+'='));
  assert.notEqual(pick(afterVote,'t:'+a),pick(before,'t:'+a),'투표한 팀은 번호가 오른다');
  assert.equal(pick(afterVote,'t:'+b),pick(before,'t:'+b),'다른 팀은 그대로');
  assert.equal(pick(afterVote,'pub'),pick(before,'pub'),'공개 범위도 그대로');
  // 알림 읽음 → 그 사람(u:)만. 팀 번호는 그대로.
  cur=await repository.load({notify:['a']});next=structuredClone(cur.state);
  assert.ok(next.notifications.some(x=>x.userId==='a'),'읽을 알림이 있어야 시험이 의미 있다');
  for(const x of next.notifications)if(x.userId==='a')x.read=true;
  await repository.commit(cur.state,next,cur.version);
  const afterRead=await repository.scopeToken(all);
  assert.equal(pick(afterRead,'t:'+a),pick(afterVote,'t:'+a),'알림 읽음은 팀 번호를 올리지 않는다');
  // 계정의 알림 설정만 바꾸면 본인 범위만, 공개 범위는 그대로.
  cur=await repository.load();next=structuredClone(cur.state);
  next.users.find(x=>x.id==='b').notify={off:['vote']};
  await repository.commit(cur.state,next,cur.version);
  const afterPref=await repository.scopeToken(all);
  assert.equal(pick(afterPref,'pub'),pick(afterRead,'pub'),'개인 설정은 공개 번호를 올리지 않는다');
  assert.notEqual(pick(afterPref,'u:b'),pick(afterRead,'u:b'),'본인 번호는 오른다');
  // 범위 이름은 정해진 모양만 받는다.
  assert.equal(await repository.scopeToken(['x; DROP TABLE entities','t:'+a]),'t:'+a+'='+pick(afterPref,'t:'+a).split('=')[1]);
  db.close();
});

// --- 1.25: 알림은 받는 사람별 표로 — 전체 상태에 넣지 않는다 ---
test('알림은 user_notifications 에 저장되고, 읽을 때는 부탁한 사람 몫만 온다',async()=>{
  const db=localDatabase(),{s,a}=fixture();
  const start=NOW+3*DAY;
  command(s,A,{type:'createGame',teamId:a,start:iso(start),end:iso(start+7200e3),venue:'난지천',address:'서울'},NOW);
  const mine=s.notifications.filter(x=>x.userId==='a').length,others=s.notifications.filter(x=>x.userId!=='a').length;
  assert.ok(mine>0&&others>0,'두 사람 이상의 알림이 있어야 의미 있다');
  await repository.commit(blank(),s,0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM entities WHERE kind='notifications'").get().n,0,'전체 상태(entities)에는 알림이 없다');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_notifications").get().n,mine+others);
  assert.equal((await repository.load()).state.notifications.length,0,'부탁하지 않으면 알림을 읽지 않는다');
  const forA=await repository.load({notify:['a']});
  assert.equal(forA.state.notifications.length,mine);assert.ok(forA.state.notifications.every(x=>x.userId==='a'));
  // 기억해 둔 상태에 알림이 섞이지 않는다(다른 사람 요청에 a 의 알림이 보이면 안 된다).
  const forOwner=await repository.load({notify:['owner']});
  assert.ok(forOwner.state.notifications.every(x=>x.userId==='owner'));
  // 읽음 처리는 표에 반영된다.
  const next=structuredClone(forA.state);command(next,A,{type:'readNotifications'},NOW+1000);
  await repository.commit(forA.state,next,forA.version);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_notifications WHERE user_id='a' AND read=0").get().n,0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_notifications WHERE user_id<>'a' AND read=0").get().n,others,'다른 사람 알림은 그대로');
  // 오래된 알림 정리: 읽은 것 30일, 안 읽은 것 180일.
  db.prepare("UPDATE user_notifications SET at=? WHERE user_id='a'").run(new Date(Date.now()-31*DAY).toISOString());
  await repository.cleanupNotifications();
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_notifications WHERE user_id='a'").get().n,0,'읽은 지 30일 넘은 알림은 지운다');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_notifications").get().n,others,'안 읽은 최근 알림은 남는다');
  db.close();
});

test('예전 알림(entities 안)은 새 표로 한 번에 옮겨진다',async()=>{
  const db=localDatabase();
  const n={id:'n1',userId:'u1',teamId:'t1',title:'옛 알림',body:'',to:'chat:team:t1',read:true,at:'2026-10-01T00:00:00.000Z'};
  db.prepare("INSERT INTO entities(id,kind,scope,body) VALUES(?,?,?,?)").run('notifications:n1','notifications','t1',JSON.stringify(n));
  db.prepare("INSERT INTO entities(id,kind,scope,body) VALUES(?,?,?,?)").run('notifications:bad','notifications','t1',JSON.stringify({id:'bad',title:'받는 사람 없음'}));
  await schema.moveNotifications();
  assert.equal(db.prepare("SELECT COUNT(*) n FROM entities WHERE kind='notifications'").get().n,0);
  const row=db.prepare("SELECT * FROM user_notifications WHERE id='n1'").get();
  assert.equal(row.user_id,'u1');assert.equal(row.team_id,'t1');assert.equal(row.dest,'chat:team:t1');assert.equal(row.read,1);assert.equal(JSON.parse(row.body).title,'옛 알림');
  await schema.moveNotifications();// 다시 돌아도 안전
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_notifications").get().n,1);
  db.close();
});

test('1.25 알림 읽음은 팀을 주면 그 팀 알림과 개인 알림만, 다른 팀 알림은 그대로 둔다',()=>{
  const {s,a,b}=fixture();
  // A 주장이 B 팀에도 활동 중인 팀원이어야 "다른 팀 알림"이다(1.26.1: 나간 팀 알림은 함께 읽음)
  s.members.push({id:'ab',teamId:b,userId:'a',name:'A',role:'player',status:'active',number:8,position:'MF',periods:[{start:iso(NOW-DAY)}],at:iso(NOW-DAY)});
  s.notifications.push({id:'x1',userId:'a',teamId:a,title:'A팀',body:'',read:false,at:iso(NOW)},{id:'x2',userId:'a',teamId:b,title:'B팀',body:'',read:false,at:iso(NOW)},{id:'x3',userId:'a',title:'개인',body:'',read:false,at:iso(NOW)});
  command(s,A,{type:'readNotifications',teamId:a},NOW+1);
  const read=id=>s.notifications.find(x=>x.id===id).read;
  assert.equal(read('x1'),true);assert.equal(read('x3'),true,'팀 없는 개인 알림도 읽음');
  assert.equal(read('x2'),false,'다른 팀 알림은 그 팀 화면에서 읽을 때까지 남는다');
  command(s,A,{type:'readNotifications'},NOW+2);
  assert.equal(read('x2'),true,'팀 없이 부르면 예전처럼 전부');
});

test('1.25 랭킹은 저장 번호마다 한 번만 세고, 사람마다 내 줄·사진만 다르게 붙인다',()=>{
  const f=intraFixture();attendAll(f);
  command(f.s,A,{type:'squads',teamId:f.a,gameId:f.gameId,assign:{[f.p1.id]:0}});
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  const plain=nationalRanking(f.s,'p1');
  Object.defineProperty(f.s,'__rev',{value:7,enumerable:false,configurable:true,writable:true});
  const cached1=nationalRanking(f.s,'p1'),cached2=nationalRanking(f.s,'stranger');
  assert.deepEqual(cached1,plain,'기억한 값과 바로 센 값이 같다');
  assert.equal(cached1.year.attend[0].me,true);assert.equal(cached2.year.attend[0].me,false,'내 줄 표시는 보는 사람마다 다르다');
  assert.ok(!JSON.stringify(cached2).includes('"uid"'),'계정 번호는 내보내지 않는다');
  // 같은 번호에서 데이터가 바뀌어도(있을 수 없는 일) 기억한 값을 쓰고, 번호가 바뀌면 새로 센다.
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:false});
  assert.equal(nationalRanking(f.s,'p1').year.attend.length,1,'같은 번호면 기억한 값');
  f.s.__rev=8;
  assert.equal(nationalRanking(f.s,'p1').year.attend.length,0,'번호가 바뀌면 새로 센다');
});

// --- 1.26 차단·신고 ---
test('1.26 개인 차단: 팀원 번호로 막고, 나 자신·운영자는 못 막고, 목록에서 해제한다',()=>{
  const f=fixture();const m=addPlayer(f.s,f.a);
  assert.throws(()=>command(f.s,A,{type:'blockUser',memberId:f.s.members.find(x=>x.userId==='a').id}),/나 자신/);
  command(f.s,A,{type:'blockUser',memberId:m.id});
  const v=visibleState(f.s,'a',f.a);
  assert.deepEqual(v.blocked.users.map(x=>[x.id,x.name]),[['player','선수']]);
  assert.equal(visibleState(f.s,'player',f.a).blocked.users.length,0,'차단당한 사람은 모른다');
  // 계정 번호만으로는 못 막는다(채팅 메시지로 서버가 찾은 경우만)
  assert.throws(()=>command(f.s,A,{type:'blockUser',userId:'b'}),/찾을 수 없어요/);
  command(f.s,A,{type:'unblockUser',userId:'player'});
  assert.equal(visibleState(f.s,'a',f.a).blocked.users.length,0);
});

test('1.26 운영진이 차단한 사람은 그 팀 용병 모집에 신청할 수 없고, 대기 중인 신청은 차단한 사람 화면에서 가린다',()=>{
  const f=guestFixture();
  const gid=applyGuest(f.s,f.a,f.gameId,C);
  command(f.s,A,{type:'blockUser',guestId:gid});
  assert.equal(visibleState(f.s,'a',f.a).guests.filter(x=>x.status==='pending').length,0,'대기 중 신청은 가린다');
  command(f.s,C,{type:'withdrawGuest',teamId:f.a,gameId:f.gameId,guestId:gid});
  assert.throws(()=>applyGuest(f.s,f.a,f.gameId,C),/신청할 수 없어요/);
  assert.doesNotMatch(String((()=>{try{applyGuest(f.s,f.a,f.gameId,C)}catch(e){return e.message}})()),/차단/,'차단 사실은 알리지 않는다');
  applyGuest(f.s,f.a,f.gameId,B);
  command(f.s,A,{type:'unblockUser',userId:'c'});
  applyGuest(f.s,f.a,f.gameId,C);
});

test('1.26 팀 차단: 그 팀 모집글·받은 신청이 내 화면에서 빠지고, 그 팀은 우리 경기에 매칭 신청을 못 한다',()=>{
  const f=fixture();
  const bGame=command(f.s,B,{type:'createGame',teamId:f.b,start:iso(NOW+5*DAY),end:iso(NOW+5*DAY+7200e3),venue:'B 구장',address:'서울',listing:true},NOW).gameId;
  assert.ok(visibleState(f.s,'a',f.a).listings.some(g=>g.id===bGame));
  assert.throws(()=>command(f.s,A,{type:'blockTeam',teamId:f.a}),/내가 속한 팀/);
  command(f.s,A,{type:'blockTeam',teamId:f.b});
  assert.ok(!visibleState(f.s,'a',f.a).listings.some(g=>g.id===bGame),'차단한 팀 모집글은 안 보인다');
  assert.ok(visibleState(f.s,'c',f.c).listings.some(g=>g.id===bGame),'다른 사람에게는 그대로');
  const mine=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW+6*DAY),end:iso(NOW+6*DAY+7200e3),venue:'A 구장',address:'서울',listing:true},NOW).gameId;
  assert.throws(()=>command(f.s,B,{type:'applyMatch',teamId:f.b,gameId:mine}),/신청할 수 없는 경기/);
  command(f.s,C,{type:'applyMatch',teamId:f.c,gameId:mine});
  command(f.s,A,{type:'unblockTeam',teamId:f.b});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId:mine});
  // 신청이 들어온 뒤 차단하면 받은 신청 목록에서 가린다
  command(f.s,A,{type:'blockTeam',teamId:f.b});
  const reqs=visibleState(f.s,'a',f.a).requests.filter(r=>r.gameId===mine);
  assert.deepEqual(reqs.map(r=>r.teamId),[f.c]);
});

test('1.26 나를 차단한 사람에게는 채팅 알림을 보내지 않는다',()=>{
  const f=fixture();const m=addPlayer(f.s,f.a);
  command(f.s,member,{type:'blockUser',memberId:f.s.members.find(x=>x.userId==='a'&&x.teamId===f.a).id});
  assert.equal(command(f.s,A,{type:'chatPing',room:'team:'+f.a}).notified,0);
  assert.equal(command(f.s,member,{type:'chatPing',room:'team:'+f.a}).notified,1,'반대 방향은 그대로');
  void m;
});

test('1.26 신고: 운영자에게 알리고, 운영자만 전부 보고, 신고한 사람은 자기 것과 처리 결과만 본다',()=>{
  const f=fixture();const m=addPlayer(f.s,f.a);
  const gameId=command(f.s,B,{type:'createGame',teamId:f.b,start:iso(NOW+5*DAY),end:iso(NOW+5*DAY+7200e3),venue:'B 구장',address:'서울',listing:true},NOW).gameId;
  assert.throws(()=>command(f.s,A,{type:'report',target:'user',memberId:m.id,reason:'아무거나'}),/신고 사유/);
  const {reportId}=command(f.s,A,{type:'report',target:'user',memberId:m.id,reason:'욕설·비하',detail:'단톡에서 욕설'});
  assert.throws(()=>command(f.s,A,{type:'report',target:'user',memberId:m.id,reason:'기타'}),/이미 신고/);
  command(f.s,C,{type:'report',target:'listing',gameId,reason:'허위 모집·기록',block:true});
  command(f.s,C,{type:'report',target:'team',teamId:f.b,reason:'노쇼·약속 불이행'});
  assert.ok(f.s.notifications.some(n=>n.userId==='owner'&&n.title==='새 신고'&&n.to==='modal:reports'));
  assert.ok(!f.s.notifications.some(n=>n.userId==='player'&&/신고/.test(n.title)),'신고 대상에게는 알리지 않는다');
  assert.equal(visibleState(f.s,'owner').reports.length,3);
  const mineA=visibleState(f.s,'a',f.a).reports;assert.equal(mineA.length,1);assert.equal(mineA[0].targetName,'선수');assert.equal(mineA[0].userId,undefined,'신고자 번호를 다시 싣지 않는다');
  assert.equal(visibleState(f.s,'player',f.a).reports.length,0);
  assert.ok(visibleState(f.s,'c',f.c).blocked.teams.some(x=>x.id===f.b),'신고하면서 차단도');
  assert.throws(()=>command(f.s,A,{type:'resolveReport',reportId,result:'처리'}),/운영자/);
  command(f.s,owner,{type:'resolveReport',reportId,result:'경고 조치했어요.'});
  assert.equal(visibleState(f.s,'a',f.a).reports[0].status,'closed');
  assert.ok(f.s.notifications.some(n=>n.userId==='a'&&n.title==='신고 처리 결과'&&n.body.includes('경고')));
  assert.throws(()=>command(f.s,owner,{type:'resolveReport',reportId,result:'또'}),/이미 처리/);
  // 채팅 신고도 신고 목록에 남는다
  command(f.s,member,{type:'chatReported',room:'team:'+f.a,excerpt:'나쁜 말',messageId:'msg1',authorId:'a',authorName:'A 주장'});
  const chat=f.s.reports.find(r=>r.kind==='chat');assert.equal(chat.detail,'나쁜 말');assert.equal(chat.targetUserId,'a');
});

test('1.26 탈퇴: 다른 사람 차단 목록에서 빠지고, 낸 신고는 신고자만 지운 채 남는다. 처리한 신고는 1년 뒤 지운다',()=>{
  const f=fixture();const m=addPlayer(f.s,f.a);
  command(f.s,A,{type:'blockUser',memberId:m.id});
  command(f.s,member,{type:'report',target:'team',teamId:f.b,reason:'기타'});
  modelLib.forgetAccount(f.s,'player',iso(NOW));
  assert.equal(visibleState(f.s,'a',f.a).blocked.users.length,0);
  const r=f.s.reports[0];assert.equal(r.userId,'');assert.equal(r.reporterName,'탈퇴한 사용자');assert.equal(r.status,'open');
  command(f.s,owner,{type:'resolveReport',reportId:r.id,result:'확인'});
  r.at=iso(NOW-(KEEP.report+1)*DAY);prune(f.s,NOW);
  assert.equal(f.s.reports.length,0);
});

test('1.26 차단 목록 저장은 본인 화면 번호만 올린다',()=>{
  const out=new Set();repository.scopesOf('users',{id:'a',name:'A',blocked:{users:{x:{}}}},out,{id:'a',name:'A'});
  assert.deepEqual([...out],['u:a']);
  const out2=new Set();repository.scopesOf('reports',{id:'r1',userId:'a',targetTeamId:'t1'},out2);
  assert.deepEqual([...out2],['u:a'],'신고는 신고한 사람에게만');
});

test('1.26 채팅 메시지로 차단·신고: 보낸 사람과 원문은 서버가 메시지 표에서 찾는다',async()=>{
  localDatabase();const f=fixture();addPlayer(f.s,f.a);await repository.commit(blank(),f.s,0);
  const msg=await chatServer.sendMessage('team:'+f.a,'player','선수','진짜 내용',NOW);
  globalThis.__teamkickTestIdentity={userId:A.id,fullName:A.name};
  const send=body=>api.POST(new Request('https://example.test/api/app',{method:'POST',
    headers:{'content-type':'application/json',origin:'https://example.test'},body:JSON.stringify(body)}));
  let res=await send({type:'chatReported',messageId:msg.id,excerpt:'꾸며낸 내용',authorId:'b',room:'team:'+f.a,mutationId:'r-1'});
  assert.equal(res.status,200);
  res=await send({type:'blockUser',messageId:msg.id,mutationId:'r-2'});assert.equal(res.status,200);
  const body=await res.json();assert.deepEqual(body.blocked.users.map(x=>x.id),['player']);
  const {state}=await repository.load();
  const rep=state.reports.find(r=>r.kind==='chat');assert.equal(rep.detail,'진짜 내용','화면이 보낸 원문은 쓰지 않는다');assert.equal(rep.targetUserId,'player');
  // 들어갈 수 없는 방의 메시지로는 못 막는다
  globalThis.__teamkickTestIdentity={userId:C.id,fullName:C.name};
  res=await send({type:'blockUser',messageId:msg.id,mutationId:'r-3'});assert.equal(res.status,403);
  // 화면이 직접 viaRoom 을 붙여도 무시한다
  res=await send({type:'blockUser',userId:'player',viaRoom:'team:'+f.c,mutationId:'r-4'});assert.equal(res.status,404);
});

test('1.26.1 나간 팀의 알림은 지금 팀 알림을 읽을 때 함께 읽음 처리된다(영영 안 읽음으로 남지 않게)',()=>{
  const f=fixture();addPlayer(f.s,f.a);
  f.s.members.push({id:'mb',teamId:f.b,userId:'player',name:'선수',role:'player',status:'active',number:7,position:'MF',periods:[{start:iso(NOW-DAY)}],at:iso(NOW-DAY)});
  f.s.notifications.push({id:'old1',userId:'player',teamId:f.b,title:'옛 팀 알림',body:'x',read:false,at:iso(NOW-DAY)});
  f.s.notifications.push({id:'other',userId:'player',teamId:f.c,title:'다른 팀',body:'x',read:false,at:iso(NOW-DAY)});
  const mb=f.s.members.find(m=>m.teamId===f.b&&m.userId==='player');mb.status='left';
  // C 팀에도 활동 중이면 C 알림은 그 팀 화면에서 읽어야 하므로 남는다
  f.s.members.push({id:'mc',teamId:f.c,userId:'player',name:'선수',role:'player',status:'active',number:7,position:'MF',periods:[{start:iso(NOW-DAY)}],at:iso(NOW-DAY)});
  command(f.s,member,{type:'readNotifications',teamId:f.a});
  assert.equal(f.s.notifications.find(n=>n.id==='old1').read,true,'나간 팀 알림은 읽음');
  assert.equal(f.s.notifications.find(n=>n.id==='other').read,false,'활동 중인 다른 팀 알림은 그대로');
});


// --- 1.27 서버 이전 도구 ---
function memBucket(){const m=new Map();return {m,
  async list({prefix='',cursor,limit=1000}={}){const keys=[...m.keys()].filter(k=>k.startsWith(prefix)).sort();const start=cursor?Number(cursor):0;const page=keys.slice(start,start+limit);const more=start+limit<keys.length;return {objects:page.map(key=>({key})),truncated:more,cursor:more?String(start+limit):undefined}},
  async get(key){const o=m.get(key);return o?{body:o.data,httpMetadata:{contentType:o.type},customMetadata:o.custom}:null},
  async put(key,data,opt={}){m.set(key,{data:new Uint8Array(data),type:opt.httpMetadata?.contentType,custom:opt.customMetadata??{}})},
  async delete(keys){for(const k of [].concat(keys))m.delete(k)}}}
const SECRET='m'.repeat(32);
test('1.27 이전 도구: 비밀값이 없으면 없는 주소처럼, 틀리면 거절',async()=>{
  localDatabase();delete globalThis.__teamkickTestEnv.MIGRATE_SECRET;
  assert.equal((await migrateApi.GET(new Request('https://teamkick.co.kr/api/migrate?op=counts'))).status,404);
  globalThis.__teamkickTestEnv.MIGRATE_SECRET=SECRET;
  assert.equal((await migrateApi.GET(new Request('https://teamkick.co.kr/api/migrate?op=counts',{headers:{'x-migrate-secret':'wrong-secret'}}))).status,401);
  assert.equal((await migrateApi.GET(new Request('https://teamkick.co.kr/api/migrate?op=counts',{headers:{'x-migrate-secret':SECRET}}))).status,200);
  delete globalThis.__teamkickTestEnv.MIGRATE_SECRET;
});
test('1.27 저장 잠금: 잠그면 저장·예약 실행이 멈추고, 풀면 다시 된다',async()=>{
  localDatabase();globalThis.__teamkickTestEnv.MIGRATE_SECRET=SECRET;
  const f=fixture();await repository.commit(blank(),f.s,0);
  const freeze=on=>migrateApi.POST(new Request('https://teamkick.co.kr/api/migrate',{method:'POST',headers:{'x-migrate-secret':SECRET,'content-type':'application/json'},body:JSON.stringify({op:'freeze',on})}));
  assert.equal((await freeze(true)).status,200);
  await assert.rejects(migrateLib.assertWritable(),/옮기는 중/);
  globalThis.__teamkickTestIdentity={userId:A.id,fullName:A.name};
  const res=await api.POST(new Request('https://teamkick.co.kr/api/app',{method:'POST',headers:{'content-type':'application/json',origin:'https://teamkick.co.kr'},body:JSON.stringify({type:'readNotifications',mutationId:'fz-1'})}));
  assert.equal(res.status,503,'잠긴 동안 저장은 막힌다');
  await freeze(false);await migrateLib.assertWritable();
  delete globalThis.__teamkickTestEnv.MIGRATE_SECRET;
});
test('1.27 이전 도구: 옛 서버의 표·사진을 새 서버로 그대로 옮기고, 운영 주소에서는 가져오기를 거절한다',async()=>{
  const E=globalThis.__teamkickTestEnv;E.MIGRATE_SECRET=SECRET;
  // 옛 서버
  localDatabase();const oldDb=E.DB,oldBucket=memBucket();E.BUCKET=oldBucket;
  const f=fixture();addPlayer(f.s,f.a);await repository.commit(blank(),f.s,0);
  await chatServer.sendMessage('team:'+f.a,'player','선수','안녕하세요',NOW);
  await oldDb.prepare("INSERT INTO sessions (id,account_id,expires,at) VALUES ('s1','player','2099-01-01','2026-01-01')").run();
  await oldBucket.put('logos/a.png',new Uint8Array([1,2,3]),{httpMetadata:{contentType:'image/png'},customMetadata:{by:'a'}});
  await oldBucket.put('photos/b.webp',new Uint8Array([9]),{httpMetadata:{contentType:'image/webp'}});
  // 새 서버(빈 DB)
  localDatabase();const newDb=E.DB,newBucket=memBucket();
  const onOld=async fn=>{const d=E.DB,b=E.BUCKET;E.DB=oldDb;E.BUCKET=oldBucket;try{return await fn()}finally{E.DB=d;E.BUCKET=b}};
  const realFetch=globalThis.fetch;
  globalThis.fetch=async(u,init={})=>onOld(()=>{const req=new Request(String(u),init);return req.method==='POST'?migrateApi.POST(req):migrateApi.GET(req)});
  E.DB=newDb;E.BUCKET=newBucket;
  try{
    const call=(host,body)=>migrateApi.POST(new Request('https://'+host+'/api/migrate',{method:'POST',headers:{'x-migrate-secret':SECRET,'content-type':'application/json'},body:JSON.stringify({op:'remote',from:'https://teamkick.co.kr',...body})}));
    assert.equal((await call('teamkick.co.kr',{action:'wipe',confirm:'WIPE'})).status,403,'운영 주소에서는 지우기 금지');
    const host='teamkick.owner.workers.dev';
    assert.equal((await call(host,{action:'wipe'})).status,400,'확인 문구 없이 지우지 않는다');
    assert.equal((await call(host,{action:'wipe',confirm:'WIPE'})).status,200);
    for(const t of migrateLib.COPY_TABLES){let step={phase:'rows',table:t,offset:0};for(;;){const j=await (await call(host,{action:'step',step})).json();if(j.done)break;step=j.next}}
    let step={phase:'objects',cursor:''};for(;;){const j=await (await call(host,{action:'step',step})).json();if(j.done)break;step=j.next}
    const cmp=await (await call(host,{action:'compare'})).json();
    assert.deepEqual(cmp.now.tables,cmp.old.tables,'표마다 줄 수가 같아야 한다');
    assert.equal(cmp.now.objects,2);assert.equal(cmp.old.objects,2);
    assert.ok(cmp.old.tables.entities>0&&cmp.old.tables.chat_messages===1&&cmp.old.tables.sessions===1);
    const o=await newBucket.get('logos/a.png');assert.equal(o.httpMetadata.contentType,'image/png');assert.deepEqual([...o.body],[1,2,3]);assert.equal(o.customMetadata.by,'a');
    const {state}=await repository.load();assert.equal(state.teams.length,f.s.teams.length,'새 서버에서 상태가 그대로 읽힌다');
    // 옛 서버 잠금은 새 서버를 거쳐서도 걸 수 있다
    assert.equal((await (await call(host,{action:'freeze',on:true})).json()).frozen,true);
    assert.equal(await onOld(()=>migrateLib.frozen()),true);
  }finally{globalThis.fetch=realFetch;delete E.MIGRATE_SECRET;delete E.BUCKET}
});

test('1.27 새 알림 키 버튼이 만드는 키로 앱이 푸시 서명을 만든다(lib/push.ts 형식)',async()=>{
  const {makeVapidKeys}=await import(path.resolve('scripts/vapid-keys.mjs'));
  const k=makeVapidKeys();const E=globalThis.__teamkickTestEnv;const before={pub:E.VAPID_PUBLIC_KEY,priv:E.VAPID_PRIVATE_KEY};
  E.VAPID_PUBLIC_KEY=k.VAPID_PUBLIC_KEY;E.VAPID_PRIVATE_KEY=k.VAPID_PRIVATE_KEY;
  try{
    assert.equal(push.pushReady(),true);
    const token=await push.vapidToken('https://fcm.googleapis.com');
    const [h,b,sig]=token.split('.');assert.ok(h&&b&&sig,'JWT 세 조각');
    // 공개키로 서명 확인(ES256, raw r||s)
    const pubRaw=Buffer.from(k.VAPID_PUBLIC_KEY,'base64url');
    const key=await crypto.subtle.importKey('raw',pubRaw,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    assert.equal(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Buffer.from(sig,'base64url'),new TextEncoder().encode(h+'.'+b)),true);
  }finally{E.VAPID_PUBLIC_KEY=before.pub;E.VAPID_PRIVATE_KEY=before.priv;if(before.pub===undefined)delete E.VAPID_PUBLIC_KEY;if(before.priv===undefined)delete E.VAPID_PRIVATE_KEY}
});

test('1.27.3 Cloudflare 예약 실행: 배포 설정에 10분 cron 이 들어가고, scheduled 가 같은 worker 의 /api/cron 을 비밀값으로 부른다',async()=>{
  const {addCronEntry,CRON,ENTRY}=await import(path.resolve('scripts/cron-entry.mjs'));
  const dir=fs.mkdtempSync(path.join(process.env.TMPDIR||'/tmp','cron-entry-'));
  try{
    // 빌드 결과 대신: 받은 요청을 기록하는 가짜 입구
    fs.writeFileSync(path.join(dir,'index.js'),'export const seen=[];export default {seen,async fetch(req,env,ctx){seen.push({url:req.url,auth:req.headers.get("authorization"),env});return new Response(JSON.stringify({ok:true}),{status:200})}};');
    const cfg=addCronEntry(dir,{main:'index.js',triggers:{}});
    assert.equal(cfg.main,ENTRY);assert.deepEqual(cfg.triggers,{crons:[CRON]});assert.equal(CRON,'*/10 * * * *');
    const mod=await import(path.join(dir,ENTRY));const inner=await import(path.join(dir,'index.js'));
    const waits=[];const env={CRON_SECRET:'  s3cret-value-1234567  '};
    await mod.default.scheduled({cron:CRON},env,{waitUntil:p=>waits.push(p)});
    assert.equal(waits.length,1,'waitUntil 로 끝까지 기다린다');
    assert.equal(inner.seen.length,1);
    assert.equal(new URL(inner.seen[0].url).pathname,'/api/cron');
    assert.equal(inner.seen[0].auth,'Bearer s3cret-value-1234567');
    assert.equal(inner.seen[0].env,env,'같은 worker 의 바인딩을 그대로 넘긴다');
    // 일반 요청은 원래 입구로 그대로
    const r=await mod.default.fetch(new Request('https://teamkick.co.kr/api/health'),env,{waitUntil(){}});
    assert.equal(r.status,200);assert.equal(inner.seen.length,2);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

// --- 1.28 운영자 조치 ---
test('1.28 이용 정지: 운영자만, 운영자·본인은 못 하고, 정지 중엔 이의 제기·탈퇴·알림 읽기만 되고, 기간이 끝나면 풀린다',()=>{
  const f=fixture();addPlayer(f.s,f.a);
  assert.throws(()=>command(f.s,A,{type:'suspendUser',userId:'player',days:7,reason:'욕설'}),/운영자만/);
  assert.throws(()=>command(f.s,owner,{type:'suspendUser',userId:'owner',days:7,reason:'x'}),/운영자 계정/);
  assert.throws(()=>command(f.s,owner,{type:'suspendUser',userId:'player',days:5,reason:'욕설'}),/정지 기간/);
  assert.throws(()=>command(f.s,owner,{type:'suspendUser',userId:'nobody',days:7,reason:'욕설'}),/찾을 수 없/);
  command(f.s,owner,{type:'suspendUser',userId:'player',days:7,reason:'반복 욕설'});
  assert.ok(f.s.notifications.some(n=>n.userId==='player'&&n.title==='이용 정지 안내'&&n.body.includes('반복 욕설')));
  // 막히는 것: 저장 명령 전부(화면이 아니라 서버에서)
  assert.throws(()=>command(f.s,member,{type:'createTeam',name:'새 팀',region:'서울'}),/이용을 정지한 계정.*1:1 문의/);
  assert.throws(()=>command(f.s,member,{type:'joinTeam',teamId:f.b,name:'선수',position:'MF',number:9}),/이용을 정지/);
  assert.throws(()=>command(f.s,member,{type:'setRankPublic',on:true}),/이용을 정지/);
  // 되는 것: 이의 제기·알림 읽기·차단
  command(f.s,member,{type:'askSupport',message:'정지 사유가 궁금해요'});
  command(f.s,member,{type:'readNotifications',teamId:f.a});
  // 보이는 것
  const mine=visibleState(f.s,'player',f.a).mySuspension;assert.ok(mine&&mine.reason==='반복 욕설'&&mine.until);
  assert.equal(visibleState(f.s,'a',f.a).mySuspension,null);
  assert.deepEqual(visibleState(f.s,'owner').suspendedUsers.map(x=>x.id),['player']);
  assert.deepEqual(visibleState(f.s,'a',f.a).suspendedUsers,[],'운영자가 아니면 목록을 받지 않는다');
  // 기간이 지나면 자동으로 풀리고, 정리 때 기록도 지운다
  command(f.s,member,{type:'setRankPublic',on:true},NOW+8*DAY);
  prune(f.s,NOW+8*DAY);assert.equal(f.s.users.find(u=>u.id==='player').suspended,undefined);
  // 기간 없음(0) → 해제할 때까지
  command(f.s,owner,{type:'suspendUser',userId:'player',days:0,reason:'사기'});
  assert.throws(()=>command(f.s,member,{type:'setRankPublic',on:true},NOW+400*DAY),/이용을 정지/);
  assert.throws(()=>command(f.s,A,{type:'unsuspendUser',userId:'player'}),/운영자만/);
  command(f.s,owner,{type:'unsuspendUser',userId:'player'});
  command(f.s,member,{type:'setRankPublic',on:true});
  assert.throws(()=>command(f.s,owner,{type:'unsuspendUser',userId:'player'}),/정지된 이용자가 아니/);
});

test('1.28 모집글 내리기: 운영자만, 매칭·용병 모집을 닫고 대기 신청도 닫고, 팀은 다시 열 수 없다',()=>{
  const f=fixture();const gameId=game(f.s,f.a,{listing:true,start:NOW+3*DAY});
  command(f.s,A,{type:'openGuests',teamId:f.a,gameId,needed:2});
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId});applyGuest(f.s,f.a,gameId,C);
  assert.throws(()=>command(f.s,B,{type:'takedownListing',gameId,teamId:f.a,reason:'허위'}),/운영자만/);
  const out=command(f.s,owner,{type:'takedownListing',gameId,teamId:f.a,reason:'허위 모집'});assert.equal(out.closed,2);
  const g=f.s.games.find(x=>x.id===gameId);assert.equal(g.listing,'closed');
  assert.equal(sideOf(f.s,gameId,f.a).guestStatus,'closed');
  assert.ok(f.s.requests.filter(r=>r.gameId===gameId).every(r=>r.status!=='pending'));
  assert.ok(f.s.guests.filter(x=>x.gameId===gameId).every(x=>x.status!=='pending'));
  assert.ok(f.s.notifications.some(n=>n.userId==='a'&&n.title==='모집글 내림 안내'&&n.body.includes('허위 모집')));
  assert.throws(()=>command(f.s,A,{type:'openListing',teamId:f.a,gameId}),/운영자가 내린/);
  assert.throws(()=>command(f.s,A,{type:'openGuests',teamId:f.a,gameId,needed:2}),/운영자가 내린/);
  assert.throws(()=>command(f.s,owner,{type:'takedownListing',gameId,teamId:f.a,reason:'또'}),/이미 내려간/);
});

test('1.28 채팅: 운영자만 남의 메시지를 지우고, 정지된 사람은 보내지 못한다(지우기는 된다)',async()=>{
  localDatabase();const f=fixture();addPlayer(f.s,f.a);await repository.commit(blank(),f.s,0);
  const msg=await chatServer.sendMessage('team:'+f.a,'player','선수','나쁜 말',NOW);
  const post=(who,body)=>{globalThis.__teamkickTestIdentity={userId:who.id,fullName:who.name};
    return chatApi.POST(new Request('https://example.test/api/chat',{method:'POST',headers:{'content-type':'application/json',origin:'https://example.test'},body:JSON.stringify(body)}))};
  let res=await post(A,{action:'modDelete',id:msg.id});assert.equal(res.status,403,'팀 주장도 남의 메시지는 못 지운다');
  res=await post(owner,{action:'modDelete',id:msg.id});assert.equal(res.status,200);assert.equal((await res.json()).removed,true);
  const row=await chatServer.findMessage(msg.id);assert.equal(row.deleted,1);assert.equal(row.body,'');
  res=await post(owner,{action:'modDelete',id:'없는번호'});assert.equal(res.status,404);
  // 정지된 사람은 보내지 못한다
  const {state,version}=await repository.load();const after=structuredClone(state);
  command(after,owner,{type:'suspendUser',userId:'player',days:3,reason:'도배'},Date.now());await repository.commit(state,after,version);
  res=await post(member,{action:'send',room:'team:'+f.a,body:'또 보냄'});assert.equal(res.status,403);
  assert.match((await res.json()).error,/이용을 정지/);
  res=await post(A,{action:'send',room:'team:'+f.a,body:'괜찮아요'});assert.equal(res.status,200,'다른 사람은 그대로');
});

test('1.28.1 팀 정지 기간: 3·7·30일은 끝나면 저절로 풀리고(저장·예약 실행), 기간 없음은 복구할 때까지',()=>{
  const f=fixture();
  assert.throws(()=>command(f.s,owner,{type:'suspendTeam',teamId:f.b,reason:'노쇼',days:5}),/정지 기간/);
  command(f.s,owner,{type:'suspendTeam',teamId:f.b,reason:'노쇼 반복',days:7});
  const team=f.s.teams.find(t=>t.id===f.b);assert.equal(team.status,'suspended');assert.ok(team.suspendedUntil);
  assert.ok(f.s.notifications.some(n=>n.userId==='b'&&n.body.includes('까지')&&n.body.includes('노쇼 반복')));
  assert.equal(restoreExpiredTeams(f.s,NOW+6*DAY),0,'기간 안에는 그대로');
  assert.equal(restoreExpiredTeams(f.s,NOW+8*DAY),1);assert.equal(team.status,'active');assert.equal(team.suspendedUntil,undefined);
  assert.ok(f.s.notifications.some(n=>n.userId==='b'&&n.body.includes('다시 이용')));
  // 저장할 때(prune)도 푼다
  command(f.s,owner,{type:'suspendTeam',teamId:f.b,reason:'x',days:3});prune(f.s,NOW+4*DAY);assert.equal(team.status,'active');
  // 기간 없음(예전처럼 days 를 안 보내도 같다)
  command(f.s,owner,{type:'suspendTeam',teamId:f.c,reason:'사기'});
  assert.equal(restoreExpiredTeams(f.s,NOW+400*DAY),0);assert.equal(f.s.teams.find(t=>t.id===f.c).status,'suspended');
  command(f.s,owner,{type:'restoreTeam',teamId:f.c});assert.equal(f.s.teams.find(t=>t.id===f.c).status,'active');
});

// --- 1.29 정지 중 탈퇴 → 재가입 ---
test('1.29 정지 중 탈퇴하면 로그인 수단 해시만 남고, 같은 수단으로 다시 가입하면 남은 정지가 이어진다',async()=>{
  const db=localDatabase();const now=Date.now();
  const first=await auth.signInWithKakao('k-777','정지된사람',now);
  await auth.closeAccount(first.user.userId,now,{until:new Date(now+7*DAY).toISOString(),reason:'반복 욕설'});
  const rows=db.prepare('SELECT * FROM suspension_holds').all();assert.equal(rows.length,1);
  assert.ok(!JSON.stringify(rows).includes('k-777')&&!JSON.stringify(rows).includes('정지된사람'),'로그인 번호·이름 원문은 남기지 않는다');
  assert.match(rows[0].id,/^[0-9a-f]{64}$/);
  // 다른 카카오 계정은 상관없다
  const other=await auth.signInWithKakao('k-888','다른사람',now);
  assert.equal(db.prepare('SELECT hold_until FROM accounts WHERE id=?').get(other.user.userId).hold_until,null);
  // 같은 카카오로 다시 가입 → 계정 줄로 옮기고 해시는 지운다
  const again=await auth.signInWithKakao('k-777','다시왔음',now+DAY);
  assert.notEqual(again.user.userId,first.user.userId);
  const acc=db.prepare('SELECT hold_until,hold_reason FROM accounts WHERE id=?').get(again.user.userId);
  assert.ok(acc.hold_until&&acc.hold_reason==='반복 욕설');
  assert.equal(db.prepare('SELECT count(*) AS n FROM suspension_holds').get().n,0);
  // 이메일 계정도 같은 이메일로 다시 가입하면 이어진다. 정지 기간이 이미 끝났으면 남기지 않는다.
  const e1=await register({email:'bad@t.com',name:'이메일',password:'teamkick-1234'});
  await auth.closeAccount(e1.user.userId,now,{until:'',reason:'사기'});
  const e2=await register({email:'BAD@t.com',name:'이메일2',password:'teamkick-1234'});
  assert.equal(db.prepare('SELECT hold_until FROM accounts WHERE id=?').get(e2.user.userId).hold_until,'','기간 없음도 이어진다');
  const k1=await auth.signInWithKakao('k-999','끝난사람',now);
  await auth.closeAccount(k1.user.userId,now,{until:new Date(now-1000).toISOString(),reason:'x'});
  assert.equal(db.prepare('SELECT count(*) AS n FROM suspension_holds').get().n,0,'끝난 정지는 남기지 않는다');
  // 정지 없이 탈퇴하면 아무것도 남기지 않는다
  const k2=await auth.signInWithKakao('k-1000','보통사람',now);await auth.closeAccount(k2.user.userId,now);
  assert.equal(db.prepare('SELECT count(*) AS n FROM suspension_holds').get().n,0);
});

test('1.29 다시 가입한 계정의 남은 정지는 첫 저장 때 한 번만 걸리고, 운영자가 풀면 다시 걸리지 않는다',()=>{
  const f=fixture();const hold={until:iso(NOW+5*DAY),reason:'반복 욕설'};const back={id:'back',name:'돌아온 사람',hold};
  assert.throws(()=>command(f.s,back,{type:'joinTeam',teamId:f.a,name:'돌아온',position:'MF',number:7}),/이용을 정지.*탈퇴 전 이용 정지가 이어져요/);
  command(f.s,back,{type:'askSupport',message:'억울해요'});
  assert.ok(visibleState(f.s,'back').mySuspension);
  command(f.s,owner,{type:'unsuspendUser',userId:'back'});
  command(f.s,back,{type:'joinTeam',teamId:f.a,name:'돌아온',position:'MF',number:7});
  assert.ok(f.s.members.some(m=>m.userId==='back'),'풀린 뒤에는 다시 걸지 않는다');
  // 이미 끝난 정지는 걸지 않는다
  const late={id:'late',name:'늦게',hold:{until:iso(NOW-DAY),reason:'x'}};
  command(f.s,late,{type:'joinTeam',teamId:f.b,name:'늦게',position:'MF',number:8});
});

test('1.30 팀이 해산되면 사진 연결을 바로 끊고, 예약 실행이 저장소의 그 팀 사진만 지운다(한 번만)',async()=>{
  localDatabase();const f=fixture();
  const team=f.s.teams.find(t=>t.id===f.c);team.logo='teams/'+f.c+'/logo.png';team.photos=[{id:'p1',key:'teamphotos/'+f.c+'/a.jpg',caption:'',at:iso(NOW)}];
  const cap=f.s.members.find(m=>m.teamId===f.c&&m.userId==='c');cap.photo='members/'+f.c+'/'+cap.id+'/x.jpg';
  command(f.s,C,{type:'closeAccount'});
  assert.equal(team.status,'closed');assert.equal(team.logo,'');assert.deepEqual(team.photos,[]);assert.equal(cap.photo,'');
  await repository.commit(blank(),f.s,0);
  const bucket=memBucket();for(const k of ['teams/'+f.c+'/logo.png','teamphotos/'+f.c+'/a.jpg','members/'+f.c+'/m1/x.jpg','teams/'+f.a+'/logo.png','members/'+f.a+'/m2/y.jpg'])await bucket.put(k,new Uint8Array([1]));
  const E=globalThis.__teamkickTestEnv;const before=E.BUCKET;E.BUCKET=bucket;E.CRON_SECRET='test-cron-secret-0123456789';
  try{
    const call=()=>cronApi.GET(new Request('https://teamkick.test/api/cron',{headers:{authorization:'Bearer test-cron-secret-0123456789'}}));
    const r1=await (await call()).json();assert.equal(r1.purged,1);
    assert.deepEqual([...bucket.m.keys()].sort(),['members/'+f.a+'/m2/y.jpg','teams/'+f.a+'/logo.png'],'다른 팀 사진은 그대로');
    const {state}=await repository.load();assert.ok(state.teams.find(t=>t.id===f.c).imagesPurgedAt);
    const r2=await (await call()).json();assert.ok(!r2.purged,'한 번 지운 팀은 다시 하지 않는다');
  }finally{E.BUCKET=before;if(before===undefined)delete E.BUCKET}
});

test('1.31 풋살 경기는 종목·형식·포메이션을 따로 검사하고, 기록·랭킹·화면 목록이 축구와 섞이지 않는다',()=>{
  const {sportView,defaultSport,sportOf,myTotals}=modelLib;
  const f=fixture();const p1=addPlayer(f.s,f.a,{id:'p1',name:'선수1'});
  const make=(extra,start)=>command(f.s,A,{type:'createGame',teamId:f.a,start:iso(start),end:iso(start+7200e3),venue:'구장',address:'서울 마포구',external:'외부 FC',...extra},start-DAY).gameId;
  assert.throws(()=>make({sport:'futsal',format:'11인제'},NOW+5*DAY),/풋살 경기 형식/,'풋살은 4·5·6인제만');
  assert.throws(()=>make({sport:'basketball'},NOW+5*DAY),/종목/);
  const soccer=make({},NOW-4*DAY),fut1=make({sport:'futsal',format:'5인제'},NOW-3*DAY),fut2=make({sport:'futsal',format:'4인제'},NOW-2*DAY);
  const g=id=>f.s.games.find(x=>x.id===id);
  assert.equal(sportOf(g(soccer)),'soccer');assert.equal(g(fut1).sport,'futsal');assert.equal(g(fut1).format,'5인제');
  assert.equal(sideOf(f.s,fut1,f.a).needed,5,'풋살 필요 인원 기본값은 형식 인원');
  // 포메이션: 풋살 5인제는 5인제 풋살 포메이션만, 축구는 축구 포메이션만. 풋살은 전·후반(2칸).
  command(f.s,A,{type:'setLineup',teamId:f.a,gameId:fut1,quarter:1,formation:'1-2-1',slots:{FX:{memberId:p1.id}}});
  assert.equal(sideOf(f.s,fut1,f.a).lineups[0].slots.FX.name,'선수1');
  for(const bad of ['4-4-2','2-1'])assert.throws(()=>command(f.s,A,{type:'setLineup',teamId:f.a,gameId:fut1,quarter:1,formation:bad,slots:{}}),/포메이션/);
  assert.throws(()=>command(f.s,A,{type:'setLineup',teamId:f.a,gameId:soccer,quarter:1,formation:'1-2-1',slots:{}}),/포메이션/);
  assert.throws(()=>command(f.s,A,{type:'setLineup',teamId:f.a,gameId:fut1,quarter:3,formation:'1-2-1',slots:{}}),/숫자 범위/,'전반·후반뿐');
  for(const id of [soccer,fut1,fut2]){
    command(f.s,A,{type:'completeGame',teamId:f.a,gameId:id});
    const z=sideOf(f.s,id,f.a);command(f.s,A,{type:'attendance',teamId:f.a,gameId:id,values:Object.fromEntries(rosterFor(f.s,z,g(id)).map(x=>[x.id,true]))});
  }
  // 내 기록: 축구 1경기, 풋살 2경기
  assert.equal(myTotals(f.s,'p1','soccer').played,1);assert.equal(myTotals(f.s,'p1','futsal').played,2);assert.equal(myTotals(f.s,'p1').played,3,'종목을 안 주면 전체');
  command(f.s,{id:'p1',name:'선수1'},{type:'setRankPublic',on:true});
  const v=visibleState(f.s,'p1',f.a);
  assert.equal(v.myTotals.played,1,'기본(축구) 내 기록');assert.equal(v.futsal.myTotals.played,2,'풋살 내 기록');
  assert.equal(v.national.year.attend.find(r=>r.me).value,1,'축구 랭킹 출석');
  assert.equal(v.futsal.national.year.attend.find(r=>r.me).value,2,'풋살 랭킹 출석');
  assert.equal(v.futsal.regional.year.attend.find(r=>r.me).value,2,'풋살 내 지역 랭킹');
  // 화면 전환: 고른 종목의 경기·참여만 남고 팀 기록 집계도 따로 나온다
  const vs=sportView(v,'soccer'),vf=sportView(v,'futsal');
  assert.deepEqual(vs.games.map(x=>x.id),[soccer]);assert.deepEqual(vf.games.map(x=>x.id).sort(),[fut1,fut2].sort());
  assert.ok(vf.sides.every(z=>[fut1,fut2].includes(z.gameId)));
  assert.equal(vf.national.year.attend.find(r=>r.me).value,2);assert.equal(vf.myTotals.played,2);
  const all=['1970-01-01T00:00:00.000Z','2100-01-01T00:00:00.000Z'];
  assert.equal(summaries(vs,...all).players.find(x=>x.id===p1.id).attend,1);
  assert.equal(summaries(vf,...all).players.find(x=>x.id===p1.id).attend,2);
  // 처음 고를 종목: 가장 최근(또는 다음) 경기의 종목
  assert.equal(defaultSport(v.games,NOW),'futsal');assert.equal(defaultSport([],NOW),'soccer');
  // 1.31.1 화면 표기와 다른 종목 경기 찾기(알림에서 열 때)
  assert.equal(modelLib.formatLabel('5인제','futsal'),'풋살 5대5');assert.equal(modelLib.formatLabel('11인제'),'11대11');
  assert.ok(vs.allGames.some(x=>x.id===fut1),'축구 화면에서도 풋살 경기를 찾을 수 있다');
  assert.match(f.s.notifications.find(n=>n.gameId===fut1&&n.title==='새 경기 일정').body,/^\[풋살\]/);
});

test('1.31 풋살 모집글·용병 모집은 풋살 목록에만, 신청 팀은 경기 종목을 그대로 받는다',()=>{
  const {sportView}=modelLib;
  const f=fixture();
  const fut=command(f.s,A,{type:'createGame',teamId:f.a,sport:'futsal',format:'6인제',start:iso(NOW+3*DAY),end:iso(NOW+3*DAY+7200e3),venue:'풋살장',address:'서울 마포구',listing:true},NOW).gameId;
  const soc=game(f.s,f.a,{listing:true,start:NOW+4*DAY});
  command(f.s,A,{type:'openGuests',teamId:f.a,gameId:fut,needed:2});
  const v=visibleState(f.s,B.id,f.b);
  assert.deepEqual(sportView(v,'futsal').listings.map(x=>x.id),[fut]);
  assert.deepEqual(sportView(v,'soccer').listings.map(x=>x.id),[soc]);
  assert.equal(sportView(v,'futsal').guestListings.length,1);assert.equal(sportView(v,'soccer').guestListings.length,0);
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId:fut});
  const va=visibleState(f.s,A.id,f.a);
  assert.equal(sportView(va,'futsal').requests.length,1);assert.equal(sportView(va,'soccer').requests.length,0,'받은 신청도 종목별');
  command(f.s,A,{type:'acceptMatch',teamId:f.a,gameId:fut,requestId:f.s.requests[0].id});
  assert.equal(sideOf(f.s,fut,f.b).needed,6,'상대 팀 참여 인원도 풋살 형식대로');
  assert.deepEqual(sportView(visibleState(f.s,B.id,f.b),'futsal').games.map(x=>x.id),[fut],'상대 팀 일정에도 풋살로');
});

test('1.32 관심 구장: 같은 구장·종목의 상대팀·용병 모집이 열리면 한 번 알리고, 팀원·차단·다른 종목은 빼며 10곳까지', ()=>{
  const f=fixture();const fan={id:'fan',name:'구장팬'},other={id:'other',name:'풋살만'};
  command(f.s,fan,{type:'readNotifications'});command(f.s,other,{type:'readNotifications'});
  const add=(who,extra)=>command(f.s,who,{type:'addFavVenue',name:'상암 풋살파크',address:'서울 마포구 월드컵북로 400',lat:37.5700,lng:126.8900,...extra});
  add(fan,{sport:'both'});add(other,{sport:'futsal',address:'서울 마포구 월드컵북로  400 '});
  assert.throws(()=>add(fan,{}),/이미 관심 구장/,'같은 구장(좌표 150m 안)은 한 번만');
  const mk=(extra,when=NOW+3*DAY)=>command(f.s,A,{type:'createGame',teamId:f.a,start:iso(when),end:iso(when+7200e3),venue:'상암 풋살파크',address:'서울 마포구 월드컵북로 400',lat:37.5701,lng:126.8901,...extra},NOW).gameId;
  const box=u=>f.s.notifications.filter(n=>n.userId===u&&n.title==='관심 구장 새 모집');
  const soc=mk({listing:true});
  assert.equal(box('fan').length,1,'축구 모집 → 둘 다 고른 사람');assert.equal(box('other').length,0,'풋살만 고른 사람은 축구 모집 알림 없음');
  assert.match(box('fan')[0].body,/상암 풋살파크 · .* · 팀 0 상대팀 모집/);assert.equal(box('fan')[0].to,'matching');
  const fut=mk({sport:'futsal',format:'5인제',listing:true},NOW+4*DAY);
  assert.equal(box('other').length,1);assert.match(box('other')[0].body,/^\[풋살\]/);
  // 닫았다 다시 열어도 같은 경기는 한 번만
  command(f.s,A,{type:'closeListing',teamId:f.a,gameId:soc});command(f.s,A,{type:'openListing',teamId:f.a,gameId:soc});
  assert.equal(box('fan').length,2,'축구 1 + 풋살 1, 다시 열어도 그대로');
  // 용병 모집도 알린다(팀별 한 번)
  command(f.s,A,{type:'openGuests',teamId:f.a,gameId:fut,needed:2});
  assert.equal(box('other').length,2);assert.equal(box('other')[1].to,'invite:'+fut+':'+f.a,'누르면 그 경기 안내 창');assert.match(box('other')[1].body,/용병 모집$/);
  // 1.33 모집을 먼저 열고 나서 관심 구장을 넣은 사람도, 다시 열면 받는다(이미 받은 사람은 또 받지 않는다)
  const late={id:'late',name:'늦게 넣음'};command(f.s,A,{type:'closeGuests',teamId:f.a,gameId:fut});
  add(late,{sport:'futsal'});command(f.s,A,{type:'openGuests',teamId:f.a,gameId:fut,needed:2});
  assert.equal(box('late').length,1,'나중에 넣은 사람은 다시 열 때 받는다');assert.equal(box('other').length,2,'이미 받은 사람은 그대로');
  // 다른 구장·팀원·차단은 빠진다
  const far=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW+6*DAY),end:iso(NOW+6*DAY+7200e3),venue:'다른 구장',address:'서울 강서구 방화동 1',lat:37.56,lng:126.81,listing:true},NOW).gameId;void far;
  assert.equal(box('fan').length,3,'풋살 모집 1개 더(둘 다) — 다른 구장은 없음');
  const blk={id:'blk',name:'차단한 사람'};add(blk,{});command(f.s,blk,{type:'blockTeam',teamId:f.a});
  addPlayer(f.s,f.a,fan);
  mk({listing:true},NOW+8*DAY);assert.equal(box('fan').length,3,'우리 팀 모집은 알리지 않는다');assert.equal(box('blk').length,0,'그 팀을 차단한 사람은 빼기');
  // 최대 10곳·삭제·종목 바꾸기
  const me=f.s.users.find(u=>u.id==='other');
  for(let i=1;i<10;i++)command(f.s,other,{type:'addFavVenue',name:'구장'+i,address:'서울 어딘가 '+i});
  assert.throws(()=>command(f.s,other,{type:'addFavVenue',name:'11번째',address:'서울 11'}),/10곳까지/);
  command(f.s,other,{type:'setFavVenueSport',id:me.favVenues[0].id,sport:'soccer'});assert.equal(me.favVenues[0].sport,'soccer');
  command(f.s,other,{type:'removeFavVenue',id:me.favVenues[0].id});assert.equal(me.favVenues.length,9);
  assert.equal(visibleState(f.s,'other').favVenues.length,9,'내 화면에 내 관심 구장');assert.equal(visibleState(f.s,'fan').favVenues.length,1);
  assert.equal(modelLib.notifyKind({title:'관심 구장 새 모집'}),'venue','알림 설정에서 따로 끌 수 있다');
});

test('1.32 팀 종목: 등록 신청·수정·공개 정보에 종목이 있고, 운영자는 종목별 경기 수를 본다', ()=>{
  const s=blank();command(s,owner,{type:'setupOwner'},NOW-40*DAY);
  const {teamId:fut}=command(s,A,{type:'createTeam',name:'풋살팀',region:'서울',sport:'futsal'});
  assert.equal(s.teams[0].sport,'futsal');assert.equal(s.teams[0].format,'5인제','풋살 팀 기본 형식');
  assert.match(s.notifications.find(n=>n.title==='새로운 팀 등록 요청').body,/^\[풋살\] 풋살팀/);
  assert.throws(()=>command(s,B,{type:'createTeam',name:'x',region:'서울',sport:'basketball'}),/종목/);
  const {teamId:old}=command(s,B,{type:'createTeam',name:'예전팀',region:'서울'});assert.equal(modelLib.teamSportOf(s.teams.find(t=>t.id===old)),'soccer');
  command(s,owner,{type:'approveTeam',teamId:fut});command(s,owner,{type:'approveTeam',teamId:old});
  command(s,A,{type:'editTeam',teamId:fut,name:'풋살팀',region:'서울',sport:'both',format:'4인제'});
  assert.equal(s.teams.find(t=>t.id===fut).sport,'both');assert.equal(s.teams.find(t=>t.id===fut).format,'4인제');
  assert.equal(visibleState(s,'stranger').teams.find(t=>t.id===fut).sport,'both','다른 사람에게도 종목은 보인다');
  const mk=(t,extra,d)=>command(s,t===fut?A:B,{type:'createGame',teamId:t,start:iso(NOW+d*DAY),end:iso(NOW+d*DAY+7200e3),venue:'구장',address:'서울',external:'외부',...extra},NOW);
  mk(fut,{sport:'futsal',format:'5인제'},3);mk(fut,{},4);mk(old,{sport:'futsal',format:'6인제'},3);
  const st=visibleState(s,owner.id).adminStats;assert.deepEqual(st.games,{total:3,soccer:1,futsal:2});
  assert.equal(visibleState(s,A.id).adminStats,null,'운영자만');
  assert.equal(modelLib.defaultSport([],NOW,'futsal'),'futsal','경기가 없으면 팀 종목');
});

test('1.33 용병 가능 등록: 30일 안 3개까지, 운영진만 목록을 보고, 용병 모집을 연 경기로 한 번 초대, 맞는 모집이 열리면 알림', ()=>{
  const {kstDayOf}=modelLib;
  const f=fixture();const pl={id:'pl',name:'용병러'};command(f.s,pl,{type:'readNotifications'});
  const day=kstDayOf(NOW+3*DAY);
  // 경기는 그 날 한국 시간 저녁 8시(저녁 시간대)
  const start=Date.parse(day+'T20:00:00+09:00');
  const post=(extra)=>command(f.s,pl,{type:'postAvail',day,slots:['eve'],regions:['서울'],sport:'both',note:'MF 가능',...extra});
  assert.throws(()=>post({day:kstDayOf(NOW-DAY)}),/오늘부터/);assert.throws(()=>post({day:kstDayOf(NOW+40*DAY)}),/오늘부터/);
  assert.throws(()=>post({slots:[]}),/시간대/);assert.throws(()=>post({regions:['서울','인천','대전','부산']}),/1~3곳/);
  const {id}=post({});assert.throws(()=>post({}),/이미 올렸어요/);
  post({day:kstDayOf(NOW+4*DAY)});post({day:kstDayOf(NOW+5*DAY)});assert.throws(()=>post({day:kstDayOf(NOW+6*DAY)}),/3개까지/);
  // 목록: 다른 팀 운영진만, 계정 번호·키·몸무게 없이
  const cap=visibleState(f.s,B.id,f.b).availPlayers;assert.equal(cap.length,3);assert.equal(cap[0].name,'용병러');
  const text=JSON.stringify(cap);assert.ok(!text.includes('"pl"'),'계정 번호 안 보냄');assert.ok(!('height' in cap[0])&&!('instagram' in cap[0]));
  const m=addPlayer(f.s,f.a,{id:'mem',name:'일반팀원'});void m;
  assert.equal(visibleState(f.s,'mem',f.a).availPlayers.length,0,'일반 팀원은 못 본다');
  assert.equal(visibleState(f.s,'pl').myAvail.length,3,'내 등록은 내가 본다');
  // 초대: 용병 모집이 열린 경기만, 한 번만
  const gameId=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(start),end:iso(start+7200e3),venue:'상암 풋살파크',address:'서울 마포구',region:'서울',external:'외부'},NOW).gameId;
  assert.throws(()=>command(f.s,A,{type:'inviteAvail',teamId:f.a,gameId,availId:id}),/용병 모집을 열어/);
  command(f.s,A,{type:'openGuests',teamId:f.a,gameId,needed:2});
  const alert=f.s.notifications.filter(n=>n.userId==='pl'&&n.title==='용병 모집 알림');assert.equal(alert.length,1,'맞는 모집이 열리면 알림');assert.equal(alert[0].to,'invite:'+gameId+':'+f.a);
  command(f.s,A,{type:'inviteAvail',teamId:f.a,gameId,availId:id});
  const inv=f.s.notifications.filter(n=>n.userId==='pl'&&n.title==='용병 초대');assert.equal(inv.length,1);assert.match(inv[0].body,/팀 0에서 .* 용병으로 초대/);assert.equal(inv[0].to,'invite:'+gameId+':'+f.a,'초대 알림은 그 경기 신청 창으로');
  assert.throws(()=>command(f.s,A,{type:'inviteAvail',teamId:f.a,gameId,availId:id}),/이미 초대/);
  assert.throws(()=>command(f.s,{id:'mem',name:'일반팀원'},{type:'inviteAvail',teamId:f.a,gameId,availId:id}),/권한/,'운영진만');
  // 초대받은 선수는 기존 용병 신청으로 들어온다
  command(f.s,pl,{type:'applyGuest',teamId:f.a,gameId,name:'용병러',position:'MF',number:8});
  assert.equal(f.s.guests.filter(x=>x.userId==='pl').length,1);
  // 차단한 팀은 초대 못 함, 지우기, 날짜가 지나면 정리
  command(f.s,pl,{type:'blockTeam',teamId:f.b});
  assert.equal(visibleState(f.s,B.id,f.b).availPlayers.length,0,'나를 차단한 선수는 목록에 없다');
  command(f.s,pl,{type:'removeAvail',id});assert.equal(visibleState(f.s,'pl').myAvail.length,2);
  modelLib.prune(f.s,NOW+10*DAY);assert.equal((f.s.users.find(u=>u.id==='pl').avail??[]).length,0,'날짜 지나면 지움');
});

test('1.34 골 시간은 넣은 골 수까지 1~150분, 경기 영상은 유튜브 주소만 운영진이 넣는다', ()=>{
  const {goalMinutes,youtubeUrl}=modelLib;
  assert.deepEqual(goalMinutes("34, 12'",2),{minutes:[12,34]});assert.deepEqual(goalMinutes('',2),{});
  assert.throws(()=>goalMinutes('10 20 30',2),/골 수보다/);assert.throws(()=>goalMinutes('0',1),/1~150/);assert.throws(()=>goalMinutes('abc',1),/1~150/);
  assert.equal(youtubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10'),'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(youtubeUrl('https://youtu.be/dQw4w9WgXcQ?si=x'),'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(youtubeUrl('https://m.youtube.com/shorts/abcDEF12345'),'https://youtu.be/abcDEF12345');
  for(const bad of ['http://youtu.be/dQw4w9WgXcQ','https://evil.com/watch?v=dQw4w9WgXcQ','javascript:alert(1)','https://youtube.com/'])assert.throws(()=>youtubeUrl(bad),/유튜브/);
  // 경기 기록에 골 시간이 같이 저장된다
  const f=fixture();const p1=addPlayer(f.s,f.a,{id:'p1',name:'선수1'});
  const start=NOW-2*DAY;const gameId=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(start),end:iso(start+7200e3),venue:'구장',address:'서울',external:'외부 FC'},start-DAY).gameId;
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId});const z=sideOf(f.s,gameId,f.a);
  command(f.s,A,{type:'attendance',teamId:f.a,gameId,values:Object.fromEntries(rosterFor(f.s,z,f.s.games.find(g=>g.id===gameId)).map(x=>[x.id,true]))});
  command(f.s,A,{type:'matchRecord',teamId:f.a,gameId,values:{[p1.id]:{goals:2,assists:0,minutes:'55, 12'}},opponent:1});
  assert.deepEqual(z.records[p1.id],{goals:2,assists:0,minutes:[12,55]});
  assert.throws(()=>command(f.s,A,{type:'matchRecord',teamId:f.a,gameId,values:{[p1.id]:{goals:1,assists:0,minutes:'5,6'}},opponent:1}),/골 수보다/);
  // 영상 링크: 운영진만, 팀별로
  command(f.s,A,{type:'setGameVideo',teamId:f.a,gameId,url:'https://youtu.be/dQw4w9WgXcQ'});assert.equal(z.video,'https://youtu.be/dQw4w9WgXcQ');
  assert.throws(()=>command(f.s,{id:'p1',name:'선수1'},{type:'setGameVideo',teamId:f.a,gameId,url:'https://youtu.be/dQw4w9WgXcQ'}),/권한/);
  command(f.s,A,{type:'setGameVideo',teamId:f.a,gameId,url:''});assert.equal(z.video,undefined,'비우면 지운다');
});

test('1.35 골 기록: 골마다 득점자·도움·분, 선수별 골·도움 수를 넘지 못하고 분은 선수 기록에도 남는다', ()=>{
  const f=fixture();const p1=addPlayer(f.s,f.a,{id:'p1',name:'선수1'}),p2=addPlayer(f.s,f.a,{id:'p2',name:'선수2'});
  const start=NOW-2*DAY;const gameId=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(start),end:iso(start+7200e3),venue:'구장',address:'서울',external:'외부 FC'},start-DAY).gameId;
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId});const z=sideOf(f.s,gameId,f.a);
  command(f.s,A,{type:'attendance',teamId:f.a,gameId,values:Object.fromEntries(rosterFor(f.s,z,f.s.games.find(g=>g.id===gameId)).map(x=>[x.id,true]))});
  const rec=(values,goalLog)=>command(f.s,A,{type:'matchRecord',teamId:f.a,gameId,values,goalLog,opponent:0});
  const values={[p1.id]:{goals:2,assists:0},[p2.id]:{goals:1,assists:1}};
  rec(values,[{by:p1.id,assist:p2.id,min:30},{by:p1.id,min:5},{by:p2.id}]);
  assert.deepEqual(z.goalLog,[{by:p1.id,min:5},{by:p1.id,assist:p2.id,min:30},{by:p2.id}],'분 순서');
  assert.deepEqual(z.records[p1.id].minutes,[5,30]);assert.equal(z.records[p2.id].minutes,undefined);
  assert.throws(()=>rec(values,[{by:p1.id},{by:p1.id},{by:p1.id}]),/득점자/,'골 수보다 많이');
  assert.throws(()=>rec(values,[{by:p1.id,assist:p1.id}]),/도움 선수/,'자기 골에 자기 도움');
  assert.throws(()=>rec(values,[{by:p2.id,assist:p1.id}]),/도움 선수/,'도움 수 0인 선수');
  assert.throws(()=>rec(values,[{by:p1.id,min:200}]),/1~150/);
  rec(values);assert.equal(z.goalLog.length,3,'골 기록 칸 없이 저장해도 수가 맞으면 그대로');
  rec({[p1.id]:{goals:1,assists:0},[p2.id]:{goals:0,assists:0}});assert.equal(z.goalLog,undefined,'수가 어긋나면 지운다');
});

test('1.35 경기 뒤 순서: 점수만 먼저 올리고 상대가 확인하면 개인 기록(골·도움·골 기록)을 넣는다',()=>{
  const f=matchFixture();const p1=addPlayer(f.s,f.a,{id:'o1',name:'하나'}),p2=addPlayer(f.s,f.a,{id:'o2',name:'둘'});
  const g=f.s.games.find(x=>x.id===f.gameId);const later=Date.parse(g.end)+3600e3;
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:f.gameId},later);
  const z=sideOf(f.s,f.gameId,f.a);
  command(f.s,A,{type:'attendance',teamId:f.a,gameId:f.gameId,values:Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,true]))},later);
  const recs=()=>command(f.s,A,{type:'records',teamId:f.a,gameId:f.gameId,values:{[p1.id]:{goals:2,assists:0},[p2.id]:{goals:0,assists:1}},ownGoals:0,unknownGoals:0,goalLog:[{by:p1.id,assist:p2.id,min:12},{by:p1.id,min:40}]},later);
  assert.throws(recs,/결과 확정 후/,'점수 확정 전에는 개인 기록을 못 넣는다');
  const ours=g.home===f.a;
  command(f.s,A,{type:'result',teamId:f.a,gameId:f.gameId,own:2,opponent:1},later);
  assert.equal(g.resultProposal.status,'pending');
  const n=f.s.notifications.filter(x=>x.teamId===f.b&&x.gameId===f.gameId).at(-1);assert.match(n.title,/결과 확인 요청/,'상대팀에 확인 요청');
  command(f.s,B,{type:'confirmResult',teamId:f.b,gameId:f.gameId,revision:g.resultProposal.revision,agree:true},later);
  assert.equal(g.result.status,'confirmed');assert.equal(ours?g.result.a:g.result.b,2);
  const back=f.s.notifications.filter(x=>x.teamId===f.a&&x.gameId===f.gameId).at(-1);assert.match(back.body,/개인 기록/,'확정되면 개인 기록을 넣으라고 알린다');
  recs();
  assert.equal(z.recordsFinal,true);assert.deepEqual(z.records[p1.id].minutes,[12,40]);
  assert.deepEqual(z.goalLog,[{by:p1.id,assist:p2.id,min:12},{by:p1.id,min:40}]);
  assert.equal(g.result.status,'confirmed','개인 기록을 넣어도 확정 점수는 그대로');
});

test('1.35.1 알림을 누르면 그 창으로: 결과 확인 요청·확정은 경기 기록 탭, 정정 요청은 그 경기, 참여 투표 알림은 그 경기, 문의 답변은 문의 창',()=>{
  const f=matchFixture();const g=f.s.games.find(x=>x.id===f.gameId);const later=Date.parse(g.end)+3600e3;
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:f.gameId},later);
  command(f.s,A,{type:'result',teamId:f.a,gameId:f.gameId,own:1,opponent:0},later);
  const ask=f.s.notifications.filter(n=>n.teamId===f.b&&n.title==='경기 결과 확인 요청').at(-1);
  assert.equal(ask.to,'game:'+f.gameId+':record');assert.equal(ask.gameId,f.gameId);
  command(f.s,B,{type:'confirmResult',teamId:f.b,gameId:f.gameId,revision:g.resultProposal.revision,agree:true},later);
  assert.equal(f.s.notifications.filter(n=>n.teamId===f.a&&n.title==='경기 결과 확정').at(-1).to,'game:'+f.gameId+':record');
  command(f.s,A,{type:'correctRequest',teamId:f.a,gameId:f.gameId,message:'골 수가 달라요'},later);
  const cr=f.s.notifications.filter(n=>n.title==='기록 정정 요청').at(-1);assert.equal(cr.to,'game:'+f.gameId+':record');assert.equal(cr.gameId,f.gameId);
  command(f.s,A,{type:'correctRequest',teamId:f.a,gameId:'없는경기',message:'x'},later);
  assert.equal(f.s.notifications.filter(n=>n.title==='기록 정정 요청').at(-1).to,'records','다른 팀 경기면 기록 화면');
});

// 1.36 팀킥 매칭 경기 하나를 끝내고 점수까지 두 팀이 확인한다(start 는 과거).
function playedMatch(f,start,own,opp,{attend=null}={}){
  const gameId=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(start),end:iso(start+7200e3),venue:'축구장',address:'서울 마포구',external:'',listing:true},start-DAY).gameId;
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId},start-DAY+60e3);
  command(f.s,A,{type:'acceptMatch',teamId:f.a,gameId,requestId:f.s.requests.find(r=>r.gameId===gameId).id},start-DAY+120e3);
  const later=start+7200e3+60e3,g=f.s.games.find(x=>x.id===gameId);
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId},later);
  if(attend){const z=sideOf(f.s,gameId,f.a);command(f.s,A,{type:'attendance',teamId:f.a,gameId,values:Object.fromEntries(rosterFor(f.s,z,g).map(x=>[x.id,attend.includes(x.id)]))},later)}
  command(f.s,A,{type:'result',teamId:f.a,gameId,own,opponent:opp},later);
  command(f.s,B,{type:'confirmResult',teamId:f.b,gameId,revision:g.resultProposal.revision,agree:true},later);
  return gameId;
}

test('1.36 팀 랭킹: 매칭 + 점수 확인 경기만, 승률은 3경기 이상, 지역별·전국',()=>{
  const f=fixture();const h=3600e3;
  playedMatch(f,NOW-30*h,2,1);playedMatch(f,NOW-26*h,0,3);
  // 외부 팀 경기는 세지 않는다
  const ext=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW-22*h),end:iso(NOW-20*h),venue:'축구장',address:'서울',external:'외부 FC'},NOW-2*DAY).gameId;
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:ext},NOW-19*h);command(f.s,A,{type:'result',teamId:f.a,gameId:ext,own:9,opponent:0},NOW-19*h);
  let r=teamRankings(f.s,NOW)[''].year;
  assert.equal(r.winRate.length,0,'2경기면 승률 없음');
  assert.deepEqual(r.goals.map(x=>[x.id,x.value]),[[f.b,4],[f.a,2]],'외부 경기 9골은 안 셈');
  playedMatch(f,NOW-16*h,1,1);
  r=teamRankings(f.s,NOW)[''].year;
  assert.equal(TEAM_RANK_MIN,3);
  const a=r.winRate.find(x=>x.id===f.a),b=r.winRate.find(x=>x.id===f.b);
  assert.equal(a.value,33);assert.equal(b.value,33);assert.equal(a.played,3);assert.equal(a.draws,1);
  assert.deepEqual(teamRankings(f.s,NOW)['서울'].year.wins.map(x=>x.id).sort(),[f.a,f.b].sort(),'지역(서울) 판');
  // 확인 전(대기) 점수는 안 센다
  const pend=command(f.s,A,{type:'createGame',teamId:f.a,start:iso(NOW-12*h),end:iso(NOW-10*h),venue:'축구장',address:'서울',external:'',listing:true},NOW-2*DAY).gameId;
  command(f.s,B,{type:'applyMatch',teamId:f.b,gameId:pend},NOW-2*DAY+1);command(f.s,A,{type:'acceptMatch',teamId:f.a,gameId:pend,requestId:f.s.requests.find(x=>x.gameId===pend).id},NOW-2*DAY+2);
  command(f.s,A,{type:'completeGame',teamId:f.a,gameId:pend},NOW-9*h);command(f.s,A,{type:'result',teamId:f.a,gameId:pend,own:5,opponent:0},NOW-9*h);
  assert.equal(teamRankings(f.s,NOW)[''].year.goals.find(x=>x.id===f.a).value,3,'확인 전 5골은 안 셈');
  const v=visibleState(f.s,A.id,f.a);assert.ok(v.teamRanks&&v.teamRanks[''],'화면 상태에 팀 랭킹');
});

test('1.36 마이 케미: 골 기록의 도움 파트너, 같이 뛴 승률(3경기 이상), 다른 팀이어도 같은 계정이면 합산',()=>{
  const f=fixture();const h=3600e3;
  const me={id:'chem-me',name:'나'},pal={id:'chem-pal',name:'단짝'},bad={id:'chem-bad',name:'불운'};
  const m1=addPlayer(f.s,f.a,me),p1=addPlayer(f.s,f.a,pal),b1=addPlayer(f.s,f.a,bad);
  // 같은 계정이 다른 팀(C)에서도 함께 뛴다
  const joinC=(actor)=>{command(f.s,actor,{type:'joinTeam',teamId:f.c,name:actor.name,position:'MF',number:9},NOW-20*DAY);const m=f.s.members.find(x=>x.teamId===f.c&&x.userId===actor.id);command(f.s,C,{type:'approveMember',teamId:f.c,memberId:m.id},NOW-20*DAY);return m};
  const m2=joinC(me),p2=joinC(pal);
  const g1=playedMatch(f,NOW-40*h,2,0,{attend:[m1.id,p1.id]});
  const g2=playedMatch(f,NOW-36*h,1,0,{attend:[m1.id,p1.id,b1.id]});
  playedMatch(f,NOW-32*h,0,2,{attend:[m1.id,b1.id]});
  playedMatch(f,NOW-28*h,0,1,{attend:[m1.id,b1.id]});
  const rec=(gameId,values,goalLog)=>command(f.s,A,{type:'records',teamId:f.a,gameId,values,ownGoals:0,unknownGoals:0,goalLog},NOW);
  rec(g1,{[m1.id]:{goals:2,assists:0},[p1.id]:{goals:0,assists:2}},[{by:m1.id,assist:p1.id,min:10},{by:m1.id,assist:p1.id,min:20}]);
  rec(g2,{[m1.id]:{goals:0,assists:1},[p1.id]:{goals:1,assists:0}},[{by:p1.id,assist:m1.id,min:5}]);
  // C 팀 자체전: 같은 편이면 같이 이긴 경기로, 골 기록도 합산
  const ig=command(f.s,C,{type:'createGame',teamId:f.c,kind:'intra',squads:2,start:iso(NOW-20*h),end:iso(NOW-18*h),venue:'축구장',address:'서울'},NOW-2*DAY).gameId;
  const zc=sideOf(f.s,ig,f.c),gc=f.s.games.find(x=>x.id===ig);
  command(f.s,C,{type:'completeGame',teamId:f.c,gameId:ig},NOW-17*h);
  command(f.s,C,{type:'attendance',teamId:f.c,gameId:ig,values:Object.fromEntries(rosterFor(f.s,zc,gc).map(x=>[x.id,[m2.id,p2.id].includes(x.id)]))},NOW-17*h);
  command(f.s,C,{type:'squads',teamId:f.c,gameId:ig,assign:{[m2.id]:0,[p2.id]:0}},NOW-17*h);
  command(f.s,C,{type:'matchRecord',teamId:f.c,gameId:ig,values:{[m2.id]:{goals:1,assists:0},[p2.id]:{goals:0,assists:1}},extra:[0,0],goalLog:[{by:m2.id,assist:p2.id,min:3}]},NOW-17*h);
  const c=myChem(f.s,me.id,'soccer');
  assert.equal(c.scored,3);assert.deepEqual(c.assistFrom.map(x=>[x.name,x.n,x.share]),[['단짝',3,100]],'두 팀 합산');
  assert.deepEqual(c.assistTo.map(x=>[x.name,x.n]),[['단짝',1]]);
  assert.equal(CHEM_MIN,3);
  assert.deepEqual(c.best.map(x=>[x.name,x.played,x.wins]),[['단짝',3,3],['불운',3,1]],'A팀 2경기 + C팀 자체전 같은 편 1경기');
  assert.deepEqual(c.worst.map(x=>[x.name,x.played,x.losses]),[['불운',3,2]]);
  assert.ok(!JSON.stringify(c).includes('chem-pal'),'다른 사람 계정 번호는 안 보낸다');
  assert.equal(visibleState(f.s,me.id,f.a).chem.best.length,2,'화면 상태에 케미');
});

// --- 1.38 서비스 관리 가입자 통계 ---
test('1.38 가입자 통계: 숫자만, 한국 날짜 기준 기간, 마지막 접속은 날짜만·하루 한 번',async()=>{
  const db=localDatabase();
  const T=Date.parse('2026-10-20T03:00:00Z'),D=864e5; // 한국 시각 10/20 낮 12시
  const sign=(email,at)=>auth.signUp({agree:true,adult:true,email,name:'가입자',password:'teamkick-1234'},'',at);
  const old=await sign('old@t.test',T-40*D),mid=await sign('mid@t.test',T-3*D),today=await sign('today@t.test',T);
  const g=await auth.signInWithSocial('google','g-1','구글 회원',T-10*D);
  await auth.signInWithKakao('k-1','카카오 회원',T-D);
  await auth.currentUser(cookieRequest(old.token),T-40*D);
  await auth.currentUser(cookieRequest(g.token),T-10*D);
  await auth.currentUser(cookieRequest(mid.token),T-2*D);
  await auth.currentUser(cookieRequest(today.token),T);
  const seen=db.prepare('SELECT seen_on FROM accounts WHERE id=?').get(today.user.userId).seen_on;
  assert.equal(seen,'2026-10-20','시각 없이 한국 날짜만');
  db.prepare("INSERT INTO push_subs(id,account_id,endpoint,p256dh,auth,at) VALUES('p1',?,'https://push.test/1','k','a',?),('p2',?,'https://push.test/2','k','a',?)").run(today.user.userId,iso(T),today.user.userId,iso(T));
  const s=await auth.accountStats(T);
  assert.deepEqual(s,{total:5,new1:1,new7:3,new30:4,active1:1,active7:2,active30:3,kakao:1,naver:0,google:1,apple:0,local:3,push:1});
  assert.ok(Object.values(s).every(x=>typeof x==='number'),'이름·이메일 없이 숫자만');
  // 한국 날짜 경계: UTC 로는 10/20 16시지만 한국은 10/21 새벽 1시다.
  await auth.currentUser(cookieRequest(mid.token),Date.parse('2026-10-20T16:00:00Z'));
  assert.equal(db.prepare('SELECT seen_on FROM accounts WHERE id=?').get(mid.user.userId).seen_on,'2026-10-21','UTC 자정이 아니라 한국 날짜로 넘어간다');
  db.close();
});

test('1.38 가입자 통계는 운영자 화면에만 실린다',async()=>{
  localDatabase();const {s}=fixture();addPlayer(s,s.teams[0].id);
  await repository.commit(blank(),s,0);
  globalThis.__teamkickTestUserStats={total:7,push:2};
  globalThis.__teamkickTestIdentity={userId:owner.id,fullName:owner.name,verified:true,provider:'local'};
  const mine=await (await api.GET(new Request('https://teamkick.test/api/app'))).json();
  assert.equal(mine.userStats.total,7);
  assert.equal(mine.userStats.inTeam,new Set(s.members.filter(m=>m.status==='active').map(m=>m.userId)).size,'팀에 들어간 사람은 활동 중인 팀원 수');
  for(const who of [A,member]){
    globalThis.__teamkickTestIdentity={userId:who.id,fullName:who.name,verified:true,provider:'local'};
    const out=await (await api.GET(new Request('https://teamkick.test/api/app'))).json();
    assert.equal(out.userStats,null,who.name+'에게는 가입자 통계를 보내지 않는다');
  }
  delete globalThis.__teamkickTestUserStats;globalThis.__teamkickTestIdentity=null;
});

// --- 1.39 Apple로 로그인 ---
const APPLE_VARS=async()=>{
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const der=Buffer.from(await crypto.subtle.exportKey('pkcs8',pair.privateKey)).toString('base64');
  const pem='-----BEGIN PRIVATE KEY-----\n'+der.match(/.{1,64}/g).join('\n')+'\n-----END PRIVATE KEY-----';
  return {pair,pem,vars:{APPLE_SERVICE_ID:'kr.co.teamkick.web',APPLE_TEAM_ID:'TEAM123456',APPLE_KEY_ID:'KEY1234567',APPLE_PRIVATE_KEY:pem}};
};
async function withApple(vars,run){
  const env=globalThis.__teamkickTestEnv;Object.assign(env,vars);
  try{return await run()}finally{for(const k of Object.keys(vars))delete env[k]}
}
const fakeIdToken=claims=>'h.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.s';

test('1.39 Apple 로그인은 네 값이 다 있어야 켜지고, 이름·이메일을 요청하지 않는다',async()=>{
  const {vars}=await APPLE_VARS();
  assert.equal(apple.appleReady(),false);
  assert.throws(()=>apple.appleAuthorizeUrl('https://teamkick.co.kr','s'),/설정되지 않았어요/);
  for(const k of Object.keys(vars)){
    const some={...vars};delete some[k];
    await withApple(some,()=>assert.equal(apple.appleReady(),false,k+' 가 빠지면 꺼져 있어야 한다'));
  }
  await withApple(vars,()=>{
    assert.equal(apple.appleReady(),true);
    const u=new URL(apple.appleAuthorizeUrl('https://teamkick.co.kr','state-a'));
    assert.equal(u.origin+u.pathname,'https://appleid.apple.com/auth/authorize');
    assert.equal(u.searchParams.get('client_id'),'kr.co.teamkick.web');
    assert.equal(u.searchParams.get('redirect_uri'),'https://teamkick.co.kr/api/apple');
    assert.equal(u.searchParams.get('state'),'state-a');
    assert.equal(u.searchParams.get('response_mode'),'query','scope 가 없어야 GET 으로 돌아와 쿠키 확인이 된다');
    assert.equal(u.searchParams.get('scope'),null,'이름·이메일을 요청하지 않는다');
  });
});

test('1.39 Apple client_secret 은 .p8 키로 서명한 5분짜리 ES256 JWT 다',async()=>{
  const {pair,pem,vars}=await APPLE_VARS();
  // 비밀 변수 입력 창에 줄바꿈이 \n 글자로 들어간 경우도 받아 준다.
  for(const key of [pem,pem.replace(/\n/g,'\\n')]){
    await withApple({...vars,APPLE_PRIVATE_KEY:key},async()=>{
      const now=Date.UTC(2026,11,14,3,0,0);
      const jwt=await apple.appleClientSecret(now);
      const [h,p,sig]=jwt.split('.');
      assert.deepEqual(JSON.parse(Buffer.from(h,'base64url')),{alg:'ES256',kid:'KEY1234567',typ:'JWT'});
      const body=JSON.parse(Buffer.from(p,'base64url'));
      assert.equal(body.iss,'TEAM123456');assert.equal(body.sub,'kr.co.teamkick.web');
      assert.equal(body.aud,'https://appleid.apple.com');
      assert.equal(body.iat,now/1000);assert.equal(body.exp-body.iat,300);
      const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pair.publicKey,Buffer.from(sig,'base64url'),new TextEncoder().encode(h+'.'+p));
      assert.ok(ok,'공개키로 서명이 맞아야 한다');
    });
  }
  await withApple({...vars,APPLE_PRIVATE_KEY:'-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----'},async()=>
    await assert.rejects(()=>apple.appleClientSecret(),/설정을 확인해야 해요/));
});

test('1.39 Apple id_token 은 발급자·대상·만료를 확인하고 회원 번호만 쓴다',async()=>{
  const {vars}=await APPLE_VARS();
  await withApple(vars,()=>{
    const now=Date.UTC(2026,11,14);
    const good={iss:'https://appleid.apple.com',aud:'kr.co.teamkick.web',exp:now/1000+600,sub:'001234.abcdef.0123',email:'x@privaterelay.appleid.com'};
    assert.deepEqual(apple.readAppleIdToken(fakeIdToken(good),now),{id:'001234.abcdef.0123',nickname:'팀원'},'이메일은 쓰지 않는다');
    for(const bad of [{...good,aud:'other.app'},{...good,iss:'https://evil.example'},{...good,exp:now/1000-1},{...good,sub:''}])
      assert.throws(()=>apple.readAppleIdToken(fakeIdToken(bad),now),/가져오지 못했어요/);
    assert.throws(()=>apple.readAppleIdToken('garbage',now),/가져오지 못했어요/);
  });
});

test('1.39 Apple 토큰 교환·연결 끊기 요청 모양',async()=>{
  const {vars}=await APPLE_VARS();const real=globalThis.fetch;const calls=[];
  await withApple(vars,async()=>{
    try{
      const id=fakeIdToken({iss:'https://appleid.apple.com',aud:'kr.co.teamkick.web',exp:Date.now()/1000+600,sub:'apple-sub-1'});
      globalThis.fetch=async(url,init)=>{calls.push({url:String(url),body:new URLSearchParams(init.body)});return {ok:true,status:200,json:async()=>({access_token:'AT',id_token:id})}};
      const out=await apple.appleExchange('CODE','https://teamkick.co.kr');
      assert.deepEqual(out,{accessToken:'AT',person:{id:'apple-sub-1',nickname:'팀원'}});
      assert.equal(calls[0].url,'https://appleid.apple.com/auth/token');
      assert.equal(calls[0].body.get('grant_type'),'authorization_code');
      assert.equal(calls[0].body.get('code'),'CODE');
      assert.equal(calls[0].body.get('redirect_uri'),'https://teamkick.co.kr/api/apple');
      assert.equal(calls[0].body.get('client_secret').split('.').length,3);
      assert.equal(await unlinkLib.unlink('apple','AT'),true);
      assert.equal(calls[1].url,'https://appleid.apple.com/auth/revoke');
      assert.equal(calls[1].body.get('token'),'AT');
      assert.equal(calls[1].body.get('token_type_hint'),'access_token');
      globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({access_token:'AT'})});
      await assert.rejects(()=>apple.appleExchange('CODE','https://teamkick.co.kr'),/실패했어요/,'id_token 이 없으면 실패');
      globalThis.fetch=async()=>({ok:false,status:400,json:async()=>({error:'invalid_grant'})});
      await assert.rejects(()=>apple.appleExchange('CODE','https://teamkick.co.kr'),/실패했어요/);
      assert.equal(await unlinkLib.unlink('apple','AT'),false);
    }finally{globalThis.fetch=real}
  });
});

test('1.39 Apple 가입도 동의 화면을 거치고, 같은 번호면 같은 계정이다',async()=>{
  const t=await auth.startSocialSignup('apple','apple-sub-9','팀원');
  assert.ok(t);
  const a=await auth.signInWithSocial('apple','apple-sub-9','팀원');
  const b=await auth.signInWithSocial('apple','apple-sub-9','다른 이름');
  assert.equal(a.user.userId,b.user.userId);
  assert.equal(await auth.socialAccountId('apple','apple-sub-9'),a.user.userId);
  assert.equal(await auth.socialAccountId('google','apple-sub-9'),null,'제공자가 다르면 다른 사람');
  assert.ok(legal.PRIVACY.includes('Apple (미국)'),'국외 이전에 Apple 이 적혀 있어야 한다');
  assert.ok(legal.PRIVACY.includes('Apple: 아이폰 설정'),'연결 끊는 방법이 적혀 있어야 한다');
  assert.ok(legal.DELETE_GUIDE.includes('Apple'),'계정 삭제 안내에도 적혀 있어야 한다');
});

// 아이폰 앱 로그인 넘김(T113). 코드가 새어도 verifier 없이는 못 쓰고, 2분이 지나거나 한 글자라도 바뀌면 거절한다.
test('아이폰 앱 로그인 넘김 코드는 verifier 가 맞고 2분 안일 때만 풀린다',async()=>{
  const old=globalThis.__teamkickTestEnv.DB;localDatabase();
  try{
    const verifier='v'.repeat(10)+'_-'+'A1b2C3d4E5'.repeat(4);
    const challenge=Buffer.from(createHash('sha256').update(verifier).digest()).toString('base64url');
    assert.equal(challenge.length,43);
    const code=await handoff.makeHandoff('google','sub-1','홍길동',challenge,NOW);
    assert.match(code,/^[A-Za-z0-9_-]+$/);
    assert.ok(!code.includes('sub-1')&&!Buffer.from(code,'base64url').toString().includes('sub-1'),'회원 번호가 코드에 그대로 보이면 안 된다');
    assert.deepEqual(await handoff.redeemHandoff(code,verifier,NOW+60e3),{provider:'google',subject:'sub-1',name:'홍길동'});
    await assert.rejects(handoff.redeemHandoff(code,verifier.replace(/^v/,'w'),NOW),e=>e.status===403,'다른 verifier');
    await assert.rejects(handoff.redeemHandoff(code,verifier,NOW+121e3),e=>e.status===400,'2분 지남');
    const t=code.slice(0,20)+(code[20]==='A'?'B':'A')+code.slice(21);
    await assert.rejects(handoff.redeemHandoff(t,verifier,NOW),e=>e.status===400,'바뀐 코드');
    await assert.rejects(handoff.makeHandoff('google','sub-1','x','짧음',NOW),e=>e.status===400);
  }finally{globalThis.__teamkickTestEnv.DB=old}
});
test('앱 로그인 쿠키는 올바른 challenge 일 때만 두고, 앱 주소로 돌려보낼 때 지운다',()=>{
  const ch='a'.repeat(43);
  assert.match(handoff.appStartCookie(new URL('https://teamkick.co.kr/api/google?app='+ch)),/^teamkick_app=a{43}; Path=\/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600$/);
  assert.match(handoff.appStartCookie(new URL('https://teamkick.co.kr/api/google')),/^teamkick_app=; .*Max-Age=0$/,'웹 로그인은 남은 앱 쿠키를 지운다');
  assert.match(handoff.appStartCookie(new URL('https://teamkick.co.kr/api/google?app=bad')),/Max-Age=0$/);
  assert.equal(handoff.appChallenge(new Request('https://x/api/google',{headers:{cookie:'a=1; teamkick_app='+ch}})),ch);
  assert.equal(handoff.appChallenge(new Request('https://x/api/google',{headers:{cookie:'teamkick_app=<script>'}})),'');
  assert.equal(handoff.appChallenge(new Request('https://x/api/google?app='+ch)),ch,'시작 단계 오류도 앱으로 돌려보낸다');
  const r=handoff.appRedirect({code:'abc'});
  assert.equal(r.status,302);
  assert.equal(r.headers.get('location'),'teamkick://auth?code=abc');
  assert.match(r.headers.get('set-cookie'),/teamkick_app=; .*Max-Age=0/);
});
