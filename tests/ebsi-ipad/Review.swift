import UIKit
import FoundationModels
import WebKit
@Generable struct Verdict {
 @Guide(description:"A only, B only, both correct, or neither",.anyOf(["A","B","both","neither"])) var verdict:String
 @Guide(description:"One short sentence in Korean giving the evidence") var evidence:String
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
   struct Test:Decodable { let id:String,material:String,question:String,choices:[String] }
   let tests=try! JSONDecoder().decode([Test].self,from:Data(contentsOf:Bundle.main.url(forResource:"questions",withExtension:"json")!))
   var results=[[String:String]]()
   for t in tests{
    var row=["id":t.id,"a":t.choices[0],"b":t.choices[1],"question":t.question,"material":t.material]
    do{
     let prompt="자료: \(t.material)\n질문: \(t.question)\nA: \(t.choices[0])\nB: \(t.choices[1])"
     let session=LanguageModelSession(instructions:"독립 시험 검토자입니다. 먼저 자료로 답을 계산하고, 보기 A와 B를 각각 판단하세요. 같은 뜻, 단위 환산, 다른 표기의 답도 인정하세요. 둘 다 맞으면 both, 둘 다 틀리면 neither입니다.")
     let v=try await session.respond(to:prompt,generating:Verdict.self).content
     row["verdict"]=v.verdict;row["evidence"]=v.evidence
    }catch{row["error"]=String(describing:error)}
    results.append(row)
    let encoder=JSONEncoder();encoder.outputFormatting=[.prettyPrinted,.sortedKeys]
    try? encoder.encode(results).write(to:dir.appendingPathComponent("assessment.json"),options:.atomic)
   }
  }
 }
}
