(function () {
  const old = new URL(window.location.href);
  const next = new URL("bills.html", old);
  const family = old.searchParams.get("family") || old.searchParams.get("topic");
  if (family) next.searchParams.set("family", family);
  for (const key of ["promise", "stage", "keeps", "q"]) {
    if (old.searchParams.has(key)) next.searchParams.set(key, old.searchParams.get(key));
  }
  if (/^#family-/.test(old.hash)) next.searchParams.set("family", old.hash.slice(8));
  else if (old.hash === "#upcoming-work") next.hash = "bill-stages";
  else if (old.hash) next.hash = old.hash;
  if (/\/progress\.html$/.test(old.pathname) && !next.hash && !next.searchParams.has("family")) next.hash = "bill-stages";
  window.location.replace(next.href);
})();
