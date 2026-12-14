import {currentUser,currentUserCached,accountExists,closeAccount,clearedCookie,accountStats} from "@/lib/auth";
import {assertWritable} from "@/lib/migrate";
import {storageReady} from "@/lib/images";
import {placeSearchReady,mapJsKey} from "@/lib/places";
import {mailReady} from "@/lib/mail";
import {load,commit,scopeToken,stamp} from "@/lib/store";
import {applyCommand,visibleState,AppError,iso,prune,setupIncomplete,SETUP_MESSAGE,pushTargets,applyHold,activeSuspension,isOwner,type State} from "@/lib/model";
import {checkOwnerCode} from "@/lib/owner-config";
import {findMessage} from "@/lib/chat-server";
import {ensureSchema} from "@/lib/schema";
import {kakaoReady} from "@/lib/kakao";
import {socialReady} from "@/lib/social";
import {appleReady} from "@/lib/apple";
import {emailSignupEnabled} from "@/lib/signup-policy";
import {wakeDevices,devicesAmong,pushReady} from "@/lib/push";
export const dynamic="force-dynamic";
// 1.24 이 사람 화면이 지켜볼 범위: 공개(pub), 나(u:), 내가 속했거나 가입을 기다리는 팀(t:).
const myScopes=(s:State,uid:string)=>["pub","u:"+uid,...new Set(s.members.filter(m=>m.userId===uid&&["active","pending"].includes(String(m.status))).map(m=>"t:"+m.teamId))].slice(0,20);
const json=(x:any,status=200,cookie?:string,timing?:string)=>Response.json(x,{status,headers:{"Cache-Control":"no-store",...(cookie?{"Set-Cookie":cookie}:{}),...(timing?{"Server-Timing":timing}:{})}});
// 1.24 어디서 시간이 드는지 브라우저 개발자 도구(네트워크 → Timing)에서 보이게 한다. 숫자(ms)만, 내용 없음.
const since=(t:number)=>Math.round(performance.now()-t);
export async function GET(req:Request){try{const t0=performance.now();await ensureSchema();const tSchema=since(t0);const user=await currentUserCached(req);
 // 로그인 전이라도 초대 링크로 왔으면 어느 팀 초대인지(팀 이름만) 알려 준다. 가입 화면에 "OO 팀 초대"를 띄운다.
 if(!user){const token=new URL(req.url).searchParams.get("invite");let invitedTeamName:string|null=null;if(token){const {state}=await load();const inv=state.invites.find(x=>x.id===token&&x.active&&Date.parse(x.expires)>Date.now());const team=inv?state.teams.find(t=>t.id===inv.teamId&&t.status==="active"):null;invitedTeamName=team?.name??null}
  return json({user:null,invitedTeamName,mailReady:mailReady(),emailSignupEnabled:emailSignupEnabled(),kakaoReady:kakaoReady(),googleReady:socialReady("google"),naverReady:socialReady("naver"),appleReady:appleReady()});}const t1=performance.now();const {state,version}=await load({notify:[user.userId]});const tLoad=since(t1);const teamId=new URL(req.url).searchParams.get("team")??undefined;const token=new URL(req.url).searchParams.get("invite");const invite=state.invites.find(x=>x.id===token&&x.active&&Date.parse(x.expires)>Date.now());
 // 기록된 운영자의 계정이 사라졌으면 다시 등록할 수 있어야 한다. 그렇지 않으면 아무도 운영자가 될 수 없다.
 const ownerId=state.settings.find(x=>x.id==="owner")?.userId;
 const ownerMissing=!!ownerId&&ownerId!==user.userId&&!(await accountExists(ownerId));
 // 1.38 서비스 관리 가입자 통계(숫자만). 운영자에게만 싣고, 못 읽어도 화면은 그대로 연다.
 const userStats=isOwner(state,user.userId)?await accountStats().then(x=>({...x,inTeam:new Set(state.members.filter(m=>m.status==="active").map(m=>m.userId)).size})).catch(e=>{console.error("TeamKick user stats",e instanceof Error?e.message:"error");return null}):null;
 const scopes=myScopes(state,user.userId);let tView=0;return json({rev:version,scopes,scopeToken:await scopeToken(scopes),storageReady:storageReady(),ownerMissing,userStats,placeSearchReady:placeSearchReady(),mapKey:mapJsKey(),mailReady:mailReady(),emailSignupEnabled:emailSignupEnabled(),kakaoReady:kakaoReady(),googleReady:socialReady("google"),naverReady:socialReady("naver"),appleReady:appleReady(),needsVerification:mailReady()&&!user.verified,invitedTeam:invite?.teamId??null,user:{id:user.userId,name:state.users.find(x=>x.id===user.userId)?.name??user.fullName??"팀원",provider:user.provider??"local"},...(()=>{const t2=performance.now();const seenState=user.hold&&!state.users.find(x=>x.id===user.userId)?.holdApplied?(()=>{const c=structuredClone(state);applyHold(c,user.userId,user.hold);return c})():state;const out=visibleState(seenState,user.userId,teamId);tView=since(t2);return out})()},200,undefined,`schema;dur=${tSchema}, load;dur=${tLoad}, view;dur=${tView}, total;dur=${since(t0)}`);}catch(e){console.error("TeamKick load",e);return json({error:e instanceof AppError?e.message:setupIncomplete(e)?SETUP_MESSAGE:"데이터를 불러오지 못했어요. 다시 시도해주세요."},e instanceof AppError?e.status:503)}}
