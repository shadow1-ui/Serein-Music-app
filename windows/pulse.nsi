Unicode true
ManifestDPIAware true
SetCompressor lzma
!addplugindir /x86-unicode "${PROJECT}/tools/nsis-plugins/x86-unicode"
!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "WinMessages.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!define APP "Serein"
!define VER "1.9.73"
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PULSE"
Name "${APP}"
OutFile "${BUILD}/Serein-Setup-${VER}.exe"
InstallDir "$LOCALAPPDATA\Programs\PULSE"
InstallDirRegKey HKCU "Software\PULSE" "InstallDir"
RequestExecutionLevel user
BrandingText " "
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=0 "ProductName" "Serein"
VIAddVersionKey /LANG=0 "FileDescription" "Serein Setup"
VIAddVersionKey /LANG=0 "FileVersion" "${VER}"
VIAddVersionKey /LANG=0 "ProductVersion" "${VER}"
VIAddVersionKey /LANG=0 "LegalCopyright" "Serein"
!define MUI_ICON "${PROJECT}/windows/app/icon.ico"
!define MUI_UNICON "${PROJECT}/windows/app/icon.ico"
!define MUI_UI "${PROJECT}/windows/installer/serein-ui.exe"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_ALLLANGUAGES
!define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
!define MUI_LANGDLL_REGISTRY_KEY "Software\PULSE"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"
!define MUI_BGCOLOR "FAFAF8"
!define MUI_TEXTCOLOR "141414"
!define MUI_INSTFILESPAGE_COLORS "686868 FAFAF8"
!define MUI_INSTFILESPAGE_PROGRESSBAR "colored"
!define MUI_CUSTOMFUNCTION_GUIINIT SereinTheme
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.SereinTheme
Page custom SereinLanguage SereinLanguageLeave
Page custom SereinSetup SereinSetupLeave
!define MUI_PAGE_CUSTOMFUNCTION_SHOW SereinProgressTheme
!insertmacro MUI_PAGE_INSTFILES
Page custom SereinFinish SereinFinishLeave
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "English"
LangString SR_TITLE ${LANG_RUSSIAN} "Установка Serein"
LangString SR_SUB ${LANG_RUSSIAN} "Выберите папку и параметры установки."
LangString SR_FOLDER ${LANG_RUSSIAN} "Папка установки"
LangString SR_BROWSE ${LANG_RUSSIAN} "Изменить…"
LangString SR_SHORTCUT ${LANG_RUSSIAN} "Ярлык на рабочем столе"
LangString SR_RUN ${LANG_RUSSIAN} "Запустить после установки"
LangString SR_INSTALL ${LANG_RUSSIAN} "Установить"
LangString SR_PROGRESS ${LANG_RUSSIAN} "Установка"
LangString SR_PROGRESS_SUB ${LANG_RUSSIAN} "Копирование файлов. Не закрывайте это окно."
LangString SR_DONE ${LANG_RUSSIAN} "Serein установлен"
LangString SR_DONE_SUB ${LANG_RUSSIAN} "Можно закрыть это окно."
LangString SR_CLOSE ${LANG_RUSSIAN} "Закрыть"
LangString SR_BAD_PATH ${LANG_RUSSIAN} "Укажите отдельную папку для Serein. Нельзя устанавливать в корень диска, системную папку или папку профиля."
LangString SR_KEEP ${LANG_RUSSIAN} "Медиатека и настройки сохранятся."
LangString SR_STOP ${LANG_RUSSIAN} "При обновлении воспроизведение остановится."
LangString SR_SPACE ${LANG_RUSSIAN} "Недостаточно свободного места. Требуется не менее 500 МБ."
LangString SR_TITLE ${LANG_UKRAINIAN} "Встановлення Serein"
LangString SR_SUB ${LANG_UKRAINIAN} "Виберіть папку та параметри встановлення."
LangString SR_FOLDER ${LANG_UKRAINIAN} "Папка встановлення"
LangString SR_BROWSE ${LANG_UKRAINIAN} "Змінити…"
LangString SR_SHORTCUT ${LANG_UKRAINIAN} "Ярлик на робочому столі"
LangString SR_RUN ${LANG_UKRAINIAN} "Запустити після встановлення"
LangString SR_INSTALL ${LANG_UKRAINIAN} "Встановити"
LangString SR_PROGRESS ${LANG_UKRAINIAN} "Встановлення"
LangString SR_PROGRESS_SUB ${LANG_UKRAINIAN} "Копіювання файлів. Не закривайте це вікно."
LangString SR_DONE ${LANG_UKRAINIAN} "Serein встановлено"
LangString SR_DONE_SUB ${LANG_UKRAINIAN} "Можна закрити це вікно."
LangString SR_CLOSE ${LANG_UKRAINIAN} "Закрити"
LangString SR_BAD_PATH ${LANG_UKRAINIAN} "Вкажіть окрему папку для Serein. Не можна встановлювати в корінь диска, системну папку або папку профілю."
LangString SR_KEEP ${LANG_UKRAINIAN} "Медіатека та налаштування збережуться."
LangString SR_STOP ${LANG_UKRAINIAN} "Під час оновлення відтворення зупиниться."
LangString SR_SPACE ${LANG_UKRAINIAN} "Недостатньо вільного місця. Потрібно щонайменше 500 МБ."
LangString SR_TITLE ${LANG_ENGLISH} "Install Serein"
LangString SR_SUB ${LANG_ENGLISH} "Choose an installation folder and options."
LangString SR_FOLDER ${LANG_ENGLISH} "Installation folder"
LangString SR_BROWSE ${LANG_ENGLISH} "Change…"
LangString SR_SHORTCUT ${LANG_ENGLISH} "Desktop shortcut"
LangString SR_RUN ${LANG_ENGLISH} "Launch after installation"
LangString SR_INSTALL ${LANG_ENGLISH} "Install"
LangString SR_PROGRESS ${LANG_ENGLISH} "Installing"
LangString SR_PROGRESS_SUB ${LANG_ENGLISH} "Copying files. Keep this window open."
LangString SR_DONE ${LANG_ENGLISH} "Serein is installed"
LangString SR_DONE_SUB ${LANG_ENGLISH} "You can close this window."
LangString SR_CLOSE ${LANG_ENGLISH} "Close"
LangString SR_BAD_PATH ${LANG_ENGLISH} "Choose a dedicated Serein folder, not a drive root, system folder or profile folder."
LangString SR_KEEP ${LANG_ENGLISH} "Your library and settings will be kept."
LangString SR_STOP ${LANG_ENGLISH} "Updating will stop playback."
LangString SR_SPACE ${LANG_ENGLISH} "Not enough free space. At least 500 MB is required."

