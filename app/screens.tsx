"use client";
import {useState,useEffect,useRef,type ChangeEvent,type FormEvent,type ReactNode} from "react";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from "@/components/ui/alert-dialog";
import {Tabs,TabsList,TabsTrigger,TabsContent} from "@/components/ui/tabs";
import {Checkbox} from "@/components/ui/checkbox";
import {Table,TableHeader,TableHead,TableBody,TableRow,TableCell} from "@/components/ui/table";
import {toast} from "sonner";
import {Upload,Plus,Search,MapPin,CalendarDays,Clock,Users,ShieldCheck,Copy,ExternalLink,Settings,CheckCircle2,X,ArrowLeft,LogOut,Download,LoaderCircle,Goal,Handshake,Bell,Navigation,Megaphone,MessageCircle,Home,BarChart3,Shield,Wallet,Image as ImageIcon,ChevronRight,Flag,Ban,LifeBuoy} from "lucide-react";
import {Picker,Crest,imageUrl,Empty,GameBadge,GuestBadge,PlayerPhoto,Vote,koreanDate,time,localDay,inputTime,fromInput,opponent,scoreText,IntraVersus,started,backNo,backNoOr,NoticeList,noticeTitle} from "./teamkick";
import {summaries,currentVote,guestStatusOf,REGIONS,LEVELS,DAYS,levelOf,levelChip,formatLabel,isIntra,FUTSAL_FORMATS,SPORT_NAME,TEAM_SPORTS,TEAM_SPORT_NAME,teamSportOf,POSITION_GROUPS,FEET,positionName,SQUAD_NAMES,RULES_MAX,GUEST_POS,MIN_PLAY,type Row} from "@/lib/model";
import {Stepper,SquadBoard,MvpPanel,RulesPanel,RULE_TEMPLATES,InviteShare} from "./team-play";
import {openWelcome} from "./welcome";
import {TeamProfile} from "./team-profile";
import {ChatRooms,ChatRoom} from "./chat";
import {ThemePicker,NotifyPrefs} from "./prefs";
import {LangPicker} from "./i18n";
import {Lineup} from "./lineup";
import {Dues} from "./dues";
import {ShareStudio} from "./share-cards";
import {FavStar,FavVenuesPanel,isFavGame} from "./fav-venues";
import {ChemPanel} from "./chem";
import {AvailSection,AvailForm,InviteForm} from "./avail";
import {GameExtras} from "./game-extras";
import {PosterStudio} from "./posters";
import {PlayerSheet} from "./player-sheet";
import {cutout} from "./cutout";
import {VenueMap} from "./venue-map";
import {WeatherLine,CalendarButtons} from "./weather";
import {kakaoRoute,naverSearch} from "@/lib/maps";
import {whenText,whenRange} from "@/lib/when";
import {TERMS,PRIVACY} from "@/lib/legal";
import {LegalText} from "./legal-text";
import {APP_VERSION} from "@/lib/version";
import {NotifyToggle} from "./notify";
import {SafetyPanel,BlockedList,ReportsAdmin,HelpCenter,type SafetyTarget} from "./safety";
// 소셜로 처음 온 사람의 가입 동의 화면. 이 두 가지를 체크하기 전에는 계정을 만들지 않는다
// (2026-09-25 — 예전에는 소셜로 들어오면 동의 없이 바로 가입됐다).
export function SocialConsent({provider,onCancel}:{provider:string;onCancel:()=>void}){
 const label=({kakao:"카카오",google:"구글",naver:"네이버",apple:"Apple"} as Record<string,string>)[provider]??"소셜";
 const [agree,setAgree]=useState(false),[adult,setAdult]=useState(false),[busy,setBusy]=useState(false),[failure,setFailure]=useState(""),[legal,setLegal]=useState("");
 async function send(action:string){
  const res=await fetch("/api/auth",{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",body:JSON.stringify({action,agree,adult})});
  const out=await res.json().catch(()=>({})) as {error?:string};
  if(!res.ok)throw new Error(out.error||"처리하지 못했어요. 잠시 후 다시 시도해주세요. (응답 "+res.status+")");
 }
 async function submit(e:FormEvent){
  e.preventDefault();setBusy(true);setFailure("");
  try{await send("socialSignup");window.location.replace("/")}
  catch(err){setFailure(err instanceof Error?err.message:"처리하지 못했어요.");setBusy(false)}
 }
 async function cancel(){setBusy(true);await send("socialSignupCancel").catch(()=>{});setBusy(false);onCancel()}
 return <section className="onboarding panel">
  <h2 className="view-heading">팀킥 가입</h2>
  <p className="small muted" style={{marginBottom:18,lineHeight:1.7}}>{label} 계정으로 처음 오셨어요. 아래 두 가지를 확인하면 가입이 끝나요.</p>
  {failure&&<p className="error-bar" role="alert">{failure}</p>}
  <form className="form-grid" onSubmit={submit}>
   <label className="row" style={{gap:9,fontWeight:400,fontSize:14,alignItems:"flex-start"}}>
    <input type="checkbox" required style={{width:"auto",marginTop:3}} checked={agree} onChange={e=>setAgree(e.target.checked)}/>
    <span>(필수) <button type="button" className="text-link" style={{display:"inline"}} onClick={()=>setLegal("terms")}>이용약관</button>과 <button type="button" className="text-link" style={{display:"inline"}} onClick={()=>setLegal("privacy")}>개인정보 수집·이용</button>에 동의합니다.</span>
   </label>
   <label className="row" style={{gap:9,fontWeight:400,fontSize:14,alignItems:"flex-start"}}>
    <input type="checkbox" required style={{width:"auto",marginTop:3}} checked={adult} onChange={e=>setAdult(e.target.checked)}/>
    <span>(필수) 만 14세 이상입니다.</span>
   </label>
   <p className="data-note">팀킥이 저장하는 것은 {label} 회원 식별자와 이름(닉네임)뿐이에요. 만 14세 미만은 가입할 수 없어요.</p>
   <button type="submit" className="btn btn-green" disabled={busy}>{busy&&<LoaderCircle className="loader" size={16}/>} 동의하고 시작하기</button>
  </form>
  <div className="action-strip"><button className="btn btn-ghost" disabled={busy} onClick={cancel}>가입하지 않기</button></div>
  <Dialog open={!!legal} onOpenChange={o=>!o&&setLegal("")}><DialogContent className="sm:max-w-[560px] max-h-[85vh] overflow-y-auto rounded-2xl">
   <DialogHeader><DialogTitle>{legal==="terms"?"이용약관":"개인정보처리방침"}</DialogTitle>
   <DialogDescription>가입 전에 확인해주세요.</DialogDescription></DialogHeader>
   <div className="small"><LegalText text={legal==="terms"?TERMS:PRIVACY}/></div>
  </DialogContent></Dialog>
 </section>;
}

export function AuthPanel({onDemo,mailReady=true,kakaoReady=false,googleReady=false,naverReady=false,appleReady=false,emailSignupEnabled=false,resetToken="",onResetCancel,inviteTeam=""}:{onDemo:()=>void;onResetCancel?:()=>void;inviteTeam?:string;emailSignupEnabled?:boolean;mailReady?:boolean;kakaoReady?:boolean;googleReady?:boolean;naverReady?:boolean;appleReady?:boolean;resetToken?:string}){
 const [mode,setMode]=useState(resetToken?"reset":"login"),[form,setForm]=useState<Record<string,string>>({email:"",password:"",password2:"",name:""});
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState("");
 const [token,setToken]=useState(resetToken);
 // 서버가 정한 가입 정책을 사용한다. 소셜 키의 유무로 가입을 다시 열지 않는다.
 const socialOnly=!emailSignupEnabled;
 const signup=mode==="signup"&&!socialOnly,forgot=mode==="forgot",reset=mode==="reset",[legal,setLegal]=useState("");
 const [sent,setSent]=useState(false);
 const field=(key:string)=>({value:form[key]??"",onChange:(e:ChangeEvent<HTMLInputElement>)=>setForm(f=>({...f,[key]:e.target.value}))});
 async function submit(e:FormEvent){
  e.preventDefault();
  // 서버로 보내기 전에 확인한다. 잘못 친 비밀번호로 가입하면 원인을 모른 채 로그인이 막힌다.
  if((signup||reset)&&form.password!==(form.password2??"")){setFailure("비밀번호가 서로 달라요. 확인란을 다시 입력해주세요.");return}
  setBusy(true);setFailure("");
  try{
   const action=signup?"signup":forgot?"forgot":reset?"reset":"login";
   const res=await fetch("/api/auth",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,email:form.email,password:form.password,name:form.name,token,agree:form.agree==="y",adult:form.adult==="y"})});
   const out=await res.json().catch(()=>({})) as {error?:string};
   // 서버가 아니라 앞단에서 막히면 본문이 JSON 이 아닐 수 있다. 그때도 이유를 알려준다.
   if(!res.ok)throw new Error(out.error||(res.status===429
    ?"요청이 너무 잦아요. 잠시 후 다시 시도해주세요."
    :"처리하지 못했어요. 잠시 후 다시 시도해주세요. (응답 "+res.status+")"));
   if(forgot){setSent(true);setBusy(false);return}
   window.location.replace("/");
  }catch(err){setFailure(err instanceof Error?err.message:"처리하지 못했어요. 잠시 후 다시 시도해주세요.");setBusy(false)}
 }
 return <section className="onboarding panel"><div className="auth-lang"><LangPicker compact/></div>{inviteTeam&&!resetToken&&<div className="task-box invite-note" role="status"><strong>{inviteTeam} 팀에서 초대했어요</strong><p className="small muted">로그인하거나 가입하면 바로 <b>{inviteTeam}</b> 가입 신청 창이 떠요. 주장이 승인하면 팀 공간이 열려요.</p></div>}
  <h2 className="view-heading">{signup?"팀킥 회원가입":forgot?"비밀번호 찾기":reset?"새 비밀번호 정하기":"팀킥 로그인"}</h2>
  <p className="small muted" style={{marginBottom:20,lineHeight:1.7}}>{signup?"가입한 뒤 팀을 등록하거나 소속 팀에 가입을 신청할 수 있어요.":forgot?"가입한 이메일로 재설정 링크를 보내드려요.":reset?"새로 쓸 비밀번호를 정해주세요. 다른 기기에서는 모두 로그아웃돼요.":socialOnly?"처음이시면 아래 소셜 로그인으로 시작하세요.":"가입한 이메일과 비밀번호로 로그인하세요."}</p>
  {!forgot&&!reset&&socialOnly&&!(kakaoReady||googleReady||naverReady||appleReady)&&<p className="error-bar" role="status">새 가입을 잠시 이용할 수 없어요. 잠시 후 다시 시도해주세요. 기존 이메일 계정은 아래에서 로그인할 수 있어요.</p>}
  {!forgot&&!reset&&<p className="data-note">기존에 사용한 로그인 수단으로 접속해야 같은 팀과 기록을 볼 수 있어요.</p>}
  {failure&&<p className="error-bar" role="alert">{failure}</p>}
  {sent&&<p className="data-note" role="status" style={{lineHeight:1.8}}>가입된 주소라면 재설정 링크를 보냈어요. 받은 편지함을 확인해주세요. 링크는 1시간 동안 한 번만 쓸 수 있어요.</p>}
  {!forgot&&!reset&&(kakaoReady||googleReady||naverReady||appleReady)&&<>
   {/* 세 단추가 서로 붙어 있어 한 덩어리로 보였다. 사이를 띄운다. */}
   <div className="social-login">
    {kakaoReady&&<a className="btn btn-kakao" href="/api/kakao">카카오로 시작하기</a>}
    {naverReady&&<a className="btn btn-naver" href="/api/naver">네이버로 시작하기</a>}
    {googleReady&&<a className="btn btn-google" href="/api/google">구글로 시작하기</a>}
    {appleReady&&<a className="btn btn-apple" href="/api/apple">Apple로 계속하기</a>}
   </div>
   <p className="data-note" style={{textAlign:"center",margin:"16px 0 18px"}}>이미 이메일로 가입하셨다면</p>
  </>}
  <form className="form-grid" onSubmit={submit}>
   {signup&&<label>이름<input type="text" required maxLength={30} autoComplete="name" {...field("name")}/></label>}
   {!reset&&<label>이메일<input type="email" required autoComplete="email" {...field("email")}/></label>}
   {!forgot&&<label>{reset?"새 비밀번호":"비밀번호"}<input type="password" required minLength={8} autoComplete={signup||reset?"new-password":"current-password"} {...field("password")}/></label>}
   {(signup||reset)&&<label>비밀번호 확인<input type="password" required minLength={8} autoComplete="new-password" {...field("password2")}/></label>}
   {(signup||reset)&&<p className="data-note">비밀번호는 8자 이상으로 정해주세요. 확인란에 같은 값을 한 번 더 입력해주세요.</p>}
   {signup&&<label className="row" style={{gap:9,fontWeight:400,fontSize:14,alignItems:"flex-start"}}>
    <input type="checkbox" required style={{width:"auto",marginTop:3}} checked={form.agree==="y"} onChange={e=>setForm(f=>({...f,agree:e.target.checked?"y":""}))}/>
    <span>(필수) <button type="button" className="text-link" style={{display:"inline"}} onClick={()=>setLegal("terms")}>이용약관</button>과 <button type="button" className="text-link" style={{display:"inline"}} onClick={()=>setLegal("privacy")}>개인정보 수집·이용</button>에 동의합니다.</span>
   </label>}
   {signup&&<label className="row" style={{gap:9,fontWeight:400,fontSize:14,alignItems:"flex-start"}}>
    <input type="checkbox" required style={{width:"auto",marginTop:3}} checked={form.adult==="y"} onChange={e=>setForm(f=>({...f,adult:e.target.checked?"y":""}))}/>
    <span>(필수) 만 14세 이상입니다.</span>
   </label>}
   <button type="submit" className="btn btn-green" disabled={busy}>{busy&&<LoaderCircle className="loader" size={16}/>} {signup?"가입하고 시작하기":forgot?"재설정 링크 받기":reset?"비밀번호 바꾸기":"로그인"}</button>
  </form>
  <div className="action-strip">
   {reset?<button className="btn" onClick={()=>{setToken("");setMode("login");setFailure("");onResetCancel?.()}}>로그인으로 돌아가기</button>
    :socialOnly
     ? (forgot?<button className="btn" onClick={()=>{setMode("login");setFailure("");setSent(false)}}>로그인으로 돌아가기</button>:null)
     :<button className="btn" onClick={()=>{setMode(signup||forgot?"login":"signup");setFailure("");setSent(false)}}>{signup||forgot?"로그인으로 돌아가기":"처음이에요 · 회원가입"}</button>}
   {mode==="login"&&mailReady&&<button className="btn btn-ghost" onClick={()=>{setMode("forgot");setFailure("");setSent(false)}}>비밀번호를 잊으셨나요?</button>}
   <button className="btn btn-ghost" onClick={onDemo}>샘플 팀 둘러보기</button>
  </div>
  <p className="data-note" style={{marginTop:14}}>
   <button type="button" className="text-link" onClick={()=>setLegal("terms")}>이용약관</button>
   {" · "}
   <button type="button" className="text-link" onClick={()=>setLegal("privacy")}>개인정보처리방침</button>
  </p>
  <Dialog open={!!legal} onOpenChange={o=>!o&&setLegal("")}><DialogContent className="sm:max-w-[560px] max-h-[85vh] overflow-y-auto rounded-2xl">
   <DialogHeader><DialogTitle>{legal==="terms"?"이용약관":"개인정보처리방침"}</DialogTitle>
   <DialogDescription>가입 전에 확인해주세요.</DialogDescription></DialogHeader>
   <div className="small"><LegalText text={legal==="terms"?TERMS:PRIVACY}/></div>
  </DialogContent></Dialog>
 </section>;
}
// 올리기 전에 브라우저에서 줄여 저장 용량과 전송량을 아낀다.
// 1.21 배경 지우기(기기 안 MediaPipe). 결과는 투명 PNG. 안 되면 원본 그대로.
async function removeBackground(file:File):Promise<File>{
 try{
  const url=URL.createObjectURL(file);const im=new Image();im.src=url;await im.decode();
  const c=await cutout("upload-"+Date.now()+"-"+Math.random(),im);URL.revokeObjectURL(url);
  if(!c)return file;
  const blob=await new Promise<Blob|null>(res=>c.toBlob(res,"image/png"));
  return blob&&blob.size<=2*1024*1024?new File([blob],file.name.replace(/\.\w+$/,"")+".png",{type:"image/png"}):file;
 }catch{return file}
}
async function shrink(file:File,max=512){
 try{
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  if(scale===1&&file.size<=400*1024)return file;
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext("2d");if(!ctx)return file;
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const type=file.type==="image/png"?"image/png":"image/jpeg";
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,type,0.85));
  return blob?new File([blob],file.name,{type}):file;
 }catch{return file}
}
// 올린 그림을 앱 안에서 키우고 옮겨 저장 범위를 맞춘다.
// 팀마다 로고 모양이 제각각이라 그냥 잘라 넣으면 귀퉁이가 날아간다.
// 동그란 테두리 안에 보이는 그대로가 저장된다.
const CROP_SIZE=512;       // 저장하는 크기(정사각)
const STAGE=240;           // 화면에서 보이는 크기. 저장할 때 비율만 환산한다.

export function ImageCropper({file,busy,onCancel,onDone,square=false}:{file:File;busy:boolean;onCancel:()=>void;onDone:(f:File)=>void;square?:boolean}){
 // 그림을 다 읽은 뒤에 한 번에 담는다. 크기를 모른 채 그리면 한 번 튄다.
 const [loaded,setLoaded]=useState({url:"",w:0,h:0});
 const [zoom,setZoom]=useState(1);
 const [offset,setOffset]=useState({x:0,y:0});
 const drag=useRef<{x:number;y:number;ox:number;oy:number}|null>(null);

 useEffect(()=>{
  const u=URL.createObjectURL(file);
  const img=new Image();
  img.onload=()=>{setLoaded({url:u,w:img.naturalWidth,h:img.naturalHeight});setZoom(1);setOffset({x:0,y:0})};
  img.src=u;
  return ()=>URL.revokeObjectURL(u);
 },[file]);

 // 짧은 쪽을 테두리에 맞춘다. 이래야 어떻게 옮겨도 빈 곳이 생기지 않는다.
 const base=loaded.w&&loaded.h?STAGE/Math.min(loaded.w,loaded.h):1;
 const scale=base*zoom;
 // 그림이 테두리를 벗어나 빈 곳이 보이지 않도록 옮길 수 있는 범위를 제한한다.
 const limit=(length:number)=>Math.max(0,(length*scale-STAGE)/2);
 const clamp=(x:number,y:number)=>({
  x:Math.max(-limit(loaded.w),Math.min(limit(loaded.w),x)),
  y:Math.max(-limit(loaded.h),Math.min(limit(loaded.h),y)),
 });
 // 크기를 바꾸면 옮길 수 있는 범위도 바뀐다. 그릴 때마다 다시 가두면
 // 따로 손볼 필요가 없다(값을 고치는 useEffect 를 두지 않는다).
 const pos=clamp(offset.x,offset.y);

 function down(e:React.PointerEvent){
  if(busy)return;
  (e.target as Element).setPointerCapture?.(e.pointerId);
  drag.current={x:e.clientX,y:e.clientY,ox:pos.x,oy:pos.y};
 }
 function move(e:React.PointerEvent){
  const d=drag.current;if(!d)return;
  setOffset(clamp(d.ox+(e.clientX-d.x),d.oy+(e.clientY-d.y)));
 }
 const up=()=>{drag.current=null};

 async function save(){
  const canvas=document.createElement("canvas");
  canvas.width=CROP_SIZE;canvas.height=CROP_SIZE;
  const ctx=canvas.getContext("2d");
  if(!ctx){onDone(file);return}
  // 화면에서 보이던 그대로를 저장 크기로 환산한다.
  const factor=CROP_SIZE/STAGE;
  const w=loaded.w*scale*factor,h=loaded.h*scale*factor;
  const bitmap=await createImageBitmap(file);
  ctx.drawImage(bitmap,CROP_SIZE/2+pos.x*factor-w/2,CROP_SIZE/2+pos.y*factor-h/2,w,h);
  const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/png"));
  onDone(blob?new File([blob],"logo.png",{type:"image/png"}):file);
 }

 return <div className="cropper">
  <div className={"crop-stage"+(square?" square":"")} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
   {loaded.url&&<img src={loaded.url} alt="" draggable={false}
     style={{width:loaded.w*scale,height:loaded.h*scale,
       transform:`translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`}}/>}
  </div>
  <label className="crop-zoom">크기
   <input type="range" min={1} max={3} step={0.01} value={zoom} disabled={busy}
     onChange={e=>setZoom(Number(e.target.value))} aria-label="이미지 크기"/>
  </label>
  <p className="data-note" style={{margin:0,textAlign:"center"}}>끌어서 위치를 옮기고, 막대로 크기를 맞추세요.<br/>{square?"네모":"동그라미"} 안에 보이는 그대로 저장돼요.</p>
  <div className="crop-actions">
   <button type="button" className="btn" onClick={onCancel} disabled={busy}>취소</button>
   <button type="button" className="btn btn-green" onClick={save} disabled={busy||!loaded.w}>
    {busy?<LoaderCircle className="loader" size={16}/>:null}{busy?" 올리는 중":"이 모습으로 저장"}
   </button>
  </div>
 </div>;
}

