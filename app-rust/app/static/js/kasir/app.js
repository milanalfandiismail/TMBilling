const App = {
    currentTab: 'dash'
};
Object.assign(App, window.__TM_AppParts);

document.addEventListener('DOMContentLoaded', () => App.init());
 
const Sidebar = {
    toggleDropdown(id) {
        const submenu = document.getElementById(`${id}-submenu`);
        const arrow = document.getElementById(`${id}-arrow`);
        if (submenu) submenu.classList.toggle('hidden');
        if (arrow) arrow.classList.toggle('rotate-180');
    }
};

window.App = App;
window.Sidebar = Sidebar;
window.Dashboard = Dashboard;
window.PC = PC;
window.Paket = Paket;
window.Member = Member;
window.Laporan = Laporan;
window.LaporanMenu = typeof LaporanMenu !== 'undefined' ? LaporanMenu : undefined;
window.Log = Log;
window.BukaModal = typeof BukaModal !== 'undefined' ? BukaModal : undefined;
window.Blackout = typeof Blackout !== 'undefined' ? Blackout : undefined;
window.Monitor = typeof Monitor !== 'undefined' ? Monitor : undefined;
window.TambahModal = typeof TambahModal !== 'undefined' ? TambahModal : undefined;
window.Modal = Modal;
window.Toast = Toast;
window.User = typeof User !== 'undefined' ? User : undefined;
window.Menu = typeof Menu !== 'undefined' ? Menu : undefined;
window.MenuStockLog = typeof MenuStockLog !== 'undefined' ? MenuStockLog : undefined;
window.Tournament = typeof Tournament !== 'undefined' ? Tournament : undefined;
window.OwnerAnalytics = typeof OwnerAnalytics !== 'undefined' ? OwnerAnalytics : undefined;
window.Grup = typeof Grup !== 'undefined' ? Grup : undefined;
window.GameManagement = typeof GameManagement !== 'undefined' ? GameManagement : undefined;
window.ServerMonitor = typeof ServerMonitor !== 'undefined' ? ServerMonitor : undefined;
window.HardwareChecker = typeof HardwareChecker !== 'undefined' ? HardwareChecker : undefined;
window.Maintenance = typeof Maintenance !== 'undefined' ? Maintenance : undefined;
window.LaporanMaintenance = typeof LaporanMaintenance !== 'undefined' ? LaporanMaintenance : undefined;
window.Screenshot = typeof Screenshot !== 'undefined' ? Screenshot : undefined;
window.UptimeTracker = typeof UptimeTracker !== 'undefined' ? UptimeTracker : undefined;
window.Shift = typeof Shift !== 'undefined' ? Shift : undefined;
window.Struk = typeof Struk !== 'undefined' ? Struk : undefined;
window.Settings = typeof Settings !== 'undefined' ? Settings : undefined;
window.MikrotikModule = typeof MikrotikModule !== 'undefined' ? MikrotikModule : undefined;
window.Tutorials = typeof Tutorials !== 'undefined' ? Tutorials : undefined;
window.VNCClient = typeof VNCClient !== 'undefined' ? VNCClient : undefined;
window.VNCSession = typeof VNCSession !== 'undefined' ? VNCSession : undefined;
window.Catatan = typeof Catatan !== 'undefined' ? Catatan : undefined;
window.closeStruk = () => document.getElementById('modalStruk')?.classList.add('hidden');
window.printStrukNow = () => window.print();