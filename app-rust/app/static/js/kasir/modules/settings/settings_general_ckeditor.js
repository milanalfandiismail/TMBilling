// app/static/js/kasir/modules/settings/settings_general_ckeditor.js
(function () {
    window.__TM_SettingsGeneralParts = window.__TM_SettingsGeneralParts || {};
    window.__TM_SettingsGeneralParts.ckeditor = {
    async initCKEditor() {
        if (typeof ckeditor5 !== 'undefined') {
            window.ClassicEditor = ckeditor5.ClassicEditor;
        }
        if (typeof ClassicEditor === 'undefined') return;

        const editorEl = document.querySelector('#warnet-announcement-editor');
        if (!editorEl || this.ckeditorAnnouncementInstance) return;

        try {
            const plugins = typeof ckeditor5 !== 'undefined' ? [
                ckeditor5.Essentials, ckeditor5.Paragraph, ckeditor5.Heading,
                ckeditor5.Bold, ckeditor5.Italic, ckeditor5.Underline, ckeditor5.Strikethrough,
                ckeditor5.Alignment, ckeditor5.FontColor, ckeditor5.FontBackgroundColor,
                ckeditor5.FontSize, ckeditor5.FontFamily, ckeditor5.Highlight,
                ckeditor5.Link, ckeditor5.List, ckeditor5.TodoList,
                ckeditor5.Indent, ckeditor5.IndentBlock, ckeditor5.BlockQuote, ckeditor5.CodeBlock,
                ckeditor5.Undo
            ] : [];

            this.ckeditorAnnouncementInstance = await ClassicEditor.create(editorEl, {
                plugins: plugins,
                toolbar: {
                    items: [
                        'heading', '|',
                        'bold', 'italic', 'underline', 'strikethrough', 'highlight', '|',
                        'fontSize', 'fontFamily', 'fontColor', 'fontBackgroundColor', '|',
                        'alignment', 'link', 'bulletedList', 'numberedList', 'outdent', 'indent', '|',
                        'blockQuote', '|',
                        'undo', 'redo'
                    ],
                    shouldNotGroupWhenFull: true
                },
                placeholder: 'Tulis aturan atau pengumuman warnet di sini...',
                fontSize: {
                    options: [10, 12, 14, 'default', 18, 20, 24, 28, 32, 36, 48, 64],
                    supportAllValues: true
                },
                fontFamily: {
                    options: [
                        'default',
                        'Space Grotesk, sans-serif',
                        'Inter, sans-serif',
                        'Roboto, sans-serif',
                        'Arial, Helvetica, sans-serif',
                        'Courier New, Courier, monospace',
                        'Impact, sans-serif'
                    ],
                    supportAllValues: true
                }
            });

            const initialVal = document.getElementById('warnet-announcement-input')?.value || '';
            if (initialVal && this.ckeditorAnnouncementInstance) {
                this.ckeditorAnnouncementInstance.setData(initialVal);
            }

            // Batasi tinggi editable CKEditor agar internal scrollbar aktif (ukuran diatur responsif via CSS media queries)
            const editableEl = this.ckeditorAnnouncementInstance?.ui?.view?.editable?.element;
            if (editableEl) {
                editableEl.style.overflowY = 'auto';
            }
        } catch (e) {
            console.error('Gagal inisialisasi CKEditor di Settings:', e);
        }
    },
    };
})();
