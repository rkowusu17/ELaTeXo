# run_tests.ps1
# ──────────────────────────────────────────────────────────────────────────────
# Convenience script to run the full test suite from the project root.
# Usage:
#   .\run_tests.ps1               # run all tests
#   .\run_tests.ps1 -k latex      # run tests matching keyword "latex"
#   .\run_tests.ps1 -v            # verbose (already on by default via pytest.ini)
#   .\run_tests.ps1 --co          # collect/list tests without running them
# ──────────────────────────────────────────────────────────────────────────────

param(
    [Parameter(ValueFromRemainingArguments=$true)]
    [string[]]$PytestArgs
)

# Resolve project root (directory this script lives in)
$root = $PSScriptRoot

Write-Host ""
Write-Host "=== LaTeX OCR — Test Runner ===" -ForegroundColor Cyan
Write-Host "Root : $root" -ForegroundColor DarkGray
Write-Host ""

# Optional: generate the sample PDF fixture if it doesn't exist yet
$fixture = Join-Path $root "tests\fixtures\sample_math.pdf"
if (-not (Test-Path $fixture)) {
    Write-Host "[setup] Generating sample_math.pdf fixture..." -ForegroundColor Yellow
    python "$root\tests\fixtures\generate_sample_pdf.py"
    Write-Host ""
}

# Run pytest from the project root so that `backend.*` imports resolve
Push-Location $root
try {
    if ($PytestArgs) {
        python -m pytest @PytestArgs
    } else {
        python -m pytest
    }
    $exit = $LASTEXITCODE
} finally {
    Pop-Location
}

Write-Host ""
if ($exit -eq 0) {
    Write-Host "All tests passed." -ForegroundColor Green
} else {
    Write-Host "Tests finished with failures (exit $exit)." -ForegroundColor Red
}

exit $exit
