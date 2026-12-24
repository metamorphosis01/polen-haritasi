import base64, datetime as dt, json, os, sys
import numpy as np, pytest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "data"))
import build_data as b

NOW = dt.datetime(2026, 6, 4, 12, 30, tzinfo=dt.timezone.utc)
H0 = int(dt.datetime(2026, 6, 3, 21, tzinfo=dt.timezone.utc).timestamp()) // 3600


class Fake:
    """Değer = enlem (polen) ya da sabit rüzgar; satır yönünü yakalar."""
    def __init__(self, bad=None, hours=97): self.bad, self.hours = bad, hours
    def meta(self, m): return dict(data_end_time=(H0 + self.hours) * 3600, last_run_initialisation_time=(H0 + 3) * 3600)
    def read(self, m, var, chunk, rows, cols):
        s = b.CAMS if m == "cams_europe" else b.IFS
        r = np.arange(rows[0], rows[1])
        a = np.repeat(np.repeat((s["lat0"] + s["dlat"] * r)[:, None, None], cols[1] - cols[0], 1), s["chunk"], 2).astype(float)
        if m == "ecmwf_ifs025": a = np.full_like(a, 1.5 if var == "precipitation" else 5.0 if "_u_" in var else -2.0)
        if var == "ragweed_pollen": a[:] = 0.1
        if self.bad == var: a[3, 3, :] = np.nan
        return a


def dec(doc, k): 
    g = doc["izgara"]; return (np.frombuffer(base64.b64decode(doc["polen"][k]), np.uint8).reshape(doc["kare"], g["ny"], g["nx"]) / 4.0) ** 2

def test_starts_at_turkish_midnight_and_covers_four_days():
    d = b.build(NOW, Fake()); assert d["bas"] == "2026-06-03T21:00:00Z"; assert d["kare"] == 33

def test_late_evening_utc_is_next_turkish_day():
    assert b.frames_for(dt.datetime(2026, 6, 4, 22, tzinfo=dt.timezone.utc), (H0 + 200) * 3600)[0] == H0 + 24

def test_rows_run_north_to_south_with_right_latitude():
    a = dec(b.build(NOW, Fake()), "zeytin")[0]
    assert abs(a[0, 0] - 42.4) < 1.7 and abs(a[-1, 0] - 35.6) < 1.7 and a[0, 0] > a[-1, 0]

def test_out_of_season_species_is_null():
    assert b.build(NOW, Fake())["polen"]["ambrosia"] is None

def test_wind_components():
    d = b.build(NOW, Fake()); g = d["ruzgarIzgara"]
    w = (np.frombuffer(base64.b64decode(d["ruzgar"]), np.uint8).reshape(d["kare"], 2, g["ny"], g["nx"]).astype(float) - 128) / 4
    assert (w[:, 0] == 5).all() and (w[:, 1] == -2).all()

def test_missing_values_refused():
    with pytest.raises(ValueError, match="cayir"): b.build(NOW, Fake(bad="grass_pollen"))

def test_short_forecast_refused():
    with pytest.raises(ValueError, match="kısa"): b.build(NOW, Fake(hours=30))

def test_bad_run_keeps_old_file(tmp_path, monkeypatch):
    out = tmp_path / "t.json"; out.write_text("eski")
    monkeypatch.setattr(b, "Remote", lambda c: Fake(bad="olive_pollen"))
    assert b.main(["--out", str(out), "--now", NOW.isoformat()]) == 1 and out.read_text() == "eski"
    monkeypatch.setattr(b, "Remote", lambda c: Fake())
    assert b.main(["--out", str(out), "--now", NOW.isoformat()]) == 0 and json.loads(out.read_text())["v"] == 1


def test_rain_grid_and_units():
    d = b.build(NOW, Fake()); g = d["yagisIzgara"]
    r = (np.frombuffer(base64.b64decode(d["yagis"]), np.uint8).reshape(d["kare"], g["ny"], g["nx"]) / 24.0) ** 2
    assert abs(r - 1.5).max() < 0.06
