import json
def ambil(f):
    j=json.load(open(f,encoding='utf-8')); a=j['audits']; g=lambda k:(a[k].get('numericValue') or 0)
    reqs=a['network-requests']['details']['items']
    return dict(skor=int(j['categories']['performance']['score']*100), fcp=g('first-contentful-paint')/1000, lcp=g('largest-contentful-paint')/1000,
                tbt=g('total-blocking-time'), cls=g('cumulative-layout-shift'), kb=g('total-byte-weight')/1024, req=len(reqs))
print(f"{'halaman':14}{'versi':8}{'skor':>5}{'FCP':>6}{'LCP':>7}{'TBT':>6}{'CLS':>7}{'unduhan KB':>12}{'req':>5}")
for n in ['beranda','layanan','produk','detail-produk']:
    for v,f in [('lama',f'lokal-lama/lighthouse-{n}.json'),('baru',f'lighthouse-{n}.json')]:
        r=ambil(f); print(f"{n:14}{v:8}{r['skor']:5}{r['fcp']:6.1f}{r['lcp']:7.1f}{r['tbt']:6.0f}{r['cls']:7.3f}{r['kb']:12.0f}{r['req']:5}")
