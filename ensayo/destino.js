'use strict';
const target=new URL(document.getElementById('destino').href);
for(const [key,value] of new URLSearchParams(location.search)){if(!target.searchParams.has(key))target.searchParams.append(key,value);}
if(!target.hash && location.hash)target.hash=location.hash;
location.replace(target.href);