LangString SR_CONTINUE ${LANG_RUSSIAN} "Продолжить"
LangString SR_BACK ${LANG_RUSSIAN} "Назад"
LangString SR_CANCEL ${LANG_RUSSIAN} "Отмена"
LangString SR_CONTINUE ${LANG_UKRAINIAN} "Продовжити"
LangString SR_BACK ${LANG_UKRAINIAN} "Назад"
LangString SR_CANCEL ${LANG_UKRAINIAN} "Скасувати"
LangString SR_CONTINUE ${LANG_ENGLISH} "Continue"
LangString SR_BACK ${LANG_ENGLISH} "Back"
LangString SR_CANCEL ${LANG_ENGLISH} "Cancel"

Var SRDialog
Var SRCheck
Var SRDesktop
Var SRRun
Var SRRunChoice
Var SRFolder
Var SRTitleFont
Var SRBodyFont
Var SRSmallFont
Var SRImage
Var SRImageHandle

Var SRLanguage
Var SRLangRU
Var SRLangUK
Var SRLangEN
!include "${PROJECT}/windows/installer/motion.nsh"

!macro SereinTheme PREFIX
Function ${PREFIX}SereinTheme
  CreateFont $SRTitleFont "Segoe UI" 25 600
  CreateFont $SRBodyFont "Segoe UI" 10 400
  CreateFont $SRSmallFont "Segoe UI" 9 400
  ; Prefer the OS compositor's rounded corners. Safe region fallback on older Windows.
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i33, *i2, i4) i.r0'
  ${If} $0 != 0
    System::Call 'user32::GetWindowRect(p $HWNDPARENT, @r0)'
    System::Call '*$0(i.r1,i.r2,i.r3,i.r4)'
    IntOp $3 $3 - $1
    IntOp $4 $4 - $2
    IntOp $3 $3 + 1
    IntOp $4 $4 + 1
    System::Call 'gdi32::CreateRoundRectRgn(i0,i0,i r3,i r4,i20,i20) p.r0'
    ${If} $0 != 0
      System::Call 'user32::SetWindowRgn(p $HWNDPARENT, p r0, i1) i.r1'
      ${If} $1 == 0
        System::Call 'gdi32::DeleteObject(p r0)'
      ${EndIf}
    ${EndIf}
  ${EndIf}
  SetCtlColors $HWNDPARENT 141414 FAFAF8
  GetDlgItem $0 $HWNDPARENT 1037
  SendMessage $0 ${WM_SETFONT} $SRTitleFont 1
  SetCtlColors $0 141414 FAFAF8
  GetDlgItem $0 $HWNDPARENT 1038
  SendMessage $0 ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $0 626262 FAFAF8
  !insertmacro MUI_HEADER_TEXT "$(SR_TITLE)" "$(SR_SUB)"
  GetDlgItem $0 $HWNDPARENT 1256
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1028
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1036
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1035
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1045
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 5000
  StrCpy $SRImage $0
  InitPluginsDir
  File "/oname=$PLUGINSDIR\serein-panel.bmp" "${PROJECT}/windows/installer/panel.bmp"
  ${NSD_SetStretchedImage} $SRImage "$PLUGINSDIR\serein-panel.bmp" $SRImageHandle
  ; Native keyboard/default buttons remain accessible and DPI-scaled by Windows.
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETFONT} $SRBodyFont 1
  GetDlgItem $0 $HWNDPARENT 2
  SendMessage $0 ${WM_SETFONT} $SRBodyFont 1
  GetDlgItem $0 $HWNDPARENT 3
  SendMessage $0 ${WM_SETFONT} $SRBodyFont 1
