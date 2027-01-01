# Catat Uang Warga

Pencatatan dan publikasi iuran IPL warga komplek Talago: warga transfer manual, mengirim bukti
lewat Google Form, bendahara memverifikasi, lalu data terverifikasi tampil di situs publik.

## Language

**Tahun Buku**:
Tahun kas: tahun uang benar-benar diterima dari warga. Ditentukan oleh tanggal setoran masuk.
_Avoid_: Tahun setoran, tahun pembayaran

**Tahun IPL**:
Tahun tagihan yang dilunasi oleh sebuah setoran.
_Avoid_: Tahun iuran, periode

**Setoran**:
Satu transfer dari warga yang sudah divalidasi bendahara. Satu setoran bisa dibagi ke beberapa
Tahun IPL.
_Avoid_: Pembayaran, transaksi

**Tagihan**:
Kewajiban tahunan satu rumah untuk satu Tahun IPL.
_Avoid_: Target

**Tunggakan**:
Sisa Tagihan tahun tertentu yang belum tertutup oleh Setoran dengan Tahun IPL tersebut.
_Avoid_: Tunggakan tahun lalu, utang

## Relationships

- Satu **Setoran** punya satu **Tahun Buku** (dari tanggal masuk) dan bisa mencakup satu atau lebih **Tahun IPL**
- Satu **Rumah** punya satu **Tagihan** per **Tahun IPL**
- **Tunggakan** adalah **Tagihan** yang belum tertutup **Setoran** untuk **Tahun IPL** itu
