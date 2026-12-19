// Sets data-intro on <html> for the home page intro (see intro.ts) before the
// first paint, so the header and the hero text never flash up before the intro
// takes over. It only guesses the render mode (see detectMode); the intro gate
// settles it once the page has hydrated. Kept apart from intro.ts so the
// server layout can inline it
export const introScript = `try{var pref=JSON.parse(localStorage.getItem("petaloff-prefs")||"{}");if(pref.theme)document.documentElement.dataset.theme=pref.theme}catch(e){}try{var p=location.pathname;if(/^\\/(ru|en)?\\/?$/.test(p)&&!location.hash&&!localStorage.getItem("intro-seen")&&innerWidth>=768&&localStorage.getItem("render-mode")!=="lite"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro=""}catch(e){}`;
