---
title: "Go 环境配置"
pubDatetime: 2017-03-13T12:00:00+08:00
description: "记录 macOS 下在 bash 与 zsh 中配置 Go 语言 GOROOT、GOPATH 与 PATH 环境变量的方法。"
tags:
  - go
  - macos
---

bash 下：

`vim ~/.bash_profile`

zsh 下：

`open -e ~/.zshrc`

添加如下环境变量：

```bash
export GOROOT=/usr/local/go

export GOPATH=$HOME/go_workspace(自定义工程路径)

export PATH=$PATH:$GOROOT/bin

export PATH=$PATH:$GOPATH/bin
```

立即执行 `source .bash_profile`（bash 下）
