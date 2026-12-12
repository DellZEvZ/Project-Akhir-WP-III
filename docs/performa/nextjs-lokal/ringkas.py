import json,sys
for k in ['beranda','layanan','produk','detail-produk']:
    j=json.load(open(f'lighthouse-{k}.json',encoding='utf-8')); a=j['audits']
    f=lambda x:a[x]['displayValue'].replace('\xa0',' ')
    print(k, round(j['categories']['performance']['score']*100),'LCP',f('largest-contentful-paint'),'FCP',f('first-contentful-paint'),'TBT',f('total-blocking-time'),'CLS',f('cumulative-layout-shift'),'KB',round(a['total-byte-weight']['numericValue']/1024))
