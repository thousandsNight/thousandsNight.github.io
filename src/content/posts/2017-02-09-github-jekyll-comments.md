---
title: "GitHub + Jekyll 添加评论支持"
pubDatetime: 2017-02-09T12:00:00+08:00
description: "以 IntenseDebate 为例，介绍如何在 Jekyll 博客中配置并引入评论框。"
tags:
  - jekyll
  - blog
---

以 [IntenseDebate](https://intensedebate.com/) 为例，先去 [IntenseDebate](https://intensedebate.com/) 注册一个账号。

1. 在 Jekyll 站点的 `_includes` 目录下创建 `intensedebate-comments.html` 文件，文件内容如下。

![IntenseDebate 评论代码配置](/images/QQ20170209-162604@2x.png)

2. 在站点配置文件（`_config.yml`）中添加评论配置参数，方便灵活地 enable/disable 评论功能。

`intensedebate_comments: true`

3. 在 `post.html` 文件末尾后面添加代码引用 `intensedebate-comments.html` 来显示评论框。

![post.html 引入评论模板](/images/QQ20170209-162436@2x.png)

OK，快去评论一个吧！
