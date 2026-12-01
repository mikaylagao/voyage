# 航向布里斯本 Voyage to Brisbane
從 Phonics 到 IELTS 文法的有聲闖關 App（PWA）。

## 本機預覽
任何靜態伺服器皆可，例如 `python3 -m http.server 8080` 後開 http://localhost:8080

## 部署
推到 GitHub 的 main 分支，Settings → Pages → Source 選 GitHub Actions，之後每次 push 自動部署。
網址：https://<帳號>.github.io/<repo>/

## 數學大冒險（`math/`）
國小二到六年級數學闖關 PWA，獨立於英文 App（自己的 manifest、service worker 與存檔）。
部署後網址：https://<帳號>.github.io/<repo>/math/ ，用手機開啟後「加入主畫面」即可安裝、離線遊玩。
