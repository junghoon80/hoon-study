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
  let panel=UITextView()
  panel.backgroundColor = .secondarySystemBackground
  panel.isEditable=false
  panel.textContainerInset=UIEdgeInsets(top:38,left:15,bottom:20,right:15)
  panel.font = .systemFont(ofSize:18,weight:.medium)
  panel.text="H:Study  /  공개 강의 테스트\n\n강의 정보를 확인하고 있어요."
  let row=UIStackView(arrangedSubviews:[web,panel])
  panel.widthAnchor.constraint(equalTo:row.widthAnchor,multiplier:0.31).isActive=true
  v.view=row;w.rootViewController=v;w.makeKeyAndVisible()
  web.navigationDelegate=self
  let link="https://www.ebsi.co.kr/ebs/lms/player/retrieveLmsPlayerHtml5.ebs?lecGbn=V500&lessonId=LS100030066936&sbjtId=S20240000994&sbjtapplyId="
  web.load(URLRequest(url:URL(string:link)!))
  Task { @MainActor in
   var log=[String]()
   func record(_ line:String){
    log.append(line)
    try? log.joined(separator:"\n").write(to:dir.appendingPathComponent("result.txt"),atomically:true,encoding:.utf8)
   }
   do {
    var info=[String]()
    for _ in 0..<25 {
     try await Task.sleep(for:.seconds(1))
     guard web.url?.host=="www.ebsi.co.kr" else {continue}
     let js = #"""
     (()=>{
       const lines=document.body.innerText.split(/\n/).map(t=>t.trim());
       const title=lines.find(t=>/수학.*[-–]\s*\d+강\s+/.test(t));
       const unit=title?.match(/\d+강\s+([^-–]+)/)?.[1]?.trim();
       const chapterCount=lines.filter(t=>/^\[\d{2}:\d{2}\]/.test(t)).length;
       return title&&unit?[title,unit,String(chapterCount)]:[];
     })()
     """#
     info=try await web.evaluateJavaScript(js) as? [String] ?? []
     if info.count==3 && info[2] != "0" {break}
    }
    guard info.count==3 else {record("NO_TITLE");return}
    let unit=info[1]
    record(info.joined(separator:" | "))
    let head="H:Study  /  단원 연습\n\n"+info[0]+"\n\n단원 추정 · "+unit+"\n목차 "+info[2]+"개\n\n"
    panel.text=head+"기기에서 연습 문제를 만들고 있어요."
    guard unit.count<55,unit.range(of:"^[가-힣0-9 ]+$",options:.regularExpression) != nil else {record("CHECK_UNIT");return}
    let media = #"""
    (()=>{let v=Array.from(document.querySelectorAll('video')).find(v=>v.clientWidth>0&&v.duration>60);return v?[v.currentTime,v.duration,v.paused?1:0]:[]})()
    """#
    @MainActor func position() async throws -> [Double] {
     guard web.url?.host=="www.ebsi.co.kr" else {return []}
     return try await web.evaluateJavaScript(media) as? [Double] ?? []
    }
    var start=[Double]()
    for _ in 0..<15 {
     start=try await position()
     if start.count==3 && start[0]>0 && start[2]==0 {break}
     try await Task.sleep(for:.seconds(1))
    }
    record("before \(start)")
    guard start.count==3,start[0]>0,start[2]==0 else {record("NO_PLAYBACK");return}
    let model=SystemLanguageModel.default
    record("model \(model.availability)")
    guard model.isAvailable else {return}
    let session=LanguageModelSession(model:model)
    guard unit.contains("이차함수") && unit.contains("이차방정식") else {record("CHECK_UNIT");return}
    let prompt="""
    고1 수학 단원 ‘\(unit)’에서 포물선과 x축의 교점을 묻는 연습문제 10개의 조건을 만들어 주세요.
    y=x²+bx+c 식에 들어갈 서로 다른 정수 쌍 b,c를 제안해 주세요. 양수와 음수를 섞어 주세요.
    -10부터 10 사이로 제한하고, 각 행에는 b,c만 쉼표로 구분해서 쓰세요. 번호나 설명은 빼세요.
    """
    let clock=Date()
    let output=try await session.respond(to:prompt).content
    record("candidates\n"+output)
    var questions=[String](), seen=Set<String>()
    for line in output.split(whereSeparator: \.isNewline) {
     let fields=line.replacingOccurrences(of:"−",with:"-").split(separator:",").map{$0.trimmingCharacters(in:.whitespaces)}
     guard fields.count==2,let b=Int(fields[0]),let c=Int(fields[1]),
           (-10...10).contains(b),(-10...10).contains(c),seen.insert("\(b),\(c)").inserted else {continue}
     let d=b*b-4*c
     let count=d>0 ? 2 : (d==0 ? 1 : 0)
     func term(_ n:Int,_ variable:String)->String{
      if n==0{return ""}
      let magnitude=abs(n)==1 && !variable.isEmpty ? "" : String(abs(n))
      return (n<0 ? " − " : " + ")+magnitude+variable
     }
     let formula="y = x²"+term(b,"x")+term(c,"")
     questions.append("\(questions.count+1). "+formula)
     record("verified \(b) \(c) \(d) \(count)")
     if questions.count==5 {break}
    }
    guard questions.count==5 else {record("NO_VALID_SET");return}
    let end=try await position()
    record("elapsed \(Date().timeIntervalSince(clock))\nafter \(end)\n"+questions.joined(separator:"\n"))
    panel.text=head+"AI 추가 연습  ·  5문항 준비 완료\n\n각 그래프는 x축과 몇 점에서 만날까요?\n\n"+questions.joined(separator:"\n\n")+"\n\n단원 기반으로 만든 새 문제예요."
    try await Task.sleep(for:.seconds(2))
    record("later \(try await position())")
    let snap=UIGraphicsImageRenderer(bounds:panel.bounds).image{ _ in panel.drawHierarchy(in:panel.bounds,afterScreenUpdates:true) }
    try snap.pngData()?.write(to:dir.appendingPathComponent("panel.png"))
    record("DONE")
   }catch{record("ERROR \(error)")}
  }
 }
}
