"""Resample AIFS reduced latitude rings for the two map projections."""
import numpy as np


class GlobeGrid:
    def __init__(self, lat):
        rows, first, count = np.unique(lat, return_index=True, return_counts=True)
        y = np.interp(np.linspace(90, -90, 361), rows, np.arange(len(rows)))[:, None]
        j = y.astype(int).clip(0, len(rows) - 2)
        self.weight = y - j
        self.rings = []
        for i in (j, j + 1):
            x = np.arange(720) * count[i] / 720
            k = x.astype(int)
            self.rings.append((first[i] + k, first[i] + (k + 1) % count[i], x - k))

    def sample(self, values):
        a, b = [values[l] * (1 - f) + values[r] * f for l, r, f in self.rings]
        return a * (1 - self.weight) + b * self.weight

    def encode(self, kelvin, east, north):
        # North to south, Greenwich eastward. Temperature matches the map LUT.
        # Wind components are signed half-metres per second with a 128 bias.
        fields = ((self.sample(kelvin) - 273.15) * 2 + 140,
                  self.sample(east) * 2 + 128, self.sample(north) * 2 + 128)
        return np.rint(fields).clip(0, 255).astype('uint8').tobytes()
