"""Export one complete 00 UTC cycle. Run with weather-lab Python."""
from pathlib import Path
from globe_grid import GlobeGrid
from scipy.spatial import cKDTree
import numpy as np, json,sys,gzip,base64
from datetime import datetime,timedelta,timezone
from zoneinfo import ZoneInfo
from astropy.coordinates import ITRS, get_sun, AltAz, EarthLocation
from astropy.time import Time
from astropy import units as u
from astropy.utils import iers
iers.conf.auto_download=False
cycle=sys.argv[1]
src=Path('../weather-lab/forecasts/df8ae3e2')/cycle
start=datetime.strptime(cycle,'%Y%m%d%H').replace(tzinfo=timezone.utc)
assert start.hour==0
zone=ZoneInfo('Europe/Budapest')
with np.load(src/'006.npz') as z: lat,lon=z['lat'],z['lon']
# The first 24 catalog entries also label the existing maps.
catalog=[]
for line in Path('cities.tsv').read_text().splitlines():
 name,x,y,tz,country,*alias=line.split('\t')
 catalog.append([name,float(x),float(y),tz,country,''.join(alias)])
assert len(catalog)>=3000 and catalog[0][0]=='Budapest'
places=[c[:3] for c in catalog[:24]]
def xyz(lon,lat):
 x,y=np.radians(lon),np.radians(lat)
 return np.column_stack((np.cos(y)*np.cos(x),np.cos(y)*np.sin(x),np.sin(y)))

# One-cell halo to include nearest nodes across the map boundary.
region=np.flatnonzero((lon>=7)&(lon<=27)&(lat>=43)&(lat<=55))
_,nearest=cKDTree(xyz(lon,lat)).query(xyz(*zip(*[c[1:3] for c in catalog])))
nodes=np.union1d(region,nearest)
idx=nearest[:len(places)]
for city,k in zip(catalog,np.searchsorted(nodes,nearest)):
 city.append(int(k))
coords=np.column_stack((lon[nodes],lat[nodes])).astype(float).round(6).tolist()
series=np.empty((len(nodes),60,8),dtype='<i2')
# Separate block preserves the existing point series and older offline clients.
snow=np.empty((len(nodes),60,2),dtype='<u2')
cloud_layers=np.empty((len(nodes),60,3),dtype='uint8')
# Earth-fixed solar direction at 10-minute intervals, padded for all time zones.
times=Time(start)+np.arange(-144,17*144+1)*10*u.minute
vectors=get_sun(times).transform_to(ITRS(obstime=times)).cartesian.xyz.value.T
directions=(vectors/np.linalg.norm(vectors,axis=1)[:,None]).round(8).tolist()
rows,first,count=np.unique(lat,return_index=True,return_counts=True)
def grid(w,s,e,n,nx,ny):
 y=np.linspace(n,s,ny)
 k=np.rint(np.interp(y,rows,np.arange(len(rows)))).astype(int)[:,None]
 return first[k]+np.rint(np.linspace(w,e,nx)%360*count[k]/360).astype(int)%count[k]
bounds=[[8,44,26,54,65,37],[-26,32,55,72,220,121],[-180,-90,180,90,361,181]]
grids=[grid(*b) for b in bounds]
# Add only the interleaved half-degree samples. Integer degrees already
# live in the global grid. Keep the original three rasters for older clients.
fine=grid(-180,-90,180,90,721,361)
assert np.array_equal(fine[::2,::2],grids[2])
extra=np.concatenate([fine[::2,1::2].ravel(),fine[1::2,:-1].ravel()])
location=EarthLocation.from_geodetic(19.04,47.498)
def sun(date):
 times=Time(date)+np.arange(1440)*u.minute
 alt=get_sun(times).transform_to(AltAz(obstime=times,location=location)).alt.deg
 daylight=np.flatnonzero(alt>-.833)
 a,b=int(daylight[0]),int(daylight[-1])+1
 def clock(i):return (date+timedelta(minutes=int(i))).astimezone(zone).strftime('%H:%M')
 return [clock(a),clock(alt.argmax()),clock(b),b-a,alt[np.linspace(a,b,81).astype(int)].round(2).tolist(),(720-a)/(b-a)]
def map_fields(t,rain,v,cloud,sd,snowfall):
 maps=[]
 for g in grids:
  depth=sd[g]
  vals=np.stack([t[g]*2+140,36*np.log1p(rain[g]),v[g],cloud[g],
                 36*np.log1p(snowfall[g]),np.where(np.isnan(depth),255,27*np.log1p(depth))])
  maps.append(base64.b64encode(vals.round().clip(0,255).astype('uint8')).decode())
 # Separate strings allow decoding only the selected layer and day.
 half=[base64.b64encode(np.rint(36*np.log1p(a[extra])).clip(0,255).astype('uint8')).decode()
       for a in (rain,snowfall)]
 return maps,half

def write_snapshot(path,data):
 tmp=path.with_suffix('.tmp')
 payload=json.dumps(data,allow_nan=False,separators=(',',':')).encode()
 tmp.write_bytes(gzip.compress(payload,compresslevel=6,mtime=0))
 tmp.replace(path)