FunctionEnd
!macroend
!insertmacro SereinTheme ""
!insertmacro SereinTheme "un."

Function SereinRoundControl
  Exch $0
  Push $1
  Push $2
  Push $3
  System::Call 'user32::GetClientRect(p r0,@r1)'
  System::Call '*$1(i,i,i.r2,i.r3)'
  System::Call 'gdi32::CreateRoundRectRgn(i0,i0,i r2,i r3,i12,i12) p.r1'
  ${If} $1 != 0
    System::Call 'user32::SetWindowRgn(p r0,p r1,i1) i.r2'
    ${If} $2 == 0
      System::Call 'gdi32::DeleteObject(p r1)'
    ${EndIf}
  ${EndIf}
  Pop $3
  Pop $2
  Pop $1
  Pop $0
FunctionEnd
Function SereinLanguage
  !insertmacro MUI_HEADER_TEXT "Язык / Language" "Русский · Українська · English"
  nsDialogs::Create 1018
  Pop $SRDialog
  ${If} $SRDialog == error
    Abort
  ${EndIf}
  SetCtlColors $SRDialog 141414 FAFAF8

  Call SereinInitMotion
  ; Each language is ONE native radio HWND. No overlapping static backgrounds.
  ${NSD_CreateRadioButton} 0 0u 100% 40u "Русский"
  Pop $SRLangRU
  SendMessage $SRLangRU ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $SRLangRU 141414 F0F0ED
  Push $SRLangRU
  Call SereinAttachCard
  ${NSD_OnClick} $SRLangRU SereinLanguagePick
  ${NSD_CreateRadioButton} 0 53u 100% 40u "Українська"
  Pop $SRLangUK
  SendMessage $SRLangUK ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $SRLangUK 141414 F0F0ED
  Push $SRLangUK
  Call SereinAttachCard
  ${NSD_OnClick} $SRLangUK SereinLanguagePick
  ${NSD_CreateRadioButton} 0 106u 100% 40u "English"
  Pop $SRLangEN
  SendMessage $SRLangEN ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $SRLangEN 141414 F0F0ED
  Push $SRLangEN
  Call SereinAttachCard
  ${NSD_OnClick} $SRLangEN SereinLanguagePick
  ${NSD_AddStyle} $SRLangRU ${WS_GROUP}
  StrCpy $SRLanguage $LANGUAGE
  Call SereinLanguagePaint
  GetDlgItem $0 $HWNDPARENT 1
  Push $0
  Call SereinRoundControl
  GetDlgItem $0 $HWNDPARENT 2
  Push $0
  Call SereinRoundControl
  GetDlgItem $0 $HWNDPARENT 3
  Push $0
  Call SereinRoundControl
  Call SereinRevealPage
  nsDialogs::Show
  Call SereinStopMotion
