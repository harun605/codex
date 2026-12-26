# Ortak çalışma kuralları

Bu depoda Claude ve ChatGPT (Codex) birlikte çalışır. İkisi de bu dosyaya uyar. Kullanıcıyla Türkçe konuşun.

## Sıra

1. Başlamadan önce son hali alın: `git fetch origin`, sonra dalınızı `origin/main` üzerine güncelleyin.
2. `NOTLAR.md` dosyasını okuyun: diğeri en son ne yaptı, ne yarım kaldı.
3. Kendi dalınızda çalışın: Claude `claude/...`, Codex `codex/...`. Doğrudan `main` dalına göndermeyin.
4. Bitince `NOTLAR.md` dosyasının başına kısa bir kayıt ekleyin, commit edip gönderin. `main` ile birleştirme kararı kullanıcınındır.
5. Zorla gönderme (`--force`) yapmayın. Çakışmada diğerinin işini silmeyin; emin değilseniz kullanıcıya sorun.

## Depo

- Her çalışma kendi klasöründedir; liste `README.md` içinde. Yeni çalışma eklerken listeye satır ekleyin.
- Sayfalar derleme istemez: `index.html` doğrudan çalışır. Değişiklikten sonra `python3 -m http.server` ile açıp deneyin.
- `window.claude` kullanan özellikler (yapay zekâ yanıtı, kayıt, indirme) yalnızca claude.ai içinde çalışır. Bu çağrıları kaldırmayın; dışarıda sayfa onlarsız da açılmalı.
- `cnc/2525-punta-tutucu`, `ders/bender-gestalt-sunumu` ve `siteler/ornek-kafe` Claude'un kendi biçimindeki kaynaklardır; tarayıcıda tek başlarına açılmaz.
- claude.ai'deki sayfalar depodan kendiliğinden güncellenmez. Yeniden yayımlamak ayrı bir iştir ve Claude'dan istenir.
- CNC kodu ve ölçüleri makinede denenmiş sayılmaz. Bir ölçüyü değiştirirseniz `NOTLAR.md` içinde eski ve yeni değeri yazın.

## Gizlilik

Depo herkese açıktır. Özgeçmiş, telefon, e-posta, adres, şifre, API anahtarı ve müşteri bilgisi eklemeyin.
100 MB'ı aşan dosyayı GitHub kabul etmez.
