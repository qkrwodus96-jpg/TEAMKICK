import {env} from "cloudflare:workers";
import {AppError,ensure} from "./model";

// Apple로 로그인(1.39). 아이폰 앱을 내려면 필요하다 — 카카오·구글·네이버 로그인이 있으면
// App Store 심사 지침 4.8 이 개인정보를 덜 받는 로그인 수단을 하나 더 요구한다.
//
// 흐름은 구글·네이버와 같다(주소로 보내고 → code 를 받아 → 토큰으로 바꾼다). 다른 점:
// - client_secret 이 고정 문자열이 아니라 .p8 키로 서명한 짧은 JWT 다(ES256, 최대 6개월).
// - 프로필 주소가 없다. 토큰 응답의 id_token 에 회원 식별자(sub)가 들어 있다.
// - **이름·이메일을 요청하지 않는다(scope 없음).** 요청하면 Apple 이 form_post(외부 사이트에서
//   보내는 POST)로 돌아오는데, 그때는 SameSite=Lax 쿠키가 안 실려 state·로그인 확인을 못 한다.
//   scope 가 없으면 다른 제공자처럼 GET 으로 돌아온다. 이름은 가입 뒤 직접 고친다("팀원").
//
// 요청 모양(2026-12-14, 검색 요약과 기존 지식으로 확인 — 이 환경에서는 Apple 접속이 막혀 성공 경로는 미검증):
// - 시작: https://appleid.apple.com/auth/authorize?client_id&redirect_uri&response_type=code&state&response_mode=query
// - 토큰: POST https://appleid.apple.com/auth/token (grant_type=authorization_code, code, redirect_uri, client_id, client_secret)
// - 끊기: POST https://appleid.apple.com/auth/revoke (client_id, client_secret, token, token_type_hint)
//
// 비밀 변수(Cloudflare 에 사장님이 직접 넣는다. 값은 채팅·저장소에 두지 않는다):
//   APPLE_SERVICE_ID  웹 로그인용 Services ID (예: kr.co.teamkick.web)
//   APPLE_TEAM_ID     개발자 팀 ID(10자)
//   APPLE_KEY_ID      Sign in with Apple 키 ID(10자)
//   APPLE_PRIVATE_KEY .p8 파일 내용 전체(-----BEGIN PRIVATE KEY----- 포함)

const setting=(name:string)=>(env as unknown as Record<string,string|undefined>)[name]??"";
const ISSUER="https://appleid.apple.com";
export const APPLE_STATE_COOKIE="teamkick_apple_state";
export const APPLE_LABEL="Apple";

export const appleReady=()=>!!(setting("APPLE_SERVICE_ID")&&setting("APPLE_TEAM_ID")&&setting("APPLE_KEY_ID")&&setting("APPLE_PRIVATE_KEY"));
export const appleRedirectUri=(origin:string)=>origin+"/api/apple";

export function appleAuthorizeUrl(origin:string,state:string){
 ensure(appleReady(),"Apple 로그인이 아직 설정되지 않았어요.",503);
 const params=new URLSearchParams({client_id:setting("APPLE_SERVICE_ID"),redirect_uri:appleRedirectUri(origin),
  response_type:"code",response_mode:"query",state});
 return ISSUER+"/auth/authorize?"+params.toString();
}

const b64url=(bytes:Uint8Array)=>{
 let s="";for(const b of bytes)s+=String.fromCharCode(b);
 return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
};
const textB64url=(text:string)=>b64url(new TextEncoder().encode(text));
function fromB64url(text:string){
 const s=text.replace(/-/g,"+").replace(/_/g,"/");
 const bin=atob(s+"=".repeat((4-s.length%4)%4));
 return Uint8Array.from(bin,c=>c.charCodeAt(0));
}

// .p8 내용 → 서명 키. 줄바꿈이 \n 글자로 들어온 경우(비밀 변수 입력 창)도 받아 준다.
async function signingKey(pem:string){
 const body=pem.replace(/\\n/g,"\n").replace(/-----(BEGIN|END) PRIVATE KEY-----/g,"").replace(/\s+/g,"");
 ensure(body,"Apple 로그인 키가 비어 있어요.",503);
 try{
  return await crypto.subtle.importKey("pkcs8",fromB64url(body),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 }catch{
  // 키 내용은 남기지 않는다.
  console.error("TeamKick apple key: import failed");
  throw new AppError("Apple 로그인 설정을 확인해야 해요.",503);
 }
}

// client_secret. 매 요청마다 5분짜리로 새로 만든다(Apple 은 최대 6개월까지 허용).
export async function appleClientSecret(now=Date.now()){
 const key=await signingKey(setting("APPLE_PRIVATE_KEY"));
 const iat=Math.floor(now/1000);
 const input=textB64url(JSON.stringify({alg:"ES256",kid:setting("APPLE_KEY_ID"),typ:"JWT"}))+"."+
  textB64url(JSON.stringify({iss:setting("APPLE_TEAM_ID"),iat,exp:iat+300,aud:ISSUER,sub:setting("APPLE_SERVICE_ID")}));
 // WebCrypto 의 ECDSA 서명은 r||s(64바이트)라 JWS 형식 그대로다.
 const sig=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(input)));
 return input+"."+b64url(sig);
}

// id_token 은 Apple 토큰 주소에서 TLS 로 직접 받은 것이라 서명 대신 발급자·대상·만료를 확인한다
// (OpenID Connect Core 3.1.3.7: 토큰 엔드포인트에서 직접 받은 ID 토큰은 TLS 검증으로 갈음할 수 있다).
export function readAppleIdToken(idToken:string,now=Date.now()){
 const fail=()=>new AppError("Apple 정보를 가져오지 못했어요. 다시 시도해주세요.",503);
 const part=String(idToken??"").split(".")[1];
 if(!part)throw fail();
 let claims:{iss?:string;aud?:string|string[];exp?:number;sub?:string};
 try{claims=JSON.parse(new TextDecoder().decode(fromB64url(part)))}catch{throw fail()}
 const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(claims.iss!==ISSUER||!aud.includes(setting("APPLE_SERVICE_ID"))||!claims.exp||claims.exp*1000<now||!claims.sub)throw fail();
 return {id:String(claims.sub),nickname:"팀원"};
}

type TokenReply={access_token?:string;id_token?:string;error?:string};

export async function appleExchange(code:string,origin:string){
 const body=new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:appleRedirectUri(origin),
  client_id:setting("APPLE_SERVICE_ID"),client_secret:await appleClientSecret()});
 const res=await fetch(ISSUER+"/auth/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body.toString()});
 const reply=await res.json().catch(()=>({})) as TokenReply;
 // 본문에 토큰이 있을 수 있어 상태 코드와 오류 이름만 남긴다.
 if(!res.ok||!reply.access_token||!reply.id_token){
  console.error("TeamKick apple token",res.status,reply.error??"no-token");
  throw new AppError("Apple 로그인에 실패했어요. 다시 시도해주세요.",503);
 }
 return {accessToken:reply.access_token,person:readAppleIdToken(reply.id_token)};
}

// 탈퇴할 때 Apple 쪽 연결 끊기. App Store 지침 5.1.1(v) 이 계정 삭제 때 토큰 해지를 요구한다.
export async function appleRevoke(accessToken:string){
 const body=new URLSearchParams({client_id:setting("APPLE_SERVICE_ID"),client_secret:await appleClientSecret(),
  token:accessToken,token_type_hint:"access_token"});
 const res=await fetch(ISSUER+"/auth/revoke",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body.toString()});
 if(!res.ok)console.error("TeamKick unlink apple",res.status);
 return res.ok;
}