export function ImageField({title,current,kind,teamId,memberId,onSaved,disabled,ready=true}:{title:string;current?:string;kind:string;teamId:string;memberId?:string;onSaved:(key:string)=>Promise<unknown>|unknown;disabled?:boolean;ready?:boolean}){
 const [state,setState]=useState({busy:false,error:""});
 // 고른 그림을 바로 올리지 않는다. 먼저 크기·위치를 맞추게 한다.
 const [chosen,setChosen]=useState<File|null>(null);
 // 1.21 선수 사진은 올릴 때 배경을 지워(누끼) 저장한다(사장님 요청 — 모든 선수 이미지를 누끼 버전으로).
 // 이용자 기기 안에서만 처리하고(app/cutout.ts), 원하지 않으면 끄고 올릴 수 있다. 실패하면 원본을 올린다.
 const [cut,setCut]=useState(kind==="memberPhoto");
 const [step,setStep]=useState("");
 function pick(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value="";
  if(!file)return;
  setState({busy:false,error:""});
  setChosen(file);
 }
 async function upload(file:File,forceCut=false){
  setState({busy:true,error:""});
  try{
   let small:File=await shrink(file);
   if(cut||forceCut){setStep("배경 지우는 중… (처음 한 번은 몇 초 더 걸려요)");small=await removeBackground(small);setStep("")}
   const body=new FormData();
   body.append("file",small,file.name);body.append("kind",kind);body.append("teamId",teamId);
   if(memberId)body.append("memberId",memberId);
   const res=await fetch("/api/image",{method:"POST",body});
   const out=await res.json().catch(()=>({})) as {key?:string;error?:string};
   if(!res.ok||!out.key)throw new Error(out.error||"이미지를 올리지 못했어요.");
   await onSaved(out.key);
   setState({busy:false,error:""});
   setChosen(null);
  }catch(err){setStep("");setState({busy:false,error:err instanceof Error?err.message:"이미지를 올리지 못했어요."})}
 }
 if(!ready)return <div><label style={{marginBottom:8}}>{title}</label><p className="data-note">이미지 저장소가 아직 연결되지 않아 사진을 올릴 수 없어요. 관리자가 저장소를 연결하면 바로 쓸 수 있어요.</p></div>;
 if(chosen)return <div>
  <label style={{marginBottom:8}}>{title}</label>
  <ImageCropper file={chosen} busy={state.busy} onCancel={()=>{setChosen(null);setState({busy:false,error:""})}} onDone={upload} square={kind==="teamPhoto"}/>
  {kind==="memberPhoto"&&<label className="row cut-opt"><Checkbox checked={cut} disabled={state.busy} onCheckedChange={x=>setCut(x===true)}/>배경 지우고 올리기(누끼) — 공유 포스터에서 선수만 보여요</label>}
  {step&&<p className="data-note" role="status">{step}</p>}
  {state.error&&<p className="error-bar" role="alert" style={{marginTop:10}}>{state.error}</p>}
 </div>;
 return <div>
  <label style={{marginBottom:8}}>{title}</label>
  <div className="image-field">
   {current?<img className="preview" src={imageUrl(current)} alt={title}/>:<span className="preview">없음</span>}
   <label className="btn" style={{margin:0}}>{state.busy?<LoaderCircle className="loader" size={16}/>:<Upload size={16}/>}{state.busy?" 올리는 중":" 이미지 선택"}
    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled||state.busy} onChange={pick}/>
   </label>
   {current&&!state.busy&&<button type="button" className="btn" onClick={()=>onSaved("")}>삭제</button>}
   {/* 1.23: 1.21 전에 올려 배경이 그대로인 사진도 다시 고르지 않고 배경만 지운다(사장님 요청 — 선수마다 사진 모양이 달라 보임). */}
   {kind==="memberPhoto"&&current&&!state.busy&&<button type="button" className="btn" disabled={disabled} onClick={async()=>{try{setState({busy:true,error:""});const r=await fetch(imageUrl(current));if(!r.ok)throw new Error("사진을 불러오지 못했어요.");const blob=await r.blob();await upload(new File([blob],blob.type==="image/png"?"photo.png":"photo.jpg",{type:blob.type||"image/jpeg"}),true)}catch(err){setState({busy:false,error:err instanceof Error?err.message:"배경을 지우지 못했어요."})}}}>배경 지우기</button>}
  </div>
  <p className="data-note">PNG · JPG · WEBP, 2MB 이하. 고른 뒤 크기와 위치를 맞출 수 있어요.</p>
  {step&&<p className="data-note" role="status">{step}</p>}
  {state.error&&<p className="error-bar" role="alert" style={{marginTop:10}}>{state.error}</p>}
 </div>;
}
type PickedPlace={venue?:string;name?:string;address:string;lotAddress?:string;category?:string;lat?:number|string;lng?:number|string};
const SOCIAL_LABEL:Record<string,string>={kakao:"카카오",google:"구글",naver:"네이버",apple:"Apple"};
// 혼자 있는 팀의 주장이면 탈퇴와 함께 팀이 해산된다(lib/model.ts dissolveTeam). 미리 알린다.
const CAPTAIN_NOTE=" 다른 팀원이 없는 팀의 주장이라면 그 팀은 해산되고, 앞으로 잡힌 경기는 취소돼요.";
// 탈퇴 조건(주장 인계 등)은 서버가 여기서 먼저 확인하고, 통과하면 사업자 로그인 주소를 준다.
async function closeWithProvider(provider:string){
 try{
  const res=await fetch("/api/"+provider,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({action:"close"})});
  const out=await res.json().catch(()=>({})) as {location?:string;error?:string};
  if(!res.ok||!out.location)throw new Error(out.error||"탈퇴를 시작하지 못했어요.");
  window.location.href=out.location;
 }catch(err){toast.error(err instanceof Error?err.message:"탈퇴를 시작하지 못했어요.")}
}
// 서비스 관리 — 팀 목록. 팀이 늘어도 볼 수 있게 위 숫자 칸을 눌러 거르고, 이름·지역으로 찾고,
// 10개씩 더 본다(2026-09-25 사장님 요청). 할 일이 있는 승인 대기가 있으면 그것부터 보여준다.
const TEAM_LABEL:Record<string,string>={pending:"승인 대기",active:"승인 완료",rejected:"반려",suspended:"이용 정지",closed:"해산"};
const TEAM_TABS=[{key:"all",label:"등록 팀"},{key:"pending",label:"승인 대기"},{key:"active",label:"활성 팀"},{key:"suspended",label:"이용 정지"}] as const;
const TEAM_ORDER:Record<string,number>={pending:0,suspended:1,active:2,rejected:3,closed:4};
// 1.38 가입자 통계(운영자만, 숫자만). 서버(app/api/app)가 운영자에게만 userStats 를 싣는다.
// 기간은 한국 날짜로 오늘을 포함한다. 접속한 사람은 마지막 접속 날짜로 센다(2026-10-20부터 기록).
function AdminUsers({u}:{u?:Row|null}){
 if(!u)return null;
 const row=(name:string,a:number,b:number,c:number,d?:number)=><div role="row"><b role="rowheader">{name}</b><span>{a}</span><span>{b}</span><span>{c}</span><span>{d??"—"}</span></div>;
 return <div className="admin-users">
  <h3 className="admin-users-title">가입자</h3>
  <div className="admin-sum" role="table" aria-label="가입자 수">
   <div role="row" className="head"><span role="columnheader"/><span role="columnheader">오늘</span><span role="columnheader">7일</span><span role="columnheader">30일</span><span role="columnheader">전체</span></div>
   {row("새 가입",u.new1,u.new7,u.new30,u.total)}
   {row("접속한 사람",u.active1,u.active7,u.active30)}
  </div>
  <dl className="admin-users-more">
   <div><dt>팀에 들어간 사람</dt><dd>{u.inTeam}</dd></div>
   <div><dt>알림 켠 사람</dt><dd>{u.push}</dd></div>
   <div><dt>카카오</dt><dd>{u.kakao}</dd></div>
   <div><dt>네이버</dt><dd>{u.naver}</dd></div>
   <div><dt>Apple</dt><dd>{u.apple??0}</dd></div>
   <div><dt>구글</dt><dd>{u.google}</dd></div>
   <div><dt>이메일</dt><dd>{u.local}</dd></div>
  </dl>
  <p className="data-note">숫자만 보여요. 누가 가입했는지는 보이지 않아요. 접속한 사람은 2026년 10월 20일부터 센 숫자예요.</p>
 </div>;
}
function AdminTeams({v,busy,run,setModal}:{v:Row;busy:boolean;run:(c:Record<string,unknown>)=>void;setModal:(m:Record<string,unknown>)=>void}){
 // 1.32 종목으로 나눠 보기(축구 = 축구 팀 + 둘 다, 풋살 = 풋살 팀 + 둘 다). 위 요약 줄은 늘 전체 합계.
 const all:Row[]=v.teams??[];const [sport,setSport]=useState<"all"|"soccer"|"futsal">("all");
 const teams:Row[]=sport==="all"?all:all.filter(t=>teamSportOf(t)==="both"||teamSportOf(t)===sport);
 const sc=(k:string)=>all.filter(t=>teamSportOf(t)===k).length,gs=v.adminStats;
 const count=(k:string)=>k==="all"?teams.length:teams.filter(t=>t.status===k).length;
 const [tab,setTab]=useState<string>(()=>count("pending")?"pending":"all"),[query,setQuery]=useState(""),[limit,setLimit]=useState(10);
 const pick=(k:string)=>{setTab(k);setLimit(10)};
 const shown=teams.filter(t=>(tab==="all"||t.status===tab)&&teamMatches(t,query))
  .sort((a,b)=>(TEAM_ORDER[a.status]??9)-(TEAM_ORDER[b.status]??9)||String(a.name).localeCompare(String(b.name),"ko"));
 return <>
  <AdminUsers u={v.userStats}/>
  <div className="admin-sport">
   <div className="seg" role="tablist" aria-label="종목">{([["all","전체"],["soccer","축구"],["futsal","풋살"]] as const).map(([k,n])=><button key={k} type="button" role="tab" aria-selected={sport===k} className={sport===k?"on":""} onClick={()=>{setSport(k);setLimit(10)}}>{n}</button>)}</div>
   <div className="admin-sum" role="table" aria-label="종목별 합계">
    <div role="row" className="head"><span role="columnheader"/><span role="columnheader">전체</span><span role="columnheader">축구</span><span role="columnheader">풋살</span><span role="columnheader">둘 다</span></div>
    <div role="row"><b role="rowheader">팀</b><span>{all.length}</span><span>{sc("soccer")}</span><span>{sc("futsal")}</span><span>{sc("both")}</span></div>
    {gs&&([["경기(취소 제외)",gs.games],["다가오는 경기",gs.upcoming],["모집 중",gs.listings]] as [string,{total:number;soccer:number;futsal:number}][]).map(([n,x])=><div role="row" key={n}><b role="rowheader">{n}</b><span>{x.total}</span><span>{x.soccer}</span><span>{x.futsal}</span><span>—</span></div>)}
   </div>
  </div>
  <div className="stats-grid" style={{marginBottom:18}}>{TEAM_TABS.map(x=><button type="button" key={x.key} className={"stat-card stat-tab"+(tab===x.key?" is-on":"")} aria-pressed={tab===x.key} onClick={()=>pick(x.key)}><div className="stat-label">{x.label}</div><div className="stat-value">{count(x.key)}</div></button>)}</div>
  <input placeholder="팀 이름이나 지역으로 찾기" value={query} onChange={e=>{setQuery(e.target.value);setLimit(10)}} style={{marginBottom:16}}/>
  <div className="admin-grid">{shown.slice(0,limit).map((t:Row)=><section className="panel" key={t.id}><div className="row between"><h3>{t.name} <span className="sport-tag">{TEAM_SPORT_NAME[teamSportOf(t)]}</span></h3><span className={"badge "+(t.status==="pending"?"badge-orange":t.status==="active"?"badge-green":"badge-red")}>{TEAM_LABEL[t.status]??t.status}</span></div><p className="data-note">{t.region} · 신청자 {t.applicantName}</p><p className="small muted" style={{marginTop:12}}>{t.description}</p>{t.reason&&<p className="data-note">사유: {t.reason}</p>}{t.status==="suspended"&&<p className="data-note">{t.suspendedUntil?localDay(t.suspendedUntil)+"까지 정지":"기간 없이 정지(복구할 때까지)"}</p>}<div className="action-strip">{t.status==="pending"&&<><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"approveTeam",teamId:t.id})}>팀 승인</button><button className="btn" onClick={()=>setModal({kind:"reason",command:"rejectTeam",teamId:t.id,title:"팀 등록 반려"})}>반려</button></>}{t.status==="active"&&<button className="btn btn-danger" onClick={()=>setModal({kind:"reason",command:"suspendTeam",teamId:t.id,title:"팀 이용 정지"})}>이용 정지</button>}{t.status==="suspended"&&<button className="btn btn-green" disabled={busy} onClick={()=>run({type:"restoreTeam",teamId:t.id})}>이용 복구</button>}</div></section>)}</div>
  {!shown.length&&<Empty title={query?"찾는 팀이 없어요":"해당하는 팀이 없어요"}/>}
  {shown.length>limit&&<button type="button" className="btn notice-more" style={{margin:"16px auto 0"}} onClick={()=>setLimit(l=>l+10)}>더 보기 ({shown.length-limit}개 남음)</button>}
 </>;
}
// 운영 데이터를 파일로 내려받고 되돌린다. D1 이 사라지면 복구할 다른 수단이 없다.
export function BackupPanel(){
 const [file,setFile]=useState<File|null>(null),[confirm,setConfirm]=useState(""),[busy,setBusy]=useState(false);
 // 파일을 만드는 데 몇 초 걸린다. 예전엔 링크라서 그동안 아무 표시가 없어 "안 눌린다"고 느꼈다
 // (2026-09-24 사장님). 직접 받아서 진행 중·완료·실패를 보여준다.
 const [saving,setSaving]=useState(false);
 async function download(){
  setSaving(true);
  try{
   const res=await fetch("/api/backup",{cache:"no-store",credentials:"same-origin"});
   if(!res.ok){const out=await res.json().catch(()=>({})) as {error?:string};throw new Error(out.error||"백업 파일을 만들지 못했어요.")}
   const name=/filename="([^"]+)"/.exec(res.headers.get("content-disposition")??"")?.[1]??"teamkick-backup.json";
   const url=URL.createObjectURL(await res.blob());
   const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
   toast.success("백업 파일을 내려받았어요 · "+name);
  }catch(err){toast.error(err instanceof Error?err.message:"백업 파일을 만들지 못했어요.")}
  finally{setSaving(false)}
 }
 async function restore(e:FormEvent){
  e.preventDefault();
  if(!file)return toast.error("백업 파일을 골라주세요.");
  setBusy(true);
  try{
   const text=await file.text();
   let parsed:unknown;
   try{parsed=JSON.parse(text)}catch{throw new Error("백업 파일을 읽지 못했어요. JSON 파일이 맞는지 확인해주세요.")}
   const res=await fetch("/api/backup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirm,file:parsed})});
   const out=await res.json().catch(()=>({})) as {error?:string;accounts?:number;forgotten?:number;exportedAt?:string};
   if(!res.ok)throw new Error(out.error||"복원하지 못했어요.");
   toast.success("복원했어요. 계정 "+(out.accounts??0)+"개를 되살렸어요."+(out.forgotten?" 백업 뒤에 탈퇴한 "+out.forgotten+"명은 되살리지 않았어요.":"")+" 화면을 새로고침해주세요.");
   setFile(null);setConfirm("");
  }catch(err){toast.error(err instanceof Error?err.message:"복원하지 못했어요.")}
  finally{setBusy(false)}
 }
 return <section className="panel" style={{marginTop:24}}>
  <h2 className="view-heading">데이터 백업</h2>
  <p className="data-note">팀·경기·투표·출석·기록을 파일 하나로 내려받아요. 정기적으로 받아 안전한 곳에 보관해주세요.</p>
  <p className="data-note">비밀번호와 로그인 정보는 담기지 않아요. 그래서 복원해도 각자 &quot;비밀번호 찾기&quot;로 다시 정해야 해요. 카카오로 가입한 분은 그대로 로그인돼요.</p>
  <div className="action-strip"><button type="button" className="btn" disabled={saving} onClick={download}>{saving?<LoaderCircle className="loader" size={16}/>:<Download size={16}/>}{saving?"백업 파일 만드는 중…":"백업 파일 내려받기"}</button></div>
  <form className="form-grid" style={{marginTop:24}} onSubmit={restore}>
   <h3>백업 파일로 복원</h3>
   <p className="data-note">지금 저장된 팀·경기·기록을 <strong>모두 파일 내용으로 바꿔요.</strong> 되돌릴 수 없으니 먼저 위에서 지금 상태를 내려받아 두세요.</p>
   <label>백업 파일<input type="file" accept="application/json,.json" onChange={(e:ChangeEvent<HTMLInputElement>)=>setFile(e.target.files?.[0]??null)}/></label>
   <label>확인 문구<input value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="복원합니다"/></label>
   <p className="data-note">위 칸에 <strong>복원합니다</strong> 를 그대로 입력해야 진행돼요.</p>
   <button type="submit" className="btn btn-danger" disabled={busy||!file}>{busy?<LoaderCircle className="loader" size={16}/>:null}백업 파일로 복원하기</button>
  </form>
 </section>;
}
export function VenuePicker({v,field,ready,demo=false}:{v:{games?:Row[]};field:(k:string,value:unknown)=>void;ready:boolean;demo?:boolean}){
 const [query,setQuery]=useState(""),[places,setPlaces]=useState<PickedPlace[]>([]),[picked,setPicked]=useState<PickedPlace|null>(null);
 const [state,setState]=useState({busy:false,error:"",searched:false});
 const recent:PickedPlace[]=[...new Map<string,PickedPlace>((v.games??[]).filter((g:Row)=>g.venue&&g.address)
  .sort((a:Row,b:Row)=>String(b.start).localeCompare(String(a.start)))
  .map((g:Row)=>[g.venue+"|"+g.address,{venue:g.venue,address:g.address,lat:g.lat,lng:g.lng}] as [string,PickedPlace])).values()].slice(0,4);
 async function search(){
  const q=query.trim();if(!q)return;
  setState({busy:true,error:"",searched:true});
  try{
   const res=await fetch("/api/places?q="+encodeURIComponent(q));
   const out=await res.json().catch(()=>({})) as {places?:PickedPlace[];error?:string};
   if(!res.ok)throw new Error(out.error||"장소 검색에 실패했어요.");
   setPlaces(out.places??[]);setState({busy:false,error:"",searched:true});
  }catch(err){setPlaces([]);setState({busy:false,error:err instanceof Error?err.message:"장소 검색에 실패했어요.",searched:true})}
 }
 function choose(p:PickedPlace){
  field("venue",p.venue??p.name??"");field("address",p.address);
  field("lat",p.lat??"");field("lng",p.lng??"");
  // 고르고 나면 후보 목록은 치운다. 남겨두면 무엇을 골랐는지 알기 어렵다.
  setPicked(p);setPlaces([]);setQuery("");setState({busy:false,error:"",searched:false});
 }
 return <div className="gap-grid" style={{gap:10}}>
  {demo?<p className="data-note">샘플에서는 구장 검색을 쓸 수 없어요. 구장 이름과 주소는 아래에 직접 입력해보세요.</p>:ready?<>
   <label>구장 검색
    <div className="row" style={{gap:8,marginTop:7}}>
     <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="예: 수지체육공원 축구장"
      onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();search()}}}/>
     <button type="button" className="btn" disabled={state.busy} onClick={search}>{state.busy?<LoaderCircle className="loader" size={16}/>:<Search size={16}/>}</button>
    </div>
   </label>
   {picked&&<p className="data-note" role="status">고른 구장: <strong>{picked.venue??picked.name}</strong> · {picked.address} <button type="button" className="text-link" onClick={()=>setPicked(null)}>다시 검색</button></p>}
   {state.error&&<p className="data-note">{state.error}</p>}
   {places.map((p,i)=><button type="button" key={i} className="notice" style={{textAlign:"left",width:"100%",border:0,background:"none",padding:"12px 0"}} onClick={()=>choose(p)}>
    <p><strong>{p.name}</strong>{p.category?<span className="badge" style={{marginLeft:8}}>{p.category}</span>:null}</p>
    <span>{p.address}{p.lotAddress&&p.lotAddress!==p.address?" · "+p.lotAddress:""}</span>
   </button>)}
   {state.searched&&!state.busy&&!state.error&&!places.length&&<p className="data-note">검색 결과가 없어요. 아래에 직접 입력해주세요.</p>}
  </>:<p className="data-note">장소 검색이 설정되지 않았어요. 구장 이름과 주소를 직접 입력해주세요.</p>}
  {!!recent.length&&<div><label style={{marginBottom:6}}>자주 쓰는 구장</label><div className="fav-venues">{recent.map((r,i)=><button type="button" key={i} className="fav-venue" onClick={()=>choose(r)}><MapPin size={15}/><span>{r.venue}</span></button>)}</div></div>}
 </div>;
}
// 용병 신청자 스펙 한 줄(신청받은 팀 운영진에게만 온다. 키·몸무게는 주장에게만).
function SpecLine({spec,short}:{spec?:Row;short?:boolean}){
 if(!spec)return null;
 // 1.19 용병 신청 목록은 주포지션·주발·키·몸무게만(사장님 요청). 점 대신 작은 칩으로.
 if(short){const bits=[spec.main,spec.foot,spec.height?spec.height+"cm":"",spec.weight?spec.weight+"kg":""].filter(Boolean);return bits.length?<p className="spec-chips">{bits.map((b:string)=><i key={b}>{b}</i>)}</p>:null}
 const bits=[[spec.main,spec.sub].filter(Boolean).join("·"),spec.foot,spec.height?spec.height+"cm":"",spec.weight?spec.weight+"kg":"",(spec.regions??[]).join("·"),spec.played?"팀킥 "+spec.played+"경기 "+spec.goals+"골 "+spec.assists+"도움":"팀킥 기록 없음"].filter(Boolean);
 return <p className="spec-line">{bits.join(" · ")}{spec.instagram&&<> · <a href={"https://instagram.com/"+encodeURIComponent(spec.instagram)} target="_blank" rel="noopener noreferrer">@{spec.instagram}</a></>}</p>;
}
// 포지션 고르기 — 공격수·미드필더·수비수·골키퍼 줄마다 칩. 예전 값(FW 등)이면 그 줄 첫 칸처럼 보이지 않고 그룹만 표시.
function PositionPicker({label,value,onChange,allowEmpty=false}:{label:string;value:string;onChange:(x:string)=>void;allowEmpty?:boolean}){
 return <div className="field-block pos-picker"><span className="field-label">{label}{value?<em> · {value}{positionName(value)?" "+positionName(value):""}</em>:allowEmpty?<em> · 없음</em>:null}</span>
  {POSITION_GROUPS.map(([g,name,list])=><div className="pos-row" key={g}><span className="pos-group">{name}</span><div className="chip-row wrap">{list.map(([code,ko])=><button type="button" key={code} className={"pos-chip"+(value===code?" on":"")} aria-pressed={value===code} onClick={()=>onChange(code)}><b>{code}</b><small>{ko}</small></button>)}</div></div>)}
 </div>;
}
// 매칭 탭 카드(스쿼디 참고). 왼쪽 팀 로고 + 팀 이름, 오른쪽 비용, 아래 한 줄에 "10. 5. (월) · 오전 10:00" 과 칩,
// 그 아래 구장 이름과 주소. 팀이 많아져도 한 화면에 여러 개 보이게 작게, 서로 구분되게 상자로.
function MatchCard({team,title,price,start,end,chips,venue,address,badge,action,onOpen,onTeam,extra}:{team?:Row;title:ReactNode;price?:string;start:string;end?:string;chips:string[];venue?:string;address?:string;badge?:ReactNode;action?:ReactNode;onOpen?:()=>void;onTeam?:()=>void;extra?:ReactNode}){
 const body=<>
  <div className="mc-top">{onTeam?<button type="button" className="mc-team" onClick={onTeam} aria-label="팀 프로필 보기"><Crest name={typeof title==="string"?title:team?.name} color={team?.color} logo={team?.logo}/><strong>{title}</strong></button>:<><Crest name={typeof title==="string"?title:team?.name} color={team?.color} logo={team?.logo}/><strong>{title}</strong></>}{price&&<span className={"mc-price"+(price==="무료"?" free":"")}>{price}</span>}</div>
  <div className="mc-when"><b>{whenRange(start,end)}</b>{chips.filter(Boolean).map(c=><span key={c} className="mc-chip">{c}</span>)}{badge}</div>
  {venue&&<span className="mc-venue">{venue}</span>}{address&&<span className="mc-addr">{address}</span>}{extra}</>;
 if(onOpen)return <button type="button" className="mcard mcard-btn" onClick={onOpen}>{body}</button>;
 return <article className="mcard">{body}{action&&<div className="mc-act">{action}</div>}</article>;
}
// 용병 모집 안내(1.17): 참가비 · 최소 출전 보장 · 포지션별 남은 자리.
const won=(n:number)=>n%10000===0?n/10000+"만원":n%1000===0&&n>10000?(n/10000).toString()+"만원":n.toLocaleString()+"원";
// 1.19: 참가비를 글로 적었으면("GK 무료") 그대로, 금액이면 금액으로. 보증금은 있을 때만.
const guestFeeText=(fee?:number,note?:string)=>note?"참가비 "+note:Number(fee)>0?"참가비 "+won(Number(fee)):"참가비 무료";
const depositText=(d?:number)=>Number(d)>0?"노쇼 보증금 "+won(Number(d)):"";
const posLine=(z:Row)=>{const want=z.positions as Record<string,number>|null;if(!want)return null;const left=(z.positionsLeft??want) as Record<string,number>;
 return <div className="pos-line">{GUEST_POS.filter((k:string)=>want[k]).map((k:string)=><span key={k} className={"pos-pill pos-"+k+(left[k]?"":" full")}>{k} {left[k]??0}<small>/{want[k]}</small></span>)}</div>};
