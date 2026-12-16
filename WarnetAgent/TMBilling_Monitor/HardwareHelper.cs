using System;
using System.IO;
using System.Linq;
using System.Globalization;
using System.Threading;
using LibreHardwareMonitor.Hardware;

partial class Program
{
    static void Main(string[] args)
    {
        // Paksa format bahasa Inggris untuk angka desimal (.) agar parsing Rust tidak pecah
        Thread.CurrentThread.CurrentCulture = CultureInfo.InvariantCulture;

        bool daemonMode = args != null && args.Any(a => a.Equals("--daemon", StringComparison.OrdinalIgnoreCase) || a.Equals("--loop", StringComparison.OrdinalIgnoreCase));

        Computer computer = new Computer
        {
            IsCpuEnabled = true,
            IsGpuEnabled = true,
            IsMemoryEnabled = true,
            IsMotherboardEnabled = true
        };

        try
        {
            PrepareSysAttributes();
            computer.Open();
            RestoreSysReadOnly();

            string staticMotherboard = "Unknown";
            string staticCpuName = "Unknown";
            string staticGpuName = "Unknown";
            ResolveSpecs(computer, ref staticMotherboard, ref staticCpuName, ref staticGpuName);

            int cachedIntervalMs = 1000;
            DateTime lastIntervalFileTime = DateTime.MinValue;

            do
            {
                if (daemonMode && (staticMotherboard == "Unknown" || staticCpuName == "Unknown" || staticGpuName == "Unknown"))
                {
                    ResolveSpecs(computer, ref staticMotherboard, ref staticCpuName, ref staticGpuName);
                }

                float cpuLoad = 0;
                float cpuTemp = 0;
                float gpuTemp = 0;
                string ramInfo = "0 GB";
                ReadSensors(computer, out cpuLoad, out cpuTemp, out gpuTemp, out ramInfo);

                string json = BuildJson(cpuLoad, cpuTemp, gpuTemp, ramInfo, staticMotherboard, staticCpuName, staticGpuName);

                if (daemonMode)
                {
                    WriteTempJson(json);
                    ReadInterval(ref cachedIntervalMs, ref lastIntervalFileTime);
                    Thread.Sleep(cachedIntervalMs);
                }
                else
                {
                    Console.WriteLine(json);
                    break;
                }
            } while (daemonMode);

            computer.Close();
        }
        catch (Exception)
        {
            // Abaikan error secara aman
        }
    }
}
