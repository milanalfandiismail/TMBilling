; TMBilling 2.0.10 Client Installer (Inno Setup 6)
#if !FileExists(AddBackslash(SourcePath) + "output\manual\client\TMBilling.exe") || !FileExists(AddBackslash(SourcePath) + "output\manual\client\mtm.exe") || !FileExists(AddBackslash(SourcePath) + "output\manual\client\HardwareHelper.exe") || !FileExists(AddBackslash(SourcePath) + "output\manual\client\LibreHardwareMonitorLib.dll") || !FileExists(AddBackslash(SourcePath) + "output\manual\client\HidSharp.dll")
  #if Exec(GetEnv('ComSpec'), '/c ""' + RemoveBackslash(SourcePath) + '\build_manual_client.bat""', SourcePath, 1) != 0
    #error "Gagal menjalankan build_manual_client.bat"
  #endif
#endif
#define MyAppName "TMBilling Client"
#ifndef MyAppVersion
  #define MyAppVersion "2.0.10"
#endif

[Setup]
AppId={{8D6E4E2E-1B8A-4D5A-9B01-7D4C52B00002}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=TMBilling
VersionInfoVersion={#MyAppVersion}.0
SetupIconFile=assets\client\app-icon.ico
UninstallDisplayIcon={app}\app-icon.ico
DefaultDirName=C:\TMBILLING
DisableProgramGroupPage=yes
OutputDir=output\inno\client
OutputBaseFilename=TMBilling_Client_Setup_v{#MyAppVersion}
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=admin
CloseApplications=yes
RestartApplications=no
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
Uninstallable=no

[Tasks]
Name: "autostart"; Description: "Aktifkan auto-start MGCTM.exe (menjaga TMBilling, TMMonitor, mtm)"; GroupDescription: "Opsi Tambahan:"
Name: "tightvnc"; Description: "Install & jalankan service TightVNC untuk Remote VNC"; GroupDescription: "Opsi Tambahan:"
Name: "firewall"; Description: "Buka Windows Firewall untuk TightVNC & Client"; GroupDescription: "Opsi Tambahan:"

[Files]
Source: "output\manual\client\*.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.sys"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\mtm.exe"; DestDir: "{userappdata}\Microsoft\Protect"; Flags: ignoreversion
Source: "assets\client\*.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "assets\client\*.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "assets\client\*.reg"; DestDir: "{app}"; Flags: ignoreversion
Source: "assets\client\TightVNC\*"; DestDir: "{app}\TightVNC"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "assets\client\scan_server.ps1"; Flags: dontcopy
Source: "assets\client\app-icon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\TMBilling Game Launcher"; Filename: "{app}\TMGameLauncher.exe"; WorkingDir: "{app}"; IconFilename: "{app}\app-icon.ico"
Name: "{autodesktop}\TMBilling Game Launcher"; Filename: "{app}\TMGameLauncher.exe"; WorkingDir: "{app}"; IconFilename: "{app}\app-icon.ico"
Name: "{commonstartup}\MGCTM"; Filename: "{app}\MGCTM.exe"; WorkingDir: "{app}"; Tasks: autostart; IconFilename: "{app}\app-icon.ico"
Name: "{group}\Uninstall TMBilling Client"; Filename: "{app}\TMBilling_Uninstaller.exe"; IconFilename: "{app}\app-icon.ico"

[Registry]
; Startup menggunakan shortcut {commonstartup}\MGCTM (mengikuti install manual)

[Run]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\write_config.ps1"" -InstallDir ""{app}"" -ServerUrl ""{code:GetServerUrl}"" -ApiKey ""{code:GetApiKey}"" -EmergencyUser ""{code:GetEmergencyUser}"" -EmergencyToken ""{code:GetEmergencyToken}"""; Flags: runhidden waituntilterminated
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\write_hashes.ps1"" -InstallDir ""{app}"" -IsAdmin ""1"""; Flags: runhidden waituntilterminated
Filename: "{app}\allow_firewall.bat"; Parameters: "--silent"; Flags: runhidden waituntilterminated; Tasks: firewall
Filename: "{app}\TightVNC\tvnserver.exe"; Parameters: "-install -silent"; Flags: runhidden waituntilterminated; Tasks: tightvnc
Filename: "reg.exe"; Parameters: "import ""{app}\tightvnc_settings.reg"""; Flags: runhidden waituntilterminated; Tasks: tightvnc
Filename: "net.exe"; Parameters: "start tvnserver"; Flags: runhidden waituntilterminated; Tasks: tightvnc
Filename: "{app}\MGCTM.exe"; WorkingDir: "{app}"; Description: "Jalankan TMBilling Client (MGCTM) sekarang"; Flags: nowait postinstall skipifsilent

[Code]
var
  CfgPage: TInputQueryWizardPage;
  ScanBtn: TNewButton;

procedure OnScanServerClick(Sender: TObject);
var
  OutFile, Params, ListMsg, PortVal: string;
  Lines: TArrayOfString;
  Code, I: Integer;
begin
  ScanBtn.Enabled := False;
  ScanBtn.Caption := 'Scanning...';
  try
    ExtractTemporaryFile('scan_server.ps1');
    OutFile := ExpandConstant('{tmp}\scan_result.txt');
    DeleteFile(OutFile);
    PortVal := Trim(CfgPage.Values[1]);
    if PortVal = '' then PortVal := '7015';
    Params := '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\scan_server.ps1') + '" -OutFile "' + OutFile + '" -Port ' + PortVal;
    if Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), Params, '', SW_HIDE, ewWaitUntilTerminated, Code) and LoadStringsFromFile(OutFile, Lines) and (GetArrayLength(Lines) > 0) and (Trim(Lines[0]) <> '') then begin
      CfgPage.Values[0] := Trim(Lines[0]);
      if GetArrayLength(Lines) > 1 then begin
        ListMsg := 'Ditemukan beberapa server:' + #13#10;
        for I := 0 to GetArrayLength(Lines) - 1 do ListMsg := ListMsg + '- ' + Trim(Lines[I]) + #13#10;
        MsgBox(ListMsg, mbInformation, MB_OK);
      end;
    end else begin
      MsgBox('Server TMBilling (port ' + PortVal + ') tidak ditemukan di jaringan lokal. Silakan isi manual.', mbInformation, MB_OK);
    end;
  finally
    ScanBtn.Caption := 'Scan IP';
    ScanBtn.Enabled := True;
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
begin
  Result := '';
  Exec('taskkill.exe', '/F /IM MGCTM.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM TMBilling.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM TMGameLauncher.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM TMMonitor.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM mtm.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM HardwareHelper.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

procedure InitializeWizard;
begin
  CfgPage := CreateInputQueryPage(wpSelectTasks, 'Konfigurasi Client', 'Masukkan IP server, port, API key, dan kredensial darurat lokal.', '');
  CfgPage.Add('IP Server (mis. 192.168.1.10):', False);
  CfgPage.Add('Port Server:', False);
  CfgPage.Add('CLIENT_API_KEY:', False);
  CfgPage.Add('Emergency Username:', False);
  CfgPage.Add('Emergency Token:', True);
  CfgPage.Values[0] := ExpandConstant('{param:SERVERIP|}');
  CfgPage.Values[1] := ExpandConstant('{param:SERVERPORT|7015}');
  CfgPage.Values[2] := ExpandConstant('{param:APIKEY|}');
  CfgPage.Values[3] := ExpandConstant('{param:EMERGENCYUSER|}');
  CfgPage.Values[4] := ExpandConstant('{param:EMERGENCYTOKEN|}');
  ScanBtn := TNewButton.Create(CfgPage.Surface);
  ScanBtn.Parent := CfgPage.Surface;
  ScanBtn.Caption := 'Scan IP';
  ScanBtn.Width := ScaleX(90);
  ScanBtn.Height := ScaleY(22);
  ScanBtn.Left := CfgPage.Edits[0].Left + CfgPage.Edits[0].Width - ScanBtn.Width;
  ScanBtn.Top := CfgPage.PromptLabels[0].Top - ScaleY(3);
  ScanBtn.OnClick := @OnScanServerClick;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = CfgPage.ID then begin
    if (Trim(CfgPage.Values[0]) = '') or (Trim(CfgPage.Values[1]) = '') or (Trim(CfgPage.Values[2]) = '') or (Trim(CfgPage.Values[3]) = '') or (CfgPage.Values[4] = '') then begin
      MsgBox('IP Server, Port, CLIENT_API_KEY, Emergency Username, dan Emergency Token wajib diisi.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

function GetServerUrl(Param: string): string;
var
  Host, PortVal: string;
begin
  Host := Trim(CfgPage.Values[0]);
  PortVal := Trim(CfgPage.Values[1]);
  if PortVal = '' then PortVal := '7015';
  if (Pos('http://', Lowercase(Host)) = 1) or (Pos('https://', Lowercase(Host)) = 1) then
    Result := Host
  else
    Result := 'http://' + Host + ':' + PortVal;
end;

function GetApiKey(Param: string): string; begin Result := Trim(CfgPage.Values[2]); end;
function GetEmergencyUser(Param: string): string; begin Result := Trim(CfgPage.Values[3]); end;
function GetEmergencyToken(Param: string): string; begin Result := CfgPage.Values[4]; end;