function GuestTerms({z}:{z:Row}){
 return <div className="guest-terms"><span>{guestFeeText(z.fee,z.feeNote)}</span>{depositText(z.deposit)&&<span>{depositText(z.deposit)}</span>}{z.minPlay&&<span>최소 출전 {z.minPlay}</span>}{posLine(z)}</div>;
}
// 모집 글 비용은 **상대팀이 내는 구장비**로 보여준다(전체 구장비가 아니라). 예전 글처럼 값이 없으면 협의.
const opponentPrice=(g:Row)=>g.opponentCost!=null?(Number(g.opponentCost)>0?"상대팀 구장비 "+Number(g.opponentCost).toLocaleString()+"원":"상대팀 구장비 무료"):Number(g.cost)>0?"상대팀 구장비 협의":"무료";
export function Matching(p:any){
 const {v,busy,setModal,run,captain,manager,initialTab,demo}=p;
 // 1.32 관심 구장만 보기(관심 구장이 있을 때만 버튼이 보인다)
 const [favOnly,setFavOnly]=useState(false),[guestView,setGuestView]=useState<"list"|"players">("list");const hasFav=!!(v.favVenues??[]).length;const favPass=(g:Row)=>!favOnly||isFavGame(v,g);
 const [tab,setTab]=useState(initialTab||(v.teamId?"open":"guest")),[now]=useState(()=>Date.now());
 // 검색어는 치는 대로가 아니라 **검색 단추를 눌렀을 때** 반영한다(사용자 요청).
 // `draft` 는 입력칸에 보이는 글, `query` 는 실제로 적용된 글이다.
 const [draft,setDraft]=useState(""),[query,setQuery]=useState("");
 const [date,setDate]=useState("");
 // 예전에는 지역이 검색어 안에 섞여 있어 따로 고를 수 없었고, 주소는 아예 찾지 못했다.
 // (`서울 마포구 월드컵로` 로 등록한 구장을 "마포" 로 찾으면 아무것도 안 나왔다.)
 const hay=(g:Row)=>[g.region,g.venue,g.address,v.teams.find((t:Row)=>t.id===g.home)?.name].filter(Boolean).join(" ");
 const term=query.trim();
 // 검색칸 하나로 팀 이름·구장·주소·지역을 함께 찾는다(사장님 요청). 날짜는 따로 고른다.
 // 1.19: 대소문자·띄어쓰기를 가리지 않는다("oz" 로 "FC OZ" 도 찾힌다).
 const hit=(text:string)=>!term||norm(text).includes(norm(term));
 const matches=(g:Row)=>(!date||localDay(g.start)===date)&&hit(hay(g));
 // 가까운 경기부터 보여준다. 예전에는 저장된 차례 그대로라 새 모집글이 아래에 묻혔다.
 const byDate=(a:Row,b:Row)=>String(a.start).localeCompare(String(b.start));
 const listings=v.listings.filter(matches).filter(favPass).sort(byDate);
 // 용병 목록에도 같은 조건을 그대로 적용한다. 칸은 하나만 두고 탭에 따라 대상만 바꾼다.
 const guestHay=(z:Row)=>[z.region,z.venue,z.address,z.teamName].filter(Boolean).join(" ");
 const guestListings=(v.guestListings??[]).filter((z:Row)=>
   (!date||localDay(z.start)===date)&&hit(guestHay(z))&&favPass(z)).sort(byDate);
 const filtered=!!date||!!term||favOnly;
 const favChip=hasFav?<button type="button" className={"chip-btn fav-filter"+(favOnly?" on":"")} aria-pressed={favOnly} onClick={()=>setFavOnly(x=>!x)}>★ 관심 구장만</button>:null;
 // 1.20 구장별 보기(사장님 요청 — "수지체육공원 누르면 시간대별로 매칭 구하는 팀"). 지도는 카카오 지도 키가 있어야 해서
 // 먼저 구장 이름으로 묶는다. 같은 구장이면 시간순으로 모아 보여준다.
 // 1.21 시간순 · 구장별 · 지도(사장님 승인 시안). 구장별·지도에서는 날짜 줄과 시간대 칩으로 거른다.
 const [mode,setMode]=useState<"time"|"venue"|"map">("time"),[venue,setVenue]=useState(""),[allVenues,setAllVenues]=useState(false),[slot,setSlot]=useState("all");
 const byVenue=mode!=="time";
 const SLOTS:[string,string][]=[["all","전체"],["dawn","새벽"],["am","오전"],["pm","오후"],["eve","저녁"]];
 const slotOf=(iso:string)=>{const h=new Date(Date.parse(iso)+9*3600e3).getUTCHours();return h<7?"dawn":h<12?"am":h<18?"pm":"eve"};
 const slotted=byVenue?listings.filter((g:Row)=>slot==="all"||slotOf(g.start)===slot):listings;
 const venueOf=(g:Row)=>String(g.venue||g.address||"구장 미정").trim();
 const recentList=[...new Set((v.games as Row[]).filter((g:Row)=>g.status!=="cancelled"&&Date.parse(g.start)<=now).sort((a:Row,b:Row)=>String(b.start).localeCompare(String(a.start))).map((g:Row)=>norm(venueOf(g))))];
 const recentOf=(k:string)=>{const i=recentList.indexOf(k);return i<0?1e6:i};
 const venues=[...slotted.reduce((m:Map<string,Row[]>,g:Row)=>{const k=norm(venueOf(g));m.set(k,[...(m.get(k)??[]),g]);return m},new Map<string,Row[]>()).entries()]
  .map(([key,list])=>({key,list,name:venueOf(list[0]),area:String(list[0].address??"").split(/\s+/).slice(0,2).join(" ")||String(list[0].region??"")}))
  // 1.21 우리 팀이 최근에 쓴 구장을 앞에(사장님 메모), 그다음 모집 많은 순.
  .sort((a,b)=>recentOf(a.key)-recentOf(b.key)||b.list.length-a.list.length||a.name.localeCompare(b.name,"ko"));
 const venueKey=venues.some(x=>x.key===venue)?venue:venues[0]?.key??"";
 const venueList=venues.find(x=>x.key===venueKey)?.list??[];
 // 같은 날 등록된 시간 사이가 비면 "등록된 모집 없음" 줄을 넣는다(구장 운영 시간은 계절마다 달라 미리 정한 칸은 쓰지 않는다).
 const venueLine:Row[]=[];venueList.forEach((g:Row,i:number)=>{const p=venueList[i-1];if(p&&localDay(p.start)===localDay(g.start)&&Date.parse(p.end)<Date.parse(g.start))venueLine.push({gap:true,id:"gap-"+g.id,start:p.end,end:g.start});venueLine.push(g)});
 // 1.22 날짜 줄은 이번 달 마지막 날까지(사장님 메모 — "10월 날짜까지 다"). 월말이 가까우면 최소 14일.
 const kNow=new Date(now+9*3600e3),monthLeft=new Date(Date.UTC(kNow.getUTCFullYear(),kNow.getUTCMonth()+1,0)).getUTCDate()-kNow.getUTCDate()+1;
 const days=Array.from({length:Math.max(14,monthLeft)},(_,i)=>{const d=new Date(now+9*3600e3+i*864e5);return {key:d.toISOString().slice(0,10),d:d.getUTCDate(),w:d.getUTCDay(),i}});
 const dayCount=(k:string)=>v.listings.filter((g:Row)=>localDay(g.start)===k&&hit(hay(g))).length;
 function resetFilters(){setDraft("");setQuery("");setDate("");setFavOnly(false)}
 const dateText=date?(()=>{const d=new Date(date+"T00:00:00Z");return (d.getUTCMonth()+1)+"월 "+d.getUTCDate()+"일 ("+"일월화수목금토"[d.getUTCDay()]+")"})():"날짜 선택";
 const searchBar=<div className="filter-bar search-bar">
  <form className="search-line one-search" onSubmit={e=>{e.preventDefault();setQuery(draft)}}>
   <div className="search-input"><Search size={17} className="muted"/>
    <input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="팀 이름 · 구장 · 주소 · 지역" aria-label="팀 이름, 구장, 주소 또는 지역 검색" style={{border:0}}/>
   </div>
   <label className={"date-pick"+(date?" on":"")}><CalendarDays size={16}/><span>{dateText}</span><input type="date" aria-label="경기 날짜 선택" value={date} onChange={e=>setDate(e.target.value)} onClick={e=>{try{(e.currentTarget as HTMLInputElement&{showPicker?:()=>void}).showPicker?.()}catch{}}}/></label>
   <button type="submit" className="btn btn-green">검색</button>
  </form>
  {favChip}{filtered&&<button type="button" className="text-link" onClick={resetFilters}>조건 지우기</button>}
 </div>;
 const mine=v.requests.filter((r:Row)=>r.teamId===v.teamId),received=v.requests.filter((r:Row)=>v.games.some((g:Row)=>g.id===r.gameId&&g.home===v.teamId));
 // 끝난 경기의 신청은 목록에서 뺀다(1.19).
 const teamGuests=(v.guests??[]).filter((x:Row)=>["pending","approved"].includes(x.status)&&Date.parse(v.games.find((y:Row)=>y.id===x.gameId)?.end??"")>now);
 const guestLabel:Record<string,string>={pending:"승인 대기",approved:"용병 확정",rejected:"거절됨",withdrawn:"철회됨",closed:"모집 마감",cancelled:"취소됨"};
 const status:any={pending:"수락 대기",accepted:"매칭 확정",rejected:"거절됨",withdrawn:"철회됨",closed:"모집 종료",changed:"조건 변경 · 재신청 필요"};
 const pendingIn=received.filter((r:Row)=>r.status==="pending").length,guestIn=manager?teamGuests.filter((x:Row)=>x.status==="pending").length:0;
 const gameOf=(id:string)=>[...v.games,...v.listings,...(v.matchedListings??[])].find((g:Row)=>g.id===id);
 const teamById=(id?:string)=>v.teams.find((t:Row)=>t.id===id);
 const chatRoomOf=(r:Row)=>"match:"+r.gameId+":"+r.teamId;
 return <><Tabs value={tab} onValueChange={setTab}><TabsList className="mb-5 tab-scroll"><TabsTrigger value="open">모집 중</TabsTrigger><TabsTrigger value="confirmed">모집 완료</TabsTrigger>{captain&&<TabsTrigger value="received">받은 신청{pendingIn>0&&<i className="red-dot" aria-label={"새 신청 "+pendingIn+"건"}>{pendingIn}</i>}</TabsTrigger>}<TabsTrigger value="mine">우리 팀 매칭 내역</TabsTrigger><TabsTrigger value="guest">용병{guestIn>0&&<i className="red-dot" aria-label={"용병 신청 "+guestIn+"건"}>{guestIn}</i>}</TabsTrigger></TabsList></Tabs>
 {tab==="open"&&<>{searchBar}{(!!v.listings.length)&&<div className="seg venue-view" role="tablist" aria-label="모집글 보기 방식">{([["time","시간순"],["venue","구장별"],["map","지도"]] as const).map(([k,n])=><button key={k} role="tab" aria-selected={mode===k} className={mode===k?"on":""} onClick={()=>setMode(k)}>{n}</button>)}</div>}
  {byVenue&&!!v.listings.length&&<><div className="day-strip" role="group" aria-label="날짜">{[{key:"",label:"전체",sub:"",w:-1},...days.map(x=>({key:x.key,label:String(x.d),sub:x.i===0?"오늘":"일월화수목금토"[x.w],w:x.w}))].map(x=><button key={x.key||"all"} type="button" aria-pressed={date===x.key} className={(date===x.key?"on":"")+(x.w===0?" sun":x.w===6?" sat":"")} onClick={()=>setDate(x.key)}><small>{x.sub||"모든 날"}</small><b>{x.label}</b>{x.key&&<i>{dayCount(x.key)}</i>}</button>)}</div>
   <div className="slot-chips" role="group" aria-label="시간대">{SLOTS.map(([k,n])=><button key={k} type="button" aria-pressed={slot===k} className={slot===k?"on":""} onClick={()=>setSlot(k)}>{n}<i>{listings.filter((g:Row)=>k==="all"||slotOf(g.start)===k).length}</i></button>)}</div></>}
  {mode==="map"&&!!v.listings.length&&(v.mapKey?<VenueMap apiKey={String(v.mapKey)} region={String(v.myRegion??"")} selected={venueKey} onSelect={(k:string)=>setVenue(k)} venues={venues.map(x=>({key:x.key,name:x.name,lat:x.list.find((g:Row)=>typeof g.lat==="number")?.lat,lng:x.list.find((g:Row)=>typeof g.lng==="number")?.lng,count:x.list.length}))}/>
   :<p className="data-note">지도는 카카오 지도 키(JavaScript 키)가 서버에 들어가면 보여요. 지금은 아래 구장 칩으로 골라 주세요.</p>)}
  {byVenue&&!!venues.length&&<div className={"venue-chips"+(allVenues?" all":"")}>{(allVenues?venues:venues.filter((x,i)=>i<4||x.key===venueKey)).map(x=><button key={x.key} type="button" className={"venue-chip"+(venueKey===x.key?" on":"")} aria-pressed={venueKey===x.key} onClick={()=>setVenue(x.key)}><MapPin size={14}/><span><b>{x.name}</b><small>{x.area}</small></span><i>{x.list.length}</i></button>)}{venues.length>4&&<button type="button" className="venue-more" onClick={()=>setAllVenues(o=>!o)}>{allVenues?"접기":"더보기 "+(venues.length-4)}</button>}</div>}
  {byVenue&&!!venueList.length&&<div className="venue-head"><b>{venueOf(venueList[0])}</b><FavStar v={v} g={venueList[0]} run={run} demo={!!demo} small/></div>}
  {byVenue&&!venues.length&&!!listings.length&&<p className="gap-row only">이 시간대엔 등록된 모집이 없어요.</p>}
  <div className="mcard-list">{(byVenue?venueLine:listings).map((g:Row)=>{if(g.gap)return <div key={g.id} className="gap-row"><span>{whenRange(g.start,g.end).replace(/^\S+ /,"")}</span><span>등록된 모집 없음</span></div>;const t=v.teams.find((t:Row)=>t.id===g.home),sent=mine.find((r:Row)=>r.gameId===g.id&&r.status==="pending");return <MatchCard key={g.id} team={t} onTeam={t?()=>setModal({kind:"teamProfile",teamId:t.id}):undefined} title={t?.name} price={opponentPrice(g)} start={g.start} end={g.end} chips={[formatLabel(g.format,g.sport),t?levelChip(t.level):"",g.secured?"":"구장 협의 중"]} venue={g.venue} address={g.address} action={g.home===v.teamId?<button className="btn" onClick={()=>setModal({kind:"game",id:g.id})}>모집글 관리</button>:<button disabled={busy||!captain||!!sent} className="btn btn-green" onClick={()=>setModal({kind:"applyMatch",game:g})}>{sent?"신청 완료":captain?"매칭 신청":"주장만 신청 가능"}</button>}/>})}</div>{!listings.length&&<section className="panel"><Empty title={filtered?"조건에 맞는 모집글이 없어요":"모집 중인 경기가 없어요"} description={filtered
  ? "위 조건을 지우면 모든 모집글을 볼 수 있어요."
  : v.listings.length?"":"경기를 만들 때 \u0027상대팀을 모집할게요\u0027 를 체크해야 이 목록에 올라와요. 이미 만든 경기는 일정에서 열어 모집을 열 수 있어요."}/>
  {filtered&&<button type="button" className="btn" style={{marginTop:14}} onClick={resetFilters}>조건 지우기</button>}</section>}</>}
 {(tab==="mine"||tab==="received")&&(()=>{
  // 1.17: 모집 중과 같은 상자 카드. 받은 신청은 [매칭 수락]·[대화]·[거절] 순서(사장님 요청), 로고도 보인다.
  const list=(tab==="mine"?mine:received).slice().sort((x:Row,y:Row)=>(x.status==="pending"?0:1)-(y.status==="pending"?0:1)||String(y.at).localeCompare(String(x.at)));
  if(!list.length)return <section className="panel"><Empty title={tab==="mine"?"신청한 매칭이 없어요":"받은 신청이 없어요"} description={tab==="mine"?"모집 중 탭에서 상대팀 모집글에 신청해 보세요.":"우리 팀 모집글에 신청이 오면 여기와 채팅에 떠요."}/></section>;
  return <div className="mcard-list">{list.map((r:Row)=>{
   const g=gameOf(r.gameId),t=teamById(tab==="mine"?g?.home:r.teamId);
   const open=["pending","accepted","changed"].includes(r.status);
   const talk=open&&manager?<button className="btn" onClick={()=>setModal({kind:"chat",room:chatRoomOf(r)})}><MessageCircle size={16}/>대화</button>:null;
   const action=tab==="received"
    ?(r.status==="pending"&&captain?<><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"acceptMatch",teamId:v.teamId,gameId:r.gameId,requestId:r.id})}>매칭 수락</button>{talk}<button className="btn" disabled={busy} onClick={()=>run({type:"rejectMatch",teamId:v.teamId,gameId:r.gameId,requestId:r.id})}>거절</button></>:talk)
    :<>{talk}{r.status==="pending"&&captain&&<button className="btn" disabled={busy} onClick={()=>run({type:"withdrawMatch",teamId:v.teamId,gameId:r.gameId,requestId:r.id})}>신청 철회</button>}</>;
   return <MatchCard key={r.id} team={t} onTeam={t?()=>setModal({kind:"teamProfile",teamId:t.id}):undefined} title={t?.name??(tab==="mine"?"상대팀 경기":"신청 팀")}
    price={g&&tab==="mine"?opponentPrice(g):undefined} start={g?.start??r.at} end={g?.end} chips={[g?formatLabel(g.format,g.sport):"",t?levelChip(t.level):""]}
    badge={<span className={"badge "+(r.status==="accepted"?"badge-green":r.status==="pending"?"badge-orange":"")}>{status[r.status]??r.status}</span>}
    venue={g?.venue} address={g?.address}
    extra={<>{r.message&&<p className="mc-msg">“{r.message}”</p>}<span className="mc-addr">신청 {whenText(r.at)}{r.decidedAt?", "+(r.status==="accepted"?"확정":r.status==="rejected"?"거절":r.status==="withdrawn"?"철회":"마감")+" "+whenText(r.decidedAt):""}</span></>}
    action={action}/>})}</div>;
 })()}
 {tab==="guest"&&<div className="seg two guest-view" role="tablist" aria-label="용병 보기">{([["list","용병 모집"],["players","용병 가능 선수"]] as const).map(([k,n])=><button key={k} type="button" role="tab" aria-selected={guestView===k} className={guestView===k?"on":""} onClick={()=>setGuestView(k)}>{n}</button>)}</div>}
 {tab==="guest"&&guestView==="players"&&<>{searchBar}<AvailSection v={v} manager={!!manager} demo={!!demo} run={run} setModal={setModal} term={term} date={date}/></>}
 {tab==="guest"&&guestView==="list"&&<>{searchBar}
 <div className="mcard-list">{guestListings.map((z:Row)=><MatchCard key={z.id} team={v.teams.find((t:Row)=>t.id===z.teamId)} title={z.teamName} start={z.start} end={z.end} chips={[formatLabel(z.format,z.sport),"용병 "+z.approved+"/"+z.needed,guestFeeText(z.fee,z.feeNote),depositText(z.deposit),z.minPlay?"최소 "+z.minPlay:""]} extra={posLine(z)} venue={z.venue} address={z.address} action={z.teamId===v.teamId?<button className="btn" onClick={()=>setModal({kind:"game",id:z.gameId})}>모집 관리</button>:<button className="btn btn-green" disabled={busy||!!z.applied} onClick={()=>setModal({kind:"applyGuest",listing:z})}>{z.applied==="approved"?"용병 확정":z.applied?"신청 완료":"용병 신청"}</button>}/>)}</div>
 {!guestListings.length&&<section className="panel"><Empty title={filtered?"조건에 맞는 용병 자리가 없어요":"모집 중인 용병 자리가 없어요"} description={filtered?"위 조건을 지우면 모든 모집을 볼 수 있어요.":"다른 팀이 용병을 모집하면 여기에 표시돼요."}/>{filtered&&<button type="button" className="btn" style={{marginTop:14}} onClick={resetFilters}>조건 지우기</button>}</section>}
 {!!(v.myGuests??[]).length&&<section className="panel" style={{marginTop:18}}><h2 className="view-heading">내 용병 신청</h2>{v.myGuests.map((r:Row)=><div className="notice" key={r.id}><div className="row between"><strong>{r.teamName}</strong><span className={"badge "+(r.status==="approved"?"badge-green":r.status==="pending"?"badge-orange":"")}>{guestLabel[r.status]??r.status}</span></div><p className="data-note">{r.start?whenRange(r.start,r.end):"경기 정보를 확인할 수 없어요"}</p>{r.start&&r.venue&&<p className="data-note keep-line">{r.venue}</p>}{["pending","approved"].includes(r.status)&&<div className="action-strip"><button className="btn" onClick={()=>setModal({kind:"chat",room:"guest:"+r.gameId+":"+r.id})}><MessageCircle size={16}/>대화</button>{r.status==="pending"&&<button className="btn" disabled={busy} onClick={()=>run({type:"withdrawGuest",teamId:r.teamId,gameId:r.gameId,guestId:r.id})}>신청 철회</button>}</div>}</div>)}</section>}
 {manager&&!!teamGuests.length&&<section className="panel" style={{marginTop:18}}><h2 className="view-heading">우리 팀 용병 신청</h2>{teamGuests.map((x:Row)=>{const gm=v.games.find((y:Row)=>y.id===x.gameId);const talk=<button className="btn" onClick={()=>setModal({kind:"chat",room:"guest:"+x.gameId+":"+x.id})}><MessageCircle size={16}/>대화</button>;return <div className="guest-app" key={x.id}><div className="guest-app-main"><strong>{x.name}</strong><SpecLine spec={x.spec??{main:x.position}} short/>{gm&&<span className="guest-app-when">{whenRange(gm.start,gm.end)} 경기</span>}{x.message&&<p className="mc-msg">“{x.message}”</p>}{!p.demo&&x.userId&&<button type="button" className="text-link safety-link" onClick={()=>setModal({kind:"safety",target:{kind:"user",name:x.name,guestId:x.id,userId:x.userId} as SafetyTarget})}><Flag size={13}/>차단·신고</button>}</div><div className="guest-app-act">{x.status==="pending"?<><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"approveGuest",teamId:v.teamId,gameId:x.gameId,guestId:x.id})}>승인</button>{talk}<button className="btn" disabled={busy} onClick={()=>run({type:"rejectGuest",teamId:v.teamId,gameId:x.gameId,guestId:x.id})}>거절</button></>:<><span className="badge badge-green">용병 확정</span>{talk}<button className="btn" disabled={busy} onClick={()=>run({type:"cancelGuest",teamId:v.teamId,gameId:x.gameId,guestId:x.id})}>취소</button></>}</div></div>})}</section>}
 </>}
 {tab==="confirmed"&&(()=>{
  // 1.17 모집 완료: 모집글로 매칭이 확정된 다가오는 경기("FCOZ VS FC CW · 매칭 확정"). 나머지 내용은 모집 중 카드와 같다.
  // 그 아래에 우리 팀의 확정 경기(지난 경기 포함, 결과 점수)를 이어서 둔다.
  const hayM=(g:Row)=>[g.region,g.venue,g.address,teamById(g.home)?.name,teamById(g.away)?.name].filter(Boolean).join(" ");
  const pass=(g:Row)=>(!date||localDay(g.start)===date)&&hit(hayM(g)+" "+(g.external??""));
  const pub=(v.matchedListings??[]).filter(pass).sort(byDate);
  // 우리 팀 확정 경기에도 같은 검색을 건다. 예전에는 검색이 여기엔 안 걸려 "OZ" 로 찾으면 위 목록만 비었다.
  const ours=v.games.filter((g:Row)=>g.away&&g.status!=="cancelled"&&!pub.some((x:Row)=>x.id===g.id)&&pass(g))
   .sort((a:Row,b:Row)=>{
    const now=Date.now(),fa=Date.parse(a.start)>=now,fb=Date.parse(b.start)>=now;
    if(fa!==fb)return fa?-1:1;
    return fa?String(a.start).localeCompare(String(b.start)):String(b.start).localeCompare(String(a.start));
   });
  const vsTitle=(g:Row)=><>{teamById(g.home)?.name??"홈"} <span className="vs">VS</span> {teamById(g.away)?.name??opponent(v,g)??"상대팀"}</>;
  return <>{searchBar}
   {pub.length?<div className="mcard-list">{pub.map((g:Row)=>{const mineG=containsTeamId(g,v.teamId);
    return <MatchCard key={g.id} team={teamById(g.home)} title={vsTitle(g)} price={opponentPrice(g)} start={g.start} end={g.end} chips={[formatLabel(g.format,g.sport),teamById(g.home)?levelChip(teamById(g.home).level):""]}
     badge={<span className="badge badge-green">매칭 확정</span>} venue={g.venue||"구장 미정"} address={g.address} onOpen={mineG?()=>setModal({kind:"game",id:g.id}):undefined}/>})}</div>
    :<section className="panel"><Empty title={filtered?"조건에 맞는 확정 매칭이 없어요":"아직 모집 완료된 경기가 없어요"} description="모집글에 매칭이 확정되면 여기로 옮겨져요."/></section>}
   {!!ours.length&&<><h2 className="view-heading" style={{marginTop:22}}>우리 팀 확정 경기</h2><div className="mcard-list">{ours.map((g:Row)=>{
    const us=v.teams.find((t:Row)=>t.id===v.teamId)?.name??"우리 팀",them=opponent(v,g)||"상대팀 미정";
    const score=g.result?.status==="confirmed"?(g.home===v.teamId?g.result.a+" : "+g.result.b:g.result.b+" : "+g.result.a):"";
    return <MatchCard key={g.id} team={v.teams.find((t:Row)=>t.id===(g.home===v.teamId?g.away:g.home))} title={<>{us} <span className="vs">VS</span> {them}</>} price={score?"최종 "+score:undefined} start={g.start} end={g.end} chips={[formatLabel(g.format,g.sport)]} badge={<GameBadge g={g}/>} venue={g.venue||"구장 미정"} address={g.address} onOpen={()=>setModal({kind:"game",id:g.id})}/>})}</div></>}
  </>;
 })()}</>
}
const norm=(x:string)=>String(x??"").toLowerCase().replace(/\s+/g,"");
const containsTeamId=(g:Row,t?:string)=>!!t&&(g.home===t||g.away===t);
// 팀 이름의 일부나 지역만 쳐도 찾히게 한다. "oz" 로 "FCOZ" 를 찾는 식이라
// 대소문자를 가리지 않는다. 이름을 정확히 몰라도 로고와 지역으로 알아볼 수 있어야 한다.
export const teamMatches=(t:Row,q:string)=>{
 const needle=String(q??"").trim().toLowerCase();
 if(!needle)return true;
 return (String(t.name??"")+" "+String(t.region??"")).toLowerCase().includes(needle);
};
export function Management(p:any){
 const {v,team,onboarding,admin,busy,setModal,run,captain,demo,setView}=p,[query,setQuery]=useState(""),[myTab,setMyTab]=useState<string>(p.initialTab||"home");
 if(admin)return <>{v.isOwner?<><AdminTeams v={v} busy={busy} run={run} setModal={setModal}/>{!!(v.retired??[]).length&&<section className="panel" style={{marginTop:24}}>
  <h2 className="view-heading">탈퇴한 분의 기록</h2>
  <p className="data-note">탈퇴해도 과거 경기·출석·골 기록은 팀의 공동 기록으로 남고, 그때의 표시 이름도 함께 남아요.</p>
  <p className="data-note">본인이 이름을 지워달라고 요청하면 아래에서 가려주세요. 기록 자체는 그대로 남고 <strong>이름만</strong> 바뀌어요.</p>
  {(v.retired as Row[]).map((r:Row)=><div className="notice" key={r.userId}>
   <div className="row between">
    <strong>{r.hidden?"탈퇴한 선수":r.name}</strong>
    <span className="small muted">기록 {r.teams}건</span>
   </div>
   <div className="action-strip">{r.hidden
    ? <span className="badge">이름 가림 완료</span>
    : <button className="btn btn-danger" disabled={busy} onClick={()=>setModal({kind:"confirmAnon",userId:r.userId,name:r.name})}>이름 가리기</button>}</div>
  </div>)}
 </section>}<BackupPanel/><section className="panel" style={{marginTop:24}}><h2 className="view-heading">최근 운영 이력</h2>{v.audit.slice(0,12).map((a:Row)=><p className="data-note" key={a.id}>{localDay(a.at)} {time(a.at)} · {a.type} {a.reason?"· "+a.reason:""}</p>)}</section></>:<Empty title="서비스 운영자 권한이 필요해요"/>}</>;
 if(onboarding)return <section className="onboarding"><h1>함께 뛸 우리 팀을 연결하세요</h1><p>새 팀은 서비스 운영자가, 팀원 가입은 팀 주장이 승인합니다.</p><div className="two-col"><section className="panel"><ShieldCheck color="#168b53" size={27}/><h2 className="view-heading" style={{marginTop:18}}>새 팀 만들기</h2><p className="small muted" style={{lineHeight:1.7}}>팀 이름과 활동 지역을 등록하면 운영자가 신청을 확인해요.</p><button className="btn btn-green" style={{marginTop:20}} onClick={()=>setModal({kind:"createTeam"})}><Plus/>팀 등록 신청</button></section><section className="panel"><Users color="#168b53" size={27}/><h2 className="view-heading" style={{marginTop:18}}>기존 팀 가입하기</h2><p className="small muted" style={{lineHeight:1.7}}>아래에서 소속 팀을 찾고 가입을 신청하세요. 승인 후 일정이 보여요.</p></section></div>{v.ownTeams?.length>0&&<section className="panel" style={{marginTop:20}}><h3 className="view-heading">내 팀 등록 신청</h3>{v.ownTeams.map((t:Row)=><div className="notice" key={t.id}><div className="row between"><strong>{t.name}</strong><span className="badge">{({pending:"운영자 승인 대기",rejected:"반려",active:"승인 완료"} as any)[t.status]??t.status}</span></div>{t.reason&&<p className="data-note">{t.reason}</p>}</div>)}</section>}<section className="panel" style={{marginTop:20}}><div className="panel-title"><h2>가입할 팀 찾기</h2></div><input placeholder="팀 이름 일부나 지역 (예: oz, 경기 남부)" value={query} onChange={e=>setQuery(e.target.value)}/>{v.teams.filter((t:Row)=>t.status==="active"&&teamMatches(t,query)).map((t:Row)=>{const m=v.mine?.find((m:Row)=>m.teamId===t.id);return <div className="notice" key={t.id}><div className="row between" style={{gap:12}}><div className="row" style={{gap:12,minWidth:0}}><Crest name={t.name} color={t.color} logo={t.logo}/><div style={{minWidth:0}}><strong>{t.name}</strong><p className="data-note" style={{marginTop:4}}>{t.region} · {levelChip(t.level)}</p></div></div>{m?.status==="pending"?<button className="btn" disabled={busy} onClick={()=>run({type:"cancelJoin",teamId:t.id})}>승인 대기 · 신청 취소</button>:<button className="btn" onClick={()=>setModal({kind:"joinTeam",team:t})}>가입 신청</button>}</div></div>})}{!v.teams.some((t:Row)=>t.status==="active")&&<Empty title="아직 등록된 팀이 없어요"/>}</section>{(v.setupNeeded||v.ownerMissing)&&<p className="data-note">서비스를 처음 설정하는 운영자이신가요? <button className="text-link" onClick={()=>setModal({kind:"setup"})}>운영자 초기 설정</button></p>}{v.isOwner&&<button className="btn" style={{marginTop:18}} onClick={()=>p.setView("admin")}>서비스 관리 열기</button>}</section>;
 const pending=v.members.filter((m:Row)=>m.status==="pending"),active=v.members.filter((m:Row)=>m.status==="active"),me=active.find((m:Row)=>m.userId===v.user.id);
 // 1.18: 스쿼디 팀 메인처럼 위에 메뉴 칸을 두고, 누른 칸의 내용만 아래에 보여준다(MY 가 너무 길어서).
 const staff=["captain","manager"].includes(v.role);
 // 1.22 팀원 목록에서 선수를 누르면 프로필·기록(전체 기간)을 연다(사장님 메모).
 const openPlayer=(m:Row)=>{const all=summaries({...v,games:v.games??[],members:v.members??[],sides:v.sides??[]},"2000-01-01T00:00:00.000Z","2100-01-01T00:00:00.000Z").players.find((x:Row)=>x.id===m.id);setModal({kind:"player",player:{...(all??{...m,attend:0,eligible:0,goals:0,assists:0,points:0,mvp:0,rate:null}),allTime:true}})};
 const tiles:{id:string;label:string;icon:typeof Home;go:()=>void;badge?:number;show?:boolean}[]=[
  {id:"next",label:"다음 경기",icon:Home,go:()=>setView("home")},
  {id:"records",label:"팀 기록",icon:BarChart3,go:()=>setView("records")},
  {id:"schedule",label:"팀 일정",icon:CalendarDays,go:()=>setView("schedule")},
  {id:"chat",label:"채팅",icon:MessageCircle,go:()=>setMyTab("chat"),badge:Number(p.chatUnread??0)},
  {id:"board",label:"게시판",icon:Megaphone,go:()=>setMyTab("board")},
  {id:"members",label:"팀원",icon:Users,go:()=>setMyTab("members")},
  {id:"profile",label:"팀 프로필",icon:Shield,go:()=>setModal({kind:"teamProfile",teamId:v.teamId})},
  // 1.19: 팀 성향 분석 자리에 회비(사장님 요청).
  {id:"dues",label:"회비",icon:Wallet,go:()=>setModal({kind:"dues"})},
  {id:"manage",label:"팀 관리",icon:Settings,go:()=>setMyTab("manage"),badge:captain?pending.length:0,show:staff},
 ];
 const back=myTab!=="home"&&<button type="button" className="text-link back-link" onClick={()=>setMyTab("home")}>← MY 처음으로</button>;
 return <div className="gap-grid"><section className="panel"><div className="row between"><div className="team-header"><Crest name={team?.name} color={team?.color} logo={team?.logo}/><div><h2>{team?.name}</h2><p>{team?.region} · {levelChip(team?.level)} · {team?.days}</p></div></div><div className="row" style={{gap:6}}><button className="btn" onClick={()=>setModal({kind:"teamProfile",teamId:v.teamId})}>팀 프로필</button>{captain&&<button className="icon-button" aria-label="팀 정보 수정" onClick={()=>setModal({kind:"editTeam"})}><Settings size={19}/></button>}</div></div><p className="small muted" style={{lineHeight:1.8,marginTop:20}}>{team?.description}</p><div className="action-strip">{captain&&<button className="btn btn-green" onClick={()=>setModal({kind:"invite"})}><Plus/>팀원 초대</button>}<button className="btn" onClick={()=>setModal({kind:"profile",member:me})}>내 선수 정보 수정</button><button className="btn" onClick={()=>setModal({kind:"createTeam"})}>다른 팀 등록 신청</button><button className="btn" onClick={()=>setModal({kind:"findTeam"})}>다른 팀 가입</button></div>{team?.transferTo===me?.id&&<button className="btn btn-green" style={{marginTop:16}} disabled={busy} onClick={()=>run({type:"acceptCaptain",teamId:v.teamId,memberId:me.id})}>주장 인계 수락</button>}</section>
 <nav className="team-tiles" aria-label="팀 메뉴">{tiles.filter(x=>x.show!==false).map(x=><button key={x.id} type="button" className={"team-tile"+(myTab===x.id?" on":"")} onClick={x.go}><x.icon size={21}/><span>{x.label}</span>{!!x.badge&&<i className="red-dot">{x.badge>99?"99+":x.badge}</i>}</button>)}</nav>
 {myTab==="home"&&<> <section className="panel"><div className="panel-title"><h2 className="row" style={{gap:6}}><MessageCircle size={18}/>채팅</h2></div><ChatRooms demo={demo} onOpen={(room:string)=>setModal({kind:"chat",room})}/></section>
 <section className="panel"><div className="panel-title"><h2>팀 공지</h2>{captain&&<button className="btn" onClick={()=>setModal({kind:"notice"})}><Plus/>공지 작성</button>}</div><NoticeList notices={v.notices??[]} birthdays={v.birthdaysToday??[]} onOpen={(n:Row)=>setModal({kind:"noticeDetail",notice:n})}/></section><MyHub {...p}/></>}
 {myTab==="chat"&&<>{back} <section className="panel"><div className="panel-title"><h2 className="row" style={{gap:6}}><MessageCircle size={18}/>채팅</h2></div><ChatRooms demo={demo} onOpen={(room:string)=>setModal({kind:"chat",room})}/></section>
</>}
 {myTab==="board"&&<>{back} <section className="panel"><div className="panel-title"><h2>팀 공지</h2>{captain&&<button className="btn" onClick={()=>setModal({kind:"notice"})}><Plus/>공지 작성</button>}</div><NoticeList notices={v.notices??[]} birthdays={v.birthdaysToday??[]} onOpen={(n:Row)=>setModal({kind:"noticeDetail",notice:n})}/></section></>}
 {myTab==="members"&&<>{back} <section className="panel"><div className="panel-title"><h2>함께 뛰는 선수들 <span className="small muted">{active.length}명</span></h2><button className="btn" onClick={()=>setModal({kind:"shareRoster"})}><ImageIcon size={16}/>명단 이미지</button></div><Table className="roster-table"><TableHeader><TableRow><TableHead>선수</TableHead><TableHead>등번호</TableHead><TableHead>포지션</TableHead><TableHead>역할</TableHead>{captain&&<TableHead>관리</TableHead>}</TableRow></TableHeader><TableBody>{active.map((m:Row)=><TableRow key={m.id} className="roster-row" onClick={()=>openPlayer(m)}><TableCell><div className="row"><PlayerPhoto name={m.name} photo={m.photo}/><strong>{m.name}</strong></div></TableCell><TableCell>{backNo(m.number)||"—"}</TableCell><TableCell>{m.position}</TableCell><TableCell><span className="badge">{m.role==="captain"?"주장":m.role==="manager"?"운영진":"팀원"}</span></TableCell>{captain&&<TableCell>{m.role!=="captain"&&<button className="text-link" onClick={e=>{e.stopPropagation();setModal({kind:"member",member:m})}}>관리</button>}</TableCell>}</TableRow>)}</TableBody></Table></section>
</>}
 {myTab==="manage"&&<>{back} {captain&&pending.length>0&&<section className="panel"><h2 className="view-heading">가입 승인 대기 <span className="badge badge-orange">{pending.length}</span></h2>{pending.map((m:Row)=><div key={m.id} className="attendance-item"><div><strong>{m.name}</strong><p className="data-note">{m.position} · 희망 {backNoOr(m.number)}</p></div><div className="row"><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"approveMember",teamId:v.teamId,memberId:m.id})}>승인</button><button className="btn" disabled={busy} onClick={()=>run({type:"rejectMember",teamId:v.teamId,memberId:m.id})}>거절</button></div></div>)}</section>}
 <RulesPanel team={team} manager={["captain","manager"].includes(v.role)} onEdit={()=>setModal({kind:"rules"})}/>

  {captain&&<section className="panel"><h2 className="view-heading">팀 운영</h2><div className="action-strip"><button className="btn" onClick={()=>setModal({kind:"editTeam"})}><Settings size={16}/>팀 정보 수정</button><button className="btn" onClick={()=>setModal({kind:"invite"})}><Plus size={16}/>팀원 초대</button><button className="btn" onClick={()=>setMyTab("members")}><Users size={16}/>팀원 역할 관리</button></div></section>}</>}
 </div>
}

