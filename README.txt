# HUDAY WARS — Tarayıcı prototipi

Bu paket, iPhone Safari ve masaüstü tarayıcıda oynanabilen 3D tarayıcı oyunu prototipidir.

## Çalıştırma
1. ZIP'i çıkar.
2. `index.html` dosyasını internet bağlantısı olan bir tarayıcıda aç.
3. Three.js kütüphanesi CDN üzerinden yüklenir; ilk açılışta internet gerekir.
4. iPhone'da Safari ile aç. Ekranın sol altındaki joystick hareket, sağ tarafta parmak sürükleme kamera, ⚔ düğmesi saldırıdır.

Bazı iOS sürümlerinde `file://` üzerinden ES modülleri engellenebilir. Bu durumda klasörü herhangi bir statik web barındırıcısına yükleyip HTTPS adresinden aç.

## Oyun döngüsü
- Köy aşamasında ev ve kışla kur; asker yetiştir.
- En az 3 askerle baskını başlat.
- Savaş alanında birinci şahıs görünümünde dolaş, kılıçla vur ve askerlerinin düşmanlarla savaşmasına yardım et.
- Zaferden sonra ganimet alıp köyünü geliştir.

## Teknik not
Sahne, modeller ve ses gerektirmeyen görsel öğeler kodla üretilir. Three.js 0.160.0 CDN'den yüklenir. Bu sürüm oynanabilir bir erken prototiptir; tam teşekküllü ticari oyun, kayıt sistemi, çok oyunculu mod veya hikâye kampanyası değildir.
