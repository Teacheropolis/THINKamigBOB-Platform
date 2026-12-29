/* A rehearsal is a disposable, tab-local world. No browser storage is shared with a class. */
(() => {
  const active = new URLSearchParams(location.search).get("student-sandbox") === "1" || location.pathname.split("/").includes("student-sandbox");
  window.StudentSandbox = {active};
  if (!active) return;
  function memoryStorage() {
    const data = new Map();
    return {get length(){return data.size}, key:i=>[...data.keys()][i]??null,
      getItem:k=>data.get(String(k))??null, setItem:(k,v)=>data.set(String(k),String(v)),
      removeItem:k=>data.delete(String(k)), clear:()=>data.clear()};
  }
  try {
    for (const key of ["localStorage","sessionStorage"]) Object.defineProperty(window,key,{value:memoryStorage(),configurable:false});
  } catch {
    document.addEventListener("DOMContentLoaded",()=>{document.body.textContent="This browser could not isolate the student sandbox. Please try a current Chrome browser."});
    throw Error("Cannot isolate sandbox storage");
  }
  // No live APIs, remote data, or real class accounts may be reached by sandbox adapters.
  const original = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const u = new URL(typeof input==="string"||input instanceof URL?input:input.url,location.href);
    if (["data:","blob:"].includes(u.protocol)) return original(input,options);
    return Promise.reject(new Error("Network requests are disabled in student sandbox."));
  };
  // Prevent external activity launch/real navigation; activity previews use a mock frame.
  document.addEventListener("click",e=>{
    const link=e.target.closest?.("a[href]");
    if (!link) return;
    const u=new URL(link.href,location.href);
    if (u.protocol==="blob:"||u.protocol==="data:"||link.getAttribute("href")?.startsWith("#")) return;
    if (u.origin!==location.origin || !u.pathname.startsWith(new URL("./",location.href).pathname) || u.pathname.includes("/api/") || u.pathname.endsWith("-display.html")) {
      e.preventDefault();
      if (!e.defaultPrevented) return;
    }
  });
})();