// 우리팀(MY) 화면 아래쪽. 팀을 넘어선 "내 것"들을 모아 둔다.
// 참고한 앱들처럼 내 기록 → 프로필 → 문의 → 공지 → 버전 순으로 내려간다.
export function MyHub({v,busy,setModal,run,demo}:{v:Row;busy:boolean;setModal:(m:{kind:string;member?:Row})=>void;run?:(c:Record<string,unknown>)=>void;demo?:boolean}){
 const t=v.myTotals??{teams:0,played:0,attend:0,eligible:0,rate:null,goals:0,assists:0,points:0};
 const me=v.members?.find((m:Row)=>m.userId===v.user?.id&&m.status==="active");
 const open=(v.inquiries??[]).filter((x:Row)=>x.mine&&x.status==="open").length;
 // 운영자는 다른 사람이 보낸 답변 대기 문의 수를 빨간 점으로 본다.
 const waiting=v.isOwner?(v.inquiries??[]).filter((x:Row)=>!x.mine&&x.status==="open").length:0;
 const reportsOpen=v.isOwner?(v.reports??[]).filter((x:Row)=>x.status==="open").length:0;
 return <>
  <section className="panel">
   <div className="panel-title"><h2>내 전체 기록{v.sport==="futsal"?" · 풋살":""}</h2><span className="small muted">{t.teams}개 팀 합산</span></div>
   <div className="stats-grid">
    {[{label:"뛴 경기",value:t.played,unit:"경기"},
      {label:"출석률",value:t.rate??"—",unit:t.rate===null?"":"%"},
      {label:"골",value:t.goals,unit:"골"},
      {label:"도움",value:t.assists,unit:"도움"}].map(x=>
     <div className="stat-card" key={x.label}>
      <div className="stat-label">{x.label}</div>
      <div className="stat-value">{x.value}<small>{x.unit}</small></div>
     </div>)}
   </div>
   <p className="data-note">출석이 확정된 경기만 출석률에 들어가요. 기록이 확정되면 골·도움에 더해져요.</p>
  </section>
  <ChemPanel v={v}/>

  {run&&<FavVenuesPanel v={v} busy={busy} run={run} demo={!!demo} onAdd={()=>setModal({kind:"favVenue"})}/>}
  <section className="panel">
   <h2 className="view-heading">내 정보</h2>
   <div className="notice">
    <div className="row between">
     <div><p><strong>프로필 관리</strong></p><span>사진·이름·등번호 · 포지션·주발·키/몸무게·인스타·활동 지역</span></div>
     <button className="btn" disabled={busy} onClick={()=>setModal({kind:"profile",member:me})}>관리</button>
    </div>
   </div>
   <NotifyToggle admin={!!v.isOwner}/>
   <div className="notice">
    <div className="row between">
     <div><p><strong>고객센터</strong></p><span>문의·공지·차단 목록·신고 내역을 한곳에서 봐요.</span></div>
     <button className="btn" onClick={()=>setModal({kind:"help"})}><LifeBuoy size={16}/>열기</button>
    </div>
   </div>
   {v.isOwner&&<div className="notice">
    <div className="row between">
     <div><p><strong>신고 목록</strong>{reportsOpen>0&&<span className="badge badge-orange" style={{marginLeft:8}}>처리 대기 {reportsOpen}</span>}</p><span>{reportsOpen?"처리할 신고가 "+reportsOpen+"건 있어요.":"새 신고가 오면 알림으로 알려요."}</span></div>
     <button className="btn dot-host" onClick={()=>setModal({kind:"reports"})}>신고 확인{reportsOpen>0&&<i className="red-dot" aria-label={"처리 대기 신고 "+reportsOpen+"건"}>{reportsOpen>9?"9+":reportsOpen}</i>}</button>
    </div>
   </div>}
   <div className="notice">
    <div className="row between">
     <div><p><strong>1:1 문의</strong>{open>0&&<span className="badge badge-orange" style={{marginLeft:8}}>답변 대기 {open}</span>}</p><span>{v.isOwner?(waiting?"답해야 할 문의가 "+waiting+"건 있어요.":"새 문의가 오면 알림과 빨간 점으로 알려요."):"운영자에게 직접 물어봐요."}</span></div>
     <button className="btn dot-host" onClick={()=>setModal({kind:"support"})}>문의 내역{waiting>0&&<i className="red-dot" aria-label={"새 문의 "+waiting+"건"}>{waiting>9?"9+":waiting}</i>}</button>
    </div>
   </div>
   <div className="notice">
    <div className="row between">
     <div><p><strong>공지사항</strong></p><span>업데이트와 서비스 소식을 확인해요.</span></div>
     <button className="btn" onClick={()=>setModal({kind:"announcements"})}>{(v.announcements??[]).length}건</button>
    </div>
   </div>
   {v.isOwner&&<div className="action-strip"><button className="btn" disabled={busy} onClick={()=>setModal({kind:"writeAnnouncement"})}><Plus/>공지 올리기</button></div>}
   <p className="data-note" style={{textAlign:"center",marginTop:22}}>팀킥 v{APP_VERSION}</p>
  </section>
 </>;
}

// 1.26 고객센터에서 약관·처리방침을 다시 볼 수 있게(가입 화면에서만 보이던 것).
function LegalTabs(){const [which,setWhich]=useState<"terms"|"privacy">("terms");
 return <div className="gap-grid"><div className="seg two" role="tablist">{(["terms","privacy"] as const).map(k=><button key={k} role="tab" aria-selected={which===k} className={which===k?"on":""} onClick={()=>setWhich(k)}>{k==="terms"?"이용약관":"개인정보처리방침"}</button>)}</div><div className="small"><LegalText text={which==="terms"?TERMS:PRIVACY}/></div></div>}
