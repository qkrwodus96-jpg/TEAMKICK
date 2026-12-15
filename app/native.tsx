"use client";
import {useEffect} from "react";

// 아이폰 앱(ios/)과 웹을 잇는 다리(T113, 2026-12-15).
// 아이폰 앱은 팀킥 웹을 그대로 띄우되 아래 탭만 아이폰 기본 탭으로 그린다.
// - 앱은 User-Agent 끝에 "TeamKickiOS/버전" 을 붙이고, 문서 시작 때 <html> 에 ios-app 클래스를 단다.
//   그래서 웹의 아래 탭(.bottom-nav)은 CSS 로 숨겨진다(globals.css).
// - 웹 → 앱: 지금 화면과 빨간 숫자를 window.webkit.messageHandlers.teamkick 으로 보낸다.
// - 앱 → 웹: 탭을 누르면 window.teamkickNative.setView("schedule") 를 부른다.
// 일반 브라우저와 안드로이드 앱에서는 아무것도 하지 않는다.
export const inIosApp=()=>typeof navigator!=="undefined"&&/TeamKickiOS\//.test(navigator.userAgent);

type Bridge={postMessage:(m:unknown)=>void};
type NativeWindow=Window&{webkit?:{messageHandlers?:{teamkick?:Bridge}};teamkickNative?:{setView:(v:string)=>void}};
const bridge=()=>(window as NativeWindow).webkit?.messageHandlers?.teamkick??null;

// 아래 탭이 있는 화면(팀 공간)에서만 그려진다. 사라지면 앱에도 탭을 숨기라고 알린다.
export function NativeTabs({view,badges,setView}:{view:string;badges:Record<string,number>;setView:(v:string)=>void}){
 useEffect(()=>{
  if(!inIosApp())return;
  const w=window as NativeWindow;
  w.teamkickNative={setView};
  return ()=>{delete w.teamkickNative;bridge()?.postMessage({type:"tabs",show:false})};
 },[setView]);
 const key=JSON.stringify(badges);
 useEffect(()=>{
  if(!inIosApp())return;
  bridge()?.postMessage({type:"view",view,badges:JSON.parse(key)});
 },[view,key]);
 return null;
}
