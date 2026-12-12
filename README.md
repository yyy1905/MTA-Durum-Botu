# MTA Discord Durum Botu

Bu bot, MTA sunucusunun durumunu ve oyuncu sayısını kontrol eder. Discord botunun durumunda şu metinlerden biri görünür:

- `İzliyor: MTA açık | 6 oyuncu`
- `İzliyor: MTA kapalı`

Bot, Discord Gateway'e ve MTA'nın standart UDP sorgusuna bağlanır. Herhangi bir Discord mesajı göndermez ve MTA sunucusuna değişiklik yapmaz.

## Gereksinimler

- Node.js 22 veya daha yeni bir sürüm
- Discord Developer Portal'dan oluşturulmuş bir bot
- MTA sunucusunun adresi ve oyun portu
- MTA sunucusunun UDP üzerinden oyun portu + 123 sorgusuna izin vermesi

## Kurulum

1. ZIP dosyasını çıkartın.
2. Klasörün içinde terminal açın.
3. `.env.example` dosyasını `.env` adıyla kopyalayın.
4. `.env` dosyasını aşağıdaki bilgilerle doldurun:

```env
DISCORD_BOT_TOKEN=Discord_bot_tokeniniz
MTA_SERVER_HOST=127.0.0.1
MTA_SERVER_PORT=22003
```

5. Botu başlatın:

```bash
node src/index.mjs
```

## Discord botunu hazırlama

Discord Developer Portal'da bot oluşturun, tokenı kopyalayın ve yalnızca `.env` dosyasına yazın. Tokenı kimseyle paylaşmayın. Token sızarsa Developer Portal üzerinden yenileyin.

Botu Discord sunucusuna eklerken `bot` kapsamı yeterlidir. Bot mesaj göndermediği için mesaj izinlerine ihtiyaç duymaz.

## MTA portu

`MTA_SERVER_PORT`, MTA sunucusunun normal oyun portudur. Bot durum sorgusunu otomatik olarak `MTA_SERVER_PORT + 123` UDP adresine gönderir.

Örnek:

- Oyun portu: `22003`
- Durum sorgusu: `22126`

Bot açık olmasına rağmen MTA kapalı görünüyorsa sunucunun güvenlik duvarında bu UDP trafiğine izin verildiğini kontrol edin.