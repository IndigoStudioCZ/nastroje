// Kontrast: relativní jas a kontrastní poměr podle WCAG. Čisté funkce bez DOM.
import { hexRgb } from '../barvy/logic.js';

export function luminance(hex) {let rgb=hexRgb(hex).map(x=>{let v=x/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];}
