---
title: "Flutter：局部设置状态栏颜色"
pubDatetime: 2020-01-14T12:00:00+08:00
description: "记录在 Flutter 中使用 AppBar 或 AnnotatedRegion 局部设置页面状态栏样式的方法。"
tags:
  - flutter
---

如果有 AppBar：

```dart
Scaffold(
    appBar: AppBar(
      brightness: Brightness.light,
      title: Text(''),
    ),
)
```

如果利用 `CustomScrollView` 实现沉浸式状态栏：

```dart
AnnotatedRegion(
      value: SystemUiOverlayStyle.light,
          child: RefreshIndicator(
          onRefresh: _handleRefresh,
          child: CustomScrollView(
            slivers: <Widget>[
              SliverList(
                    delegate: SliverChildBuilderDelegate(_listItemBuilder,
                        childCount: currencys.length + 1),
                  )
            ],
          )),
    );
```
