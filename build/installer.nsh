!macro customInstall
  FileOpen $0 "$INSTDIR\hex-installed" w
  FileWrite $0 "HEXAGONE installation"
  FileClose $0
  WriteRegStr HKCU "Software\Classes\hexagone" "" "URL:HEXAGONE"
  WriteRegStr HKCU "Software\Classes\hexagone" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\hexagone\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend

!macro customUnInstall
  ReadRegStr $0 HKCU "Software\Classes\hexagone\shell\open\command" ""
  StrCmp $0 '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"' 0 +2
  DeleteRegKey HKCU "Software\Classes\hexagone"
!macroend
