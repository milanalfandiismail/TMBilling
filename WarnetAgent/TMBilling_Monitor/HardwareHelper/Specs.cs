using System;
using System.Linq;
using LibreHardwareMonitor.Hardware;

partial class Program
{
    static void ResolveSpecs(Computer computer, ref string staticMotherboard, ref string staticCpuName, ref string staticGpuName)
    {
        foreach (IHardware hardware in computer.Hardware)
        {
            try
            {
                hardware.Update();
                if (hardware.HardwareType == HardwareType.Motherboard && !string.IsNullOrWhiteSpace(hardware.Name))
                {
                    string moboName = hardware.Name.Trim();
                    if (staticMotherboard == "Unknown" || !moboName.Equals("Motherboard", StringComparison.OrdinalIgnoreCase))
                    {
                        staticMotherboard = moboName;
                    }
                }
                else if (hardware.HardwareType == HardwareType.Cpu && !string.IsNullOrWhiteSpace(hardware.Name))
                {
                    staticCpuName = hardware.Name.Trim();
                }
                else if (hardware.HardwareType.ToString().Contains("Gpu") && !string.IsNullOrWhiteSpace(hardware.Name))
                {
                    string gName = hardware.Name.Trim();
                    bool isDedicated = hardware.HardwareType == HardwareType.GpuNvidia 
                                    || hardware.HardwareType == HardwareType.GpuAmd 
                                    || gName.IndexOf("GeForce", StringComparison.OrdinalIgnoreCase) >= 0 
                                    || gName.IndexOf("Radeon", StringComparison.OrdinalIgnoreCase) >= 0 
                                    || gName.IndexOf("NVIDIA", StringComparison.OrdinalIgnoreCase) >= 0 
                                    || gName.IndexOf("RTX", StringComparison.OrdinalIgnoreCase) >= 0 
                                    || gName.IndexOf("GTX", StringComparison.OrdinalIgnoreCase) >= 0 
                                    || gName.IndexOf("Arc", StringComparison.OrdinalIgnoreCase) >= 0;

                    if (isDedicated || staticGpuName == "Unknown" || string.IsNullOrWhiteSpace(staticGpuName))
                    {
                        staticGpuName = gName;
                    }
                }
            }
            catch { }
        }
    }
}
