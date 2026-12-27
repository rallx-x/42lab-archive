# 몸 그림 없는 인형(솔 · 옥토겐) 그림 파일 찾기 (2026-12-27) — 읽기만 함
# 결과: D:\pnc-ref\avg_body_check.txt
$out = "D:\pnc-ref\avg_body_check.txt"
$roots = @("D:\pnc-ref\05_images", "D:\pnc-ref\07_res", "D:\pnc-ref\00_raw")
$names = @("sol", "octogen")
$lines = @()
foreach ($r in $roots) {
  if (!(Test-Path $r)) { continue }
  foreach ($n in $names) {
    $lines += "== $r : $n =="
    Get-ChildItem $r -Recurse -File -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -match "^(lpic_|npic_|pic_)?$n([_.]|$)" -or $_.DirectoryName -match "\\$n(_avg)?(\\|$)" } |
      Select-Object -First 80 |
      ForEach-Object { $lines += ("{0}  {1:N0}KB" -f $_.FullName.Substring($r.Length), ($_.Length/1KB)) }
  }
}
$lines | Set-Content -Encoding UTF8 $out
Write-Host "저장: $out  ($($lines.Count)줄)"
