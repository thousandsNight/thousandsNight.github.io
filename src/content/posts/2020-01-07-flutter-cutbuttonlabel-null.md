---
title: "Flutter：The getter 'cutButtonLabel' was called on null"
pubDatetime: 2020-01-07T12:00:00+08:00
description: "解决 Flutter 在 iOS 端长按或双击文本时因缺少 Cupertino 本地化代理导致的 cutButtonLabel 报错。"
tags:
  - flutter
  - ios
---

iOS 端长按或者双击出现如上报错。

解决办法：

```dart
localizationsDelegates: [
  // ...
  GlobalCupertinoLocalizations.delegate,
  DefaultCupertinoLocalizations.delegate
],
```

报错分析：

主要原因是 Cupertino 缺少了对应的非英文版本的支持。
