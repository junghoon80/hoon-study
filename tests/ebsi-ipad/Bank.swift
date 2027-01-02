import UIKit
import FoundationModels
import WebKit
@Generable struct Draft {
 @Guide(description:"A single short question in Korean without the answer choices") var question:String
 @Guide(description:"Correct choice only, with unit where needed") var answer:String
 @Guide(description:"One plausible but incorrect alternative") var alternative:String
 @Guide(description:"One sentence explaining the answer in Korean") var reason:String
}
@main class App:UIResponder,UIApplicationDelegate {
 func application(_ application:UIApplication,configurationForConnecting connectingSceneSession:UISceneSession,options:UIScene.ConnectionOptions)->UISceneConfiguration{
  let config=UISceneConfiguration(name:nil, sessionRole:connectingSceneSession.role)
  config.delegateClass=Scene.self
  return config
 }
}
class Scene:UIResponder,UIWindowSceneDelegate,WKNavigationDelegate {
 var window:UIWindow?
 let web:WKWebView={let c=WKWebViewConfiguration();c.allowsInlineMediaPlayback=true;c.mediaTypesRequiringUserActionForPlayback=[];return WKWebView(frame:.zero,configuration:c)}()
 let dir=FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
 func scene(_ scene:UIScene,willConnectTo session:UISceneSession,options connectionOptions:UIScene.ConnectionOptions){
  let w=UIWindow(windowScene:scene as! UIWindowScene);window=w
  let v=UIViewController()
  w.rootViewController=v;w.makeKeyAndVisible()
  Task { @MainActor in
   let input=[
    ["국어","방과 후 열람실 이용 시간을 늘리자는 주장이 있다. 설문 응답자 80명 중 56명이 연장을 희망했다.","연장을 희망한 학생 수를 묻고 명 단위로 답하세요."],
    ["영어","The artist who painted this wall lives nearby.","who의 선행사를 물으세요. 답은 영어 명사구로 쓰세요."],
    ["수학","y = x² − 6x + 9","그래프와 x축의 서로 다른 교점 수를 물으세요."],
    ["과학","물체가 12초 동안 총 60 m를 이동했다.","평균 속력을 물으세요. 단위는 m/s입니다."],
    ["통합사회","가상 지역 누리의 인구는 120000명, 면적은 60 km²이다.","인구 밀도를 물으세요. 단위는 명/km²입니다."],
    ["한국사","우리역사넷 연표의 두 사건은 1876년 강화도 조약 체결, 1884년 갑신정변이다.","먼저 일어난 사건을 물으세요."]
   ]
   var rows=[[String:String]]()
   for a in input {
    var r=["subject":a[0],"material":a[1],"task":a[2]]
    do {
     let prompt="교과서 연습문제 한 개를 만드세요. 과목 "+a[0]+". 자료: "+a[1]+" 지시: "+a[2]+" 자료는 화면에 별도 표시됩니다. 선지는 문장 아래 별도 표시합니다. 제공된 자료만 사용하세요."
     let d=try await LanguageModelSession().respond(to:prompt,generating:Draft.self).content
     r["question"]=d.question;r["answer"]=d.answer;r["alternative"]=d.alternative;r["reason"]=d.reason
    }catch{r["error"]=String(describing:error)}
    rows.append(r)
    let encoder=JSONEncoder();encoder.outputFormatting=[.prettyPrinted,.sortedKeys]
    try? encoder.encode(rows).write(to:dir.appendingPathComponent("drafts.json"),options:.atomic)
   }
  }
 }
}
