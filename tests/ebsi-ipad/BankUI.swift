import UIKit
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
  let v=UIViewController();v.view=web;w.rootViewController=v;w.makeKeyAndVisible()
  web.scrollView.contentInsetAdjustmentBehavior = .never
  web.navigationDelegate=self
  let u=Bundle.main.url(forResource:"index",withExtension:"html")!
  web.loadFileURL(u,allowingReadAccessTo:u)
  (scene as? UIWindowScene)?.requestGeometryUpdate(.iOS(interfaceOrientations:.landscapeRight))
 }
 func webView(_ w:WKWebView,didFinish navigation:WKNavigation!){
  let code=try! String(contentsOf:Bundle.main.url(forResource:"steps",withExtension:"json")!,encoding:.utf8)
  let steps=try! JSONDecoder().decode([String].self,from:Data(code.utf8))
  Task { @MainActor in
   for (i,step) in steps.enumerated(){
    try? await Task.sleep(nanoseconds:230000000)
    do{
     let status=try await w.evaluateJavaScript(step)
     try? String(describing:status).write(to:dir.appendingPathComponent("step\(i).txt"),atomically:true,encoding:.utf8)
     try? await Task.sleep(nanoseconds:130000000)
     let img=try await w.takeSnapshot(configuration:nil)
     try img.pngData()?.write(to:dir.appendingPathComponent("step\(i).png"))
    }catch{try? String(describing:error).write(to:dir.appendingPathComponent("failure\(i).txt"),atomically:true,encoding:.utf8);break}
   }
  }
 }
}
