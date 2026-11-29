# Fabrique MultiplierVideo.exe (autonome, ffmpeg embarqué). À lancer dans PowerShell sous Windows.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$ffmpeg = (Get-Command ffmpeg.exe -ErrorAction SilentlyContinue).Source
if (-not $ffmpeg) { throw "ffmpeg introuvable. Installez-le : winget install Gyan.FFmpeg (puis rouvrez PowerShell)." }

python -m pip install --quiet --upgrade pyinstaller
python -m PyInstaller --noconfirm --clean --onefile --windowed --name MultiplierVideo `
    --add-binary "$ffmpeg;." multiplier_video.py

Write-Host "Terminé : $PSScriptRoot\dist\MultiplierVideo.exe"
