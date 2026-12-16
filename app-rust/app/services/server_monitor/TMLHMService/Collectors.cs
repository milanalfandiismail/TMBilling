using System;
using System.IO;
using System.Collections.Generic;
using System.Linq;
using System.Globalization;
using System.Management;
using LibreHardwareMonitor.Hardware;

partial class Program
{
    static void InitPhysicalCores()
    {
        try
        {
            foreach (var item in new ManagementObjectSearcher("Select NumberOfCores from Win32_Processor").Get())
            {
                physicalCores += int.Parse(item["NumberOfCores"].ToString());
            }
        }
        catch
        {
            physicalCores = Environment.ProcessorCount;
        }
    }

    static string CollectSnapshot(Computer computer)
    {
        string cpuName = "Unknown";
        float cpuPercent = 0;
        float cpuTemp = 0;
        float cpuFreq = 0;

        var gpuList = new List<string>();

        float ramTotalGb = 0;
        float ramUsedGb = 0;

        foreach (IHardware hw in computer.Hardware)
        {
            hw.Update();
            if (hw.HardwareType == HardwareType.Cpu)
            {
                cpuName = hw.Name;
                var load = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Load && s.Name.Contains("Total"));
                if (load != null && load.Value.HasValue) cpuPercent = load.Value.Value;

                var temp = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature && s.Name.Contains("Package"));
                if (temp == null) temp = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature);
                if (temp != null && temp.Value.HasValue) cpuTemp = temp.Value.Value;

                var clock = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Clock);
                if (clock != null && clock.Value.HasValue) cpuFreq = clock.Value.Value;
            }

            if (hw.HardwareType == HardwareType.GpuNvidia || hw.HardwareType == HardwareType.GpuAmd)
            {
                float gLoad = 0, gTemp = 0, gMemTot = 0, gMemUse = 0;
                var gloadS = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Load && s.Name.Contains("Core"));
                if (gloadS != null && gloadS.Value.HasValue) gLoad = gloadS.Value.Value;

                var gtempS = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature && s.Name.Contains("Core"));
                if (gtempS != null && gtempS.Value.HasValue) gTemp = gtempS.Value.Value;

                var gmTot = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.SmallData && (s.Name.Contains("Memory Total") || s.Name.Contains("Memory Dedicated")));
                if (gmTot != null && gmTot.Value.HasValue) gMemTot = gmTot.Value.Value;

                var gmUse = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.SmallData && s.Name.Contains("Memory Used"));
                if (gmUse != null && gmUse.Value.HasValue) gMemUse = gmUse.Value.Value;

                gpuList.Add(FormatGpuJson(hw.Name, gLoad, gMemUse, gMemTot, gTemp));
            }

            if (hw.HardwareType == HardwareType.Memory)
            {
                var mTot = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Data && s.Name == "Memory Used");
                var mFree = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Data && s.Name == "Memory Available");
                if (mTot != null && mTot.Value.HasValue) ramUsedGb = mTot.Value.Value;
                if (mFree != null && mFree.Value.HasValue) ramTotalGb = ramUsedGb + mFree.Value.Value;
            }
        }

        var diskList = CollectDisks();

        DateTime now = DateTime.UtcNow;
        double seconds = (now - lastTime).TotalSeconds;
        lastTime = now;
        var nicList = CollectNics(seconds);

        long ramTotalBytes = (long)(ramTotalGb * 1024 * 1024 * 1024);
        long ramUsedBytes = (long)(ramUsedGb * 1024 * 1024 * 1024);
        long ramFreeBytes = ramTotalBytes - ramUsedBytes;
        float ramPct = ramTotalBytes > 0 ? (ramUsedBytes * 100f / ramTotalBytes) : 0;

        return BuildFinalJson(
            DateTimeOffset.UtcNow.ToUnixTimeSeconds(),
            cpuName, cpuPercent, cpuFreq, cpuTemp,
            ramTotalBytes, ramUsedBytes, ramFreeBytes, ramPct,
            diskList, nicList, gpuList);
    }

    static List<string> CollectDisks()
    {
        var diskList = new List<string>();
        foreach (var drive in DriveInfo.GetDrives())
        {
            if (drive.IsReady && drive.DriveType != DriveType.CDRom)
            {
                long total = drive.TotalSize;
                long free = drive.TotalFreeSpace;
                long used = total - free;
                float pct = total > 0 ? (used * 100f / total) : 0;
                string dJson = string.Format("{{\"device\": {0}, \"mountpoint\": {1}, \"fstype\": {2}, \"total\": {3}, \"used\": {4}, \"free\": {5}, \"percent\": {6}}}",
                    JsonStr(drive.Name),
                    JsonStr(drive.Name),
                    JsonStr(drive.DriveFormat),
                    total,
                    used,
                    free,
                    pct.ToString(CultureInfo.InvariantCulture));
                diskList.Add(dJson);
            }
        }
        return diskList;
    }
}
