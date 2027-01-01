; TMBilling 2.0.10 Server Installer (Inno Setup 6)
#if !FileExists(AddBackslash(SourcePath) + "output\manual\server\tmbilling-server.exe") || !FileExists(AddBackslash(SourcePath) + "output\manual\server\app\services\server_monitor\TMLHMService.exe") || !FileExists(AddBackslash(SourcePath) + "output\manual\server\app\services\server_monitor\LibreHardwareMonitorLib.dll")
  #if Exec(GetEnv('ComSpec'), '/c ""' + RemoveBackslash(SourcePath) + '\build_manual_server.bat""', SourcePath, 1) != 0
    #error "Gagal menjalankan build_manual_server.bat"
  #endif
#endif
#define MyAppName "TMBilling Server"
#ifndef MyAppVersion
  #define MyAppVersion "2.0.10"
#endif
#define MyAppExe "tmbilling-server.exe"

[Setup]
AppId={{8D6E4E2E-1B8A-4D5A-9B01-7D4C52B00001}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=TMBilling
VersionInfoVersion={#MyAppVersion}.0
SetupIconFile=assets\server\app-icon.ico
UninstallDisplayIcon={app}\app-icon.ico
DefaultDirName={autopf}\TMBilling Server
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputDir=output\inno\server
OutputBaseFilename=TMBilling_Server_Setup_v{#MyAppVersion}
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=admin
CloseApplications=yes
RestartApplications=no

[Tasks]
Name: "desktopicon"; Description: "Buat shortcut di Desktop"; GroupDescription: "Opsi Tambahan:"
Name: "autostart"; Description: "Jalankan otomatis saat login Windows"; GroupDescription: "Opsi Tambahan:"
Name: "firewall"; Description: "Buka Windows Firewall TCP untuk Port Server"; GroupDescription: "Opsi Tambahan:"

[Files]
Source: "output\manual\server\tmbilling-server.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "output\manual\server\app\services\server_monitor\*"; DestDir: "{app}\app\services\server_monitor"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "assets\server\app-icon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"; IconFilename: "{app}\app-icon.ico"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"; IconFilename: "{app}\app-icon.ico"; Tasks: desktopicon
Name: "{userstartup}\{#MyAppName}"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"; IconFilename: "{app}\app-icon.ico"; Tasks: autostart

[Run]
Filename: "{app}\{#MyAppExe}"; Parameters: "--init-admin ""{code:GetAdminUser}"" ""{code:GetAdminPass}"""; WorkingDir: "{app}"; Flags: runhidden waituntilterminated
Filename: "netsh.exe"; Parameters: "advfirewall firewall add rule name=""TMBilling Server"" dir=in action=allow protocol=TCP localport={code:GetPort}"; Flags: runhidden waituntilterminated; Tasks: firewall
Filename: "{app}\{#MyAppExe}"; Description: "Jalankan TMBilling Server sekarang"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "taskkill.exe"; Parameters: "/F /IM tmbilling-server.exe"; Flags: runhidden waituntilterminated; RunOnceId: "KillServer"
Filename: "taskkill.exe"; Parameters: "/F /IM TMLHMService.exe"; Flags: runhidden waituntilterminated; RunOnceId: "KillLHM"
Filename: "sc.exe"; Parameters: "stop WinRing0_1_2_0"; Flags: runhidden waituntilterminated; RunOnceId: "StopWinRing0"
Filename: "netsh.exe"; Parameters: "advfirewall firewall delete rule name=""TMBilling Server"""; Flags: runhidden; RunOnceId: "DelFirewall"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\instance\staging_update"
Type: files; Name: "{app}\instance\temp_update.zip"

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

procedure HentikanLhmDanDriver;
var
  ResultCode, I: Integer;
begin
  Exec('taskkill.exe', '/F /IM TMLHMService.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('sc.exe', 'stop WinRing0_1_2_0', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  for I := 1 to 20 do begin
    Exec('cmd.exe', '/c sc query WinRing0_1_2_0 2>nul | find /I "STOPPED" >nul', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    if ResultCode = 0 then Exit;
    Exec('cmd.exe', '/c sc query WinRing0_1_2_0 >nul 2>&1', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    if ResultCode <> 0 then Exit;
    Sleep(500);
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
begin
  Result := '';
  Exec('taskkill.exe', '/F /IM tmbilling-server.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  HentikanLhmDanDriver;
end;

function GetPort(Param: string): string; begin Result := Trim(CfgPage.Values[0]); end;
function GetApiKey(Param: string): string; begin Result := Trim(CfgPage.Values[1]); end;
function GetAdminUser(Param: string): string; begin Result := Trim(CfgPage.Values[2]); end;
function GetAdminPass(Param: string): string; begin Result := CfgPage.Values[3]; end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Lines, Baru: TArrayOfString;
  I, N: Integer;
  Line: string;
begin
  if CurStep = ssPostInstall then begin
    SetArrayLength(Baru, 0);
    if LoadStringsFromFile(ExpandConstant('{app}\.env'), Lines) then
      for I := 0 to GetArrayLength(Lines) - 1 do begin
        Line := Lines[I];
        if (Pos('PORT=', Line) <> 1) and (Pos('CLIENT_API_KEY=', Line) <> 1) then begin
          N := GetArrayLength(Baru);
          SetArrayLength(Baru, N + 1);
          Baru[N] := Line;
        end;
      end;
    N := GetArrayLength(Baru);
    SetArrayLength(Baru, N + 2);
    Baru[N] := 'PORT=' + GetPort('');
    Baru[N + 1] := 'CLIENT_API_KEY=' + GetApiKey('');
    SaveStringsToFile(ExpandConstant('{app}\.env'), Baru, False);
    RegDeleteValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'TMBillingServer');
  end;
end;

function IsFullKeepDir(const Rel: string): Boolean;
var
  S: string;
begin
  S := Lowercase(Rel);
  Result := (S = 'backups');
end;

function IsKeepAncestor(const Rel: string): Boolean;
var
  S: string;
begin
  S := Lowercase(Rel);
  Result := (S = 'instance');
end;

function IsKeepFile(const Rel: string): Boolean;
var
  S: string;
begin
  S := Lowercase(Rel);
  Result := (S = '.env') or ((Pos('\', S) = 0) and (Copy(S, 1, 8) = 'unins000')) or ((Copy(S, 1, 18) = 'instance\warnet.db') and (Pos('\', Copy(S, 19, Length(S))) = 0));
end;

procedure CleanupDir(const Dir, Rel: string);
var
  FindRec: TFindRec;
  Full, ChildRel: string;
begin
  if FindFirst(AddBackslash(Dir) + '*', FindRec) then begin
    repeat
      if (FindRec.Name <> '.') and (FindRec.Name <> '..') then begin
        Full := AddBackslash(Dir) + FindRec.Name;
        if Rel = '' then
          ChildRel := FindRec.Name
        else
          ChildRel := Rel + '\' + FindRec.Name;
        if (FindRec.Attributes and FILE_ATTRIBUTE_DIRECTORY) <> 0 then begin
          if not IsFullKeepDir(ChildRel) then begin
            if IsKeepAncestor(ChildRel) then
              CleanupDir(Full, ChildRel)
            else
              DelTree(Full, True, True, True);
          end;
        end else begin
          if not IsKeepFile(ChildRel) then
            DeleteFile(Full);
        end;
      end;
    until not FindNext(FindRec);
    FindClose(FindRec);
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then
    HentikanLhmDanDriver;
  if CurUninstallStep = usPostUninstall then
    CleanupDir(ExpandConstant('{app}'), '');
end;
