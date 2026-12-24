---
title: "Xcode 8 以上由于插件问题崩溃解决方案"
pubDatetime: 2017-03-13T15:00:00+08:00
description: "解决 Xcode 8 及以上版本因第三方插件引起启动崩溃的终端修复命令。"
tags:
  - ios
  - xcode
---

终端中输入：

```bash
defaults delete com.apple.dt.Xcode DVTPlugInManagerNonApplePlugIns-Xcode-8.x(Xcode版本号)
```
