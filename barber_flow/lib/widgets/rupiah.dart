/// Format harga: 25000 -> "Rp 25.000". Menerima int, double, atau teks angka.
String rupiah(dynamic nilai) {
  final angka = num.tryParse('${nilai ?? 0}')?.round();
  if (angka == null) return 'Rp $nilai';
  final s = angka.abs().toString();
  final buf = StringBuffer(angka < 0 ? '-' : '');
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) buf.write('.');
    buf.write(s[i]);
  }
  return 'Rp $buf';
}
