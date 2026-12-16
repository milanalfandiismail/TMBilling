(function () {
    window.__TM_TVStaticRenderParts = window.__TM_TVStaticRenderParts || {};
    window.__TM_TVStaticRenderParts.misc = {
    getInitials(name) {
        if (!name) return 'TM';
        const words = name.trim().split(/\s+/);
        if (words.length >= 2) {
            return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    }
    };
})();
