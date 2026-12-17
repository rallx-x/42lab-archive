<#
궁극기 영상(.usm) 모으기 (2026-12-17) — 원본 폴더는 읽기만 함
1) 중섭 UltSkill 전부 복사 (중섭에만 있는 것까지)
2) 한섭에 같은 이름이 있으면 덮어쓰기 (검열 해제판 우선)
결과: D:\pnc-ref\ult\usm  (+ 어느 서버 것인지 적은 from.txt)
#>
param(
 [string]$Cn="D:\pnc-ref\00_raw\cn\data\files\media\videos\UltSkill",
 [string]$Kr="D:\pnc-ref\00_raw\kr\files\files\media\videos\UltSkill",
 [string]$Out="D:\pnc-ref\ult\usm"
)
New-Item -ItemType Directory -Force -Path $Out | Out-Null
$from=@{}
if(Test-Path $Cn){Get-ChildItem $Cn -Filter *.usm | ForEach-Object{Copy-Item $_.FullName (Join-Path $Out $_.Name) -Force;$from[$_.Name]='cn'}}else{Write-Host "중섭 폴더 없음: $Cn" -ForegroundColor Yellow}
if(Test-Path $Kr){Get-ChildItem $Kr -Filter *.usm | ForEach-Object{Copy-Item $_.FullName (Join-Path $Out $_.Name) -Force;$from[$_.Name]='kr'}}else{Write-Host "한섭 폴더 없음: $Kr" -ForegroundColor Yellow}
$from.GetEnumerator()|Sort-Object Name|ForEach-Object{"$($_.Name)`t$($_.Value)"}|Set-Content -Encoding utf8 (Join-Path $Out 'from.txt')
$kr=($from.Values|Where-Object{$_ -eq 'kr'}).Count;$cn=($from.Values|Where-Object{$_ -eq 'cn'}).Count
Write-Host "모음 $($from.Count)개 (한섭 $kr · 중섭만 $cn) → $Out" -ForegroundColor Green
