---
title: "Swift 3.0 验证码倒计时"
pubDatetime: 2017-03-21T12:00:00+08:00
description: "通过扩展 UIButton 并结合 DispatchSourceTimer 实现 Swift 3.0 验证码发送倒计时按钮。"
tags:
  - ios
  - swift
---

UIButton 的扩展

```swift
extension UIButton {
    func timeDown(time: Int) -> Void {
        var timeout = time // 倒计时时间
        let _timer = DispatchSource.makeTimerSource(queue: .main)
        _timer.scheduleRepeating(deadline: .now(), interval: 1) // 每秒执行
        _timer.setEventHandler {
            if timeout <= 0 { // 倒计时结束，关闭
                _timer.cancel()
                DispatchQueue.main.async {
                    // 设置界面的按钮显示 根据自己需求设置
                    self.setTitle("重新获取验证码", for: .normal)
                    self.isUserInteractionEnabled = true
                }
            } else {
                let seconds = timeout % 60
                DispatchQueue.main.async {
                    // 设置界面的按钮显示 根据自己需求设置
                    self.setTitle("\(seconds.toString)秒后重新发送", for: .normal)
                    self.isUserInteractionEnabled = false
                }
                timeout -= 1
            }
        }
        _timer.resume()
    }
}
```
