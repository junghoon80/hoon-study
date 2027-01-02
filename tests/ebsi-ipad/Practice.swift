import Foundation
import FoundationModels

struct Item: Codable {
 let level:Int, b:Int, c:Int, m:Int, answer:Int, prompt:String, hint:String, steps:[String]
 var source="단원 연습"
}
func term(_ n:Int,_ x:String="")->String {
 if n==0{return ""}
 return (n<0 ? " − " : " + ")+(abs(n)==1 && !x.isEmpty ? "" : String(abs(n)))+x
}
func make(_ level:Int,_ h:Int,_ v:Int,_ index:Int)->Item {
 let b = -2*h
 let j = level==2 ? (index%4+1)*(index%2==0 ? 1 : -1) : 0
 let c = level==0 ? h*h + [0,-1,1][index%3]*v : (h+j)*(h+j)+v
 let f="y = x²"+term(b,"x")+term(c)
 let k=c-(h+j)*(h+j)
 let line=j==0 ? "y = k" : "y = \(2*j)x + k"
 let question=level==0 ? f+"의 그래프와 x축의 교점은 몇 개인가요?" : f+"의 그래프가 직선 "+line+"와 한 점에서 만날 때 k를 구하세요."
 let answer=level==0 ? (k>0 ? 0 : k==0 ? 1 : 2) : k
 let hint=level==0 ? "함숫값을 0으로 놓고 판별식의 부호를 확인해요." : "두 식의 차를 완전제곱식으로 정리해요. 한 점에서 만나려면 어떤 조건이 필요할까요?"
 let steps=level==0 ? ["판별식은 (\(b))² − 4 × (\(c)) = \(-4*k)예요.","서로 다른 실근은 \(answer)개예요."] : ["두 식을 정리하면 (x − (\(h+j)))² + \(k) − k = 0이에요.","중근을 가지므로 k = \(k)예요."]
 return Item(level:level,b:b,c:c,m:2*j,answer:answer,prompt:question,hint:hint,steps:steps)
}
func mix(_ score:Int,_ hard:Bool)->[Int] {
 let counts=score<60 ? (hard ? [8,5,2] : [10,4,1]) : (hard ? [3,5,7] : [5,6,4])
 return counts.enumerated().flatMap{Array(repeating:$0.offset,count:$0.element)}
}
@Generable struct Seeds {
 @Guide(description:"20 distinct seed integers between 0 and 303", .count(20))
 var codes:[Int]
}
@Generable struct Review {
 @Guide(description:"One Boolean per question in order, true for clear unambiguous wording", .count(5))
 var clear:[Bool]
}
func related(_ h:Int,_ v:Int)->Item {
 // 2 f + 3 g = -(x² - 2hx + h² - v); v > 0 ensures two distinct roots.
 let c=h*h-v
 let f="x²"+term(-2*h+3,"x")+term(c+3)
 let g="−x²"+term(2*h-2,"x")+term(-c-2)
 return Item(level:2,b:-2*h,c:c,m:0,answer:2*h,prompt:"f(x) = "+f+", g(x) = "+g+"일 때 y = 2f(x) + 3g(x)의 그래프가 x축과 만나는 두 점의 x좌표 합을 구하세요.",hint:"두 함수를 합친 뒤 근과 계수의 관계를 이용해요.",steps:["양변을 정리하면 (x − \(h))² = \(v)예요.","두 근의 합은 \(2*h)예요."],source:"판서 유형 변형")
}
