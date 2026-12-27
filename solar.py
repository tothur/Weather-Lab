"""Offline solar directions for the dashboard's daylight displays."""

from datetime import datetime, timezone

import numpy as np


J2000 = datetime(2000, 1, 1, 12, tzinfo=timezone.utc)


def solar_directions(date, minutes):
    """Return Earth-fixed unit vectors at minute offsets from an aware datetime."""
    # USNO approximate solar coordinates and equation of time. UTC is adequate
    # for minute-resolution daylight displays and requires no IERS tables.
    # https://aa.usno.navy.mil/faq/sun_approx
    days_since_epoch = (date - J2000).total_seconds() / 86400 + minutes / 1440
    anomaly = np.radians((357.529 + 0.98560028 * days_since_epoch) % 360)
    mean_longitude = (280.459 + 0.98564736 * days_since_epoch) % 360
    longitude = np.radians(mean_longitude + 1.915 * np.sin(anomaly) + 0.020 * np.sin(2 * anomaly))
    obliquity = np.radians(23.439 - 0.00000036 * days_since_epoch)
    right_ascension = np.arctan2(np.cos(obliquity) * np.sin(longitude), np.cos(longitude))
    declination = np.arcsin(np.sin(obliquity) * np.sin(longitude))

    equation_of_time = np.radians(mean_longitude) - right_ascension
    # J2000 starts at UTC noon. Apparent solar noon is the subsolar meridian.
    subsolar_longitude = -2 * np.pi * (days_since_epoch % 1) - equation_of_time
    return np.column_stack((
        np.cos(declination) * np.cos(subsolar_longitude),
        np.cos(declination) * np.sin(subsolar_longitude),
        np.sin(declination),
    ))