frames=Path('frames')
frames.mkdir(exist_ok=True)
days=[]
globe_grid=GlobeGrid(lat)
globe=bytearray()
for j in range(15):
 d=start+timedelta(days=j)
 rain=np.zeros(len(lat))
 snowfall=np.zeros(len(lat))
 points=[]
 for h in range(6,25,6):
  with np.load(src/f'{24*j+h:03}.npz') as z:
   assert len(z.files)==122
   t,p,x,y,c,m,dew,solar=[z[k] for k in ['2t','tp','10u','10v','tcc','msl','2d','ssrd']]
   assert all(v.shape==lat.shape and np.isfinite(v).all() for v in [t,p,x,y,c,m,dew,solar]) and p.min()>=0
   rain+=p*1000
   # Six-hour snowfall and instantaneous snowpack, both in mm water equivalent.
   sf,sd=z['sf']*1000,z['sd']*1000
   assert sf.shape==sd.shape==lat.shape and np.isfinite(sf).all() and sf.min()>=0
   # Exclude the nominal 10 m water-equivalent glacier reservoir.
   sd=np.where((sd>=0)&(sd<9000),sd,np.nan)
   snowfall+=sf
   pair=np.column_stack((sf[nodes],sd[nodes]))
   encoded=np.rint(np.sqrt(pair)*500)
   assert np.nanmax(encoded)<65535
   snow[:,j*4+h//6-1]=np.where(np.isnan(pair),65535,encoded)
   wind=globe_grid.encode(t,x,y)
   if h==12:globe.extend(wind)
   t=t-273.15
   v=np.hypot(x,y)*3.6
   lead=24*j+h
   layers=np.column_stack([z[key][nodes] for key in ('lcc','mcc','hcc')])
   if not np.isfinite(layers).all():raise ValueError(f'Cloud layers missing at +{lead}h')
   cloud_layers[:,lead//6-1]=np.rint(layers.clip(0,1)*100)
   # One-degree grid from Greenwich, north to south. Store signed m/s.
   jet=np.stack([globe_grid.sample(z[key])[::2,::2] for key in ('u_250','v_250')])
   if not np.isfinite(jet).all() or np.abs(jet).max()>127:raise ValueError(f'Invalid wind at +{lead}h')
   write_snapshot(frames/f'jet-{lead:03}.gz',dict(cycle=cycle,lead=lead,
                  wind=base64.b64encode(np.rint(jet).astype('int8').tobytes()).decode()))
   maps,half=map_fields(t,p*1000,v,c*100,sd,sf)
   write_snapshot(frames/f'{lead:03}.gz',dict(cycle=cycle,lead=lead,maps=maps,half=half,
                  globe=base64.b64encode(wind).decode()))
   # Fixed-point packing. Square-root scaling preserves light precipitation.
   temp,water,speed,east,north,cloud,pres,dp,energy=(q[nodes] for q in (t,p,v,x,y,c,m,dew,solar))
   packed=np.rint(np.column_stack((temp*100,np.sqrt(water*1000)*1000,speed*100,
      ((270-np.degrees(np.arctan2(north,east)))%360)*10,cloud*10000,pres/10,(dp-273.15)*100,energy/3600)))
   assert np.isfinite(packed).all() and np.abs(packed).max()<=32767
   series[:,j*4+h//6-1]=packed
   b=idx[0]
   point=[t[b],p[b]*1000,v[b],(270-np.degrees(np.arctan2(y[b],x[b])))%360,c[b]*100,m[b]/100,dew[b]-273.15,solar[b]/3.6e6]
   points.append([(d+timedelta(hours=h)).astimezone(zone).strftime('%H:%M'),*[round(float(q),4) for q in point]])
   if h==12:noon=(t,v,c*100,sd)
 fields=[noon[0],rain,noon[1],noon[2]]
 maps,half=map_fields(*fields,noon[3],snowfall)
 days.append(dict(half=half,date=d.date().isoformat(),sun=sun(d),points=points,maps=maps,cities=np.stack([q[idx] for q in fields],1).astype(float).round(2).tolist()))
write_snapshot(Path('clouds.gz'),dict(cycle=cycle,coords=coords,
 layers=base64.b64encode(cloud_layers.tobytes()).decode()))
snapshot=dict(cycle=cycle,globe=base64.b64encode(globe).decode(),bounds=bounds,places=places,days=days,
 catalog=catalog,coords=coords,directions=directions,snow=base64.b64encode(snow.tobytes()).decode(),
 series=base64.b64encode(series.tobytes()).decode())

# Preserve the original single-file download for existing clients.
write_snapshot(Path('forecast.gz'),snapshot)
del snapshot['globe']
for index,day in enumerate(days):
 write_snapshot(frames/f'day-{index+1:02}.gz',dict(
  cycle=cycle,date=day['date'],maps=day.pop('maps'),half=day.pop('half'),
  globe=base64.b64encode(globe[index*len(wind):(index+1)*len(wind)]).decode()))
write_snapshot(Path('core.gz'),snapshot)
