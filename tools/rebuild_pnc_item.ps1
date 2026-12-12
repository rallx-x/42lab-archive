<#
pnc-item 로컬 폴더 다시 만들기 (2026-12-12)
지금 올라가 있는 https://pnc-item.pages.dev/ 의 그림을 목록(tools/pnc_item_list.json)대로 내려받아
대상 폴더에 같은 구조로 저장. 없는 파일(404)은 건너뛰고 missing.txt 에 적음.
사용:
  powershell -ExecutionPolicy Bypass -File rebuild_pnc_item.ps1 -Out "D:\pnc-ref\04_assets\pnc-item"
주의: pnc-item 은 wrangler 로 올릴 때 「통째로 바꾸기」라서, 이 폴더가 다 채워진 뒤에만 올릴 것.
#>
param([Parameter(Mandatory = $true)][string]$Out)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$list = Invoke-RestMethod 'https://raw.githubusercontent.com/rallx-x/42lab-archive/main/tools/pnc_item_list.json'
New-Item -ItemType Directory -Force -Path $Out | Out-Null
$ok = 0; $skip = 0; $miss = @()
foreach ($f in $list.files) {
  $dest = Join-Path $Out ($f.path -replace '/', '\')
  if (Test-Path -LiteralPath $dest) { $skip++; continue }
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  try { Invoke-WebRequest -Uri $f.url -OutFile $dest -UseBasicParsing; $ok++ }
  catch { $miss += $f.path; if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest } }
  if ((($ok + $skip) % 200) -eq 0) { Write-Host "$($ok + $skip) / $($list.files.Count)" }
}
$miss | Out-File (Join-Path $Out 'missing.txt') -Encoding utf8
Write-Host "끝: 받음 $ok · 이미 있음 $skip · 없음 $($miss.Count) (missing.txt)"
