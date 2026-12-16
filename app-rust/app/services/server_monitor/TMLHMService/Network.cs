using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net.NetworkInformation;

partial class Program
{
    static List<string> CollectNics(double seconds)
    {
        var nicList = new List<string>();

        foreach (NetworkInterface nic in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (nic.NetworkInterfaceType == NetworkInterfaceType.Loopback) continue;

            var ipProps = nic.GetIPProperties();
            string ipAddr = "No IP";
            foreach (var ip in ipProps.UnicastAddresses)
            {
                if (ip.Address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork)
                {
                    ipAddr = ip.Address.ToString();
                    break;
                }
            }

            var stats = nic.GetIPv4Statistics();
            long rx = stats.BytesReceived;
            long tx = stats.BytesSent;

            long lastR = lastRx.ContainsKey(nic.Id) ? lastRx[nic.Id] : rx;
            long lastT = lastTx.ContainsKey(nic.Id) ? lastTx[nic.Id] : tx;

            double rxSpeed = seconds > 0 ? (rx - lastR) / seconds : 0;
            double txSpeed = seconds > 0 ? (tx - lastT) / seconds : 0;

            lastRx[nic.Id] = rx;
            lastTx[nic.Id] = tx;

            double speedMbps = nic.Speed > 0 ? nic.Speed / 1000000.0 : 0;
            double totalRxMb = rx / (1024.0 * 1024.0);
            double totalTxMb = tx / (1024.0 * 1024.0);

            bool isUp = nic.OperationalStatus == OperationalStatus.Up;

            string nJson = string.Format("{{\"name\": {0}, \"ip_address\": {1}, \"is_up\": {2}, \"speed_mbps\": {3}, \"rx_bytes_sec\": {4}, \"tx_bytes_sec\": {5}, \"total_rx_mb\": {6}, \"total_tx_mb\": {7}}}",
                JsonStr(nic.Name),
                JsonStr(ipAddr),
                isUp ? "true" : "false",
                speedMbps.ToString(CultureInfo.InvariantCulture),
                rxSpeed.ToString(CultureInfo.InvariantCulture),
                txSpeed.ToString(CultureInfo.InvariantCulture),
                totalRxMb.ToString(CultureInfo.InvariantCulture),
                totalTxMb.ToString(CultureInfo.InvariantCulture));
            nicList.Add(nJson);
        }
        return nicList;
    }
}