FunctionEnd
Function SereinLanguagePick
  Pop $0
  ${If} $0 == $SRLangRU
    StrCpy $SRLanguage 1049
  ${ElseIf} $0 == $SRLangUK
    StrCpy $SRLanguage 1058
  ${Else}
    StrCpy $SRLanguage 1033
  ${EndIf}
  Call SereinLanguagePaint
FunctionEnd
Function SereinLanguagePaint
  StrCpy $LANGUAGE $SRLanguage
  ${If} $SRLanguage == 1049
    ${NSD_Check} $SRLangRU
    SetCtlColors $SRLangRU 141414 E5E5E0
  ${Else}
    ${NSD_Uncheck} $SRLangRU
    SetCtlColors $SRLangRU 141414 F0F0ED
  ${EndIf}
  ${If} $SRLanguage == 1058
    ${NSD_Check} $SRLangUK
    SetCtlColors $SRLangUK 141414 E5E5E0
  ${Else}
    ${NSD_Uncheck} $SRLangUK
    SetCtlColors $SRLangUK 141414 F0F0ED
  ${EndIf}
  ${If} $SRLanguage == 1033
    ${NSD_Check} $SRLangEN
    SetCtlColors $SRLangEN 141414 E5E5E0
  ${Else}
    ${NSD_Uncheck} $SRLangEN
    SetCtlColors $SRLangEN 141414 F0F0ED
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$(SR_CONTINUE)"
  GetDlgItem $0 $HWNDPARENT 2
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$(SR_CANCEL)"
  System::Call 'user32::RedrawWindow(p $SRDialog,p0,p0,i0x185)'
FunctionEnd
Function SereinLanguageLeave
  Call SereinStopMotion
  StrCpy $LANGUAGE $SRLanguage
FunctionEnd

Function SereinProgressTheme
  Call SereinFreeMotion
  !insertmacro MUI_HEADER_TEXT "$(SR_PROGRESS)" "$(SR_PROGRESS_SUB)"
  FindWindow $0 "#32770" "" $HWNDPARENT
  SetCtlColors $0 141414 FAFAF8
  GetDlgItem $1 $0 1004
  System::Call 'uxtheme::SetWindowTheme(p r1, w "", w "")'
  SendMessage $1 ${PBM_SETBARCOLOR} 0 0x141414
  SendMessage $1 ${PBM_SETBKCOLOR} 0 0xE5E5E2
  GetDlgItem $1 $0 1006
  SetCtlColors $1 626262 FAFAF8
  GetDlgItem $1 $0 1016
  SendMessage $1 0x1001 0 0xF8FAFA
  SendMessage $1 0x1026 0 0xF8FAFA
  SendMessage $1 0x1024 0 0x626262
