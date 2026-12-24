"""Polen uçuşu hesabı: ilçedeki bitki payı x çiçeklenme eğrisi x günün havası.

Diziler: ilçe = D, bitki grubu = G, zaman adımı = N.
Katsayılar kural.json içindedir. Hava etkisinin katsayıları ölçümden değil, bilinen davranıştan seçilmiştir (tahmin).
"""
import numpy as np


def isik(yerel_saat):
    """Günün saatine göre salım: gündüz tam, gece düşük."""
    return np.where((yerel_saat >= 7) & (yerel_saat < 20), 1.0, 0.25)


def hava_etkisi(ruzgar, yagmur_mm_saat, nem, sicaklik):
    """Çiçekteki polenin havalanma payı (0-1). Rüzgar artırır; yağmur, yüksek nem ve soğuk keser."""
    fr = 0.25 + 0.75 * (1 - np.exp(-ruzgar / 4.0))
    fy = np.clip(1 - yagmur_mm_saat / 0.5, 0, 1)
    fn = np.clip((90 - nem) / 40.0, 0.05, 1)
    ft = np.clip((sicaklik - 1) / 9.0, 0, 1)
    return fr * fy * fn * ft


def tepe_gunu(kural, isi):
    """Çiçeklenmenin en yoğun günü (1-365). isi: ocak-mayıs ortalama sıcaklığı. Sıcak yıl ve alçak yer = erken."""
    a = np.array([k["a"] for k in kural]); k_ = np.array([k["k"] for k in kural])
    lo = np.array([k["en_erken"] for k in kural]); hi = np.array([k["en_gec"] for k in kural])
    return np.clip(a - k_ * np.asarray(isi)[:, None], lo, hi)


def egri(gun, tepe, s1, s2):
    """İki yanı farklı genişlikte çan eğrisi, toplamı 1. Yıl sonunu aşan mevsimler için döngüsel."""
    x = (gun - tepe + 182.5) % 365 - 182.5
    s = np.where(x < 0, s1, s2)
    return np.exp(-0.5 * (x / s) ** 2) / (np.sqrt(np.pi / 2) * (s1 + s2))


def acma(gun, tepe, kural, s1, s2):
    """Bitkilerin o günkü çiçek açma payı [D, G]. "erken" alanı olan grup sıcak ilçede ikinci, erken bir tepe yapar
    (ısırgangillerde duvar fesleğeni). İlçe sıcaklığı tepe gününden geri bulunur."""
    e = egri(gun, tepe, s1[None], s2[None])
    for g, k in enumerate(kural):
        q = k.get("erken")
        if q:
            isi = (k["a"] - tepe[:, g]) / k["k"]
            pay = q["pay"] * np.clip((isi - q["isi"][0]) / (q["isi"][1] - q["isi"][0]), 0, 1)
            e[:, g] = (1 - pay) * e[:, g] + pay * egri(gun, q["tepe"], q["s1"], q["s2"])
    return e


def tasima(uzaklik_km, yon, alan, u, v):
    """Günün rüzgarına göre komşu ilçelerden gelen pay. yon[d, j]: j'den d'ye doğru birim vektör."""
    cekirdek = alan[None, :] * np.exp(-uzaklik_km / 50.0)
    np.fill_diagonal(cekirdek, 0)
    norm = cekirdek.sum(1) * 0.25
    # Kıyı ve sınırda komşu azdır: eksik kalan yön temiz hava sayılır
    norm = np.maximum(norm, np.median(norm))
    hiz = np.hypot(u, v)[None, :] + 1e-6
    hiza = np.clip((yon[..., 0] * u[None, :] + yon[..., 1] * v[None, :]) / hiz, 0, 1) ** 2
    return cekirdek * hiza * (1 - np.exp(-hiz / 2.5)) / norm[:, None]


def calistir(hava, saat0, dt, pay, tepe, kural, olcek, uzaklik, yon, alan, isinma=0):
    """Gün gün polen (tane/m3 düzeyine ölçeklenmiş tahmin) döndürür: [D, G, gün].

    hava: dict(t, p, rh, u, v) -> [D, N]; p mm/saat. saat0: ilk adımın yıl içindeki saati (yerel, 1 Ocak 00 = 0).
    Açan çiçeğin poleni birikir (depo). Yağmurlu günde depo dolu kalır, ilk kuru ve rüzgarlı günde boşalır.
    """
    D, N = hava["t"].shape
    G = len(kural)
    s1 = np.array([k["s1"] for k in kural]); s2 = np.array([k["s2"] for k in kural])
    depo = np.zeros((D, G), "f4"); hava_c = np.zeros((D, G), "f4")
    ng = N * dt // 24
    cikti = np.zeros((D, G, ng), "f4")
    f = hava_etkisi(np.hypot(hava["u"], hava["v"]), hava["p"], hava["rh"], hava["t"])
    curume = 0.8 ** (dt / 24)
    ad = 24 // dt
    for g in range(ng):
        yer = np.zeros((D, G), "f4")
        gun = (saat0 + g * 24) / 24 + 1
        acan = (pay * acma(gun, tepe, kural, s1, s2) * dt / 24).astype("f4")
        for i in range(ad):
            n = g * ad + i
            depo = depo * curume + acan
            sal = 1 - np.exp(-0.12 * dt * f[:, n] * isik((saat0 + n * dt) % 24))
            e = depo * sal[:, None]
            depo -= e
            hava_c = (hava_c + e) * np.exp(-dt * (0.15 + 0.6 * hava["p"][:, n]))[:, None]
            yer += hava_c
        yer /= ad
        dilim = slice(g * ad, (g + 1) * ad)
        W = tasima(uzaklik, yon, alan, hava["u"][:, dilim].mean(1), hava["v"][:, dilim].mean(1))
        temiz = np.exp(-0.05 * hava["p"][:, dilim].sum(1) * dt)[:, None]
        cikti[:, :, g] = 0.65 * yer + 0.35 * (W @ yer) * temiz
    return cikti[:, :, isinma:] * np.asarray(olcek)[None, :, None]


NOKTA = np.array([0, 20, 50, 80, 100.0])


def puan(c, kural):
    """Tane/m3 -> 0-100. NAB sınıf sınırları 20, 50 ve 80'e denk gelir (logaritmik ara değer)."""
    out = np.zeros_like(c)
    for i, k in enumerate(kural):
        e = k["esik"]
        x = np.log1p(np.array([0, e[0], e[1], e[2], e[2] * 4.0]))
        out[:, i] = np.interp(np.log1p(np.maximum(c[:, i], 0)), x, NOKTA)
    return out


def genel_puan(p, kural):
    """Bitki puanlarından ilçe puanı. En yüksek bitki belirler, birlikte uçanlar biraz yükseltir (küp ortalaması)."""
    w = np.array([k["agirlik"] for k in kural])[None, :, None]
    return np.minimum(100, ((w * np.nan_to_num(p)) ** 3).sum(1) ** (1 / 3))
