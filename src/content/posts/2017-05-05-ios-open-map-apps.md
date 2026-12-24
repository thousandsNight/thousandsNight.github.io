---
title: "跳转到手机地图应用"
pubDatetime: 2017-05-05T12:00:00+08:00
description: "在 iOS UIWebView 中通过 JSContext 暴露原生方法，实现检测并跳转系统自带地图、高德地图和百度地图导航。"
tags:
  - ios
  - objective-c
---

### 需求：在 UIWebView 中写几个跳转到各个地图的方法，供 web 端调用

首先涉及到 UIWebView 与 js 的交互，这里选择写几个本地方法，供 js 调用。

获取 js 上下文，利用 JSContext 这个类：

```objc
@property (nonatomic, strong) JSContext *jsContext;
```

```objc
self.jsContext = [self.webView valueForKeyPath:@"documentView.webView.mainFrame.javaScriptContext"];
```

### 一般情况下，选择的是本机地图、高德地图或者百度地图，所以先写一个方法返回手机上安装的地图。

```objc
self.jsContext[@"checkMaps"] = ^() {
        NSMutableArray *maps = [NSMutableArray arrayWithObject:@"本机地图"];
        UIApplication *app = [UIApplication sharedApplication];
        if ([app canOpenURL:[NSURL URLWithString:@"iosamap://"]]) {
            [maps addObject:@"高德地图"];
        }
        if ([app canOpenURL:[NSURL URLWithString:@"baidumap://"]]) {
            [maps addObject:@"百度地图"];
        }
        return maps;
    };
```

js 那边调用的话就是 `var ret = checkMaps()`

因为是 js 端返回的是两个地点的经纬度坐标，所以约定好传给客户端的数据大致是这样的

```js
var origin = '{"address":"小寨","lat":34.229087,"lon":108.953241}'; //从哪
var dest = '{"address":"吉祥大厦","lat":34.229684,"lon":108.93797}'; //到哪
```

还得写一个 json 字符串转字典的方法

```objc
- (NSDictionary *)dictionaryWithJsonString:(NSString *)jsonString {

    if (jsonString == nil) {

        return nil;

    }

    NSData *jsonData = [jsonString dataUsingEncoding:NSUTF8StringEncoding];

    NSError *err;

    NSDictionary *dic = [NSJSONSerialization JSONObjectWithData:jsonData options:NSJSONReadingMutableContainers error:&err];

    if(err) {

        NSLog(@"json解析失败：%@",err);

        return nil;

    }

    return dic;

}
```

### 使用自带的地图应用

```objc
self.jsContext[@"navByLocalMap"] = ^(id dict1,id dict2) {
        NSDictionary *dic1 = [weakself dictionaryWithJsonString:dict1];
        NSDictionary *dic2 = [weakself dictionaryWithJsonString:dict2];
        if (!dic1 || !dic2) {
            return @"数据错误";
        }
        MKPlacemark *mkplacemark1 = [[MKPlacemark alloc] initWithCoordinate:CLLocationCoordinate2DMake([[dic1 valueForKey:@"lat"] doubleValue], [[dic1 valueForKey:@"lon"] doubleValue])];
        MKMapItem *mapitem1 = [[MKMapItem alloc] initWithPlacemark:mkplacemark1];
        MKPlacemark *mkplacemark2 = [[MKPlacemark alloc] initWithCoordinate:CLLocationCoordinate2DMake([[dic2 valueForKey:@"lat"] doubleValue], [[dic2 valueForKey:@"lon"] doubleValue])];
        MKMapItem *mapitem2 = [[MKMapItem alloc] initWithPlacemark:mkplacemark2];
        NSDictionary *options=@{MKLaunchOptionsMapTypeKey:@(MKMapTypeStandard),MKLaunchOptionsDirectionsModeKey:MKLaunchOptionsDirectionsModeDriving};
        [MKMapItem openMapsWithItems:@[mapitem1,mapitem2] launchOptions:options];
        return @"导航成功";
    };
```

这里涉及到的 options 做一下简单说明：

![MKMapItem launchOptions 说明](/images/QQ20170505-103922@2x.png)

js 端调用

```js
var origin = '{"address":"小寨","lat":34.229087,"lon":108.953241}'; //从哪
var dest = '{"address":"吉祥大厦","lat":34.229684,"lon":108.93797}'; //到哪
var ret = navByLocalMap(origin, dest); //打开地图
```

### 打开高德地图

```objc
self.jsContext[@"navByAMap"] = ^(id dict1,id dict2) {
        NSDictionary *dic1 = [weakself dictionaryWithJsonString:dict1];
        NSDictionary *dic2 = [weakself dictionaryWithJsonString:dict2];
        if (!dic1 || !dic2) {
            return @"数据错误";
        }
        UIApplication *app = [UIApplication sharedApplication];
        NSString *str = [NSString stringWithFormat:@"iosamap://path?sourceApplication=applicationName&sid=BGVIS1&slat=%@&slon=%@&sname=&did=BGVIS2&dlat=%@&dlon=%@&dname=&dev=0&t=0",[dic1 valueForKey:@"lat"],[dic1 valueForKey:@"lon"],[dic2 valueForKey:@"lat"],[dic2 valueForKey:@"lon"]];
        [app openURL:[NSURL URLWithString:str]];
        return @"导航成功";
    };
```

这边的路由具体参考高德地图官方指南

[高德路线规划](http://lbs.amap.com/api/amap-mobile/guide/ios/route)

js 端调用

```js
var origin = '{"address":"小寨","lat":34.229087,"lon":108.953241}'; //从哪
var dest = '{"address":"吉祥大厦","lat":34.229684,"lon":108.93797}'; //到哪
var ret = navByAMap(origin, dest); //打开地图
```

### 打开百度地图

```objc
self.jsContext[@"navByBaiduMap"] = ^(id dict1,id dict2) {
        NSDictionary *dic1 = [weakself dictionaryWithJsonString:dict1];
        NSDictionary *dic2 = [weakself dictionaryWithJsonString:dict2];
        if (!dic1 || !dic2) {
            return @"数据错误";
        }
        UIApplication *app = [UIApplication sharedApplication];
        NSString *str = [NSString stringWithFormat:@"baidumap://map/direction?origin=%@,%@&destination=%@,%@&mode=driving&src=webapp.navi.yourCompanyName.yourAppName",[dic1 valueForKey:@"lat"],[dic1 valueForKey:@"lon"],[dic2 valueForKey:@"lat"],[dic2 valueForKey:@"lon"]];
        [app openURL:[NSURL URLWithString:str]];
        return @"导航成功";
    };
```

同样的，这边的路由具体参考百度的官方指南

[百度地图路线规划](http://lbsyun.baidu.com/index.php?title=uri/api/ios)

js 端调用

```js
var origin = '{"address":"小寨","lat":34.229087,"lon":108.953241}'; //从哪
var dest = '{"address":"吉祥大厦","lat":34.229684,"lon":108.93797}'; //到哪
var ret = navByBaiduMap(origin, dest); //打开地图
```

### 注意

iOS 9 之后 `info.plist` 中需要加入白名单

```text
LSApplicationQueriesSchemes
```

分别添加百度和高德的路由 `baidumap`，`iosamap`
