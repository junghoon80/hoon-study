import UIKit
import FoundationModels
import WebKit
@Generable struct QuizDraft {
 @Guide(description:"Korean self-contained new question with necessary data") var question:String
 @Guide(description:"Correct answer") var answer:String
 @Guide(description:"One definitely wrong choice") var distractor:String
 @Guide(description:"Short Korean justification") var reason:String
}
@MainActor final class Deadline {
 var continuation:CheckedContinuation<QuizDraft,Error>?
 func run(_ prompt:String) async throws ->QuizDraft {
  try await withCheckedThrowingContinuation { c in
   continuation=c
   let task=Task { @MainActor in
    do {
     let d=try await LanguageModelSession(model:SystemLanguageModel.default).respond(to:prompt,generating:QuizDraft.self,options:GenerationOptions(maximumResponseTokens:300)).content
     continuation?.resume(returning:d)
    }catch{continuation?.resume(throwing:error)}
    continuation=nil
   }
   Task { @MainActor in
    try? await Task.sleep(for:.seconds(25))
    if let c=continuation {
     continuation=nil
     c.resume(throwing:URLError(.timedOut))
     task.cancel()
    }
   }
  }
 }
}
struct CrossTask:Decodable { let id,subject,question:String; let answer:String? }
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
  let lessons=[
   ["국어","100030067877","20250000010","논증","주장,근거,논증,설득,글쓰기,반론,논리,논제"],
   ["영어","100030044643","20230000704","관계대명사","관계대명사,선행사,주격,목적격,소유격,who,which,that,whose"],
   ["수학","100030066936","20240000994","이차함수","이차,교점,그래프,좌표,실근,방정식,함수,판별식"],
   ["과학","100030044653","20230000737","속력","속력,속도,시간,위치,거리,변위,운동,m/s"],
   ["통합사회","000000212890","20180001134","인구","인구,분포,이동,증가,출생,사망,밀도,도시,고령"],
   ["한국사","000000260071","20190001008","강화도","강화도,조약,운요호,1876,개항,일본,조선,부산,항구"]
  ]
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
     for _ in 0..<22 {
      try await Task.sleep(for:.seconds(1))
      guard web.url?.host=="www.ebsi.co.kr",web.url?.absoluteString.contains(l[1])==true else {continue}
      let js = #"""
      (()=>{if(!document.body)return '';const s=document.body.innerText.split(/\n/).map(x=>x.trim());
      const v=document.querySelector('video');if(!v)return '';
      const b=Array.from(document.querySelectorAll('button,a')).find(b=>b.innerText?.trim()==='비로그인 수강하기'&&b.getClientRects().length);b?.click();
      return s.find(t=>t.includes(' - ')&&t.length<180&&!t.startsWith('['+'00:'))||''})()
      """#
      title=(try? await web.evaluateJavaScript(js)) as? String ?? ""
      if !title.isEmpty {break}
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
      try await Task.sleep(for:.seconds(1))
     }
     guard pos.count==7 else {save("NO_PLAYBACK");continue}
     save("START \(pos)")
     var tags=Set<String>()
     for second in [45,105] {
      if Double(second)>pos[1]-10 {continue}
      _=try await media("v.currentTime=\(second)")
      try await Task.sleep(for:.seconds(3))
      let a=try await media()
      try await Task.sleep(for:.seconds(2))
      let b=try await media()
      guard a.count==7,b.count==7,b[0]>a[0],b[2]==0 else {save("STALL");continue}
      let cfg=WKSnapshotConfiguration()
      cfg.rect=CGRect(x:b[3],y:b[4],width:b[5],height:b[6]).intersection(web.bounds).insetBy(dx:10,dy:45)
      guard !cfg.rect.isEmpty,let image=try await web.takeSnapshot(configuration:cfg).cgImage else{continue}
      let raw=try recognize(image)
      let hits=l[4].components(separatedBy:",").filter{raw.localizedCaseInsensitiveContains($0)}
      tags.formUnion(hits)
      save("FRAME \(a[0]) \(b[0]) chars \(raw.count) tags "+hits.joined(separator:","))
     }
     let model=SystemLanguageModel.default
     guard model.isAvailable else{save("MODEL_OFF");continue}
     if args.contains("cross") || args.contains("quality") {
      let url=Bundle.main.url(forResource:"tasks",withExtension:"json")!
      let tasks=try JSONDecoder().decode([CrossTask].self,from:Data(contentsOf:url))
      for item in tasks where item.subject==l[0] && !args.contains("skip-"+item.id) {
       do {
        let prompt="강의 \(title), 화면 단서 \(tags.sorted()). 관련 연습문제를 완성하세요. 발문은 다음 문장을 그대로 사용하고 정답과 확실히 틀린 오답 하나씩을 직접 만들어 짧은 해설을 쓰세요. 답에는 설명을 넣지 마세요. 발문: \(item.question)"
        let draft=try await Deadline().run(prompt)
        save("ITEM "+item.id+" "+String(decoding:try JSONEncoder().encode([draft.question,draft.answer,draft.distractor,draft.reason]),as:UTF8.self))
       }catch{save("FAIL "+item.id+" "+String(describing:error))}
       if let key=item.answer {
        do {
         let prompt="강의 \(title) · 화면 단서 \(tags.sorted()). 다음 발문을 그대로 사용하세요. 정답은 \(key)로 검산됐습니다. 정답에 단위가 있으면 오답도 같은 단위로 작성하세요. 틀리기 쉬운 오답 하나와 정답의 구체적인 계산식 또는 문법·자료 근거를 포함한 해설을 만드세요. 발문: \(item.question)"
         let d=try await Deadline().run(prompt)
         save("GUIDED "+item.id+" "+String(decoding:try JSONEncoder().encode([d.question,d.answer,d.distractor,d.reason]),as:UTF8.self))
        }catch{save("GUIDED_FAIL "+item.id+" "+String(describing:error))}
       }
      }
      continue
     }
     for style in ["기본 개념","새 사례 적용"] {
      let prompt="고등학생용 \(l[0]) \(style) 2지선다 문제 하나를 창작하세요. 단원: \(title). 영상에서 감지된 낱말: \(tags.sorted().joined(separator:",")). 단어만으로 원문을 추측하지 마세요. 문제에 필요한 조건과 자료를 모두 넣으세요. 정답 한 개, 확실히 틀린 오답 한 개, 이유를 한국어로 간결하게 쓰세요. 영어 과목은 예문을 영어로 쓰세요."
      let result=try await LanguageModelSession(model:model).respond(to:prompt,generating:QuizDraft.self).content
      let line=[result.question,result.answer,result.distractor,result.reason]
      save("DRAFT "+String(decoding:try JSONEncoder().encode(line),as:UTF8.self))
     }
     save("END \(try await media())")
    }catch{save("ERROR \(error)")}
   }
   save("DONE")
  }
 }
}
