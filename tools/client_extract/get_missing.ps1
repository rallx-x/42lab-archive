<#
pick_from_png.py 가 못 찾은 그림(missing.txt)을 지금 사이트(pnc-item.pages.dev)에서 그대로 내려받기 (2026-12-17)
 — 손으로 만든 그림(스킬 판 · 계급 아이콘 · 무장각인 fx 등)은 게임 파일에 그 이름으로 없어서 지금 올라가 있는 걸 씀
사용:
  powershell -ExecutionPolicy Bypass -File get_missing.ps1 -Out "D:\pnc-ref\06_site\pnc-item"
#>
param([Parameter(Mandatory = $true)][string]$Out, [string]$Base = 'https://pnc-item.pages.dev/')
$list = Join-Path $Out 'missing.txt'
$ok = 0; $bad = @()
foreach ($line in Get-Content -LiteralPath $list -Encoding UTF8) {
  $p = ($line -split '  #')[0].Trim()
  if (-not $p) { continue }
  $dest = Join-Path $Out ($p -replace '/', '\')
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  try { Invoke-WebRequest -Uri ($Base + $p) -OutFile $dest -UseBasicParsing; $ok++ } catch { $bad += $p }
}
"받음 $ok · 실패 $($bad.Count)"
$bad | Out-File (Join-Path $Out 'missing_failed.txt') -Encoding utf8
