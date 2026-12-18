(function () {
    const ns = window.__TM_ShiftReport || (window.__TM_ShiftReport = {});
    ns.printThermalReceipt = async function (shiftId) {
        if (!shiftId) {
            Toast.error('ID Shift tidak valid');
            return;
        }
        try {
            const data = await API.shift.receipt(shiftId);
            if (!data || !data.success || !data.receipt_text) {
                throw new Error(data?.error || 'Gagal memuat struk thermal');
            }

            const printContent = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Struk Thermal Shift</title>
<style>
    @page { margin: 0; size: 58mm auto; }
    body { font-family: 'Courier New', monospace; font-size: 10px; line-height: 1.2; margin: 0; padding: 6px; width: 58mm; color: #000; white-space: pre; }
</style>
</head>
<body>${Utils.escapeHtml(data.receipt_text)}</body>
</html>`;

            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = 'none';
            document.body.appendChild(iframe);
            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(printContent);
            doc.close();
            setTimeout(() => {
                iframe.contentWindow.print();
                setTimeout(() => document.body.removeChild(iframe), 500);
            }, 300);
        } catch (err) {
            Toast.error('Gagal mencetak struk thermal: ' + err.message);
        }
    };
})();
