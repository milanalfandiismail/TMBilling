; TMBilling 2.0.4 Server Installer (Inno Setup 6)
#ifnexist "output\manual\server\tmbilling-server.exe"
  #if Exec(GetEnv('ComSpec'), '/c ""' + RemoveBackslash(SourcePath) + '\build_manual_server.bat""', SourcePath, 1) != 0
    #error "Gagal menjalankan build_manual_server.bat"
  #endif
#endif
#define MyAppName "TMBilling Server"
#define MyAppVersion "2.0.4"
#define MyAppExe "tmbilling-server.exe"

[Setup]
AppId={{8D6E4E2E-1B8A-4D5A-9B01-7D4C52B00001}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
DefaultDirName={autopf}\TMBilling Server
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputDir=output\inno\server
OutputBaseFilename=TMBilling_Server_Setup_v{#MyAppVersion}
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=admin

[Tasks]
Name: "desktopicon"; Description: "Buat shortcut di Desktop"; GroupDescription: "Opsi Tambahan:"
Name: "autostart"; Description: "Jalankan otomatis saat login Windows"; GroupDescription: "Opsi Tambahan:"
Name: "firewall"; Description: "Buka Windows Firewall TCP untuk Port Server"; GroupDescription: "Opsi Tambahan:"

[Files]
Source: "output\manual\server\tmbilling-server.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\server\app\services\server_monitor\*"; DestDir: "{app}\app\services\server_monitor"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "TMBillingServer"; ValueData: """{app}\{#MyAppExe}"""; Flags: uninsdeletevalue; Tasks: autostart

[Run]
Filename: "{app}\{#MyAppExe}"; Parameters: "--init-admin ""{code:GetAdminUser}"" ""{code:GetAdminPass}"""; WorkingDir: "{app}"; Flags: runhidden waituntilterminated
Filename: "netsh.exe"; Parameters: "advfirewall firewall add rule name=""TMBilling Server"" dir=in action=allow protocol=TCP localport={code:GetPort}"; Flags: runhidden waituntilterminated; Tasks: firewall
Filename: "{app}\{#MyAppExe}"; Description: "Jalankan TMBilling Server sekarang"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "taskkill.exe"; Parameters: "/F /IM tmbilling-server.exe"; Flags: runhidden; RunOnceId: "KillServer"
Filename: "taskkill.exe"; Parameters: "/F /IM TMLHMService.exe"; Flags: runhidden; RunOnceId: "KillLHM"
Filename: "netsh.exe"; Parameters: "advfirewall firewall delete rule name=""TMBilling Server"""; Flags: runhidden; RunOnceId: "DelFirewall"

[UninstallDelete]
Type: filesandordirs; Name: "{app}"

[Code]
var
  CfgPage: TInputQueryWizardPage;

function GenRandomHex32: string;
var
  I: Integer;
  Chars: string;
begin
  Chars := '0123456789abcdef';
  Result := '';
  for I := 1 to 32 do
    Result := Result + Chars[Random(16) + 1];
end;

procedure InitializeWizard;
begin
  CfgPage := CreateInputQueryPage(wpSelectTasks, 'Konfigurasi Server', 'Atur port, CLIENT_API_KEY, dan akun admin awal.', '');
  CfgPage.Add('Port Server:', False);
  CfgPage.Add('CLIENT_API_KEY (salin ke Client):', False);
  CfgPage.Add('Admin Username:', False);
  CfgPage.Add('Admin Password:', True);
  CfgPage.Values[0] := ExpandConstant('{param:PORT|7015}');
  CfgPage.Values[1] := ExpandConstant('{param:APIKEY|}');
  if CfgPage.Values[1] = '' then CfgPage.Values[1] := GenRandomHex32;
  CfgPage.Values[2] := ExpandConstant('{param:ADMINUSER|admin}');
  CfgPage.Values[3] := ExpandConstant('{param:ADMINPASS|}');
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = CfgPage.ID then begin
    if (Trim(CfgPage.Values[0]) = '') or (Trim(CfgPage.Values[1]) = '') or (Trim(CfgPage.Values[2]) = '') or (CfgPage.Values[3] = '') then begin
      MsgBox('Port, CLIENT_API_KEY, Admin Username, dan Admin Password wajib diisi.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

function GetPort(Param: string): string; begin Result := Trim(CfgPage.Values[0]); end;
function GetApiKey(Param: string): string; begin Result := Trim(CfgPage.Values[1]); end;
function GetAdminUser(Param: string): string; begin Result := Trim(CfgPage.Values[2]); end;
function GetAdminPass(Param: string): string; begin Result := CfgPage.Values[3]; end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  EnvText: string;
begin
  if CurStep = ssPostInstall then begin
    EnvText := 'PORT=' + GetPort('') + #13#10 + 'CLIENT_API_KEY=' + GetApiKey('') + #13#10;
    SaveStringToFile(ExpandConstant('{app}\.env'), EnvText, False);
  end;
end;
