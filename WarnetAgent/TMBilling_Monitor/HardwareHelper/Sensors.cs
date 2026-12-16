using System;
using System.Linq;
using LibreHardwareMonitor.Hardware;

partial class Program
{
    static void ReadSensors(Computer computer, out float cpuLoad, out float cpuTemp, out float gpuTemp, out string ramInfo)
    {
        float loadValue = 0;
        float tempValue = 0;
        float gpuTempValue = 0;
        string ramValue = "0 GB";

        foreach (IHardware hardware in computer.Hardware)
        {
            try
            {
                hardware.Update();

                // 1. Baca CPU Load & Temp
                if (hardware.HardwareType == HardwareType.Cpu)
                {
                    var loadSensor = hardware.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Load && s.Name.Contains("Total"));
                    if (loadSensor != null) loadValue = loadSensor.Value.GetValueOrDefault();

                    var tempSensor = hardware.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature && (s.Name.Contains("Package") || s.Name.Contains("Tdie"))) 
                                  ?? hardware.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature && s.Name.Contains("Core"));

                    if (tempSensor != null) tempValue = tempSensor.Value.GetValueOrDefault();
                }

                // 2. Baca GPU Temp
                if (hardware.HardwareType.ToString().Contains("Gpu"))
                {
                    var gpuSensor = hardware.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature && s.Name.Contains("Core"));
                    if (gpuSensor != null) gpuTempValue = gpuSensor.Value.GetValueOrDefault();
                }

                // 3. Baca Memory (RAM)
                if (hardware.HardwareType == HardwareType.Memory)
                {
                    var usedSensor = hardware.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Data && s.Name.Contains("Used"));
                    var availSensor = hardware.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Data && s.Name.Contains("Available"));

                    if (usedSensor != null && availSensor != null)
                    {
                        float totalRamGb = usedSensor.Value.GetValueOrDefault() + availSensor.Value.GetValueOrDefault();
                        ramValue = Math.Round(totalRamGb, 1) + " GB";
                    }
                }
            }
            catch { }
        }

        cpuLoad = loadValue;
        cpuTemp = tempValue;
        gpuTemp = gpuTempValue;
        ramInfo = ramValue;
    }
}
