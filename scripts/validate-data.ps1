# Strict v2.0 Data Integrity, Isolation & 6-Point Spec Validator for Arara Passport
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$errors = New-Object System.Collections.Generic.List[string]

$countries = Get-Content "$root\src\data\countries.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$matrix = Get-Content "$root\src\data\visa_matrix.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$fx = Get-Content "$root\src\data\fx_fallback.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$meta = Get-Content "$root\src\data\scores_meta.json" -Raw -Encoding UTF8 | ConvertFrom-Json

$seen = @{}
$codes = @()

foreach ($c in $countries) {
  if ($seen.ContainsKey($c.code)) { $errors.Add("Duplicate ISO code: $($c.code)") }
  $seen[$c.code] = $true
  $codes += $c.code

  $sumMob = [int]$c.mobility.vf + [int]$c.mobility.voa + [int]$c.mobility.eta + [int]$c.mobility.vr
  if ($sumMob -ne 198) { $errors.Add("$($c.code): vf+voa+eta+vr = $sumMob (expected 198)") }

  $ethSum = 0.0
  foreach ($seg in $c.demographics.ethnicComposition) {
    if ($seg.pct -lt 0) { $errors.Add("$($c.code): negative ethnic pct $($seg.pct)") }
    $ethSum += [double]$seg.pct
  }
  if ([math]::Abs($ethSum - 100.0) -gt 0.25) { $errors.Add("$($c.code): ethnicComposition sum = $ethSum") }

  $cur = $c.economy.currency
  if (-not ($fx.rates.PSObject.Properties.Name -contains $cur)) {
    $errors.Add("$($c.code): missing FX fallback rate for $cur")
  }

  # Validate 4D compare fields & 0..25 score bounds
  $c4 = $c.compare4D
  if (-not $c4) { $errors.Add("$($c.code): missing compare4D") }
  else {
    foreach ($dim in @('fx','cost','happiness','climate')) {
      $sc = [int]$c4.$dim.score
      if ($sc -lt 0 -or $sc -gt 25) { $errors.Add("$($c.code): compare4D.$dim.score=$sc out of 0..25") }
    }
    if ($c4.climate.monthlyTempC.Count -ne 12) { $errors.Add("$($c.code): monthlyTempC must have 12 entries") }
  }
}

# Verify China (CN) exact 4D calibration: 18 + 21 + 16 + 16 = 71
$cn = $countries | Where-Object { $_.code -eq 'CN' }
if (-not $cn) { $errors.Add("Missing CN country") }
else {
  $cnSum = $cn.compare4D.fx.score + $cn.compare4D.cost.score + $cn.compare4D.happiness.score + $cn.compare4D.climate.score
  if ($cn.compare4D.fx.score -ne 18 -or $cn.compare4D.cost.score -ne 21 -or $cn.compare4D.happiness.score -ne 16 -or $cn.compare4D.climate.score -ne 16 -or $cnSum -ne 71) {
    $errors.Add("CN 4D score mismatch: expected 18+21+16+16=71, got $($cn.compare4D.fx.score)+$($cn.compare4D.cost.score)+$($cn.compare4D.happiness.score)+$($cn.compare4D.climate.score)=$cnSum")
  }
}

# Validate N x N matrix
foreach ($o in $codes) {
  $row = $matrix.$o
  foreach ($d in $codes) {
    $st = $row.$d
    if ($o -eq $d -and $st -ne 'SELF') { $errors.Add("visa_matrix[$o][$d] expected SELF") }
    if ($o -ne $d -and $st -notin @('VF','VOA','ETA','VR')) { $errors.Add("visa_matrix[$o][$d] invalid status $st") }
  }
}

# Strict compliance & spec checks across source code
$visaBarSrc = Get-Content "$root\src\components\VisaStepBar.js" -Raw -Encoding UTF8
if ($visaBarSrc -match 'type="range"' -or $visaBarSrc -match 'pointerdown') {
  $errors.Add("Spec #1 violation: VisaStepBar.js must not contain range slider or pointerdown drag!")
}

$mapSrc = Get-Content "$root\src\components\WorldMap.js" -Raw -Encoding UTF8
if ($mapSrc -notmatch 'stroke="none"') {
  $errors.Add("Spec #3 violation: WorldMap.js country blocks must use stroke=none!")
}

$storageSrc = Get-Content "$root\src\services\storage.js" -Raw -Encoding UTF8
if ($storageSrc -notmatch "compareCodes:\s*\['CN'\]") {
  $errors.Add("Spec #5 violation: default compareCodes must be ['CN']!")
}

$swSrc = Get-Content "$root\sw.js" -Raw -Encoding UTF8
if ($swSrc -notmatch "startsWith\(CACHE_PREFIX\)") {
  $errors.Add("Spec #6 violation: sw.js must strictly scope cache deletion to arara-passport-*!")
}

# Zero crude "避税" phrasing anywhere in src/
$scanFiles = Get-ChildItem "$root\src" -Recurse -Include *.js,*.json -File
foreach ($f in $scanFiles) {
  if ($f.Name -eq 'countries.schema.json') { continue }
  $txt = Get-Content $f.FullName -Raw -Encoding UTF8
  if ($txt -match '避税') { $errors.Add("Compliance violation: found '避税' in $($f.Name)") }
}

# Verify all HD PNG assets exist
foreach ($img in @('arara_logo_hd.png','arara_navigator_hd.png','arara_compare_hd.png','arara_world_hd.png','icon-192.png','icon-512.png','apple-touch-icon.png')) {
  if (-not (Test-Path "$root\src\assets\arara\$img")) { $errors.Add("Missing HD asset: $img") }
}

# Verify relative ES module imports resolve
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

Write-Host "VALIDATION PASSED: $($countries.Count) countries, $($codes.Count * $codes.Count) matrix pairs, CN 4D=71/100, all 6 spec checks 0 errors / 0 warnings." -ForegroundColor Green
