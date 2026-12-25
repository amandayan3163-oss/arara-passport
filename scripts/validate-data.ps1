# Strict data integrity & compliance validator for Arara Passport Index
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
  if ($sumMob -ne 198) {
    $errors.Add("$($c.code): vf+voa+eta+vr = $sumMob (expected 198)")
  }

  $ethSum = 0.0
  foreach ($seg in $c.demographics.ethnicComposition) {
    if ($seg.pct -lt 0) { $errors.Add("$($c.code): negative ethnic pct $($seg.pct)") }
    $ethSum += [double]$seg.pct
  }
  if ([math]::Abs($ethSum - 100.0) -gt 0.25) {
    $errors.Add("$($c.code): ethnicComposition sum = $ethSum (expected ~100)")
  }

  $cur = $c.economy.currency
  if (-not ($fx.rates.PSObject.Properties.Name -contains $cur)) {
    $errors.Add("$($c.code): missing FX fallback rate for currency $cur")
  }

  if ($c.highlights.Count -ne 3) {
    $errors.Add("$($c.code): highlights must have exactly 3 items (got $($c.highlights.Count))")
  }

  if ($c.coverColor -notin @('red','blue','green','black')) {
    $errors.Add("$($c.code): invalid coverColor $($c.coverColor)")
  }
}

# Validate N x N visa matrix
foreach ($o in $codes) {
  if (-not ($matrix.PSObject.Properties.Name -contains $o)) {
    $errors.Add("visa_matrix missing origin row $o")
    continue
  }
  $row = $matrix.$o
  foreach ($d in $codes) {
    if (-not ($row.PSObject.Properties.Name -contains $d)) {
      $errors.Add("visa_matrix[$o] missing dest $d")
    } else {
      $st = $row.$d
      if ($o -eq $d -and $st -ne 'SELF') { $errors.Add("visa_matrix[$o][$d] expected SELF got $st") }
      if ($o -ne $d -and $st -notin @('VF','VOA','ETA','VR')) { $errors.Add("visa_matrix[$o][$d] invalid status $st") }
    }
  }
}

# Compliance scan across UI & data (no crude "避税" or "人种" phrasing in user-facing copy)
$scanFiles = Get-ChildItem "$root\src" -Recurse -Include *.js,*.json -File
foreach ($f in $scanFiles) {
  if ($f.Name -eq 'countries.schema.json') { continue }
  $txt = Get-Content $f.FullName -Raw -Encoding UTF8
  if ($txt -match '避税' -and $txt -notmatch '反避税') {
    $errors.Add("Compliance warning: found '避税' in $($f.Name)")
  }
  if ($txt -match '人种' -and $f.Name -ne 'countries.json') {
    $errors.Add("Compliance warning: found '人种' in $($f.Name)")
  }
}

# Verify mascot PNG assets exist
foreach ($t in $meta.tiers) {
  $p = Join-Path "$root\src\assets\arara" $t.mascot
  if (-not (Test-Path $p)) { $errors.Add("Missing tier mascot image: $($t.mascot)") }
}

if ($errors.Count -gt 0) {
  Write-Host "VALIDATION FAILED ($($errors.Count) errors):" -ForegroundColor Red
  foreach ($e in $errors) { Write-Host " - $e" -ForegroundColor Red }
  exit 1
}

Write-Host "VALIDATION PASSED: $($countries.Count) countries, $($codes.Count * $codes.Count) matrix pairs, 0 errors / 0 warnings." -ForegroundColor Green