export async function POST(req:Request){
 try{
  await ensureSchema();await assertWritable();
  const user=await currentUser(req);if(!user)throw new AppError("먼저 로그인해주세요.",401);
  const origin=req.headers.get("origin");if(origin&&origin!==new URL(req.url).origin)throw new AppError("요청 출처를 확인할 수 없어요.",403);
  if(req.headers.get("sec-fetch-site")==="cross-site")throw new AppError("허용되지 않은 요청이에요.",403);
  const raw=await req.text();if(raw.length>30000)throw new AppError("입력 내용이 너무 커요.",413);let c:any;try{c=JSON.parse(raw)}catch{throw new AppError("입력 형식을 확인해주세요.")}if(!c||typeof c!=="object"||!c.mutationId||typeof c.mutationId!=="string"||c.mutationId.length>100)throw new AppError("요청 정보를 확인해주세요.");
  const setup=c.type==="setupOwner"?await checkOwnerCode(c.code):false;
  // 1.26 채팅 메시지로 차단·신고할 때: 보낸 사람·원문 일부·방은 화면이 보낸 값이 아니라 서버가 메시지 표에서 찾아 넣는다.
  delete c.viaRoom;delete c.authorId;delete c.authorName;
  if(c.type==="chatReported")delete c.excerpt;
  if(typeof c.messageId==="string"&&c.messageId&&["blockUser","report","chatReported"].includes(c.type)){
   const msg=await findMessage(c.messageId.slice(0,80));if(!msg)throw new AppError("메시지를 찾을 수 없어요.",404);
   delete c.memberId;delete c.guestId;
   c.userId=msg.account_id;c.viaRoom=msg.room;c.name=String(msg.name).split(" · ")[0];
   if(c.type==="chatReported"){c.room=msg.room;c.excerpt=msg.deleted?"(삭제된 메시지)":msg.body.slice(0,120);c.authorId=msg.account_id;c.authorName=c.name}
  }
  // 저장 응답에 새 화면 상태를 함께 실어 보낸다. 그래야 화면이 저장 뒤에 다시
  // 읽어올 필요가 없다(왕복 두 번 -> 한 번). 명령에 팀이 없는 경우
  // (알림 읽음 처리 등) 화면이 보고 있던 팀을 viewTeam 으로 알려준다.
  // 명령의 대상 팀(c.teamId)이 먼저다. viewTeam 은 보는 기준일 뿐 권한과 무관하며,
  // visibleState 가 그 팀에 속하지 않은 사용자에게는 어차피 아무것도 주지 않는다.
  const seen=c.teamId||(typeof c.viewTeam==="string"&&c.viewTeam?c.viewTeam:undefined);
  for(let attempt=0;attempt<4;attempt++){
   const {state,version}=await load({notify:[user.userId],chatRoom:c.type==="chatPing"&&typeof c.room==="string"?c.room:undefined});const previous=state.receipts.find(x=>x.id===user.userId+":"+c.mutationId);if(previous)return json({ok:true,output:previous.output,...visibleState(state,user.userId,seen)});
   if(state.audit.filter(x=>x.actor===user.userId&&Date.parse(x.at)>Date.now()-60000).length>=40)throw new AppError("잠시 후 다시 시도해주세요.",429);
   const ownerId=state.settings.find(x=>x.id==="owner")?.userId;
   const ownerReset=c.type==="setupOwner"&&!!ownerId&&ownerId!==user.userId&&!(await accountExists(ownerId));
   const after=structuredClone(state);const output=applyCommand(after,{id:user.userId,name:user.fullName??state.users.find(x=>x.id===user.userId)?.name??"팀원",ownerSetup:setup,ownerReset,verified:!mailReady()||!!user.verified,hold:user.hold},c);
   after.receipts.push({id:user.userId+":"+c.mutationId,output,at:iso()});prune(after);
   try{
    await commit(state,after,version);stamp(after,version+1);
    // 1.29 정지 중 탈퇴면 남은 정지를 로그인 수단(해시)에 남긴다(재가입 때 이어짐).
    if(c.type==="closeAccount"){const sus=activeSuspension(state.users.find(x=>x.id===user.userId));await closeAccount(user.userId,Date.now(),sus?{until:String(sus.until??""),reason:String(sus.reason??"")}:null);return json({ok:true,closed:true},200,clearedCookie())}
    // 저장이 끝난 뒤에만 기기를 깨운다. 실패해도 저장을 되돌리지 않는다.
    // 이번 저장으로 새로 생긴 알림을 받은 사람만 대상이다.
    const had=new Set(state.notifications.map(x=>x.id));
    // 1.17: 알림 설정에서 끈 종류·밤 시간은 폰으로 보내지 않는다(알림함에는 남는다).
    const woken=pushTargets(after,after.notifications.filter(x=>!had.has(x.id)&&x.userId!==user.userId));
    // 실제 알림도 시험 발송과 **똑같이 끝까지 기다린다.** 1.9.3~1.9.6 은 응답을 먼저 돌려주고
    // 나머지를 실행기(waitUntil)에 맡겼는데, 운영 호스트에서 그게 지켜지는지 확인할 방법이
    // 없었고 실제 알림만 안 왔다. 시험 발송은 끝까지 기다려서 늘 됐다. 저장이 조금 늦더라도
    // 확실히 보내는 쪽을 고른다(한 기기 최대 4초, 대개 1초 안).
    // 1.19: 기기 수 세기는 발송과 동시에 돌린다(차례로 하면 저장 응답이 그만큼 늦었다).
    const [delivery,devices]=woken.length?await Promise.all([wakeDevices(woken).catch(e=>{console.error("TeamKick push",e);return null}),pushReady()?devicesAmong(woken).catch(()=>-1):Promise.resolve(0)]):[null,0];
    // 알림이 몇 명에게 갔고, 폰 알림을 켠 사람이 몇 명이고, 푸시 서버가 몇 통을 받았는지(숫자만).
    // 실패가 있으면 첫 실패의 푸시 서버와 답(상태 번호)만 붙인다 — 누구인지는 담지 않는다.
    const bad=delivery?.results?.find(r=>!r.ok);
    const pushed=woken.length?{people:woken.length,withDevice:devices,
     sent:delivery?.sent??0,failed:delivery?.failed??0,
     ...(bad?{reason:(bad.host||"푸시 서버")+" "+(bad.status||"응답 없음")}:{})}:undefined;
    const scopes=myScopes(after,user.userId);return json({ok:true,output,...(pushed?{pushed}:{}),scopes,scopeToken:await scopeToken(scopes).catch(()=>""),...visibleState(after,user.userId,seen)});
   }catch(e){if(String(e).includes("revision_matches")||String(e).includes("CHECK constraint")){if(attempt<3)continue;throw new AppError("다른 변경이 먼저 저장되었어요. 새로고침 후 다시 시도해주세요.",409)}throw e}
  }
 }catch(e){console.error("TeamKick mutation",e instanceof AppError?e.message:e);return json({error:e instanceof AppError?e.message:setupIncomplete(e)?SETUP_MESSAGE:"저장하지 못했어요. 입력 내용을 유지한 채 다시 시도해주세요."},e instanceof AppError?e.status:503)}
 return json({error:"저장 요청을 다시 시도해주세요."},409);
}
