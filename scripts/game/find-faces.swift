import Vision; import CoreImage; import Foundation
// an <outDir> img... : writes the subject cut-out and prints one JSON line per image (faces, normalised, top-left origin)
let ctx = CIContext(); let out = URL(fileURLWithPath: CommandLine.arguments[1])
for p in CommandLine.arguments.dropFirst(2) { autoreleasepool {
  let u = URL(fileURLWithPath: p), id = u.deletingPathExtension().lastPathComponent
  let h = VNImageRequestHandler(url: u); let m = VNGenerateForegroundInstanceMaskRequest(), f = VNDetectFaceRectanglesRequest()
  var faces: [[Double]] = [], n = 0
  do { try h.perform([m, f])
    faces = (f.results ?? []).map { let b = $0.boundingBox; return [b.minX, 1 - b.maxY, b.width, b.height].map { Double($0) } }
    if let o = m.results?.first { n = o.allInstances.count
      let b = try o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: false)
      try ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: b), to: out.appendingPathComponent(id + ".png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!) }
  } catch { FileHandle.standardError.write("err \(id) \(error)\n".data(using: .utf8)!) }
  let j = try! JSONSerialization.data(withJSONObject: ["id": id, "n": n, "faces": faces]); print(String(data: j, encoding: .utf8)!) } }
