# 42LAB 프사 다시 깎기 (portrait-kit) — PC 에서 한 번에 (2026-12-17)
# 사용:  powershell -ExecutionPolicy Bypass -File run.ps1
# 준비:  pip install pillow numpy "opencv-python-headless<5"
param(
  [string]$Img  = "D:\pnc-ref\05_images",          # 뽑아 둔 이미지 (res\character\...)
  [string]$Work = "D:\pnc-ref\portrait",           # 작업 폴더 (char · portraits · review 가 생김)
  [string]$Repo = ""                               # (선택) 42LAB 저장소를 받아 둔 폴더 — 있으면 대사 많은 순 정렬에 씀
)
$ErrorActionPreference = "Stop"
$Kit = $PSScriptRoot
New-Item -ItemType Directory -Force "$Work\char","$Work\portraits","$Work\review" | Out-Null
Copy-Item "$Kit\review\*" "$Work\review\" -Force

Write-Host "1) 스탠딩 모으기"
python "$Kit\prep_avg.py" --img $Img --out "$Work\char"
Write-Host "2) 자를 목록"
$map = "$Work\image_map.json"
Invoke-WebRequest "https://raw.githubusercontent.com/rallx-x/42lab-archive/main/data/image_map.json" -OutFile $map
$ep = @(); if ($Repo -and (Test-Path "$Repo\data\ko\episodes")) { $ep = @("--episodes", "$Repo\data\ko\episodes") }
python "$Kit\make_targets.py" --image-map $map --src "$Work\char" --out "$Work\targets.json" --usage "$Work\review\usage.json" @ep
python "$Kit\prune_fix.py" --fix "$Work\review\face_fix.json" --faces "$Work\review\faces.json" --targets "$Work\targets.json"
Write-Host "3) 얼굴로 자르기"
$fix = @(); if (Test-Path "$Work\review\face_fix.json") { $fix = @("--fix", "$Work\review\face_fix.json") }
python "$Kit\faces.py" --src "$Work\char" --out "$Work\portraits" --targets "$Work\targets.json" --log "$Work\review\faces.json" @fix
Write-Host ""
Write-Host "4) 확인 페이지:  cd $Work ; python -m http.server 8077   →  http://localhost:8077/review/faces.html"
