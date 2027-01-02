import UIKit
import FoundationModels
import WebKit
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
   var results=[String]()
   func record(_ line:String){
    results.append(line)
    try? results.joined(separator:"\n").write(to:dir.appendingPathComponent("blind.txt"),atomically:true,encoding:.utf8)
   }
   struct Pack:Decodable{let name:String,material:String,tasks:[String]}
   do {
    let packs=try JSONDecoder().decode([Pack].self,from:Data(contentsOf:Bundle.main.url(forResource:"blind",withExtension:"json")!))
    for p in packs.dropFirst(Int(ProcessInfo.processInfo.arguments.last ?? "") ?? 0) {
     record("SUBJECT "+p.name)
     do {
     let list=p.tasks.enumerated().map{"\($0.offset+1). \($0.element)"}.joined(separator:"\n")
     let prompt="고등학교 \(p.name) 문제를 푸세요. 참고 자료: \(p.material)\n문제:\n\(list)\n선택형은 선택지 원문, 수치형은 숫자로만, 한 줄에 한 문제씩 순서대로 답을 쓰세요. 해설을 쓰지 마세요."
     let output=try await LanguageModelSession().respond(to:prompt).content
     record(output)
     let variant="다음 자료에서 근거를 찾을 수 있는 새 단답형 문제 1개와 정답을 한국어로 한 줄씩 쓰세요. 제시되지 않은 영상이나 강사 언급 금지. 자료: "+(p.material.isEmpty ? p.tasks[0] : p.material)
     record("NEW "+(try await LanguageModelSession().respond(to:variant).content))
     }catch{record("SKIP \(error)")}
    }
    record("DONE")
   }catch{record("ERROR \(error)")}
  }
 }
}
