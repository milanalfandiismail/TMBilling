using System;
using System.IO;
using System.Globalization;

partial class Program
{
    static void PrepareSysAttributes()
    {
        try
        {
            // Reset atribut .sys ke Normal sebelum open agar LibreHardwareMonitor tidak error jika sebelumnya terkunci
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            foreach (string sysFile in Directory.GetFiles(baseDir, "*.sys"))
            {
                File.SetAttributes(sysFile, FileAttributes.Normal);
            }
        }
        catch { }
    }

    static void RestoreSysReadOnly()
    {
        try
        {
            // Kembalikan ke ReadOnly agar file driver tidak dihapus saat computer.Close() / exit
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            foreach (string sysFile in Directory.GetFiles(baseDir, "*.sys"))
            {
                File.SetAttributes(sysFile, File.GetAttributes(sysFile) | FileAttributes.ReadOnly);
            }
        }
        catch { }
    }

    static string BuildJson(float cpuLoad, float cpuTemp, float gpuTemp, string ramInfo, string staticMotherboard, string staticCpuName, string staticGpuName)
    {
        return "{\"CpuUsage\":" + cpuLoad.ToString(CultureInfo.InvariantCulture) + 
            ",\"CpuTemp\":" + cpuTemp.ToString(CultureInfo.InvariantCulture) + 
            ",\"GpuTemp\":" + gpuTemp.ToString(CultureInfo.InvariantCulture) + 
            ",\"TotalRam\":\"" + ramInfo + 
            "\",\"Motherboard\":\"" + staticMotherboard.Replace("\"", "\\\"") + 
            "\",\"CpuName\":\"" + staticCpuName.Replace("\"", "\\\"") + 
            "\",\"GpuName\":\"" + staticGpuName.Replace("\"", "\\\"") + "\"" +
            "}";
    }

    static void WriteTempJson(string json)
    {
        try
        {
            string tempFile = "hardware_temp.json.tmp";
            string targetFile = "hardware_temp.json";
            File.WriteAllText(tempFile, json);
            if (File.Exists(targetFile)) File.Delete(targetFile);
            File.Move(tempFile, targetFile);
        }
        catch { }
    }

    static void ReadInterval(ref int cachedIntervalMs, ref DateTime lastIntervalFileTime)
    {
        // Baca interval dinamis HANYA jika file hardware_interval.txt berubah timestamp-nya!
        try
        {
            if (File.Exists("hardware_interval.txt"))
            {
                DateTime writeTime = File.GetLastWriteTimeUtc("hardware_interval.txt");
                if (writeTime != lastIntervalFileTime)
                {
                    lastIntervalFileTime = writeTime;
                    string raw = File.ReadAllText("hardware_interval.txt").Trim();
                    int parsedSec;
                    if (int.TryParse(raw, out parsedSec) && parsedSec >= 1 && parsedSec <= 60)
                    {
                        cachedIntervalMs = parsedSec * 1000;
                    }
                }
            }
        }
        catch { }
    }
}