FunctionEnd
Function SereinSetup
  GetDlgItem $0 $HWNDPARENT 3
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$(SR_BACK)"
  GetDlgItem $0 $HWNDPARENT 2
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$(SR_CANCEL)"
  !insertmacro MUI_HEADER_TEXT "$(SR_TITLE)" "$(SR_SUB)"
  nsDialogs::Create 1018
  Pop $SRDialog
  ${If} $SRDialog == error
    Abort
  ${EndIf}
  SetCtlColors $SRDialog 141414 FAFAF8
  ${NSD_CreateLabel} 0 4u 100% 16u "$(SR_FOLDER)"
  Pop $0
  SendMessage $0 ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $0 141414 FAFAF8
  ${NSD_CreateText} 0 27u 244u 30u "$INSTDIR"
  Pop $SRFolder
  Push $SRFolder
  Call SereinRoundControl
  SendMessage $SRFolder ${WM_SETFONT} $SRSmallFont 1
  SetCtlColors $SRFolder 141414 FFFFFF
  ${NSD_CreateButton} 252u 27u 76u 30u "$(SR_BROWSE)"
  Pop $0
  SendMessage $0 ${WM_SETFONT} $SRSmallFont 1
  Push $0
  Call SereinRoundControl
  ${NSD_OnClick} $0 SereinBrowse
  ${NSD_CreateCheckbox} 0 73u 100% 18u "$(SR_SHORTCUT)"
  Pop $SRCheck
  SendMessage $SRCheck ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $SRCheck 141414 FAFAF8
  ${If} $SRDesktop == 1
    ${NSD_Check} $SRCheck
  ${EndIf}
  ${NSD_CreateCheckbox} 0 100u 100% 18u "$(SR_RUN)"
  Pop $SRRun
  SendMessage $SRRun ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $SRRun 141414 FAFAF8
  ${If} $SRRunChoice == 1
    ${NSD_Check} $SRRun
  ${EndIf}
  ${NSD_CreateLabel} 0 137u 100% 12u "$(SR_KEEP)"
  Pop $0
  SendMessage $0 ${WM_SETFONT} $SRSmallFont 1
  SetCtlColors $0 6A6A6A FAFAF8
  ${NSD_CreateLabel} 0 154u 100% 12u "$(SR_STOP)"
  Pop $0
  SendMessage $0 ${WM_SETFONT} $SRSmallFont 1
  SetCtlColors $0 6A6A6A FAFAF8
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$(SR_INSTALL)"
  Call SereinRevealPage
  nsDialogs::Show
  Call SereinStopMotion
FunctionEnd
Function SereinBrowse
  Pop $0
  ${NSD_GetText} $SRFolder $0
  nsDialogs::SelectFolderDialog "$(SR_FOLDER)" "$0"
  Pop $0
  ${If} $0 != error
  ${AndIf} $0 != ""
    ${NSD_SetText} $SRFolder "$0"
  ${EndIf}
FunctionEnd
Function SereinSetupLeave
  Call SereinStopMotion
  ${NSD_GetText} $SRFolder $0
  GetFullPathName $1 "$0"
  ${GetRoot} "$1" $2
  ${If} $0 == ""
  ${OrIf} $1 == "$2\"
  ${OrIf} $1 == "$2"
  ${OrIf} $1 == "$WINDIR"
  ${OrIf} $1 == "$SYSDIR"
  ${OrIf} $1 == "$PROFILE"
  ${OrIf} $1 == "$LOCALAPPDATA"
  ${OrIf} $1 == "$APPDATA"
  ${OrIf} $1 == "$PROGRAMFILES"
    MessageBox MB_OK|MB_ICONEXCLAMATION "$(SR_BAD_PATH)"
    Abort
  ${EndIf}
  StrCpy $INSTDIR $1
  ${NSD_GetState} $SRCheck $SRDesktop
  ${NSD_GetState} $SRRun $SRRunChoice
