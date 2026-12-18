// map_view_status.js — status & helper PC
window.__TMMapViewStatus = {
    _state: function(pc) {
        if (!pc) return { dot:'bg-neutral-600', text:'text-neutral-400', label:'' };
        if (pc.status_koneksi === 'api_key_mismatch' || pc.api_key_mismatch)
            return { dot:'bg-fuchsia-500', text:'text-fuchsia-300 font-bold', label:'KEY SALAH' };
        if (pc.status==='terpakai'&&(pc.status_koneksi==='no_heartbeat'||pc.status_koneksi==='offline'))
            return { dot:'bg-red-500', text:'text-red-300 font-bold', label:'⚠ TERPUTUS' };
        if (pc.status==='terpakai'&&pc.sesi_detail) {
            var sesi=pc.sesi_detail;
            if ((sesi.tipe||'').toLowerCase()==='admin') {
                var isSys = pc.is_system_mode || pc.status === 'system' || (sesi.nama_guest||'').toUpperCase() === 'SYSTEM' || (sesi.member_nama||'').toUpperCase() === 'SYSTEM';
                return isSys ? { dot:'bg-indigo-400', text:'text-indigo-300', label:'SYSTEM' } : { dot:'bg-amber-400', text:'text-amber-300', label:'ADMIN' };
            }
            var m=(sesi.sisa_menit!=null)?parseInt(sesi.sisa_menit):0;
            if(m<=0)return{dot:'bg-emerald-300',text:'text-emerald-200',label:'SEKARANG'};
            var j=Math.floor(m/60),s=m%60;
            return{dot:'bg-emerald-300',text:'text-emerald-200',label:j>0?j+'j '+s+'m':s+'m'};
        }
        if(pc.is_system_mode || pc.status === 'system') return { dot:'bg-indigo-400', text:'text-indigo-300', label:'SYSTEM' };
        if(pc.is_admin_mode || pc.status === 'admin') return { dot:'bg-amber-400', text:'text-amber-300', label:'ADMIN' };
        if(pc.status_koneksi==='online')return{dot:'bg-neutral-300',text:'text-neutral-200',label:'KOSONG'};
        return{dot:'bg-neutral-600 opacity-50',text:'text-neutral-500',label:'OFFLINE'};
    },

    _act: function(pcs){return pcs.filter(function(p){return p.status==='terpakai';}).length;},
    _isAdmin: function(){return(document.body.dataset.kasirRole||'')==='admin';},
    _esc: function(s){if(s===null||s===undefined)return'';return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
};
