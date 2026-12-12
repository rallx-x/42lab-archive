<#
Cloudflare 그림 · 소리 저장소 통째로 내려받기 (2026-12-12)
42LAB 이 쓰는 저장소(pnc-item · 42lab-illust · 42lab-voice · 42lab-bgm)를 tools/cdn_manifest.json 목록대로 받아
  <Out>\<저장소 이름>\…  에 같은 구조로 저장. 이미 있는 파일은 건너뜀 (중간에 끊겨도 다시 돌리면 이어서 받음).
  없는 파일(404)은 <Out>\<저장소>\missing.txt 에 적음 → 그것만 클라이언트에서 다시 뽑으면 됨.
사용 (전부):        powershell -ExecutionPolicy Bypass -File cdn_backup.ps1 -Out "D:\pnc-ref\04_assets\cdn"
사용 (하나만):      ... -Only pnc-item
주의: 이 폴더를 Cloudflare 에 다시 올릴 때는 「통째로 바꾸기」 → 다 받아진 뒤에만 올릴 것.
#>
param([Parameter(Mandatory = $true)][string]$Out, [string]$Only = '')
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$m = Invoke-RestMethod 'https://raw.githubusercontent.com/rallx-x/42lab-archive/main/tools/cdn_manifest.json'
foreach ($proj in $m.files.PSObject.Properties.Name) {
  if ($Only -and $proj -ne $Only) { continue }
  $base = $m.bases.$proj; $dir = Join-Path $Out $proj
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $list = @($m.files.$proj)
  if ($proj -eq '42lab-bgm') {   # bgm.json 을 먼저 받고 그 안의 곡 파일 목록을 더함
    try { $bj = Invoke-RestMethod ($base + 'bgm.json'); $bj | ConvertTo-Json -Depth 20 | Out-File (Join-Path $dir 'bgm.json') -Encoding utf8
      foreach ($t in @($bj.tracks) + @($bj.list) + @($bj)) { foreach ($k in 'file','src','path') { if ($t.$k) { $list += [string]$t.$k } } } } catch { }
  }
  $ok = 0; $skip = 0; $miss = @(); $i = 0
  foreach ($p in ($list | Select-Object -Unique)) {
    $i++; $dest = Join-Path $dir ($p -replace '/', '\')
    if (Test-Path -LiteralPath $dest) { $skip++; continue }
    New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
    $url = $base + ((($p -split '/') | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/')
    try { Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing; $ok++ }
    catch { $miss += $p; if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest } }
    if ($i % 200 -eq 0) { Write-Host "$proj $i / $($list.Count)" }
  }
  $miss | Out-File (Join-Path $dir 'missing.txt') -Encoding utf8
  Write-Host "$proj 끝: 받음 $ok · 이미 있음 $skip · 없음 $($miss.Count)"
}