FunctionEnd
Function SereinFinish
  !insertmacro MUI_HEADER_TEXT "$(SR_DONE)" "$(SR_DONE_SUB)"
  nsDialogs::Create 1018
  Pop $SRDialog
  ${If} $SRDialog == error
    Abort
  ${EndIf}
  SetCtlColors $SRDialog 141414 FAFAF8
  ${NSD_CreateLabel} 0 5u 100% 20u "$(SR_KEEP)"
  Pop $0
  SendMessage $0 ${WM_SETFONT} $SRBodyFont 1
  SetCtlColors $0 626262 FAFAF8
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$(SR_CLOSE)"
  GetDlgItem $0 $HWNDPARENT 3
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 2
  ShowWindow $0 ${SW_HIDE}
  ; Align the only remaining action with the right edge, in native scaled coordinates.
  GetDlgItem $0 $HWNDPARENT 2
  System::Call 'user32::GetWindowRect(p r0, @r1)'
  System::Call 'user32::MapWindowPoints(p0, p $HWNDPARENT, p r1, i2)'
  System::Call '*$1(i.r2, i.r3, i.r4, i.r5)'
  IntOp $4 $4 - $2
  IntOp $5 $5 - $3
  GetDlgItem $0 $HWNDPARENT 1
  System::Call 'user32::SetWindowPos(p r0, p0, i r2, i r3, i r4, i r5, i0x14)'
  Call SereinRevealPage
  nsDialogs::Show
  Call SereinStopMotion
FunctionEnd
Function SereinFinishLeave
  Call SereinFreeMotion
  ${If} $SRRunChoice == 1
    Exec '"$INSTDIR\Serein.exe"'
  ${EndIf}
FunctionEnd
Function .onInit
  StrCpy $SRDesktop 1
  StrCpy $SRRunChoice 1
  ReadRegStr $0 HKCU "Software\PULSE" "InstallerLanguage"
  ${If} $0 == 1049
  ${OrIf} $0 == 1058
  ${OrIf} $0 == 1033
    StrCpy $LANGUAGE $0
  ${EndIf}
  StrCpy $SRModule 0
  StrCpy $SRNativeReady 0
  StrCpy $SRMotion 0
  ; Respect Windows client-area animation accessibility setting; static on API failure.
  System::Call 'user32::SystemParametersInfoW(i0x1042,i0,*i.r0,i0) i.r1'
  ${If} $1 != 0
  ${AndIf} $0 != 0
    StrCpy $SRMotion 1
  ${EndIf}
FunctionEnd
Function .onGUIEnd
  Call SereinShutdownMotion
FunctionEnd
Function .onInstSuccess
  IfSilent 0 +2
  Exec '"$INSTDIR\Serein.exe"'
FunctionEnd
Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd
Section "Serein" SecMain
  SectionIn RO
  nsExec::Exec 'taskkill /IM PULSE.exe /F'
  nsExec::Exec 'taskkill /IM Serein.exe /F'
  Sleep 600
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  InitPluginsDir
  SetCompress off
  File "/oname=$PLUGINSDIR\app.7z" "${BUILD}/app.7z"
  SetCompress auto
  Nsis7z::Extract "$PLUGINSDIR\app.7z"
  Delete "$PLUGINSDIR\app.7z"
  IfFileExists "$INSTDIR\Serein.exe" +2 0
    Abort
  WriteUninstaller "$INSTDIR\Uninstall Serein.exe"
  ; Preserve selected icons by renaming existing shortcuts, then the app repairs targets/icons.
  IfFileExists "$SMPROGRAMS\Serein.lnk" sm_done 0
  IfFileExists "$SMPROGRAMS\PULSE.lnk" 0 sm_create
  Rename "$SMPROGRAMS\PULSE.lnk" "$SMPROGRAMS\Serein.lnk"
  Goto sm_done
sm_create:
  CreateShortCut "$SMPROGRAMS\Serein.lnk" "$INSTDIR\Serein.exe" "" "$INSTDIR\Serein.exe" 0
sm_done:
  IfFileExists "$DESKTOP\Serein.lnk" desk_done 0
  IfFileExists "$DESKTOP\PULSE.lnk" 0 desk_create
  Rename "$DESKTOP\PULSE.lnk" "$DESKTOP\Serein.lnk"
  Goto desk_done
desk_create:
  StrCmp $SRDesktop 1 0 desk_done
  CreateShortCut "$DESKTOP\Serein.lnk" "$INSTDIR\Serein.exe" "" "$INSTDIR\Serein.exe" 0
