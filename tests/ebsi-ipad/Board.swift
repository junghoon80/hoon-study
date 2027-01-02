import UIKit
import Vision
import WebKit
import AVFoundation

func recognize(_ frame:CGImage) throws -> String {
 let request=VNRecognizeTextRequest()
 request.recognitionLanguages=["ko-KR","en-US"]
 request.usesLanguageCorrection=false
 request.recognitionLevel = .accurate
 try VNImageRequestHandler(cgImage:frame).perform([request])
 return (request.results ?? []).compactMap{$0.topCandidates(1).first?.string}.joined(separator:" | ")
}
@MainActor func localBoard() async throws -> String {
 let url=Bundle.main.url(forResource:"math",withExtension:"mp4")!
 let generator=AVAssetImageGenerator(asset:AVURLAsset(url:url))
 let frame=try await generator.image(at:CMTime(seconds:34,preferredTimescale:600)).image
 return try recognize(frame)
}
@MainActor func visibleBoard(_ web:WKWebView) async throws -> String {
 let config=WKSnapshotConfiguration()
 config.rect=CGRect(x:0,y:web.bounds.height*0.08,width:web.bounds.width*0.88,height:web.bounds.height*0.68)
 let snap=try await web.takeSnapshot(configuration:config)
 guard let frame=snap.cgImage else {return ""}
 return try recognize(frame)
}
