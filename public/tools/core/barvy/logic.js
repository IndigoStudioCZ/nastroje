// Barvy: převody HEX, RGB a HSL. Čisté funkce bez DOM.

export function hexRgb(hex) {let h=hex.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
export function hsl(rgb) {let [r,g,b]=rgb.map(x=>x/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2,s=d?d/(1-Math.abs(2*l-1)):0,h=0;if(d){switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}return [Math.round(h),Math.round(s*100),Math.round(l*100)];}
