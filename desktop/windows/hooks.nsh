; Close Doods first. Its engine stops a moment later, so wait before touching the files.
!macro DOODS_CLOSE
  !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"
  Sleep 2000
!macroend
!macro NSIS_HOOK_PREINSTALL
  !insertmacro DOODS_CLOSE
!macroend
!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro DOODS_CLOSE
!macroend

; Run from an older Doods folder (the start.bat version)? Bring the bot and avatars along, once.
; They are copied, so the old folder keeps working.
!macro NSIS_HOOK_POSTINSTALL
  IfFileExists "$APPDATA\${BUNDLEID}\settings.json" doods_keep
  IfFileExists "$EXEDIR\data\settings.json" 0 doods_keep
    CreateDirectory "$APPDATA\${BUNDLEID}"
    CopyFiles /SILENT "$EXEDIR\data\avatars" "$APPDATA\${BUNDLEID}"
    IfFileExists "$EXEDIR\data\waiting.json" 0 +2
      CopyFiles /SILENT "$EXEDIR\data\waiting.json" "$APPDATA\${BUNDLEID}"
    CopyFiles /SILENT "$EXEDIR\data\settings.json" "$APPDATA\${BUNDLEID}"
  doods_keep:
!macroend
