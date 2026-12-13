"""Export one complete 00 UTC cycle. Run with weather-lab Python."""
from pathlib import Path
import numpy as np, json,sys,gzip,base64
from datetime import datetime,timedelta,timezone
from zoneinfo import ZoneInfo
from astropy.coordinates import get_sun, AltAz, EarthLocation
from astropy.time import Time
from astropy import units as u
from astropy.utils import iers
iers.conf.auto_download=False
cycle=sys.argv[1]
src=Path('../weather-lab/forecasts/df8ae3e2')/cycle
start=datetime.strptime(cycle,'%Y%m%d%H').replace(tzinfo=timezone.utc)
assert start.hour==0
zone=ZoneInfo('Europe/Budapest')
places=[('Budapest',19.04,47.498),('Vienna',16.37,48.21),('Berlin',13.4,52.52),('Prague',14.42,50.08),('Munich',11.58,48.14),('Zagreb',15.98,45.81),('Warsaw',21.01,52.23),('Cluj',23.59,46.77),('London',-.12,51.5),('Madrid',-3.7,40.4),('Paris',2.35,48.86),('Rome',12.49,41.9),('Kyiv',30.5,50.45),('Athens',23.73,37.98),('Moscow',37.62,55.75),('Stockholm',18.06,59.33),('Cairo',31,30),('Tokyo',139.7,35.7),('Sydney',151,-34),('New York',-74,40.7),('Lima',-77,-12),('Cape Town',18,-34),('Delhi',77,28),('Mexico City',-99,19)]
with np.load(src/'006.npz') as z: lat,lon=z['lat'],z['lon']
idx=[(np.cos(np.radians(lat))*np.cos(np.radians(y))*np.cos(np.radians(lon-x))+np.sin(np.radians(lat))*np.sin(np.radians(y))).argmax() for _,x,y in places]
rows,first,count=np.unique(lat,return_index=True,return_counts=True)
def grid(w,s,e,n,nx,ny):
 y=np.linspace(n,s,ny)
 k=np.rint(np.interp(y,rows,np.arange(len(rows)))).astype(int)[:,None]
 return first[k]+np.rint(np.linspace(w,e,nx)%360*count[k]/360).astype(int)%count[k]
bounds=[[8,44,26,54,65,37],[-26,32,55,72,220,121],[-180,-90,180,90,361,181]]
grids=[grid(*b) for b in bounds]
location=EarthLocation.from_geodetic(19.04,47.498)
def sun(date):
 times=Time(date)+np.arange(1440)*u.minute
 alt=get_sun(times).transform_to(AltAz(obstime=times,location=location)).alt.deg
 daylight=np.flatnonzero(alt>-.833)
 a,b=int(daylight[0]),int(daylight[-1])+1
 def clock(i):return (date+timedelta(minutes=int(i))).astimezone(zone).strftime('%H:%M')
 return [clock(a),clock(alt.argmax()),clock(b),b-a,alt[np.linspace(a,b,81).astype(int)].round(2).tolist(),(720-a)/(b-a)]
days=[]
for j in range(14):
 d=start+timedelta(days=j)
 rain=np.zeros(len(lat))
 points=[]
 for h in range(6,25,6):
  with np.load(src/f'{24*j+h:03}.npz') as z:
   assert len(z.files)==122
   t,p,x,y,c,m,dew,solar=[z[k] for k in ['2t','tp','10u','10v','tcc','msl','2d','ssrd']]
   assert all(v.shape==lat.shape and np.isfinite(v).all() for v in [t,p,x,y,c,m,dew,solar]) and p.min()>=0
   rain+=p*1000
   t=t-273.15
   v=np.hypot(x,y)*3.6
   b=idx[0]
   point=[t[b],p[b]*1000,v[b],(270-np.degrees(np.arctan2(y[b],x[b])))%360,c[b]*100,m[b]/100,dew[b]-273.15,solar[b]/3.6e6]
   points.append([(d+timedelta(hours=h)).astimezone(zone).strftime('%H:%M'),*[round(float(q),4) for q in point]])
   if h==12:noon=(t,v,c*100)
 fields=[noon[0],rain,noon[1],noon[2]]
 maps=[]
 for g in grids:
  vals=np.stack([fields[0][g]*2+140,36*np.log1p(rain[g]),fields[2][g],fields[3][g]])
  maps.append(base64.b64encode(vals.round().clip(0,255).astype('uint8')).decode())
 days.append(dict(date=d.date().isoformat(),sun=sun(d),points=points,maps=maps,cities=np.stack([q[idx] for q in fields],1).astype(float).round(2).tolist()))
payload=json.dumps(dict(cycle=cycle,bounds=bounds,places=places,days=days),allow_nan=False,separators=(',',':')).encode()
Path('forecast.tmp').write_bytes(gzip.compress(payload,compresslevel=6,mtime=0))
Path('forecast.tmp').replace('forecast.gz')
