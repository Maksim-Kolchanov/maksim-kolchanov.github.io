/* Тема до первой отрисовки: без вспышки светлой/тёмной. Вынесено из HTML ради строгого CSP. */
try{var t=localStorage.getItem("theme");document.documentElement.setAttribute("data-theme",t==="light"||t==="dark"?t:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"));}catch(e){document.documentElement.setAttribute("data-theme","dark");}
