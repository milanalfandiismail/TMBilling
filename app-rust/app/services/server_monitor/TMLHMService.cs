using System;
using System.IO;
using System.Collections.Generic;
using System.Threading;
using LibreHardwareMonitor.Hardware;

partial class Program
{
    static Dictionary<string, long> lastRx = new Dictionary<string, long>();
    static Dictionary<string, long> lastTx = new Dictionary<string, long>();
    static DateTime lastTime = DateTime.UtcNow;
    static int physicalCores = 0;
    static int logicalThreads = Environment.ProcessorCount;

    static void Main(string[] args)
    {
        InitPhysicalCores();
        string baseDir = AppDomain.CurrentDomain.BaseDirectory;
        string tmpDir = Path.GetFullPath(Path.Combine(baseDir, "..", "..", "tmp"));
        if (!Directory.Exists(tmpDir)) Directory.CreateDirectory(tmpDir);
        string jsonPath = Path.Combine(tmpDir, "lhm_metrics.json");

        Console.WriteLine("TMLHMService starting...");

        Computer computer = new Computer
        {
            IsCpuEnabled = true,
            IsGpuEnabled = true,
            IsMotherboardEnabled = false,
            IsMemoryEnabled = true,
            IsNetworkEnabled = false,
            IsStorageEnabled = false
        };
        computer.Open();

        while (true)
        {
            try
            {
                string finalJson = CollectSnapshot(computer);
                WriteMetricsFile(jsonPath, finalJson);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error: " + ex.Message);
            }

            Thread.Sleep(2000);
        }
    }

    static void WriteMetricsFile(string jsonPath, string finalJson)
    {
        string tmpPath = jsonPath + ".tmp";
        File.WriteAllText(tmpPath, finalJson);
        if (File.Exists(jsonPath)) File.Delete(jsonPath);
        File.Move(tmpPath, jsonPath);
    }
}
