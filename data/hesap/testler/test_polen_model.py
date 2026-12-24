import os, sys, json
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import polen_model as pm, gunluk_hesap as gh

K = [dict(id="x", a=130, k=3, en_erken=5, en_gec=330, s1=10, s2=12, esik=[15, 90, 1500], agirlik=1.0)]


def kos(p=None, u=4.0, t=20.0, pay=(1.0, 1.0), xy=((0, 0), (40, 0)), gun=5):
    n = gun * 8
    h = dict(t=np.full((2, n), t), p=np.zeros((2, n)), rh=np.full((2, n), 50.0), u=np.full((2, n), u), v=np.zeros((2, n)))
    if p is not None:
        h["p"][:] = p
    f = np.array(xy, float)[:, None] - np.array(xy, float)[None]
    d = np.hypot(f[..., 0], f[..., 1])
    return pm.calistir(h, 98 * 24, 3, np.array(pay)[:, None], np.full((2, 1), 100.0), K, [1.0], d, f / np.maximum(d, 1)[..., None], np.ones(2) * 500)


def test_yagmurlu_gun_dusuk_sonraki_kuru_gun_yuksek():
    p = np.zeros(40); p[16:24] = 2.0
    islak, kuru = kos(p)[0, 0], kos()[0, 0]
    assert islak[2] < 0.2 * kuru[2]
    assert islak[3] > kuru[3]


def test_ruzgar_artirir_soguk_keser():
    assert kos(u=8)[0, 0, 0] > 1.2 * kos(u=0.5)[0, 0, 0]
    assert kos(t=0)[0, 0].max() == 0


def test_polen_ruzgarin_geldigi_ilceden_tasinir():
    c = kos(pay=(1.0, 0.0), u=6)
    assert c[1, 0].max() > 0
    assert kos(pay=(1.0, 0.0), u=-6)[1, 0].max() == 0


def test_sicak_yer_erken_acar():
    t = pm.tepe_gunu(K, np.array([4.0, 12.0]))[:, 0]
    assert t[0] - t[1] == 24


def test_egri_toplami_bir_ve_yil_sonu_doner():
    g = np.arange(1, 366)
    assert abs(pm.egri(g, 130, 10, 12).sum() - 1) < 0.01
    assert abs(pm.egri(g, 5, 10, 12).sum() - 1) < 0.01


def test_puan_nab_sinirlarina_oturur():
    p = pm.puan(np.array([[[0, 15, 90, 1500]]], float), K)
    assert np.allclose(p[0, 0], [0, 20, 50, 80])


def test_genel_puan_en_yuksek_bitkiden_dusuk_olmaz_yuzu_gecmez():
    k = [dict(agirlik=1.0)] * 3
    g = pm.genel_puan(np.array([[[60.0], [50.0], [0.0]]]), k)
    assert 60 < g[0, 0] < 80
    assert pm.genel_puan(np.full((1, 3, 1), 99.0), k)[0, 0] == 100


def test_bilinmeyen_255_yazilir():
    import base64
    b = base64.b64decode(gh.b64(np.array([[0.0, 100.0]]), yok=np.array([[True, False]])))
    assert list(b) == [255, 100]


def test_sabit_ve_kural_uyumlu():
    kl = os.path.join(os.path.dirname(__file__), "..")
    s = np.load(os.path.join(kl, "sabit.npz")); k = json.load(open(os.path.join(kl, "kural.json"), encoding="utf-8"))["bitkiler"]
    y = os.path.join(kl, "ilceler.json"); y = y if os.path.exists(y) else os.path.join(kl, "..", "..", "site", "data", "hesap", "ilceler.json")
    i = json.load(open(y, encoding="utf-8"))["ilceler"]
    assert s["pay"].shape == s["kanit"].shape == (len(i), len(k)) == (973, 32)
    assert np.isfinite(s["pay"]).all() and (s["pay"][s["kanit"] == 0] == 0).all()


def test_isirgan_sicak_ilcede_mart_basinda_da_acar():
    k = [dict(a=190.0, k=4.0, en_erken=5, en_gec=290, erken=dict(pay=0.7, tepe=62, s1=30, s2=25, isi=[10, 13]))]
    t = pm.tepe_gunu(k, np.array([5.0, 14.0])); s1 = np.array([24.0]); s2 = np.array([30.0])
    e = np.array([pm.acma(g, t, k, s1, s2)[:, 0] for g in range(1, 366)])
    assert e[61, 1] > 20 * e[61, 0]
    assert abs(e[:, 1].sum() - 1) < 0.02


def test_neden_parcalari_puana_toplanir():
    import neden_hesap as nh
    r = np.random.default_rng(3); n, T, K = 6, 8 * 20, 2
    kural = [dict(id="a", a=30.0, k=0.0, s1=20, s2=20, esik=[5, 20, 60, 200], agirlik=1.0), dict(id="b", a=20.0, k=0.0, s1=20, s2=20, esik=[5, 20, 60, 200], agirlik=1.0)]
    kural = [{**json.load(open(os.path.join(nh.gh.BURASI, "kural.json"), encoding="utf-8"))["bitkiler"][i]} for i in range(K)]
    h = dict(t=r.uniform(5, 25, (n, T)), p=np.where(r.random((n, T)) > .8, 2.0, 0.0), rh=r.uniform(30, 90, (n, T)), u=r.normal(0, 3, (n, T)), v=r.normal(0, 3, (n, T)))
    h = {k: v.astype("f4") for k, v in h.items()}; d = np.full((n, n), 30.0, "f4"); np.fill_diagonal(d, 0)
    g = (h, 24.0 * 100, 3, np.full((n, K), 50.0, "f4"), np.full((n, K), 110.0, "f4"), kural, np.full(K, 50.0), d, np.zeros((n, n, 2), "f4"), np.full(n, 500.0), 0)
    o = nh.bilesenler(g, 2); assert o["puan"].max() > 1
    np.testing.assert_allclose(o["acik"] + o["ruzgar"] + o["yagmur"] + o["isi"], o["puan"], atol=1e-3)
    kuru = nh.bilesenler(({**h, "p": np.zeros_like(h["p"])}, *g[1:]), 2); assert abs(kuru["yagmur"]).max() < 1e-4
