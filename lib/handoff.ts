import {env} from "cloudflare:workers";
import {AppError} from "./model";

// 아이폰 앱 로그인 넘김(T113, 2026-12-15).
// 구글은 앱 속 웹 화면(WKWebView)에서 로그인을 막는다(disallowed_useragent). 카카오톡 앱 로그인도 앱 속 화면으로
// 돌아오지 못한다. 그래서 아이폰 앱은 로그인만 애플 시스템 로그인 창(ASWebAuthenticationSession)에서 하고 결과를 넘겨받는다.
//   1) 앱: 무작위 verifier 를 만들고 /api/<제공자>?app=<base64url(SHA-256(verifier))> 를 시스템 창으로 연다.
//   2) 서버: 시작할 때 challenge 를 쿠키(teamkick_app)에 둔다. 콜백에서 이 쿠키가 있으면 로그인 쿠키를 굽지 않고
//      2분짜리 넘김 코드를 만들어 teamkick://auth?code=… 로 보낸다(시스템 창이 닫히고 앱이 받는다).
//   3) 앱: 앱 화면에서 /api/handoff?code=…&verifier=… 를 연다. verifier 가 맞을 때만 로그인(또는 가입 동의 화면)으로 이어진다.
// 코드가 다른 앱에 새도 verifier 가 없으면 쓸 수 없다(OAuth PKCE 와 같은 원리).
// 코드는 AES-GCM 으로 암호화해 안의 회원 번호·이름을 읽을 수 없고, 서버에 따로 저장하지 않는다.
// 열쇠는 이 데이터베이스에 처음 한 번 만든 무작위 값(schema_meta id=4)이다.
export const APP_COOKIE="teamkick_app";
export const APP_SCHEME="teamkick";
const CODE_SECONDS=120;
const COOKIE_SECONDS=600;

const encode=(v:string)=>new TextEncoder().encode(v);
const b64url=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url=(v:string)=>{const s=v.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(s+"===".slice((s.length+3)%4)),c=>c.charCodeAt(0))};
const toHex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");

function db(){if(!env.DB)throw new AppError("데이터 연결을 준비하고 있어요. 잠시 후 다시 시도해주세요.",503);return env.DB}
async function key(){
 const get=()=>db().prepare("SELECT sig FROM schema_meta WHERE id=4").first<{sig:string}>();
 let row=await get();
 if(!row){await db().prepare("INSERT OR IGNORE INTO schema_meta(id,sig) VALUES(4,?)").bind(toHex(crypto.getRandomValues(new Uint8Array(32)).buffer)).run();row=await get()}
 const raw=Uint8Array.from(row!.sig.match(/../g)!.map(h=>parseInt(h,16)));
 return crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
}

// challenge 는 SHA-256 을 base64url 로 쓴 43자.
export const validChallenge=(v:string|null|undefined)=>typeof v==="string"&&/^[A-Za-z0-9_-]{43}$/.test(v);
function cookieValue(header:string|null,name:string){
 for(const part of (header??"").split(";")){const raw=part.trim();if(raw.startsWith(name+"="))return raw.slice(name.length+1)}
 return "";
}
const appCookie=(value:string,seconds:number)=>APP_COOKIE+"="+value+"; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age="+seconds;

// 로그인 시작 때 붙일 쿠키. 앱에서 왔으면 challenge 를 두고, 아니면 예전 것을 지운다
// (사파리에 남은 앱 쿠키 때문에 웹 로그인이 앱 주소로 튀지 않게).
export const appStartCookie=(url:URL)=>{
 const c=url.searchParams.get("app");
 return validChallenge(c)?appCookie(c!,COOKIE_SECONDS):appCookie("",0);
};
// 앱에서 시작한 로그인이면 challenge, 아니면 "". 콜백은 쿠키로, 시작 단계 오류(키 없음 등)는 ?app= 으로 알아본다
// — 그래야 오류도 시스템 로그인 창을 닫고 앱으로 돌아간다.
export const appChallenge=(req:Request)=>{
 const q=new URL(req.url).searchParams.get("app");if(validChallenge(q))return q!;
 const c=cookieValue(req.headers.get("cookie"),APP_COOKIE);return validChallenge(c)?c:"";
};

type Payload={p:string;s:string;n:string;c:string;e:number};
export async function makeHandoff(provider:string,subject:string,name:string,challenge:string,now=Date.now()){
 if(!validChallenge(challenge))throw new AppError("앱 로그인 요청을 확인할 수 없어요. 다시 시도해주세요.",400);
 const body:Payload={p:provider,s:String(subject),n:String(name??"").slice(0,30),c:challenge,e:now+CODE_SECONDS*1000};
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const sealed=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(),encode(JSON.stringify(body))));
 const out=new Uint8Array(iv.length+sealed.length);out.set(iv);out.set(sealed,iv.length);
 return b64url(out);
}

export async function redeemHandoff(code:string,verifier:string,now=Date.now()){
 const bad=()=>new AppError("앱 로그인 시간이 지났어요. 다시 시도해주세요.",400);
 if(!/^[A-Za-z0-9_-]{40,600}$/.test(code??"")||!/^[A-Za-z0-9_-]{43,128}$/.test(verifier??""))throw bad();
 let body:Payload;
 try{
  const raw=fromB64url(code);
  const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:raw.slice(0,12)},await key(),raw.slice(12));
  body=JSON.parse(new TextDecoder().decode(plain));
 }catch{throw bad()}
 if(!(typeof body?.e==="number"&&body.e>now))throw bad();
 const challenge=b64url(new Uint8Array(await crypto.subtle.digest("SHA-256",encode(verifier))));
 if(challenge!==body.c)throw new AppError("앱 로그인 요청을 확인할 수 없어요. 다시 시도해주세요.",403);
 return {provider:body.p,subject:body.s,name:body.n};
}

// 시스템 로그인 창으로 돌려보내는 주소. 창이 닫히고 앱이 이어받는다.
export const appRedirect=(params:Record<string,string>)=>new Response(null,{status:302,headers:[
 ["Location",APP_SCHEME+"://auth?"+new URLSearchParams(params).toString()],
 ["Cache-Control","no-store"],["Set-Cookie",appCookie("",0)]]});
