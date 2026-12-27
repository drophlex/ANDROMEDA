@echo off
REM ANDROMEDA - Windows installer (Polaris Sound Lab, Merida, Yucatan, Mexico)
REM Copies the VST3 to the system VST3 folder (needs administrator).
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo Asking for administrator rights / Pidiendo permiso de administrador...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
set "SRC=%~dp0"
echo.
echo  A N D R O M E D A
echo  Installing / Instalando...
xcopy /E /I /Y /Q "%SRC%ANDROMEDA.vst3" "%CommonProgramFiles%\VST3\ANDROMEDA.vst3" >nul
echo.
echo  DONE / LISTO
echo  VST3: %CommonProgramFiles%\VST3\ANDROMEDA.vst3
echo  Open your DAW and rescan: Polaris Sound Lab - ANDROMEDA
echo  Abre tu DAW y vuelve a escanear: Polaris Sound Lab - ANDROMEDA
echo  The standalone app is in this folder / La app independiente esta en esta carpeta: ANDROMEDA.exe
echo  Free and open source. Donate (PayPal): drophlex@gmail.com
echo.
pause
