using System;
using System.Collections.Generic;
using System.Globalization;

partial class Program
{
    static string JsonStr(string s)
    {
        if (s == null) return "\"\"";
        var sb = new System.Text.StringBuilder("\"");
        foreach (char c in s)
        {
            switch (c)
            {
                case '\\': sb.Append("\\\\"); break;
                case '"': sb.Append("\\\""); break;
                case '\n': sb.Append("\\n"); break;
                case '\r': sb.Append("\\r"); break;
                case '\t': sb.Append("\\t"); break;
                default:
                    if (c < ' ') sb.Append("\\u" + ((int)c).ToString("x4"));
                    else sb.Append(c);
                    break;
            }
        }
        sb.Append('"');
        return sb.ToString();
    }

    static string FormatGpuJson(string name, float load, float memUsedMb, float memTotalMb, float tempC)
    {
        return string.Format("{{\"name\": {0}, \"load\": {1}, \"mem_used_mb\": {2}, \"mem_total_mb\": {3}, \"temp_c\": {4}}}",
            JsonStr(name),
            load.ToString(CultureInfo.InvariantCulture),
            memUsedMb.ToString(CultureInfo.InvariantCulture),
            memTotalMb.ToString(CultureInfo.InvariantCulture),
            tempC.ToString(CultureInfo.InvariantCulture));
    }

    static string BuildFinalJson(long timestamp, string cpuName, float cpuPercent, float cpuFreq, float cpuTemp,
        long ramTotalBytes, long ramUsedBytes, long ramFreeBytes, float ramPct,
        List<string> diskList, List<string> nicList, List<string> gpuList)
    {
        return "{" +
            "\"timestamp\": " + timestamp + "," +
            "\"cpu\": {" +
                "\"name\": " + JsonStr(cpuName) + "," +
                "\"percent\": " + cpuPercent.ToString(CultureInfo.InvariantCulture) + "," +
                "\"cores\": " + physicalCores + "," +
                "\"threads\": " + logicalThreads + "," +
                "\"freq_mhz\": " + cpuFreq.ToString(CultureInfo.InvariantCulture) + "," +
                "\"temp\": " + cpuTemp.ToString(CultureInfo.InvariantCulture) + 
            "}," +
            "\"ram\": {" +
                "\"total\": " + ramTotalBytes + "," +
                "\"used\": " + ramUsedBytes + "," +
                "\"free\": " + ramFreeBytes + "," +
                "\"percent\": " + ramPct.ToString(CultureInfo.InvariantCulture) +
            "}," +
            "\"disk\": [" + string.Join(",", diskList) + "]," +
            "\"nic\": [" + string.Join(",", nicList) + "]," +
            "\"gpu\": [" + string.Join(",", gpuList) + "]" +
        "}";
    }
}
