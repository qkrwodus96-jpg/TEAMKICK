import {appleAuthorizeUrl,appleExchange,appleReady,APPLE_STATE_COOKIE} from "@/lib/apple";
import {signInWithSocial,sessionCookie,socialAccountId,startSocialSignup,signupCookie} from "@/lib/auth";
import {ensureSchema} from "@/lib/schema";
import {AppError} from "@/lib/model";
import {startClose,finishClose,CLOSE_PREFIX} from "@/lib/close-route";
import {appStartCookie,appChallenge,makeHandoff,appRedirect} from "@/lib/handoff";
export const dynamic="force-dynamic";

// Apple로 로그인. 구글·네이버(`lib/social-route.ts`)와 같은 흐름이고, 토큰 교환과 회원 번호 읽기만 다르다.
// Apple 개발자 화면의 Services ID → Return URLs 에 https://teamkick.co.kr/api/apple 을 등록한다.
const stateCookie=(value:string,seconds:number)=>APPLE_STATE_COOKIE+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+seconds;
function cookieValue(header:string|null,name:string){
 for(const part of (header??"").split(";")){const raw=part.trim();if(raw.startsWith(name+"="))return raw.slice(name.length+1)}
 return "";
}

export async function GET(req:Request){
 const url=new URL(req.url),origin=url.origin;
 const fail=(message:string)=>Response.redirect(origin+"/?social="+encodeURIComponent(message),302);
 try{
  await ensureSchema();
  if(!appleReady())throw new AppError("Apple 로그인이 아직 설정되지 않았어요.",503);
  // Apple 화면에서 취소하면 error=user_cancelled_authorize 로 돌아온다.
  if(url.searchParams.get("error"))throw new AppError("Apple 로그인을 취소했어요.",400);
  const code=url.searchParams.get("code");
  if(!code){
   const state=crypto.randomUUID();
   return new Response(null,{status:302,headers:[
    ["Location",appleAuthorizeUrl(origin,state)],["Set-Cookie",stateCookie(state,600)],["Set-Cookie",appStartCookie(url)],["Cache-Control","no-store"]]});
  }
  const sent=url.searchParams.get("state")??"";
  const expected=cookieValue(req.headers.get("cookie"),APPLE_STATE_COOKIE);
  if(!expected||expected!==sent)throw new AppError("로그인 요청을 확인할 수 없어요. 다시 시도해주세요.",403);
  const {accessToken,person}=await appleExchange(code,origin);
  if(expected.startsWith(CLOSE_PREFIX))return await finishClose(req,"apple",person,accessToken);
  const app=appChallenge(req);
  if(app)return appRedirect({code:await makeHandoff("apple",person.id,person.nickname,app)});
  if(!await socialAccountId("apple",person.id)){
   const pending=await startSocialSignup("apple",person.id,person.nickname);
   return new Response(null,{status:302,headers:{Location:origin+"/?signup=apple","Cache-Control":"no-store","Set-Cookie":signupCookie(pending)}});
  }
  const {token}=await signInWithSocial("apple",person.id,person.nickname);
  return new Response(null,{status:302,headers:{Location:origin+"/","Cache-Control":"no-store","Set-Cookie":sessionCookie(token)}});
 }catch(e){
  console.error("TeamKick apple",e instanceof AppError?e.message:e);
  if(appChallenge(req))return appRedirect({error:e instanceof AppError?e.message:"Apple 로그인에 실패했어요. 다시 시도해주세요."});
  return fail(e instanceof AppError?e.message:"Apple 로그인에 실패했어요. 다시 시도해주세요.");
 }
}

// 탈퇴 시작. 화면에서만 부른다(POST, 같은 출처).
export const POST=(req:Request)=>startClose(req,"apple",(origin,state)=>appleAuthorizeUrl(origin,state),stateCookie);
