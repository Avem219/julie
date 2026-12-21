// Runs before first paint (loaded in <head>): dark navy is the default; a saved choice wins.
(function () { try { var t = localStorage.getItem('julie_theme'); document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark'); } catch (e) { document.documentElement.setAttribute('data-theme', 'dark'); } })();