export function AppDialogs(p:any){
 const {modal,setModal,v,team,demo,busy,action,run,manager,captain,setView,setJumpTab}=p,[form,setForm]=useState<any>({}),[detailTab,setDetailTab]=useState("info"),[failure,setFailure]=useState(""),[confirm,setConfirm]=useState<any>(null),[install,setInstall]=useState<any>(null);
 const g=v.games?.find((g:Row)=>g.id===modal?.id),side=g?v.sides.find((s:Row)=>s.gameId===g.id):null;
 const [openedAt,setOpenedAt]=useState(0);const ended=!!g&&openedAt>=Date.parse(g.end);
 useEffect(()=>{const listener=(e:any)=>{e.preventDefault();setInstall(e)};window.addEventListener("beforeinstallprompt",listener);return()=>window.removeEventListener("beforeinstallprompt",listener)},[]);
 useEffect(()=>{setFailure("");setOpenedAt(Date.now());if(!modal)return;setDetailTab(modal.tab??"info");const game=v.games?.find((g:Row)=>g.id===modal.gameId),z=v.sides?.find((s:Row)=>s.gameId===modal.gameId);
  let f:any={};if(modal.kind==="createGame"){const d=new Date(Date.now()+7*864e5);const day=inputTime(d.toISOString()).slice(0,10);
  // 미리 채워둔 끝 시각도 "자동으로 정해진 값"으로 표시해 둔다. 그래야 시작을
  // 바꿨을 때 따라 움직인다. 사용자가 손대면 그 값을 지킨다.
  f={start:day+"T10:00",end:day+"T12:00",autoEnd:day+"T12:00",sport:v.sport==="futsal"?"futsal":"soccer",format:v.sport==="futsal"?"5인제":"11인제",secured:true,needed:v.sport==="futsal"?5:11,cost:0,listing:modal.listing??false,external:"",region:team?.region??"",kind:modal.kind0??"match",squads:2};}
  // 1.19: 끝 시각도 "자동" 으로 표시해 둔다. 시작을 바꾸면 끝이 2시간 뒤로 따라온다(예전에는 그대로 남아 시작보다 앞서기도 했다).
  if(modal.kind==="changeGame"){const end=inputTime(game.end);f={...game,start:inputTime(game.start),end,autoEnd:end};}
  if(modal.kind==="attendance")f={values:{...(z.attendanceFinal?z.attendance:z.draft)}};
  if(modal.kind==="matchRecord"&&isIntra(game)){
   const values=Object.fromEntries((z.roster??[]).filter((m:Row)=>z.attendance[m.id]).map((m:Row)=>[m.id,z.records[m.id]??{goals:0,assists:0}]));
   f={values,extra:Array.from({length:game.squads||2},(_,i)=>z.squadExtra?.[i]??0)};
  }
  else if(modal.kind==="matchRecord"){
   // 우리 팀 점수는 아래에서 더해서 구한다. 손으로 넣는 것은 상대팀 득점뿐이다.
   const values=Object.fromEntries((z.roster??[]).filter((m:Row)=>z.attendance[m.id]).map((m:Row)=>[m.id,z.records[m.id]??{goals:0,assists:0}]));
   const against=game.home===v.teamId?game.result?.b:game.result?.a;
   f={values,ownGoals:z.ownGoals??0,unknownGoals:z.unknownGoals??0,opponent:typeof against==="number"?against:0};
  }
  // 1.35 골 기록 칸 처음 값: 저장된 골 기록(없으면 선수별 골 시간)을 "선수#몇 번째 골" 칸에 채운다.
  if(modal.kind==="matchRecord"||modal.kind==="records"){const glog:Record<string,{min:string;assist:string}>={};const seen:Record<string,number>={};
   if(Array.isArray(z.goalLog))for(const e of z.goalLog as Row[]){const i=seen[e.by]=(seen[e.by]??-1)+1;glog[e.by+"#"+i]={min:e.min!=null?String(e.min):"",assist:String(e.assist??"")}}
   else for(const [id,r] of Object.entries((z.records??{}) as Record<string,Row>))((r.minutes??[]) as number[]).forEach((m,i)=>{glog[id+"#"+i]={min:String(m),assist:""}});
   f={...f,glog};}
  if(modal.kind==="records"){const values=Object.fromEntries((z.roster??[]).filter((m:Row)=>z.attendance?.[m.id]).map((m:Row)=>[m.id,z.records?.[m.id]??{goals:0,assists:0}]));const score=game.home===v.teamId?game.result?.a:game.result?.b;f={...f,values,ownGoals:z.ownGoals??0,unknownGoals:z.unknownGoals??Math.max(0,(score??0)-Object.values(values).reduce((sum:number,x:any)=>sum+x.goals,0))};}
  if(modal.kind==="result")f={own:game?.home===v.teamId?game.result?.a:game?.result?.b,opponent:game?.home===v.teamId?game.result?.b:game?.result?.a};
  if(modal.kind==="editMember")f={...modal.member};if(modal.kind==="profile"){const p=v.myProfile??{};f={...(modal.member??{}),position:modal.member?.position??p.main??"MF",sub:p.sub??"",foot:p.foot??"",height:p.height??"",weight:p.weight??"",instagram:p.instagram??"",regions:p.regions??[],birthYear:p.birthYear??"",birthMonth:p.birthMonth??"",birthDay:p.birthDay??"",...(modal.member?{}:{number:p.number??""})}}if(modal.kind==="joinTeam")f={name:v.user?.name==="팀원"?"":v.user?.name,position:v.myProfile?.main??"MF",number:v.myProfile?.number??0,readRules:false};if(modal.kind==="rules")f={rules:team?.rules??"",notify:true};
  if(modal.kind==="openGuests")f={needed:z?.guestNeeded||2,positions:z?.guestPositions??{},feeText:z?.guestFeeNote||(z?.guestFee?String(z.guestFee):""),deposit:z?.guestDeposit||"",minPlay:z?.guestMinPlay??""};if(modal.kind==="applyGuest")f={name:v.user?.name==="팀원"?"":v.user?.name,position:v.myProfile?.main??"MF",number:v.myProfile?.number??0,message:""};if(modal.kind==="editTeam")f={...team,level:levelOf(team?.level)};if(modal.kind==="sideSettings")f={...z,deadline:inputTime(z.deadline)};if(modal.kind==="createTeam")f={region:"",sport:"soccer",format:"11인제",days:"일요일 오전",level:"중"};if(modal.kind==="favVenue")f={venue:"",address:"",sport:"both"};setForm(f);
 },[modal]);
 function field(k:string,value:any){setForm((f:any)=>({...f,[k]:value}))}
 // 시작을 정하면 끝을 2시간 뒤로 맞춰 준다. 대부분의 경기가 두 시간이라
 // 매번 두 번 고르게 할 이유가 없다. 사용자가 끝을 직접 바꾸면 그 값을 지킨다.
 const PLAY_HOURS=2;
 // 경기 시간은 칩으로 고른다. 여름·겨울마다 뛰는 시간이 달라서 오전 6시부터 오후 8시(20시)까지 1시간 간격.
 // 5시 35분처럼 딱 떨어지지 않는 시간은 "분까지 직접 입력"으로 연다.
 const HOURS=Array.from({length:15},(_,i)=>i+6);
 const hh=(v?:string)=>v&&v.length>=16?Number(v.slice(11,13)):null;
 const onHour=(v?:string)=>!!v&&v.slice(14,16)==="00";
 function whenFields(startLabel:string,endLabel:string){
  const date=(form.start??"").slice(0,10),sh=hh(form.start),eh=hh(form.end),sameDay=(form.end??"").slice(0,10)===date;
  const pad=(n:number)=>String(n).padStart(2,"0");
  const setDate=(d:string)=>{if(!d)return;const t=form.start?form.start.slice(10):"T08:00";const manualEnd=form.end&&form.end!==form.autoEnd?d+form.end.slice(10):"";startChanged(d+t);if(manualEnd)field("end",manualEnd)};
  const chip=(h:number,on:boolean,pick:()=>void,off=false)=><button type="button" key={h} role="radio" aria-checked={on} disabled={off} className={"hour-chip"+(on?" on":"")} onClick={pick}>{h}시</button>;
  if(form.customTime)return <><div className="two-col fields"><label>{startLabel}<input type="datetime-local" required value={form.start??""} onChange={e=>startChanged(e.target.value)}/>{whenNote(form.start,"",true)}</label><label>{endLabel}<input type="datetime-local" required value={form.end??""} onChange={e=>field("end",e.target.value)}/>{whenNote(form.end,"",true)}</label></div>{whenNote(form.start,form.end)}<button type="button" className="text-link" style={{justifySelf:"start"}} onClick={()=>field("customTime",false)}>시간 칩으로 고르기</button></>;
  return <div className="when-fields">
   <label className="when-date">날짜<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label>
   <div className="field-block"><span className="field-label">{startLabel}</span><div className="hour-chips" role="radiogroup" aria-label={startLabel}>{HOURS.map(h=>chip(h,sh===h&&onHour(form.start),()=>startChanged((date||(form.start??"").slice(0,10))+"T"+pad(h)+":00"),!date))}</div></div>
   <div className="field-block"><span className="field-label">{endLabel}</span><div className="hour-chips" role="radiogroup" aria-label={endLabel}>{[...HOURS.slice(1),21,22].map(h=>chip(h,sameDay&&eh===h&&onHour(form.end),()=>field("end",date+"T"+pad(h)+":00"),!date||(sh!=null&&h<=sh)))}</div></div>
   {whenNote(form.start,form.end)}
   <button type="button" className="text-link" style={{justifySelf:"start"}} onClick={()=>field("customTime",true)}>분까지 직접 입력</button>
  </div>;
 }
 // 1.21 투표 마감은 날짜 + 시(정각)만 고른다(사장님 요청 — 분 설정은 빼기). 값은 "YYYY-MM-DDTHH:00".
 function deadlineField(key:string,required=true){
  const cur=String(form[key]??""),date=cur.slice(0,10),hour=cur.length>=13?Number(cur.slice(11,13)):"";
  const set=(d:string,h:number|string)=>field(key,d&&h!==""?d+"T"+String(h).padStart(2,"0")+":00":d?d+"T"+String(hour===""?20:hour).padStart(2,"0")+":00":"");
  return <div className="deadline-field"><span className="field-label">투표 마감</span><div className="two-col fields">
   <input type="date" aria-label="투표 마감 날짜" required={required} value={date} onChange={e=>set(e.target.value,hour)}/>
   <select aria-label="투표 마감 시각" value={hour===""?"":String(hour)} required={required} disabled={!date} onChange={e=>set(date,e.target.value)}><option value="">시각 선택</option>{Array.from({length:24},(_,h)=><option key={h} value={h}>{(h<12?"오전 ":"오후 ")+((h%12)||12)+"시"}</option>)}</select>
  </div></div>;
 }
 function startChanged(value:string){
  setForm((f:Row)=>{
   const next:Row={...f,start:value};
   if(!value)return next;
   const auto=!f.end||f.end===f.autoEnd;   // 손대지 않은 끝 시각만 따라 움직인다
   if(auto){
    const end=new Date(new Date(value+"+09:00").getTime()+PLAY_HOURS*3600e3);
    next.end=new Date(end.getTime()+9*3600e3).toISOString().slice(0,16);
    next.autoEnd=next.end;
   }
   return next;
  });
 }
 // 날짜만 보면 무슨 요일인지 알기 어렵다. 골라둔 값을 사람이 읽는 말로 보여준다.
 // `alone` 은 끝 시각이 없는 값(투표 마감처럼 한 시점)에 쓴다. 그때는
 // "종료 시각을 정해주세요" 를 붙이지 않는다.
 // 알림을 누르면 그 소식이 있는 화면으로 옮겨 준다. 어느 화면인지는 서버가 알림에
 // 함께 적어 준다(`to`). 예전 알림에는 그 값이 없으므로 경기 여부로 되짚는다.
 const VIEW_LABEL:Record<string,string>={invite:"경기 안내",home:"홈",schedule:"일정",matching:"매칭",records:"기록",team:"MY",admin:"서비스 관리",chat:"채팅"};
 const TAB_LABEL:Record<string,string>={guest:"용병",received:"받은 신청",mine:"우리 팀 매칭 내역",open:"모집 중",confirmed:"확정 매칭"};
 const GAME_TAB_LABEL:Record<string,string>={record:"경기 기록",mvp:"MVP 투표",attendance:"참여 현황"};
 const targetOf=(n:Row)=>{
  // 1.35.1 "game:<경기>:<탭>" 은 일정 화면의 그 경기 창(탭까지)을 연다.
  if(String(n.to??"").startsWith("game:"))return {view:"schedule",tab:""};
  const [view,tab]=String(n.to||(n.gameId?"schedule":"home")).split(":");
  return {view,tab:tab||""};
 };
 const viewOf=(n:Row)=>targetOf(n).view;
 const viewLabel=(n:Row)=>{const {view,tab}=targetOf(n);return (VIEW_LABEL[view]??"홈")+(tab&&TAB_LABEL[tab]?" · "+TAB_LABEL[tab]:"")};
 function openNotification(n:Row){
  // 채팅 알림은 그 방을 바로 연다("chat:team:…", "chat:match:…:…").
  if(String(n.to??"").startsWith("chat:")){setView("team");setModal({kind:"chat",room:String(n.to).slice(5)});return}
  // 1.34 용병 초대·용병 모집 알림은 그 경기 하나의 안내 창을 연다("invite:<경기>:<팀>"). 다른 모집과 섞이지 않게.
  if(String(n.to??"").startsWith("invite:")){const [,gameId,teamId]=String(n.to).split(":");setView("matching");setModal({kind:"guestInvite",gameId,teamId});return}
  // 창 하나를 바로 여는 알림("modal:support" — 새 1:1 문의).
  if(String(n.to??"").startsWith("modal:")){setView("team");setModal({kind:String(n.to).slice(6)});return}
  // 1.35.1 경기 창을 그 탭으로 바로 연다(결과 확인 요청 → 경기 기록, MVP → MVP).
  if(String(n.to??"").startsWith("game:")){const [,gameId,tab]=String(n.to).split(":");setView("schedule");if((v.allGames??v.games).some((g:Row)=>g.id===gameId))setModal({kind:"game",id:gameId,...(tab?{tab}:{})});else setModal(null);return}
  const {view,tab}=targetOf(n);
  setView(view);
  // 매칭처럼 탭이 여럿인 화면은 어느 탭인지까지 알려 준다.
  if(tab)setJumpTab(view+":"+tab);
  // 서버가 적어 준 화면이 먼저다. 매칭 신청처럼 경기가 딸려 있어도 갈 곳은 매칭이다.
  // 일정으로 가는 알림일 때만 그 경기 창까지 바로 열어 준다.
  if(view==="schedule"&&n.gameId&&(v.allGames??v.games).some((g:Row)=>g.id===n.gameId))setModal({kind:"game",id:n.gameId});
  else setModal(null);
 }
 function whenNote(start?:string,end?:string,alone=false){
  if(!start)return null;
  let text="";
  try{text=koreanDate(fromInput(start))+" "+time(fromInput(start))+(end?" – "+time(fromInput(end)):"")}
  catch{return null}
  return <p className="data-note" role="status">{text}{end||alone?"":" · 종료 시각을 정해주세요."}</p>;
 }
 async function save(c:any,after?:(o:any)=>void){setFailure("");try{const output=await action(c);if(after)after(output);else setModal(null)}catch(e:any){setFailure(e.message)}}
 function copy(value:string){navigator.clipboard.writeText(value).then(()=>toast.success("복사했어요.")).catch(()=>toast.error("복사할 수 없어요. 내용을 직접 선택해 복사해주세요."))}
 const label=(name:string,key:string,type="text",required=true)=><label>{name}<input type={type} required={required} value={form[key]??""} onChange={e=>field(key,type==="number"?e.target.value===""?"":Number(e.target.value):e.target.value)} min={type==="number"?0:undefined}/></label>;
 const submit=(name="저장하기")=><button type="submit" className="btn btn-green" disabled={busy}>{busy&&<LoaderCircle className="loader" size={16}/>} {name}</button>;
 const closed=()=>setModal(null),titles:any={guestInvite:"용병 모집 안내",favVenue:"관심 구장 추가",postAvail:"용병 가능 등록",inviteAvail:"용병 초대",safety:"차단·신고",blocked:"차단 목록",reports:"신고 목록",help:"고객센터",legal:"약관·개인정보처리방침",dues:"회비",shareMatch:"경기 공유 이미지",shareRoster:"선수 명단 이미지",shareTransfer:"영입 소식 이미지",notifySettings:"알림 설정",teamProfile:"팀 프로필",chat:"채팅",setOpponent:"외부 상대팀 입력",findTeam:"가입할 팀 찾기",createGame:"새 경기 만들기",createTeam:"팀 등록 신청",joinTeam:"팀 가입 신청",profile:"내 선수 정보",editMember:"선수 정보 수정",editTeam:"팀 정보 수정",attendance:"실제 출석 확인",records:"골 · 어시스트 기록",matchRecord:isIntra(v.games?.find((x:Row)=>x.id===modal?.gameId))?"자체전 기록 입력":"경기 기록 입력",result:"경기 점수 입력",changeGame:"경기 일정 변경",sideSettings:"팀 안내 · 투표 마감 수정",notice:"팀 공지 작성",invite:"팀원 초대",openGuests:"용병 모집",applyGuest:"용병 신청",applyMatch:"팀 매칭 신청",notifications:"알림",settings:"내 계정과 설정",setup:"운영자 초기 설정",reason:modal?.title,confirmAnon:"이름 가리기",support:"1:1 문의",announcements:"공지사항",writeAnnouncement:"공지 올리기",member:"팀원 관리",player:"선수 기록",noticeDetail:modal?.notice?noticeTitle(modal.notice):"",correct:"기록 정정 요청",rules:"팀 회칙"};
 // 모달마다 부제가 하나뿐이라 알림함·공지·문의에도 "우리 팀의 정보를 확인하고
 // 관리하세요."가 그대로 붙어 있었다. 팀 정보와 상관없는 창만 제 설명을 갖는다.
 const subtitles:Record<string,string>={guestInvite:"알림으로 받은 용병 모집이에요. 확인하고 바로 신청할 수 있어요.",favVenue:"이 구장에 다른 팀 모집이 열리면 알려 드려요.",postAvail:"뛸 수 있는 날을 올리면 팀 운영진이 용병으로 초대할 수 있어요.",inviteAvail:"우리 팀 경기의 용병 모집으로 초대해요.",notifications:"읽지 않은 소식부터 최근 순으로 보여드려요.",matchRecord:"선수 기록을 먼저 넣으면 우리 팀 점수가 자동으로 더해져요.",result:"① 점수를 상대팀과 먼저 맞춰요. 확정되면 ② 선수 골·도움을 넣어요.",
  noticeDetail:"팀원 모두에게 보이는 공지예요.",notice:"팀원 모두에게 보이는 공지를 올려요.",
  announcements:"팀킥 운영자가 올린 공지사항이에요.",writeAnnouncement:"모든 이용자에게 보이는 공지를 올려요.",
  support:"운영자에게 직접 문의하고 답변을 확인해요.",safety:"차단하거나 운영자에게 신고해요.",blocked:"차단한 사람과 팀을 보고 해제해요.",reports:"이용자가 보낸 신고를 확인하고 처리해요.",help:"문의·공지·신고 내역을 한곳에서 봐요.",legal:"초안이에요. 전문가 검토 전이에요.",settings:"내 계정 정보와 알림·탈퇴를 관리해요.",
  findTeam:"가입하고 싶은 팀을 찾아 신청해요.",notifySettings:"종류별로 폰 알림을 켜고 꺼요.",dues:"달마다 누가 냈는지 기록해요.",player:"출석·골·도움과 경기별 결과예요.",shareRoster:"스타일을 골라 인스타·카톡에 올려요.",shareMatch:"상대 엠블럼·참여 선수가 자동으로 들어가요.",shareTransfer:"HERE WE GO! 새 식구를 소개해요.",teamProfile:"사진·소개·회칙을 보고 가입을 신청해요.",chat:"이 방 사람에게만 보여요. 신고는 말풍선을 눌러요.",createTeam:"운영자 승인을 받으면 팀 공간이 열려요.",
  invite:"QR 이나 링크를 받은 사람이 우리 팀에 가입을 신청할 수 있어요.",rules:"회비·출석·매너 같은 팀 약속을 적어두세요.",
  applyGuest:"이 경기에 용병으로 함께 뛰길 신청해요.",openGuests:"이 경기에 필요한 용병 인원을 모집해요."};

 return <><Dialog open={!!modal&&!(modal.kind==="game"&&!g)} onOpenChange={o=>!o&&closed()}><DialogContent className={(modal?.kind==="game"||modal?.kind==="records"||modal?.kind==="matchRecord"?"sm:max-w-[720px] max-h-[90vh] overflow-y-auto rounded-2xl":modal?.kind==="notifications"?"sm:max-w-[620px] max-h-[92vh] overflow-y-auto rounded-2xl notif-modal":"sm:max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl")}><DialogHeader>{modal?.back&&<button type="button" className="text-link back-link modal-back" onClick={()=>setModal(modal.back)}>← {modal.back.kind==="game"?"경기 상세":titles[modal.back.kind]??"뒤로"}</button>}<DialogTitle>{modal?.kind==="game"?"경기 상세":titles[modal?.kind]??"팀킥"}</DialogTitle><DialogDescription>{modal?.kind==="game"&&g?koreanDate(g.start)+" · "+time(g.start):modal?.kind==="setup"?"전달받은 초기 설정 코드로 서비스 운영자를 등록합니다.":demo?"샘플 팀 공간입니다. 실제 데이터에는 반영되지 않습니다.":subtitles[modal?.kind]??"우리 팀의 정보를 확인하고 관리하세요."}</DialogDescription></DialogHeader>
 {failure&&<p className="error-bar" role="alert">{failure}</p>}
 {modal?.kind==="game"&&g&&<>{isIntra(g)?<div className="detail-score intra"><div style={{textAlign:"center",width:"100%"}}>{(g.status!=="scheduled"||Date.now()>=Date.parse(g.end))&&<GameBadge g={g}/>}<IntraVersus team={team} g={g}/></div></div>:<div className="detail-score"><div className="club"><Crest name={team?.name} logo={team?.logo}/><strong>{team?.name}</strong></div><div style={{textAlign:"center"}}><GameBadge g={g}/><div className="score-big" style={{marginTop:12}}>{scoreText(v,g)||"VS"}</div></div><div className="club"><Crest name={opponent(v,g)} color="orange" logo={v.teams.find((t:Row)=>t.id===(g.home===v.teamId?g.away:g.home))?.logo}/><strong>{opponent(v,g)||"상대팀 미정"}</strong></div></div>}<Tabs value={detailTab} onValueChange={setDetailTab}><TabsList className="mb-4 detail-tabs"><TabsTrigger value="info">경기 정보</TabsTrigger><TabsTrigger value="attendance">참여 현황</TabsTrigger>{isIntra(g)&&<TabsTrigger value="squads">팀 나누기</TabsTrigger>}{!isIntra(g)&&side&&<TabsTrigger value="lineup">라인업</TabsTrigger>}<TabsTrigger value="record">경기 기록</TabsTrigger>{g.status==="completed"&&<TabsTrigger value="mvp">MVP</TabsTrigger>}</TabsList>
 <TabsContent value="info"><div className="detail-meta info-list">
  <div className="info-row"><CalendarDays/><b>일시</b><div className="v"><span>{koreanDate(g.start)} · {time(g.start)} – {time(g.end)}</span>{side?.meeting&&<span className="sub">집합 {side.meeting}</span>}{g.status==="scheduled"&&<div className="links"><CalendarButtons g={g} title={isIntra(g)?(team?.name??"")+" 자체전":(team?.name??"")+" vs "+(opponent(v,g)||"상대팀 미정")} demo={demo}/></div>}</div></div>
  <div className="info-row"><MapPin/><b>장소</b><div className="v"><span>{g.venue}</span>{g.address&&<span className="sub">{g.address}</span>}<div className="links"><a target="_blank" rel="noopener noreferrer" href={kakaoRoute(g)}><Navigation/>카카오맵 길찾기</a><a target="_blank" rel="noopener noreferrer" href={naverSearch(g)}><ExternalLink/>네이버 지도</a>{g.address&&<button type="button" onClick={()=>copy(g.address)}><Copy/>주소 복사</button>}<FavStar v={v} g={g} run={run} demo={demo}/></div></div></div>
  {g.status!=="cancelled"&&<div className="info-wx"><WeatherLine g={g} detail onRain={manager?()=>setModal({kind:"notice"}):undefined}/></div>}
  <div className="info-row"><Users/><b>경기</b><div className="v"><span>{formatLabel(g.format,g.sport)} · {g.secured?"구장 확보 완료":"구장 협의 중"}</span><span className="sub">전체 구장비 {Number(g.cost).toLocaleString()}원{!isIntra(g)&&g.opponentCost!=null?" · 상대팀 부담 "+Number(g.opponentCost).toLocaleString()+"원":""}</span></div></div>
  <div className="info-row"><Handshake/><b>상대</b><div className="v"><span>{isIntra(g)?"자체전 · "+SQUAD_NAMES.slice(0,g.squads).join("·")+"으로 나눠 뛰어요":g.away?"매칭 확정 · "+(opponent(v,g)||"상대팀"):g.external?"외부 상대팀 · "+g.external:g.listing==="open"?"상대팀 모집 중":g.listing==="closed"?"모집 마감 · 아직 상대팀이 없어요":"상대팀 미정 · 아직 모집하지 않았어요"}</span>{g.external&&<span className="sub">팀 자체 기록으로 결과를 남겨요.</span>}</div></div>
  {side?.deadline&&<div className="info-row"><Clock/><b>투표 마감</b><div className="v"><span>{koreanDate(side.deadline)} {time(side.deadline)}{Date.now()>=Date.parse(side.deadline)?" · 마감됨":""}{manager&&g.status==="scheduled"&&!started(g)&&<button type="button" className="text-link" style={{marginLeft:8}} onClick={()=>setModal({kind:"sideSettings",gameId:g.id})}>수정</button>}</span></div></div>}
  {side?.note&&<div className="info-row"><Megaphone/><b>팀 안내</b><div className="v"><span style={{whiteSpace:"pre-wrap"}}>{side.note}</span></div></div>}
 </div>
 {g.status==="scheduled"&&<div style={{marginTop:18}}><Vote v={v} g={g} disabled={busy||team?.status!=="active"} onVote={(value:string)=>run({type:"vote",teamId:v.teamId,gameId:g.id,value})} onClose={manager?()=>run({type:"closeVote",teamId:v.teamId,gameId:g.id}):undefined}/></div>}
 {/* 1.19 일정 변경 제안: 상자 안 글자·버튼 줄을 맞춘다(사장님 요청) */}
 {g.change&&<div className="change-box"><div className="change-head"><strong>일정 변경 제안</strong><span className="badge badge-orange">{g.change.by===v.teamId?"상대 수락 대기":"확인 필요"}</span></div>
  <div className="change-line"><CalendarDays size={16}/><span>{whenRange(g.change.start,g.change.end)}</span></div>
  <div className="change-line"><MapPin size={16}/><span>{g.change.venue||"구장 미정"}</span></div>
  {g.change.by===v.teamId&&<p className="data-note">상대팀 주장이 수락하면 일정이 바뀌어요. 그 전까지는 원래 일정 그대로예요.</p>}
  {captain&&g.change.by!==v.teamId&&<><p className="data-note">수락하면 일정이 바뀌고 팀원들은 다시 참여 투표를 해요.</p><div className="btn-pair"><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"confirmChange",teamId:v.teamId,gameId:g.id,proposalId:g.change.proposalId,agree:true})}>변경 수락</button><button className="btn" disabled={busy} onClick={()=>run({type:"confirmChange",teamId:v.teamId,gameId:g.id,proposalId:g.change.proposalId,agree:false})}>거절</button></div></>}</div>}
 {/* 1.19 경기 관리 버튼: 같은 크기 네모 두 줄로(사장님 요청). 경기 취소는 맨 아래 한 줄 */}
 {/* 1.20: 끝난 경기는 팀 안내·투표 수정과 경기 취소를 막는다(서버도 막음) */}
 {/* 1.37 팀원에게도 상대팀 대화 버튼을 보여 주되, 열면 "주장·운영진만 입력" 안내만 보인다(서버도 막음). */}
 {!manager&&g.status!=="cancelled"&&!isIntra(g)&&!g.external&&g.away&&<div className="action-strip"><button className="btn" onClick={()=>setModal({kind:"chat",room:"match:"+g.id+":"+(g.home===v.teamId?g.away:v.teamId)})}><MessageCircle/>상대팀과 대화</button></div>}
 {manager&&g.status!=="cancelled"&&<div className="detail-actions">
  {!isIntra(g)&&!g.external&&(g.away||g.home!==v.teamId)&&<button className="btn" onClick={()=>setModal({kind:"chat",room:"match:"+g.id+":"+(g.home===v.teamId?g.away:v.teamId)})}><MessageCircle/>상대팀과 대화</button>}
  {g.status==="scheduled"&&!ended&&<button className="btn" onClick={()=>setModal({kind:"sideSettings",gameId:g.id})}><Megaphone/>팀 안내 · 투표 마감</button>}
  {captain&&!isIntra(g)&&!g.away&&!g.external&&g.listing!=="open"&&<button className="btn" onClick={()=>setModal({kind:"setOpponent",gameId:g.id})}><Handshake/>외부 상대팀 입력</button>}
  {captain&&g.status==="scheduled"&&Date.now()<Date.parse(g.start)&&<button className="btn" onClick={()=>setModal({kind:"changeGame",gameId:g.id})}><CalendarDays/>일정 변경{g.away?" 제안":""}</button>}
  {captain&&g.status==="scheduled"&&Date.now()>=Date.parse(g.end)&&<button className="btn btn-green" disabled={busy} onClick={()=>run({type:"completeGame",teamId:v.teamId,gameId:g.id})}><CheckCircle2/>경기 완료 처리</button>}
  {captain&&!isIntra(g)&&!g.away&&!g.external&&g.status==="scheduled"&&<button className="btn" disabled={busy} onClick={()=>run({type:g.listing==="open"?"closeListing":"openListing",teamId:v.teamId,gameId:g.id})}><Handshake/>{g.listing==="open"?"상대팀 모집 마감":"상대팀 모집"}</button>}
  {g.status==="scheduled"&&Date.now()<Date.parse(g.start)&&<button className="btn" disabled={busy} onClick={()=>guestStatusOf(side)==="open"?run({type:"closeGuests",teamId:v.teamId,gameId:g.id}):setModal({kind:"openGuests",gameId:g.id})}><Users/>{guestStatusOf(side)==="open"?"용병 모집 마감":"용병 모집"}</button>}
  {captain&&g.status==="scheduled"&&!ended&&<button className="btn btn-danger detail-cancel" onClick={()=>setModal({kind:"reason",command:"cancelGame",teamId:v.teamId,gameId:g.id,title:"경기 취소"})}><X/>경기 취소</button>}
 </div>}
 {guestStatusOf(side)!=="none"&&<div className="panel" style={{marginTop:15}}><div className="row between"><strong>용병 모집</strong><GuestBadge z={side} g={g}/></div><p className="data-note">승인 {(v.guests??[]).filter((x:Row)=>x.gameId===g.id&&x.status==="approved").length}명 / 모집 {side?.guestNeeded}명. 승인 대기자는 인원에 포함되지 않아요.</p>{(v.guests??[]).filter((x:Row)=>x.gameId===g.id&&["pending","approved"].includes(x.status)).map((x:Row)=><div className="guest-app" key={x.id}><div className="guest-app-main"><strong>{x.name}</strong><SpecLine spec={x.spec??{main:x.position}} short/>{x.message&&<p className="mc-msg">“{x.message}”</p>}{!demo&&x.userId&&<button type="button" className="text-link safety-link" onClick={()=>setModal({kind:"safety",target:{kind:"user",name:x.name,guestId:x.id,userId:x.userId} as SafetyTarget,back:modal})}><Flag size={13}/>차단·신고</button>}</div><div className="guest-app-act">{x.status==="approved"&&<span className="badge badge-green">확정</span>}{manager&&<button className="btn" onClick={()=>setModal({kind:"chat",room:"guest:"+g.id+":"+x.id})}><MessageCircle size={16}/>대화</button>}{manager&&(x.status==="pending"?<><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"approveGuest",teamId:v.teamId,gameId:g.id,guestId:x.id})}>승인</button><button className="btn" disabled={busy} onClick={()=>run({type:"rejectGuest",teamId:v.teamId,gameId:g.id,guestId:x.id})}>거절</button></>:<button className="btn" disabled={busy} onClick={()=>run({type:"cancelGuest",teamId:v.teamId,gameId:g.id,guestId:x.id})}>취소</button>)}</div></div>)}{!(v.guests??[]).some((x:Row)=>x.gameId===g.id&&["pending","approved"].includes(x.status))&&<p className="small muted">아직 신청한 용병이 없어요.</p>}</div>}
 {g.status==="cancelled"&&<p className="data-note">취소 사유: {g.reason}</p>}</TabsContent>
 <TabsContent value="attendance"><div className="row" style={{flexWrap:"wrap",marginBottom:16}}>{[{key:"yes",label:"참여"},{key:"no",label:"미참여"},{key:"maybe",label:"미정"},{key:"none",label:"미응답"}].map(x=><span className="badge" key={x.key}>{x.label} {(side?.roster??[]).filter((m:Row)=>currentVote(side,m.id)===x.key).length+(x.key==="yes"?(side?.guestRoster??[]).length:0)}명</span>)}{!!(side?.guestRoster??[]).length&&<span className="badge badge-orange">용병 {(side?.guestRoster??[]).length}명</span>}</div>{(side?.roster??[]).map((m:Row)=><div className="attendance-item" key={m.id}><span>{m.name}{backNo(m.number)&&<small className="muted"> {backNo(m.number)}</small>}</span><span className="badge">{side.attendanceFinal?(side.attendance[m.id]?"출석 확정":"불참 확정"):({yes:"참여 예정",no:"미참여",maybe:"미정",none:"미응답"} as any)[currentVote(side,m.id)]}</span></div>)}
 {/* 용병은 투표를 하지 않는다. 승인된 순간 뛰는 것이 정해지므로 참여로 센다.
     팀원 명단과 섞지 않고 아래에 따로 적는다(출석·선수 통계에는 넣지 않는다). */}
 {(side?.guestRoster??[]).map((m:Row)=><div className="attendance-item" key={m.id}><span>{m.name} <small className="muted">{backNo(m.number)?backNo(m.number)+" · ":""}{m.position}</small></span><span className="badge badge-orange">용병 참여</span></div>)}<p className="data-note">투표는 참석 의사입니다. 경기 완료 후 실제 참석 여부를 확인하면 출석에 반영됩니다.</p>{manager&&g.status==="scheduled"&&<div className="action-strip"><button className="btn" disabled={busy||!(side?.roster??[]).some((m:Row)=>currentVote(side,m.id)==="none")} onClick={()=>save({type:"remindVote",teamId:v.teamId,gameId:g.id},(out:{notified?:number})=>{toast.success(out?.notified+"명에게 알림을 보냈어요.");setModal(null)})}>미응답자에게 알림 보내기</button></div>}{manager&&g.status==="scheduled"&&<p className="data-note">앱 알림함으로 전달돼요. 같은 경기는 6시간에 한 번 보낼 수 있어요.</p>}{manager&&g.status==="completed"&&<button className="btn btn-green" style={{marginTop:18}} onClick={()=>setModal({kind:"attendance",gameId:g.id})}>{side.attendanceFinal?"출석 수정":"출석 확인 · 확정"}</button>}</TabsContent>
 {isIntra(g)&&<TabsContent value="squads"><SquadBoard key={g.id+":"+JSON.stringify(side?.squads??{})} g={g} side={side} v={v} canEdit={manager&&g.status!=="cancelled"&&team?.status==="active"} busy={busy} vote={currentVote} onSave={(assign:Record<string,number>)=>save({type:"squads",teamId:v.teamId,gameId:g.id,assign},()=>toast.success("팀을 나눴어요."))}/></TabsContent>}
 {!isIntra(g)&&side&&<TabsContent value="lineup"><Lineup key={g.id} g={g} side={side} v={v} canEdit={manager&&g.status!=="cancelled"&&team?.status==="active"} busy={busy} run={action} demo={demo} onPoster={(quarter:number)=>setModal({kind:"shareMatch",gameId:g.id,tplKey:"lineup",quarter})}/></TabsContent>}
 {g.status==="completed"&&<TabsContent value="mvp"><MvpPanel key={g.id+":"+(side?.mvp?.mine??"")} g={g} side={side} v={v} manager={manager} busy={busy} save={save}/></TabsContent>}
 {isIntra(g)?<TabsContent value="record"><p className="status-line">{g.result?.status==="confirmed"?"자체전 기록 확정":"자체전 기록 전"}</p>{g.result?.status==="confirmed"&&<div className="squad-score">{SQUAD_NAMES.slice(0,g.squads).map((n:string,i:number)=><div key={n} className={"squad-score-item squad-"+i}><span>{n}</span><b>{g.result.squads?.[i]??0}</b></div>)}</div>}
  <Table className="roster-table"><TableHeader><TableRow><TableHead>선수</TableHead><TableHead>팀</TableHead><TableHead>골</TableHead><TableHead>도움</TableHead></TableRow></TableHeader><TableBody>{(Object.entries(side?.records??{}) as [string,{goals:number;assists:number}][]).filter(([,r])=>r.goals||r.assists).map(([mid,rec])=><TableRow key={mid}><TableCell>{side.roster?.find((m:Row)=>m.id===mid)?.name??"과거 선수"}</TableCell><TableCell>{typeof side.squads?.[mid]==="number"?SQUAD_NAMES[side.squads[mid]]:"—"}</TableCell><TableCell>{rec.goals}</TableCell><TableCell>{rec.assists}</TableCell></TableRow>)}</TableBody></Table>
  <div className="action-strip">{manager&&g.status==="completed"&&side?.attendanceFinal&&<button className="btn btn-green" onClick={()=>setModal({kind:"matchRecord",gameId:g.id})}>{side?.recordsFinal?"자체전 기록 고치기":"자체전 기록 입력"}</button>}<button className="btn" onClick={()=>setModal({kind:"correct",gameId:g.id})}>기록 정정 요청</button></div>
  {manager&&g.status==="completed"&&!side?.attendanceFinal&&<p className="data-note">참여 현황에서 <strong>출석을 먼저 확정</strong>하면 골·도움을 넣을 수 있어요. MVP 투표도 그때 열려요.</p>}
  <p className="data-note">골을 넣은 선수는 <strong>팀 나누기</strong>에서 몇 팀인지 정해져 있어야 해요. 팀별 점수는 선수 골을 더해서 구해요.</p></TabsContent>:
 <TabsContent value="record"><GameExtras g={g} side={side} manager={!!manager} busy={busy} run={run} demo={!!demo} setModal={setModal}/><p className="status-line">{g.resultProposal?.status==="pending"?(g.resultProposal.by===v.teamId?"상대팀 확인 대기":"상대팀이 보낸 점수 — 확인해 주세요"):g.resultProposal?.status==="disputed"?"결과에 이견이 있어요":g.result?.status==="confirmed"?"경기 결과 확정":"경기 결과 미입력"}</p>{g.resultProposal&&<section className="panel"><strong>제안된 결과 {g.resultProposal.a} : {g.resultProposal.b}</strong><p className="data-note">{v.teams.find((t:Row)=>t.id===g.home)?.name} : {v.teams.find((t:Row)=>t.id===g.away)?.name} 기준</p>{captain&&g.resultProposal.by!==v.teamId&&<div className="action-strip"><button className="btn btn-green" disabled={busy} onClick={()=>run({type:"confirmResult",teamId:v.teamId,gameId:g.id,revision:g.resultProposal.revision,agree:true})}>결과 확인</button><button className="btn" disabled={busy} onClick={()=>run({type:"confirmResult",teamId:v.teamId,gameId:g.id,revision:g.resultProposal.revision,agree:false})}>결과가 달라요</button></div>}</section>}
 <Table className="roster-table"><TableHeader><TableRow><TableHead>선수</TableHead><TableHead>골</TableHead><TableHead>어시스트</TableHead></TableRow></TableHeader><TableBody>{Object.entries(side?.records??{}).map(([mid,rec]:any)=><TableRow key={mid}><TableCell>{side.roster?.find((m:Row)=>m.id===mid)?.name??v.members.find((m:Row)=>m.id===mid)?.name??"과거 선수"}</TableCell><TableCell>{rec.goals}</TableCell><TableCell>{rec.assists}</TableCell></TableRow>)}</TableBody></Table><p className="data-note">{side?.recordsFinal?"개인 기록 확정":"개인 기록 미확정"} · 상대 자책골 {side?.ownGoals??0} · 득점자 미상 {side?.unknownGoals??0}</p><div className="action-strip">{manager&&g.status==="completed"&&side?.attendanceFinal&&g.result?.status==="confirmed"&&<button className="btn btn-green" onClick={()=>setModal({kind:"records",gameId:g.id})}>{side?.recordsFinal?"개인 기록 고치기":"개인 기록 입력"}</button>}{captain&&g.status==="completed"&&g.away&&g.result?.status!=="confirmed"&&!(g.resultProposal?.status==="pending"&&g.resultProposal.by!==v.teamId)&&<button className="btn btn-green" onClick={()=>setModal({kind:"result",gameId:g.id})}>{g.resultProposal?.status==="pending"?"점수 다시 보내기":"점수 입력 (상대팀 확인)"}</button>}{captain&&g.status==="completed"&&side?.attendanceFinal&&!g.away&&g.external&&g.result?.status!=="confirmed"&&<button className="btn btn-green" onClick={()=>setModal({kind:"matchRecord",gameId:g.id})}>경기 기록 입력</button>}{captain&&g.status==="completed"&&(!g.away&&g.result?.status!=="confirmed"||g.result?.status==="confirmed")&&<button className="btn" onClick={()=>setModal({kind:"result",gameId:g.id})}>{g.result?.status==="confirmed"?"점수 고치기":"점수만 입력"}</button>}<button className="btn" onClick={()=>setModal({kind:"correct",gameId:g.id})}>기록 정정 요청</button></div>{g.status==="completed"&&g.away&&g.result?.status!=="confirmed"&&<p className="data-note">순서: ① 점수를 상대팀과 맞춰요 → ② 점수가 확정되면 선수 골·도움을 넣어요.</p>}{captain&&g.status==="completed"&&!side?.attendanceFinal&&<p className="data-note">참여 현황에서 <strong>출석을 먼저 확정</strong>해야 선수 기록을 넣을 수 있어요.</p>}{captain&&g.status==="completed"&&side?.attendanceFinal&&!g.away&&!g.external&&<p className="data-note">상대팀을 먼저 정해주세요. 경기 정보 탭의 <strong>외부 상대팀 입력</strong>을 쓰면 돼요.</p>}</TabsContent>}</Tabs></>}
 {modal?.kind==="setOpponent"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"setOpponent",teamId:v.teamId,gameId:modal.gameId,external:form.external})}}>{label("상대팀 이름","external")}{submit("상대팀 저장")}</form>}
 {modal?.kind==="createGame"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();const intra=form.kind==="intra";save({...form,type:"createGame",teamId:v.teamId,start:fromInput(form.start),end:fromInput(form.end),deadline:form.deadline?fromInput(form.deadline):"",...(intra?{kind:"intra",squads:form.squads,listing:false,external:""}:{kind:undefined,squads:undefined})})}}>
 <div className="field-block"><span className="field-label">경기 종류</span><div className="chip-row" role="radiogroup" aria-label="경기 종류">{[{k:"match",t:"상대팀과 경기",d:"다른 팀·외부 팀"},{k:"intra",t:"자체전",d:"우리 팀끼리 나눠서"}].map(x=><button type="button" role="radio" aria-checked={(form.kind??"match")===x.k} key={x.k} className={"chip-option"+((form.kind??"match")===x.k?" on":"")} onClick={()=>{field("kind",x.k);if(x.k==="intra"){field("listing",false);field("external","")}}}><strong>{x.t}</strong><small>{x.d}</small></button>)}</div></div>
 {/* 1.31 종목은 화면 맨 위 축구|풋살에서 정한다. 형식을 고르면 필요 인원도 그 인원으로 맞춘다. */}
 {/* 1.33 축구는 11대11만(사장님 요청) — 형식 칩은 풋살에서만 보인다 */}
 <div className="field-block"><span className="field-label">{SPORT_NAME[form.sport==="futsal"?"futsal":"soccer"]} 경기{form.sport==="futsal"?" 형식":" · 11대11"}</span>{form.sport==="futsal"&&<div className="chip-row" role="radiogroup" aria-label="경기 형식">{FUTSAL_FORMATS.map((x:string)=><button type="button" role="radio" aria-checked={form.format===x} key={x} className={"chip-num"+(form.format===x?" on":"")} onClick={()=>{field("format",x);field("needed",Number(x.match(/^\d+/)?.[0]??11))}}>{formatLabel(x)}</button>)}</div>}{form.sport==="futsal"?<p className="data-note">풋살 경기로 만들어요. 축구 경기는 화면 맨 위에서 <strong>축구</strong>로 바꾼 뒤 만들어 주세요.</p>:<p className="data-note">풋살 경기는 화면 맨 위에서 <strong>풋살</strong>로 바꾼 뒤 만들어 주세요.</p>}</div>
 {form.kind==="intra"&&<div className="field-block"><span className="field-label">몇 팀으로 나눌까요?</span><div className="chip-row" role="radiogroup" aria-label="팀 수">{[2,3,4].map(n=><button type="button" role="radio" aria-checked={form.squads===n} key={n} className={"chip-num"+(form.squads===n?" on":"")} onClick={()=>field("squads",n)}>{n}팀</button>)}</div><p className="data-note">{SQUAD_NAMES.slice(0,form.squads??2).join(" · ")}. 경기 상세의 <strong>팀 나누기</strong>에서 참여자를 자동으로 나눌 수 있어요. 자체전은 팀 전적(승률)에는 들어가지 않고 개인 기록에는 들어가요.</p></div>}
 {whenFields("경기 시작","경기 종료")}<VenuePicker v={v} field={field} ready={v.placeSearchReady!==false} demo={demo}/>{label("구장 이름","venue")}{label("구장 전체 주소","address")}{label("필요 인원","needed","number")}{deadlineField("deadline",false)}{whenNote(form.deadline,"",true)}<p className="data-note">비워두면 경기 시작 시각에 마감돼요. 경기 시작보다 늦게는 정할 수 없어요.</p><div className="two-col fields"><label>지역<Picker value={form.region} onChange={(x:string)=>field("region",x)} options={REGIONS}/></label>{label("전체 구장비 (원)","cost","number")}</div>{form.kind!=="intra"&&<>{label("상대팀 부담 구장비 (원)","opponentCost","number",false)}<p className="data-note">매칭 모집 글에 <strong>상대팀 구장비</strong>로 보여요. 없으면 0.</p></>}<label className="row"><Checkbox checked={form.secured} onCheckedChange={x=>field("secured",x===true)}/>구장을 확보했어요</label>{form.kind!=="intra"&&captain&&<label className="row"><Checkbox checked={form.listing} onCheckedChange={x=>{field("listing",x===true);if(x)field("external","")}}/>상대팀을 모집할게요</label>}{form.kind!=="intra"&&!form.listing&&label("외부 상대팀 이름 (없으면 미정)","external","text",false)}{/* 1.19: 상대팀을 모집하는 경기는 팀 안내 칸을 뺀다(나중에 경기 상세에서 쓸 수 있다) */}{!form.listing&&<label>팀 안내<textarea value={form.note??""} onChange={e=>field("note",e.target.value)}/></label>}{submit("경기 등록하기")}</form>}
 {modal?.kind==="editTeam"&&!demo&&<div style={{marginBottom:18}}><ImageField title="팀 로고" ready={v.storageReady!==false} current={team?.logo} kind="teamLogo" teamId={v.teamId} disabled={busy} onSaved={(key:string)=>action({type:"setTeamLogo",teamId:v.teamId,key})}/></div>}
 {modal?.kind==="postAvail"&&<AvailForm save={(c:Record<string,unknown>)=>{if(demo){toast("샘플에서는 저장되지 않아요.");return}save(c)}} busy={busy}/>}
 {modal?.kind==="inviteAvail"&&modal.player&&<InviteForm v={v} player={modal.player} save={(c:Record<string,unknown>)=>save(c,()=>{toast.success(modal.player.name+"님에게 초대를 보냈어요.");setModal(null)})} busy={busy} demo={demo}/>}
 {/* 1.32 관심 구장 추가: 구장 검색(카카오) 또는 직접 입력 + 알림 받을 종목 */}
 {modal?.kind==="favVenue"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();if(demo){toast("샘플에서는 저장되지 않아요.");return}save({type:"addFavVenue",name:form.venue,address:form.address,lat:form.lat===""?null:form.lat,lng:form.lng===""?null:form.lng,sport:form.sport})}}>
  <VenuePicker v={v} field={field} ready={v.placeSearchReady!==false} demo={demo}/>{label("구장 이름","venue")}{label("구장 주소 (같은 구장인지 맞출 때 써요)","address","text",false)}
  <div className="field-block"><span className="field-label">어떤 모집을 알려드릴까요?</span><div className="chip-row" role="radiogroup" aria-label="알림 종목">{([["both","축구·풋살 둘 다"],["soccer","축구만"],["futsal","풋살만"]] as const).map(([k,t])=><button type="button" role="radio" aria-checked={form.sport===k} key={k} className={"chip-num"+(form.sport===k?" on":"")} onClick={()=>field("sport",k)}>{t}</button>)}</div></div>
  <p className="data-note">이 구장에 다른 팀의 상대팀 모집·용병 모집이 올라오면 알림을 보내요. MY → 관심 구장에서 바꾸거나 뺄 수 있어요.</p>
  {submit("관심 구장에 넣기")}</form>}
 {(modal?.kind==="createTeam"||modal?.kind==="editTeam")&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({...form,type:modal.kind,teamId:v.teamId})}}>{label("팀 이름","name")}
  {/* 1.32 팀 종목: 운영자 화면에서 축구·풋살로 나눠 본다. 형식 칩은 종목에 맞게. */}
  <div className="field-block"><span className="field-label">종목</span><div className="chip-row" role="radiogroup" aria-label="팀 종목">{TEAM_SPORTS.map((k:string)=><button type="button" role="radio" aria-checked={teamSportOf(form)===k} key={k} className={"chip-num"+(teamSportOf(form)===k?" on":"")} onClick={()=>{field("sport",k);field("format",k==="futsal"?"5인제":"11인제")}}>{TEAM_SPORT_NAME[k]}</button>)}</div></div>
  <div className="field-block"><span className="field-label">주 경기 형식</span><div className="chip-row" role="radiogroup" aria-label="주 경기 형식">{(teamSportOf(form)==="futsal"?FUTSAL_FORMATS:teamSportOf(form)==="both"?["11인제",...FUTSAL_FORMATS]:["11인제"]).map((x:string)=><button type="button" role="radio" aria-checked={form.format===x} key={x} className={"chip-num"+(form.format===x?" on":"")} onClick={()=>field("format",x)}>{formatLabel(x,teamSportOf(form)==="both"&&x!=="11인제"?"futsal":undefined)}</button>)}</div></div><label>활동 지역<Picker value={form.region} onChange={(x:string)=>field("region",x)} options={REGIONS}/></label><label>팀 실력<Picker value={levelOf(form.level)} onChange={(x:string)=>field("level",x)} options={LEVELS}/></label><label>주로 뛰는 때<Picker value={DAYS.includes(form.days)?form.days:"상관없음"} onChange={(x:string)=>field("days",x)} options={DAYS}/></label><p className="data-note">상대팀을 찾을 때 보여요. 정해두지 않았으면 <strong>상관없음</strong> 을 고르세요.</p><label>팀 소개<textarea value={form.description??""} onChange={e=>field("description",e.target.value)}/></label>{modal.kind==="editTeam"&&<>
  <div className="two-col fields"><label>월 회비 (원, 선택)<input type="number" inputMode="numeric" min={0} value={form.fee??""} onChange={e=>field("fee",e.target.value)}/></label><label>창단 연도 (선택)<input inputMode="numeric" maxLength={4} placeholder="예: 2019" value={form.founded??""} onChange={e=>field("founded",e.target.value.replace(/\D/g,"").slice(0,4))}/></label></div>
  <label className="row"><Checkbox checked={!!form.recruiting} onCheckedChange={x=>field("recruiting",x===true)}/>팀원 모집 중 (팀 찾기·팀 프로필에 표시)</label>
  {form.recruiting&&label("모집 한마디 (선택)","recruitNote","text",false)}
 </>}{submit(modal.kind==="createTeam"?"운영자에게 등록 신청":"팀 정보 저장")}</form>}
 {modal?.kind==="openGuests"&&(()=>{const pos=form.positions??{};const sum=GUEST_POS.reduce((n:number,k:string)=>n+Number(pos[k]||0),0);
  const step=(k:string,d:number)=>field("positions",{...pos,[k]:Math.max(0,Math.min(11,Number(pos[k]||0)+d))});
  return <form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"openGuests",teamId:v.teamId,gameId:modal.gameId,needed:sum||Number(form.needed),positions:pos,feeText:String(form.feeText??"").trim(),deposit:Number(form.deposit||0),minPlay:form.minPlay??""})}}>
   <div className="pref-block"><strong>포지션별 모집 인원</strong><div className="pos-steppers">{GUEST_POS.map((k:string)=><div key={k} className={"pos-step pos-"+k}><b>{k}</b><button type="button" onClick={()=>step(k,-1)} aria-label={k+" 한 명 빼기"}>−</button><span>{Number(pos[k]||0)}</span><button type="button" onClick={()=>step(k,1)} aria-label={k+" 한 명 더"}>+</button></div>)}</div>
   <small className="muted">{sum?"모두 "+sum+"명을 모집해요.":"포지션을 정하지 않으면 아래 인원만큼 포지션 상관없이 모집해요."}</small></div>
   {!sum&&label("모집 인원","needed","number")}
   <div className="pref-block"><strong>참가비(1인)</strong><input value={form.feeText??""} maxLength={30} inputMode="text" placeholder="예: 10000 · 무료 · GK 무료" onChange={e=>field("feeText",e.target.value)}/><div className="chip-row">{["무료","GK 무료","5000","10000","15000"].map(x=><button key={x} type="button" className={"chip-btn"+((form.feeText??"")===x?" on":"")} onClick={()=>field("feeText",x)}>{/^\d+$/.test(x)?won(Number(x)):x}</button>)}</div><small className="muted">숫자만 적으면 금액, 글로 적으면 그대로 보여요.</small></div>
   <div className="pref-block"><strong>노쇼 방지 보증금 <span className="muted" style={{fontWeight:500}}>(선택)</span></strong><input type="number" min={0} max={200000} step={1000} value={form.deposit??""} placeholder="없으면 비워두세요" onChange={e=>field("deposit",e.target.value)}/><small className="muted">적으면 용병 모집 글에 함께 보여요. 비워두면 안 보여요.</small></div>
   <div className="pref-block"><strong>최소 출전 보장</strong><div className="chip-row">{(v.games?.find((x:Row)=>x.id===modal.gameId)?.sport==="futsal"?MIN_PLAY.filter((x:string)=>!x.includes("쿼터")):MIN_PLAY).map((x:string)=><button key={x||"none"} type="button" className={"chip-btn"+((form.minPlay??"")===x?" on":"")} onClick={()=>field("minPlay",x)}>{x||"안내 안 함"}</button>)}</div></div>
   <p className="data-note">승인 인원이 모집 인원에 도달하면 서버에서 자동으로 마감돼요. 승인 대기자는 인원에 포함되지 않아요. 참가비·보증금은 안내만 해요. 주고받는 건 팀과 용병이 직접 하고, 팀킥에서 결제하지 않아요.</p>{submit("용병 모집 시작")}</form>})()}
 {/* 1.34 용병 초대·모집 알림에서 여는 안내 창: 그 경기 하나만 보여 주고 바로 신청한다 */}
 {modal?.kind==="guestInvite"&&(()=>{
  const z=((v.allGuestListings??v.guestListings??[]) as Row[]).find((x:Row)=>x.gameId===modal.gameId&&x.teamId===modal.teamId);
  if(!z)return <div className="gap-grid"><Empty title="모집이 끝났거나 찾을 수 없어요" description="이미 마감됐거나 경기가 바뀌었을 수 있어요. 매칭 → 용병에서 다른 모집을 볼 수 있어요."/><button type="button" className="btn" onClick={()=>setModal(null)}>닫기</button></div>;
  const t=v.teams.find((x:Row)=>x.id===z.teamId);
  return <div className="gap-grid invite-pop">
   <div className="row" style={{gap:12}}><Crest name={z.teamName} color={t?.color} logo={t?.logo}/><div><strong style={{fontSize:17}}>{z.teamName}</strong><p className="small muted">{[formatLabel(z.format,z.sport),t?levelChip(t.level):""].filter(Boolean).join(" · ")}</p></div></div>
   <div className="info-row"><CalendarDays/><b>일시</b><div className="v"><span>{whenRange(z.start,z.end)}</span></div></div>
   <div className="info-row"><MapPin/><b>장소</b><div className="v"><span>{z.venue||"구장 미정"}</span>{z.address&&<span className="sub">{z.address}</span>}</div></div>
   <div className="info-row"><Users/><b>모집</b><div className="v"><span>용병 {z.approved}/{z.needed}명{z.minPlay?" · 최소 "+z.minPlay:""}</span><span className="sub">{[guestFeeText(z.fee,z.feeNote),depositText(z.deposit)].filter(Boolean).join(" · ")}</span>{posLine(z)}</div></div>
   <p className="data-note">신청하면 이 팀 주장·운영진이 승인해요. 확정되면 알림이 가고, 이 팀과 대화방이 열려요. 참가비·보증금은 팀킥이 받지 않아요.</p>
   {z.applied?<span className={"badge "+(z.applied==="approved"?"badge-green":"badge-orange")} style={{alignSelf:"flex-start"}}>{z.applied==="approved"?"용병 확정":"신청 완료 · 승인 대기"}</span>
    :<div className="action-strip"><button type="button" className="btn btn-green" disabled={busy} onClick={()=>setModal({kind:"applyGuest",listing:z})}>용병 신청</button>{t&&<button type="button" className="btn" onClick={()=>setModal({kind:"teamProfile",teamId:t.id})}>팀 프로필</button>}</div>}
  </div>})()}
 {modal?.kind==="applyGuest"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"applyGuest",teamId:modal.listing.teamId,gameId:modal.listing.gameId,name:form.name,position:form.position,number:form.number,message:form.message})}}><strong>{modal.listing.teamName}</strong><p className="data-note">{koreanDate(modal.listing.start)} {time(modal.listing.start)} · {modal.listing.venue}</p><GuestTerms z={modal.listing}/><p className="data-note">용병에게는 경기 정보만 공개되고 팀 내부 정보는 보이지 않아요.</p>{!demo&&<button type="button" className="text-link safety-link" onClick={()=>setModal({kind:"safety",target:{kind:"listing",name:modal.listing.teamName+" 용병 모집",gameId:modal.listing.gameId,teamId:modal.listing.teamId} as SafetyTarget,back:modal})}><Flag size={13}/>이 모집글 신고</button>}{label("이름","name")}<div className="two-col fields">{label("등번호","number","number")}</div><PositionPicker label="포지션" value={form.position??"MF"} onChange={(x:string)=>field("position",x)}/><p className="data-note">내 선수 프로필(포지션·주발·활동 지역·팀킥 기록)이 이 팀 운영진에게 보이고, 키·몸무게는 주장에게만 보여요. <button type="button" className="text-link" onClick={()=>setModal({kind:"profile"})}>프로필 고치기</button></p>{label("남길 말","message","text",false)}{submit("용병 신청")}</form>}
 {(modal?.kind==="profile"||modal?.kind==="editMember")&&!demo&&modal.member&&<div style={{marginBottom:18}}><ImageField title="선수 사진" ready={v.storageReady!==false} current={modal.member.photo} kind="memberPhoto" teamId={v.teamId} memberId={modal.member.id} disabled={busy} onSaved={(key:string)=>action({type:"setMemberPhoto",teamId:v.teamId,memberId:modal.member.id,key}).then(()=>setModal(null))}/></div>}
 {(modal?.kind==="joinTeam"||modal?.kind==="profile"||modal?.kind==="editMember")&&<form className="form-grid" onSubmit={e=>{e.preventDefault();
  const profile={main:form.position,sub:form.sub??"",foot:form.foot??"",height:form.height??"",weight:form.weight??"",instagram:form.instagram??"",regions:form.regions??[],
   birthYear:form.birthYear??"",birthMonth:form.birthMonth??"",birthDay:form.birthDay??"",number:form.number===""||form.number==null?"":Number(form.number)};
  if(modal.kind==="profile"&&!modal.member)save({type:"setPlayerProfile",...profile});
  else save({...form,type:modal.kind==="profile"?"editProfile":modal.kind==="editMember"?"editMember":"joinTeam",teamId:modal.team?.id??v.teamId,memberId:modal.member?.id,...(modal.kind==="profile"?{profile}:{})})}}>
  {modal.team&&<strong>{modal.team.name}</strong>}{modal.kind==="joinTeam"&&modal.team?.rules&&<div className="rules-preview"><span className="field-label">팀 회칙</span><p className="rules-text">{modal.team.rules}</p><label className="row"><Checkbox checked={!!form.readRules} onCheckedChange={x=>field("readRules",x===true)}/>회칙을 읽었어요</label></div>}
  {(modal.kind!=="profile"||modal.member)?<div className="two-col fields">{label("선수 이름","name")}{label("등번호","number","number")}</div>
   :<label>좋아하는 등번호 (선택)<input type="number" inputMode="numeric" min={0} max={99} value={form.number??""} onChange={e=>field("number",e.target.value)} placeholder="팀에 가입하거나 용병 신청할 때 먼저 채워져요"/></label>}
  <PositionPicker label={modal.kind==="profile"?"주 포지션":"포지션"} value={form.position??"MF"} onChange={(x:string)=>field("position",x)}/>
  {modal.kind==="profile"&&<>
   <PositionPicker label="부 포지션 (선택)" value={form.sub??""} allowEmpty onChange={(x:string)=>field("sub",x===form.sub?"":x)}/>
   <div className="field-block"><span className="field-label">주발 (선택)</span><div className="chip-row">{FEET.map(x=><button type="button" key={x} className={"chip-num"+(form.foot===x?" on":"")} aria-pressed={form.foot===x} onClick={()=>field("foot",form.foot===x?"":x)}>{x}</button>)}</div></div>
   <div className="two-col fields"><label>키 (cm, 선택)<input type="number" inputMode="numeric" min={120} max={220} value={form.height??""} onChange={e=>field("height",e.target.value)}/></label><label>몸무게 (kg, 선택)<input type="number" inputMode="numeric" min={30} max={150} value={form.weight??""} onChange={e=>field("weight",e.target.value)}/></label></div>
   <p className="data-note">키·몸무게는 <strong>내가 용병으로 신청한 팀의 주장</strong>에게만 보여요. 우리 팀원에게도 안 보여요.</p>
   <label>인스타그램 (선택)<div className="insta-input"><span>@</span><input value={form.instagram??""} onChange={e=>field("instagram",e.target.value.replace(/^@/,"").replace(/[^A-Za-z0-9._]/g,"").slice(0,30))} placeholder="아이디" autoCapitalize="none" autoComplete="off"/></div></label>
   <div className="field-block"><span className="field-label">생일 (선택)</span><div className="birth-row">
    <select aria-label="생일 달" value={form.birthMonth??""} onChange={e=>field("birthMonth",e.target.value)}><option value="">월</option>{Array.from({length:12},(_,i)=><option key={i} value={i+1}>{i+1}월</option>)}</select>
    <select aria-label="생일 날짜" value={form.birthDay??""} onChange={e=>field("birthDay",e.target.value)}><option value="">일</option>{Array.from({length:31},(_,i)=><option key={i} value={i+1}>{i+1}일</option>)}</select>
    <select aria-label="태어난 해 (선택)" value={form.birthYear??""} onChange={e=>field("birthYear",e.target.value)}><option value="">태어난 해 (선택)</option>{Array.from({length:70},(_,i)=>new Date().getFullYear()-10-i).map(y=><option key={y} value={y}>{y}년</option>)}</select>
   </div><p className="data-note">생일 날 우리 팀원들에게 ‘오늘은 OO님 생일이에요’ 알림이 가요. 팀원에게는 월·일만 보이고, 태어난 해(나이)는 내가 용병 신청한 팀의 주장에게만 보여요.</p></div>
   <div className="field-block"><span className="field-label">활동 지역 (최대 3곳)</span><div className="chip-row wrap">{REGIONS.map((r:string)=>{const on=(form.regions??[]).includes(r);return <button type="button" key={r} className={"chip-num"+(on?" on":"")} aria-pressed={on} disabled={!on&&(form.regions??[]).length>=3} onClick={()=>field("regions",on?(form.regions??[]).filter((x:string)=>x!==r):[...(form.regions??[]),r])}>{r}</button>})}</div></div>
  </>}
  {modal.kind==="joinTeam"&&modal.team?.rules&&!form.readRules?<button type="button" className="btn btn-green" disabled>회칙을 읽고 체크해주세요</button>:submit(modal.kind==="joinTeam"?"주장에게 가입 신청":"저장하기")}</form>}
 {modal?.kind==="attendance"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"attendance",teamId:v.teamId,gameId:modal.gameId,values:form.values},(o:Row)=>{setModal(null);if(o?.mvpNotified)toast.success("출석을 확정했어요. MVP 투표 알림을 "+o.mvpNotified+"명에게 보냈어요.")})}}><p className="small muted">참여 투표를 기준으로 초안을 채웠어요. 실제 참석자를 확인해주세요.</p>{Object.entries(form.values??{}).map(([mid,value]:any)=><div className="attendance-item" key={mid}><label><Checkbox checked={value} onCheckedChange={x=>field("values",{...form.values,[mid]:x===true})}/>{v.sides.find((s:Row)=>s.gameId===modal.gameId)?.roster?.find((m:Row)=>m.id===mid)?.name}</label><span className="badge">{value?"출석":"불참"}</span></div>)}{submit("실제 출석 확정")}</form>}
 {modal?.kind==="matchRecord"&&isIntra(v.games.find((x:Row)=>x.id===modal.gameId))&&(()=>{
  // 자체전: 선수마다 골·도움을 넣으면 팀별 점수가 더해진다. 용병·미상 골은 팀마다 따로.
  const game=v.games.find((x:Row)=>x.id===modal.gameId),z=v.sides.find((x:Row)=>x.gameId===modal.gameId);
  const n=game?.squads||2,rows=Object.entries((form.values??{}) as Record<string,{goals:number;assists:number}>);
  const roster:Row[]=z?.roster??[],squadOf=(id:string)=>z?.squads?.[id];
  const extra:number[]=form.extra??[];
  const totals=Array.from({length:n},(_,i)=>rows.filter(([id])=>squadOf(id)===i).reduce((x,[,r])=>x+Number(r.goals||0),0)+Number(extra[i]||0));
  const setRec=(id:string,k:"goals"|"assists",val:number)=>field("values",{...form.values,[id]:{...form.values[id],[k]:val}});
  const unassigned=rows.filter(([id])=>typeof squadOf(id)!=="number");
  // 1.35 골 기록(선택): 골마다 시간(분)과 도움 선수. 도움 칸에는 도움이 1개 이상인 선수만 나온다(서버가 수를 다시 확인).
  const glog=(form.glog??{}) as Record<string,{min:string;assist:string}>;
  const goalKeys=(list:[string,Row][])=>list.flatMap(([id,r])=>Array.from({length:Number(r.goals)||0},(_,i)=>id+"#"+i));
  const goalLogOf=(list:[string,Row][])=>goalKeys(list).map(k=>{const [by]=k.split("#");const e=glog[k]??{min:"",assist:""};return {by,min:e.min===""?null:Number(e.min),assist:e.assist||undefined}});
  const minutesRows=(list:[string,Row][],nameOf:(id:string)=>string)=>{const keys=goalKeys(list);if(!keys.length)return null;
   const helpers=list.filter(([,r])=>Number(r.assists)>0);
   const put=(k:string,x:Partial<{min:string;assist:string}>)=>field("glog",{...glog,[k]:{...(glog[k]??{min:"",assist:""}),...x}});
   return <div className="goal-mins"><span className="field-label">골 기록 (선택) — 시간과 도움</span>{keys.map(k=>{const [id,i]=k.split("#");const e=glog[k]??{min:"",assist:""};
    return <div key={k} className="goal-log-row"><span>⚽ {nameOf(id)}{Number(list.find(x=>x[0]===id)?.[1].goals)>1?<small className="muted"> {Number(i)+1}번째</small>:null}</span>
     <input inputMode="numeric" aria-label={nameOf(id)+" 골 시간(분)"} placeholder="분" value={e.min} onChange={ev=>put(k,{min:ev.target.value.replace(/\D/g,"").slice(0,3)})}/>
     <select aria-label={nameOf(id)+" 골 도움"} value={e.assist} onChange={ev=>put(k,{assist:ev.target.value})}><option value="">도움 없음</option>{helpers.filter(([hid])=>hid!==id).map(([hid])=><option key={hid} value={hid}>도움 {nameOf(hid)}</option>)}</select></div>})}
    {!helpers.length&&<small className="muted">도움을 기록하려면 위에서 선수 도움 수를 먼저 올려 주세요.</small>}</div>};

  const block=(title:string,list:[string,{goals:number;assists:number}][],i?:number)=><section className={"record-squad"+(i===undefined?" wait":" squad-"+i)} key={title}><header><strong>{title}</strong>{i!==undefined&&<b className="record-squad-score">{totals[i]}</b>}</header>
   {list.map(([id,r])=><div className="record-row" key={id}><span className="record-name">{roster.find(m=>m.id===id)?.name??"선수"}</span><span className="record-steps"><span className="record-k">골</span><Stepper label={"골"} value={r.goals} onChange={x=>setRec(id,"goals",x)} max={i===undefined?0:99}/><span className="record-k">도움</span><Stepper label={"도움"} value={r.assists} onChange={x=>setRec(id,"assists",x)}/></span></div>)}
   {i!==undefined&&<div className="record-row extra"><span className="record-name muted">용병·득점자 미상</span><Stepper label={SQUAD_NAMES[i]+" 용병·미상 골"} value={extra[i]??0} onChange={x=>{const e=[...extra];e[i]=x;field("extra",e)}}/></div>}
   {!list.length&&i!==undefined&&<p className="small muted">이 팀에 나눠진 출석자가 없어요.</p>}</section>;
  return <form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"matchRecord",teamId:v.teamId,gameId:modal.gameId,values:form.values,extra,goalLog:goalLogOf(rows as unknown as [string,Row][])})}}>
   <div className="squad-score">{SQUAD_NAMES.slice(0,n).map((nm:string,i:number)=><div key={nm} className={"squad-score-item squad-"+i}><span>{nm}</span><b>{totals[i]}</b></div>)}</div>
   {SQUAD_NAMES.slice(0,n).map((nm:string,i:number)=>block(nm,rows.filter(([id])=>squadOf(id)===i),i))}
   {!!unassigned.length&&block("팀 미정 (도움만 기록할 수 있어요)",unassigned)}
   {!!unassigned.length&&<p className="data-note">팀이 정해지지 않은 출석자는 골을 넣을 수 없어요. 경기 상세의 <strong>팀 나누기</strong>에서 먼저 정해주세요.</p>}
   {minutesRows(rows as unknown as [string,Row][],(id:string)=>roster.find(m=>m.id===id)?.name??"선수")}
   {submit("자체전 기록 저장")}
  </form>;
 })()}
 {(modal?.kind==="records"||modal?.kind==="matchRecord"&&!isIntra(v.games.find((x:Row)=>x.id===modal.gameId)))&&(()=>{
  // 1.35 records: 상대팀과 점수가 확정된 뒤의 개인 기록. 우리 팀 점수는 확정 점수로 고정되고, 선수 골 + 자책 + 미상이 그 수와 맞아야 한다.
  const fixed=modal.kind==="records",fg=v.games.find((x:Row)=>x.id===modal.gameId);
  const goal=fixed?Number((fg?.home===v.teamId?fg?.result?.a:fg?.result?.b)??0):0,conceded=fixed?Number((fg?.home===v.teamId?fg?.result?.b:fg?.result?.a)??0):0;
  // 우리 팀 점수를 손으로 넣지 않는다. 선수 골 + 상대 자책골 + 득점자 미상을 더한
  // 값이 곧 우리 팀 점수다. 손으로 넣는 숫자는 상대팀 득점 하나뿐이다.
  const rows=Object.entries((form.values??{}) as Record<string,{goals:number;assists:number}>);
  const roster=v.sides.find((x:Row)=>x.gameId===modal.gameId)?.roster??[];
  const scored=rows.reduce((n,[,r])=>n+Number(r.goals||0),0);
  const own=Number(form.ownGoals||0),unknown=Number(form.unknownGoals||0),total=scored+own+unknown;
  const against=Number(form.opponent||0);
  // 1.35 골 기록(선택): 골마다 시간(분)과 도움 선수. 도움 칸에는 도움이 1개 이상인 선수만 나온다(서버가 수를 다시 확인).
  const glog=(form.glog??{}) as Record<string,{min:string;assist:string}>;
  const goalKeys=(list:[string,Row][])=>list.flatMap(([id,r])=>Array.from({length:Number(r.goals)||0},(_,i)=>id+"#"+i));
  const goalLogOf=(list:[string,Row][])=>goalKeys(list).map(k=>{const [by]=k.split("#");const e=glog[k]??{min:"",assist:""};return {by,min:e.min===""?null:Number(e.min),assist:e.assist||undefined}});
  const minutesRows=(list:[string,Row][],nameOf:(id:string)=>string)=>{const keys=goalKeys(list);if(!keys.length)return null;
   const helpers=list.filter(([,r])=>Number(r.assists)>0);
   const put=(k:string,x:Partial<{min:string;assist:string}>)=>field("glog",{...glog,[k]:{...(glog[k]??{min:"",assist:""}),...x}});
   return <div className="goal-mins"><span className="field-label">골 기록 (선택) — 시간과 도움</span>{keys.map(k=>{const [id,i]=k.split("#");const e=glog[k]??{min:"",assist:""};
    return <div key={k} className="goal-log-row"><span>⚽ {nameOf(id)}{Number(list.find(x=>x[0]===id)?.[1].goals)>1?<small className="muted"> {Number(i)+1}번째</small>:null}</span>
     <input inputMode="numeric" aria-label={nameOf(id)+" 골 시간(분)"} placeholder="분" value={e.min} onChange={ev=>put(k,{min:ev.target.value.replace(/\D/g,"").slice(0,3)})}/>
     <select aria-label={nameOf(id)+" 골 도움"} value={e.assist} onChange={ev=>put(k,{assist:ev.target.value})}><option value="">도움 없음</option>{helpers.filter(([hid])=>hid!==id).map(([hid])=><option key={hid} value={hid}>도움 {nameOf(hid)}</option>)}</select></div>})}
    {!helpers.length&&<small className="muted">도움을 기록하려면 위에서 선수 도움 수를 먼저 올려 주세요.</small>}</div>};
  return <form className="form-grid" onSubmit={e=>{e.preventDefault();const goalLog=goalLogOf(rows as unknown as [string,Row][]);if(fixed){if(total!==goal){toast.error("선수 골 + 자책골 + 득점자 미상이 확정 점수 "+goal+"골과 같아야 해요.");return}save({type:"records",teamId:v.teamId,gameId:modal.gameId,values:form.values,ownGoals:own,unknownGoals:unknown,goalLog});return}save({type:"matchRecord",teamId:v.teamId,gameId:modal.gameId,values:form.values,ownGoals:own,unknownGoals:unknown,opponent:against,goalLog})}}>
   {fixed?<div className="panel score-sum"><div className="row between"><span>상대팀과 확정한 점수</span><strong className="score-sum-value">{goal} : {conceded}</strong></div><p className="data-note">이 점수에 맞게 우리 선수의 골·도움을 넣어 주세요. 골마다 시간과 도움을 이을 수 있어요.</p></div>
   :<p className="small muted">출석이 확정된 선수의 골·도움을 먼저 넣으세요. <strong>우리 팀 점수는 아래에서 자동으로 더해집니다.</strong></p>}
   <Table className="roster-table"><TableHeader><TableRow><TableHead>선수</TableHead><TableHead>골</TableHead><TableHead>도움</TableHead></TableRow></TableHeader>
   <TableBody>{rows.map(([mid,rec])=><TableRow key={mid}><TableCell>{roster.find((m:Row)=>m.id===mid)?.name??"선수"}</TableCell>
    {(["goals","assists"] as const).map(k=><TableCell key={k}><Stepper label={(roster.find((m:Row)=>m.id===mid)?.name??"선수")+(k==="goals"?" 골":" 도움")} value={rec[k]} onChange={x=>field("values",{...form.values,[mid]:{...rec,[k]:x}})}/></TableCell>)}
   </TableRow>)}</TableBody></Table>
   {!rows.length&&<p className="data-note">출석 확정된 선수가 없어요. 참여 현황에서 출석을 먼저 확정해주세요.</p>}
   {minutesRows(rows as unknown as [string,Row][],(id:string)=>roster.find((m:Row)=>m.id===id)?.name??"선수")}
   <div className="two-col fields">{label("상대 자책골","ownGoals","number")}{label("득점자 미상","unknownGoals","number")}</div>
   <div className={"panel score-sum"+(fixed&&total!==goal?" off":"")}><div className="row between"><span>우리 팀 득점 <small className="muted">(선수 {scored} + 자책 {own} + 미상 {unknown})</small></span><strong className="score-sum-value">{total}{fixed?" / "+goal:""}</strong></div>{fixed&&total!==goal&&<p className="data-note">확정 점수 {goal}골과 {total>goal?total-goal+"골 많아요":goal-total+"골 모자라요"}.</p>}</div>
   {fixed?submit("개인 기록 저장"):<>{label("상대팀 득점","opponent","number")}
   <p className="data-note">최종 {total} : {against} 로 기록됩니다. 앱 안에서 매칭된 경기는 상대 주장이 확인해야 확정되고, 외부 상대팀 경기는 바로 확정돼요.</p>
   {submit("경기 기록 저장")}</>}
  </form>;
 })()}
 {modal?.kind==="result"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"result",teamId:v.teamId,gameId:modal.gameId,...form},()=>{const away=!!v.games.find((x:Row)=>x.id===modal.gameId)?.away;toast.success(away?"상대팀에 점수 확인을 요청했어요.":"점수를 저장했어요. 이제 선수 골·도움을 넣어 주세요.");setModal(null)})}}><div className="two-col fields">{label("우리 팀 득점","own","number")}{label("상대팀 득점","opponent","number")}</div><p className="data-note">앱 안에서 매칭된 경기는 상대 주장이 확인하면 확정돼요. 외부 팀 경기는 바로 확정돼요. 확정되면 홈 화면에 <strong>개인 기록 입력</strong> 안내가 떠요.</p>{submit(v.games.find((x:Row)=>x.id===modal.gameId)?.away?"상대팀에 점수 보내기":"점수 저장")}</form>}
 {modal?.kind==="changeGame"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"changeGame",teamId:v.teamId,gameId:modal.gameId,...form,start:fromInput(form.start),end:fromInput(form.end)},()=>{if(form.away)toast.info("변경 제안을 보냈어요. 상대팀 주장이 수락하면 일정이 바뀌어요.");setModal(null)})}}>{whenFields("변경 시작","변경 종료")}<VenuePicker v={v} field={field} ready={v.placeSearchReady!==false} demo={demo}/>{label("구장 이름","venue")}{label("구장 주소","address")}{!form.away&&form.listing!=="open"&&label("외부 상대팀 이름","external","text",false)}{label("전체 구장비","cost","number")}{!isIntra(form)&&label("상대팀 부담 구장비","opponentCost","number",false)}<p className="data-note">상대팀이 확정되었다면 상대 주장의 동의가 필요합니다. 변경 후 참여 여부를 다시 확인합니다.</p>{submit("일정 변경 제출")}</form>}
 {modal?.kind==="sideSettings"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"sideSettings",teamId:v.teamId,gameId:modal.gameId,note:form.note,meeting:form.meeting,needed:form.needed,...(form.deadline?{deadline:fromInput(form.deadline)}:{})})}}>{label("집합 시간·안내","meeting","text",false)}{label("필요 인원","needed","number")}{deadlineField("deadline")}{whenNote(form.deadline,"",true)}<p className="data-note">지금 이후, 경기 시작 시각까지로 정할 수 있어요.</p><label>우리 팀 안내<textarea value={form.note??""} onChange={e=>field("note",e.target.value)}/></label>{submit()}</form>}
 {modal?.kind==="notice"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"createNotice",teamId:v.teamId,...form})}}>{label("공지 제목","title")}<label>내용<textarea required value={form.body??""} onChange={e=>field("body",e.target.value)}/></label><label className="row"><Checkbox checked={form.pinned??false} onCheckedChange={x=>field("pinned",x===true)}/>상단에 고정하기</label><p className="data-note">올리면 팀원 모두의 알림함에 쌓이고, <strong>기기 알림을 켜 둔 팀원에게는 잠금화면 알림도 바로 갑니다.</strong> 따로 보내는 단추는 없어요.</p>{submit("공지 등록")}</form>}
 {modal?.kind==="noticeDetail"&&<><p style={{whiteSpace:"pre-wrap",lineHeight:1.85}}>{modal.notice.body}</p><p className="data-note">{localDay(modal.notice.at)}</p>{modal.notice.kind==="transfer"&&modal.notice.memberId&&<button className="btn btn-green" onClick={()=>setModal({kind:"shareTransfer",memberId:modal.notice.memberId})}><ImageIcon size={16}/>영입 카드 만들기</button>}
 {captain&&<div className="action-strip">
  {/* 올릴 때 한 번 나가는 알림을 못 본 사람이 있다. 주장이 같은 공지를 다시 보낸다. */}
  <button className="btn btn-green" disabled={busy||demo} onClick={()=>save({type:"notifyNotice",teamId:v.teamId,noticeId:modal.notice.id},(out:{notified?:number})=>{toast.success(out?.notified+"명에게 알림을 보냈어요.");setModal(null)})}><Bell size={16}/>알림 보내기</button>
  <button className="btn btn-danger" onClick={()=>setConfirm({title:"공지를 삭제할까요?",command:{type:"deleteNotice",teamId:v.teamId,noticeId:modal.notice.id}})}>공지 삭제</button>
 </div>}
 {captain&&<p className="data-note">팀원 알림함에 쌓이고, 기기 알림을 켜 둔 팀원에게는 잠금화면 알림도 갑니다. 같은 공지는 6시간에 한 번 보낼 수 있어요.</p>}</>}
 {modal?.kind==="applyMatch"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"applyMatch",teamId:v.teamId,gameId:modal.game.id,message:form.message})}}><strong>{koreanDate(modal.game.start)} {time(modal.game.start)}</strong><p className="small muted">{modal.game.venue} · 비용 안내 {Number(modal.game.cost).toLocaleString()}원</p><label>상대팀에 전달할 메시지<textarea value={form.message??""} onChange={e=>field("message",e.target.value)} placeholder="우리 팀 소개나 확인할 내용을 남겨주세요."/></label>{submit("이 조건으로 매칭 신청")}{!demo&&<button type="button" className="text-link safety-link" onClick={()=>setModal({kind:"safety",target:{kind:"listing",name:(v.teams.find((x:Row)=>x.id===modal.game.home)?.name??"")+" 매칭 모집",gameId:modal.game.id,teamId:modal.game.home} as SafetyTarget,back:modal})}><Flag size={13}/>이 모집글 신고</button>}</form>}
 {modal?.kind==="support"&&<div className="gap-grid">
  <form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"askSupport",message:form.message},()=>setForm({}))}}>
   <label>문의 내용<textarea required maxLength={1000} value={form.message??""} onChange={e=>field("message",e.target.value)} placeholder="어떤 점이 불편하셨는지 적어주세요."/></label>
   <p className="data-note">운영자에게 바로 전달돼요. 답변이 등록되면 알림으로 알려드려요.</p>
   {submit("문의 보내기")}
  </form>
  {(v.inquiries??[]).map((x:Row)=><div className="notice" key={x.id}>
   <div className="row between">
    <strong>{x.mine?"내 문의":x.name}</strong>
    <span className={"badge "+(x.status==="open"?"badge-orange":"badge-green")}>{x.status==="open"?"답변 대기":"답변 완료"}</span>
   </div>
   <p>{x.message}</p><span>{localDay(x.at)}</span>
   {(x.replies??[]).map((r:Row,i:number)=><div key={i} className="detail-meta" style={{marginTop:10}}><strong>운영자 답변</strong><p>{r.message}</p><span className="small muted">{localDay(r.at)}</span></div>)}
   {v.isOwner&&<form className="form-grid" style={{marginTop:12}} onSubmit={e=>{e.preventDefault();save({type:"replySupport",inquiryId:x.id,message:form["r"+x.id]},()=>field("r"+x.id,""))}}>
    <label>답변<textarea required maxLength={1000} value={form["r"+x.id]??""} onChange={e=>field("r"+x.id,e.target.value)}/></label>
    <button className="btn btn-green" type="submit" disabled={busy}>답변 보내기</button>
   </form>}
  </div>)}
  {!(v.inquiries??[]).length&&<Empty title="문의 내역이 없어요"/>}
 </div>}
 {modal?.kind==="announcements"&&<div className="gap-grid">
  {(v.announcements??[]).map((n:Row)=><div className="notice" key={n.id}>
   <div className="row between"><strong>{n.title}</strong>{n.version&&<span className="badge">v{n.version}</span>}</div>
   <p style={{whiteSpace:"pre-wrap"}}>{n.body}</p><span>{localDay(n.at)}</span>
   {v.isOwner&&<div className="action-strip"><button className="btn btn-danger" disabled={busy} onClick={()=>action({type:"removeAnnouncement",noticeId:n.id})}>공지 삭제</button></div>}
  </div>)}
  {!(v.announcements??[]).length&&<Empty title="등록된 공지가 없어요"/>}
 </div>}
 {modal?.kind==="writeAnnouncement"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"postAnnouncement",title:form.title,body:form.body,version:form.version})}}>
  {label("제목","title")}
  {label("버전 (없으면 비워두세요)","version","text",false)}
  <label>내용<textarea required maxLength={2000} value={form.body??""} onChange={e=>field("body",e.target.value)}/></label>
  <p className="data-note">모든 사용자에게 보여요. 업데이트 내용을 적을 때 버전을 함께 남기면 찾기 쉬워요.</p>
  {submit("공지 올리기")}
 </form>}
 {modal?.kind==="confirmAnon"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"anonymizeMember",userId:modal.userId})}}>
  <p><strong>{modal.name}</strong> 님의 과거 기록에 남은 이름을 <strong>탈퇴한 선수</strong> 로 바꿀까요?</p>
  <p className="data-note">경기·출석·골 기록은 그대로 남아요. 이름과 사진만 지워집니다. <strong>되돌릴 수 없어요.</strong></p>
  {submit("이름 가리기")}
 </form>}
 {modal?.kind==="reason"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();setConfirm({title:modal.title+"을 진행할까요?",command:{type:modal.command,teamId:modal.teamId,gameId:modal.gameId,reason:form.reason,...(modal.command==="suspendTeam"?{days:Number(form.days??7)}:{})}})}}>{modal.command==="suspendTeam"&&<div className="chip-row" role="radiogroup" aria-label="정지 기간">{([[3,"3일"],[7,"7일"],[30,"30일"],[0,"기간 없음"]] as [number,string][]).map(([d,l])=><button type="button" key={d} role="radio" aria-checked={Number(form.days??7)===d} className={"chip-mini"+(Number(form.days??7)===d?" on":"")} onClick={()=>field("days",String(d))}>{l}</button>)}</div>}<label>사유<textarea required value={form.reason??""} onChange={e=>field("reason",e.target.value)}/></label><button className="btn btn-danger" type="submit">확인</button></form>}
 {modal?.kind==="member"&&<><strong>{modal.member.name}</strong><p className="data-note">{modal.member.position} · {backNoOr(modal.member.number)}</p><div className="gap-grid"><button className="btn" onClick={()=>setModal({kind:"editMember",member:modal.member})}>선수 정보 수정</button><button className="btn" disabled={busy} onClick={()=>save({type:"setRole",teamId:v.teamId,memberId:modal.member.id,role:modal.member.role==="manager"?"member":"manager"})}>{modal.member.role==="manager"?"운영진 권한 해제":"일정·기록 운영진 지정"}</button><button className="btn" onClick={()=>setConfirm({title:"이 선수에게 주장을 인계할까요?",command:{type:"transferCaptain",teamId:v.teamId,memberId:modal.member.id}})}>주장 인계 요청</button><button className="btn btn-danger" onClick={()=>setConfirm({title:"이 팀원을 내보낼까요?",command:{type:"removeMember",teamId:v.teamId,memberId:modal.member.id}})}>팀원 내보내기</button></div></>}
 {modal?.kind==="chat"&&<ChatRoom room={modal.room} viewTeam={v.teamId} demo={demo} run={(c:Record<string,unknown>)=>action(c)} onProfile={(teamId:string)=>setModal({kind:"teamProfile",teamId,back:{kind:"chat",room:modal.room}})}/>}
 {modal?.kind==="teamProfile"&&(()=>{const t=v.teams.find((x:Row)=>x.id===modal.teamId);if(!t)return <Empty title="팀을 찾을 수 없어요"/>;
  return <><TeamProfile v={v} team={t} demo={demo} busy={busy} run={action} onJoin={(x:Row)=>setModal({kind:"joinTeam",team:x})} onEdit={()=>setModal({kind:"editTeam"})}
   uploader={(close)=>demo?<p className="data-note">샘플에서는 사진을 올릴 수 없어요.</p>:<ImageField title="팀 사진 (정사각형으로 잘라요)" ready={v.storageReady!==false} kind="teamPhoto" teamId={t.id} disabled={busy} onSaved={(key:string)=>action({type:"addTeamPhoto",teamId:t.id,key}).then(close)}/>}/>
   {!demo&&p.real?.user&&!(v.mine??[]).some((m:Row)=>m.teamId===t.id&&m.status==="active")&&<div className="safety-row"><button type="button" className="text-link safety-link" onClick={()=>setModal({kind:"safety",target:{kind:"team",name:t.name,teamId:t.id} as SafetyTarget,back:modal})}><Flag size={13}/>{(v.blocked?.teams??[]).some((x:Row)=>x.id===t.id)?"차단한 팀 · 해제·신고":"팀 차단·신고"}</button></div>}</>})()}
 {modal?.kind==="findTeam"&&(()=>{
  // 팀 이름의 일부만 쳐도 찾히게 한다. "oz" 로 "FCOZ" 를 찾는 식이다.
  // 이름을 정확히 몰라도 로고와 지역을 보고 내 팀을 알아볼 수 있어야 한다.
  const q=String(form.q??"").trim();
  const joinable=v.teams.filter((t:Row)=>t.status==="active"&&!v.mine.some((m:Row)=>m.teamId===t.id&&m.status==="active"));
  const found=joinable.filter((t:Row)=>teamMatches(t,q));
  return <div className="gap-grid">
   <form className="code-line" onSubmit={e=>{e.preventDefault();setFailure("");save({type:"inviteCode",code:form.code},(o:Row)=>{if(o.found){const t=v.teams.find((x:Row)=>x.id===o.teamId)??{id:o.teamId,name:o.teamName};setModal({kind:"joinTeam",team:t})}else setFailure("코드를 찾을 수 없어요. 7일이 지났거나 주장이 폐기했을 수 있어요.")})}}>
    <label>초대 코드<input value={form.code??""} onChange={e=>field("code",e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6))} placeholder="6자리 (예: K7P2QX)" inputMode="text" autoCapitalize="characters" autoComplete="off" maxLength={6}/></label>
    <button type="submit" className="btn btn-green" disabled={busy||demo||String(form.code??"").length!==6}>확인</button>
   </form>
   <label>팀 찾기<input value={form.q??""} onChange={e=>field("q",e.target.value)} placeholder="팀 이름 일부나 지역 (예: oz, 경기 남부)"/></label>
   {found.map((t:Row)=>{
    const waiting=v.mine.some((m:Row)=>m.teamId===t.id&&m.status==="pending");
    return <div className="row between" key={t.id} style={{gap:12}}>
     <button type="button" className="row team-link" style={{gap:12,minWidth:0}} onClick={()=>setModal({kind:"teamProfile",teamId:t.id})} aria-label={t.name+" 팀 프로필 보기"}>
      <Crest name={t.name} color={t.color} logo={t.logo}/>
      <div style={{minWidth:0,textAlign:"left"}}>
       <strong>{t.name}{t.recruiting&&<span className="badge badge-green" style={{marginLeft:6}}>모집 중</span>}</strong>
       <p className="data-note" style={{marginTop:4}}>{t.region} · {levelChip(t.level)}{(t.photos??[]).length?" · 사진 "+t.photos.length:""}</p>
      </div>
     </button>
     <button className="btn" disabled={waiting} onClick={()=>setModal({kind:"joinTeam",team:t})}>{waiting?"승인 대기":"가입 신청"}</button>
    </div>})}
   {!found.length&&<Empty title={q?"찾는 팀이 없어요":"가입할 수 있는 팀이 없어요"} description={q?"이름 일부나 지역으로 다시 찾아보세요.":"운영자 승인이 끝난 팀만 보여요."}/>}
   <p className="data-note">가입할 수 있는 승인된 팀을 표시합니다. {joinable.length}개 중 {found.length}개.</p>
  </div>;
 })()}
 {modal?.kind==="invite"&&<><p className="small muted">초대받은 사람은 로그인한 뒤 주장의 가입 승인을 받아야 해요. 링크·QR·코드는 7일 동안 쓸 수 있어요.</p>{form.link?<InviteShare link={form.link} code={form.code} teamName={team?.name??"우리"}/>:<button className="btn btn-green" disabled={busy} onClick={()=>save({type:"invite",teamId:v.teamId},o=>{field("code",o.code??"");field("link",window.location.origin+"/?invite="+encodeURIComponent(o.invite))})}>초대 QR · 링크 · 코드 만들기</button>}{v.invites.filter((i:Row)=>i.active).map((i:Row)=><div className="row between" key={i.id}><span className="data-note">{i.code?"코드 "+i.code+" · ":""}{localDay(i.expires)}까지 유효</span><button className="text-link" disabled={busy} onClick={()=>run({type:"revokeInvite",teamId:v.teamId,inviteId:i.id})}>링크 폐기</button></div>)}</>}
 {modal?.kind==="rules"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"editRules",teamId:v.teamId,rules:form.rules??"",notify:!!form.notify},()=>{toast.success("회칙을 저장했어요.");setModal(null)})}}>
  <div className="field-block"><span className="field-label">예시 넣기</span><div className="chip-row">{RULE_TEMPLATES.map(t=><button type="button" key={t.label} className="chip-mini" onClick={()=>field("rules",((form.rules??"").trim()?(form.rules??"").trimEnd()+"\n\n":"")+t.text)}><Plus size={13}/>{t.label}</button>)}</div><p className="data-note">누르면 아래에 예시가 붙어요. 우리 팀에 맞게 고쳐 쓰세요.</p></div>
  <label>회칙<textarea className="rules-input" maxLength={RULES_MAX} value={form.rules??""} onChange={e=>field("rules",e.target.value)} placeholder={"[회비]\n- 월 회비 2만 원, 매월 5일까지"}/></label>
  <p className="data-note">{(form.rules??"").length}/{RULES_MAX}자 · 가입을 신청하려는 사람도 가입 전에 읽을 수 있어요. 연락처 같은 개인정보는 적지 마세요.</p>
  <label className="row"><Checkbox checked={!!form.notify} onCheckedChange={x=>field("notify",x===true)}/>팀원에게 바뀐 것을 알리기</label>
  {submit("회칙 저장")}</form>}
 {modal?.kind==="notifications"&&<>{(p.otherUnread??[]).map((o:Row)=><button key={o.teamId} type="button" className="other-team-alert" onClick={()=>p.openTeamNotifications?.(o.teamId)}><span><b>{o.name}</b> 새 알림 {o.count}개</span><ChevronRight size={16}/></button>)}{v.notifications.filter((n:Row)=>!n.teamId||n.teamId===v.teamId).length?[...v.notifications.filter((n:Row)=>!n.teamId||n.teamId===v.teamId)].reverse().map((n:Row)=><div className="notification-item notification-go" key={n.id}
   role="button" tabIndex={0} onClick={()=>openNotification(n)} onKeyDown={e=>e.key==="Enter"&&openNotification(n)}>
   <strong className="small">{n.title}</strong><p>{n.body}</p><small>{koreanDate(n.at)} {time(n.at)}</small>
   <span className="text-link" aria-hidden>{String(n.to??"").startsWith("game:")?(GAME_TAB_LABEL[String(n.to).split(":")[2]]??"경기")+" 보기":targetOf(n).view==="schedule"&&n.gameId&&(v.allGames??v.games).some((g:Row)=>g.id===n.gameId)?"경기 보기":viewLabel(n)+" 보기"}</span></div>):<Empty title="새로운 알림이 없어요" description="팀 가입과 경기 변경 소식을 이곳에서 확인할 수 있어요."/>}</>}
 {modal?.kind==="player"&&<PlayerSheet v={v} player={modal.player}/>}
 {modal?.kind==="player"&&!demo&&modal.player?.userId&&modal.player.userId!==v.user?.id&&<div className="safety-row"><button type="button" className="text-link safety-link" onClick={()=>setModal({kind:"safety",target:{kind:"user",name:modal.player.name,memberId:modal.player.id,userId:modal.player.userId} as SafetyTarget,back:modal})}><Flag size={13}/>차단·신고</button></div>}
 {modal?.kind==="safety"&&<SafetyPanel v={v} target={modal.target} busy={busy} save={save} demo={demo}/>}
 {modal?.kind==="blocked"&&<BlockedList v={v} busy={busy} save={save}/>}
 {modal?.kind==="reports"&&(v.isOwner?<ReportsAdmin v={v} busy={busy} save={save}/>:<Empty title="운영자만 볼 수 있어요"/>)}
 {modal?.kind==="help"&&<HelpCenter v={v} setModal={setModal}/>}
 {modal?.kind==="legal"&&<LegalTabs/>}
 {modal?.kind==="correct"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"correctRequest",teamId:v.teamId,gameId:modal.gameId,message:form.message})}}><label>정정할 내용<textarea required value={form.message??""} onChange={e=>field("message",e.target.value)}/></label>{submit("기록 담당자에게 요청")}</form>}
 {modal?.kind==="setup"&&<form className="form-grid" onSubmit={e=>{e.preventDefault();save({type:"setupOwner",code:form.code})}}>{label("운영자 초기 설정 코드","code","password")}<p className="data-note">첫 로그인 순서로 권한을 부여하지 않습니다. 코드는 최초 운영자 등록에 한 번 사용합니다.</p>{submit("서비스 운영자로 등록")}</form>}
 {modal?.kind==="dues"&&<Dues v={v} team={team} staff={["captain","manager"].includes(v.role)||!!v.isOwner} busy={busy} run={run}/>}
 {modal?.kind==="shareRoster"&&<PosterStudio v={v} team={team}/>}{modal?.kind==="shareMatch"&&<PosterStudio v={v} team={team} gameId={modal.gameId} tplKey={modal.tplKey} quarter={modal.quarter}/>}
 {modal?.kind==="shareTransfer"&&<ShareStudio v={v} team={team} kind="transfer" memberId={modal.memberId}/>}
 {modal?.kind==="notifySettings"&&<NotifyPrefs v={v} demo={demo} busy={busy} run={action} done={()=>setModal({kind:"settings"})}/>}
 {modal?.kind==="settings"&&<div className="gap-grid"><div className="row"><span className="avatar">{v.user?.name?.slice(-2)||"MY"}</span><strong>{demo?"샘플 팀 공간":v.user?.name||"로그인이 필요해요"}</strong></div><ThemePicker/><LangPicker/>{!demo&&p.real?.user&&<button className="btn" onClick={()=>setModal({kind:"notifySettings"})}><Bell size={16}/>알림 종류별 설정</button>}{!demo&&p.real?.user&&<button className="btn" onClick={()=>setModal({kind:"blocked",back:{kind:"settings"}})}><Ban size={16}/>차단 목록{(v.blocked?.users?.length??0)+(v.blocked?.teams?.length??0)>0?" "+((v.blocked?.users?.length??0)+(v.blocked?.teams?.length??0)):""}</button>}{!demo&&p.real?.user&&<button className="btn" onClick={()=>setModal({kind:"help"})}><LifeBuoy size={16}/>고객센터</button>}{demo?<button className="btn btn-green" onClick={()=>{p.setDemo(false);setModal(null);p.setView("team")}}>실제 우리 팀 공간으로</button>:<button className="btn" onClick={()=>{p.setDemo(true);setModal(null);p.setView("home")}}>샘플 팀 둘러보기</button>}{v.isOwner&&<button className="btn" onClick={()=>{p.setView("admin");setModal(null)}}><ShieldCheck/>서비스 관리</button>}{p.real?.setupNeeded&&p.real?.user&&<button className="btn" onClick={()=>{p.setDemo(false);setModal({kind:"setup"})}}>운영자 초기 설정</button>}{!demo&&p.real?.user&&<button className="btn" onClick={()=>{setModal(null);openWelcome()}}>팀킥 사용법 다시 보기</button>}{install?<button className="btn" onClick={async()=>{await install.prompt();setInstall(null)}}><Download/>홈 화면에 설치</button>:<p className="data-note">휴대폰 브라우저의 공유·메뉴에서 ‘홈 화면에 추가’를 선택해 앱처럼 열 수 있어요.</p>}{!demo&&v.role&&v.role!=="captain"&&<button className="btn btn-danger" onClick={()=>setConfirm({title:"현재 팀에서 탈퇴할까요?",command:{type:"leaveTeam",teamId:v.teamId}})}>팀 탈퇴</button>}{!demo&&p.real?.user&&<button className="btn btn-danger" onClick={()=>setConfirm(SOCIAL_LABEL[p.real.user.provider]
 // 카카오·구글·네이버로 가입한 계정은 그쪽에 한 번 더 로그인해서 연결까지 끊는다(lib/close.ts).
 ?{title:"정말 탈퇴할까요? 계정과 로그인 정보가 삭제되고 되돌릴 수 없어요.",description:SOCIAL_LABEL[p.real.user.provider]+" 로그인 화면을 한 번 거친 뒤 탈퇴되고, "+SOCIAL_LABEL[p.real.user.provider]+" 연결도 함께 끊어요."+CAPTAIN_NOTE,act:()=>closeWithProvider(p.real.user.provider)}
 :{title:"정말 탈퇴할까요? 계정과 로그인 정보가 삭제되고 되돌릴 수 없어요.",description:"팀 활동 기록은 팀에 남고, 계정 정보는 지워져요."+CAPTAIN_NOTE,command:{type:"closeAccount"},reload:true})}>회원 탈퇴</button>}{p.real?.user?<button className="btn" disabled={busy} onClick={async()=>{await fetch("/api/auth",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"logout"})});window.location.reload()}}><LogOut/>로그아웃</button>:<button className="btn btn-green" onClick={()=>{p.setDemo(false);setModal(null)}}>로그인 · 회원가입</button>}<p className="data-note">팀킥 · 초기 팀 운영 버전<br/>앱 안 알림과 휴대폰 알림을 지원합니다. 휴대폰 알림은 MY → 기기 알림에서 켜요.</p></div>}
 </DialogContent></Dialog>
 <AlertDialog open={!!confirm} onOpenChange={o=>!o&&setConfirm(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirm?.title}</AlertDialogTitle><AlertDialogDescription>{confirm?.description??"팀 상태와 관련 기록에 반영됩니다. 내용을 확인한 후 진행해주세요."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>돌아가기</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={()=>{const c=confirm.command,reload=confirm.reload,act=confirm.act;setConfirm(null);if(act){act();return}save(c,reload?()=>window.location.reload():undefined)}}>확인</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>
}
