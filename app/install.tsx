"use client";
import {useState,useEffect,type ReactNode} from "react";
import {Download,X,Share} from "lucide-react";
import {inIosApp} from "./native";

// 홈 화면에 추가하면 주소창 없이 앱처럼 열린다. 그런데 그 방법을 스스로 알려주는
// 브라우저는 많지 않다. 안내하지 않으면 대부분의 사람은 방법을 모른 채 쓴다.
//
// 설치 창(beforeinstallprompt)은 크롬 계열만, 그것도 조건이 맞을 때만 준다.
// 창을 주면 버튼으로 바로 부르고, 주지 않으면 손으로 하는 방법을 적어 준다.
// 창이 오기를 기다리다 아무것도 못 보여주는 일이 없어야 한다.

type Prompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
const HIDDEN="teamkick_install_hidden";
// 한 번 설치하면 기억해 둔다. 설치한 뒤 **브라우저 탭으로** 다시 들어오면
// display-mode 가 standalone 이 아니라서 "설치하세요" 를 또 권하게 되는데,
// 그 상태에서 눌러봐야 브라우저가 "설치할 수 없다"고 거절한다.
const DONE="teamkick_installed";
const remember=(key:string)=>{try{localStorage.setItem(key,"1")}catch{}};
const remembered=(key:string)=>{try{return localStorage.getItem(key)==="1"}catch{return false}};
const held=()=>(window as unknown as {__teamkickInstall?:Prompt|null}).__teamkickInstall??null;

function installed(){
 if(typeof window==="undefined")return true;
 const ios=(window.navigator as unknown as {standalone?:boolean}).standalone;
 // 아이폰 앱(ios/) 안에서는 이미 앱이므로 "홈 화면에 추가" 를 권하지 않는다.
 return ios===true||inIosApp()||window.matchMedia?.("(display-mode: standalone)")?.matches===true;
}
const isIos=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)&&!/crios|fxios/i.test(navigator.userAgent);
const isSamsung=()=>/samsungbrowser/i.test(navigator.userAgent);

