/* Review mode: shows a "Leave a comment" button when the server runs with REVIEW_MODE=1 */
(function () {
  fetch('/api/config')
    .then(function (r) {
      return r.json();
    })
    .then(function (c) {
      if (!c.review) return;
      var b = document.createElement('button');
      b.textContent = 'Leave a comment';
      b.style.cssText =
        'position:fixed;right:1rem;bottom:calc(1rem + env(safe-area-inset-bottom,0px));z-index:20;padding:.7rem 1rem;background:#8a5a16;color:#fff;border:0;border-radius:4px;font:600 .9rem sans-serif;cursor:pointer';
      var d = document.createElement('dialog');
      d.style.cssText =
        'border:1px solid #888;border-radius:6px;padding:1.2rem;max-width:420px;width:90%';
      d.innerHTML =
        '<form method="dialog"><h3 style="margin-top:0">Review comment</h3><label>Your name<br><input id="rn" style="width:100%"></label><p><label>Comment<br><textarea id="rt" rows="5" style="width:100%"></textarea></label></p><p id="rm"></p><button value="x">Close</button> <button type="button" id="rs">Send</button></form>';
      document.body.append(b, d);
      b.onclick = function () {
        d.showModal();
      };
      d.querySelector('#rs').onclick = function () {
        fetch('/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: d.querySelector('#rn').value,
            page: location.hash.slice(1) || 'home',
            text: d.querySelector('#rt').value,
          }),
        })
          .then(function (r) {
            return r.json();
          })
          .then(function (x) {
            d.querySelector('#rm').textContent = x.ok
              ? 'Thank you. Comment sent.'
              : x.error || 'Could not send';
            if (x.ok) d.querySelector('#rt').value = '';
          });
      };
    })
    .catch(function () {});
})();
