<?php

namespace Database\Seeders;

use App\Models\Kategori;
use App\Models\Produk;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

/**
 * Katalog produk barbershop beserta gambarnya (database/catalog/produk).
 * Aman dijalankan berulang: produk yang sudah ada tidak diubah harga/stok/deskripsinya,
 * hanya fotonya yang diganti bila masih memakai foto bawaan lama yang tidak sesuai.
 */
class KatalogProdukSeeder extends Seeder
{
    private const FOTO_LAMA = ['', 'prod_2.jpg', 'prod_3.jpg', 'prod_4.jpg', 'prod_5.jpg', 'prod_6.jpg'];

    public function run(): void
    {
        $userId = \App\Models\User::min('id');
        if (!$userId) {
            return; // database baru tanpa akun admin: tidak ada pemilik produk
        }

        foreach ($this->katalog() as [$kategori, $nama, $harga, $stok, $berat, $gambar, $detail]) {
            $produk = Produk::firstOrNew(['nama_produk' => $nama]);

            if ($produk->exists && !in_array((string) $produk->foto, self::FOTO_LAMA, true)) {
                continue; // foto sudah diganti admin, jangan ditimpa
            }

            $berkas = $gambar . '.jpg';
            $isi = file_get_contents(database_path('catalog/produk/' . $berkas));
            foreach (['', 'thumb_lg_', 'thumb_md_', 'thumb_sm_'] as $awalan) {
                Storage::disk('public')->put('img-produk/' . $awalan . $berkas, $isi);
            }

            if (!$produk->exists) {
                $produk->forceFill([
                    'kategori_id' => Kategori::firstOrCreate(['nama_kategori' => $kategori])->id,
                    'user_id'     => $userId,
                    'status'      => 1,
                    'detail'      => $detail,
                    'harga'       => $harga,
                    'stok'        => $stok,
                    'berat'       => $berat,
                ]);
            }
            $produk->foto = $berkas;
            $produk->save();
        }

        Cache::flush();
    }

    private function katalog(): array
    {
        $styling = 'Hair Styling';
        $rambut  = 'Perawatan Rambut';
        $jenggot = 'Perawatan Jenggot';
        $cukur   = 'Cukur & Aftershave';
        $alat    = 'Alat & Aksesoris';

        // kategori, nama, harga, stok, berat (gram), gambar, deskripsi
        return [
            [$styling, 'Classic Hold Pomade Strong 100 g', 55000, 30, 120, 'bf-pomade-strong', 'Pomade water-based dengan daya tahan kuat dan kilau medium. Mudah dibilas, cocok untuk gaya klasik slick back maupun pompadour.'],
            [$styling, 'Matte Clay Hair Wax 75 g', 49000, 25, 95, 'bf-matte-clay', 'Hair clay dengan hasil akhir matte tanpa kilau, daya cengkeram kuat untuk gaya tekstur natural sepanjang hari.'],
            [$rambut, 'Hair Tonic Anti Rontok 200 ml', 42000, 35, 215, 'bf-hair-tonic', 'Hair tonic penyegar kulit kepala yang membantu mengurangi kerontokan dan menjaga rambut tetap sehat serta ternutrisi.'],
            [$rambut, 'Daily Shampoo for Men 250 ml', 33000, 50, 270, 'bf-shampoo', 'Sampo harian pria dengan sensasi dingin menyegarkan, membersihkan minyak berlebih tanpa membuat rambut kering.'],
            [$jenggot, 'Beard Oil Argan & Jojoba 30 ml', 60000, 20, 45, 'bf-beard-oil', 'Minyak jenggot dengan argan & jojoba oil untuk melembutkan jenggot, melembapkan kulit, dan memberikan aroma maskulin.'],

            [$styling, 'Water Based Pomade Medium 100 g', 45000, 35, 120, 'bf-pomade-water', 'Pomade berbahan dasar air dengan daya tahan sedang dan kilau natural, mudah ditata ulang dan dibilas.'],
            [$styling, 'Volume Hair Powder 10 g', 52000, 28, 30, 'bf-hair-powder', 'Bubuk penambah volume rambut dengan hasil matte. Cocok untuk rambut tipis dan gaya textured crop.'],
            [$styling, 'Sea Salt Spray 150 ml', 58000, 22, 170, 'bf-sea-salt', 'Semprotan garam laut untuk tekstur bergelombang alami sebagai dasar sebelum styling.'],
            [$rambut, 'Conditioner Pria 250 ml', 38000, 30, 270, 'bf-conditioner', 'Kondisioner untuk melembutkan rambut kaku setelah keramas dan memudahkan penataan.'],
            [$rambut, 'Hair Serum Vitamin 60 ml', 65000, 18, 90, 'bf-hair-serum', 'Serum vitamin rambut untuk mengurangi kusut dan menambah kilau tanpa terasa lengket.'],
            [$jenggot, 'Beard Balm Shea Butter 60 g', 55000, 20, 80, 'bf-beard-balm', 'Balm jenggot dengan shea butter untuk merapikan sekaligus melembapkan.'],
            [$jenggot, 'Beard Wash Lembut 100 ml', 48000, 24, 125, 'bf-beard-wash', 'Sabun pembersih jenggot yang lembut di kulit wajah.'],
            [$jenggot, 'Sisir Jenggot Kayu', 35000, 40, 50, 'bf-sisir-jenggot', 'Sisir kayu bergigi halus untuk merapikan jenggot dan kumis, mudah dibawa.'],
            [$cukur, 'Shaving Cream Menthol 150 ml', 36000, 32, 170, 'bf-shaving-cream', 'Krim cukur menthol berbusa lembut agar pisau meluncur halus dan kulit terasa sejuk.'],
            [$cukur, 'Aftershave Balm 100 ml', 47000, 26, 125, 'bf-aftershave', 'Balm setelah bercukur untuk menenangkan kulit dan mengurangi rasa perih.'],
            [$cukur, 'Barber Talc Powder 200 g', 28000, 45, 220, 'bf-talc', 'Bedak barber untuk menyerap keringat dan membersihkan sisa potongan rambut di leher.'],
            [$alat, 'Sisir Barber Carbon', 25000, 60, 40, 'bf-sisir-carbon', 'Sisir karbon antistatis dan tahan panas dengan dua kerapatan gigi.'],
            [$alat, 'Sikat Fade Barber', 30000, 35, 70, 'bf-sikat-fade', 'Sikat berbulu halus untuk membersihkan sisa potongan rambut saat membuat gradasi fade.'],
            [$alat, 'Gunting Rambut Profesional 6 Inci', 145000, 12, 90, 'bf-gunting', 'Gunting baja tahan karat 6 inci dengan sandaran jari untuk potongan presisi.'],
            [$alat, 'Cape Cukur Anti Air', 65000, 20, 250, 'bf-cape', 'Kain penutup cukur anti air dengan ukuran lebar dan pengait leher yang dapat disesuaikan.'],
        ];
    }
}
