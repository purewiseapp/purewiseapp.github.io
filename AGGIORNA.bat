@echo off
rem ============================================================
rem  pure.wise - rigenera tutto dopo una modifica
rem  (testi, config.js, capitoli). Fai doppio clic su questo file.
rem ============================================================
cd /d "%~dp0"
echo.
echo  Avvio il server locale...
start "pure.wise - server locale (puoi chiudere questa finestra alla fine)" /min node tools\serve.mjs 5173
timeout /t 2 /nobreak >nul
echo  Controllo citazioni, sito, app offline...
call npm run build
if errorlevel 1 goto errore
echo  Creo i PDF (completo + free sample)...
call npm run pdf
if errorlevel 1 goto errore
echo.
echo  FATTO. Ora apri GitHub Desktop e premi "Commit" e poi "Push origin".
echo  I PDF nuovi sono nella cartella "private": caricali su Gumroad.
echo.
pause
exit /b 0
:errore
echo.
echo  Qualcosa non va: copia il messaggio qui sopra e mandalo a Claude.
pause
exit /b 1
