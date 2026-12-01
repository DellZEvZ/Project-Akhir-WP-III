@extends('backend.v_layouts.app')

@section('breadcrumb')
<h4 class="page-title">API Tester</h4>
<div class="ml-auto">
    <nav aria-label="breadcrumb">
        <ol class="breadcrumb">
            <li class="breadcrumb-item"><a href="{{ route('backend.beranda') }}">Home</a></li>
            <li class="breadcrumb-item active">API Tester</li>
        </ol>
    </nav>
</div>
@endsection

@section('content')
<style>
    .at-method { display:inline-block; min-width:52px; text-align:center; font-size:11px; font-weight:700; padding:2px 6px; border-radius:4px; color:#fff; }
    .at-GET { background:#27ae60; } .at-POST { background:#2e9bbd; } .at-PUT { background:#c9821f; } .at-DELETE { background:#c0392b; }
    .at-group { font-size:12px; font-weight:700; text-transform:uppercase; color:#888; margin:14px 0 6px; }
    .at-item { display:block; width:100%; text-align:left; border:0; background:transparent; padding:6px 8px; border-radius:6px; cursor:pointer; }
    .at-item:hover, .at-item.active { background:#f1e6e9; }
    .at-item small { color:#777; display:block; margin-left:60px; }
    .at-pre { background:#1e1e1e; color:#d4d4d4; padding:12px; border-radius:6px; max-height:460px; overflow:auto; font-size:12.5px; white-space:pre-wrap; word-break:break-word; }
    .at-code { font-family:Consolas,Menlo,monospace; }
    .at-status { font-weight:700; padding:2px 10px; border-radius:4px; color:#fff; }
    .rs-card { border:1px solid #e3e6ea; border-radius:10px; padding:14px 16px; background:#fff; height:100%; }
    .rs-card h6 { font-family:Consolas,Menlo,monospace; font-weight:700; font-size:17px; margin:0; }
    .rs-pill { display:inline-block; font-size:11.5px; font-weight:600; padding:2px 9px; border-radius:20px; margin-left:6px; vertical-align:middle; }
    .rs-rec { background:#e6f6ee; color:#1a7a48; } .rs-hit { background:#e3f2fd; color:#1565c0; } .rs-ago { background:#f1f3f5; color:#666; font-weight:500; }
    .rs-url { font-family:Consolas,Menlo,monospace; font-size:12px; color:#6c757d; word-break:break-all; }
    .rs-label { font-size:10.5px; font-weight:700; letter-spacing:.5px; color:#8a8f98; margin:10px 0 5px; }
    .rs-chip { display:inline-block; font-size:11.5px; padding:2px 8px; border-radius:6px; margin:0 4px 4px 0; background:#eef7f4; border:1px solid #cfe8df; font-family:Consolas,Menlo,monospace; }
    .rs-chip small { color:#8a8f98; font-size:10px; }
    .rs-chip.pk { background:#eceff3; border-color:#d7dbe0; }
    .rs-auth { font-size:10.5px; padding:1px 7px; border-radius:4px; margin-left:6px; }
</style>

<div class="d-flex justify-content-between align-items-center mb-2">
    <div>
        <h5 class="mb-0"><i class="mdi mdi-database"></i> Resource API <span id="rsCount" class="text-muted">({{ $resources->count() }})</span></h5>
        <small class="text-muted">Endpoint RESTful yang tersedia, jumlah record, dan hits (jumlah permintaan). Total hits: <b id="rsTotal">-</b>
            <span id="rsNote" class="ml-2"></span></small>
    </div>
    <button type="button" id="rsReload" class="btn btn-sm btn-outline-secondary"><i class="mdi mdi-refresh"></i> Muat ulang</button>
</div>
<div class="row mb-3" id="rsGrid">
    @foreach ($resources as $r)
        <div class="col-lg-6 mb-3" data-resource="{{ $r['path'] }}">
            <div class="rs-card">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="d-inline">{{ $r['path'] }}</h6>
                        <span class="rs-pill rs-rec" data-f="records">... record</span>
                        <span class="rs-pill rs-hit" data-f="hits">... hits</span>
                        <span class="rs-pill rs-ago" data-f="ago">belum pernah diakses</span>
                    </div>
                    <span class="rs-auth badge {{ $r['auth'] ? 'badge-warning' : 'badge-success' }}">{{ $r['auth'] ? 'butuh token' : 'publik' }}</span>
                </div>
                <div class="text-muted small mt-1">{{ $r['desc'] }}</div>
                <div class="rs-url mt-1"><span data-f="url"></span>
                    <a href="#" class="ml-1 text-muted" data-act="copy" title="Salin alamat"><i class="mdi mdi-content-copy"></i></a></div>
                <div class="rs-label">SKEMA KOLOM:</div>
                <div data-f="columns"><span class="text-muted small">{{ $r['path'] === '/auth' || $r['path'] === '/shipping' ? 'Tidak ada tabel tunggal.' : 'memuat...' }}</span></div>
                <div class="mt-2 text-right">
                    <button type="button" class="btn btn-sm btn-outline-primary" data-act="try"><i class="mdi mdi-send"></i> Coba di Tester</button>
                </div>
            </div>
        </div>
    @endforeach
</div>

<div class="alert alert-warning py-2">
    <i class="mdi mdi-alert"></i>
    Permintaan dikirim langsung dari browser ke API produksi. Aksi <b>POST/PUT/DELETE mengubah data asli</b>
    (dan tercatat di Traffic &amp; Aktivitas). Gunakan akun customer uji.
</div>

<div class="row">
    {{-- Daftar endpoint --}}
    <div class="col-lg-3 mb-3">
        <div class="card"><div class="card-body" id="endpointList" style="max-height:78vh;overflow:auto"></div></div>
    </div>

    {{-- Form permintaan --}}
    <div class="col-lg-4 mb-3">
        <div class="card"><div class="card-body">
            <h5 class="mb-3">Permintaan</h5>
            <div class="d-flex align-items-center mb-2">
                <span id="reqMethod" class="at-method at-GET mr-2">GET</span>
                <code id="reqPath" class="at-code">—</code>
            </div>
            <p class="text-muted small" id="reqDesc">Pilih endpoint di sebelah kiri.</p>

            <div id="paramBox" class="mb-2" style="display:none"></div>

            <div class="form-group" id="queryBox" style="display:none">
                <label class="small mb-1">Query string</label>
                <input type="text" id="reqQuery" class="form-control form-control-sm at-code" placeholder="search=bandung">
            </div>

            <div class="form-group">
                <label class="small mb-1">Bearer token <span id="tokenNote" class="text-muted"></span></label>
                <input type="text" id="reqToken" class="form-control form-control-sm at-code" placeholder="1|abcdef..." autocomplete="off">
            </div>

            <div class="form-group" id="bodyBox" style="display:none">
                <label class="small mb-1">Body (JSON)</label>
                <textarea id="reqBody" rows="10" class="form-control at-code" style="font-size:12.5px" spellcheck="false"></textarea>
            </div>

            <button id="btnSend" class="btn btn-danger btn-block" disabled><i class="mdi mdi-send"></i> Kirim</button>
        </div></div>

        <div class="card mt-3"><div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <h6 class="mb-0">Riwayat</h6>
                <button id="btnClearHist" class="btn btn-sm btn-outline-secondary">Bersihkan</button>
            </div>
            <div id="history" class="small"></div>
        </div></div>
    </div>

    {{-- Respons --}}
    <div class="col-lg-5 mb-3">
        <div class="card"><div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <h5 class="mb-0">Respons</h5>
                <button id="btnCopy" class="btn btn-sm btn-outline-secondary">Salin</button>
            </div>
            <div class="mb-2">
                <span id="resStatus" class="at-status" style="background:#999">—</span>
                <span id="resMeta" class="text-muted small ml-2"></span>
            </div>
            <ul class="nav nav-tabs mb-2">
                <li class="nav-item"><a class="nav-link active" href="#" data-tab="body">Body</a></li>
                <li class="nav-item"><a class="nav-link" href="#" data-tab="headers">Header</a></li>
            </ul>
            <pre id="resBody" class="at-pre at-code">Belum ada respons.</pre>
            <pre id="resHeaders" class="at-pre at-code" style="display:none"></pre>
        </div></div>
    </div>
</div>
@endsection

@push('scripts')
<script>
(function () {
    // url() (bukan route()) agar aman; base API di domain yang sama.
    var API_BASE = @json(url('api'));
    var CATALOG = @json($catalog);

    var $ = function (id) { return document.getElementById(id); };
    var current = null;

    function store(get, key, val) {
        try { return get ? JSON.parse(localStorage.getItem(key) || 'null') : localStorage.setItem(key, JSON.stringify(val)); }
        catch (e) { return null; }
    }
    function sget(key) { try { return sessionStorage.getItem(key) || ''; } catch (e) { return ''; } }
    function sset(key, v) { try { sessionStorage.setItem(key, v); } catch (e) {} }

    // ---- daftar endpoint ----
    var list = $('endpointList');
    Object.keys(CATALOG).forEach(function (group) {
        var h = document.createElement('div');
        h.className = 'at-group'; h.textContent = group; list.appendChild(h);
        CATALOG[group].forEach(function (ep) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'at-item';
            var m = document.createElement('span'); m.className = 'at-method at-' + ep.method; m.textContent = ep.method;
            var p = document.createElement('code'); p.className = 'at-code ml-2'; p.textContent = ep.path;
            var d = document.createElement('small'); d.textContent = ep.desc;
            b.appendChild(m); b.appendChild(p); b.appendChild(d);
            b.addEventListener('click', function () { pick(ep, b); });
            list.appendChild(b);
        });
    });

    function pick(ep, btn) {
        current = ep;
        document.querySelectorAll('.at-item').forEach(function (x) { x.classList.remove('active'); });
        if (btn) btn.classList.add('active');

        $('reqMethod').className = 'at-method at-' + ep.method; $('reqMethod').textContent = ep.method;
        $('reqPath').textContent = '/api' + ep.path;
        $('reqDesc').textContent = ep.desc + (ep.auth ? ' (butuh token)' : ' (publik)');
        $('tokenNote').textContent = ep.auth ? '— wajib' : '— tidak perlu';

        var box = $('paramBox'); box.innerHTML = '';
        var params = (ep.path.match(/\{(\w+)\}/g) || []).map(function (s) { return s.slice(1, -1); });
        box.style.display = params.length ? '' : 'none';
        params.forEach(function (name) {
            var g = document.createElement('div'); g.className = 'form-group mb-2';
            var l = document.createElement('label'); l.className = 'small mb-1'; l.textContent = 'Parameter {' + name + '}';
            var i = document.createElement('input'); i.type = 'text'; i.className = 'form-control form-control-sm at-code';
            i.dataset.param = name; i.placeholder = '1';
            g.appendChild(l); g.appendChild(i); box.appendChild(g);
        });

        $('queryBox').style.display = ep.query !== undefined ? '' : 'none';
        $('reqQuery').value = ep.query || '';

        var hasBody = ep.method === 'POST' || ep.method === 'PUT' || (ep.method === 'DELETE' && !!ep.body);
        $('bodyBox').style.display = hasBody ? '' : 'none';
        $('reqBody').value = ep.body ? JSON.stringify(ep.body, null, 2) : (hasBody ? '{}' : '');
        $('btnSend').disabled = false;
    }

    // ---- token ----
    $('reqToken').value = sget('apitester_token');
    $('reqToken').addEventListener('input', function () { sset('apitester_token', this.value.trim()); });

    // ---- kirim ----
    function fmtBytes(n) { return n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB'; }
    function statusColor(s) { return s >= 500 ? '#7b1d1d' : s >= 400 ? '#c0392b' : s >= 300 ? '#c9821f' : s >= 200 ? '#27ae60' : '#999'; }

    $('btnSend').addEventListener('click', async function () {
        if (!current) return;
        var path = current.path, bad = false;
        document.querySelectorAll('#paramBox input').forEach(function (i) {
            if (!i.value.trim()) { bad = true; i.classList.add('is-invalid'); }
            else { i.classList.remove('is-invalid'); path = path.replace('{' + i.dataset.param + '}', encodeURIComponent(i.value.trim())); }
        });
        if (bad) return;

        var url = API_BASE + path;
        var q = $('reqQuery').value.trim().replace(/^\?/, '');
        if (current.query !== undefined && q) url += '?' + q;

        var headers = { 'Accept': 'application/json' };
        var token = $('reqToken').value.trim();
        if (token) headers['Authorization'] = 'Bearer ' + token;

        var opt = { method: current.method, headers: headers, credentials: 'omit' };
        var bodyText = '';
        if ($('bodyBox').style.display !== 'none') {
            bodyText = $('reqBody').value.trim();
            if (bodyText) {
                try { JSON.parse(bodyText); } catch (e) { alert('Body bukan JSON yang valid: ' + e.message); return; }
                headers['Content-Type'] = 'application/json';
                opt.body = bodyText;
            }
        }

        var btn = $('btnSend'); btn.disabled = true; btn.innerHTML = '<i class="mdi mdi-refresh mdi-spin"></i> Mengirim...';
        var t0 = performance.now();
        try {
            var res = await fetch(url, opt);
            var text = await res.text();
            var ms = Math.round(performance.now() - t0);
            var pretty = text, json = null;
            try { json = JSON.parse(text); pretty = JSON.stringify(json, null, 2); } catch (e) {}

            var st = $('resStatus'); st.textContent = res.status + ' ' + (res.statusText || ''); st.style.background = statusColor(res.status);
            $('resMeta').textContent = ms + ' ms · ' + fmtBytes(new Blob([text]).size);
            $('resBody').textContent = pretty || '(kosong)';
            var hs = []; res.headers.forEach(function (v, k) { hs.push(k + ': ' + v); });
            $('resHeaders').textContent = hs.join('\n');

            // login berhasil -> isi token otomatis
            if (json && json.data && typeof json.data.token === 'string') {
                $('reqToken').value = json.data.token; sset('apitester_token', json.data.token);
            }
            if (current.path === '/logout' && res.ok) { $('reqToken').value = ''; sset('apitester_token', ''); }

            addHistory({ method: current.method, path: path + (current.query !== undefined && q ? '?' + q : ''), status: res.status, ms: ms, ep: current.method + ' ' + current.path, body: bodyText, time: new Date().toLocaleTimeString('id-ID') });
        } catch (e) {
            var st2 = $('resStatus'); st2.textContent = 'Gagal'; st2.style.background = '#7b1d1d';
            $('resMeta').textContent = '';
            $('resBody').textContent = 'Tidak dapat menghubungi server: ' + e.message;
        } finally {
            btn.disabled = false; btn.innerHTML = '<i class="mdi mdi-send"></i> Kirim';
        }
    });

    // ---- tab respons & salin ----
    document.querySelectorAll('[data-tab]').forEach(function (a) {
        a.addEventListener('click', function (ev) {
            ev.preventDefault();
            document.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.remove('active'); });
            a.classList.add('active');
            var showBody = a.dataset.tab === 'body';
            $('resBody').style.display = showBody ? '' : 'none';
            $('resHeaders').style.display = showBody ? 'none' : '';
        });
    });
    $('btnCopy').addEventListener('click', function () {
        var t = $('resBody').textContent;
        if (navigator.clipboard) navigator.clipboard.writeText(t);
    });

    // ---- riwayat (tanpa token) ----
    var HKEY = 'apitester_history';
    function renderHistory() {
        var box = $('history'); box.innerHTML = '';
        var h = store(true, HKEY) || [];
        if (!h.length) { box.textContent = 'Belum ada.'; return; }
        h.forEach(function (x) {
            var row = document.createElement('button'); row.type = 'button'; row.className = 'at-item';
            var m = document.createElement('span'); m.className = 'at-method at-' + x.method; m.textContent = x.method;
            var p = document.createElement('code'); p.className = 'at-code ml-2'; p.textContent = x.path;
            var s = document.createElement('span'); s.className = 'ml-2'; s.style.color = statusColor(x.status); s.textContent = x.status;
            var d = document.createElement('small'); d.textContent = x.time + ' · ' + x.ms + ' ms';
            row.appendChild(m); row.appendChild(p); row.appendChild(s); row.appendChild(d);
            row.addEventListener('click', function () { replay(x); });
            box.appendChild(row);
        });
    }
    function addHistory(x) {
        var h = store(true, HKEY) || [];
        h.unshift(x); store(false, HKEY, h.slice(0, 15)); renderHistory();
    }
    function replay(x) {
        var found = null;
        Object.keys(CATALOG).forEach(function (g) { CATALOG[g].forEach(function (ep) { if (ep.method + ' ' + ep.path === x.ep) found = ep; }); });
        if (!found) return;
        pick(found, null);
        if (x.body) $('reqBody').value = x.body;
    }
    $('btnClearHist').addEventListener('click', function () { store(false, HKEY, []); renderHistory(); });
    renderHistory();

    // ================= Resource API: record, hits, skema =================
    var RES_URL = @json(url('backend/api-tester/resources'));
    var RES_META = @json($resources);
    var grid = $('rsGrid');

    function cardOf(path) { return grid.querySelector('[data-resource="' + path + '"]'); }
    function field(card, f) { return card.querySelector('[data-f="' + f + '"]'); }
    function fmtNum(n) { return Number(n).toLocaleString('id-ID'); }
    function agoId(ts) {
        var s = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 1000));
        if (s < 45) return 'baru saja';
        var m = Math.round(s / 60); if (m < 60) return m + ' menit yang lalu';
        var h = Math.round(m / 60); if (h < 22) return h + ' jam yang lalu';
        var d = Math.round(h / 24); return d <= 1 ? 'kemarin' : d + ' hari yang lalu';
    }

    // alamat lengkap tiap resource + tombol salin / coba
    RES_META.forEach(function (r) {
        var card = cardOf(r.path); if (!card) return;
        field(card, 'url').textContent = API_BASE + r.path;
        card.querySelector('[data-act="copy"]').addEventListener('click', function (e) {
            e.preventDefault();
            if (navigator.clipboard) navigator.clipboard.writeText(API_BASE + r.path);
        });
        card.querySelector('[data-act="try"]').addEventListener('click', function () {
            var m = r.tester[0], p = r.tester[1];
            var btn = [].slice.call(document.querySelectorAll('#endpointList .at-item')).filter(function (x) {
                return x.querySelector('.at-method').textContent === m && x.querySelector('code').textContent === p;
            })[0];
            if (btn) { btn.click(); var tgt = $('reqPath'); if (tgt.scrollIntoView) tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        });
    });

    function renderRes(data) {
        $('rsTotal').textContent = fmtNum(data.total_hits);
        data.resources.forEach(function (r) {
            var card = cardOf(r.path); if (!card) return;
            field(card, 'records').textContent = r.records === null ? 'tanpa tabel' : fmtNum(r.records) + ' record';
            field(card, 'hits').textContent = fmtNum(r.hits) + ' hits';
            var ago = field(card, 'ago');
            ago.textContent = r.last_hit ? agoId(r.last_hit) : 'belum pernah diakses';
            ago.dataset.ts = r.last_hit || '';
            if (r.columns && r.columns.length) {
                var box = field(card, 'columns'); box.textContent = '';
                r.columns.forEach(function (c) {
                    var chip = document.createElement('span'); chip.className = 'rs-chip' + (c.primary ? ' pk' : '');
                    chip.appendChild(document.createTextNode(c.name + ' '));
                    var t = document.createElement('small'); t.textContent = c.primary ? '(primary)' : '(' + c.type + ')';
                    chip.appendChild(t); box.appendChild(chip);
                });
            }
        });
    }

    var resTimer = null, resBusy = false;
    async function loadRes() {
        if (resBusy) return; resBusy = true;
        try {
            var res = await fetch(RES_URL, { headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
            if (res.status === 401 || res.status === 419 || res.redirected) { $('rsNote').textContent = 'Sesi berakhir, muat ulang halaman.'; resBusy = false; return; }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            renderRes(await res.json()); $('rsNote').textContent = '';
        } catch (e) { $('rsNote').textContent = 'Gagal memuat statistik (' + e.message + ')'; }
        resBusy = false;
    }
    function schedule() { clearTimeout(resTimer); resTimer = setTimeout(async function () { if (!document.hidden) await loadRes(); schedule(); }, 10000); }
    $('rsReload').addEventListener('click', loadRes);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) loadRes(); });
    setInterval(function () {   // waktu relatif tetap berjalan di antara pemuatan
        grid.querySelectorAll('[data-f="ago"]').forEach(function (el) { if (el.dataset.ts) el.textContent = agoId(el.dataset.ts); });
    }, 30000);
    loadRes(); schedule();
})();
</script>
@endpush
