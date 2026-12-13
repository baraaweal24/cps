@echo off
title CPS Traffic Simulator
cd /d "%~dp0"
python server.py
if errorlevel 1 (
  echo.
  echo Server could not start. Opening the offline website instead.
  start "" "%~dp0index.html"
  pause
)
