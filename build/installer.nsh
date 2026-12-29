!macro customPageAfterChangeDir
  # Let a new user choose a folder. An upgrade reuses the existing executable
  # and lets electron-builder preserve the Start menu and taskbar identity.
  !include StrContains.nsh
  Function HexChooseInstallDirectory
    ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${if} ${isUpdated}
    ${orIf} $0 != ""
      Abort
    ${endIf}
  FunctionEnd
  !define MUI_PAGE_CUSTOMFUNCTION_PRE HexChooseInstallDirectory
  !insertmacro MUI_PAGE_DIRECTORY

  Function HexPrepareInstallDirectory
    ReadRegStr $1 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${if} $1 == ""
      ${StrContains} $0 "${APP_FILENAME}" $INSTDIR
      ${if} $0 == ""
        StrCpy $INSTDIR "$INSTDIR\${APP_FILENAME}"
      ${endIf}
    ${endIf}
  FunctionEnd
  !define MUI_PAGE_CUSTOMFUNCTION_PRE HexPrepareInstallDirectory
!macroend

!macro customInstall
  # Restore a missing Start menu shortcut without deleting an existing link.
  ${ifNot} ${FileExists} "$newStartMenuLink"
    CreateShortCut "$newStartMenuLink" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
    WinShell::SetLnkAUMI "$newStartMenuLink" "${APP_ID}"
  ${endIf}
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
