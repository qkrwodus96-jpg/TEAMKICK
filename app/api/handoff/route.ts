import {redeemHandoff} from "@/lib/handoff";
import {signInWithSocial,signInWithKakao,sessionCookie,socialAccountId,startSocialSignup,signupCookie,SOCIAL_PROVIDERS} from "@/lib/auth";
import {ensureSchema} from "@/lib/schema";
import {AppError} from "@/lib/model";
export const dynamic="force-dynamic";

// 아이폰 앱이 시스템 로그인 창에서 받은 넘김 코드를 앱 화면에서 쓰는 곳(lib/handoff.ts).
// 결과는 웹 로그인 콜백과 같다: 이미 가입한 사람은 로그인, 처음 온 사람은 약관 동의 화면.
export async function GET(req:Request){
 const url=new URL(req.url),origin=url.origin;
 try{
  await ensureSchema();
  const {provider,subject,name}=await redeemHandoff(url.searchParams.get("code")??"",url.searchParams.get("verifier")??"");
  if(!(SOCIAL_PROVIDERS as readonly string[]).includes(provider))throw new AppError("앱 로그인 요청을 확인할 수 없어요. 다시 시도해주세요.",400);
  if(!await socialAccountId(provider,subject)){
   const pending=await startSocialSignup(provider,subject,name);
   return new Response(null,{status:302,headers:{Location:origin+"/?signup="+provider,"Cache-Control":"no-store","Set-Cookie":signupCookie(pending)}});
  }
  const {token}=provider==="kakao"?await signInWithKakao(subject,name):await signInWithSocial(provider,subject,name);
  return new Response(null,{status:302,headers:{Location:origin+"/","Cache-Control":"no-store","Set-Cookie":sessionCookie(token)}});
 }catch(e){
  console.error("TeamKick handoff",e instanceof AppError?e.message:e);
  return Response.redirect(origin+"/?social="+encodeURIComponent(e instanceof AppError?e.message:"로그인에 실패했어요. 다시 시도해주세요."),302);
 }
}