desk_done:
  ; Correct renamed links before first launch, preserving their custom icon.
  FileOpen $0 "$PLUGINSDIR\retarget.vbs" w
  FileWrite $0 'Set sh = CreateObject("WScript.Shell")$\r$\n'
  FileWrite $0 'Set fs = CreateObject("Scripting.FileSystemObject")$\r$\n'
  FileWrite $0 'For Each p In Array("$SMPROGRAMS\Serein.lnk", "$DESKTOP\Serein.lnk")$\r$\n'
  FileWrite $0 'If fs.FileExists(p) Then$\r$\n'
  FileWrite $0 'Set l = sh.CreateShortcut(p)$\r$\n'
  FileWrite $0 'l.TargetPath = "$INSTDIR\Serein.exe"$\r$\n'
  FileWrite $0 'If InStr(1, l.IconLocation, "\PULSE.exe", 1) > 0 Then l.IconLocation = "$INSTDIR\Serein.exe,0"$\r$\n'
  FileWrite $0 'l.Description = "Serein"$\r$\n'
  FileWrite $0 'l.Save$\r$\n'
  FileWrite $0 'End If$\r$\nNext$\r$\n'
  FileClose $0
  nsExec::Exec '"$SYSDIR\cscript.exe" //Nologo "$PLUGINSDIR\retarget.vbs"'
  Delete "$SMPROGRAMS\PULSE.lnk"
  Delete "$DESKTOP\PULSE.lnk"
  Delete "$INSTDIR\PULSE.exe"
  Delete "$INSTDIR\Uninstall PULSE.exe"
  WriteRegStr HKCU "Software\Classes\pulse" "" "URL:Serein track"
  WriteRegStr HKCU "Software\Classes\pulse" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\pulse\DefaultIcon" "" '$\"$INSTDIR\Serein.exe$\",0'
  WriteRegStr HKCU "Software\Classes\pulse\shell\open\command" "" '$\"$INSTDIR\Serein.exe$\" $\"%1$\"'
  WriteRegStr HKCU "Software\Classes\serein" "" "URL:Serein playlist"
  WriteRegStr HKCU "Software\Classes\serein" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\serein\DefaultIcon" "" '$\"$INSTDIR\Serein.exe$\",0'
  WriteRegStr HKCU "Software\Classes\serein\shell\open\command" "" '$\"$INSTDIR\Serein.exe$\" $\"%1$\"'
  WriteRegStr HKCU "Software\PULSE" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\PULSE" "InstallerLanguage" "$LANGUAGE"
  WriteRegStr HKCU "${UKEY}" "DisplayName" "Serein"
  WriteRegStr HKCU "${UKEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UKEY}" "Publisher" "Serein"
  WriteRegStr HKCU "${UKEY}" "DisplayIcon" "$INSTDIR\Serein.exe"
  WriteRegStr HKCU "${UKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UKEY}" "UninstallString" '"$INSTDIR\Uninstall Serein.exe"'
  WriteRegDWORD HKCU "${UKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UKEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /IM PULSE.exe /F'
  nsExec::Exec 'taskkill /IM Serein.exe /F'
  Sleep 600
  Delete "$SMPROGRAMS\PULSE.lnk"
  Delete "$DESKTOP\PULSE.lnk"
  Delete "$SMPROGRAMS\Serein.lnk"
  Delete "$DESKTOP\Serein.lnk"
  ; Remove only this installation's explicitly enabled login item.
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Serein"
  StrCmp $0 '$\"$INSTDIR\Serein.exe$\"' serein_startup_remove
  StrCmp $0 '$INSTDIR\Serein.exe' serein_startup_remove serein_startup_done
  serein_startup_remove:
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Serein"
  serein_startup_done:
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UKEY}"
  ReadRegStr $0 HKCU "Software\Classes\pulse\shell\open\command" ""
  StrCmp $0 '$\"$INSTDIR\Serein.exe$\" $\"%1$\"' 0 +2
  DeleteRegKey HKCU "Software\Classes\pulse"
  ReadRegStr $0 HKCU "Software\Classes\serein\shell\open\command" ""
  StrCmp $0 '$\"$INSTDIR\Serein.exe$\" $\"%1$\"' 0 +2
  DeleteRegKey HKCU "Software\Classes\serein"
  DeleteRegKey HKCU "Software\PULSE"
SectionEnd
