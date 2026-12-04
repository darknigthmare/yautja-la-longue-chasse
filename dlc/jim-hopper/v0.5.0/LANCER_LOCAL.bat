@echo off
py -3 -m http.server 8765 --directory "%~dp0"
