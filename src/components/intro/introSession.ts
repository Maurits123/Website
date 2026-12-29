export const INTRO_SEEN_KEY = 'bench-intro-seen'
export function introOverride(): 'force' | 'off' | null {
  const value = new URLSearchParams(window.location.search).get('intro')
  if (value === '1') return 'force'
  if (value === '0') return 'off'
  return null
}

export function hasSeenIntro(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {
    // Storage can be blocked; the intro then plays on each full load.
  }
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function clearIntroCover() {
  document.documentElement.removeAttribute('data-intro')
}

/** Runs before first paint so the page does not flash under the intro. */
export const INTRO_BOOT_SCRIPT = `(function(){try{
var q=new URLSearchParams(location.search).get('intro');
if(q==='0')return;
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var seen=false;try{seen=sessionStorage.getItem('${INTRO_SEEN_KEY}')==='1'}catch(e){}
if(seen&&q!=='1')return;
document.documentElement.setAttribute('data-intro','pending');
}catch(e){}})();`
