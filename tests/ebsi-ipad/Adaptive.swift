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
  panel.isHidden=true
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
       if(!document.body) return [];const lines=document.body.innerText.split(/\n/).map(t=>t.trim());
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
    _ = try? await web.evaluateJavaScript("""
    document.querySelectorAll('a,button').forEach(b=>{if(b.innerText?.trim()==='비로그인 수강하기'&&b.getClientRects().length)b.click()})
    """)
    record("local "+(try await localBoard()))
    var frames=[String]()
    let signals=["좌표","합","그래프","서로 다른","2f","3g"]
    for point in [24,27,30,33,36,40,44,48] {
     for _ in 0..<45 {
      if (try await position()).first ?? 0 >= Double(point){break}
      try await Task.sleep(for:.seconds(1))
     }
     let text=try await visibleBoard(web)
     if signals.prefix(4).allSatisfy({text.contains($0)}){frames.append(text)}
     record("screen \(try await position()) "+"type signals "+signals.filter{text.contains($0)}.joined(separator:","))
     if frames.count==2 {break}
    }
    panel.isHidden=false
    let hard=info[0].contains("고난도") || info[0].contains("1등급")
    let similar=frames.count==2
    record("hard \(hard) boardType \(similar) original HOLD")
    let clock=Date()
    var sets=[String:[Item]]()
    let encoder=JSONEncoder()
    encoder.outputFormatting=[.sortedKeys,.prettyPrinted]
    for score in [40,90] {
     var set=[Item](),seen=Set<String>()
     let plan=mix(score,hard)
     record("profile \(score) plan \(plan) normal \(mix(score,false))")
     for size in [15,30] {
      let started=Date()
      let pos=try await position()
      panel.text=head+"가상 정답률 \(score)% · \(size)문항 준비 중"
      for attempt in 1...5 {
       let prompt="""
       고1 \(unit) \(hard ? "심화" : "기본") 강의. 정답률 \(score)%의 학생에게 적합한 이차함수 문제의 조건을 생성하세요. 꼭짓점 위치와 높이를 정할 0~303 범위의 서로 다른 정수 20개를 반환하세요. \(score<60 ? "작은 변화량" : "큰 변화량") 위주로 골고루 섞으세요. 묶음 \(size), 시도 \(attempt).
       """
       let raw=try await LanguageModelSession(model:model).respond(to:prompt,generating:Seeds.self).content.codes
       let pool=raw.enumerated().map{offset,seed in
        let code=Int(seed.magnitude%304)
        let h=(code/16+attempt-1+offset+set.count)%19-9
        return (h,1+code%(score<60 ? 7 : 16))
       }
       record("seeds \(raw)")
       record("AI \(score) \(size) \(attempt) \(pool)")
       for (h,v) in pool {
        let i=set.count,level=plan[i%15]
        let q=similar && i%15==14 ? related(abs(h)+1,v) : make(level,h,v,i)
        if seen.insert(q.prompt).inserted{set.append(q)}
        if set.count==size{break}
       }
       if set.count==size{break}
      }
      guard set.count==size else {record("NO_VALID_SET \(set.count)");return}
      let generated=try await position()
      record("generated \(score) \(size) \(pos) \(generated)")
      let batch=Array(set.suffix(15))
      for j in stride(from:0,to:15,by:5) {
       let lines=batch[j..<j+5].enumerated().map{"\($0.offset+1). \($0.element.prompt)"}.joined(separator:"\n")
       let check="고1 \(unit) 문제 검토자입니다. 아래 5개 문항을 각각 읽고 조건 누락과 모호한 표현을 확인하세요. 계산은 별도 검산합니다. 순서대로 명확하면 true, 모호하면 false를 반환하세요.\n"+lines
       let review=try await LanguageModelSession(model:model).respond(to:check,generating:Review.self).content.clear
       record("review \(score) \(size) \(j) \(review)")
      }
      let now=try await position()
      record("finished \(score) \(size) \(now) seconds \(Date().timeIntervalSince(started))")
      sets["\(score)-\(size)"]=set
      try encoder.encode(sets).write(to:dir.appendingPathComponent("sets.json"))
      panel.text=head+"강의 난이도 추정 · "+(hard ? "심화" : "기본")+"\n가상 정답률 \(score)% · \(size)문항\n\n판서 원문 · 확인 필요\n\n"+set.suffix(3).map{$0.prompt}.joined(separator:"\n\n")
      try await Task.sleep(for:.milliseconds(400))
      let snap=UIGraphicsImageRenderer(bounds:panel.bounds).image{_ in panel.drawHierarchy(in:panel.bounds,afterScreenUpdates:true)}
      try snap.pngData()?.write(to:dir.appendingPathComponent("panel-\(score)-\(size).png"))
     }
    }
    record("duration \(Date().timeIntervalSince(clock))")
    record("DONE")
   }catch{record("ERROR \(error)")}
  }
 }
}
