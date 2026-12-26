# REA'yı Ücretsiz Kullanma Rehberi

REA ("Reverse Engineer Anything"), yapay zekâ ajanlarının tersine mühendislik yapmasını sağlayan açık kaynaklı bir MCP sunucusu ve CLI aracıdır. Bu belge, onu ücretsiz olarak nasıl kullanabileceğinizi özetler. Kaynak: https://github.com/morluto/rea

## Kısa cevap

Evet, büyük ölçüde ücretsiz kullanabilirsiniz.

## Ücretsiz olanlar

- **REA'nın kendisi:** MIT lisanslı, açık kaynak ve npm'den ücretsiz.
- **Terminal (CLI) kullanımı:** Ajan gerektirmez, yani model/API ücreti ödemezsiniz. Örneğin `npx -y rea-agents@latest analyze-javascript-application /yol --json` komutu tamamen ücretsizdir.
- **Ek araç gerektirmeyen analizler:** JavaScript/Electron, .NET assembly'leri, APK imzaları, Flutter, PyInstaller, GGUF/safetensors, WASM (WABT ücretsiz) ve benzerleri. README'ye göre bunlar yalnızca Node.js ve npm ile çalışır.
- **Native binary analizi:** **Ghidra** ücretsiz ve açık kaynaktır (Java gerektirir), bu yüzden en uygun seçenek odur. REA onu destekliyor. Android APK analizi için gereken JADX de ücretsizdir.

## Ücretli veya kısıtlı olabilecekler

- **Yapay zekâ ajanı:** `npx rea-agents setup` ile bağladığınız Claude Code, Codex, Cursor gibi araçlar kendi abonelik veya API ücretlerine tabidir. Bunların ücretsiz katmanları varsa onlarla deneyebilirsiniz, ancak limitleri kendi politikalarına bağlıdır.
- **Hopper:** İlk açılışta demo modu veya lisans seçeneği çıkar. Demo modunun kısıtları vardır.
- **IDA Pro / JEB:** Ticari araçlardır. README, lisanslarını yasal yoldan edinmeniz gerektiğini açıkça belirtiyor (crack'li sürümler kabul edilmiyor).

## Pratik öneri: sıfır maliyetle başlama

1. Node.js kurun (22.x ≥22.23.4, 24.x ≥24.22.1 veya 26.12.1+).
2. Terminalden `npx -y rea-agents@latest analyze-javascript-application ...` ile bir Electron/JS uygulaması inceleyin.
3. Native binary için Ghidra kurup CLI rehberindeki sağlayıcı seçimini kullanın: https://github.com/morluto/rea/blob/main/docs/cli.md

## Notlar

- Analiz yerel makinenizde çalışır, ancak ajan kullanırsanız sonuçlar ajanın model sağlayıcısına gider.
- REA yalnızca sahip olduğunuz veya inceleme yetkisi olduğunuz yazılımlarda kullanım için tasarlanmıştır.
- Resmi kaynaklar yalnızca `github.com/morluto/rea`, `rea.tools` ve npm'deki `rea-agents` paketidir. Benzer isimli depolardan indirme yapmayın.
