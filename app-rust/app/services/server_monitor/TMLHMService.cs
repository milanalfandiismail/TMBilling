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
    const string NAMA_EVENT_STOP = @"Local\TMBilling_TMLHMService_Stop";

    static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--stop")
        {
            try
            {
                using (EventWaitHandle sinyal = EventWaitHandle.OpenExisting(NAMA_EVENT_STOP))
                {
                    sinyal.Set();
                }
            }
            catch (WaitHandleCannotBeOpenedException)
            {
                // Tidak ada instance berjalan: sudah dalam keadaan berhenti.
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error: " + ex.Message);
                Environment.ExitCode = 1;
            }
            return;
        }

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
        EventWaitHandle stop = null;
        try
        {
            stop = new EventWaitHandle(false, EventResetMode.ManualReset, NAMA_EVENT_STOP);
            computer.Open();
            while (!stop.WaitOne(2000))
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
            }
        }
        finally
        {
            try
            {
                computer.Close();
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error: " + ex.Message);
            }
            if (stop != null) stop.Dispose();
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
