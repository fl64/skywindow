import '../vendor/astronomy.js';
import '../vendor/satellite.js';
import {searchFlares} from './flares.js';

self.onmessage=({data:{records,site,blocks,time}})=>{
  try {
    const events=searchFlares(self.satellite,self.Astronomy,records,site,blocks,time,
      hours=>self.postMessage({hours}));
    self.postMessage({events});
  } catch {
    self.postMessage({error:true});
  }
};
