// Kept out of the "use client" theme module so the server layout can inline it.
const KEY = "necromancer-theme";

/** Runs before paint so a returning visitor never sees the wrong face flash. */
export const THEME_BOOT_SCRIPT = `try{var t=/[?&]night\\b/.test(location.search)?"night":localStorage.getItem("${KEY}");if(t==="night"||t==="day")document.documentElement.dataset.theme=t}catch(e){}`;
