@echo off
setlocal
cd /d "%~dp0"
title Bigardsmesteren - Firebase Hosting
echo Publiserer kun spillfiler til prosjektet bigardsmesteren.
echo BiControl og Firestore-regler endres ikke.
echo.
if not exist dist\index.html (
  echo FEIL: Spillfilene mangler. Pakk ut hele ZIP-filen forst.
  goto failed
)
where firebase >nul 2>&1
if errorlevel 1 goto npx
echo Bruker Firebase CLI som allerede er installert.
set "FIREBASE_CMD=firebase"
goto login
:npx
where npx >nul 2>&1
if errorlevel 1 (
  echo Node.js LTS eller Firebase CLI mangler.
  echo Installer Node.js fra https://nodejs.org/ og kjor denne filen igjen.
  goto failed
)
echo Bruker offisiell Firebase CLI fra npm.
set "FIREBASE_CMD=npx --yes firebase-tools@latest"
:login
call %FIREBASE_CMD% login
if errorlevel 1 goto failed
echo.
echo Publiserer til https://bigardsmesteren.web.app
call %FIREBASE_CMD% deploy --only hosting --project bigardsmesteren
if errorlevel 1 goto failed
echo.
echo FERDIG: https://bigardsmesteren.web.app
start "" "https://bigardsmesteren.web.app"
pause
exit /b 0
:failed
echo.
echo Publiseringen er ikke fullfort. Send feilmeldingen til ChatGPT.
pause
exit /b 1
