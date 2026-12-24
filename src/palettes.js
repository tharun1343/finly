/* Colour carries meaning in Finly: green = saved or received, amber = due soon, red = late or owed.
   A palette only changes the surfaces and the buttons, so those three always read the same. */
const LIGHT_MEANING = { good:'#0B7F4B', rose:'#CF2B3A', warn:'#A85A00' };
const DARK_MEANING = { good:'#3DD68C', rose:'#FF6B70', warn:'#FFB53D' };

/** Black & White is the default; the other three are clearly different hues. */
export const PALETTES = {
  mono:{ name:'Black & White',
    dark:{ bg:'#070708', bgElev:'#161618', primary:'#F2F2F3', primary2:'#FFFFFF', accent2:'#CFCFD4', onAccent:'#0B0B0C', ...DARK_MEANING },
    light:{ bg:'#EFEFF1', bgElev:'#FFFFFF', primary:'#19191B', primary2:'#0B0B0C', accent2:'#3C3C41', onAccent:'#FFFFFF', ...LIGHT_MEANING } },
  ocean:{ name:'Ocean',
    dark:{ bg:'#050B13', bgElev:'#101C2A', primary:'#45A9FF', primary2:'#A3D4FF', accent2:'#2389EA', onAccent:'#021324', ...DARK_MEANING },
    light:{ bg:'#E9F1F9', bgElev:'#FFFFFF', primary:'#0A66C2', primary2:'#084D94', accent2:'#1E84E4', onAccent:'#FFFFFF', ...LIGHT_MEANING } },
  emerald:{ name:'Emerald',
    dark:{ bg:'#050E0A', bgElev:'#0F211A', primary:'#2FCF8E', primary2:'#97EBC6', accent2:'#1BAA71', onAccent:'#02180E', ...DARK_MEANING },
    light:{ bg:'#E8F3ED', bgElev:'#FFFFFF', primary:'#0A7A50', primary2:'#075C3C', accent2:'#1D9A69', onAccent:'#FFFFFF', ...LIGHT_MEANING } },
  violet:{ name:'Violet',
    dark:{ bg:'#0B0714', bgElev:'#1B1429', primary:'#AC87FF', primary2:'#D3BFFF', accent2:'#8A5EF5', onAccent:'#12052C', ...DARK_MEANING },
    light:{ bg:'#F0EBFA', bgElev:'#FFFFFF', primary:'#6A3DD8', primary2:'#5129B0', accent2:'#8558EE', onAccent:'#FFFFFF', ...LIGHT_MEANING } }
};

/** Chart colours, one fixed order for every palette. Checked for colour-blind separation on both surfaces. */
export const CATS = {
  dark:['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
  light:['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']
};

/** Palettes from before 3.0 → their closest current one. The old default (Sapphire) becomes the new default. */
const RETIRED = { berry:'violet', indigo:'violet', twilight:'violet', plum:'violet', sage:'emerald', teal:'emerald', lagoon:'emerald', arctic:'ocean', cobalt:'ocean', aurora:'ocean' };
export const palKey = k => PALETTES[k] ? k : RETIRED[k] || 'mono';

export const TOKEN_MAP = { bg:'--bg', bgElev:'--bg-elev', primary:'--primary', primary2:'--primary-2', accent2:'--accent-2', good:'--good', rose:'--rose', warn:'--warn', onAccent:'--on-accent' };

export function paletteVars(key, theme){
  return { ...PALETTES[palKey(key)][theme] };
}
