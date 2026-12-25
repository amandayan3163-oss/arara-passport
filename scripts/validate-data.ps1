# Strict ARARA GLOBAL 2.0 Sharded Data, Compliance, Security & Isolation Validator
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$errors = New-Object System.Collections.Generic.List[string]

# 1. Verify all 10 /data/* shards exist and parse cleanly
$requiredShards = @(
  'data\countries\index.json',
  'data\countries\profiles.json',
  'data\visas\matrix_core50.json',
  'data\visas\summary_199.json',
  'data\passports\catalog.json',
  'data\residency\programs.json',
  'data\citizenship\rules.json',
  'data\tax\rules.json',
  'data\cities\cities_18.json',
  'data\business\industries.json',
  'data\risk\assessments.json',
  'data\scores\meta.json',
  'data\fx_fallback.json'
)
foreach ($s in $requiredShards) {
  $p = Join-Path $root $s
  if (-not (Test-Path $p)) { $errors.Add("Missing shard: $s") }
  else {
    try { $null = Get-Content $p -Raw -Encoding UTF8 | ConvertFrom-Json }
    catch { $errors.Add("Invalid JSON in $s : $($_.Exception.Message)") }
  }
}

$idx199 = Get-Content "$root\data\countries\index.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$profiles = Get-Content "$root\data\countries\profiles.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$visaCore = Get-Content "$root\data\visas\matrix_core50.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$fx = Get-Content "$root\data\fx_fallback.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$cities18 = Get-Content "$root\data\cities\cities_18.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$biz10 = Get-Content "$root\data\business\industries.json" -Raw -Encoding UTF8 | ConvertFrom-Json

if ($idx199.Count -ne 199) { $errors.Add("Expected 199 territories in index.json, got $($idx199.Count)") }
if ($cities18.cities.Count -ne 18) { $errors.Add("Expected 18 cities in cities_18.json, got $($cities18.cities.Count)") }
if ($biz10.industries.Count -ne 10) { $errors.Add("Expected 10 industries in industries.json, got $($biz10.industries.Count)") }

# Verify unique ISO2 codes across all 199 territories
$seenIso = @{}
foreach ($item in $idx199) {
  if ($seenIso.ContainsKey($item.code)) { $errors.Add("Duplicate ISO2 in 199 index: $($item.code)") }
  $seenIso[$item.code] = $true
}

# Verify all 50 core profiles & 5D scores (0..20 each) + CN exact calibration (14+17+13+13+18 = 75)
$coreCodes = @($profiles.PSObject.Properties.Name)
if ($coreCodes.Count -ne 50) { $errors.Add("Expected 50 core profiles, got $($coreCodes.Count)") }
foreach ($code in $coreCodes) {
  $c = $profiles.$code
  $sumMob = [int]$c.mobility.vf + [int]$c.mobility.voa + [int]$c.mobility.eta + [int]$c.mobility.vr
  if ($sumMob -ne 198) { $errors.Add("$code mobility sum = $sumMob (expected 198)") }
  if (-not ($fx.rates.PSObject.Properties.Name -contains $c.economy.currency)) { $errors.Add("$code missing FX rate $($c.economy.currency)") }
  foreach ($d in @('fx','cost','happiness','climate','travel')) {
    $sc = [int]$c.compare5D.$d.score
    if ($sc -lt 0 -or $sc -gt 20) { $errors.Add("$code compare5D.$d.score=$sc out of 0..20") }
  }
}
$cn5 = $profiles.CN.compare5D
$cn5Total = $cn5.fx.score + $cn5.cost.score + $cn5.happiness.score + $cn5.climate.score + $cn5.travel.score
if ($cn5Total -ne 75) { $errors.Add("CN 5D total expected 75, got $cn5Total") }

# Verify 50x50 strict visa statuses
foreach ($o in $coreCodes) {
  foreach ($d in $coreCodes) {
    $st = $visaCore.matrix.$o.$d
    if ($o -eq $d -and $st -ne 'SELF') { $errors.Add("visa[$o][$d] expected SELF got $st") }
    if ($o -ne $d -and $st -notin @('VF','VOA','ETA','EVISA','VR')) { $errors.Add("visa[$o][$d] invalid status $st") }
  }
}

# Security, compliance & isolation scans across src/ and data/
$scanFiles = Get-ChildItem "$root\src", "$root\data" -Recurse -Include *.js,*.json -File
foreach ($f in $scanFiles) {
  if ($f.Name -eq 'countries.schema.json') { continue }
  $txt = Get-Content $f.FullName -Raw -Encoding UTF8
  if ($txt -match '避税|逃税') { $errors.Add("Compliance violation: prohibited tax wording in $($f.Name)") }
  if ($txt -match 'sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,}') {
    $errors.Add("Security violation: potential hardcoded API key in $($f.Name)")
  }
}

# Spec checks: no range slider in VisaStepBar, stroke="none" in WorldMap, default CN in storage, isolated SW prefix
$visaBarSrc = Get-Content "$root\src\components\VisaStepBar.js" -Raw -Encoding UTF8
if ($visaBarSrc -match 'type="range"' -or $visaBarSrc -match 'pointerdown') { $errors.Add("VisaStepBar must not use range slider or drag") }
$mapSrc = Get-Content "$root\src\components\WorldMap.js" -Raw -Encoding UTF8
if ($mapSrc -notmatch 'stroke="none"') { $errors.Add("WorldMap must use stroke=none") }
$storageSrc = Get-Content "$root\src\services\storage.js" -Raw -Encoding UTF8
if ($storageSrc -notmatch "compareCodes:\s*\['CN'") { $errors.Add("storage.js default compareCodes must start with 'CN'") }
$swSrc = Get-Content "$root\sw.js" -Raw -Encoding UTF8
if ($swSrc -notmatch "startsWith\(CACHE_PREFIX\)") { $errors.Add("sw.js must scope cache cleanup strictly to arara-passport-*") }

# Verify all relative ES module imports resolve cleanly
$jsFiles = Get-ChildItem "$root\src" -Recurse -Filter *.js
foreach ($f in $jsFiles) {
  $txt = Get-Content $f.FullName -Raw -Encoding UTF8
  $imports = [regex]::Matches($txt, "from\s+'(\.[^']+)'")
  foreach ($m in $imports) {
    $rel = $m.Groups[1].Value
    $resolved = Join-Path $f.DirectoryName ($rel -replace '/', '\')
    if (-not (Test-Path $resolved)) { $errors.Add("Broken import in $($f.Name): $rel") }
  }
}

if ($errors.Count -gt 0) {
  Write-Host "VALIDATION FAILED ($($errors.Count) errors):" -ForegroundColor Red
  foreach ($e in $errors) { Write-Host " - $e" -ForegroundColor Red }
  exit 1
}

Write-Host "VALIDATION PASSED: 13 /data/* shards, 199 territories (50 VERIFIED + 149 UNVERIFIED), 18 cities, 10 industries, CN 5D=75/100, 0 security/compliance/import errors." -ForegroundColor Green
