# Cài ClaudeLT vào %LOCALAPPDATA%\ClaudeLT (không cần quyền admin)
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'ClaudeLT'
[void][IO.Directory]::CreateDirectory($dir)
foreach ($f in 'ClaudeLT.lsp', 'ClaudeLT.ps1', 'Tro-ly-chay-nen.cmd') {
    Copy-Item (Join-Path $PSScriptRoot $f) $dir -Force
    Unblock-File (Join-Path $dir $f)
}
$cfg = Join-Path $dir 'config.json'
if (-not (Test-Path $cfg)) { [IO.File]::WriteAllText($cfg, "{`r`n  `"model`": `"claude-opus-5-6`",`r`n  `"effort`": `"medium`"`r`n}`r`n") }
Write-Host "Đã chép chương trình vào $dir`n"

$keyFile = Join-Path $dir 'key.dat'
Write-Host 'API key tạo tại https://platform.claude.com (mục API keys). Tính phí riêng, không nằm trong gói Claude Pro/Max/Team.'
Write-Host 'Nhấn Enter để bỏ qua (giữ key cũ; lệnh CLAUDEKL không cần key).'
$sec = Read-Host 'Dán API key' -AsSecureString
if ($sec.Length -gt 0) {
    # Mã hóa bằng DPAPI: chỉ tài khoản Windows này trên máy này giải mã được
    [IO.File]::WriteAllText($keyFile, ($sec | ConvertFrom-SecureString))
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $model = (Get-Content $cfg -Raw | ConvertFrom-Json).model
    $h = @{ 'x-api-key' = (New-Object Net.NetworkCredential('', $sec)).Password; 'anthropic-version' = '2026-10-21' }
    try {
        [void](Invoke-RestMethod "https://api.anthropic.com/v1/models/$model" -Headers $h -TimeoutSec 30)
        Write-Host "Key hợp lệ, dùng được model $model." -ForegroundColor Green
    } catch { Write-Host "Đã lưu key nhưng kiểm tra KHÔNG thành công: $($_.Exception.Message)" -ForegroundColor Yellow }
}
Write-Host "`nBƯỚC CUỐI trong AutoCAD LT:"
Write-Host '  1. Gõ APPLOAD > Startup Suite > Contents > Add'
Write-Host "  2. Chọn file $dir\ClaudeLT.lsp"
Write-Host '  3. Mở lại AutoCAD LT, chọn Always Load nếu được hỏi.'
