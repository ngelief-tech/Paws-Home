/* PawHome — shared animal catalog loader.
   Single source of truth: data/animals.json
   Used by the website catalog and chatbot cards.
*/
(function () {
  "use strict";

  if (window.PawHomeAnimals) return;

  window.PawHomeAnimals = {
    ready: fetch("./data/animals.json", { cache: "no-cache" }).then(function (response) {
      if (!response.ok) throw new Error("Data hewan tidak dapat dimuat.");
      return response.json();
    }).then(function (items) {
      if (!Array.isArray(items)) throw new Error("Format katalog hewan tidak valid.");
      return items;
    })
  };
})();
