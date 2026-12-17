<#
폴더 안에 뭐가 있는지 txt 로 적기 (2026-12-17) — 읽기만 함, 아무것도 지우거나 바꾸지 않음
결과는 D:\pnc-ref\_lists\ 에만 저장:
  <이름>_summary.txt  폴더별(깊이 -Depth 까지) 파일 수 · 크기 · 확장자 수
  <이름>_files.txt    파일 전체 목록 (크기 KB · 경로)
사용:
  powershell -ExecutionPolicy Bypass -File "D:\pnc-ref\list_files.ps1" -Path "D:\pnc-ref\00_raw\kr\files" -Name kr_files
  (-Depth 3 기본, 더 깊게 보려면 -Depth 5)
#>
param([Parameter(Mandatory = $true)][string]$Path, [string]$Name = 'list', [int]$Depth = 3)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$outDir = 'D:\pnc-ref\_lists'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$root = (Resolve-Path -LiteralPath $Path).Path.TrimEnd('\')
$files = Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue
# 전체 목록
$files | Sort-Object FullName | ForEach-Object { '{0,10:N0} KB  {1}' -f [math]::Ceiling($_.Length / 1KB), $_.FullName.Substring($root.Length + 1) } |
  Out-File (Join-Path $outDir "$($Name)_files.txt") -Encoding utf8
# 폴더별 요약 (깊이 $Depth 까지 묶기)
$sum = @{}
foreach ($f in $files) {
  $rel = $f.DirectoryName.Substring([math]::Min($root.Length + 1, $f.DirectoryName.Length))
  $parts = @($rel -split '\\' | Where-Object { $_ })
  $key = if ($parts.Count -eq 0) { '(맨 위)' } else { ($parts | Select-Object -First $Depth) -join '\' }
  if (-not $sum.ContainsKey($key)) { $sum[$key] = @{ n = 0; b = 0; ext = @{} } }
  $sum[$key].n++; $sum[$key].b += $f.Length
  $e = if ($f.Extension) { $f.Extension.ToLower() } else { '(없음)' }
  $sum[$key].ext[$e] = 1 + [int]$sum[$key].ext[$e]
}
$lines = @("폴더: $root", "파일 $($files.Count)개 · $([math]::Round(($files | Measure-Object Length -Sum).Sum / 1GB, 2)) GB", '')
foreach ($k in ($sum.Keys | Sort-Object)) {
  $s = $sum[$k]; $ex = ($s.ext.GetEnumerator() | Sort-Object Value -Descending | ForEach-Object { "$($_.Key) $($_.Value)" }) -join ', '
  $lines += ('{0,7}개 {1,9:N1} MB  {2}   [{3}]' -f $s.n, ($s.b / 1MB), $k, $ex)
}
$lines | Out-File (Join-Path $outDir "$($Name)_summary.txt") -Encoding utf8
Write-Host "끝: $outDir\$($Name)_summary.txt · $($Name)_files.txt"
