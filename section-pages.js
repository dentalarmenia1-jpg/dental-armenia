(function(){
  // Ensure pages using the lightweight section script receive the same shared page frame.
  if (!document.getElementById("da-utility-bar") && !document.querySelector('script[src*="utility-bar.js"]')) {
    var frameScript=document.createElement("script");
    frameScript.src="/utility-bar.js?v=20261229-doctors-frame";
    frameScript.defer=true;
    document.head.appendChild(frameScript);
  }
  var b=document.getElementById("menuToggle"),n=document.getElementById("mainNav");
  if(!b||!n)return;
  b.addEventListener("click",function(){
    var open=n.classList.toggle("open");
    b.setAttribute("aria-expanded",String(open));
    b.textContent=open?"×":"☰";
  });
})();