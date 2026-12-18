(() => {
  "use strict";

  const search = document.querySelector(".paper-search");
  const input = search.querySelector("input");
  const status = document.querySelector(".search-count");
  const years = [...document.querySelectorAll(".publication-year")];
  // The publication record contains both Xiang-Ran Cheng and Xiangran Cheng.
  const normalize = text => text.toLowerCase()
    .replace(/xiang[\u2010-\u2015 -]?ran cheng/g, "xiangran cheng")
    .replace(/[\s\u2010-\u2015-]+/g, " ")
    .trim();
  const papers = [...document.querySelectorAll(".paper")].map(item => ({
    item,
    text: normalize(item.textContent + " " + item.querySelector("h3 a").href)
  }));

  function filterPapers() {
    const query = normalize(input.value);
    const words = query.split(" ");
    let matches = 0;
    for (const {item, text} of papers) {
      item.hidden = !words.every(word => text.includes(word));
      if (!item.hidden) matches++;
    }
    for (const year of years) {
      year.hidden = !year.querySelector(".paper:not([hidden])");
    }
    status.hidden = !query;
    status.textContent = matches ? matches + (matches === 1 ? " paper" : " papers") :
      "No papers found. Try a different author or keyword.";
  }

  function showAll() {
    input.value = "";
    filterPapers();
  }

  // A link to a year or a specific paper must also work after a search.
  document.querySelector(".publication-years").addEventListener("click", showAll);
  window.addEventListener("hashchange", () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.closest("[hidden]")) {
      showAll();
      target.scrollIntoView();
    }
  });
  input.addEventListener("input", filterPapers);
  search.hidden = false;
  filterPapers();
})();
