@echo off
set "ANDROID_HOME=%LOCALAPPDATA%\NesttAndroidTools\sdk"
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
start "" "%ANDROID_HOME%\emulator\emulator.exe" -avd Nestt_AR_API35 -gpu swiftshader_indirect -no-audio
