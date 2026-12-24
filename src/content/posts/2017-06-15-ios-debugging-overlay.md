---
title: "iOS 系统自带悬浮窗口调试工具使用"
pubDatetime: 2017-06-15T12:00:00+08:00
description: "通过 UIDebuggingInformationOverlay 两行代码在 App 中开启 iOS 系统自带的悬浮调试窗口。"
tags:
  - ios
  - swift
  - debug
---

在 `AppDelegate` 的 `didFinishLaunchingWithOptions` 方法中加入两行代码即可。

```swift
let overlayClass = NSClassFromString("UIDebuggingInformationOverlay") as? UIWindow.Type
_ = overlayClass?.perform(NSSelectorFromString("prepareDebuggingOverlay"))
```

运行程序后，两根手指点击状态栏即可调起调试的悬浮层。

### 效果如下

![iOS 悬浮窗口调试效果](/images/debug@2x.png)

### 附：

- [使用苹果私有调试器隐藏百度地图logo](http://www.jianshu.com/p/fd666c385261)
- [震惊！iOS 系统居然自带悬浮窗口调试工具 —— Jinkey 原创](https://juejin.im/post/59291f1c44d9040064213c0f)