// 첫 사용 안내(welcome.tsx)에서 쓴다. 설치 창을 받았으면 바로 부르고, 못 받았으면 손으로 하는 방법을 고른다.
export function installState(){return {installed:installed(),how:(isIos()?"ios":isSamsung()?"samsung":"other") as "ios"|"samsung"|"other",prompt:held()}}
// 1.36 홈 화면에 추가하는 손 순서는 여기 한 곳에만 둔다(홈 "팀킥 준비하기"·첫 사용 안내·설치 안내가 같이 쓴다).
export type How="ios"|"samsung"|"other";
export const HOW_NAME:Record<How,string>={ios:"아이폰 사파리",samsung:"삼성 인터넷",other:"크롬 등"};
export function installSteps(how:How):ReactNode[]{
 return how==="ios"
  ?[<>화면 아래 <Share size={13} style={{verticalAlign:"-2px"}}/> <b>공유</b> 누르기</>,<><b>홈 화면에 추가</b> 고르기</>,<>오른쪽 위 <b>추가</b></>]
  :how==="samsung"
  ?[<>오른쪽 아래 <b>≡ 메뉴</b> 누르기</>,<><b>현재 페이지 추가</b> 고르기</>,<><b>홈 화면</b> 고르기</>]
  :[<>오른쪽 위 <b>⋮ 메뉴</b> 누르기</>,<><b>홈 화면에 추가</b> 또는 <b>앱 설치</b> 고르기</>,<><b>설치</b>(또는 추가) 누르기</>];
}
// 한 줄로: "① → ② → ③"
export function InstallHow({how}:{how:How}){const st=installSteps(how);return <>{st.map((x,i)=><span key={i}>{i?" → ":""}{x}</span>)}</>}
export async function promptInstall(){
 const p=held();if(!p)return false;
 try{await p.prompt();const c=await p.userChoice.catch(()=>null);(window as unknown as {__teamkickInstall:Prompt|null}).__teamkickInstall=null;if(c?.outcome==="accepted"){remember(DONE);return true}return false}
 catch{(window as unknown as {__teamkickInstall:Prompt|null}).__teamkickInstall=null;return false}
}
export function InstallGuide(){
 const [view,setView]=useState<{show:boolean;how:""|"ios"|"samsung"|"other";prompt:Prompt|null}>({show:false,how:"",prompt:null});

 useEffect(()=>{
  // 브라우저 환경은 화면을 그린 뒤에만 읽을 수 있다.
  if(installed()){remember(DONE);return}
  // 저장소를 막아둔 브라우저가 있다. 읽지 못해도 화면은 그대로 떠야 한다.
  if(remembered(HIDDEN)||remembered(DONE))return;
  const how=isIos()?"ios":isSamsung()?"samsung":"other";
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 환경은 화면을 그린 뒤에만 읽을 수 있다
  setView({show:true,how,prompt:held()});
  // 설치 창이 늦게 오는 경우도 있다. 오면 버튼으로 바꿔 준다.
  const ready=()=>setView(v=>({...v,prompt:held()}));
  const done=()=>{remember(DONE);setView(v=>({...v,show:false,prompt:null}))};
  window.addEventListener("teamkick-install-ready",ready);
  window.addEventListener("appinstalled",done);
  return()=>{window.removeEventListener("teamkick-install-ready",ready);window.removeEventListener("appinstalled",done)};
 },[]);

 const {show,how,prompt}=view;

 function close(){
  setView(v=>({...v,show:false}));
  try{localStorage.setItem(HIDDEN,"1")}catch{}
 }
 const [failed,setFailed]=useState("");
 async function install(){
  if(!prompt)return;
  setFailed("");
  try{
   // 설치 창은 **한 번만** 부를 수 있다. 이미 한 번 불렀거나 브라우저가 거절하면
   // 예외가 난다. 예전에는 아무도 받지 않아 눌러도 반응이 없는 것처럼 보였다.
   await prompt.prompt();
   const choice=await prompt.userChoice.catch(()=>null);
   (window as unknown as {__teamkickInstall:Prompt|null}).__teamkickInstall=null;
   if(choice?.outcome==="accepted"){remember(DONE);setView(v=>({...v,show:false,prompt:null}));return}
   // 사용자가 그만둔 것이다. 손으로 하는 방법을 계속 볼 수 있게 남겨 둔다.
   setView(v=>({...v,prompt:null}));
  }catch{
   (window as unknown as {__teamkickInstall:Prompt|null}).__teamkickInstall=null;
   setView(v=>({...v,prompt:null}));
   setFailed("이 브라우저가 설치 창을 열지 못했어요. 이미 설치되어 있을 수 있어요. 아래 방법으로 직접 추가해주세요.");
  }
 }

 if(!show)return null;
 // 설치 창을 받았으면 버튼 하나로 끝난다. 못 받았으면 손으로 하는 길을 적어 준다.
 const manual=<InstallHow how={(how||"other") as How}/>;

 return <div className="notice install-guide" role="status" style={{marginBottom:14}}>
  <div className="row between" style={{gap:10,alignItems:"flex-start"}}>
   <div>
    <p><strong>팀킥을 앱처럼 쓰세요</strong></p>
    <span className="small muted">{prompt?"홈 화면에 추가하면 아이콘이 생기고 주소창 없이 열려요.":manual}</span>
    {failed&&<p className="data-note" role="alert" style={{marginTop:8}}>{failed}</p>}
   </div>
   <button type="button" className="btn btn-ghost" aria-label="안내 닫기" onClick={close}><X size={16}/></button>
  </div>
  {prompt&&<div className="action-strip"><button type="button" className="btn btn-green" onClick={install}><Download size={16}/>앱 설치</button></div>}
 </div>;
}
