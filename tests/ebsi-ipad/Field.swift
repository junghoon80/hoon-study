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
  let v=UIViewController()
  v.view=web;w.rootViewController=v;w.makeKeyAndVisible()
  let lessons=try! JSONDecoder().decode([[String]].self,from:Data(contentsOf:Bundle.main.url(forResource:"lessons",withExtension:"json")!))
  Task { @MainActor in
   var log=[String]()
   func save(_ line:String){
    log.append(line)
    try? log.joined(separator:"\n").write(to:dir.appendingPathComponent("subjects.txt"),atomically:true,encoding:.utf8)
   }
   let args=ProcessInfo.processInfo.arguments
   for l in lessons where !args.contains("only") || args.contains(l[0]) {
    let link="https://www.ebsi.co.kr/ebs/lms/player/retrieveLmsPlayerHtml5.ebs?lecGbn=V500&lessonId=LS"+l[1]+"&sbjtId=S"+l[2]+"&sbjtapplyId="
    save("LESSON "+l[0]+" "+link)
    web.load(URLRequest(url:URL(string:link)!))
    do{
     var title=""
     for _ in 0..<30 {
      try await Task.sleep(for:.milliseconds(500))
      guard web.url?.host=="www.ebsi.co.kr",web.url?.absoluteString.contains(l[1])==true else {continue}
      let js = #"""
      (()=>{if(!document.body)return '';const s=document.body.innerText.split(/\n/).map(x=>x.trim());
      const v=document.querySelector('video');if(!v)return '';
      const b=Array.from(document.querySelectorAll('button,a')).find(b=>b.innerText?.trim()==='비로그인 수강하기'&&b.getClientRects().length);b?.click();
      return s.find(t=>t.includes(' - ')&&t.length<180&&!t.startsWith('['+'00:'))||''})()
      """#
      title=(try? await web.evaluateJavaScript(js)) as? String ?? ""
      if title.contains(l[3]) {break}
     }
     save("TITLE "+title)
     guard title.contains(l[3]) else {save("CHECK_TITLE");continue}
     @MainActor func media(_ action:String="") async throws -> [Double] {
      guard web.url?.host=="www.ebsi.co.kr" else{return []}
      let js="(()=>{let v=Array.from(document.querySelectorAll('video')).find(v=>v.clientWidth>0&&v.duration>60);if(!v)return [];"+action+";let r=v.getBoundingClientRect();return [v.currentTime,v.duration,v.paused?1:0,r.x,r.y,r.width,r.height]})()"
      return try await web.evaluateJavaScript(js) as? [Double] ?? []
     }
     var pos=[Double]()
     for _ in 0..<15 {
      pos=try await media("v.muted=true;v.play().catch(()=>{})")
      if pos.count==7 && pos[0]>0 && pos[2]==0 {break}
      try await Task.sleep(for:.milliseconds(500))
     }
     guard pos.count==7 else {save("NO_PLAYBACK");continue}
     save("START \(pos)")
     for f in (args.contains("dense") ? (4...38).map{Double($0)/40.0} : [0.09,0.21,0.34,0.47,0.62,0.76,0.89]) {
      let second=Int(f*pos[1])
      _=try await media("v.currentTime=\(second);v.play().catch(()=>{})")
      for _ in 0..<15 {
       try await Task.sleep(for:.milliseconds(300))
       let a=try await media()
       if a.count==7 && a[0]>Double(second)+0.15 && a[0]<Double(second)+6 && a[2]==0 {
        let cfg=WKSnapshotConfiguration()
        cfg.rect=CGRect(x:a[3],y:a[4],width:a[5],height:a[6]).intersection(web.bounds)
        guard !cfg.rect.isEmpty,let image=try await web.takeSnapshot(configuration:cfg).cgImage else{break}
        let raw=try recognize(image)
        let b=try await media()
        if b.count==7 && b[0]>a[0]{
         let key=l[0]+"-"+String(second)
         save("FRAME "+key+" "+String(a[0])+" "+String(b[0])+" "+raw)
         if l[0].first=="2" {try? UIImage(cgImage:image).jpegData(compressionQuality:0.7)?.write(to:dir.appendingPathComponent(key+".jpg"))}
        }
        break
       }
      }
     }
    }catch{save("ERROR "+String(describing:error))}
   }
   save("DONE")
  }
 }
}
