"""Export a complete local AIFS ENS cycle independently of AIFS Single."""
import argparse
import base64
import gzip
import json
from datetime import datetime, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent


def xyz(coords):
    lon, lat = np.radians(coords).T
    return np.column_stack((np.cos(lon)*np.cos(lat), np.sin(lon)*np.cos(lat), np.sin(lat)))


def export(cycle, hours, members, runs, output):
    start = datetime.strptime(cycle, "%Y%m%d%H")
    if len(cycle) != 10 or start.hour % 6 or not 24 <= hours <= 120 or hours % 6:
        raise ValueError("Expected a six-hour cycle and 24–120 h in six-hour steps")
    if not 2 <= len(members) <= 20 or len(set(members)) != len(members) or not all(1 <= m <= 50 for m in members):
        raise ValueError("Expected 2–20 distinct member IDs between 1 and 50")
    with gzip.open(ROOT / "core.gz") as source:
        coords = json.load(source)["coords"]
    steps = hours // 6
    # Keep native precision until display. Counts use the original amounts.
    values = np.empty((len(coords), steps, len(members), 2), dtype="<f4")
    grid = None
    for j, member in enumerate(members):
        folders = sorted(d for d in runs.glob(f"{cycle}-m{member:02d}-*")
                         if any(d.glob("[0-9]*.npz")))
        if not folders:
            raise FileNotFoundError(f"No forecast for {cycle} member {member}")
        folder = folders[-1]
        print(folder)
        for k in range(steps):
            valid = start + timedelta(hours=6*(k+1))
            path = folder / f"{valid:%Y%m%d%H}.npz"
            with np.load(path) as data:
                xy = np.column_stack((data["longitudes"], data["latitudes"])).astype(float)
                if grid is None:
                    grid = xy
                    distances, nodes = cKDTree(xyz(grid)).query(xyz(coords))
                    if distances.max()*6371000 > 1 or len(np.unique(nodes)) != len(coords):
                        raise ValueError(f"Dashboard grid mismatch in {path}")
                elif not np.array_equal(grid, xy):
                    raise ValueError(f"Grid changed in {path}")
                for q, key in enumerate(("2t", "tp")):
                    field = data[key]
                    if field.shape != (len(grid),):
                        raise ValueError(f"Bad {key} shape in {path}")
                    values[:, k, j, q] = field[nodes]
    if not np.isfinite(values).all() or (values[..., 1] < 0).any():
        raise ValueError("Invalid member data")
    snapshot = dict(version=1, cycle=cycle, hours=hours, members=members, coords=coords,
                    series=base64.b64encode(values.tobytes()).decode("ascii"))
    payload = gzip.compress(json.dumps(snapshot, separators=(",", ":")).encode(), mtime=0)
    # A missing step, corrupt source or interrupted write leaves the old run intact.
    with NamedTemporaryFile(dir=output.parent, delete=False) as tmp:
        tmp.write(payload)
    Path(tmp.name).chmod(0o644)
    Path(tmp.name).replace(output)
    print(f"{output}: {len(coords)} nodes, {steps} steps, {len(members)} members, {len(payload)} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cycle", help="Initialization in UTC, YYYYMMDDHH")
    parser.add_argument("--hours", type=int, required=True)
    parser.add_argument("--members", nargs="+", type=int, required=True, help="Explicit member IDs")
    parser.add_argument("--runs", type=Path, default=ROOT.parent / "aifs-ens-2/runs")
    parser.add_argument("--output", type=Path, default=ROOT / "ensemble.gz")
    export(**vars(parser.parse_args()))
