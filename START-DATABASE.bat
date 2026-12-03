@echo off
title Start PostgreSQL Service
echo Requesting administrator privileges to start PostgreSQL...
powershell.exe -Command "Start-Process cmd.exe -ArgumentList '/k net start postgresql-x64-16' -Verb RunAs"
