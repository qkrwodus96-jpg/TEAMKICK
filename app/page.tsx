import TeamKick from "./teamkick";
import {I18nRoot} from "./i18n";
export const dynamic="force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;
 return <><I18nRoot/><TeamKick resetToken={typeof params.reset==="string"?params.reset:""} verifyToken={typeof params.verify==="string"?params.verify:""} kakaoNote={typeof params.kakao==="string"?params.kakao:typeof params.social==="string"?params.social:""} socialSignup={typeof params.signup==="string"&&["kakao","google","naver","apple"].includes(params.signup)?params.signup:""}/></>;
}
