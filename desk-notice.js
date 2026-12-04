(function(){
  try{
    if(!window.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches) return;
    if(document.getElementById('deskNotice')) return;
    var s=document.createElement('style');
    s.textContent='#deskNotice{position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:99999;max-width:520px;width:calc(100% - 40px);background:#D92D20;color:#fff;border-radius:14px;padding:14px 44px 14px 18px;font:600 14px/1.45 Outfit,system-ui,sans-serif;box-shadow:0 12px 32px rgba(217,45,32,.35)}#deskNotice b{display:block;font-size:15px;margin-bottom:2px}#deskNotice button{position:absolute;top:8px;right:10px;background:none;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;opacity:.85}';
    document.head.appendChild(s);
    var d=document.createElement('div');d.id='deskNotice';d.setAttribute('role','alert');
    d.innerHTML='<b>Not optimised for desktop yet</b>This site is built for phones. Please use Inspect (device mode) or open it on your phone.<button aria-label="Close">&times;</button>';
    d.querySelector('button').onclick=function(){d.remove()};
    document.body.appendChild(d);
  }catch(e){}
})();
