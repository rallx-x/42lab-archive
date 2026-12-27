<# 스토리 연출 재현용 그림 목록 (2026-12-27) — 42lab-res-art 에 올린 폴더에서 스탠딩 · 표정 · 배경 · CG 파일만 추림. 읽기만 함
결과: D:\pnc-ref\avg_list.txt (이 파일을 채팅에 올려 주세요)
#>
param([string]$Root="D:\pnc-ref\07_res\42lab-res-art",[string]$Out="D:\pnc-ref\avg_list.txt")
if(-not (Test-Path $Root)){Write-Host "폴더 없음: $Root (올릴 때 쓴 42lab-res-art 폴더 경로를 -Root 로 알려 주세요)" -ForegroundColor Yellow;exit}
$all=Get-ChildItem $Root -Recurse -File | ForEach-Object{$_.FullName.Substring($Root.Length+1).Replace('\','/')}
$pick=$all | Where-Object{ $_ -match '_avg' -or $_ -match '(?i)/face/' -or $_ -match '(?i)(^|/)(bg|cg|avg)[^/]*/' -or $_ -match '(?i)_bg\d' -or $_ -match '(?i)_cg\d' }
$pick | Set-Content -Encoding utf8 $Out
$dirs=$pick | ForEach-Object{ ($_ -split '/')[0..([Math]::Min(2,($_ -split '/').Count-2))] -join '/' } | Group-Object | Sort-Object Name
$dirs | ForEach-Object{ "{0,6}  {1}" -f $_.Count,$_.Name }
Write-Host "전체 $($all.Count)개 중 연출용 $($pick.Count)개 → $Out" -ForegroundColor Green
