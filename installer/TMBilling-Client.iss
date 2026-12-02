; TMBilling 2.0.4 Client Installer (Inno Setup 6)
#ifnexist "output\manual\client\TMBilling.exe"
  #if Exec(GetEnv('ComSpec'), '/c ""' + RemoveBackslash(SourcePath) + '\build_manual_client.bat""', SourcePath, 1) != 0
    #error "Gagal menjalankan build_manual_client.bat"
  #endif
#endif
#define MyAppName "TMBilling Client"
#define MyAppVersion "2.0.4"

[Setup]
AppId={{8D6E4E2E-1B8A-4D5A-9B01-7D4C52B00002}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
DefaultDirName={autopf}\TMBilling
DisableProgramGroupPage=yes
OutputDir=output\inno\client
OutputBaseFilename=TMBilling-Client-Setup
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=admin
Uninstallable=no

[Tasks]
Name: "autostart"; Description: "Aktifkan auto-start MGCTM.exe (menjaga TMBilling, TMMonitor, mtm)"; GroupDescription: "Opsi Tambahan:"
Name: "tightvnc"; Description: "Install & jalankan service TightVNC untuk Remote VNC"; GroupDescription: "Opsi Tambahan:"
Name: "firewall"; Description: "Buka Windows Firewall untuk TightVNC & Client"; GroupDescription: "Opsi Tambahan:"

[Files]
Source: "output\manual\client\*.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.sys"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\*.reg"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\client\TightVNC\*"; DestDir: "{app}\TightVNC"; Flags: ignoreversion recursesubdirs createallsubdirs

[Registry]
Root: HKLM; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "TMBillingMGCTM"; ValueData: """{app}\MGCTM.exe"""; Tasks: autostart

[Run]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\write_config.ps1"" -InstallDir ""{app}"" -ServerUrl ""{code:GetServerUrl}"" -ApiKey ""{code:GetApiKey}"" -EmergencyUser ""{code:GetEmergencyUser}"" -EmergencyToken ""{code:GetEmergencyToken}"""; Flags: runhidden waituntilterminated
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\write_hashes.ps1"" -InstallDir ""{app}"" -IsAdmin ""1"""; Flags: runhidden waituntilterminated
Filename: "{app}\allow_firewall.bat"; Flags: runhidden waituntilterminated; Tasks: firewall
Filename: "{app}\TightVNC\tvnserver.exe"; Parameters: "-install -silent"; Flags: runhidden waituntilterminated; Tasks: tightvnc
Filename: "reg.exe"; Parameters: "import ""{app}\tightvnc_settings.reg"""; Flags: runhidden waituntilterminated; Tasks: tightvnc
Filename: "net.exe"; Parameters: "start tvnserver"; Flags: runhidden waituntilterminated; Tasks: tightvnc
Filename: "{app}\MGCTM.exe"; Description: "Jalankan TMBilling Client (MGCTM) sekarang"; Flags: nowait postinstall skipifsilent

[Code]
var
  CfgPage: TInputQueryWizardPage;

procedure InitializeWizard;
begin
  CfgPage := CreateInputQueryPage(wpSelectTasks, 'Konfigurasi Client', 'Masukkan alamat server, API key, dan kredensial darurat lokal.', '');
  CfgPage.Add('Server URL (mis. http://192.168.1.10:7015):', False);
  CfgPage.Add('CLIENT_API_KEY:', False);
  CfgPage.Add('Emergency Username:', False);
  CfgPage.Add('Emergency Token:', True);
  CfgPage.Values[0] := ExpandConstant('{param:SERVERURL|}');
  CfgPage.Values[1] := ExpandConstant('{param:APIKEY|}');
  CfgPage.Values[2] := ExpandConstant('{param:EMERGENCYUSER|}');
  CfgPage.Values[3] := ExpandConstant('{param:EMERGENCYTOKEN|}');
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = CfgPage.ID then begin
    if (Trim(CfgPage.Values[0]) = '') or (Trim(CfgPage.Values[1]) = '') or (Trim(CfgPage.Values[2]) = '') or (CfgPage.Values[3] = '') then begin
      MsgBox('Server URL, CLIENT_API_KEY, Emergency Username, dan Emergency Token wajib diisi.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

function GetServerUrl(Param: string): string; begin Result := Trim(CfgPage.Values[0]); end;
function GetApiKey(Param: string): string; begin Result := Trim(CfgPage.Values[1]); end;
function GetEmergencyUser(Param: string): string; begin Result := Trim(CfgPage.Values[2]); end;
function GetEmergencyToken(Param: string): string; begin Result := CfgPage.Values[3]; end;
