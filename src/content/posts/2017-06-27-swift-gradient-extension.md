---
title: "一句话实现渐变"
pubDatetime: 2017-06-27T12:00:00+08:00
description: "使用 Swift 枚举与 UIView 扩展封装 CAGradientLayer，一行代码为视图添加任意方向的渐变色。"
tags:
  - ios
  - swift
---

闲话少说，直接上代码。

```swift
enum GradientDirections: Int {
    case Right
    case Left
    case Bottom
    case Top
    case TopLeftToBottomRight
    case TopRightToBottomLeft
    case BottomLeftToTopRight
    case BottomRightToTopLeft
}
```

首先，我们创建一个枚举，从字面意思就能看出，这是一个渐变方向的枚举，向右、向左…左上角到右下角等等。

我们知道，渐变其实就是创建一个 `CAGradientLayer`，对其进行操作，其中的关键点就是设置 `colors` 和 `startPoint`、`endPoint`。`colors` 是一个颜色数组，这没什么好解释的。`startPoint`、`endPoint` 则对应的是渐变的起点和终点，这两个参数是以单位坐标系进行的定义，所以左上角坐标是 `{0, 0}`，右下角坐标是 `{1, 1}`。那么，在上述的枚举中还需要加入这两个点的属性，方便我们控制。

```swift
extension GradientDirections {
    var startPoint: CGPoint {
        switch self {
        case .Right:
            return CGPoint(x: 0.0, y: 0.5)
        case .Left:
            return CGPoint(x: 1.0, y: 0.5)
        case .Bottom:
            return CGPoint(x: 0.5, y: 0.0)
        case .Top:
            return CGPoint(x: 0.5, y: 1.0)
        case .TopLeftToBottomRight:
            return CGPoint(x: 0.0, y: 0.0)
        case .TopRightToBottomLeft:
            return CGPoint(x: 1.0, y: 0.0)
        case .BottomLeftToTopRight:
            return CGPoint(x: 0.0, y: 1.0)
        case .BottomRightToTopLeft:
            return CGPoint(x: 1.0, y: 1.0)
        }
    }
    var endPoint: CGPoint {
        switch self {
        case .Right:
            return CGPoint(x: 1.0, y: 0.5)
        case .Left:
            return CGPoint(x: 0.0, y: 0.5)
        case .Bottom:
            return CGPoint(x: 0.5, y: 1.0)
        case .Top:
            return CGPoint(x: 0.5, y: 0.0)
        case .TopLeftToBottomRight:
            return CGPoint(x: 1.0, y: 1.0)
        case .TopRightToBottomLeft:
            return CGPoint(x: 0.0, y: 1.0)
        case .BottomLeftToTopRight:
            return CGPoint(x: 1.0, y: 0.0)
        case .BottomRightToTopLeft:
            return CGPoint(x: 0.0, y: 0.0)
        }
    }
}
```

最后一步就是给 View（layer）再来个扩展了。

```swift
extension UIView {
    func createGradientLayer(direction d: GradientDirections) {
        let gradientLayer = CAGradientLayer()
        gradientLayer.frame = self.bounds
        gradientLayer.colors = [GradientColor1.cgColor, GradientColor2.cgColor]
        gradientLayer.startPoint = d.startPoint
        gradientLayer.endPoint = d.endPoint
        self.layer.addSublayer(gradientLayer)
    }
}
```

这里我只给方法里传了一个控制方向的值，因为一般一个应用中色调是统一的，有需求的话自己也可以修改。

好了，快给自己心爱的 View 添加渐变色吧。

```swift
view.createGradientLayer(direction: .Bottom)
```

END。
